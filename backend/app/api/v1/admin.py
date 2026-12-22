import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.permissions import require_permission
from app.db.session import get_db
from app.models import User
from app.repositories.resources import ResourceRepository
from app.schemas import TenantStatusPatch, TenantSummary
from app.services.resources import ResourceService

router = APIRouter()


@router.get("/tenants", response_model=list[TenantSummary])
async def list_tenants(
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("admin:tenants"))],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    return await ResourceService(ResourceRepository(db)).list_tenants(limit, offset)


@router.patch("/tenants/{tenant_id}/status", response_model=TenantSummary)
async def patch_tenant_status(
    tenant_id: uuid.UUID,
    payload: TenantStatusPatch,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    user: Annotated[User, Depends(require_permission("admin:tenants"))],
):
    ip_address = request.client.host if request.client else None
    return await ResourceService(ResourceRepository(db)).update_tenant_status(
        tenant_id, payload.status, user.id, ip_address
    )


@router.get("/audit-logs")
async def list_audit_logs(
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("admin:audit"))],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    return await ResourceService(ResourceRepository(db)).list_audit_logs(limit, offset)
