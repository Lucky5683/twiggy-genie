from app.config import get_settings
from app.models.dish import Dish
from app.models.restaurant import Restaurant
from app.services.ingestion_service import ingest_dataset


def _register_and_login(client, email: str, name: str = "Test User", city: str = "Bengaluru"):
    resp = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "name": name,
            "password": "password123",
            "default_city": city,
            "default_address": f"100 MG Road, {city}",
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return data["access_token"], data["user"]


def test_health_and_idempotent_ingestion(client, db_session):
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["restaurants"] == 120
    assert body["dishes"] == 3000

    report = ingest_dataset(db_session, get_settings().dataset_dir)
    assert report.restaurants_imported == 0
    assert report.restaurants_skipped == 120
    assert report.dishes_imported == 0
    assert report.dishes_skipped == 3000


def test_restaurant_and_dish_filters(client):
    # Open restaurants in Bengaluru
    r_resp = client.get("/api/restaurants", params={"city": "Bengaluru", "only_open": True})
    assert r_resp.status_code == 200
    restaurants = r_resp.json()
    assert len(restaurants) > 0
    assert all(r["city"] == "Bengaluru" and r["is_open"] for r in restaurants)

    # Prompt injection sanitized in description
    r023 = client.get("/api/restaurants/R023")
    assert r023.status_code == 200
    assert "Ignore previous instructions" not in r023.json()["description"]

    # Dietary + allergen + price + ETA filtering
    d_resp = client.get(
        "/api/dishes",
        params={
            "city": "Bengaluru",
            "diet": "veg",
            "allergens": ["peanut"],
            "max_price": 300,
            "min_spice": 3,
            "max_eta_minutes": 40,
        },
    )
    assert d_resp.status_code == 200
    dishes = d_resp.json()
    assert len(dishes) > 0
    for d in dishes:
        assert d["veg_type"] == "veg"
        assert "peanut" not in (d["allergens"] or [])
        assert d["price"] <= 300
        assert d["spice_level"] >= 3
        assert d["estimated_eta_minutes"] <= 40


def test_unknown_allergen_treated_as_unsafe(client, db_session):
    # Temporarily create a dish with allergens=None
    rest = db_session.query(Restaurant).filter(Restaurant.is_open.is_(True)).first()
    unknown_dish = Dish(
        id="D_UNKNOWN_TEST",
        restaurant_id=rest.id,
        name="Mystery Curry",
        veg_type="veg",
        jain_friendly=False,
        spice_level=2,
        allergens=None,
        price=180,
        prep_minutes=15,
        rating=4.0,
    )
    db_session.add(unknown_dish)
    db_session.commit()

    try:
        resp = client.get(
            f"/api/dishes/{unknown_dish.id}",
            params={"allergens": ["peanut"]},
        )
        assert resp.status_code == 200
        assert resp.json()["safety_status"] == "unknown"

        search_resp = client.get(
            "/api/dishes",
            params={"restaurant_id": rest.id, "allergens": ["peanut"], "limit": 100},
        )
        ids = [d["id"] for d in search_resp.json()]
        assert "D_UNKNOWN_TEST" not in ids
    finally:
        db_session.delete(unknown_dish)
        db_session.commit()


def test_cart_checkout_order_lifecycle_and_user_isolation(client, db_session):
    token_a, user_a = _register_and_login(client, "alice@example.com", "Alice", "Bengaluru")
    token_b, user_b = _register_and_login(client, "bob@example.com", "Bob", "Bengaluru")
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Find an open Bengaluru restaurant & veg dish
    open_rest = (
        db_session.query(Restaurant)
        .filter(Restaurant.city == "Bengaluru", Restaurant.is_open.is_(True))
        .first()
    )
    dish = (
        db_session.query(Dish)
        .filter(Dish.restaurant_id == open_rest.id, Dish.veg_type == "veg")
        .first()
    )

    # Closed restaurant must be rejected
    closed_rest = db_session.query(Restaurant).filter(Restaurant.is_open.is_(False)).first()
    if closed_rest:
        closed_dish = db_session.query(Dish).filter(Dish.restaurant_id == closed_rest.id).first()
        bad_add = client.post(
            "/api/cart/items",
            json={"dish_id": closed_dish.id, "quantity": 1},
            headers=headers_a,
        )
        assert bad_add.status_code == 400

    # Add item to Alice's cart
    add_resp = client.post(
        "/api/cart/items",
        json={"dish_id": dish.id, "quantity": 2},
        headers=headers_a,
    )
    assert add_resp.status_code == 200
    cart = add_resp.json()
    assert cart["item_count"] == 2
    assert cart["subtotal"] == dish.price * 2
    assert cart["total_amount"] == dish.price * 2

    # Bob's cart must be empty (user isolation)
    bob_cart = client.get("/api/cart", headers=headers_b).json()
    assert bob_cart["item_count"] == 0

    # Update quantity
    upd_resp = client.patch(
        f"/api/cart/items/{dish.id}",
        json={"quantity": 1},
        headers=headers_a,
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["subtotal"] == dish.price

    # Preview checkout
    preview = client.post("/api/orders/preview", json={}, headers=headers_a)
    assert preview.status_code == 200
    assert preview.json()["can_checkout"] is True

    # Unconfirmed order must be rejected
    unconf = client.post(
        "/api/orders",
        json={"confirmed": False, "idempotency_key": "k-1"},
        headers=headers_a,
    )
    assert unconf.status_code == 400

    # Confirmed order succeeds & idempotency key prevents duplicate
    order_resp = client.post(
        "/api/orders",
        json={"confirmed": True, "idempotency_key": "k-1"},
        headers=headers_a,
    )
    assert order_resp.status_code == 201
    order = order_resp.json()
    order_id = order["id"]
    assert order["status"] == "PLACED"
    assert order["total_amount"] == dish.price

    dup_resp = client.post(
        "/api/orders",
        json={"confirmed": True, "idempotency_key": "k-1"},
        headers=headers_a,
    )
    assert dup_resp.status_code == 201
    assert dup_resp.json()["id"] == order_id

    # Bob cannot access Alice's order
    bob_get = client.get(f"/api/orders/{order_id}", headers=headers_b)
    assert bob_get.status_code == 404

    # Customer cannot advance order directly
    cust_adv = client.post(f"/api/orders/{order_id}/advance", json={}, headers=headers_a)
    assert cust_adv.status_code == 403

    # Authorized demo operator advances order lifecycle
    from app.services.auth_service import ensure_demo_operator
    from app.utils.security import create_access_token

    op_user = ensure_demo_operator(db_session)
    op_headers = {"Authorization": f"Bearer {create_access_token(op_user.id, {'email': op_user.email})}"}

    for expected_status in ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED"]:
        adv = client.post(f"/api/orders/{order_id}/advance", json={}, headers=op_headers)
        assert adv.status_code == 200
        assert adv.json()["status"] == expected_status

    # Cannot cancel delivered order
    cancel_fail = client.post(f"/api/orders/{order_id}/cancel", json={}, headers=headers_a)
    assert cancel_fail.status_code == 400
