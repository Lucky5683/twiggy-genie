import json
import socket
import sys
import threading
import time
from pathlib import Path

import httpx
import pytest
import uvicorn
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT / "backend") not in sys.path:
    sys.path.insert(0, str(ROOT / "backend"))
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.config import get_settings  # noqa: E402
from app.database import SessionLocal, init_db  # noqa: E402
from app.models.restaurant import Restaurant  # noqa: E402
from app.schemas.auth import UserRegister  # noqa: E402
from app.services.auth_service import register_user  # noqa: E402
from app.services.exceptions import ServiceError  # noqa: E402
from app.services.ingestion_service import ingest_dataset  # noqa: E402
from app.utils.security import create_access_token  # noqa: E402
from mcp_server.server import create_mcp_asgi_app  # noqa: E402


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="module")
def mcp_server_url():
    init_db()
    db = SessionLocal()
    try:
        if db.query(Restaurant).count() == 0:
            ingest_dataset(db, get_settings().dataset_dir)
    finally:
        db.close()

    port = _free_port()
    app = create_mcp_asgi_app()
    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    base_url = f"http://127.0.0.1:{port}"
    for _ in range(50):
        try:
            r = httpx.get(f"{base_url}/health", timeout=0.5)
            if r.status_code == 200:
                break
        except Exception:
            time.sleep(0.1)
    else:
        raise RuntimeError("MCP server failed to start in time.")

    yield base_url

    server.should_exit = True
    thread.join(timeout=5)


def _get_or_create_user_token(email: str, name: str, city: str = "Bengaluru") -> str:
    db = SessionLocal()
    try:
        try:
            _, token = register_user(
                db,
                UserRegister(
                    email=email,
                    name=name,
                    password="password123",
                    default_city=city,
                    default_address=f"100 MG Road, {city}",
                ),
            )
            return token
        except ServiceError:
            from app.models.user import User

            u = db.query(User).filter(User.email == email).first()
            return create_access_token(u.id, {"email": u.email})
    finally:
        db.close()


def test_mcp_unauthenticated_rejected(mcp_server_url):
    resp = httpx.post(f"{mcp_server_url}/mcp", json={"jsonrpc": "2.0", "id": 1, "method": "initialize"})
    assert resp.status_code == 401


def _parse(res) -> dict:
    return json.loads(res.content[0].text)


@pytest.mark.asyncio
async def test_mcp_streamable_http_tools_and_isolation(mcp_server_url):
    token_a = _get_or_create_user_token("mcp_alice@example.com", "MCP Alice")
    token_b = _get_or_create_user_token("mcp_bob@example.com", "MCP Bob")

    mcp_url = f"{mcp_server_url}/mcp"
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    async with streamablehttp_client(mcp_url, headers=headers_a) as (read, write, _):
        async with ClientSession(read, write) as session:
            await session.initialize()

            tools_res = await session.list_tools()
            tool_names = {t.name for t in tools_res.tools}
            assert "search_restaurants" in tool_names
            assert "get_menu" in tool_names
            assert "search_menu_items" in tool_names
            assert "add_to_cart" in tool_names
            assert "preview_checkout" in tool_names
            assert "place_order" in tool_names
            assert "track_order" in tool_names
            assert len(tool_names) >= 17

            # Get menu for R001
            menu_res = await session.call_tool("get_menu", {"restaurant_id": "R001"})
            assert not menu_res.isError
            menu_data = _parse(menu_res)
            assert menu_data["restaurant_id"] == "R001"
            assert menu_data["count"] == 25

            # Add D0001 to Alice's cart
            add_res = await session.call_tool(
                "add_to_cart",
                {"dish_id": "D0001", "quantity": 1, "replace_restaurant_if_different": True},
            )
            assert not add_res.isError
            assert _parse(add_res)["cart"]["item_count"] == 1

            # Unconfirmed order must return error payload
            unconf = await session.call_tool("place_order", {"confirmed": False})
            assert _parse(unconf)["error"] is True

            # Confirmed order succeeds & idempotency works
            idem_key = f"mcp-idem-{int(time.time())}"
            ord_res = await session.call_tool(
                "place_order",
                {"confirmed": True, "idempotency_key": idem_key},
            )
            order_id = _parse(ord_res)["order"]["id"]
            assert _parse(ord_res)["order"]["status"] == "PLACED"

            dup_res = await session.call_tool(
                "place_order",
                {"confirmed": True, "idempotency_key": idem_key},
            )
            assert _parse(dup_res)["order"]["id"] == order_id

            track_res = await session.call_tool("track_order", {"order_id": order_id})
            track_data = _parse(track_res)
            assert track_data["order_id"] == order_id
            assert track_data["status"] == "PLACED"

    # Bob's cart and orders must remain isolated
    async with streamablehttp_client(mcp_url, headers=headers_b) as (read_b, write_b, _):
        async with ClientSession(read_b, write_b) as session_b:
            await session_b.initialize()
            bob_cart = _parse(await session_b.call_tool("get_cart", {}))
            for item in bob_cart["cart"]["items"]:
                await session_b.call_tool("remove_cart_item", {"dish_id": item["dish_id"]})
            bob_cart = _parse(await session_b.call_tool("get_cart", {}))
            assert bob_cart["cart"]["item_count"] == 0
            bob_track = _parse(await session_b.call_tool("track_order", {"order_id": order_id}))
            assert bob_track["error"] is True
            assert bob_track["status_code"] == 404

            # Dietary safety cannot be bypassed via MCP place_order
            from app.models.dish import Dish
            from app.models.restaurant import Restaurant

            db = SessionLocal()
            try:
                egg_dish = (
                    db.query(Dish)
                    .join(Restaurant, Dish.restaurant_id == Restaurant.id)
                    .filter(Restaurant.is_open.is_(True), Dish.veg_type == "egg")
                    .first()
                )
            finally:
                db.close()

            if egg_dish:
                await session_b.call_tool(
                    "add_to_cart",
                    {"dish_id": egg_dish.id, "quantity": 1, "replace_restaurant_if_different": True},
                )
                prev = _parse(
                    await session_b.call_tool("preview_checkout", {"dietary_preference": "veg"})
                )
                assert prev["preview"]["can_checkout"] is False
                assert len(prev["preview"]["incompatible_items"]) == 1
                blocked = _parse(
                    await session_b.call_tool(
                        "place_order", {"confirmed": True, "dietary_preference": "veg"}
                    )
                )
                assert blocked["error"] is True
                assert blocked["status_code"] == 400
                await session_b.call_tool("remove_cart_item", {"dish_id": egg_dish.id})
