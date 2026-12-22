from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.internal_auth import require_internal_secret
from app.db.session import get_db
from app.repositories.resources import ResourceRepository
from app.schemas import InternalCallComplete, InternalSlotCheck
from app.services.resources import ResourceService

router = APIRouter(dependencies=[Depends(require_internal_secret)])


@router.post("/tools/check-slots")
async def check_slots(
    payload: InternalSlotCheck,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    return await ResourceService(ResourceRepository(db)).check_slots(
        payload.tenant_id, payload.starts_at, payload.ends_at
    )


@router.post("/calls/complete")
async def complete_call(
    payload: InternalCallComplete,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    return await ResourceService(ResourceRepository(db)).complete_call(
        payload.tenant_id,
        payload.external_call_id,
        payload.status,
        payload.duration_seconds,
        payload.summary,
    )
