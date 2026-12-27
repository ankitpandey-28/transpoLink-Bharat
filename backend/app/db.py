from collections.abc import Iterator
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from .config import get_settings


@lru_cache
def get_engine():
    return create_engine(get_settings().database_url, pool_pre_ping=True, connect_args={"connect_timeout": 10})


def get_db() -> Iterator[Session]:
    """One session per request. Handlers commit explicitly; anything else rolls back."""
    with Session(get_engine(), expire_on_commit=False) as db:
        yield db


DB = Annotated[Session, Depends(get_db)]
