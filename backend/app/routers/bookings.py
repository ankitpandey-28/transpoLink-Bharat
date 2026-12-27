"""Booking requests: pending -> accepted -> completed, or rejected / cancelled on the way."""
import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..db import DB
from ..models import Booking, Goods, Truck, User
from ..schemas import BookingCreate, BookingOut, BookingReply, Many, One, many
from ..security import CurrentUser
from ..services import OPEN, close_requests, get_listing, now

router = APIRouter(prefix="/bookings", tags=["bookings"])


def newest(*where):
    return select(Booking).where(*where).order_by(Booking.created_at.desc(), Booking.id)


def lock_booking(db: Session, booking_id: uuid.UUID, user: User) -> tuple[Booking, Truck | Goods]:
    """Lock the listing and then the booking, so two people cannot change them at the same moment."""
    booking = db.get(Booking, booking_id)
    if booking is None or user.id not in (booking.requested_by_id, booking.requested_to_id):
        raise HTTPException(404, "Booking not found")
    model, listing_id = (Truck, booking.truck_id) if booking.truck_id else (Goods, booking.goods_id)
    fresh = {"populate_existing": True}
    listing = db.scalar(select(model).where(model.id == listing_id).with_for_update().execution_options(**fresh))
    booking = db.scalar(select(Booking).where(Booking.id == booking_id).with_for_update().execution_options(**fresh))
    return booking, listing


def require_status(booking: Booking, action: str, *allowed: str) -> None:
    if booking.status not in allowed:
        raise HTTPException(409, f"Cannot {action} a booking that is {booking.status}")


def receiver_only(booking: Booking, user: User) -> None:
    if booking.requested_to_id != user.id:
        raise HTTPException(403, "Only the person who received this request can answer it")


def saved(db: Session, booking: Booking, message: str) -> dict:
    db.commit()
    db.refresh(booking)
    return {"message": message, "data": booking}


@router.post("", status_code=201, response_model=One[BookingOut])
def create_booking(body: BookingCreate, user: CurrentUser, db: DB):
    if body.booking_type == "truck-booking":
        model, listing_id, role = Truck, body.truck, "businessman"
    else:
        model, listing_id, role = Goods, body.goods, "truck_driver"
    if user.user_type != role:
        raise HTTPException(403, "Businesses book trucks and drivers book goods")
    listing = get_listing(db, model, listing_id, lock=True)
    if listing.status != OPEN[model]:
        raise HTTPException(409, "This listing is no longer available")

    booking = Booking(
        **body.model_dump(exclude={"truck", "goods", "pickup_location", "delivery_location"}),
        requested_by=user, requested_to=listing.posted_by,
    )
    if model is Truck:
        booking.truck = listing
        chosen = body.model_dump(include={"pickup_location", "delivery_location"})
        booking.pickup_location = chosen["pickup_location"] or listing.current_location
        booking.delivery_location = chosen["delivery_location"] or listing.destination_location
    else:
        booking.goods = listing
        booking.pickup_location, booking.delivery_location = listing.pickup_location, listing.delivery_location
    db.add(booking)
    return saved(db, booking, "Booking request sent successfully")


@router.get("", response_model=Many[BookingOut])
def list_bookings(
    user: CurrentUser, db: DB,
    booking_type: Annotated[Literal["truck-booking", "goods-booking"] | None, Query(alias="type")] = None,
    status: Literal["pending", "accepted", "rejected", "cancelled", "completed"] | None = None,
):
    query = newest(or_(Booking.requested_by_id == user.id, Booking.requested_to_id == user.id))
    if booking_type:
        query = query.where(Booking.booking_type == booking_type)
    if status:
        query = query.where(Booking.status == status)
    return many(db.scalars(query).all())


@router.get("/received", response_model=Many[BookingOut])
def received(user: CurrentUser, db: DB):
    """Requests waiting for this user's answer."""
    return many(db.scalars(newest(Booking.requested_to_id == user.id, Booking.status == "pending")).all())


@router.get("/sent", response_model=Many[BookingOut])
def sent(user: CurrentUser, db: DB):
    return many(db.scalars(newest(Booking.requested_by_id == user.id)).all())


@router.get("/{booking_id}", response_model=One[BookingOut])
def get_booking(booking_id: uuid.UUID, user: CurrentUser, db: DB):
    booking = db.get(Booking, booking_id)
    if booking is None or user.id not in (booking.requested_by_id, booking.requested_to_id):
        raise HTTPException(404, "Booking not found")
    return {"data": booking}


@router.put("/{booking_id}/accept", response_model=One[BookingOut])
def accept(booking_id: uuid.UUID, user: CurrentUser, db: DB, body: BookingReply | None = None):
    booking, listing = lock_booking(db, booking_id, user)
    receiver_only(booking, user)
    require_status(booking, "accept", "pending")
    model = type(listing)
    if listing.status != OPEN[model]:
        raise HTTPException(409, "This listing is no longer available")
    booking.status, booking.responded_at = "accepted", now()
    booking.response_message = body.message if body else None
    if model is Truck:
        listing.status = "booked"
    else:
        listing.status, listing.assigned_driver_id = "assigned", booking.requested_by_id
    close_requests(db, model, listing.id, "Another request was accepted", keep=booking.id)
    return saved(db, booking, "Booking accepted successfully")


@router.put("/{booking_id}/reject", response_model=One[BookingOut])
def reject(booking_id: uuid.UUID, user: CurrentUser, db: DB, body: BookingReply | None = None):
    booking, _ = lock_booking(db, booking_id, user)
    receiver_only(booking, user)
    require_status(booking, "reject", "pending")
    booking.status, booking.responded_at = "rejected", now()
    booking.response_message = body.message if body else None
    return saved(db, booking, "Booking rejected")


@router.put("/{booking_id}/cancel", response_model=One[BookingOut])
def cancel(booking_id: uuid.UUID, user: CurrentUser, db: DB):
    """The sender can withdraw a request. Once it is accepted, either person can cancel."""
    booking, listing = lock_booking(db, booking_id, user)
    require_status(booking, "cancel", "pending", "accepted")
    if booking.status == "accepted":
        listing.status = OPEN[type(listing)]
        if isinstance(listing, Goods):
            listing.assigned_driver_id = None
    elif booking.requested_by_id != user.id:
        raise HTTPException(403, "Only the person who sent this request can cancel it")
    booking.status, booking.cancelled_at = "cancelled", now()
    return saved(db, booking, "Booking cancelled")


@router.put("/{booking_id}/complete", response_model=One[BookingOut])
def complete(booking_id: uuid.UUID, user: CurrentUser, db: DB):
    booking, listing = lock_booking(db, booking_id, user)
    require_status(booking, "complete", "accepted")
    if isinstance(listing, Truck):
        listing.status, listing.total_trips = "available", listing.total_trips + 1
    else:
        listing.status = "delivered"
    booking.status, booking.completed_at = "completed", now()
    return saved(db, booking, "Booking completed")
