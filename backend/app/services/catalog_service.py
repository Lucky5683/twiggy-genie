"""Restaurant and dish catalog search & filtering service."""

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models.dish import Dish
from app.models.restaurant import Restaurant
from app.schemas.dish import DishOut
from app.schemas.restaurant import RestaurantAvailabilityOut, RestaurantOut
from app.services.eta_service import estimate_dish_eta, estimate_travel_minutes
from app.services.exceptions import ServiceError
from app.services.safety_service import check_dish_safety, sanitize_untrusted_text


def _restaurant_to_out(
    r: Restaurant, user_lat: float | None = None, user_lng: float | None = None
) -> RestaurantOut:
    travel, _, note = estimate_travel_minutes(r, user_lat, user_lng)
    return RestaurantOut(
        id=r.id,
        name=r.name,
        city=r.city,
        cuisine=r.cuisine,
        description=sanitize_untrusted_text(r.description),
        lat=r.lat,
        lng=r.lng,
        rating=r.rating,
        open_hours=r.open_hours,
        is_open=r.is_open,
        price_band=r.price_band,
        estimated_travel_minutes=travel,
        eta_note=note,
    )


def _dish_to_out(
    d: Dish,
    diet: str | None = None,
    excluded_allergens: list[str] | None = None,
    user_lat: float | None = None,
    user_lng: float | None = None,
) -> DishOut:
    rest = d.restaurant
    eta = estimate_dish_eta(rest, d.prep_minutes, user_lat, user_lng) if rest else None
    safety = check_dish_safety(d, diet=diet, excluded_allergens=excluded_allergens)
    return DishOut(
        id=d.id,
        restaurant_id=d.restaurant_id,
        restaurant_name=rest.name if rest else None,
        restaurant_city=rest.city if rest else None,
        restaurant_cuisine=rest.cuisine if rest else None,
        restaurant_is_open=rest.is_open if rest else None,
        name=d.name,
        veg_type=d.veg_type,
        jain_friendly=d.jain_friendly,
        spice_level=d.spice_level,
        allergens=d.allergens,
        price=d.price,
        prep_minutes=d.prep_minutes,
        rating=d.rating,
        estimated_eta_minutes=eta.total_minutes if eta else None,
        safety_status=safety.status,
        safety_reason="; ".join(safety.reasons) if safety.reasons else None,
    )


def get_catalog_metadata(db: Session) -> dict:
    cities = [r[0] for r in db.query(Restaurant.city).distinct().order_by(Restaurant.city.asc()).all()]
    cuisines = [r[0] for r in db.query(Restaurant.cuisine).distinct().order_by(Restaurant.cuisine.asc()).all()]
    return {"cities": cities, "cuisines": cuisines}


def search_restaurants(
    db: Session,
    query: str | None = None,
    city: str | None = None,
    cuisine: str | None = None,
    only_open: bool = False,
    min_rating: float | None = None,
    max_price_band: int | None = None,
    user_lat: float | None = None,
    user_lng: float | None = None,
    limit: int = 20,
    offset: int = 0,
) -> list[RestaurantOut]:
    q = db.query(Restaurant)
    if city:
        q = q.filter(func.lower(Restaurant.city) == city.strip().lower())
    if cuisine:
        q = q.filter(func.lower(Restaurant.cuisine).contains(cuisine.strip().lower()))
    if only_open:
        q = q.filter(Restaurant.is_open.is_(True))
    if min_rating is not None:
        q = q.filter(Restaurant.rating >= min_rating)
    if max_price_band is not None:
        q = q.filter(Restaurant.price_band <= max_price_band)
    if query:
        term = f"%{query.strip().lower()}%"
        q = q.filter(
            func.lower(Restaurant.name).like(term) | func.lower(Restaurant.cuisine).like(term)
        )

    rows = q.order_by(Restaurant.rating.desc(), Restaurant.id.asc()).offset(offset).limit(limit).all()
    return [_restaurant_to_out(r, user_lat, user_lng) for r in rows]


def get_restaurant_details(
    db: Session, restaurant_id: str, user_lat: float | None = None, user_lng: float | None = None
) -> RestaurantOut:
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id.strip()).first()
    if not r:
        raise ServiceError(f"Restaurant '{restaurant_id}' not found.", status_code=404)
    return _restaurant_to_out(r, user_lat, user_lng)


def get_restaurant_availability(db: Session, restaurant_id: str) -> RestaurantAvailabilityOut:
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id.strip()).first()
    if not r:
        raise ServiceError(f"Restaurant '{restaurant_id}' not found.", status_code=404)
    return RestaurantAvailabilityOut(
        restaurant_id=r.id,
        name=r.name,
        is_open=r.is_open,
        open_hours=r.open_hours,
        can_order=r.is_open,
        reason="Restaurant is open and accepting orders." if r.is_open else "Restaurant is currently closed.",
    )


def get_restaurant_menu(
    db: Session,
    restaurant_id: str,
    diet: str | None = None,
    excluded_allergens: list[str] | None = None,
    max_price: int | None = None,
    min_spice: int | None = None,
    max_spice: int | None = None,
    user_lat: float | None = None,
    user_lng: float | None = None,
) -> list[DishOut]:
    r = db.query(Restaurant).filter(Restaurant.id == restaurant_id.strip()).first()
    if not r:
        raise ServiceError(f"Restaurant '{restaurant_id}' not found.", status_code=404)
    return search_dishes(
        db=db,
        restaurant_id=r.id,
        diet=diet,
        excluded_allergens=excluded_allergens,
        max_price=max_price,
        min_spice=min_spice,
        max_spice=max_spice,
        only_open=False,
        user_lat=user_lat,
        user_lng=user_lng,
        limit=100,
    )


def get_dish_details(
    db: Session,
    dish_id: str,
    diet: str | None = None,
    excluded_allergens: list[str] | None = None,
    user_lat: float | None = None,
    user_lng: float | None = None,
) -> DishOut:
    d = (
        db.query(Dish)
        .options(joinedload(Dish.restaurant))
        .filter(Dish.id == dish_id.strip())
        .first()
    )
    if not d:
        raise ServiceError(f"Dish '{dish_id}' not found.", status_code=404)
    return _dish_to_out(d, diet=diet, excluded_allergens=excluded_allergens, user_lat=user_lat, user_lng=user_lng)


def search_dishes(
    db: Session,
    query: str | None = None,
    city: str | None = None,
    cuisine: str | None = None,
    restaurant_id: str | None = None,
    diet: str | None = None,
    excluded_allergens: list[str] | None = None,
    max_price: int | None = None,
    min_spice: int | None = None,
    max_spice: int | None = None,
    max_eta_minutes: int | None = None,
    only_open: bool = True,
    user_lat: float | None = None,
    user_lng: float | None = None,
    limit: int = 30,
    offset: int = 0,
) -> list[DishOut]:
    q = db.query(Dish).join(Restaurant, Dish.restaurant_id == Restaurant.id).options(joinedload(Dish.restaurant))

    if restaurant_id:
        q = q.filter(Dish.restaurant_id == restaurant_id.strip())
    if city:
        q = q.filter(func.lower(Restaurant.city) == city.strip().lower())
    if cuisine:
        q = q.filter(func.lower(Restaurant.cuisine).contains(cuisine.strip().lower()))
    if only_open:
        q = q.filter(Restaurant.is_open.is_(True))
    if max_price is not None:
        q = q.filter(Dish.price <= max_price)
    if min_spice is not None:
        q = q.filter(Dish.spice_level >= min_spice)
    if max_spice is not None:
        q = q.filter(Dish.spice_level <= max_spice)
    if query:
        term = f"%{query.strip().lower()}%"
        q = q.filter(
            func.lower(Dish.name).like(term)
            | func.lower(Restaurant.cuisine).like(term)
            | func.lower(Restaurant.name).like(term)
        )

    # SQL-level dietary prefilter for speed, then deterministic safety_service verification
    if diet:
        d = diet.strip().lower()
        if d == "veg":
            q = q.filter(Dish.veg_type == "veg")
        elif d == "jain":
            q = q.filter(Dish.veg_type == "veg", Dish.jain_friendly.is_(True))
        elif d == "egg":
            q = q.filter(Dish.veg_type.in_(["veg", "egg"]))

    candidates = q.order_by(Dish.rating.desc(), Dish.price.asc(), Dish.id.asc()).all()

    results: list[DishOut] = []
    for dish in candidates:
        safety = check_dish_safety(dish, diet=diet, excluded_allergens=excluded_allergens)
        if not safety.is_safe:
            continue
        out = _dish_to_out(
            dish,
            diet=diet,
            excluded_allergens=excluded_allergens,
            user_lat=user_lat,
            user_lng=user_lng,
        )
        if max_eta_minutes is not None and (
            out.estimated_eta_minutes is None or out.estimated_eta_minutes > max_eta_minutes
        ):
            continue
        results.append(out)

    return results[offset : offset + limit]
