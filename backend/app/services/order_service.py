"""Checkout validation, order placement, and simulated order lifecycle service."""

import uuid
from sqlalchemy.orm import Session, joinedload

from app.models.cart import Cart, CartItem
from app.models.order import (
    CANCELLABLE_STATUSES,
    ORDER_STATUS_FLOW,
    Order,
    OrderItem,
    OrderStatusHistory,
)
from app.models.user import User
from app.schemas.order import CheckoutPreviewOut, OrderOut
from app.services.cart_service import get_cart
from app.services.exceptions import ServiceError
from app.services.safety_service import check_dish_safety, normalize_allergens


HIGH_VALUE_THRESHOLD_RUPEES = 2000


def _order_to_out(order: Order) -> OrderOut:
    return OrderOut(
        id=order.id,
        user_id=order.user_id,
        customer_name=order.user.name if order.user else None,
        customer_email=order.user.email if order.user else None,
        restaurant_id=order.restaurant_id,
        restaurant_name=order.restaurant.name if order.restaurant else None,
        status=order.status,
        subtotal=order.subtotal,
        delivery_fee=order.delivery_fee,
        taxes=order.taxes,
        discount=order.discount,
        total_amount=order.total_amount,
        delivery_address=order.delivery_address,
        delivery_city=order.delivery_city,
        estimated_eta_minutes=order.estimated_eta_minutes,
        dietary_notes=order.dietary_notes,
        can_cancel=order.status in CANCELLABLE_STATUSES,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=order.items,
        status_history=order.status_history,
    )


def preview_checkout(
    db: Session,
    user: User,
    delivery_address: str | None = None,
    delivery_city: str | None = None,
    excluded_allergens: list[str] | None = None,
    dietary_preference: str | None = None,
) -> CheckoutPreviewOut:
    cart_out = get_cart(db, user)
    cart_db = (
        db.query(Cart)
        .options(joinedload(Cart.items).joinedload(CartItem.dish), joinedload(Cart.restaurant))
        .filter(Cart.user_id == user.id)
        .first()
    )

    blocking_reasons: list[str] = []
    warnings: list[str] = []

    if not cart_out.items or not cart_db or not cart_db.restaurant:
        blocking_reasons.append("Your cart is empty.")
        return CheckoutPreviewOut(
            can_checkout=False,
            requires_high_value_reconfirmation=False,
            warnings=warnings,
            blocking_reasons=blocking_reasons,
            restaurant_id=None,
            restaurant_name=None,
            items=[],
            subtotal=0,
            delivery_fee=0,
            taxes=0,
            discount=0,
            total_amount=0,
            delivery_address=delivery_address or cart_out.delivery_address,
            delivery_city=delivery_city or cart_out.delivery_city,
            estimated_eta_minutes=None,
            eta_note=None,
            dietary_and_allergen_status="No items to validate.",
        )

    if not cart_db.restaurant.is_open:
        blocking_reasons.append(f"Restaurant '{cart_db.restaurant.name}' is currently closed.")

    eff_diet = dietary_preference if dietary_preference is not None else user.dietary_preference
    eff_allergens = normalize_allergens(
        excluded_allergens if excluded_allergens is not None else user.allergens
    )

    safety_issues: list[str] = []
    incompatible_items: list[dict] = []
    for ci in cart_db.items:
        res = check_dish_safety(ci.dish, diet=eff_diet, excluded_allergens=eff_allergens)
        if not res.is_safe:
            safety_issues.extend(res.reasons)
            incompatible_items.append(
                {
                    "dish_id": ci.dish_id,
                    "dish_name": ci.dish.name,
                    "veg_type": ci.dish.veg_type,
                    "allergens": ci.dish.allergens,
                    "reason": "; ".join(res.reasons),
                }
            )

    if safety_issues:
        blocking_reasons.extend(safety_issues)

    eff_address = (delivery_address or cart_out.delivery_address or "").strip()
    eff_city = (delivery_city or cart_out.delivery_city or cart_db.restaurant.city).strip()
    if not eff_address:
        warnings.append("No delivery address specified; please provide a delivery address before placing the order.")

    if eff_city.lower() != cart_db.restaurant.city.lower():
        blocking_reasons.append(
            f"Restaurant '{cart_db.restaurant.name}' is in {cart_db.restaurant.city}, which does not match delivery city '{eff_city}'."
        )

    requires_high_value = cart_out.total_amount > HIGH_VALUE_THRESHOLD_RUPEES
    if requires_high_value:
        warnings.append(
            f"Order total (₹{cart_out.total_amount}) exceeds ₹{HIGH_VALUE_THRESHOLD_RUPEES}. Explicit second confirmation is required."
        )

    safety_summary = (
        f"Validated for diet={eff_diet or 'any'}, excluded_allergens={eff_allergens or 'none'}: "
        + ("FAILED" if safety_issues else "PASSED")
    )

    return CheckoutPreviewOut(
        can_checkout=len(blocking_reasons) == 0 and bool(eff_address),
        requires_high_value_reconfirmation=requires_high_value,
        warnings=warnings,
        blocking_reasons=blocking_reasons,
        incompatible_items=incompatible_items,
        restaurant_id=cart_out.restaurant_id,
        restaurant_name=cart_out.restaurant_name,
        items=[item.model_dump() for item in cart_out.items],
        subtotal=cart_out.subtotal,
        delivery_fee=cart_out.delivery_fee,
        taxes=cart_out.taxes,
        discount=cart_out.discount,
        total_amount=cart_out.total_amount,
        delivery_address=eff_address or None,
        delivery_city=eff_city,
        estimated_eta_minutes=cart_out.estimated_eta_minutes,
        is_exact_eta=bool(user.lat is not None and user.lng is not None),
        eta_note=cart_out.eta_note,
        dietary_and_allergen_status=safety_summary,
    )


def place_order(
    db: Session,
    user: User,
    confirmed: bool,
    high_value_confirmed: bool = False,
    delivery_address: str | None = None,
    delivery_city: str | None = None,
    idempotency_key: str | None = None,
    excluded_allergens: list[str] | None = None,
    dietary_preference: str | None = None,
) -> OrderOut:
    if not confirmed:
        raise ServiceError(
            "Explicit user confirmation (confirmed=true) is required before placing an order.",
            status_code=400,
        )

    if idempotency_key:
        existing_order = (
            db.query(Order)
            .options(
                joinedload(Order.items),
                joinedload(Order.status_history),
                joinedload(Order.restaurant),
            )
            .filter(Order.user_id == user.id, Order.idempotency_key == idempotency_key)
            .first()
        )
        if existing_order:
            return _order_to_out(existing_order)

    preview = preview_checkout(
        db=db,
        user=user,
        delivery_address=delivery_address,
        delivery_city=delivery_city,
        excluded_allergens=excluded_allergens,
        dietary_preference=dietary_preference,
    )

    if not preview.can_checkout:
        reasons = preview.blocking_reasons or preview.warnings or ["Cart is not ready for checkout."]
        raise ServiceError("; ".join(reasons), status_code=400)

    if preview.requires_high_value_reconfirmation and not high_value_confirmed:
        raise ServiceError(
            f"Order total ₹{preview.total_amount} exceeds ₹{HIGH_VALUE_THRESHOLD_RUPEES}. Explicit high_value_confirmed=true is required.",
            status_code=400,
        )

    cart_db = (
        db.query(Cart)
        .options(joinedload(Cart.items).joinedload(CartItem.dish))
        .filter(Cart.user_id == user.id)
        .first()
    )

    order_id = f"ORD-{uuid.uuid4().hex[:10].upper()}"
    order = Order(
        id=order_id,
        user_id=user.id,
        restaurant_id=preview.restaurant_id,
        idempotency_key=idempotency_key,
        status="PLACED",
        subtotal=preview.subtotal,
        delivery_fee=preview.delivery_fee,
        taxes=preview.taxes,
        discount=preview.discount,
        total_amount=preview.total_amount,
        delivery_address=preview.delivery_address or "",
        delivery_city=preview.delivery_city or "",
        estimated_eta_minutes=preview.estimated_eta_minutes,
        dietary_notes=preview.dietary_and_allergen_status,
    )
    db.add(order)
    db.flush()

    for ci in cart_db.items:
        db.add(
            OrderItem(
                order_id=order.id,
                dish_id=ci.dish_id,
                dish_name=ci.dish.name,
                quantity=ci.quantity,
                unit_price=ci.unit_price,
                line_total=ci.unit_price * ci.quantity,
            )
        )

    db.add(
        OrderStatusHistory(
            order_id=order.id,
            status="PLACED",
            note="Simulated order placed via Twiggy Genie after explicit user confirmation.",
        )
    )

    for ci in list(cart_db.items):
        db.delete(ci)
    cart_db.restaurant_id = None

    db.commit()
    return get_order_details(db, user, order.id)


def list_user_orders(db: Session, user: User) -> list[OrderOut]:
    orders = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.status_history),
            joinedload(Order.restaurant),
            joinedload(Order.user),
        )
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [_order_to_out(o) for o in orders]


def list_operator_orders(db: Session, actor: User) -> list[OrderOut]:
    if actor.role not in ("operator", "admin"):
        raise ServiceError("Operator or admin privileges are required.", status_code=403)
    q = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.status_history),
            joinedload(Order.restaurant),
            joinedload(Order.user),
        )
    )
    if actor.role == "operator":
        if not actor.managed_restaurant_id:
            raise ServiceError("Operator is not assigned to any restaurant.", status_code=403)
        q = q.filter(Order.restaurant_id == actor.managed_restaurant_id)
    orders = q.order_by(Order.created_at.desc()).all()
    return [_order_to_out(o) for o in orders]


def get_order_details(db: Session, user: User, order_id: str) -> OrderOut:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.status_history),
            joinedload(Order.restaurant),
            joinedload(Order.user),
        )
        .filter(Order.id == order_id.strip(), Order.user_id == user.id)
        .first()
    )
    if not order:
        raise ServiceError(f"Order '{order_id}' not found.", status_code=404)
    return _order_to_out(order)


def _get_order_for_operator(db: Session, actor: User, order_id: str) -> OrderOut:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.status_history),
            joinedload(Order.restaurant),
            joinedload(Order.user),
        )
        .filter(Order.id == order_id.strip())
        .first()
    )
    if not order:
        raise ServiceError(f"Order '{order_id}' not found.", status_code=404)
    return _order_to_out(order)


def advance_order_status(
    db: Session,
    actor: User,
    order_id: str,
    target_status: str | None = None,
    note: str | None = None,
) -> OrderOut:
    if actor.role not in ("operator", "admin"):
        raise ServiceError(
            "Only authorized restaurant operators or admins can advance order status.",
            status_code=403,
        )

    order = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.status_history),
            joinedload(Order.restaurant),
            joinedload(Order.user),
        )
        .filter(Order.id == order_id.strip())
        .first()
    )
    if not order:
        raise ServiceError(f"Order '{order_id}' not found.", status_code=404)

    if actor.role == "operator" and order.restaurant_id != actor.managed_restaurant_id:
        raise ServiceError(
            f"Operator is not authorized to manage orders for restaurant '{order.restaurant_id}'.",
            status_code=403,
        )

    if order.status in ("DELIVERED", "CANCELLED"):
        raise ServiceError(f"Order '{order_id}' is already {order.status} and cannot be advanced.", status_code=400)

    current_status = order.status
    idx = ORDER_STATUS_FLOW.index(current_status)
    expected_next = ORDER_STATUS_FLOW[idx + 1]

    if target_status:
        ts = target_status.strip().upper()
        if ts not in ORDER_STATUS_FLOW:
            raise ServiceError(f"Invalid target status '{target_status}'.", status_code=400)
        if ts != expected_next:
            raise ServiceError(
                f"Invalid transition from {current_status} to {ts}. Next allowed stage is {expected_next}.",
                status_code=400,
            )

    # Atomic conditional update prevents concurrent double-advancement
    updated_rows = (
        db.query(Order)
        .filter(Order.id == order.id, Order.status == current_status)
        .update({"status": expected_next}, synchronize_session=False)
    )
    if updated_rows != 1:
        db.rollback()
        raise ServiceError(
            "Order status was modified by another request. Please refresh.",
            status_code=409,
        )

    db.add(
        OrderStatusHistory(
            order_id=order.id,
            status=expected_next,
            note=note or f"Simulated status updated from {current_status} to {expected_next} by {actor.role}.",
        )
    )
    db.commit()
    db.expire_all()
    return _get_order_for_operator(db, actor, order.id)


def cancel_order(
    db: Session, user: User, order_id: str, reason: str = "Cancelled by user"
) -> OrderOut:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.items),
            joinedload(Order.status_history),
            joinedload(Order.restaurant),
        )
        .filter(Order.id == order_id.strip(), Order.user_id == user.id)
        .first()
    )
    if not order:
        raise ServiceError(f"Order '{order_id}' not found.", status_code=404)

    if order.status not in CANCELLABLE_STATUSES:
        raise ServiceError(
            f"Order '{order_id}' is in status '{order.status}' and can no longer be cancelled.",
            status_code=400,
        )

    order.status = "CANCELLED"
    db.add(
        OrderStatusHistory(
            order_id=order.id,
            status="CANCELLED",
            note=reason,
        )
    )
    db.commit()
    return get_order_details(db, user, order.id)
