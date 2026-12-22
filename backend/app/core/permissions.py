from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, HTTPException

from app.core.tenant_context import get_current_user
from app.models import User


def require_permission(permission: str) -> Callable:
    async def dependency(user: Annotated[User, Depends(get_current_user)]) -> User:
        granted = {
            entry.name
            for role in user.roles
            for entry in role.permissions
        }
        if permission not in granted:
            raise HTTPException(status_code=403, detail="Permission denied")
        return user

    return dependency
