from concurrent.futures import ThreadPoolExecutor

import pytest
from conftest import book, goods_form, truck_form


def status_of(person, kind, listing):
    return person.ok("GET", f"/{kind}/{listing['_id']}")["status"]


def test_truck_booking_from_request_to_completion(driver, business, truck):
    request = book(business, truck=truck)[1]["data"]
    assert (request["status"], request["agreedPrice"], request["deliveryLocation"]["city"]) == ("pending", 12000.5, "Pune")
    assert [b["_id"] for b in driver.ok("GET", "/bookings/received")] == [request["_id"]]

    accepted = driver.ok("PUT", f"/bookings/{request['_id']}/accept", {"message": "See you there"})
    assert accepted["response"]["message"] == "See you there"
    assert status_of(driver, "trucks", truck) == "booked"
    # The person who accepted still sees it
    assert [b["status"] for b in driver.ok("GET", "/bookings")] == ["accepted"]
    assert [b["status"] for b in business.ok("GET", "/bookings/sent")] == ["accepted"]

    driver.ok("PUT", f"/bookings/{request['_id']}/complete")
    done = driver.ok("GET", f"/trucks/{truck['_id']}")
    assert (done["status"], done["totalTrips"]) == ("available", 1)


def test_goods_booking(driver, business, goods):
    request = book(driver, goods=goods, pickupLocation={"city": "Elsewhere"})[1]["data"]
    assert request["pickupLocation"]["city"] == "Delhi", "taken from the listing"
    business.ok("PUT", f"/bookings/{request['_id']}/accept")
    assert status_of(business, "goods", goods) == "assigned"
    business.ok("PUT", f"/bookings/{request['_id']}/complete")
    assert status_of(business, "goods", goods) == "delivered"


@pytest.mark.parametrize("canceller", ["driver", "business"])
def test_cancelling_frees_the_truck(driver, business, truck, canceller):
    request = book(business, truck=truck)[1]["data"]
    driver.ok("PUT", f"/bookings/{request['_id']}/accept")
    {"driver": driver, "business": business}[canceller].ok("PUT", f"/bookings/{request['_id']}/cancel")
    assert status_of(driver, "trucks", truck) == "available"
    assert book(business, truck=truck)[0] == 201


def test_only_one_request_can_be_accepted(driver, business, truck, join):
    first, second = book(business, truck=truck)[1]["data"], book(join("other"), truck=truck)[1]["data"]
    driver.ok("PUT", f"/bookings/{first['_id']}/accept")
    assert driver("PUT", f"/bookings/{second['_id']}/accept")[0] == 409
    assert driver.ok("GET", f"/bookings/{second['_id']}")["status"] == "rejected"
    assert book(join("late"), truck=truck)[0] == 409


def test_accepting_two_requests_at_the_same_moment(driver, truck, join):
    for _ in range(5):
        requests = [book(join(f"b{_}{n}"), truck=truck)[1]["data"]["_id"] for n in range(4)]
        with ThreadPoolExecutor(4) as pool:
            results = list(pool.map(lambda i: driver("PUT", f"/bookings/{i}/accept")[0], requests))
        assert sorted(results) == [200, 409, 409, 409]
        driver.ok("PUT", f"/bookings/{requests[results.index(200)]}/complete")


def test_request_goes_to_the_owner_not_to_whoever_is_named(driver, business, truck):
    request = book(business, truck=truck, requestedTo=business.id)[1]["data"]
    assert request["requestedTo"]["_id"] == driver.id
    assert business("PUT", f"/bookings/{request['_id']}/accept")[0] == 403
    assert status_of(driver, "trucks", truck) == "available"


def test_roles_and_duplicates(driver, business, truck, goods, visitor):
    assert book(driver, truck=truck)[0] == 403
    assert book(business, goods=goods)[0] == 403
    assert book(visitor, truck=truck)[0] == 401
    assert book(business, truck=truck)[0] == 201
    assert book(business, truck=truck) == (409, {"success": False, "message": "You have already sent a request for this truck"})
    assert business("POST", "/bookings", {"bookingType": "truck-booking", "pickupDate": "2027-01-01", "agreedPrice": 1})[0] == 422
    assert book(business, truck={"_id": goods["_id"]})[0] == 404


def test_strangers_cannot_see_or_change_a_booking(business, truck, join):
    path = f"/bookings/{book(business, truck=truck)[1]['data']['_id']}"
    stranger = join("stranger")
    assert stranger("GET", path)[0] == 404
    assert {stranger("PUT", f"{path}/{action}")[0] for action in ("accept", "reject", "cancel", "complete")} == {404}
    assert stranger.ok("GET", "/bookings") == []


def test_finished_bookings_cannot_change(driver, business, truck):
    path = f"/bookings/{book(business, truck=truck)[1]['data']['_id']}"
    assert business("PUT", path + "/complete")[0] == 409, "not accepted yet"
    assert driver("PUT", path + "/cancel")[0] == 403, "the receiver rejects instead"
    driver.ok("PUT", path + "/accept")
    driver.ok("PUT", path + "/complete")
    for action in ("accept", "reject", "cancel", "complete"):
        assert driver("PUT", f"{path}/{action}")[0] == 409


def test_rejecting(driver, business, truck):
    path = f"/bookings/{book(business, truck=truck)[1]['data']['_id']}"
    assert business("PUT", path + "/reject")[0] == 403
    assert driver.ok("PUT", path + "/reject", {"message": "Busy"})["response"]["message"] == "Busy"
    assert status_of(driver, "trucks", truck) == "available"


def test_booked_listings_cannot_be_removed_or_reopened(driver, business, truck):
    driver.ok("PUT", f"/bookings/{book(business, truck=truck)[1]['data']['_id']}/accept")
    assert driver("DELETE", f"/trucks/{truck['_id']}")[0] == 409
    assert driver("PATCH", f"/trucks/{truck['_id']}/availability", {"isAvailable": True})[0] == 409


def test_filters(driver, business, truck, goods):
    book(business, truck=truck)
    book(driver, goods=goods)
    assert len(driver.ok("GET", "/bookings")) == 2
    assert len(driver.ok("GET", "/bookings?type=goods-booking&status=pending")) == 1
    assert driver.ok("GET", "/bookings?status=accepted") == []
