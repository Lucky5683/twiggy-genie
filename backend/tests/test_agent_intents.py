from app.models.user import User


def _setup_user(client, email: str, city: str = "Bengaluru", diet: str = "veg", allergens: list[str] | None = None):
    resp = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "name": "Agent Tester",
            "password": "password123",
            "default_city": city,
            "default_address": f"42 Residency Road, {city}",
            "dietary_preference": diet,
            "allergens": allergens or [],
        },
    )
    assert resp.status_code == 201
    return resp.json()["access_token"]


def test_agent_constraint_and_confirmation_flow(client):
    token = _setup_user(client, "agent1@example.com", "Bengaluru", "veg", ["peanut"])
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Initial request must NOT place order immediately
    resp = client.post(
        "/api/agent/chat",
        json={
            "message": "order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian",
            "city": "Bengaluru",
            "diet": "veg",
            "allergens": ["peanut"],
        },
        headers=headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["placed_order"] is None
    assert len(data["tools_executed"]) >= 1

    # If preview was prepared, verify safety and explicit confirmation
    if data["checkout_preview"]:
        assert data["awaiting_confirmation"] is True
        assert data["checkout_preview"]["total_amount"] <= 300
        conf = client.post(
            "/api/agent/chat",
            json={
                "message": "Confirm order",
                "city": "Bengaluru",
                "delivery_address": "42 Residency Road, Bengaluru",
                "confirm_order": True,
            },
            headers=headers,
        )
        assert conf.status_code == 200
        assert conf.json()["placed_order"]["status"] == "PLACED"


def test_agent_allergy_refusal_and_clarification(client):
    token = _setup_user(client, "agent2@example.com", "Chennai", "nonveg", ["shellfish"])
    headers = {"Authorization": f"Bearer {token}"}

    # Shellfish allergy refusal
    resp = client.post(
        "/api/agent/chat",
        json={"message": "I want prawn curry", "city": "Chennai", "allergens": ["shellfish"]},
        headers=headers,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["placed_order"] is None
    assert body["checkout_preview"] is None
    assert "shellfish" in body["reply"].lower()

    # Clarifying question on vague input
    vague = client.post(
        "/api/agent/chat",
        json={"message": "something nice", "city": "Chennai"},
        headers=headers,
    )
    assert vague.status_code == 200
    assert vague.json()["needs_clarification"] is True


def test_agent_streaming_sse(client):
    token = _setup_user(client, "agent3@example.com", "Bengaluru", "veg", [])
    headers = {"Authorization": f"Bearer {token}"}

    with client.stream(
        "POST",
        "/api/agent/chat/stream",
        json={"message": "something nice", "city": "Bengaluru"},
        headers=headers,
    ) as stream_resp:
        assert stream_resp.status_code == 200
        text = "".join(stream_resp.iter_text())
        assert "event: status" in text
        assert "event: token" in text
        assert "event: done" in text
