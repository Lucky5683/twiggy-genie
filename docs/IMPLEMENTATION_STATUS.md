# Twiggy Genie — Implementation Status

## Progress Checklist

- [x] **Phase 1 — Dataset & Commerce Backend**
  - [x] Database models (`User`, `Restaurant`, `Dish`, `Cart`, `CartItem`, `Order`, `OrderItem`, `OrderStatusHistory`)
  - [x] Idempotent dataset ingestion (`restaurants.json`, `dishes.json`: 120 restaurants, 3,000 dishes)
  - [x] Commerce REST API (Auth, Restaurants, Dishes, Filtering, Cart, Checkout Preview, Order Placement, Order Tracking & Simulator)
  - [x] Unit & integration tests (`backend/tests/test_phase1.py`)
- [x] **Phase 2 — Twiggy MCP Server**
  - [x] Official Python MCP SDK (`mcp==1.9.0`, `FastMCP`) with Streamable HTTP transport (`/mcp`)
  - [x] Per-user Bearer token authentication & user isolation (`MCPBearerAuthMiddleware` + `ContextVar`)
  - [x] 20 MCP tools backed by shared commerce service layer
  - [x] MCP protocol compatibility & real `streamablehttp_client` tests (`mcp_server/tests/test_mcp_server.py`)
- [x] **Phase 3 — Genie AI Agent**
  - [x] Structured NLU & constraint extraction
  - [x] Deterministic allergy, dietary, budget & ETA enforcement
  - [x] Prompt injection sanitization & defense
  - [x] Explicit order confirmation & >₹2,000 re-confirmation guard
  - [x] SSE streaming endpoint (`/api/agent/chat/stream`)
  - [x] Intent evaluation suite (`scripts/eval_intents.py`: 40/40 passed via deterministic MCP fallback when OpenAI returned HTTP 429)
- [x] **Phase 4 — Genie Web Application (Customer-Facing Redesign & Operator Console)**
  - [x] React + TypeScript + Vite + Tailwind CSS setup (`genie/`)
  - [x] Customer-facing food-delivery layout (`Header`, `Hero`, `CategoryList`, `FilterPanel`, `RestaurantGrid`, `DishGrid`, `RestaurantMenuModal`)
  - [x] Reusable hooks (`useAuth`, `useCatalog`, `useCart`, `useOrders`, `useGenieChat`) and separate food image mapper (`foodImages.ts`)
  - [x] Top-right `Ask Genie` button opening floating `GenieChatDrawer` with SSE streaming & friendly tool labels
  - [x] Slide-over `CartDrawer` + `CheckoutSummary` with explicit confirmation & >₹2,000 re-confirmation
  - [x] Customer-only `OrdersDrawer` + `OrderTimeline` (read-only status, 6-stage timeline, refresh, and permitted cancellation)
  - [x] Separate `/operator` route (`OperatorDashboard.tsx`) with RBAC-protected operator sign-in and single-stage order progression
  - [x] Production frontend build (`npm run build`: `tsc -b && vite build` passed in 3.99s)
- [x] **Phase 5 — Testing, Documentation & Deployment Prep**
  - [x] Full backend & MCP pytest suite (9/9 passed)
  - [x] `README.md` & `ARCHITECTURE.md`
  - [x] `.env.example`, `.gitignore`, `docker-compose.yml`, `Dockerfile.backend`, `Dockerfile.mcp`, `render.yaml`, `genie/vercel.json`
  - [ ] Live cloud deployment (blocked: Render/Vercel hosting credentials not present in environment)

## Test Results

- `pytest backend/tests mcp_server/tests -v`: **20 passed** in 28.42s (`test_phase1.py`: 4, `test_safety_cases.py`: 6, `test_agent_intents.py`: 3, `test_order_lifecycle.py`: 5, `test_mcp_server.py`: 2; includes vegetarian/egg/Jain checkout validation and MCP dietary bypass tests)
- `cd genie && npm run build`: `tsc -b && vite build` succeeded in 11.77s
- **Catalog Fetch Bug Root Cause & Fix**: Fixed Vite proxy target (`http://localhost:8000` -> `http://127.0.0.1:8000` with `changeOrigin: true` in `genie/vite.config.ts`) to avoid Windows IPv6 `::1` vs IPv4 `127.0.0.1` `ECONNREFUSED`, separated network vs HTTP errors in `genie/src/services/api.ts`, made `reload()` retry metadata + catalog in `useCatalog.ts`, and made loading/error/empty states mutually exclusive in `App.tsx`.
- **Live HTTP + Vite Proxy E2E**: Verified `GET /`, `GET /` on Vite `:5173`, `POST /api/auth/demo-token`, `POST /api/agent/chat/stream` (SSE), `GET /api/cart`, `POST /api/orders`, `POST /api/orders/{id}/advance`, and `GET :8001/health`
- **Live Vite Proxy Catalog Verification (`http://127.0.0.1:5173`)**: Verified `/health` (`120` restaurants, `3000` dishes), `/api/restaurants/meta` (`6` cities, `8` cuisines), `/api/restaurants?city=Bengaluru&only_open=true&limit=12` (`12`), `/api/dishes` pagination (`offset=0` -> `12`, `offset=12` -> `12`), `/api/dishes` dietary/allergen/budget/spice filter (`30`), and `/api/restaurants/R001/menu` (`25`) all return `200 OK`.
- **Browser Automation**: Blocked (`DevToolsActivePort` not found because Chrome remote debugging was not enabled in the host Chrome instance)

## Known Issues & Deployment Status

- **GitHub**: Pushed to `https://github.com/Lucky5683/twiggy-genie.git` (`main`, commit `e32f045`).
- **PostgreSQL Readiness**: Added `psycopg2-binary==2.9.10`, `postgres://` -> `postgresql://` normalization in `backend/app/database.py`, and `twiggy-genie-db` (Render `plan: free`) in `render.yaml`. Note: Render's free PostgreSQL tier expires after 30 days and has no automatic backups.
- **Live Cloud Deployment**: Blocked on host authorization — `render` and `vercel` CLIs are not installed and no `RENDER_*` / `VERCEL_*` API tokens are configured in this environment.
- **LLM Quota**: The `OPENAI_API_KEY` in the current shell environment returned HTTP 429 (quota/rate limit); live OpenAI tool-calling will activate automatically when a funded `OPENAI_API_KEY` is provided.
