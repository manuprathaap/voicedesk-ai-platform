import base64
import binascii
from typing import Protocol

REALTIME_AUDIO_FORMAT = "g711_ulaw"
TELEPHONY_SAMPLE_RATE_HZ = 8000
TELEPHONY_CHANNELS = 1


class AudioBridge(Protocol):
    def to_realtime(self, telephony_payload: str) -> str: ...

    def to_telephony(self, realtime_payload: str) -> str: ...


class G711UlawAudioBridge:
    """Bridge base64 G.711 μ-law frames without transcoding."""

    @staticmethod
    def _validate_payload(payload: str) -> str:
        try:
            decoded = base64.b64decode(payload, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise ValueError("Audio payload must be valid base64") from exc
        return base64.b64encode(decoded).decode("ascii")

    def to_realtime(self, telephony_payload: str) -> str:
        return self._validate_payload(telephony_payload)

    def to_telephony(self, realtime_payload: str) -> str:
        return self._validate_payload(realtime_payload)


audio_bridge: AudioBridge = G711UlawAudioBridge()


def telephony_to_realtime_audio(payload: str) -> str:
    return audio_bridge.to_realtime(payload)


def realtime_to_telephony_audio(payload: str) -> str:
    return audio_bridge.to_telephony(payload)
