from datetime import datetime, timedelta, timezone

import pytest


@pytest.mark.asyncio
async def test_tenants_cannot_read_or_mutate_each_others_resources(client):
    tenant_a = await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": "Tenant A",
            "full_name": "Owner A",
            "email": "owner-a@example.com",
            "password": "valid-password-A1!",
        },
    )
    assert tenant_a.status_code == 201
    agent = await client.post("/api/v1/agents", json={"name": "Private agent"})
    assert agent.status_code == 201
    agent_id = agent.json()["id"]
    start = datetime.now(timezone.utc) + timedelta(days=1)
    appointment = await client.post(
        "/api/v1/appointments",
        json={
            "customer_name": "Customer A",
            "starts_at": start.isoformat(),
            "ends_at": (start + timedelta(minutes=30)).isoformat(),
        },
    )
    assert appointment.status_code == 201
    appointment_id = appointment.json()["id"]

    tenant_b = await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": "Tenant B",
            "full_name": "Owner B",
            "email": "owner-b@example.com",
            "password": "valid-password-B2!",
        },
    )
    assert tenant_b.status_code == 201

    assert (await client.get(f"/api/v1/agents/{agent_id}")).status_code == 404
    assert (await client.patch(f"/api/v1/agents/{agent_id}", json={"name": "Stolen"})).status_code == 404
    assert (await client.delete(f"/api/v1/agents/{agent_id}")).status_code == 404
    assert (
        await client.patch(
            f"/api/v1/appointments/{appointment_id}", json={"status": "cancelled"}
        )
    ).status_code == 404


@pytest.mark.asyncio
async def test_tenant_id_from_client_payload_does_not_override_session(client):
    await client.post(
        "/api/v1/auth/register",
        json={
            "tenant_name": "Trusted Tenant",
            "full_name": "Owner",
            "email": "owner@example.com",
            "password": "valid-password-C3!",
        },
    )
    response = await client.post(
        "/api/v1/agents",
        json={"name": "Scoped", "tenant_id": "00000000-0000-0000-0000-000000000001"},
    )
    assert response.status_code == 201
    assert response.json()["tenant_id"] != "00000000-0000-0000-0000-000000000001"
