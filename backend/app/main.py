import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import DataError, IntegrityError, OperationalError
from starlette.exceptions import HTTPException

from .config import get_settings
from .db import DB
from .routers import auth, bookings, goods, trucks, users
from .schemas import Reply

log = logging.getLogger("transpolink")

app = FastAPI(title="TranspoLink Bharat API", docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().origins,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
for module in (auth, users, goods, trucks, bookings):
    app.include_router(module.router, prefix="/api")

CONSTRAINT_MESSAGES = {
    "uq_users_email": "User already exists with this email",
    "uq_trucks_vehicle_number": "A truck with this vehicle number is already listed",
    "uq_bookings_accepted_truck": "This truck is already booked",
    "uq_bookings_accepted_goods": "These goods are already booked",
    "uq_bookings_pending_truck": "You have already sent a request for this truck",
    "uq_bookings_pending_goods": "You have already sent a request for these goods",
    "ck_goods_dates": "Delivery date cannot be before pickup date",
    "ck_bookings_dates": "Delivery date cannot be before pickup date",
}


def failure(status: int, message: str) -> JSONResponse:
    """The React app shows `message` to the user."""
    return JSONResponse({"success": False, "message": message}, status)


@app.exception_handler(HTTPException)
def http_error(request: Request, error: HTTPException):
    return failure(error.status_code, str(error.detail))


@app.exception_handler(RequestValidationError)
def invalid_request(request: Request, error: RequestValidationError):
    first = error.errors()[0]
    field = ".".join(str(part) for part in first["loc"][1:])
    message = first["msg"].removeprefix("Value error, ")
    if field == "phone":
        message = "Please provide a valid 10-digit phone number"
    elif field and first["type"] != "value_error":
        message = f"{field}: {message}"
    return failure(422, message)


@app.exception_handler(IntegrityError)
def conflict(request: Request, error: IntegrityError):
    name = getattr(getattr(error.orig, "diag", None), "constraint_name", None)
    if name not in CONSTRAINT_MESSAGES:
        log.error("unexpected constraint failure: %s", name)
    return failure(409, CONSTRAINT_MESSAGES.get(name, "This conflicts with existing data"))


@app.exception_handler(DataError)
def bad_data(request: Request, error: DataError):
    return failure(400, "The request contains characters or values that cannot be saved")


@app.exception_handler(OperationalError)
def database_unavailable(request: Request, error: OperationalError):
    log.error("database unavailable: %s", error.orig)
    return failure(503, "The service is temporarily unavailable. Please try again.")


@app.get("/api/health", response_model=Reply, tags=["health"])
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"message": "TranspoLink API is running"}
