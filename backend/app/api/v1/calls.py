import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.permissions import require_permission
from app.core.tenant_context import get_tenant_context
from app.db.session import get_db
from app.models import User
from app.repositories.resources import ResourceRepository
from app.schemas import CallResponse
from app.services.resources import ResourceService

router = APIRouter()


@router.get("", response_model=list[CallResponse])
async def list_calls(
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("calls:read"))],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    return await ResourceService(ResourceRepository(db)).list_calls(tenant_id, limit, offset)


@router.get("/{call_id}", response_model=CallResponse)
async def get_call(
    call_id: uuid.UUID,
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("calls:read"))],
):
    return await ResourceService(ResourceRepository(db)).get_call(tenant_id, call_id)
