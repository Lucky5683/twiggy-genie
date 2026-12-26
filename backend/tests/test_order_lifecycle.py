from concurrent.futures import ThreadPoolExecutor

from app.models.dish import Dish
from app.models.restaurant import Restaurant
from app.models.user import User
from app.services import order_service
from app.services.auth_service import ensure_demo_operator
from app.services.exceptions import ServiceError
from app.utils.security import create_access_token, hash_password


def _create_order(client, db_session, email: str, restaurant_idx: int = 0):
    reg = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "name": "Lifecycle Tester",
            "password": "password123",
            "default_city": "Bengaluru",
            "default_address": "12 Indiranagar, Bengaluru",
        },
    )
    assert reg.status_code == 201, reg.text
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    rests = (
        db_session.query(Restaurant)
        .filter(Restaurant.city == "Bengaluru", Restaurant.is_open.is_(True))
        .order_by(Restaurant.id.asc())
        .all()
    )
    rest = rests[restaurant_idx]
    dish = db_session.query(Dish).filter(Dish.restaurant_id == rest.id).first()
    assert client.post("/api/cart/items", json={"dish_id": dish.id, "quantity": 1}, headers=headers).status_code == 200
    ord_resp = client.post(
        "/api/orders",
        json={"confirmed": True, "idempotency_key": f"lc-{email}"},
        headers=headers,
    )
    assert ord_resp.status_code == 201
    return headers, ord_resp.json()["id"], rest.id, reg.json()["user"]["id"]


def _operator_headers(db_session, email: str, role: str, managed_restaurant_id: str | None = None):
    existing = db_session.query(User).filter(User.email == email).first()
    if not existing:
        existing = User(
            email=email,
            name=f"Op {role}",
            hashed_password=hash_password("oppass123"),
            default_city="Bengaluru",
            role=role,
            managed_restaurant_id=managed_restaurant_id,
        )
        db_session.add(existing)
        db_session.commit()
        db_session.refresh(existing)
    token = create_access_token(existing.id, {"email": existing.email})
    return {"Authorization": f"Bearer {token}"}, existing.id


def test_rbac_customer_cannot_advance_and_operator_scoped_to_restaurant(client, db_session):
    cust_headers, order_id_1, rest_1, _ = _create_order(client, db_session, "rbac_c1@example.com", restaurant_idx=0)
    _, order_id_2, rest_2, _ = _create_order(client, db_session, "rbac_c2@example.com", restaurant_idx=1)

    # Customer cannot access operator endpoints or advance orders
    assert client.get("/api/operator/orders", headers=cust_headers).status_code == 403
    assert client.post(f"/api/orders/{order_id_1}/advance", json={}, headers=cust_headers).status_code == 403
    assert client.post(f"/api/operator/orders/{order_id_1}/advance", json={}, headers=cust_headers).status_code == 403

    # Demo token is strictly customer role
    demo = client.post("/api/auth/demo-token").json()
    assert demo["user"]["role"] == "customer"
    assert client.get("/api/operator/orders", headers={"Authorization": f"Bearer {demo['access_token']}"}).status_code == 403

    # Restaurant-scoped operator for rest_1 can advance order_id_1, NOT order_id_2
    op1_headers, _ = _operator_headers(db_session, "op_rest1@example.com", "operator", rest_1)
    op_list = client.get("/api/operator/orders", headers=op1_headers).json()
    assert all(o["restaurant_id"] == rest_1 for o in op_list)

    ok = client.post(f"/api/operator/orders/{order_id_1}/advance", json={}, headers=op1_headers)
    assert ok.status_code == 200
    assert ok.json()["status"] == "CONFIRMED"

    forbidden = client.post(f"/api/operator/orders/{order_id_2}/advance", json={}, headers=op1_headers)
    assert forbidden.status_code == 403


def test_single_step_order_progression_and_history(client, db_session):
    cust_headers, order_id, _, _ = _create_order(client, db_session, "lc1@example.com")
    op_user = ensure_demo_operator(db_session)
    op_headers = {"Authorization": f"Bearer {create_access_token(op_user.id, {'email': op_user.email})}"}

    expected_flow = [
        "CONFIRMED",
        "PREPARING",
        "READY_FOR_PICKUP",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
    ]

    # Reject stage skipping from PLACED
    assert (
        client.post(f"/api/operator/orders/{order_id}/advance", json={"target_status": "DELIVERED"}, headers=op_headers).status_code
        == 400
    )
    assert (
        client.post(f"/api/operator/orders/{order_id}/advance", json={"target_status": "PREPARING"}, headers=op_headers).status_code
        == 400
    )

    for idx, expected_status in enumerate(expected_flow):
        adv = client.post(f"/api/operator/orders/{order_id}/advance", json={}, headers=op_headers)
        assert adv.status_code == 200
        assert adv.json()["status"] == expected_status

        fetched = client.get(f"/api/orders/{order_id}", headers=cust_headers)
        assert fetched.status_code == 200
        f_data = fetched.json()
        assert f_data["status"] == expected_status
        assert [h["status"] for h in f_data["status_history"]] == ["PLACED"] + expected_flow[: idx + 1]

    # DELIVERED is terminal & cannot be cancelled
    assert client.post(f"/api/operator/orders/{order_id}/advance", json={}, headers=op_headers).status_code == 400
    assert client.post(f"/api/orders/{order_id}/cancel", json={}, headers=cust_headers).status_code == 400


def test_invalid_transitions_and_cancellation_rules(client, db_session):
    op_user = ensure_demo_operator(db_session)
    op_headers = {"Authorization": f"Bearer {create_access_token(op_user.id, {'email': op_user.email})}"}

    # 1. Successful cancellation of PLACED
    cust_p, oid_p, _, _ = _create_order(client, db_session, "lc_cancel_placed@example.com")
    assert client.get(f"/api/orders/{oid_p}", headers=cust_p).json()["can_cancel"] is True
    c_p = client.post(f"/api/orders/{oid_p}/cancel", json={"reason": "Changed mind"}, headers=cust_p)
    assert c_p.status_code == 200
    assert c_p.json()["status"] == "CANCELLED"
    assert c_p.json()["can_cancel"] is False
    assert [h["status"] for h in c_p.json()["status_history"]] == ["PLACED", "CANCELLED"]
    # Repeated cancellation rejected
    assert client.post(f"/api/orders/{oid_p}/cancel", json={}, headers=cust_p).status_code == 400
    # Cancelled order cannot advance
    assert client.post(f"/api/operator/orders/{oid_p}/advance", json={}, headers=op_headers).status_code == 400

    # 2. Successful cancellation of CONFIRMED + cross-user rejection
    cust_c, oid_c, _, _ = _create_order(client, db_session, "lc_cancel_conf@example.com")
    assert client.post(f"/api/operator/orders/{oid_c}/advance", json={}, headers=op_headers).json()["status"] == "CONFIRMED"
    assert client.get(f"/api/orders/{oid_c}", headers=cust_c).json()["can_cancel"] is True
    # Another customer cannot cancel this order
    assert client.post(f"/api/orders/{oid_c}/cancel", json={}, headers=cust_p).status_code == 404
    # Owner cancels CONFIRMED order
    c_c = client.post(f"/api/orders/{oid_c}/cancel", json={}, headers=cust_c)
    assert c_c.status_code == 200
    assert c_c.json()["status"] == "CANCELLED"

    # 3. Rejection in PREPARING, READY_FOR_PICKUP, OUT_FOR_DELIVERY, DELIVERED
    cust_b, oid_b, _, _ = _create_order(client, db_session, "lc_cancel_stages@example.com")
    # Invalid transitions check
    assert client.post(f"/api/operator/orders/{oid_b}/advance", json={"target_status": "FLYING"}, headers=op_headers).status_code == 400

    for stage in ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED"]:
        res = client.post(f"/api/operator/orders/{oid_b}/advance", json={}, headers=op_headers)
        assert res.status_code == 200
        assert res.json()["status"] == stage
        if stage in ("PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED"):
            assert res.json()["can_cancel"] is False
            assert client.post(f"/api/orders/{oid_b}/cancel", json={}, headers=cust_b).status_code == 400


def test_concurrent_advance_only_advances_one_stage(client, db_session, tmp_path):
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    cust_headers, order_id, _, _ = _create_order(client, db_session, "lc_conc@example.com")
    op_user = ensure_demo_operator(db_session)
    op_id = op_user.id
    db_session.commit()

    # Copy the test order & operator into an isolated file-backed SQLite DB so each thread has its own connection
    conc_db = tmp_path / "conc.db"
    conc_engine = create_engine(f"sqlite:///{conc_db.as_posix()}", connect_args={"check_same_thread": False})
    from app.database import Base
    from app.models.order import Order, OrderStatusHistory
    from app.models.restaurant import Restaurant

    Base.metadata.create_all(bind=conc_engine)
    ConcSession = sessionmaker(autocommit=False, autoflush=False, bind=conc_engine)

    src_order = db_session.query(Order).filter(Order.id == order_id).first()
    src_rest = db_session.query(Restaurant).filter(Restaurant.id == src_order.restaurant_id).first()
    seed = ConcSession()
    seed.add(
        User(
            id=op_id,
            email=op_user.email,
            name=op_user.name,
            hashed_password=op_user.hashed_password,
            default_city="Bengaluru",
            role="admin",
        )
    )
    seed.add(
        Restaurant(
            id=src_rest.id,
            name=src_rest.name,
            city=src_rest.city,
            cuisine=src_rest.cuisine,
            description=src_rest.description,
            lat=src_rest.lat,
            lng=src_rest.lng,
            rating=src_rest.rating,
            open_hours=src_rest.open_hours,
            is_open=src_rest.is_open,
            price_band=src_rest.price_band,
        )
    )
    seed.add(
        Order(
            id=src_order.id,
            user_id=op_id,
            restaurant_id=src_order.restaurant_id,
            status="PLACED",
            subtotal=src_order.subtotal,
            delivery_fee=0,
            taxes=0,
            discount=0,
            total_amount=src_order.total_amount,
            delivery_address=src_order.delivery_address,
            delivery_city=src_order.delivery_city,
        )
    )
    seed.add(OrderStatusHistory(order_id=src_order.id, status="PLACED", note="Seeded"))
    seed.commit()
    seed.close()

    def _worker():
        s = ConcSession()
        try:
            op = s.query(User).filter(User.id == op_id).first()
            res = order_service.advance_order_status(s, op, order_id, target_status="CONFIRMED")
            return ("ok", res.status)
        except ServiceError as exc:
            return ("err", exc.status_code, exc.message)
        finally:
            s.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(_worker)
        f2 = pool.submit(_worker)
        r1, r2 = f1.result(), f2.result()

    assert sorted([r1[0], r2[0]]) == ["err", "ok"], f"Unexpected results: {r1}, {r2}"
    check = ConcSession()
    try:
        final = check.query(Order).filter(Order.id == order_id).first()
        assert final.status == "CONFIRMED"
        assert [h.status for h in final.status_history] == ["PLACED", "CONFIRMED"]
    finally:
        check.close()
        conc_engine.dispose()


def test_order_history_can_cancel_and_sorting(client, db_session):
    op_user = ensure_demo_operator(db_session)
    op_headers = {"Authorization": f"Bearer {create_access_token(op_user.id, {'email': op_user.email})}"}

    # Create 3 orders for the same customer: delivered, cancelled, and active
    cust_headers, oid_delivered, _, _ = _create_order(client, db_session, "hist_user@example.com")
    for _ in range(5):
        client.post(f"/api/operator/orders/{oid_delivered}/advance", json={}, headers=op_headers)

    # Second order (cancelled)
    dish = db_session.query(Dish).join(Restaurant).filter(Restaurant.city == "Bengaluru", Restaurant.is_open.is_(True)).first()
    client.post("/api/cart/items", json={"dish_id": dish.id, "quantity": 1}, headers=cust_headers)
    oid_cancelled = client.post("/api/orders", json={"confirmed": True, "idempotency_key": "hist-2"}, headers=cust_headers).json()["id"]
    assert client.get(f"/api/orders/{oid_cancelled}", headers=cust_headers).json()["can_cancel"] is True
    assert client.post(f"/api/orders/{oid_cancelled}/cancel", json={}, headers=cust_headers).status_code == 200
    # Re-cancelling an already-cancelled order must fail
    assert client.post(f"/api/orders/{oid_cancelled}/cancel", json={}, headers=cust_headers).status_code == 400

    # Third order (active at CONFIRMED)
    client.post("/api/cart/items", json={"dish_id": dish.id, "quantity": 1}, headers=cust_headers)
    oid_active = client.post("/api/orders", json={"confirmed": True, "idempotency_key": "hist-3"}, headers=cust_headers).json()["id"]
    client.post(f"/api/operator/orders/{oid_active}/advance", json={}, headers=op_headers)

    orders = client.get("/api/orders", headers=cust_headers).json()
    assert [o["id"] for o in orders] == [oid_active, oid_cancelled, oid_delivered]
    by_id = {o["id"]: o for o in orders}
    assert by_id[oid_active]["can_cancel"] is True
    assert by_id[oid_cancelled]["can_cancel"] is False
    assert by_id[oid_delivered]["can_cancel"] is False
    assert all(len(o["status_history"]) >= 2 for o in orders)
    assert all(h["created_at"] for o in orders for h in o["status_history"])
