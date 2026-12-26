"""User-isolated cart service."""

from sqlalchemy.orm import Session, joinedload

from app.models.cart import Cart, CartItem
from app.models.dish import Dish
from app.models.user import User
from app.schemas.cart import CartItemOut, CartOut
from app.services.eta_service import estimate_dish_eta
from app.services.exceptions import ServiceError


def _get_or_create_cart(db: Session, user: User) -> Cart:
    cart = (
        db.query(Cart)
        .options(joinedload(Cart.items).joinedload(CartItem.dish), joinedload(Cart.restaurant))
        .filter(Cart.user_id == user.id)
        .first()
    )
    if cart:
        return cart
    cart = Cart(
        user_id=user.id,
        delivery_address=user.default_address,
        delivery_city=user.default_city,
    )
    db.add(cart)
    db.commit()
    db.refresh(cart)
    return cart


def serialize_cart(cart: Cart, user: User) -> CartOut:
    items_out: list[CartItemOut] = []
    subtotal = 0
    item_count = 0
    max_prep = 0

    for ci in cart.items:
        dish = ci.dish
        line_total = ci.unit_price * ci.quantity
        subtotal += line_total
        item_count += ci.quantity
        max_prep = max(max_prep, dish.prep_minutes)
        items_out.append(
            CartItemOut(
                id=ci.id,
                dish_id=dish.id,
                dish_name=dish.name,
                veg_type=dish.veg_type,
                jain_friendly=dish.jain_friendly,
                allergens=dish.allergens,
                quantity=ci.quantity,
                unit_price=ci.unit_price,
                line_total=line_total,
                prep_minutes=dish.prep_minutes,
            )
        )

    eta_minutes = None
    eta_note = None
    if cart.restaurant and items_out:
        eta = estimate_dish_eta(cart.restaurant, max_prep, user.lat, user.lng)
        eta_minutes = eta.total_minutes
        eta_note = eta.note

    delivery_fee = 0
    taxes = 0
    discount = 0
    total_amount = subtotal + delivery_fee + taxes - discount

    return CartOut(
        id=cart.id,
        user_id=cart.user_id,
        restaurant_id=cart.restaurant_id,
        restaurant_name=cart.restaurant.name if cart.restaurant else None,
        restaurant_city=cart.restaurant.city if cart.restaurant else None,
        restaurant_is_open=cart.restaurant.is_open if cart.restaurant else None,
        delivery_address=cart.delivery_address or user.default_address,
        delivery_city=cart.delivery_city or user.default_city,
        items=items_out,
        item_count=item_count,
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        taxes=taxes,
        discount=discount,
        total_amount=total_amount,
        estimated_eta_minutes=eta_minutes,
        eta_note=eta_note,
    )


def get_cart(db: Session, user: User) -> CartOut:
    cart = _get_or_create_cart(db, user)
    return serialize_cart(cart, user)


def add_item_to_cart(
    db: Session,
    user: User,
    dish_id: str,
    quantity: int = 1,
    replace_restaurant_if_different: bool = False,
) -> CartOut:
    if quantity <= 0:
        raise ServiceError("Quantity must be at least 1.", status_code=400)

    dish = (
        db.query(Dish)
        .options(joinedload(Dish.restaurant))
        .filter(Dish.id == dish_id.strip())
        .first()
    )
    if not dish:
        raise ServiceError(f"Dish '{dish_id}' not found.", status_code=404)
    if not dish.restaurant or not dish.restaurant.is_open:
        raise ServiceError(
            f"Restaurant '{dish.restaurant.name if dish.restaurant else dish.restaurant_id}' is currently closed and cannot accept orders.",
            status_code=400,
        )

    cart = _get_or_create_cart(db, user)

    if cart.restaurant_id and cart.restaurant_id != dish.restaurant_id and cart.items:
        if not replace_restaurant_if_different:
            raise ServiceError(
                f"Your cart already contains items from restaurant '{cart.restaurant.name if cart.restaurant else cart.restaurant_id}'. Clear cart or set replace_restaurant_if_different=true to switch restaurants.",
                status_code=409,
            )
        for existing_item in list(cart.items):
            db.delete(existing_item)
        db.flush()
        cart.items.clear()

    cart.restaurant_id = dish.restaurant_id
    if not cart.delivery_city:
        cart.delivery_city = dish.restaurant.city

    existing_ci = next((i for i in cart.items if i.dish_id == dish.id), None)
    if existing_ci:
        existing_ci.quantity += quantity
        existing_ci.unit_price = dish.price
    else:
        new_ci = CartItem(
            cart_id=cart.id,
            dish_id=dish.id,
            quantity=quantity,
            unit_price=dish.price,
        )
        db.add(new_ci)

    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, user)
    return serialize_cart(cart, user)


def update_cart_item(db: Session, user: User, dish_id: str, quantity: int) -> CartOut:
    cart = _get_or_create_cart(db, user)
    ci = next((i for i in cart.items if i.dish_id == dish_id.strip()), None)
    if not ci:
        raise ServiceError(f"Dish '{dish_id}' is not in your cart.", status_code=404)

    if quantity <= 0:
        db.delete(ci)
    else:
        ci.quantity = quantity

    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, user)
    if not cart.items:
        cart.restaurant_id = None
        db.commit()
        db.expire_all()
        cart = _get_or_create_cart(db, user)
    return serialize_cart(cart, user)


def remove_cart_item(db: Session, user: User, dish_id: str) -> CartOut:
    return update_cart_item(db, user, dish_id, quantity=0)


def clear_cart(db: Session, user: User) -> CartOut:
    cart = _get_or_create_cart(db, user)
    for ci in list(cart.items):
        db.delete(ci)
    cart.restaurant_id = None
    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, user)
    return serialize_cart(cart, user)


def set_cart_delivery(
    db: Session, user: User, delivery_address: str, delivery_city: str | None = None
) -> CartOut:
    cart = _get_or_create_cart(db, user)
    cart.delivery_address = delivery_address.strip()
    if delivery_city:
        cart.delivery_city = delivery_city.strip()
    db.commit()
    db.expire_all()
    cart = _get_or_create_cart(db, user)
    return serialize_cart(cart, user)
