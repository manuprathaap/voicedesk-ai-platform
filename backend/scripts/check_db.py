import asyncio
from urllib.parse import urlsplit

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import settings


def database_label(name: str, url: str) -> str:
    parsed = urlsplit(url)
    host = parsed.hostname or "unknown"
    port = parsed.port or "default"
    database = parsed.path.lstrip("/") or "unknown"
    return f"{name} ({host}:{port}/{database})"


async def check_database(name: str, url: str) -> None:
    print(database_label(name, url))
    engine = create_async_engine(url, pool_pre_ping=True)
    try:
        async with engine.connect() as connection:
            version = await connection.scalar(text("SELECT version();"))
            rows = await connection.execute(
                text(
                    "SELECT table_name "
                    "FROM information_schema.tables "
                    "WHERE table_schema = 'public' "
                    "ORDER BY table_name"
                )
            )
            tables = [row[0] for row in rows]
            print(f"  PostgreSQL version: {version}")
            print(f"  public tables: {tables}")
    except Exception as exc:
        print(f"  Connection failed: {type(exc).__name__}: {exc}")
    finally:
        await engine.dispose()


async def main() -> None:
    await check_database("DATABASE_URL", settings.database_url)
    await check_database("TEST_DATABASE_URL", settings.test_database_url)


if __name__ == "__main__":
    asyncio.run(main())
