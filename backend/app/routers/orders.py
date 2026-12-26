from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.deps import get_current_user, require_operator
from app.schemas.order import (
    AdvanceOrderRequest,
    CancelOrderRequest,
    CheckoutPreviewOut,
    CheckoutPreviewRequest,
    OrderOut,
    PlaceOrderRequest,
)
from app.services import order_service


router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("/preview", response_model=CheckoutPreviewOut)
def preview_checkout(
    payload: CheckoutPreviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return order_service.preview_checkout(
        db=db,
        user=current_user,
        delivery_address=payload.delivery_address,
        delivery_city=payload.delivery_city,
        excluded_allergens=payload.excluded_allergens,
        dietary_preference=payload.dietary_preference,
    )


@router.post("", response_model=OrderOut, status_code=201)
def place_order(
    payload: PlaceOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return order_service.place_order(
        db=db,
        user=current_user,
        confirmed=payload.confirmed,
        high_value_confirmed=payload.high_value_confirmed,
        delivery_address=payload.delivery_address,
        delivery_city=payload.delivery_city,
        idempotency_key=payload.idempotency_key,
        excluded_allergens=payload.excluded_allergens,
        dietary_preference=payload.dietary_preference,
    )


@router.get("", response_model=list[OrderOut])
def list_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return order_service.list_user_orders(db, current_user)


@router.get("/{order_id}", response_model=OrderOut)
def get_order(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return order_service.get_order_details(db, current_user, order_id)


@router.post("/{order_id}/advance", response_model=OrderOut)
def advance_order(
    order_id: str,
    payload: AdvanceOrderRequest = AdvanceOrderRequest(),
    operator_user: User = Depends(require_operator),
    db: Session = Depends(get_db),
):
    return order_service.advance_order_status(
        db=db,
        actor=operator_user,
        order_id=order_id,
        target_status=payload.target_status,
        note=payload.note,
    )


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: str,
    payload: CancelOrderRequest = CancelOrderRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return order_service.cancel_order(db, current_user, order_id, payload.reason)
