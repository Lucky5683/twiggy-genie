from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.dish import DishOut
from app.services import catalog_service


router = APIRouter(prefix="/api/dishes", tags=["dishes"])


@router.get("", response_model=list[DishOut])
def search_dishes(
    query: str | None = Query(default=None),
    city: str | None = Query(default=None),
    cuisine: str | None = Query(default=None),
    restaurant_id: str | None = Query(default=None),
    diet: str | None = Query(default=None, pattern="^(veg|jain|egg|nonveg)$"),
    allergens: list[str] | None = Query(default=None),
    max_price: int | None = Query(default=None, ge=1),
    min_spice: int | None = Query(default=None, ge=0, le=5),
    max_spice: int | None = Query(default=None, ge=0, le=5),
    max_eta_minutes: int | None = Query(default=None, ge=1),
    only_open: bool = Query(default=True),
    user_lat: float | None = Query(default=None),
    user_lng: float | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    return catalog_service.search_dishes(
        db=db,
        query=query,
        city=city,
        cuisine=cuisine,
        restaurant_id=restaurant_id,
        diet=diet,
        excluded_allergens=allergens,
        max_price=max_price,
        min_spice=min_spice,
        max_spice=max_spice,
        max_eta_minutes=max_eta_minutes,
        only_open=only_open,
        user_lat=user_lat,
        user_lng=user_lng,
        limit=limit,
        offset=offset,
    )


@router.get("/{dish_id}", response_model=DishOut)
def get_dish(
    dish_id: str,
    diet: str | None = Query(default=None, pattern="^(veg|jain|egg|nonveg)$"),
    allergens: list[str] | None = Query(default=None),
    user_lat: float | None = Query(default=None),
    user_lng: float | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return catalog_service.get_dish_details(
        db=db,
        dish_id=dish_id,
        diet=diet,
        excluded_allergens=allergens,
        user_lat=user_lat,
        user_lng=user_lng,
    )
