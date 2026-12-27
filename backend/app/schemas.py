"""What the API accepts and returns. JSON uses camelCase and `_id`, as the React app expects."""
import re
import uuid
from datetime import date, datetime
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import (
    AfterValidator, AliasGenerator, BaseModel, BeforeValidator, ConfigDict, EmailStr, Field, StringConstraints,
    model_validator,
)
from pydantic.alias_generators import to_camel

VehicleType = Literal["mini-truck", "pickup", "truck", "container", "trailer", "tempo"]
CargoType = Literal[
    "householdGoods", "constructionMaterial", "agriculturalProduce", "industrialEquipment", "fmcgGoods",
    "automobileParts", "textiles", "electronics", "perishableGoods", "chemicals", "other",
]
UserType = Literal["truck_driver", "businessman"]


def clean_phone(value):
    """Accept +91 98765-43210 and 098765 43210 as well as ten plain digits."""
    if isinstance(value, str):
        digits = re.sub(r"[\s()-]", "", value)
        return re.sub(r"^(\+91|0)(?=\d{10}$)", "", digits)
    return value


def check_password(value: str) -> str:
    if len(value.encode()) > 72:  # bcrypt cannot use more
        raise ValueError("Password is too long")
    return value


Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Note = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
Phone = Annotated[str, BeforeValidator(clean_phone), StringConstraints(pattern=r"^[0-9]{10}$")]
Email = Annotated[EmailStr, AfterValidator(str.lower)]
Password = Annotated[str, Field(min_length=8), AfterValidator(check_password)]
Amount = Annotated[float, Field(gt=0, lt=1_000_000_000, allow_inf_nan=False)]


class In(BaseModel):
    """Unknown fields such as `isVerified` or `status` are ignored, so clients cannot set them."""
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class Location(In):
    address: Note | None = None
    city: Text
    state: Text | None = None
    pincode: Annotated[str, Field(max_length=10)] | None = None


class Contact(In):
    name: Annotated[str, Field(max_length=100)] | None = None
    phone: Annotated[str, Field(max_length=20)] | None = None


class DriverContact(Contact):
    alternate_phone: Annotated[str, Field(max_length=20)] | None = None


class Register(In):
    name: Annotated[Text, Field(max_length=100)]
    email: Email
    phone: Phone
    password: Password
    user_type: UserType
    license_number: Text | None = None
    vehicle_type: VehicleType | None = None
    company_name: Text | None = None
    gst_number: Text | None = None

    @model_validator(mode="after")
    def fields_for_user_type(self):
        if self.user_type == "truck_driver":
            if not self.license_number or not self.vehicle_type:
                raise ValueError("Drivers must provide a license number and vehicle type")
            self.company_name = self.gst_number = None
        else:
            if not self.company_name:
                raise ValueError("Businesses must provide a company name")
            self.license_number = self.vehicle_type = None
        return self


class Login(In):
    email: Annotated[str, Field(max_length=254)]
    password: Annotated[str, Field(max_length=200)]


# In the update models a field may be left out, but the ones without `| None` cannot be cleared


class UserUpdate(In):
    name: Annotated[Text, Field(max_length=100)] = None
    phone: Phone = None
    license_number: Text = None
    vehicle_type: VehicleType = None
    company_name: Text = None
    gst_number: Text | None = None
    address: Location | None = None


class Capacity(In):
    weight: Amount
    volume: Amount | None = None


class Dimensions(In):
    length: Amount | None = None
    width: Amount | None = None
    height: Amount | None = None


class Features(In):
    gps_tracking: bool = False
    refrigerated: bool = False
    covered: bool = False
    insurance: bool = False
    loading_unloading: bool = False


VehicleNumber = Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, min_length=1, max_length=20)]


class TruckCreate(In):
    vehicle_type: VehicleType
    vehicle_number: VehicleNumber
    vehicle_model: Text
    capacity: Capacity
    dimensions: Dimensions | None = None
    current_location: Location
    destination_location: Location | None = None
    available_from: date
    price_per_km: Amount
    features: Features = Features()
    driver_contact: DriverContact | None = None
    notes: Note | None = None


class TruckUpdate(In):
    vehicle_type: VehicleType = None
    vehicle_number: VehicleNumber = None
    vehicle_model: Text = None
    capacity: Capacity = None
    dimensions: Dimensions | None = None
    current_location: Location = None
    destination_location: Location | None = None
    available_from: date = None
    price_per_km: Amount = None
    features: Features = None
    driver_contact: DriverContact | None = None
    notes: Note | None = None


class Availability(In):
    is_available: bool


class GoodsCreate(In):
    cargo_type: CargoType
    description: Annotated[Note, Field(min_length=1)]
    weight: Amount
    quantity: Annotated[int, Field(ge=1, le=1_000_000)] = 1
    pickup_location: Location
    delivery_location: Location
    pickup_date: date
    delivery_date: date | None = None
    estimated_price: Amount | None = None
    requires_refrigeration: bool = False
    requires_insurance: bool = False
    fragile: bool = False
    contact_person: Contact | None = None
    notes: Note | None = None


class GoodsUpdate(In):
    cargo_type: CargoType = None
    description: Annotated[Note, Field(min_length=1)] = None
    weight: Amount = None
    quantity: Annotated[int, Field(ge=1, le=1_000_000)] = None
    pickup_location: Location = None
    delivery_location: Location = None
    pickup_date: date = None
    delivery_date: date | None = None
    estimated_price: Amount | None = None
    requires_refrigeration: bool = None
    requires_insurance: bool = None
    fragile: bool = None
    contact_person: Contact | None = None
    notes: Note | None = None


class BookingCreate(In):
    """The owner of the listing receives the request, whatever `requestedTo` the client sends."""
    booking_type: Literal["truck-booking", "goods-booking"]
    truck: uuid.UUID | None = None
    goods: uuid.UUID | None = None
    pickup_location: Location | None = None
    delivery_location: Location | None = None
    pickup_date: date
    delivery_date: date | None = None
    agreed_price: Amount
    contact_details: Contact | None = None
    notes: Note | None = None

    @model_validator(mode="after")
    def has_listing(self):
        if (self.truck if self.booking_type == "truck-booking" else self.goods) is None:
            raise ValueError("Please choose what to book")
        return self


class BookingReply(In):
    message: Note | None = None


# ---- Responses ----


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True, alias_generator=AliasGenerator(serialization_alias=to_camel))


class RecordOut(Out):
    id: uuid.UUID = Field(serialization_alias="_id")


class LocationOut(Out):
    address: str | None = None
    city: str
    state: str | None = None
    pincode: str | None = None


class ContactOut(Out):
    name: str | None = None
    phone: str | None = None


class DriverContactOut(ContactOut):
    alternate_phone: str | None = None


class Person(RecordOut):
    """What other people can see. `phone` and `email` are removed for visitors who are not signed in."""
    name: str
    user_type: UserType
    company_name: str | None
    is_verified: bool
    rating: float
    phone: str | None = None
    email: str | None = None


class PublicProfile(RecordOut):
    name: str
    user_type: UserType
    company_name: str | None
    is_verified: bool
    rating: float


class Account(RecordOut):
    """A user's own account."""
    name: str
    email: str
    phone: str | None
    user_type: UserType
    license_number: str | None
    vehicle_type: str | None
    company_name: str | None
    gst_number: str | None
    address: LocationOut | None
    is_verified: bool
    rating: float
    created_at: datetime


class SignedIn(Account):
    token: str


class CapacityOut(Out):
    weight: float
    volume: float | None


class DimensionsOut(Out):
    length: float | None = None
    width: float | None = None
    height: float | None = None


class FeaturesOut(Out):
    gps_tracking: bool = False
    refrigerated: bool = False
    covered: bool = False
    insurance: bool = False
    loading_unloading: bool = False


class TruckOut(RecordOut):
    posted_by: Person
    vehicle_type: str
    vehicle_number: str
    vehicle_model: str
    capacity: CapacityOut
    dimensions: DimensionsOut | None
    current_location: LocationOut
    destination_location: LocationOut | None
    available_from: date
    price_per_km: float
    features: FeaturesOut
    driver_contact: DriverContactOut | None
    notes: str | None
    status: str
    is_available: bool
    total_trips: int
    created_at: datetime


class GoodsOut(RecordOut):
    posted_by: Person
    cargo_type: str
    description: str
    weight: float
    quantity: int
    pickup_location: LocationOut
    delivery_location: LocationOut
    pickup_date: date
    delivery_date: date | None
    estimated_price: float | None
    requires_refrigeration: bool
    requires_insurance: bool
    fragile: bool
    contact_person: ContactOut | None
    notes: str | None
    status: str
    created_at: datetime


class ReplyOut(Out):
    message: str | None
    responded_at: datetime


class BookingOut(RecordOut):
    booking_type: str
    truck: TruckOut | None
    goods: GoodsOut | None
    requested_by: Person
    requested_to: Person
    status: str
    pickup_location: LocationOut
    delivery_location: LocationOut | None
    pickup_date: date
    delivery_date: date | None
    agreed_price: float
    contact_details: ContactOut | None
    notes: str | None
    response: ReplyOut | None
    cancelled_at: datetime | None
    completed_at: datetime | None
    created_at: datetime


T = TypeVar("T")


class Reply(BaseModel):
    success: bool = True
    message: str | None = None


class One(Reply, Generic[T]):
    data: T


class Many(Reply, Generic[T]):
    count: int
    data: list[T]


def many(items: list) -> dict:
    return {"count": len(items), "data": items}
