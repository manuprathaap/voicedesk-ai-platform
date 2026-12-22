import asyncio
import json
from collections.abc import Awaitable, Callable
from typing import Any
from urllib.parse import urlencode

from websockets.asyncio.client import ClientConnection, connect

from app.audio import (
    REALTIME_AUDIO_FORMAT,
    realtime_to_telephony_audio,
)
from app.config import settings
from app.logging_config import log_event
from app.tools import CHECK_APPOINTMENT_SLOTS_TOOL, check_appointment_slots

SYSTEM_PROMPT = (
    "You are a polite, concise appointment receptionist. Speak naturally and "
    "helpfully in English, Hindi, or Malayalam, matching the caller's language. "
    "Ask one question at a time. Use check_appointment_slots when asked about "
    "appointment availability, and clearly state that returned times are options "
    "to request, not confirmed bookings."
)


def _session_update() -> dict[str, Any]:
    return {
        "type": "session.update",
        "session": {
            "modalities": ["text", "audio"],
            "instructions": SYSTEM_PROMPT,
            "voice": "alloy",
            "input_audio_format": REALTIME_AUDIO_FORMAT,
            "output_audio_format": REALTIME_AUDIO_FORMAT,
            "turn_detection": {
                "type": "server_vad",
                "threshold": 0.5,
                "prefix_padding_ms": 300,
                "silence_duration_ms": 500,
                "create_response": True,
                "interrupt_response": True,
            },
            "tools": [CHECK_APPOINTMENT_SLOTS_TOOL],
            "tool_choice": "auto",
        },
    }


def _realtime_url() -> str:
    query = urlencode({"model": settings.openai_realtime_model})
    return f"wss://api.openai.com/v1/realtime?{query}"


async def _send_audio(
    realtime: ClientConnection,
    incoming_audio: asyncio.Queue[str],
    session_ready: asyncio.Event,
) -> None:
    await session_ready.wait()
    while True:
        payload = await incoming_audio.get()
        await realtime.send(
            json.dumps(
                {
                    "type": "input_audio_buffer.append",
                    "audio": payload,
                }
            )
        )


async def _run_tool(event: dict[str, Any], realtime: ClientConnection) -> None:
    if event.get("name") != "check_appointment_slots":
        raise ValueError(f"Unsupported Realtime tool: {event.get('name')!r}")

    call_id = event.get("call_id")
    if not isinstance(call_id, str) or not call_id:
        raise ValueError("Realtime function call is missing call_id")

    try:
        arguments = json.loads(event.get("arguments", "{}"))
        date = arguments["date"]
        if not isinstance(date, str):
            raise TypeError("date must be a string")
    except (json.JSONDecodeError, KeyError, TypeError) as exc:
        log_event("tool.called", tool="check_appointment_slots", call_id=call_id)
        result: dict[str, Any] = {"error": f"Invalid tool arguments: {exc}"}
    else:
        log_event(
            "tool.called",
            tool="check_appointment_slots",
            call_id=call_id,
            date=date,
        )
        result = await check_appointment_slots(date)

    log_event(
        "tool.result",
        tool="check_appointment_slots",
        call_id=call_id,
        result=result,
    )
    await realtime.send(
        json.dumps(
            {
                "type": "conversation.item.create",
                "item": {
                    "type": "function_call_output",
                    "call_id": call_id,
                    "output": json.dumps(result),
                },
            }
        )
    )
    await realtime.send(json.dumps({"type": "response.create"}))


async def _receive_events(
    realtime: ClientConnection,
    call_started: asyncio.Event,
    session_ready: asyncio.Event,
    send_telephony: Callable[[dict[str, Any]], Awaitable[None]],
    get_stream_sid: Callable[[], str],
) -> None:
    async for raw_event in realtime:
        event = json.loads(raw_event)
        event_type = event.get("type")

        if event_type == "session.updated":
            session_ready.set()
            await call_started.wait()
            await realtime.send(json.dumps({"type": "response.create"}))
        elif event_type == "response.function_call_arguments.done":
            await _run_tool(event, realtime)
        elif event_type == "input_audio_buffer.speech_started":
            log_event("user.started_speaking", stream_sid=get_stream_sid())
            await send_telephony(
                {"event": "clear", "streamSid": get_stream_sid()}
            )
        elif event_type == "response.audio.delta":
            payload = event.get("delta")
            if isinstance(payload, str):
                await send_telephony(
                    {
                        "event": "media",
                        "streamSid": get_stream_sid(),
                        "media": {"payload": realtime_to_telephony_audio(payload)},
                    }
                )
        elif event_type == "response.done":
            response = event.get("response") or {}
            log_event("ai.response_finished", response_id=response.get("id"))
        elif event_type == "error":
            log_event("realtime.error", error=event.get("error"))


async def run_realtime_bridge(
    incoming_audio: asyncio.Queue[str],
    call_started: asyncio.Event,
    send_telephony: Callable[[dict[str, Any]], Awaitable[None]],
    get_stream_sid: Callable[[], str],
) -> None:
    if not settings.openai_api_key:
        raise RuntimeError("Set OPENAI_API_KEY in .env before accepting calls")

    async with connect(
        _realtime_url(),
        additional_headers={"Authorization": f"Bearer {settings.openai_api_key}"},
        open_timeout=10,
    ) as realtime:
        await realtime.send(json.dumps(_session_update()))
        session_ready = asyncio.Event()
        send_task = asyncio.create_task(_send_audio(realtime, incoming_audio))
        receive_task = asyncio.create_task(
            _receive_events(
                realtime,
                call_started,
                session_ready,
                send_telephony,
                get_stream_sid,
            )
        )
        tasks = (send_task, receive_task)
        try:
            done, pending = await asyncio.wait(
                tasks,
                return_when=asyncio.FIRST_COMPLETED,
            )
            for task in pending:
                task.cancel()
            await asyncio.gather(*pending, return_exceptions=True)
            for task in done:
                task.result()
        finally:
            for task in tasks:
                if not task.done():
                    task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
