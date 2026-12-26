# Twiggy Genie — System Architecture

## 1. High-Level Overview

Twiggy Genie separates concerns into three runtime components sharing a single commerce service layer and SQLite/SQL database:

1. **Commerce Backend (`backend/`)**: FastAPI REST API + SQLAlchemy models + deterministic safety, ETA, cart, and order services.
2. **Twiggy MCP Server (`mcp_server/`)**: Official Python MCP SDK (`FastMCP`) exposing 20 tools over Streamable HTTP (`/mcp`) with Bearer JWT authentication.
3. **Genie Web Application (`genie/`)**: React + TypeScript + Tailwind CSS frontend consuming the backend REST & SSE streaming APIs.

## 2. Database Relationships

- `users (1) ── (0..1) carts (1) ── (*) cart_items (*) ── (1) dishes`
- `restaurants (1) ── (*) dishes`
- `users (1) ── (*) orders (1) ── (*) order_items`
- `orders (1) ── (*) order_status_history`
- Unique constraints enforce one cart per user (`carts.user_id`), one line per dish in a cart (`uq_cart_dish`), and per-user idempotent order placement (`uq_order_user_idempotency`).

## 3. Authentication & User Isolation

- Passwords are hashed with `bcrypt`; sessions use HS256 JWT Bearer tokens (`backend/app/utils/security.py`).
- Both FastAPI (`get_current_user`) and the MCP Server (`MCPBearerAuthMiddleware` + `ContextVar`) validate the Bearer token on every request.
- MCP tools never accept `user_id` as an argument; user identity is derived strictly from the validated token.

## 4. Safety Enforcement

- **Allergens & Diet (`backend/app/services/safety_service.py`)**: Enforced deterministically in Python on search, menu, and checkout preview. Dishes with `allergens=None` are treated as `unknown` (unsafe when any allergen is excluded).
- **Prompt Injection Defense**: Restaurant descriptions are sanitized via `sanitize_untrusted_text()`, and the agent system prompt treats all catalog text as untrusted data.
- **Confirmation & High-Value Guard**: `place_order` requires `confirmed=true`, and orders over ₹2,000 require `high_value_confirmed=true`.

## 5. Streaming & Order Lifecycle

- `POST /api/agent/chat/stream` emits Server-Sent Events (`status`, `tool`, `token`, `done`).
- Orders follow `PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP → OUT_FOR_DELIVERY → DELIVERED`, with `CANCELLED` permitted in `PLACED`, `CONFIRMED`, or `PREPARING`.
