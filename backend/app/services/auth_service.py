"""User authentication and profile service."""

import jwt
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.auth import UserProfileUpdate, UserRegister
from app.services.exceptions import ServiceError
from app.services.safety_service import normalize_allergens
from app.utils.security import create_access_token, decode_access_token, hash_password, verify_password


def register_user(db: Session, payload: UserRegister) -> tuple[User, str]:
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise ServiceError("An account with this email already exists.", status_code=409)

    user = User(
        email=payload.email.lower(),
        name=payload.name.strip(),
        hashed_password=hash_password(payload.password),
        default_city=payload.default_city.strip(),
        default_address=payload.default_address.strip() if payload.default_address else None,
        dietary_preference=payload.dietary_preference,
        allergens=normalize_allergens(payload.allergens),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, {"email": user.email})
    return user, token


def authenticate_user(db: Session, email: str, password: str) -> tuple[User, str]:
    user = db.query(User).filter(User.email == email.lower()).first()
    if not user or not verify_password(password, user.hashed_password):
        raise ServiceError("Invalid email or password.", status_code=401)
    if not user.is_active:
        raise ServiceError("User account is inactive.", status_code=403)
    token = create_access_token(user.id, {"email": user.email})
    return user, token


def get_user_from_token(db: Session, token: str) -> User:
    try:
        payload = decode_access_token(token)
        sub = payload.get("sub")
        if not sub:
            raise ServiceError("Invalid authentication token.", status_code=401)
        user_id = int(sub)
    except (jwt.PyJWTError, ValueError) as exc:
        raise ServiceError("Invalid or expired authentication token.", status_code=401) from exc

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise ServiceError("Authenticated user not found or inactive.", status_code=401)
    return user


def update_user_profile(db: Session, user: User, payload: UserProfileUpdate) -> User:
    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.default_city is not None:
        user.default_city = payload.default_city.strip()
    if payload.default_address is not None:
        user.default_address = payload.default_address.strip()
    if payload.dietary_preference is not None:
        user.dietary_preference = payload.dietary_preference
    if payload.allergens is not None:
        user.allergens = normalize_allergens(payload.allergens)
    if payload.lat is not None:
        user.lat = payload.lat
    if payload.lng is not None:
        user.lng = payload.lng

    db.commit()
    db.refresh(user)
    return user


def ensure_demo_user(db: Session) -> User:
    """Create a default demo user in development if none exists."""
    demo_email = "demo@twiggygenie.local"
    user = db.query(User).filter(User.email == demo_email).first()
    if user:
        return user
    user = User(
        email=demo_email,
        name="Demo Foodie",
        hashed_password=hash_password("demo1234"),
        default_city="Bengaluru",
        default_address="MG Road, Bengaluru",
        dietary_preference="veg",
        allergens=[],
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def ensure_demo_operator(db: Session) -> User:
    """Create a demonstration admin/operator account from environment configuration."""
    from app.config import get_settings

    settings = get_settings()
    op_email = settings.demo_operator_email.strip().lower()
    user = db.query(User).filter(User.email == op_email).first()
    if user:
        return user
    user = User(
        email=op_email,
        name="Demo Operator",
        hashed_password=hash_password(settings.demo_operator_password),
        default_city="Bengaluru",
        role="admin",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
