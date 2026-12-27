"""Tests run against a real PostgreSQL database, given in TEST_DATABASE_URL. Its tables are emptied every time."""
import os

import bcrypt
import pytest

url = os.environ.get("TEST_DATABASE_URL")
if not url or not url.rsplit("/", 1)[-1].endswith("_test"):
    pytest.exit("Set TEST_DATABASE_URL to an empty database whose name ends in _test (see README)", returncode=2)
os.environ["DATABASE_URL"] = url
os.environ["JWT_SECRET"] = "only-for-tests-0123456789-0123456789"
os.environ["FRONTEND_ORIGINS"] = "http://localhost:3000"

# The cheapest hash setting keeps the tests quick
standard_gensalt = bcrypt.gensalt
bcrypt.gensalt = lambda: standard_gensalt(rounds=4)

from pathlib import Path  # noqa: E402

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.db import get_engine  # noqa: E402
from app.main import app  # noqa: E402
from app.security import login_limiter  # noqa: E402

PASSWORD = "correct horse"
DELHI = {"address": "Azadpur", "city": "Delhi", "state": "Delhi", "pincode": "110033"}
PUNE = {"address": "Hadapsar", "city": "Pune", "state": "Maharashtra", "pincode": "411028"}


@pytest.fixture(scope="session", autouse=True)
def schema():
    command.upgrade(Config(Path(__file__).parents[1] / "alembic.ini"), "head")


@pytest.fixture(autouse=True)
def clean(schema):
    login_limiter.attempts.clear()
    with get_engine().begin() as db:
        db.execute(text("TRUNCATE bookings, trucks, goods, users"))


class Person:
    """One user of the API. `person("GET", "/trucks")` returns (status code, JSON body)."""

    def __init__(self, data=None):
        self.data = data or {}
        self.id = self.data.get("_id")
        headers = {"Authorization": f"Bearer {data['token']}"} if data else {}
        self.client = TestClient(app, headers=headers)

    def __call__(self, method, path, json=None):
        response = self.client.request(method, "/api" + path, json=json)
        return response.status_code, response.json()

    def ok(self, method, path, json=None):
        status, body = self(method, path, json)
        assert status in (200, 201), body
        assert body["success"] is True
        return body.get("data")


def account(name, user_type="businessman", **extra):
    details = {"companyName": f"{name} Ltd"} if user_type == "businessman" else {
        "licenseNumber": "DL-0420110012345", "vehicleType": "truck"}
    return {"name": name, "email": f"{name}@example.com", "phone": "9876543210", "password": PASSWORD,
            "userType": user_type, **details, **extra}


@pytest.fixture
def visitor():
    return Person()


@pytest.fixture
def join(visitor):
    return lambda name, user_type="businessman": Person(visitor.ok("POST", "/auth/register", account(name, user_type)))


@pytest.fixture
def driver(join):
    return join("driver", "truck_driver")


@pytest.fixture
def business(join):
    return join("business")


def truck_form(number="DL01AB1234", **extra):
    """The same fields that the Post Truck page sends."""
    return {"vehicleType": "truck", "vehicleNumber": number, "vehicleModel": "Tata 407", "capacity": {"weight": 4000},
            "currentLocation": DELHI, "destinationLocation": PUNE, "availableFrom": "2027-01-01", "pricePerKm": 25,
            "features": {"refrigerated": False, "covered": True},
            "driverContact": {"name": "Ravi", "phone": "9000000001", "alternatePhone": ""}, "notes": "", **extra}


def goods_form(**extra):
    """The same fields that the Post Goods page sends."""
    return {"cargoType": "textiles", "description": "Cotton rolls", "weight": 900, "pickupLocation": DELHI,
            "deliveryLocation": PUNE, "pickupDate": "2027-01-02", "estimatedPrice": 15000,
            "requiresRefrigeration": False, "fragile": False,
            "contactPerson": {"name": "Asha", "phone": "9000000002"}, "notes": "", **extra}


@pytest.fixture
def truck(driver):
    return driver.ok("POST", "/trucks", truck_form())


@pytest.fixture
def goods(business):
    return business.ok("POST", "/goods", goods_form())


def book(person, *, truck=None, goods=None, **extra):
    listing = {"bookingType": "truck-booking", "truck": truck["_id"]} if truck else {
        "bookingType": "goods-booking", "goods": goods["_id"]}
    return person("POST", "/bookings", {**listing, "pickupDate": "2027-01-03", "agreedPrice": 12000.5,
                                        "contactDetails": {"name": "Me", "phone": "9000000003"}, **extra})
