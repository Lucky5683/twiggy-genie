from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.deps import get_current_user
from app.schemas.cart import (
    AddCartItemRequest,
    CartOut,
    SetCartDeliveryRequest,
    UpdateCartItemRequest,
)
from app.services import cart_service


router = APIRouter(prefix="/api/cart", tags=["cart"])


@router.get("", response_model=CartOut)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return cart_service.get_cart(db, current_user)


@router.post("/items", response_model=CartOut)
def add_cart_item(
    payload: AddCartItemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return cart_service.add_item_to_cart(
        db=db,
        user=current_user,
        dish_id=payload.dish_id,
        quantity=payload.quantity,
        replace_restaurant_if_different=payload.replace_restaurant_if_different,
    )


@router.patch("/items/{dish_id}", response_model=CartOut)
def update_cart_item(
    dish_id: str,
    payload: UpdateCartItemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return cart_service.update_cart_item(db, current_user, dish_id, payload.quantity)


@router.delete("/items/{dish_id}", response_model=CartOut)
def remove_cart_item(
    dish_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return cart_service.remove_cart_item(db, current_user, dish_id)


@router.delete("", response_model=CartOut)
def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return cart_service.clear_cart(db, current_user)


@router.put("/delivery", response_model=CartOut)
def set_delivery(
    payload: SetCartDeliveryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return cart_service.set_cart_delivery(
        db, current_user, payload.delivery_address, payload.delivery_city
    )
