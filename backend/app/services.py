"""Rules shared by several routes. Listings are always locked before bookings, so requests cannot deadlock."""
import uuid
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .models import Booking, Goods, Truck, User

OPEN = {Truck: "available", Goods: "posted"}
REMOVED = {Truck: "inactive", Goods: "cancelled"}
LABEL = {Truck: "Truck", Goods: "Goods"}


def now() -> datetime:
    return datetime.now(timezone.utc)


def booking_column(model):
    return Booking.truck_id if model is Truck else Booking.goods_id


def get_listing(db: Session, model, listing_id: uuid.UUID, *, lock: bool = False):
    query = select(model).where(model.id == listing_id, model.status != REMOVED[model])
    if lock:
        query = query.with_for_update().execution_options(populate_existing=True)
    listing = db.scalar(query)
    if listing is None:
        raise HTTPException(404, f"{LABEL[model]} not found")
    return listing


def get_own_listing(db: Session, model, listing_id: uuid.UUID, user: User):
    listing = get_listing(db, model, listing_id, lock=True)
    if listing.posted_by_id != user.id:
        raise HTTPException(403, "You can only change your own listings")
    return listing


def require_unbooked(listing) -> None:
    """The people in a booking agreed to the listing as it was, so it stays unchanged."""
    if listing.status in ("booked", "assigned"):
        raise HTTPException(409, "This listing has an active booking. Complete or cancel the booking first.")
    if listing.status == "delivered":
        raise HTTPException(409, "These goods have already been delivered")


def close_requests(db: Session, model, listing_id: uuid.UUID, message: str, *, keep: uuid.UUID | None = None) -> None:
    """Reject the requests still waiting for a listing that is no longer open."""
    query = update(Booking).where(booking_column(model) == listing_id, Booking.status == "pending")
    if keep:
        query = query.where(Booking.id != keep)
    db.execute(query.values(status="rejected", response_message=message, responded_at=now()))


def remove_listing(db: Session, model, listing) -> None:
    """Hide a listing but keep the row, because past bookings refer to it."""
    if db.scalar(select(Booking.id).where(booking_column(model) == listing.id, Booking.status == "accepted")):
        raise HTTPException(409, "This listing has an active booking. Complete or cancel the booking first.")
    listing.status = REMOVED[model]
    close_requests(db, model, listing.id, "This listing was removed")
