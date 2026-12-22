import asyncio

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal, engine
from app.models import Permission, Role, Tenant, User

PERMISSIONS = {
    "dashboard:view": "View the tenant dashboard",
    "agents:read": "View voice agents",
    "agents:write": "Create and manage voice agents",
    "calls:read": "View call records",
    "appointments:read": "View appointments",
    "appointments:write": "Create and manage appointments",
    "users:read": "View tenant users",
    "users:manage": "Invite and manage tenant users",
    "billing:read": "View billing information",
    "billing:manage": "Manage billing and payment methods",
    "admin:tenants": "Manage platform tenants",
    "admin:users": "Manage platform users",
    "admin:credits": "Manage platform credits",
    "admin:audit": "Read platform audit logs",
}

ROLE_PERMISSIONS = {
    "super_admin": set(PERMISSIONS),
    "client_owner": {
        "dashboard:view", "agents:read", "agents:write", "calls:read",
        "appointments:read", "appointments:write", "users:read", "users:manage",
        "billing:read", "billing:manage",
    },
    "client_admin": {
        "dashboard:view", "agents:read", "agents:write", "calls:read",
        "appointments:read", "appointments:write", "users:read", "users:manage",
        "billing:read",
    },
    "agent_manager": {
        "dashboard:view", "agents:read", "agents:write", "calls:read",
        "appointments:read", "appointments:write",
    },
    "campaign_manager": {
        "dashboard:view", "agents:read", "agents:write", "calls:read",
        "appointments:read",
    },
    "call_operator": {
        "dashboard:view", "agents:read", "calls:read",
        "appointments:read", "appointments:write",
    },
    "viewer": {
        "dashboard:view", "agents:read", "calls:read",
        "appointments:read", "users:read", "billing:read",
    },
}

ROLE_DESCRIPTIONS = {
    "super_admin": "Platform administrator",
    "client_owner": "Tenant owner",
    "client_admin": "Tenant administrator",
    "agent_manager": "Voice agent manager",
    "campaign_manager": "Campaign manager",
    "call_operator": "Call and appointment operator",
    "viewer": "Read-only tenant user",
}


async def seed_database(db) -> None:
    permissions: dict[str, Permission] = {}
    for name, description in PERMISSIONS.items():
        permission = await db.scalar(select(Permission).where(Permission.name == name))
        if permission is None:
            permission = Permission(name=name, description=description)
            db.add(permission)
        permissions[name] = permission
        roles: dict[str, Role] = {}
    for name, description in ROLE_DESCRIPTIONS.items():
        role = await db.scalar(
            select(Role)
            .options(selectinload(Role.permissions))
            .where(Role.name == name)
        )
        new_permissions = [permissions[key] for key in sorted(ROLE_PERMISSIONS[name])]
        if role is None:
            role = Role(
                name=name,
                description=description,
                permissions=new_permissions,
            )
            db.add(role)
        else:
            role.description = description
            role.permissions = new_permissions
        roles[name] = role
    await db.flush()


    settings = get_settings()
    if settings.environment == "development" and settings.bootstrap_admin_email:
        password = settings.bootstrap_admin_password
        if password is None or len(password.get_secret_value()) < 12:
            raise ValueError("BOOTSTRAP_ADMIN_PASSWORD must contain at least 12 characters")
        existing = await db.scalar(
            select(User).where(User.email == settings.bootstrap_admin_email.lower())
        )
        if existing is None:
            tenant = Tenant(
                name="Platform Administration",
                slug="platform-admin",
            )
            db.add(tenant)
            await db.flush()
            admin = User(
                tenant_id=tenant.id,
                tenant=tenant,
                email=settings.bootstrap_admin_email.lower(),
                full_name="Platform Administrator",
                password_hash=hash_password(password.get_secret_value()),
                roles=[roles["super_admin"]],
            )
            db.add(admin)
    await db.commit()


async def main() -> None:
    async with AsyncSessionLocal() as db:
        await seed_database(db)
    await engine.dispose()
    print("Seeded roles and permissions.")


if __name__ == "__main__":
    asyncio.run(main())
