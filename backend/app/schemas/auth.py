from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegister(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=6, max_length=128)
    default_city: str = Field(default="Bengaluru", min_length=2, max_length=80)
    default_address: str | None = Field(default=None, max_length=255)
    dietary_preference: str | None = Field(default=None, pattern="^(veg|jain|egg|nonveg)$")
    allergens: list[str] = Field(default_factory=list)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    default_city: str | None = Field(default=None, min_length=2, max_length=80)
    default_address: str | None = Field(default=None, max_length=255)
    dietary_preference: str | None = Field(default=None, pattern="^(veg|jain|egg|nonveg)$")
    allergens: list[str] | None = None
    lat: float | None = None
    lng: float | None = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    name: str
    default_city: str
    default_address: str | None
    dietary_preference: str | None
    allergens: list[str]
    lat: float | None
    lng: float | None
    role: str
    managed_restaurant_id: str | None
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
