from typing import Any

CHECK_APPOINTMENT_SLOTS_TOOL: dict[str, Any] = {
    "type": "function",
    "name": "check_appointment_slots",
    "description": "Check sample appointment availability for a date (YYYY-MM-DD).",
    "parameters": {
        "type": "object",
        "properties": {
            "date": {
                "type": "string",
                "description": "Date to check, in YYYY-MM-DD format.",
            }
        },
        "required": ["date"],
        "additionalProperties": False,
    },
}


async def check_appointment_slots(date: str) -> dict[str, Any]:
    """Return mock appointment slots for the requested date."""
    return {
        "date": date,
        "slots": ["9:00 AM", "11:30 AM", "2:00 PM"],
    }
