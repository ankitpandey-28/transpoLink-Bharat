import pytest
from conftest import book, goods_form, truck_form


def test_posting_a_truck(driver, truck):
    assert truck["postedBy"]["_id"] == driver.id
    assert (truck["status"], truck["isAvailable"], truck["pricePerKm"], truck["capacity"]["weight"]) == (
        "available", True, 25, 4000)
    assert truck["currentLocation"]["city"] == "Delhi" and truck["features"]["gpsTracking"] is False


@pytest.mark.parametrize("cargo", ["electronics", "householdGoods", "industrialEquipment", "fmcgGoods", "other",
                                   "constructionMaterial", "automobileParts", "textiles", "agriculturalProduce", "chemicals"])
def test_every_cargo_type_in_the_form_can_be_posted(business, cargo):
    assert business.ok("POST", "/goods", goods_form(cargoType=cargo))["cargoType"] == cargo


def test_only_the_right_role_can_post(driver, business, visitor):
    assert business("POST", "/trucks", truck_form())[0] == 403
    assert driver("POST", "/goods", goods_form())[0] == 403
    assert visitor("POST", "/goods", goods_form())[0] == 401


@pytest.mark.parametrize("change", [
    {"pricePerKm": 0}, {"capacity": {"weight": None}}, {"vehicleType": "rocket"}, {"currentLocation": {"city": " "}}])
def test_invalid_trucks_are_refused(driver, change):
    status, body = driver("POST", "/trucks", truck_form(**change))
    assert status == 422 and body["message"]


def test_delivery_cannot_be_before_pickup(business, goods):
    message = "Delivery date cannot be before pickup date"
    assert business("POST", "/goods", goods_form(deliveryDate="2026-12-31")) == (409, {"success": False, "message": message})
    assert business("PUT", f"/goods/{goods['_id']}", {"deliveryDate": "2026-12-31"})[1]["message"] == message


def test_contact_details_need_sign_in(visitor, business, truck, goods):
    for path in ("/trucks", f"/trucks/{truck['_id']}", "/goods", f"/goods/{goods['_id']}"):
        text = visitor.client.get("/api" + path).text
        assert "98765" not in text and "90000" not in text and "@example.com" not in text
        assert "DL-0420110012345" not in business.client.get("/api" + path).text, "license numbers are never shared"
    assert business.ok("GET", "/trucks")[0]["driverContact"]["phone"] == "9000000001"


def test_search(visitor, truck, goods):
    found = lambda path: len(visitor.ok("GET", path))
    assert found("/trucks?vehicleType=truck&city=delh") == 1
    assert found("/trucks?vehicleType=pickup") == 0
    assert found("/trucks?city=(") == 0 and found("/trucks?city=%25") == 0, "symbols are plain text"
    assert found("/goods?from=DELHI&to=pune&cargoType=textiles") == 1
    assert found("/goods?to=delhi") == 0
    assert found("/trucks?limit=1&offset=1") == 0


def test_mine_lists_only_my_listings_in_every_status(visitor, driver, business, truck, join):
    driver.ok("PATCH", f"/trucks/{truck['_id']}/availability", {"isAvailable": False})
    assert visitor.ok("GET", "/trucks") == []
    assert [t["status"] for t in driver.ok("GET", "/trucks?mine=true")] == ["maintenance"]
    assert join("driver2", "truck_driver").ok("GET", "/trucks?mine=true") == []
    assert visitor("GET", "/trucks?mine=true")[0] == 401


def test_owner_can_edit_but_not_protected_fields(driver, business, truck):
    path = f"/trucks/{truck['_id']}"
    changed = driver.ok("PUT", path, {"pricePerKm": 30, "status": "booked", "totalTrips": 99, "postedBy": business.id})
    assert (changed["pricePerKm"], changed["status"], changed["totalTrips"], changed["postedBy"]["_id"]) == (
        30, "available", 0, driver.id)
    assert changed["vehicleModel"] == "Tata 407", "fields that are not sent stay the same"
    assert driver("PUT", path, {"currentLocation": None})[0] == 422


def test_pausing_goods(visitor, driver, business, goods):
    path, request = f"/goods/{goods['_id']}/availability", book(driver, goods=goods)[1]["data"]
    assert business.ok("PATCH", path, {"isAvailable": False})["status"] == "paused"
    assert visitor.ok("GET", "/goods") == []
    assert [g["status"] for g in business.ok("GET", "/goods?mine=true")] == ["paused"]
    assert business("PUT", f"/bookings/{request['_id']}/accept")[0] == 409
    assert business.ok("PATCH", path, {"isAvailable": True})["status"] == "posted"
    business.ok("PUT", f"/bookings/{request['_id']}/accept")


def test_booked_listings_cannot_be_edited_or_paused(driver, business, truck, goods):
    accepted = [(driver, book(business, truck=truck)[1]["data"], f"/trucks/{truck['_id']}", {"pricePerKm": 30}),
                (business, book(driver, goods=goods)[1]["data"], f"/goods/{goods['_id']}", {"weight": 5})]
    for owner, request, path, change in accepted:
        owner.ok("PUT", f"/bookings/{request['_id']}/accept")
        assert owner("PUT", path, change)[0] == 409
        assert owner("PATCH", f"{path}/availability", {"isAvailable": False})[0] == 409
        owner.ok("PUT", f"/bookings/{request['_id']}/complete")
    driver.ok("PUT", f"/trucks/{truck['_id']}", {"pricePerKm": 30})
    assert business("PATCH", f"/goods/{goods['_id']}/availability", {"isAvailable": True})[0] == 409, "delivered goods"


def test_strangers_cannot_change_listings(join, truck, goods):
    stranger = join("stranger", "truck_driver")
    for method, path, body in [("PUT", f"/trucks/{truck['_id']}", {"pricePerKm": 1}), ("DELETE", f"/trucks/{truck['_id']}", None),
                               ("PATCH", f"/trucks/{truck['_id']}/availability", {"isAvailable": False}),
                               ("PATCH", f"/goods/{goods['_id']}/availability", {"isAvailable": False}),
                               ("PUT", f"/goods/{goods['_id']}", {"weight": 1}), ("DELETE", f"/goods/{goods['_id']}", None)]:
        assert stranger(method, path, body)[0] == 403


def test_vehicle_number_is_unique_until_deleted(driver, business, truck):
    assert driver("POST", "/trucks", truck_form(" dl01ab1234 "))[0] == 409
    request = book(business, truck=truck)[1]["data"]
    driver.ok("DELETE", f"/trucks/{truck['_id']}")
    assert driver("GET", f"/trucks/{truck['_id']}")[0] == 404
    assert business.ok("GET", f"/bookings/{request['_id']}")["status"] == "rejected"
    driver.ok("POST", "/trucks", truck_form())


@pytest.mark.parametrize("path", ["/trucks/abc", "/goods/abc", "/trucks?status=inactive", "/goods?status=cancelled"])
def test_malformed_requests_are_not_server_errors(visitor, path):
    assert visitor("GET", path)[0] == 422


def test_unsavable_characters_are_not_server_errors(business):
    assert business("POST", "/goods", goods_form(description="a\u0000b"))[0] == 400
    assert business("POST", "/goods", goods_form(pickupLocation={"city": "a\u0000b"}))[0] == 400


def test_health_and_allowed_websites(visitor):
    assert visitor("GET", "/health")[0] == 200
    allowed = lambda origin: visitor.client.get("/api/health", headers={"Origin": origin}).headers.get("access-control-allow-origin")
    assert allowed("http://localhost:3000") == "http://localhost:3000"
    assert allowed("https://evil.example") is None
    assert visitor("GET", "/nothing") == (404, {"success": False, "message": "Not Found"})
