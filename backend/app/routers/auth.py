from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import select

from ..db import DB
from ..models import User
from ..schemas import Account, Login, One, Register, Reply, SignedIn
from ..security import CurrentUser, create_token, hash_password, login_limiter, password_matches

router = APIRouter(prefix="/auth", tags=["auth"])


def signed_in(user: User) -> SignedIn:
    return SignedIn(**Account.model_validate(user).model_dump(), token=create_token(user))


@router.post("/register", status_code=201, response_model=One[SignedIn])
def register(body: Register, db: DB):
    if db.scalar(select(User.id).where(User.email == body.email)):
        raise HTTPException(409, "User already exists with this email")
    user = User(**body.model_dump(exclude={"password"}), password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "User registered successfully", "data": signed_in(user)}


@router.post("/login", response_model=One[SignedIn])
def login(body: Login, request: Request, db: DB):
    email = body.email.strip().lower()
    key = (request.client.host if request.client else "", email)
    if not login_limiter.add(key):
        raise HTTPException(429, "Too many attempts. Please try again in 15 minutes.")
    user = db.scalar(select(User).where(User.email == email, User.is_active))
    if not password_matches(body.password, user.password_hash if user else None):
        raise HTTPException(401, "Invalid credentials")
    login_limiter.clear(key)
    return {"message": "Login successful", "data": signed_in(user)}


@router.get("/me", response_model=One[Account])
def me(user: CurrentUser):
    return {"data": user}


@router.post("/logout", response_model=Reply)
def logout(user: CurrentUser):
    """The browser forgets the token; the server keeps no session."""
    return {"message": "Logged out successfully"}
