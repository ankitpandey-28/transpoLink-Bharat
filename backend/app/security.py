"""Passwords, sign-in tokens and the limit on wrong passwords."""
import os
import time
import uuid
from datetime import datetime, timedelta, timezone
from threading import Lock
from typing import Annotated

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import get_settings
from .db import DB
from .models import User

bearer = HTTPBearer(auto_error=False)
# Checked when the email is unknown, so that response times do not reveal who has an account
UNKNOWN_USER_HASH = bcrypt.hashpw(b"unknown user", bcrypt.gensalt()).decode()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def password_matches(password: str, password_hash: str | None) -> bool:
    raw = password.encode()
    matches = bcrypt.checkpw(raw[:72], (password_hash or UNKNOWN_USER_HASH).encode())
    return matches and password_hash is not None and len(raw) <= 72


def create_token(user: User) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    claims = {"sub": str(user.id), "iat": now, "exp": now + timedelta(days=settings.jwt_expire_days)}
    return jwt.encode(claims, settings.jwt_secret, algorithm="HS256")


def find_viewer(db: DB, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> User | None:
    """The signed-in user, or None for a visitor or an expired token."""
    if credentials is None:
        return None
    try:
        claims = jwt.decode(credentials.credentials, get_settings().jwt_secret, algorithms=["HS256"],
                            options={"require": ["exp", "sub"]})
        user = db.get(User, uuid.UUID(claims["sub"]))
    except (jwt.InvalidTokenError, ValueError):
        return None
    return user if user and user.is_active else None


Viewer = Annotated[User | None, Depends(find_viewer)]


def require_user(viewer: Viewer) -> User:
    if viewer is None:
        raise HTTPException(401, "Please sign in to continue")
    return viewer


CurrentUser = Annotated[User, Depends(require_user)]


def visitor_address(request: Request) -> str:
    """Vercel sets this header itself, so visitors cannot fake it there. Elsewhere it must not be trusted."""
    if os.environ.get("VERCEL") and (address := request.headers.get("x-vercel-forwarded-for")):
        return address
    return request.client.host if request.client else ""


class AttemptLimiter:
    """Allows a number of attempts per key in a time window. Kept in memory, so each server process counts alone."""

    def __init__(self, limit: int, seconds: int):
        self.limit, self.seconds = limit, seconds
        self.attempts: dict[tuple, list[float]] = {}
        self.lock = Lock()

    def add(self, key: tuple) -> bool:
        """Count one attempt. Returns False when the limit is already reached."""
        with self.lock:
            cutoff = time.monotonic() - self.seconds
            if len(self.attempts) > 10_000:
                self.attempts = {k: v for k, v in self.attempts.items() if v[-1] > cutoff}
            recent = [t for t in self.attempts.get(key, []) if t > cutoff]
            if len(recent) >= self.limit:
                return False
            self.attempts[key] = [*recent, time.monotonic()]
            return True

    def clear(self, key: tuple) -> None:
        with self.lock:
            self.attempts.pop(key, None)


login_limiter = AttemptLimiter(limit=10, seconds=15 * 60)
