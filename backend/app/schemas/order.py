from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class CheckoutPreviewRequest(BaseModel):
    delivery_address: str | None = Field(default=None, max_length=255)
    delivery_city: str | None = Field(default=None, max_length=80)
    excluded_allergens: list[str] | None = None
    dietary_preference: str | None = Field(default=None, pattern="^(veg|jain|egg|nonveg)$")


class CheckoutPreviewOut(BaseModel):
    can_checkout: bool
    requires_high_value_reconfirmation: bool = False
    warnings: list[str]
    blocking_reasons: list[str]
    incompatible_items: list[dict] = []
    restaurant_id: str | None
    restaurant_name: str | None
    items: list[dict]
    subtotal: int
    delivery_fee: int
    taxes: int
    discount: int
    total_amount: int
    delivery_address: str | None
    delivery_city: str | None
    estimated_eta_minutes: int | None
    is_exact_eta: bool = False
    eta_note: str | None
    dietary_and_allergen_status: str


class PlaceOrderRequest(BaseModel):
    confirmed: bool = Field(
        ...,
        description="Explicit user confirmation is required to place an order.",
    )
    high_value_confirmed: bool = Field(
        default=False,
        description="Explicit second confirmation required when total exceeds ₹2000.",
    )
    delivery_address: str | None = Field(default=None, max_length=255)
    delivery_city: str | None = Field(default=None, max_length=80)
    idempotency_key: str | None = Field(default=None, max_length=100)
    excluded_allergens: list[str] | None = None
    dietary_preference: str | None = Field(default=None, pattern="^(veg|jain|egg|nonveg)$")


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dish_id: str
    dish_name: str
    quantity: int
    unit_price: int
    line_total: int


class OrderStatusHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: str
    note: str | None
    created_at: datetime


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: int
    customer_name: str | None = None
    customer_email: str | None = None
    restaurant_id: str
    restaurant_name: str | None = None
    status: str
    subtotal: int
    delivery_fee: int
    taxes: int
    discount: int
    total_amount: int
    delivery_address: str
    delivery_city: str
    estimated_eta_minutes: int | None
    dietary_notes: str | None
    can_cancel: bool = False
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut]
    status_history: list[OrderStatusHistoryOut]


class AdvanceOrderRequest(BaseModel):
    target_status: str | None = None
    note: str | None = None


class CancelOrderRequest(BaseModel):
    reason: str = Field(default="Cancelled by user", max_length=255)
