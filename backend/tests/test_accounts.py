import time

import pytest
from conftest import PASSWORD, Person, account, book


def login(person, email="business@example.com", password=PASSWORD):
    return person("POST", "/auth/login", {"email": email, "password": password})


def test_register_and_login(visitor, business):
    assert {"_id", "name", "email", "phone", "userType", "token"} <= business.data.keys()
    status, body = login(visitor, "  Business@Example.com ")
    assert status == 200
    me = Person(body["data"]).ok("GET", "/auth/me")
    assert me["_id"] == business.id
    assert not {"password", "passwordHash", "token"} & me.keys()


def test_email_is_unique_ignoring_case(visitor, business):
    status, body = visitor("POST", "/auth/register", account("x", email="BUSINESS@example.com"))
    assert (status, body["message"]) == (409, "User already exists with this email")


@pytest.mark.parametrize("email", ["name+tag@gmail.com", "someone@company.info", "a@b.photography"])
def test_ordinary_emails_are_accepted(visitor, email):
    assert visitor("POST", "/auth/register", account("x", email=email))[0] == 201


def test_odd_email_is_rejected_quickly(visitor):
    start = time.monotonic()
    assert visitor("POST", "/auth/register", account("x", email="a" * 5000 + "!"))[0] == 422
    assert time.monotonic() - start < 1


@pytest.mark.parametrize("phone,saved", [("+91 98765-43210", "9876543210"), ("098765 43210", "9876543210")])
def test_common_phone_formats(visitor, phone, saved):
    assert visitor.ok("POST", "/auth/register", account("x", phone=phone))["phone"] == saved


@pytest.mark.parametrize("change,message", [
    ({"phone": "123"}, "Please provide a valid 10-digit phone number"),
    ({"password": "short"}, "password: String should have at least 8 characters"),
    ({"password": "é" * 40}, "Password is too long"),
    ({"companyName": None}, "Businesses must provide a company name"),
    ({"userType": "admin"}, "userType: Input should be 'truck_driver' or 'businessman'"),
])
def test_invalid_registration_has_a_clear_message(visitor, change, message):
    status, body = visitor("POST", "/auth/register", account("x", **change))
    assert (status, body) == (422, {"success": False, "message": message})


def test_cannot_register_as_verified(visitor):
    assert visitor.ok("POST", "/auth/register", account("x", isVerified=True, rating=5))["isVerified"] is False


def test_wrong_password_and_unknown_email_look_the_same(visitor, business):
    wrong, unknown = login(visitor, password="nope"), login(visitor, "nobody@example.com")
    assert wrong == unknown == (401, {"success": False, "message": "Invalid credentials"})


def test_login_needs_a_text_email(visitor, business):
    assert visitor("POST", "/auth/login", {"email": {"$gt": ""}, "password": PASSWORD})[0] == 422


def test_repeated_wrong_passwords_are_blocked(visitor, business, driver):
    assert [login(visitor, password="nope")[0] for _ in range(11)] == [401] * 10 + [429]
    assert login(visitor)[0] == 429
    assert login(visitor, "driver@example.com")[0] == 200, "other accounts are not affected"


@pytest.mark.parametrize("token", ["", "abc", "eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0."])
def test_bad_tokens_are_refused(token):
    assert Person({"token": token})("GET", "/auth/me")[0] == 401


def test_other_users_private_details_are_hidden(business, driver):
    profile = business.ok("GET", f"/users/{driver.id}")
    assert profile["name"] == "driver"
    assert not {"email", "phone", "licenseNumber", "address"} & profile.keys()
    assert business.ok("GET", f"/users/{business.id}")["email"] == "business@example.com"
    assert business("GET", "/users")[0] in (404, 405), "there is no list of all users"


def test_update_own_account_only(business, driver):
    changed = business.ok("PUT", f"/users/{business.id}", {
        "name": "New", "isVerified": True, "rating": 5, "userType": "truck_driver", "email": "z@example.com"})
    assert (changed["name"], changed["isVerified"], changed["rating"], changed["userType"], changed["email"]) == (
        "New", False, 0, "businessman", "business@example.com")
    assert business("PUT", f"/users/{driver.id}", {"name": "Hacked"})[0] == 403
    assert business("DELETE", f"/users/{driver.id}")[0] == 403
    assert business("PUT", f"/users/{business.id}", {"name": None})[0] == 422


def test_deleting_an_account(visitor, business, driver, truck, goods):
    sent = book(driver, goods=goods)[1]["data"]
    received = book(business, truck=truck)[1]["data"]
    driver.ok("PUT", f"/bookings/{received['_id']}/accept")
    assert driver("DELETE", f"/users/{driver.id}")[0] == 409, "active booking"
    driver.ok("PUT", f"/bookings/{received['_id']}/complete")
    driver.ok("DELETE", f"/users/{driver.id}")

    assert driver("GET", "/auth/me")[0] == 401
    assert login(visitor, "driver@example.com")[0] == 401
    assert visitor.ok("GET", "/trucks") == []
    old = business.ok("GET", f"/bookings/{received['_id']}")
    assert old["requestedTo"]["name"] == "Deleted user" and old["requestedTo"]["phone"] is None
    assert old["truck"]["driverContact"] is None
    assert business.ok("GET", f"/bookings/{sent['_id']}")["status"] == "cancelled"
    visitor.ok("POST", "/auth/register", account("driver", "truck_driver"))
