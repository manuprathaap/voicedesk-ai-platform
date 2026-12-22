import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.permissions import require_permission
from app.core.tenant_context import get_tenant_context
from app.db.session import get_db
from app.models import User
from app.repositories.resources import ResourceRepository
from app.schemas import AgentCreate, AgentPatch, AgentResponse
from app.services.resources import ResourceService

router = APIRouter()


@router.get("", response_model=list[AgentResponse])
async def list_agents(
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("agents:read"))],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    return await ResourceService(ResourceRepository(db)).list_agents(tenant_id, limit, offset)


@router.post("", response_model=AgentResponse, status_code=201)
async def create_agent(
    payload: AgentCreate,
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("agents:write"))],
):
    return await ResourceService(ResourceRepository(db)).create_agent(tenant_id, payload)


@router.get("/{agent_id}", response_model=AgentResponse)
async def get_agent(
    agent_id: uuid.UUID,
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("agents:read"))],
):
    return await ResourceService(ResourceRepository(db)).get_agent(tenant_id, agent_id)


@router.patch("/{agent_id}", response_model=AgentResponse)
async def patch_agent(
    agent_id: uuid.UUID,
    payload: AgentPatch,
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("agents:write"))],
):
    return await ResourceService(ResourceRepository(db)).update_agent(tenant_id, agent_id, payload)


@router.delete("/{agent_id}", status_code=204)
async def delete_agent(
    agent_id: uuid.UUID,
    tenant_id: Annotated[uuid.UUID, Depends(get_tenant_context)],
    db: Annotated[AsyncSession, Depends(get_db)],
    _user: Annotated[User, Depends(require_permission("agents:write"))],
):
    await ResourceService(ResourceRepository(db)).delete_agent(tenant_id, agent_id)
    return Response(status_code=204)
