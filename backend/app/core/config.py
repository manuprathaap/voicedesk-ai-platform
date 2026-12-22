from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import NoDecode
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/voice_saas"
    test_database_url: str = (
        "postgresql+asyncpg://postgres:YOUR_PASSWORD@localhost:5432/voice_saas_test"
    )
    jwt_secret: SecretStr = SecretStr("replace-with-long-random-secret")
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=30, gt=0)
    refresh_token_expire_days: int = Field(default=7, gt=0)
    internal_service_secret: SecretStr = SecretStr("replace-with-internal-hmac-secret")
    cors_origins: Annotated[list[str], NoDecode] = ["http://localhost:3000"]
    cookie_secure: bool = False
    environment: str = "development"
    bootstrap_admin_email: str | None = None
    bootstrap_admin_password: SecretStr | None = None

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_cors_origins(cls, value):
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def require_production_secrets(self):
        if self.environment.lower() != "development":
            if len(self.jwt_secret.get_secret_value()) < 32:
                raise ValueError("JWT_SECRET must be at least 32 characters outside development")
            if self.jwt_secret.get_secret_value().startswith("replace-with-"):
                raise ValueError("JWT_SECRET must not use a placeholder outside development")
            if self.internal_service_secret.get_secret_value().startswith("replace-with-"):
                raise ValueError("INTERNAL_SERVICE_SECRET must not use a placeholder outside development")
            if len(self.internal_service_secret.get_secret_value()) < 32:
                raise ValueError("INTERNAL_SERVICE_SECRET must be at least 32 characters outside development")
            if not self.cookie_secure:
                raise ValueError("COOKIE_SECURE must be true outside development")
        return self

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
