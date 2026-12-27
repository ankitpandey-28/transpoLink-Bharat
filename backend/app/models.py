"""Database tables. The constraints here are the last line of defence for the booking rules."""
import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKey, Index, MetaData, Numeric, String, func, text
from sqlalchemy.dialects.postgresql import JSONB, TIMESTAMP
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

VEHICLE_TYPES = ("mini-truck", "pickup", "truck", "container", "trailer", "tempo")
CARGO_TYPES = (
    "householdGoods", "constructionMaterial", "agriculturalProduce", "industrialEquipment", "fmcgGoods",
    "automobileParts", "textiles", "electronics", "perishableGoods", "chemicals", "other",
)
TRUCK_STATUSES = ("available", "booked", "maintenance", "inactive")
GOODS_STATUSES = ("posted", "paused", "assigned", "delivered", "cancelled")
BOOKING_STATUSES = ("pending", "accepted", "rejected", "cancelled", "completed")


def one_of(column: str, values: tuple[str, ...]) -> CheckConstraint:
    return CheckConstraint(f"{column} IN ({', '.join(repr(v) for v in values)})", name=column)


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention={
        "ix": "ix_%(table_name)s_%(column_0_name)s",
        "pk": "pk_%(table_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
    })
    type_annotation_map = {datetime: TIMESTAMP(timezone=True), dict: JSONB(none_as_null=True)}


class Record:
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())


class User(Record, Base):
    __tablename__ = "users"

    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(254))  # always stored in lower case
    phone: Mapped[str | None] = mapped_column(String(10))
    password_hash: Mapped[str]
    user_type: Mapped[str]
    license_number: Mapped[str | None]
    vehicle_type: Mapped[str | None]
    company_name: Mapped[str | None]
    gst_number: Mapped[str | None]
    address: Mapped[dict | None]
    is_verified: Mapped[bool] = mapped_column(server_default=text("false"))
    is_active: Mapped[bool] = mapped_column(server_default=text("true"))
    rating: Mapped[float] = mapped_column(server_default=text("0"))
    total_ratings: Mapped[int] = mapped_column(server_default=text("0"))

    __table_args__ = (
        Index("uq_users_email", "email", unique=True),
        one_of("user_type", ("truck_driver", "businessman")),
        one_of("vehicle_type", VEHICLE_TYPES),
    )


class Truck(Record, Base):
    __tablename__ = "trucks"

    posted_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    vehicle_type: Mapped[str]
    vehicle_number: Mapped[str] = mapped_column(String(20))
    vehicle_model: Mapped[str]
    capacity_weight: Mapped[float]  # kg
    capacity_volume: Mapped[float | None]  # cubic metres
    dimensions: Mapped[dict | None]
    current_location: Mapped[dict]
    destination_location: Mapped[dict | None]
    available_from: Mapped[date]
    price_per_km: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    features: Mapped[dict]
    driver_contact: Mapped[dict | None]
    notes: Mapped[str | None]
    status: Mapped[str] = mapped_column(server_default="available")
    total_trips: Mapped[int] = mapped_column(server_default=text("0"))

    posted_by: Mapped[User] = relationship(lazy="selectin")

    __table_args__ = (
        one_of("status", TRUCK_STATUSES),
        one_of("vehicle_type", VEHICLE_TYPES),
        CheckConstraint("capacity_weight > 0", name="capacity_weight"),
        CheckConstraint("price_per_km > 0", name="price_per_km"),
        # A deleted listing does not stop the same truck from being posted again
        Index("uq_trucks_vehicle_number", "vehicle_number", unique=True, postgresql_where=text("status <> 'inactive'")),
        Index("ix_trucks_status_created_at", "status", "created_at"),
    )

    @property
    def capacity(self) -> dict:
        return {"weight": self.capacity_weight, "volume": self.capacity_volume}

    @property
    def is_available(self) -> bool:
        return self.status == "available"


class Goods(Record, Base):
    __tablename__ = "goods"

    posted_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    cargo_type: Mapped[str]
    description: Mapped[str]
    weight: Mapped[float]  # kg
    quantity: Mapped[int] = mapped_column(server_default=text("1"))
    pickup_location: Mapped[dict]
    delivery_location: Mapped[dict]
    pickup_date: Mapped[date]
    delivery_date: Mapped[date | None]
    estimated_price: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    requires_refrigeration: Mapped[bool] = mapped_column(server_default=text("false"))
    requires_insurance: Mapped[bool] = mapped_column(server_default=text("false"))
    fragile: Mapped[bool] = mapped_column(server_default=text("false"))
    contact_person: Mapped[dict | None]
    notes: Mapped[str | None]
    status: Mapped[str] = mapped_column(server_default="posted")
    assigned_driver_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))

    posted_by: Mapped[User] = relationship(lazy="selectin", foreign_keys=[posted_by_id])

    __table_args__ = (
        one_of("status", GOODS_STATUSES),
        one_of("cargo_type", CARGO_TYPES),
        CheckConstraint("weight > 0", name="weight"),
        CheckConstraint("delivery_date >= pickup_date", name="dates"),
        Index("ix_goods_status_created_at", "status", "created_at"),
    )


class Booking(Record, Base):
    __tablename__ = "bookings"

    booking_type: Mapped[str]
    truck_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("trucks.id"))
    goods_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("goods.id"))
    requested_by_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    requested_to_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    status: Mapped[str] = mapped_column(server_default="pending")
    pickup_location: Mapped[dict]
    delivery_location: Mapped[dict | None]
    pickup_date: Mapped[date]
    delivery_date: Mapped[date | None]
    agreed_price: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    contact_details: Mapped[dict | None]
    notes: Mapped[str | None]
    response_message: Mapped[str | None]
    responded_at: Mapped[datetime | None]
    cancelled_at: Mapped[datetime | None]
    completed_at: Mapped[datetime | None]

    truck: Mapped[Truck | None] = relationship(lazy="selectin")
    goods: Mapped[Goods | None] = relationship(lazy="selectin")
    requested_by: Mapped[User] = relationship(lazy="selectin", foreign_keys=[requested_by_id])
    requested_to: Mapped[User] = relationship(lazy="selectin", foreign_keys=[requested_to_id])

    __table_args__ = (
        one_of("status", BOOKING_STATUSES),
        CheckConstraint(
            "(booking_type = 'truck-booking' AND truck_id IS NOT NULL AND goods_id IS NULL) OR "
            "(booking_type = 'goods-booking' AND goods_id IS NOT NULL AND truck_id IS NULL)", name="listing"),
        CheckConstraint("requested_by_id <> requested_to_id", name="different_people"),
        CheckConstraint("agreed_price > 0", name="agreed_price"),
        CheckConstraint("delivery_date >= pickup_date", name="dates"),
        # A truck or a load can have only one accepted booking at a time
        Index("uq_bookings_accepted_truck", "truck_id", unique=True, postgresql_where=text("status = 'accepted'")),
        Index("uq_bookings_accepted_goods", "goods_id", unique=True, postgresql_where=text("status = 'accepted'")),
        # and one person can have only one open request for it
        Index("uq_bookings_pending_truck", "truck_id", "requested_by_id", unique=True,
              postgresql_where=text("status = 'pending'")),
        Index("uq_bookings_pending_goods", "goods_id", "requested_by_id", unique=True,
              postgresql_where=text("status = 'pending'")),
    )

    @property
    def response(self) -> dict | None:
        return {"message": self.response_message, "responded_at": self.responded_at} if self.responded_at else None
