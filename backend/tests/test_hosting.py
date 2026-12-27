"""Settings that matter when the API runs on a hosting service."""
import pytest
from starlette.requests import Request

from app.config import Settings
from app.security import visitor_address


@pytest.mark.parametrize("given", ["postgres://", "postgresql://", "postgresql+psycopg://"])
def test_database_addresses_from_hosts_work(given):
    rest = "me:p%40ss@db-pooler.example.com/app?sslmode=require&channel_binding=require"
    settings = Settings(database_url=f" {given}{rest} ", jwt_secret="x" * 32)
    assert settings.database_url == f"postgresql+psycopg://{rest}"


def test_visitor_address_header_is_only_trusted_on_vercel(monkeypatch):
    request = Request({"type": "http", "client": ("10.0.0.1", 1), "headers": [(b"x-vercel-forwarded-for", b"203.0.113.7")]})
    monkeypatch.delenv("VERCEL", raising=False)
    assert visitor_address(request) == "10.0.0.1"
    monkeypatch.setenv("VERCEL", "1")
    assert visitor_address(request) == "203.0.113.7"
