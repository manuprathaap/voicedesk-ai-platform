import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Permission, Role, Session, Tenant, User


class IdentityRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_role(self, name: str) -> Role | None:
        return await self.db.scalar(
            select(Role).where(Role.name == name).options(selectinload(Role.permissions))
        )

    async def get_user_by_email(self, email: str) -> User | None:
        result = await self.db.scalar(
            select(User)
            .where(User.email == email)
            .options(
                selectinload(User.tenant),
                selectinload(User.roles).selectinload(Role.permissions),
            )
        )
        return result

    async def get_user(self, user_id: uuid.UUID) -> User | None:
        return await self.db.scalar(
            select(User)
            .where(User.id == user_id)
            .options(
                selectinload(User.tenant),
                selectinload(User.roles).selectinload(Role.permissions),
            )
        )

    async def get_session(self, session_id: uuid.UUID) -> Session | None:
        return await self.db.scalar(
            select(Session)
            .where(Session.id == session_id)
            .options(selectinload(Session.user).selectinload(User.tenant),
                     selectinload(Session.user).selectinload(User.roles).selectinload(Role.permissions))
        )

    async def get_session_for_user(self, session_id: uuid.UUID, user_id: uuid.UUID) -> Session | None:
        return await self.db.scalar(
            select(Session).where(Session.id == session_id, Session.user_id == user_id)
        )

    async def create_tenant(self, tenant: Tenant) -> Tenant:
        self.db.add(tenant)
        await self.db.flush()
        return tenant

    async def create_user(self, user: User) -> User:
        self.db.add(user)
        await self.db.flush()
        return user

    async def create_session(self, session: Session) -> Session:
        self.db.add(session)
        await self.db.flush()
        return session

    async def get_permission(self, name: str) -> Permission | None:
        return await self.db.scalar(select(Permission).where(Permission.name == name))

    async def save(self) -> None:
        await self.db.commit()

    async def rollback(self) -> None:
        await self.db.rollback()

    async def get_refresh_session(
        self, session_id: uuid.UUID, user_id: uuid.UUID, now: datetime
    ) -> Session | None:
        return await self.db.scalar(
            select(Session)
            .where(
                Session.id == session_id,
                Session.user_id == user_id,
                Session.revoked_at.is_(None),
                Session.expires_at > now,
            )
            .options(
                selectinload(Session.user).selectinload(User.tenant),
                selectinload(Session.user).selectinload(User.roles).selectinload(Role.permissions),
            )
            .with_for_update()
        )
