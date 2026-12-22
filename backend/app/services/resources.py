import uuid
from datetime import UTC, datetime

from fastapi import HTTPException

from app.models import Agent, Appointment, AuditLog, Call
from app.repositories.resources import ResourceRepository


class ResourceService:
    def __init__(self, repository: ResourceRepository):
        self.repository = repository

    async def list_agents(self, tenant_id, limit, offset):
        return await self.repository.list_agents(tenant_id, limit, offset)

    async def get_agent(self, tenant_id, agent_id):
        agent = await self.repository.get_agent(tenant_id, agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")
        return agent

    async def create_agent(self, tenant_id, data):
        agent = Agent(tenant_id=tenant_id, **data.model_dump())
        await self.repository.add_agent(agent)
        await self.repository.commit()
        return agent

    async def update_agent(self, tenant_id, agent_id, data):
        agent = await self.get_agent(tenant_id, agent_id)
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(agent, key, value)
        await self.repository.commit()
        return agent

    async def delete_agent(self, tenant_id, agent_id):
        agent = await self.get_agent(tenant_id, agent_id)
        await self.repository.delete_agent(agent)
        await self.repository.commit()

    async def list_calls(self, tenant_id, limit, offset):
        return await self.repository.list_calls(tenant_id, limit, offset)

    async def get_call(self, tenant_id, call_id):
        call = await self.repository.get_call(tenant_id, call_id)
        if not call:
            raise HTTPException(status_code=404, detail="Call not found")
        return call

    async def list_appointments(self, tenant_id, limit, offset):
        return await self.repository.list_appointments(tenant_id, limit, offset)

    async def create_appointment(self, tenant_id, data):
        if await self.repository.appointments_overlap(tenant_id, data.starts_at, data.ends_at):
            raise HTTPException(status_code=409, detail="Appointment time overlaps an existing booking")
        appointment = Appointment(tenant_id=tenant_id, **data.model_dump())
        await self.repository.add_appointment(appointment)
        await self.repository.commit()
        return appointment

    async def update_appointment(self, tenant_id, appointment_id, data):
        appointment = await self.repository.get_appointment(tenant_id, appointment_id)
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")
        updates = data.model_dump(exclude_unset=True)
        starts = updates.get("starts_at", appointment.starts_at)
        ends = updates.get("ends_at", appointment.ends_at)
        if starts.tzinfo is None:
            starts = starts.replace(tzinfo=UTC)
        if ends.tzinfo is None:
            ends = ends.replace(tzinfo=UTC)
        if starts >= ends:
            raise HTTPException(status_code=422, detail="ends_at must be later than starts_at")
        if await self.repository.appointments_overlap(tenant_id, starts, ends):
            raise HTTPException(status_code=409, detail="Appointment time overlaps an existing booking")
        for key, value in updates.items():
            setattr(appointment, key, value)
        await self.repository.commit()
        return appointment

    async def list_tenants(self, limit, offset):
        return await self.repository.list_tenants(limit, offset)

    async def update_tenant_status(self, tenant_id, status, actor_id, ip_address):
        tenant = await self.repository.get_tenant(tenant_id)
        if not tenant:
            raise HTTPException(status_code=404, detail="Tenant not found")
        tenant.status = status
        await self.repository.add_audit_log(
            AuditLog(
                actor_id=actor_id,
                tenant_id=tenant.id,
                action="tenant.status.updated",
                resource=f"tenant:{tenant.id}",
                details_json={"status": status},
                ip_address=ip_address,
                created_at=datetime.now(UTC),
            )
        )
        await self.repository.commit()
        return tenant

    async def list_audit_logs(self, limit, offset):
        return await self.repository.list_audit_logs(limit, offset)

    async def check_slots(self, tenant_id, starts_at, ends_at):
        if starts_at >= ends_at:
            raise HTTPException(status_code=422, detail="ends_at must be later than starts_at")
        available = not await self.repository.appointments_overlap(tenant_id, starts_at, ends_at)
        return {"available": available}

    async def complete_call(self, tenant_id, external_call_id, status, duration_seconds, summary):
        call = await self.repository.find_call_by_external_id(tenant_id, external_call_id)
        if call is None:
            call = Call(
                tenant_id=tenant_id,
                external_call_id=external_call_id,
                status=status,
                duration_seconds=duration_seconds,
                summary=summary,
                completed_at=datetime.now(UTC),
            )
            await self.repository.add_call(call)
        else:
            call.status = status
            call.duration_seconds = duration_seconds
            call.summary = summary
            call.completed_at = datetime.now(UTC)
        await self.repository.commit()
        return call
