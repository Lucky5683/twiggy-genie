from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.deps import get_current_user
from app.schemas.auth import TokenResponse, UserLogin, UserProfileUpdate, UserRegister, UserResponse
from app.services.auth_service import (
    authenticate_user,
    ensure_demo_user,
    register_user,
    update_user_profile,
)
from app.utils.security import create_access_token


router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    user, token = register_user(db, payload)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user, token = authenticate_user(db, payload.email, payload.password)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/demo-token", response_model=TokenResponse)
def demo_token(db: Session = Depends(get_db)):
    """Development convenience endpoint to obtain a Bearer token for the demo user."""
    user = ensure_demo_user(db)
    token = create_access_token(user.id, {"email": user.email})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.patch("/me", response_model=UserResponse)
def patch_me(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updated = update_user_profile(db, current_user, payload)
    return UserResponse.model_validate(updated)
