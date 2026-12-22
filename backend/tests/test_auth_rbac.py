import pytest


@pytest.mark.asyncio
async def test_unauthenticated_requests_are_rejected(client):
    assert (await client.get("/api/v1/agents")).status_code == 401
    assert (await client.get("/api/v1/admin/tenants")).status_code == 401


@pytest.mark.asyncio
async def test_health_checks_database_connection(client):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "connected"}


@pytest.mark.asyncio
async def test_refresh_rotates_and_logout_revokes_session(client):
    registration = await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": "Session Tenant",
            "full_name": "Owner",
            "email": "session-owner@example.com",
            "password": "valid-password-S6!",
        },
    )
    assert registration.status_code == 201
    old_refresh = client.cookies.get("refresh_token")
    rotated = await client.post("/api/v1/auth/refresh")
    assert rotated.status_code == 200
    new_refresh = client.cookies.get("refresh_token")
    assert new_refresh != old_refresh

    client.cookies.set("refresh_token", old_refresh, path="/api/v1/auth")
    assert (await client.post("/api/v1/auth/refresh")).status_code == 401
    client.cookies.set("refresh_token", new_refresh, path="/api/v1/auth")
    assert (await client.post("/api/v1/auth/logout")).status_code == 204
    assert (await client.get("/api/v1/auth/me")).status_code == 401


@pytest.mark.asyncio
async def test_viewer_cannot_create_agents(client):
    registration = await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": "Viewer Tenant",
            "full_name": "Owner",
            "email": "owner-viewer@example.com",
            "password": "valid-password-D4!",
        },
    )
    assert registration.status_code == 201
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload
    from app.main import app
    from app.models import Role, User

    async with app.state.test_session_factory() as db:
        user = await db.scalar(
            select(User)
            .where(User.email == "owner-viewer@example.com")
            .options(selectinload(User.roles))
        )
        viewer = await db.scalar(select(Role).where(Role.name == "viewer"))
        user.roles = [viewer]
        await db.commit()
    result = await client.post("/api/v1/agents", json={"name": "Denied"})
    assert result.status_code == 403


@pytest.mark.asyncio
async def test_non_super_admin_cannot_access_admin_tenants(client):
    await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": "Client Tenant",
            "full_name": "Owner",
            "email": "client-owner@example.com",
            "password": "valid-password-E5!",
        },
    )
    response = await client.get("/api/v1/admin/tenants")
    assert response.status_code == 403


@pytest.mark.asyncio
async def test_internal_endpoints_reject_missing_or_wrong_secret(client, internal_secret):
    body = {
        "tenant_id": "00000000-0000-0000-0000-000000000001",
        "starts_at": "2030-01-01T10:00:00Z",
        "ends_at": "2030-01-01T11:00:00Z",
    }
    no_secret = await client.post("/api/v1/internal/tools/check-slots", json=body)
    wrong_secret = await client.post(
        "/api/v1/internal/tools/check-slots",
        json=body,
        headers={"X-Internal-Secret": "wrong"},
    )
    correct_secret = await client.post(
        "/api/v1/internal/tools/check-slots",
        json=body,
        headers={"X-Internal-Secret": internal_secret},
    )
    assert no_secret.status_code == 401
    assert wrong_secret.status_code == 401
    assert correct_secret.status_code == 200
