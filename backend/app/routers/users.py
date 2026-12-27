import uuid

from fastapi import APIRouter, HTTPException
from sqlalchemy import or_, select, update

from ..db import DB
from ..models import Booking, Goods, Truck, User
from ..schemas import Account, One, PublicProfile, Reply, UserUpdate
from ..security import CurrentUser
from ..services import REMOVED, now, remove_listing

router = APIRouter(prefix="/users", tags=["users"])


def own_account(user_id: uuid.UUID, user: User) -> None:
    if user_id != user.id:
        raise HTTPException(403, "You can only change your own account")


@router.get("/{user_id}", response_model=One[Account | PublicProfile])
def get_user(user_id: uuid.UUID, user: CurrentUser, db: DB):
    """Your own account in full, or another user's public profile."""
    if user_id == user.id:
        return {"data": Account.model_validate(user)}
    other = db.get(User, user_id)
    if other is None or not other.is_active:
        raise HTTPException(404, "User not found")
    return {"data": PublicProfile.model_validate(other)}


@router.put("/{user_id}", response_model=One[Account])
def update_user(user_id: uuid.UUID, body: UserUpdate, user: CurrentUser, db: DB):
    own_account(user_id, user)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return {"message": "Account updated", "data": user}


@router.delete("/{user_id}", response_model=Reply)
def delete_user(user_id: uuid.UUID, user: CurrentUser, db: DB):
    """Close the account and erase its personal details. Past bookings stay for the other person."""
    own_account(user_id, user)
    for model, contact in ((Truck, "driver_contact"), (Goods, "contact_person")):
        # Ordered, so that two requests lock the same rows in the same order
        for listing in db.scalars(select(model).where(model.posted_by_id == user.id).order_by(model.id).with_for_update()):
            if listing.status != REMOVED[model]:
                remove_listing(db, model, listing)
            setattr(listing, contact, None)
    mine = or_(Booking.requested_by_id == user.id, Booking.requested_to_id == user.id)
    if db.scalar(select(Booking.id).where(mine, Booking.status == "accepted")):
        raise HTTPException(409, "You have an active booking. Complete or cancel it first.")
    db.execute(update(Booking).where(Booking.requested_by_id == user.id, Booking.status == "pending")
               .values(status="cancelled", cancelled_at=now()))
    db.execute(update(Booking).where(Booking.requested_by_id == user.id).values(contact_details=None))
    user.name, user.email = "Deleted user", f"{user.id}@deleted.invalid"
    user.phone = user.license_number = user.company_name = user.gst_number = user.address = None
    user.password_hash, user.is_active = "", False
    db.commit()
    return {"message": "Account deleted"}
