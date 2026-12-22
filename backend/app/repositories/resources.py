import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Agent, Appointment, AuditLog, Call, Tenant


class ResourceRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_agents(self, tenant_id: uuid.UUID, limit: int, offset: int) -> list[Agent]:
        result = await self.db.scalars(
            select(Agent).where(Agent.tenant_id == tenant_id)
            .order_by(Agent.created_at.desc()).limit(limit).offset(offset)
        )
        return list(result)

    async def get_agent(self, tenant_id: uuid.UUID, agent_id: uuid.UUID) -> Agent | None:
        return await self.db.scalar(
            select(Agent).where(Agent.tenant_id == tenant_id, Agent.id == agent_id)
        )

    async def add_agent(self, agent: Agent) -> Agent:
        self.db.add(agent)
        await self.db.flush()
        return agent

    async def delete_agent(self, agent: Agent) -> None:
        await self.db.delete(agent)

    async def list_calls(self, tenant_id: uuid.UUID, limit: int, offset: int) -> list[Call]:
        result = await self.db.scalars(
            select(Call).where(Call.tenant_id == tenant_id)
            .order_by(Call.created_at.desc()).limit(limit).offset(offset)
        )
        return list(result)

    async def get_call(self, tenant_id: uuid.UUID, call_id: uuid.UUID) -> Call | None:
        return await self.db.scalar(select(Call).where(Call.tenant_id == tenant_id, Call.id == call_id))

    async def list_appointments(
        self, tenant_id: uuid.UUID, limit: int, offset: int
    ) -> list[Appointment]:
        result = await self.db.scalars(
            select(Appointment).where(Appointment.tenant_id == tenant_id)
            .order_by(Appointment.starts_at).limit(limit).offset(offset)
        )
        return list(result)

    async def get_appointment(
        self, tenant_id: uuid.UUID, appointment_id: uuid.UUID
    ) -> Appointment | None:
        return await self.db.scalar(
            select(Appointment).where(
                Appointment.tenant_id == tenant_id, Appointment.id == appointment_id
            )
        )

    async def add_appointment(self, appointment: Appointment) -> Appointment:
        self.db.add(appointment)
        await self.db.flush()
        return appointment

    async def appointments_overlap(
        self, tenant_id: uuid.UUID, starts_at: datetime, ends_at: datetime
    ) -> bool:
        return bool(await self.db.scalar(
            select(Appointment.id).where(
                Appointment.tenant_id == tenant_id,
                Appointment.status != "cancelled",
                Appointment.starts_at < ends_at,
                Appointment.ends_at > starts_at,
            ).limit(1)
        ))

    async def list_tenants(self, limit: int, offset: int) -> list[Tenant]:
        result = await self.db.scalars(select(Tenant).order_by(Tenant.created_at).limit(limit).offset(offset))
        return list(result)

    async def get_tenant(self, tenant_id: uuid.UUID) -> Tenant | None:
        return await self.db.get(Tenant, tenant_id)

    async def add_audit_log(self, log: AuditLog) -> None:
        self.db.add(log)
        await self.db.flush()

    async def list_audit_logs(
        self, limit: int, offset: int, tenant_id: uuid.UUID | None = None
    ) -> list[AuditLog]:
        query = select(AuditLog)
        if tenant_id is not None:
            query = query.where(AuditLog.tenant_id == tenant_id)
        result = await self.db.scalars(
            query.order_by(AuditLog.created_at.desc()).limit(limit).offset(offset)
        )
        return list(result)

    async def find_call_by_external_id(
        self, tenant_id: uuid.UUID, external_call_id: str
    ) -> Call | None:
        return await self.db.scalar(
            select(Call).where(
                Call.tenant_id == tenant_id, Call.external_call_id == external_call_id
            )
        )

    async def add_call(self, call: Call) -> Call:
        self.db.add(call)
        await self.db.flush()
        return call

    async def commit(self) -> None:
        await self.db.commit()

    async def rollback(self) -> None:
        await self.db.rollback()
