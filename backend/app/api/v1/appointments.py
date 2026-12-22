import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.permissions import require_permission
from app.core.tenant_context import get_tenant_context
from app.db.session import get_db
from app.models import User
from app.repositories.resources import ResourceRepository
from app.schemas import AppointmentCreate, AppointmentPatch, AppointmentResponse
from app.services.resources import ResourceService

router = APIRouter()


@router.get("", response_model=list[AppointmentResponse])
async def list_appointments(
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("appointments:read"))],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    return await ResourceService(ResourceRepository(db)).list_appointments(tenant_id, limit, offset)


@router.post("", response_model=AppointmentResponse, status_code=201)
async def create_appointment(
    payload: AppointmentCreate,
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("appointments:write"))],
):
    return await ResourceService(ResourceRepository(db)).create_appointment(tenant_id, payload)


@router.patch("/{appointment_id}", response_model=AppointmentResponse)
async def patch_appointment(
    appointment_id: uuid.UUID,
    payload: AppointmentPatch,
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("appointments:write"))],
):
    return await ResourceService(ResourceRepository(db)).update_appointment(
        tenant_id, appointment_id, payload
    )
