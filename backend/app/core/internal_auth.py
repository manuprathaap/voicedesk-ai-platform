import hmac
from typing import Annotated

from fastapi import Header, HTTPException, status

from app.core.config import get_settings


async def require_internal_secret(
    secret: Annotated[str | None, Header(alias="X-Internal-Secret")] = None,
) -> None:
    expected = get_settings().internal_service_secret.get_secret_value()
    if not secret or not hmac.compare_digest(secret.encode(), expected.encode()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal service credentials",
        )
