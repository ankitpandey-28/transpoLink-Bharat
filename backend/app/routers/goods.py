import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import select

from ..db import DB
from ..models import Goods, User
from ..schemas import Availability, CargoType, GoodsCreate, GoodsOut, GoodsUpdate, Many, One, Reply, many
from ..security import CurrentUser, Viewer
from ..services import get_listing, get_own_listing, remove_listing, require_unbooked

router = APIRouter(prefix="/goods", tags=["goods"])


def show(goods: Goods, viewer: User | None) -> GoodsOut:
    out = GoodsOut.model_validate(goods)
    if viewer is None:
        out.posted_by.phone = out.posted_by.email = None
        if out.contact_person:
            out.contact_person.phone = None
    return out


@router.get("", response_model=Many[GoodsOut])
def list_goods(
    db: DB, viewer: Viewer,
    cargo_type: Annotated[CargoType | None, Query(alias="cargoType")] = None,
    from_city: Annotated[str | None, Query(alias="from", max_length=100)] = None,
    to_city: Annotated[str | None, Query(alias="to", max_length=100)] = None,
    status: Literal["posted", "assigned", "delivered"] | None = None,
    mine: bool = False,
    limit: Annotated[int, Query(ge=1, le=500)] = 500,
    offset: Annotated[int, Query(ge=0, le=1_000_000)] = 0,
):
    """Open goods by default. `mine=true` lists everything the signed-in user has posted."""
    query = select(Goods).where(Goods.status != "cancelled").order_by(Goods.created_at.desc(), Goods.id)
    if mine:
        if viewer is None:
            raise HTTPException(401, "Please sign in to continue")
        query = query.where(Goods.posted_by_id == viewer.id)
    if status or not mine:
        query = query.where(Goods.status == (status or "posted"))
    if cargo_type:
        query = query.where(Goods.cargo_type == cargo_type)
    if from_city:
        query = query.where(Goods.pickup_location["city"].astext.icontains(from_city, autoescape=True))
    if to_city:
        query = query.where(Goods.delivery_location["city"].astext.icontains(to_city, autoescape=True))
    return many([show(goods, viewer) for goods in db.scalars(query.limit(limit).offset(offset))])


@router.post("", status_code=201, response_model=One[GoodsOut])
def create_goods(body: GoodsCreate, user: CurrentUser, db: DB):
    if user.user_type != "businessman":
        raise HTTPException(403, "Only businesses can post goods")
    goods = Goods(**body.model_dump(), posted_by=user)
    db.add(goods)
    db.commit()
    db.refresh(goods)
    return {"message": "Goods posted successfully", "data": show(goods, user)}


@router.get("/{goods_id}", response_model=One[GoodsOut])
def get_goods(goods_id: uuid.UUID, viewer: Viewer, db: DB):
    return {"data": show(get_listing(db, Goods, goods_id), viewer)}


@router.put("/{goods_id}", response_model=One[GoodsOut])
def update_goods(goods_id: uuid.UUID, body: GoodsUpdate, user: CurrentUser, db: DB):
    goods = get_own_listing(db, Goods, goods_id, user)
    require_unbooked(goods)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(goods, field, value)
    db.commit()
    db.refresh(goods)
    return {"message": "Goods updated successfully", "data": show(goods, user)}


@router.patch("/{goods_id}/availability", response_model=One[GoodsOut])
def update_availability(goods_id: uuid.UUID, body: Availability, user: CurrentUser, db: DB):
    goods = get_own_listing(db, Goods, goods_id, user)
    require_unbooked(goods)
    goods.status = "posted" if body.is_available else "paused"
    db.commit()
    return {"message": "Goods availability updated successfully", "data": show(goods, user)}


@router.delete("/{goods_id}", response_model=Reply)
def delete_goods(goods_id: uuid.UUID, user: CurrentUser, db: DB):
    remove_listing(db, Goods, get_own_listing(db, Goods, goods_id, user))
    db.commit()
    return {"message": "Goods deleted successfully"}
