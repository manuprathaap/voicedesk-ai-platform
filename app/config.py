from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    openai_api_key: str = Field(default="", validation_alias="OPENAI_API_KEY")
    openai_realtime_model: str = Field(
        default="gpt-4o-realtime-preview",
        validation_alias="OPENAI_REALTIME_MODEL",
    )
    public_ws_host: str = Field(
        default="your-tunnel-domain.trycloudflare.com",
        validation_alias="PUBLIC_WS_HOST",
    )
    port: int = Field(default=8001, validation_alias="PORT", ge=1, le=65535)


settings = Settings()
