from pydantic import BaseModel, Field


class AddCartItemRequest(BaseModel):
    dish_id: str = Field(min_length=1, max_length=32)
    quantity: int = Field(default=1, ge=1, le=50)
    replace_restaurant_if_different: bool = False


class UpdateCartItemRequest(BaseModel):
    quantity: int = Field(ge=0, le=50)


class SetCartDeliveryRequest(BaseModel):
    delivery_address: str = Field(min_length=3, max_length=255)
    delivery_city: str | None = Field(default=None, min_length=2, max_length=80)


class CartItemOut(BaseModel):
    id: int
    dish_id: str
    dish_name: str
    veg_type: str
    jain_friendly: bool
    allergens: list[str] | None
    quantity: int
    unit_price: int
    line_total: int
    prep_minutes: int


class CartOut(BaseModel):
    id: int
    user_id: int
    restaurant_id: str | None
    restaurant_name: str | None
    restaurant_city: str | None
    restaurant_is_open: bool | None
    delivery_address: str | None
    delivery_city: str | None
    items: list[CartItemOut]
    item_count: int
    subtotal: int
    delivery_fee: int
    taxes: int
    discount: int
    total_amount: int
    estimated_eta_minutes: int | None = None
    eta_note: str | None = None
