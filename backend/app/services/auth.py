import hmac
import re
import uuid
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.models import Session, Tenant, User
from app.repositories.identity import IdentityRepository


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:150] or "tenant"


class AuthService:
    def __init__(self, repository: IdentityRepository):
        self.repository = repository

    async def _new_session(self, user: User) -> tuple[Session, str, str]:
        settings = get_settings()
        session_id = uuid.uuid4()
        refresh_token = create_refresh_token(str(user.id), str(session_id))
        session = Session(
            id=session_id,
            user_id=user.id,
            refresh_token_hash=hash_refresh_token(refresh_token),
            expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days),
        )
        await self.repository.create_session(session)
        return session, create_access_token(str(user.id), str(session.id)), refresh_token

    async def register(self, tenant_name: str, full_name: str, email: str, password: str):
        existing = await self.repository.get_user_by_email(email.lower())
        if existing:
            raise HTTPException(status_code=409, detail="Email is already registered")
        owner_role = await self.repository.get_role("client_owner")
        if owner_role is None:
            raise HTTPException(status_code=503, detail="Role data is not initialized")
        tenant = Tenant(name=tenant_name.strip(), slug=f"{slugify(tenant_name)}-{uuid.uuid4().hex[:8]}")
        try:
            await self.repository.create_tenant(tenant)
            user = User(
                tenant_id=tenant.id,
                email=email.lower(),
                full_name=full_name.strip(),
                password_hash=hash_password(password),
                tenant=tenant,
            )
            user.roles.append(owner_role)
            await self.repository.create_user(user)
            _, access_token, refresh_token = await self._new_session(user)
            await self.repository.save()
            return user, access_token, refresh_token
        except Exception:
            await self.repository.rollback()
            raise

    async def login(self, email: str, password: str):
        user = await self.repository.get_user_by_email(email.lower())
        if not user or not user.is_active or user.tenant.status != "active":
            raise HTTPException(status_code=401, detail="Invalid email or password")
        if not verify_password(password, user.password_hash):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        _, access_token, refresh_token = await self._new_session(user)
        await self.repository.save()
        return user, access_token, refresh_token

    async def refresh(self, token: str):
        from app.core.security import decode_token
        import jwt

        try:
            claims = decode_token(token, "refresh")
            user_id = uuid.UUID(claims["sub"])
            session_id = uuid.UUID(claims["sid"])
        except (jwt.PyJWTError, ValueError, KeyError) as exc:
            raise HTTPException(status_code=401, detail="Invalid refresh token") from exc
        session = await self.repository.get_refresh_session(session_id, user_id, datetime.now(UTC))
        if not session or not hmac.compare_digest(
            session.refresh_token_hash,
            hash_refresh_token(token),
        ):
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        if not session.user.is_active or session.user.tenant.status != "active":
            raise HTTPException(status_code=401, detail="Inactive account")
        new_refresh = create_refresh_token(str(user_id), str(session_id))
        session.refresh_token_hash = hash_refresh_token(new_refresh)
        session.expires_at = datetime.now(UTC) + timedelta(days=get_settings().refresh_token_expire_days)
        access = create_access_token(str(user_id), str(session_id))
        await self.repository.save()
        return session.user, access, new_refresh

    async def logout(self, user_id: uuid.UUID, session_id: uuid.UUID) -> None:
        session = await self.repository.get_session_for_user(session_id, user_id)
        if session and not session.revoked_at:
            session.revoked_at = datetime.now(UTC)
            await self.repository.save()

