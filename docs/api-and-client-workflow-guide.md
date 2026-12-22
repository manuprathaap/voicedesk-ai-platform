# Voice SaaS API and Client Workflow Guide

**Reviewed:** 2026-12-21

## What is in this project

The source currently defines **23 application HTTP endpoints** and **one WebSocket endpoint**:

- Backend: 21 HTTP endpoints (20 under `/api/v1` plus `/health`).
- Voice gateway: 2 HTTP endpoints plus `WebSocket /ws/media`.
- Counts exclude FastAPI-generated documentation routes such as `/docs` and `/openapi.json`.

The frontend is a separate Next.js application. It calls the backend at `http://localhost:8000` by default. The gateway defaults to port `8001`; the backend's local Uvicorn command defaults to port `8000`.

## Services and base paths

| Component | Purpose | Default local address |
|---|---|---|
| Frontend | Client/admin web interface | `http://localhost:3000` |
| Backend API | Login, tenants, agents, calls, appointments, internal operations | `http://localhost:8000` |
| Voice gateway | Phone webhook and real-time audio bridge | `http://localhost:8001` |
| PostgreSQL | Backend persistence | Configured by the backend environment |
| Telephony provider | Sends inbound-call webhook and media WebSocket events | External |
| OpenAI Realtime | Speech/audio conversation service used by the voice gateway | External |

Interactive API documentation is available at `/docs` on each FastAPI service when running locally.

## Important: what is implemented for client access today

The backend has role and permission data, and it checks permissions on protected routes. However, the current application **does not provide an API or functional UI for inviting client users, listing workspace members, or assigning/changing their roles**. The Team page and invitation modal explicitly show that those operations are not wired up. The `Invitation` database model exists, but that alone does not provide an invitation workflow.

As a result, a platform operator can list tenants, suspend/reactivate tenants, and read audit logs if authorized. They cannot currently grant a particular client user a new role through the supported API or frontend.

## End-to-end workflows

### A. Current client signup and login

1. Apply the database migrations and seed roles/permissions.
2. A client submits `POST /api/v1/auth/register` with a tenant name, their name, email, and password.
3. The backend creates a tenant and user, assigns the user the `client_owner` role, creates a session, and sets HTTP-only access and refresh cookies.
4. The client calls `GET /api/v1/auth/me` to retrieve their user, roles, permissions, and tenant.
5. On later requests, the backend validates the session, derives the tenant from the authenticated user, and checks the permission required by the endpoint.

This is self-service tenant registration; it is not an operator-created invitation flow. Do not treat a tenant ID supplied by the browser as authorization—the backend derives tenant context from the session for tenant-scoped endpoints.

### B. Current platform-operator flow

1. Roles and permissions are created/updated by running the backend seed command.
2. In the current code, the optional bootstrap platform administrator is created only when the environment is `development` and bootstrap-admin email/password settings are configured at seed time.
3. The operator signs in through `POST /api/v1/auth/login`.
4. With `admin:tenants`, the operator can call `GET /api/v1/admin/tenants` and `PATCH /api/v1/admin/tenants/{tenant_id}/status`.
5. With `admin:audit`, the operator can call `GET /api/v1/admin/audit-logs`.
6. Suspending a tenant blocks its users from authenticating or refreshing their sessions.

There is no production platform-admin provisioning endpoint in the current API. Establish a secure production provisioning procedure before deployment; do not rely on the development-only bootstrap path.

### C. Current inbound voice-call flow

1. A caller dials the phone number configured with the telephony provider.
2. The provider sends `POST /webhooks/voice/inbound` to the voice gateway.
3. The gateway responds with XML (TwiML-style) that tells the provider to open `wss://<public-host>/ws/media`.
4. The provider sends a WebSocket `start` event, then `media` events containing base64 audio. A `stop` event ends the stream.
5. The gateway opens a WebSocket connection to OpenAI Realtime, sends caller audio, and forwards generated audio back to the provider.
6. When the AI requests `check_appointment_slots`, the current gateway implementation returns **mock sample slots**. It does not call the backend slot-check endpoint.
7. The backend has an internal call-completion endpoint, but the current gateway code does not invoke it automatically. The live call flow therefore does not currently guarantee that calls are saved in the backend.

**Current integration gaps:** the voice gateway does not use the backend's real appointment availability check, does not create appointments after a caller confirms a time, and does not report completed calls to the backend. A spoken offer of a slot is not a confirmed booking.

### D. Recommended client invitation and permission workflow (not implemented)

To grant permissions safely from the platform side, implement a server-side workflow rather than editing browser state or accepting arbitrary permission lists from a client:

1. An authenticated platform administrator verifies/creates the client tenant.
2. A tenant owner or authorized platform operator invites an email and selects an allowlisted tenant role (for example `viewer` or `agent_manager`).
3. The backend creates a single-use, expiring invitation token, stores only its hash, and sends the invitation through an approved email service.
4. The invitee accepts the invitation; the backend validates expiry, token, email, and tenant status, then creates the user and assigns the selected role.
5. The backend exposes authenticated endpoints to list members, resend/revoke invitations, deactivate members, and change roles. Every mutation is tenant-scoped and audited.
6. The backend derives permissions from the role records; it must not trust a caller-provided `permissions` array or arbitrary `tenant_id`.
7. Test both authorized and denied requests, including attempts to access another tenant's resources. Revoke sessions when disabling an account or changing access where required.

Until these APIs are built, the existing `users:manage` permission is only a seeded permission value; it does not make invitation or role assignment possible.

## Current seeded permission model

The seed data defines these permissions:

| Permission | Intended meaning |
|---|---|
| `dashboard:view` | View the tenant dashboard |
| `agents:read` | View voice agents |
| `agents:write` | Create/manage voice agents |
| `calls:read` | View call records |
| `appointments:read` | View appointments |
| `appointments:write` | Create/manage appointments |
| `users:read` | View tenant users |
| `users:manage` | Invite/manage tenant users |
| `billing:read` | View billing information |
| `billing:manage` | Manage billing/payment methods |
| `admin:tenants` | Manage platform tenants |
| `admin:users` | Manage platform users |
| `admin:credits` | Manage platform credits |
| `admin:audit` | Read platform audit logs |

The first six tenant permissions are used by current API route guards. `admin:tenants` and `admin:audit` are used by the current admin routes. User-management, billing, and platform user/credit permissions are seeded but have no corresponding implemented routes in this API.

### Role-to-permission assignments

| Role | Permissions assigned by seed |
|---|---|
| `super_admin` | All seeded permissions |
| `client_owner` | `dashboard:view`, `agents:read`, `agents:write`, `calls:read`, `appointments:read`, `appointments:write`, `users:read`, `users:manage`, `billing:read`, `billing:manage` |
| `client_admin` | `dashboard:view`, `agents:read`, `agents:write`, `calls:read`, `appointments:read`, `appointments:write`, `users:read`, `users:manage`, `billing:read` |
| `agent_manager` | `dashboard:view`, `agents:read`, `agents:write`, `calls:read`, `appointments:read`, `appointments:write` |
| `campaign_manager` | `dashboard:view`, `agents:read`, `agents:write`, `calls:read`, `appointments:read` |
| `call_operator` | `dashboard:view`, `agents:read`, `calls:read`, `appointments:read`, `appointments:write` |
| `viewer` | `dashboard:view`, `agents:read`, `calls:read`, `appointments:read`, `users:read`, `billing:read` |

These are role definitions, not an operator-facing role assignment feature. Registration assigns `client_owner`; there is no current public signup field for choosing another role.

## API endpoint inventory and examples

All backend endpoints below are prefixed with `/api/v1`. List endpoints return JSON arrays, not `{ "items": [...] }` envelopes, and accept `limit` (default 50, maximum 100) and `offset` (default 0) unless otherwise noted. Authenticated requests may use the HTTP-only access cookie; the backend also accepts an `Authorization: Bearer <access-token>` header. Internal routes require `X-Internal-Secret`.

### Gateway HTTP and WebSocket routes

| Method and path | Request | Response / purpose |
|---|---|---|
| `GET /health` (gateway) | No body | `{"status":"ok"}` |
| `POST /webhooks/voice/inbound` | Provider webhook; no JSON body is read | XML response instructing the provider to connect to the media WebSocket |
| `WebSocket /ws/media` | Provider sends `start`, `media`, `stop` events | Bidirectional audio stream; generated audio returns as provider `media` events |

Example provider event:

```json
{"event":"media","media":{"payload":"<base64 audio>"}}
```

### Backend health and authentication

| Method and path | Example request | Response |
|---|---|---|
| `GET /health` (backend) | No body | `{"status":"ok","database":"connected"}`; database failure returns 503 |
| `POST /api/v1/auth/register` | `{"tenant_name":"Acme","full_name":"Sam Lee","email":"sam@example.com","password":"a-long-password"}` | 201; `MeResponse`; sets auth cookies |
| `POST /api/v1/auth/login` | `{"email":"sam@example.com","password":"a-long-password"}` | `MeResponse`; sets auth cookies |
| `POST /api/v1/auth/refresh` | No body; refresh cookie required | `MeResponse`; rotates cookies |
| `POST /api/v1/auth/logout` | Authenticated; no body | 204; clears cookies |
| `GET /api/v1/auth/me` | Authenticated; no body | `MeResponse` |

Example `MeResponse`:

```json
{
  "user": {
    "id": "11111111-1111-4111-8111-111111111111",
    "email": "sam@example.com",
    "full_name": "Sam Lee",
    "tenant_id": "22222222-2222-4222-8222-222222222222",
    "roles": ["client_owner"],
    "permissions": ["agents:read", "agents:write", "dashboard:view"]
  },
  "tenant": {
    "id": "22222222-2222-4222-8222-222222222222",
    "name": "Acme",
    "slug": "acme-12345678",
    "status": "active"
  }
}
```

### Agents

These routes require `agents:read` or `agents:write` as indicated by the operation.

| Method and path | Request | Response / purpose |
|---|---|---|
| `GET /api/v1/agents?limit=50&offset=0` | Query parameters | Array of `AgentResponse` |
| `POST /api/v1/agents` | `{"name":"Receptionist","voice":"default","system_prompt":"Help callers book appointments."}` | 201; created `AgentResponse` |
| `GET /api/v1/agents/{agent_id}` | UUID path parameter | One `AgentResponse`; 404 if not found in tenant |
| `PATCH /api/v1/agents/{agent_id}` | For example `{"status":"paused"}` | Updated `AgentResponse` |
| `DELETE /api/v1/agents/{agent_id}` | UUID path parameter | 204 |

Example `AgentResponse`:

```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "tenant_id": "22222222-2222-4222-8222-222222222222",
  "name": "Receptionist",
  "voice": "default",
  "system_prompt": "Help callers book appointments.",
  "status": "active",
  "created_at": "2026-12-21T09:00:00Z",
  "updated_at": "2026-12-21T09:00:00Z"
}
```

### Calls

Both routes require `calls:read`.

| Method and path | Request | Response / purpose |
|---|---|---|
| `GET /api/v1/calls?limit=50&offset=0` | Query parameters | Array of `CallResponse` |
| `GET /api/v1/calls/{call_id}` | UUID path parameter | One `CallResponse`; 404 if not found in tenant |

Example call response:

```json
{
  "id": "44444444-4444-4444-8444-444444444444",
  "tenant_id": "22222222-2222-4222-8222-222222222222",
  "agent_id": null,
  "external_call_id": "call-abc",
  "phone_number": "+15551234567",
  "status": "completed",
  "duration_seconds": 95,
  "summary": "Caller asked about an appointment.",
  "created_at": "2026-12-21T09:00:00Z",
  "completed_at": "2026-12-21T09:02:00Z"
}
```

### Appointments

Listing requires `appointments:read`; creating/updating requires `appointments:write`.

| Method and path | Request | Response / purpose |
|---|---|---|
| `GET /api/v1/appointments?limit=50&offset=0` | Query parameters | Array of `AppointmentResponse` |
| `POST /api/v1/appointments` | `{"customer_name":"Alex Kim","phone_number":"+15551234567","starts_at":"2026-12-22T09:00:00Z","ends_at":"2026-12-22T09:30:00Z","notes":"New customer"}` | 201; created `AppointmentResponse`; overlapping booking returns 409 |
| `PATCH /api/v1/appointments/{appointment_id}` | For example `{"status":"confirmed"}` | Updated `AppointmentResponse` |

Example appointment response:

```json
{
  "id": "55555555-5555-4555-8555-555555555555",
  "tenant_id": "22222222-2222-4222-8222-222222222222",
  "customer_name": "Alex Kim",
  "phone_number": "+15551234567",
  "starts_at": "2026-12-22T09:00:00Z",
  "ends_at": "2026-12-22T09:30:00Z",
  "status": "scheduled",
  "notes": "New customer",
  "created_at": "2026-12-21T09:00:00Z"
}
```

### Platform administration

Tenant listing/status changes require `admin:tenants`; audit log listing requires `admin:audit`.

| Method and path | Request | Response / purpose |
|---|---|---|
| `GET /api/v1/admin/tenants?limit=50&offset=0` | Query parameters | Array of `TenantSummary` |
| `PATCH /api/v1/admin/tenants/{tenant_id}/status` | `{"status":"suspended"}` or `{"status":"active"}` | Updated `TenantSummary`; 404 if tenant is missing |
| `GET /api/v1/admin/audit-logs?limit=50&offset=0` | Query parameters | Array of audit records |

Example tenant response: `{"id":"22222222-2222-4222-8222-222222222222","name":"Acme","slug":"acme-12345678","status":"active"}`.

Example audit record:

```json
{
  "id": "66666666-6666-4666-8666-666666666666",
  "actor_id": "11111111-1111-4111-8111-111111111111",
  "tenant_id": "22222222-2222-4222-8222-222222222222",
  "action": "tenant.status.updated",
  "resource": "tenant:22222222-2222-4222-8222-222222222222",
  "details_json": {"status":"suspended"},
  "ip_address": "192.0.2.10",
  "created_at": "2026-12-21T09:00:00Z"
}
```

### Internal gateway-to-backend contracts

Both routes require the `X-Internal-Secret` header and are intended for trusted service calls, not browser clients.

| Method and path | Example request | Response / purpose |
|---|---|---|
| `POST /api/v1/internal/tools/check-slots` | `{"tenant_id":"22222222-2222-4222-8222-222222222222","starts_at":"2026-12-22T09:00:00Z","ends_at":"2026-12-22T09:30:00Z"}` | `{"available":true}` or `{"available":false}` |
| `POST /api/v1/internal/calls/complete` | `{"tenant_id":"22222222-2222-4222-8222-222222222222","external_call_id":"call-abc","status":"completed","duration_seconds":95,"summary":"Caller asked about an appointment."}` | Created/updated call record |

## DTOs and contracts

Backend request/response models include `RegisterRequest`, `LoginRequest`, `MeResponse`, `UserSummary`, `TenantSummary`, `AgentCreate`, `AgentPatch`, `AgentResponse`, `AppointmentCreate`, `AppointmentPatch`, `AppointmentResponse`, `CallResponse`, `TenantStatusPatch`, `InternalSlotCheck`, and `InternalCallComplete`. They are Pydantic models validated at the API boundary and are mutable by default. The gateway consumes provider WebSocket JSON events and emits provider-compatible JSON audio events; it does not currently have a gateway-to-backend client contract wired into its live call flow.

## Communication, authorization, and error behavior

- Frontend-to-backend calls are synchronous HTTP JSON requests and include credentials/cookies.
- The voice gateway accepts a provider HTTP webhook, then maintains a bidirectional provider WebSocket while connecting to OpenAI Realtime over WebSocket.
- Backend internal endpoints are synchronous HTTP and require a shared internal secret.
- No message broker, circuit breaker, or retry policy is evident in the inspected source.
- Backend user routes use session-backed access cookies or bearer access tokens. Role-derived permissions are checked server-side; tenant identity is derived from the authenticated user.
- The tenant admin route is globally scoped and protected by `admin:tenants`. Internal routes use a shared secret and an explicit tenant ID in the payload.
- Production backend configuration requires non-placeholder secrets and secure cookies. The source does not configure TLS termination for inbound API traffic; deploy behind a TLS-terminating reverse proxy/load balancer. The gateway-to-provider WebSocket URL is `wss://`; the actual external telephony and OpenAI account/network configuration is deployment-dependent.
- Validation errors return 422; authentication/authorization failures return 401/403; missing resources return 404; appointment overlap returns 409.

## Service technology matrix

| Component | Web/API | Data access | Discovery | Gateway role | Health/docs | Cache/metrics |
|---|---|---|---|---|---|---|
| Frontend | Next.js / React | Backend HTTP client | None found | Browser client | Next.js app | None found |
| Backend | FastAPI | SQLAlchemy async; PostgreSQL configured | None found | Business/API service | `/health`, FastAPI docs | None found |
| Voice gateway | FastAPI / WebSocket | No database access found in gateway | None found | Telephony/media bridge | `/health`, FastAPI docs | None found |
| PostgreSQL | Database service | PostgreSQL | N/A | N/A | Database connectivity checked by backend `/health` | N/A |

## Service communication sequence

<!-- mermaid-checked: every participant uses `participant Id as "Label"`, no \n in aliases/messages/notes, every alt/opt/loop closed by end, no `:` inside any alias -->
```mermaid
sequenceDiagram
    participant Caller as "Caller"
    participant Telco as "Telephony Provider"
    participant Gateway as "Voice Gateway"
    participant Realtime as "OpenAI Realtime"
    Caller->>Telco: Place inbound call
    Telco->>Gateway: POST /webhooks/voice/inbound
    Gateway-->>Telco: XML with WebSocket stream URL
    Telco->>Gateway: WebSocket start and media events
    Gateway->>Realtime: OpenAI Realtime WebSocket and session update
    Gateway->>Realtime: Forward caller audio
    Realtime->>Gateway: Tool request for appointment slots
    Gateway-->>Realtime: Mock sample slots
    Realtime-->>Gateway: Generated audio events
    Gateway-->>Telco: WebSocket media events
    Telco-->>Caller: Play generated voice
```

The backend's internal slot-check and call-completion endpoints are not invoked by this currently implemented gateway sequence.
