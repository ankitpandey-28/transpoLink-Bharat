import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select

from ..db import DB
from ..models import Truck, User
from ..schemas import Availability, Many, One, Reply, TruckCreate, TruckOut, TruckUpdate, VehicleType, many
from ..security import CurrentUser, Viewer
from ..services import get_listing, get_own_listing, remove_listing

router = APIRouter(prefix="/trucks", tags=["trucks"])


def show(truck: Truck, viewer: User | None) -> TruckOut:
    out = TruckOut.model_validate(truck)
    if viewer is None:
        out.posted_by.phone = out.posted_by.email = None
        if out.driver_contact:
            out.driver_contact.phone = out.driver_contact.alternate_phone = None
    return out


def columns(body: TruckCreate | TruckUpdate) -> dict:
    values = body.model_dump(exclude_unset=isinstance(body, TruckUpdate))
    if capacity := values.pop("capacity", None):
        values |= {"capacity_weight": capacity["weight"], "capacity_volume": capacity["volume"]}
    return values


@router.get("", response_model=Many[TruckOut])
def list_trucks(
    db: DB, viewer: Viewer,
    vehicle_type: Annotated[VehicleType | None, Query(alias="vehicleType")] = None,
    city: Annotated[str | None, Query(max_length=100)] = None,
    status: Literal["available", "booked", "maintenance"] | None = None,
    mine: bool = False,
    limit: Annotated[int, Query(ge=1, le=500)] = 500,
    offset: Annotated[int, Query(ge=0, le=1_000_000)] = 0,
):
    """Available trucks by default. `mine=true` lists all of the signed-in user's trucks."""
    query = select(Truck).where(Truck.status != "inactive").order_by(Truck.created_at.desc(), Truck.id)
    if mine:
        if viewer is None:
            raise HTTPException(401, "Please sign in to continue")
        query = query.where(Truck.posted_by_id == viewer.id)
    if status or not mine:
        query = query.where(Truck.status == (status or "available"))
    if vehicle_type:
        query = query.where(Truck.vehicle_type == vehicle_type)
    if city:
        query = query.where(Truck.current_location["city"].astext.icontains(city, autoescape=True))
    return many([show(truck, viewer) for truck in db.scalars(query.limit(limit).offset(offset))])


@router.post("", status_code=201, response_model=One[TruckOut])
def create_truck(body: TruckCreate, user: CurrentUser, db: DB):
    if user.user_type != "truck_driver":
        raise HTTPException(403, "Only truck drivers can post trucks")
    truck = Truck(**columns(body), posted_by=user)
    db.add(truck)
    db.commit()
    db.refresh(truck)
    return {"message": "Truck posted successfully", "data": show(truck, user)}


@router.get("/{truck_id}", response_model=One[TruckOut])
def get_truck(truck_id: uuid.UUID, viewer: Viewer, db: DB):
    return {"data": show(get_listing(db, Truck, truck_id), viewer)}


@router.put("/{truck_id}", response_model=One[TruckOut])
def update_truck(truck_id: uuid.UUID, body: TruckUpdate, user: CurrentUser, db: DB):
    truck = get_own_listing(db, Truck, truck_id, user)
    for field, value in columns(body).items():
        setattr(truck, field, value)
    db.commit()
    db.refresh(truck)
    return {"message": "Truck updated successfully", "data": show(truck, user)}


@router.patch("/{truck_id}/availability", response_model=One[TruckOut])
def update_availability(truck_id: uuid.UUID, body: Availability, user: CurrentUser, db: DB):
    truck = get_own_listing(db, Truck, truck_id, user)
    if truck.status == "booked":
        raise HTTPException(409, "This truck has an active booking. Complete or cancel the booking first.")
    truck.status = "available" if body.is_available else "maintenance"
    db.commit()
    return {"message": "Truck availability updated successfully", "data": show(truck, user)}


@router.delete("/{truck_id}", response_model=Reply)
def delete_truck(truck_id: uuid.UUID, user: CurrentUser, db: DB):
    remove_listing(db, Truck, get_own_listing(db, Truck, truck_id, user))
    db.commit()
    return {"message": "Truck deleted successfully"}
