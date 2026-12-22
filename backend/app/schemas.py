import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class RegisterRequest(BaseModel):
    tenant_name: str = Field(min_length=2, max_length=160)
    full_name: str = Field(min_length=1, max_length=160)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserSummary(BaseModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    tenant_id: uuid.UUID
    roles: list[str]
    permissions: list[str]


class TenantSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    status: str


class MeResponse(BaseModel):
    user: UserSummary
    tenant: TenantSummary


class AgentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    voice: str = Field(default="default", max_length=80)
    system_prompt: str = Field(default="", max_length=20000)


class AgentPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    voice: str | None = Field(default=None, max_length=80)
    system_prompt: str | None = Field(default=None, max_length=20000)
    status: str | None = Field(default=None, pattern="^(active|paused|archived)$")

    @model_validator(mode="after")
    def reject_null_required_fields(self) -> "AgentPatch":
        for field in ("name", "voice", "system_prompt", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tenant_id: uuid.UUID
    name: str
    voice: str
    system_prompt: str
    status: str
    created_at: datetime
    updated_at: datetime


class AppointmentCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=160)
    phone_number: str | None = Field(default=None, max_length=32)
    starts_at: datetime
    ends_at: datetime
    notes: str | None = Field(default=None, max_length=10000)

    @model_validator(mode="after")
    def validate_order(self) -> "AppointmentCreate":
        if self.starts_at >= self.ends_at:
            raise ValueError("ends_at must be later than starts_at")
        if self.starts_at.tzinfo is None or self.ends_at.tzinfo is None:
            raise ValueError("appointment times must include a timezone")
        return self


class AppointmentPatch(BaseModel):
    customer_name: str | None = Field(default=None, min_length=1, max_length=160)
    phone_number: str | None = Field(default=None, max_length=32)
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    status: str | None = Field(default=None, pattern="^(scheduled|confirmed|cancelled|completed)$")
    notes: str | None = Field(default=None, max_length=10000)

    @model_validator(mode="after")
    def validate_times(self) -> "AppointmentPatch":
        for field in ("customer_name", "starts_at", "ends_at", "status"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        for value in (self.starts_at, self.ends_at):
            if value is not None and value.tzinfo is None:
                raise ValueError("appointment times must include a timezone")
        if self.starts_at is not None and self.ends_at is not None:
            if self.starts_at >= self.ends_at:
                raise ValueError("ends_at must be later than starts_at")
        return self


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tenant_id: uuid.UUID
    customer_name: str
    phone_number: str | None
    starts_at: datetime
    ends_at: datetime
    status: str
    notes: str | None
    created_at: datetime


class CallResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tenant_id: uuid.UUID
    agent_id: uuid.UUID | None
    external_call_id: str | None
    phone_number: str | None
    status: str
    duration_seconds: int | None
    summary: str | None
    created_at: datetime
    completed_at: datetime | None


class TenantStatusPatch(BaseModel):
    status: str = Field(pattern="^(active|suspended)$")


class InternalSlotCheck(BaseModel):
    tenant_id: uuid.UUID
    starts_at: datetime
    ends_at: datetime

    @model_validator(mode="after")
    def validate_times(self) -> "InternalSlotCheck":
        if self.starts_at.tzinfo is None or self.ends_at.tzinfo is None:
            raise ValueError("appointment times must include a timezone")
        if self.starts_at >= self.ends_at:
            raise ValueError("ends_at must be later than starts_at")
        return self


class InternalCallComplete(BaseModel):
    tenant_id: uuid.UUID
    external_call_id: str
    status: str = Field(default="completed", pattern="^(completed|failed)$")
    duration_seconds: int | None = Field(default=None, ge=0)
    summary: str | None = None


class Page(BaseModel):
    items: list[Any]
    limit: int
    offset: int
