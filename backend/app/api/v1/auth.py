from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    REFRESH_COOKIE,
    clear_auth_cookies,
    decode_token,
    set_auth_cookies,
)
from app.core.tenant_context import get_current_user
from app.db.session import get_db
from app.models import User
from app.repositories.identity import IdentityRepository
from app.schemas import LoginRequest, MeResponse, RegisterRequest, TenantSummary, UserSummary
from app.services.auth import AuthService
import jwt

router = APIRouter()


def user_summary(user: User) -> UserSummary:
    roles = sorted({role.name for role in user.roles})
    permissions = sorted({permission.name for role in user.roles for permission in role.permissions})
    return UserSummary(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        tenant_id=user.tenant_id,
        roles=roles,
        permissions=permissions,
    )


@router.post("/register", response_model=MeResponse, status_code=201)
async def register(
    payload: RegisterRequest,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    user, access, refresh = await AuthService(IdentityRepository(db)).register(
        payload.tenant_name, payload.full_name, str(payload.email), payload.password
    )
    set_auth_cookies(response, access, refresh)
    return MeResponse(
        user=user_summary(user),
        tenant=TenantSummary.model_validate(user.tenant),
    )


@router.post("/login", response_model=MeResponse)
async def login(
    payload: LoginRequest,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    user, access, refresh = await AuthService(IdentityRepository(db)).login(
        str(payload.email), payload.password
    )
    set_auth_cookies(response, access, refresh)
    return MeResponse(user=user_summary(user), tenant=TenantSummary.model_validate(user.tenant))


@router.post("/refresh", response_model=MeResponse)
async def refresh(
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
    refresh_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE)] = None,
):
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh token required")
    user, access, rotated_refresh = await AuthService(IdentityRepository(db)).refresh(refresh_token)
    set_auth_cookies(response, access, rotated_refresh)
    return MeResponse(user=user_summary(user), tenant=TenantSummary.model_validate(user.tenant))


@router.post("/logout", status_code=204)
async def logout(
    request: Request,
    response: Response,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    token = request.cookies.get("access_token")
    if not token:
        authorization = request.headers.get("authorization", "")
        scheme, _, value = authorization.partition(" ")
        token = value if scheme.lower() == "bearer" else None
    if token:
        try:
            claims = decode_token(token, "access")
            import uuid

            await AuthService(IdentityRepository(db)).logout(user.id, uuid.UUID(claims["sid"]))
        except (jwt.PyJWTError, KeyError, ValueError):
            raise HTTPException(status_code=401, detail="Invalid access token")
    clear_auth_cookies(response)
    response.status_code = 204


@router.get("/me", response_model=MeResponse)
async def me(user: Annotated[User, Depends(get_current_user)]):
    return MeResponse(user=user_summary(user), tenant=TenantSummary.model_validate(user.tenant))
