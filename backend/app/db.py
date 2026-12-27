from collections.abc import Iterator
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from .config import get_settings


@lru_cache
def get_engine():
    # Hosted databases share connections through a pooler, where automatic prepared statements can fail
    options = {"connect_timeout": 10, "prepare_threshold": None}
    return create_engine(get_settings().database_url, pool_pre_ping=True, connect_args=options)


def get_db() -> Iterator[Session]:
    """One session per request. Handlers commit explicitly; anything else rolls back."""
    with Session(get_engine(), expire_on_commit=False) as db:
        yield db


DB = Annotated[Session, Depends(get_db)]
