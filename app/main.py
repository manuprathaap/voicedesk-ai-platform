import asyncio
import html
import json
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import Response

from app.audio import telephony_to_realtime_audio
from app.config import settings
from app.logging_config import log_event
from app.realtime import run_realtime_bridge

app = FastAPI(title="Voice Gateway")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/webhooks/voice/inbound")
async def inbound_voice() -> Response:
    stream_url = f"wss://{html.escape(settings.public_ws_host, quote=True)}/ws/media"
    twiml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        f"<Response><Connect><Stream url=\"{stream_url}\" /></Connect></Response>"
    )
    return Response(content=twiml, media_type="application/xml")


@app.websocket("/ws/media")
async def media_stream(websocket: WebSocket) -> None:
    await websocket.accept()
    incoming_audio: asyncio.Queue[str] = asyncio.Queue(maxsize=100)
    call_started = asyncio.Event()
    call_state: dict[str, str | None] = {"stream_sid": None}

    def get_stream_sid() -> str:
        stream_sid = call_state["stream_sid"]
        if stream_sid is None:
            raise RuntimeError("Telephony stream has not started")
        return stream_sid

    async def send_telephony(message: dict[str, Any]) -> None:
        await websocket.send_json(message)

    async def receive_telephony() -> None:
        try:
            while True:
                message = json.loads(await websocket.receive_text())
                event_type = message.get("event")
                if event_type == "start":
                    start = message.get("start", {})
                    stream_sid = start.get("streamSid")
                    if not isinstance(stream_sid, str) or not stream_sid:
                        raise ValueError("Telephony start event is missing streamSid")
                    call_state["stream_sid"] = stream_sid
                    call_started.set()
                    log_event(
                        "call.connected",
                        stream_sid=stream_sid,
                        call_sid=start.get("callSid"),
                    )
                elif event_type == "media":
                    media = message.get("media", {})
                    payload = media.get("payload")
                    if isinstance(payload, str):
                        await incoming_audio.put(telephony_to_realtime_audio(payload))
                elif event_type == "stop":
                    break
        except WebSocketDisconnect:
            return

    bridge_task: asyncio.Task[None] | None = None
    telephony_task: asyncio.Task[None] | None = None
    try:
        bridge_task = asyncio.create_task(
            run_realtime_bridge(
                incoming_audio,
                call_started,
                send_telephony,
                get_stream_sid,
            )
        )
        telephony_task = asyncio.create_task(receive_telephony())
        done, _ = await asyncio.wait(
            {bridge_task, telephony_task},
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in done:
            task.result()
    except Exception as exc:
        log_event("call.error", error=str(exc))
        try:
            await websocket.close(code=1011, reason="Voice bridge failed")
        except RuntimeError:
            pass
    finally:
        for task in (bridge_task, telephony_task):
            if task is not None and not task.done():
                task.cancel()
        await asyncio.gather(
            *(task for task in (bridge_task, telephony_task) if task is not None),
            return_exceptions=True,
        )
        log_event(
            "call.disconnected",
            stream_sid=call_state["stream_sid"],
        )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.port)
