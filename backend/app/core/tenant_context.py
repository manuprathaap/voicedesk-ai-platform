import uuid
from datetime import UTC, datetime
from typing import Annotated

import jwt
from fastapi import Cookie, Depends, Header, HTTPException, status

from app.core.security import ACCESS_COOKIE, decode_token
from app.db.session import get_db
from app.models import User
from app.repositories.identity import IdentityRepository


async def get_current_user(
    db=Depends(get_db),
    access_cookie: Annotated[str | None, Cookie(alias=ACCESS_COOKIE)] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> User:
    token = access_cookie
    if authorization:
        scheme, _, value = authorization.partition(" ")
        if scheme.lower() == "bearer" and value:
            token = value
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    try:
        claims = decode_token(token, "access")
        user_id, session_id = uuid.UUID(claims["sub"]), uuid.UUID(claims["sid"])
    except (jwt.PyJWTError, ValueError, KeyError) as exc:
        raise HTTPException(status_code=401, detail="Invalid access token") from exc
    repository = IdentityRepository(db)
    session = await repository.get_session(session_id)
    if (
        session is None
        or session.user_id != user_id
        or session.revoked_at is not None
        or not session.user.is_active
        or session.user.tenant.status != "active"
    ):
        raise HTTPException(status_code=401, detail="Session is not active")
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if expires_at <= datetime.now(UTC):
        raise HTTPException(status_code=401, detail="Session has expired")
    return session.user


async def get_tenant_context(
    user: Annotated[User, Depends(get_current_user)],
) -> uuid.UUID:
    return user.tenant_id
