# Voice SaaS backend

Python 3.12 FastAPI service using async SQLAlchemy and PostgreSQL. The backend is
isolated in this folder from the sibling voice-gateway application.

## Windows PowerShell

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
# Edit .env and set DATABASE_URL and JWT_SECRET before starting the service.
python -m alembic upgrade head
python -m app.db.seed
python -m uvicorn app.main:app --reload
```

PostgreSQL 17 must be running locally and the databases in `.env` must exist.
Set a long, unique `JWT_SECRET` and a separate `INTERNAL_SERVICE_SECRET` before
deployment. The supplied `.env` values are placeholders for local development.

Run the automated tests with:

```powershell
python -m pytest
```

The test suite uses an isolated in-memory SQLite database and does not require
PostgreSQL. Production schema changes are managed only through Alembic.

## Architecture

Requests flow through `app/api/v1` routers, `app/services`, and
`app/repositories` into the async SQLAlchemy session. Tenant identity for user
routes is derived from the active, database-backed session, never from request
tenant headers or payloads. Internal gateway endpoints authenticate separately
with `X-Internal-Secret`.
