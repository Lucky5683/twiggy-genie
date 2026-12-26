from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.dish import DishOut
from app.schemas.restaurant import RestaurantAvailabilityOut, RestaurantOut
from app.services import catalog_service


router = APIRouter(prefix="/api/restaurants", tags=["restaurants"])


@router.get("/meta")
def get_metadata(db: Session = Depends(get_db)):
    return catalog_service.get_catalog_metadata(db)


@router.get("", response_model=list[RestaurantOut])
def list_or_search_restaurants(
    query: str | None = Query(default=None),
    city: str | None = Query(default=None),
    cuisine: str | None = Query(default=None),
    only_open: bool = Query(default=False),
    min_rating: float | None = Query(default=None, ge=0, le=5),
    max_price_band: int | None = Query(default=None, ge=1, le=4),
    user_lat: float | None = Query(default=None),
    user_lng: float | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    return catalog_service.search_restaurants(
        db=db,
        query=query,
        city=city,
        cuisine=cuisine,
        only_open=only_open,
        min_rating=min_rating,
        max_price_band=max_price_band,
        user_lat=user_lat,
        user_lng=user_lng,
        limit=limit,
        offset=offset,
    )


@router.get("/{restaurant_id}", response_model=RestaurantOut)
def get_restaurant(
    restaurant_id: str,
    user_lat: float | None = Query(default=None),
    user_lng: float | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return catalog_service.get_restaurant_details(db, restaurant_id, user_lat, user_lng)


@router.get("/{restaurant_id}/availability", response_model=RestaurantAvailabilityOut)
def check_availability(restaurant_id: str, db: Session = Depends(get_db)):
    return catalog_service.get_restaurant_availability(db, restaurant_id)


@router.get("/{restaurant_id}/menu", response_model=list[DishOut])
def get_menu(
    restaurant_id: str,
    diet: str | None = Query(default=None, pattern="^(veg|jain|egg|nonveg)$"),
    allergens: list[str] | None = Query(default=None),
    max_price: int | None = Query(default=None, ge=1),
    min_spice: int | None = Query(default=None, ge=0, le=5),
    max_spice: int | None = Query(default=None, ge=0, le=5),
    user_lat: float | None = Query(default=None),
    user_lng: float | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return catalog_service.get_restaurant_menu(
        db=db,
        restaurant_id=restaurant_id,
        diet=diet,
        excluded_allergens=allergens,
        max_price=max_price,
        min_spice=min_spice,
        max_spice=max_spice,
        user_lat=user_lat,
        user_lng=user_lng,
    )
