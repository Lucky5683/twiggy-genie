from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.dish import Dish
from app.models.restaurant import Restaurant


router = APIRouter(tags=["health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    restaurant_count = db.query(Restaurant).count()
    dish_count = db.query(Dish).count()
    return {
        "status": "ok",
        "service": "twiggy-genie-backend",
        "restaurants": restaurant_count,
        "dishes": dish_count,
    }
