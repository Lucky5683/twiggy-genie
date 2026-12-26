from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.deps import require_operator
from app.schemas.order import AdvanceOrderRequest, OrderOut
from app.services import order_service


router = APIRouter(prefix="/api/operator", tags=["operator"])


@router.get("/orders", response_model=list[OrderOut])
def list_incoming_orders(
    operator_user: User = Depends(require_operator),
    db: Session = Depends(get_db),
):
    return order_service.list_operator_orders(db, operator_user)


@router.post("/orders/{order_id}/advance", response_model=OrderOut)
def operator_advance_order(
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
