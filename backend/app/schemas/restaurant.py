from pydantic import BaseModel, ConfigDict


class RestaurantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    city: str
    cuisine: str
    description: str
    lat: float
    lng: float
    rating: float
    open_hours: str
    is_open: bool
    price_band: int
    estimated_travel_minutes: int | None = None
    eta_note: str | None = None


class RestaurantAvailabilityOut(BaseModel):
    restaurant_id: str
    name: str
    is_open: bool
    open_hours: str
    can_order: bool
    reason: str
