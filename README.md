# Twiggy Genie — Order Food from Any AI Assistant, Over MCP

Twiggy Genie is an AI-powered food-ordering platform where both external MCP-compatible AI assistants (Claude, ChatGPT, Gemini) and Twiggy's own Genie web application interact with the same authenticated Twiggy MCP server and commerce backend.

## Problem Statement

Users want to order food naturally—e.g. *"Order something spicy under ₹300 that arrives within 30 minutes. I'm vegetarian and allergic to peanuts."*—without sacrificing dietary/allergen safety, budget accuracy, honest delivery estimates, or explicit order confirmation.

## Main Features

- **Commerce Backend (FastAPI + SQLAlchemy + SQLite)**:
  - Idempotent ingestion of 120 restaurants and 3,000 dishes (`dataset/twiggy_genie_v1/`).
  - User registration, login, JWT Bearer authentication, and per-user cart/order isolation.
  - Deterministic dietary (`veg`, `jain`, `egg`, `nonveg`) and conservative allergen validation (unknown allergens are treated as unsafe).
  - Prompt-injection sanitization on untrusted restaurant descriptions.
  - Grounded ETA calculation (`prep_minutes` + Haversine travel time).
  - Simulated order lifecycle (`PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP → OUT_FOR_DELIVERY → DELIVERED`, plus cancellation).
- **Authenticated Remote MCP Server (Official Python MCP SDK, Streamable HTTP)**:
  - Exposes 20 MCP tools at `/mcp` over Streamable HTTP.
  - Per-user Bearer token authentication bound to `ContextVar` (AI agents never pass `user_id`).
  - Idempotent order placement and mandatory explicit confirmation (`confirmed=true`, plus `high_value_confirmed=true` above ₹2,000).
- **Genie AI Agent & Web Application (React + TypeScript + Vite + Tailwind CSS)**:
  - Streaming SSE responses (`/api/agent/chat/stream`), visible tool execution badges, live cart panel, explicit order confirmation card, and order tracking timeline.

## Technology Stack

- **Backend**: Python 3.11+, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn, PyJWT, bcrypt, pytest
- **MCP**: Official `mcp` Python SDK (Streamable HTTP transport via `FastMCP`)
- **AI Agent**: OpenAI tool-calling (`gpt-4o-mini`) with deterministic MCP safety fallback
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons

## Project Structure

```
twiggy-genie/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routers/
│   │   ├── services/
│   │   └── utils/
│   ├── tests/
│   └── requirements.txt
├── mcp_server/
│   ├── server.py
│   ├── auth.py
│   ├── tests/
│   └── requirements.txt
├── genie/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── dataset/twiggy_genie_v1/
├── scripts/
│   ├── ingest_dataset.py
│   └── eval_intents.py
├── docs/IMPLEMENTATION_STATUS.md
├── .env.example
├── .gitignore
├── docker-compose.yml
├── render.yaml
├── ARCHITECTURE.md
└── README.md
```

## Local Installation & Startup

### 1. Environment Configuration

```bash
cp .env.example .env
# Edit .env and set SECRET_KEY and optionally OPENAI_API_KEY
```

### 2. Backend & Dataset Ingestion

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r backend/requirements.txt
python scripts/ingest_dataset.py

# Start Commerce Backend (port 8000)
uvicorn app.main:app --app-dir backend --reload --port 8000
```

### 3. Twiggy MCP Server (port 8001)

```bash
uvicorn mcp_server.server:app --port 8001
```

### 4. Genie Frontend (port 5173)

```bash
cd genie
npm install
npm run dev
```

## MCP Connection Instructions

Connect any Streamable HTTP MCP client to `http://localhost:8001/mcp` with header:
```
Authorization: Bearer <your-jwt-token>
```
Obtain a development token via `POST http://localhost:8000/api/auth/demo-token` or `POST /api/auth/login`.

## Testing

```bash
# Run all backend and MCP tests
pytest backend/tests mcp_server/tests -v

# Run 40-intent evaluation
python scripts/eval_intents.py

# Verify frontend production build
cd genie && npm run build
```

## Deployment

- **Backend & MCP Server**: Configured via `render.yaml` and `Dockerfile.backend` / `Dockerfile.mcp` for Render or Docker Compose. Set `SECRET_KEY`, `DATABASE_URL` (persistent disk or managed Postgres), `CORS_ORIGINS`, and `OPENAI_API_KEY`.
- **Frontend**: Configured via `genie/vercel.json` for Vercel. Set `VITE_API_BASE_URL` to your deployed backend URL.

## Limitations

- Order status transitions are simulated (`POST /api/orders/{id}/advance`); no real restaurant or delivery partner receives orders.
- When `OPENAI_API_KEY` is unset or rate-limited (HTTP 429), the Genie agent falls back to its deterministic constraint-extraction and MCP tool pipeline.
- Travel time uses Haversine distance to user coordinates or city-center approximation when exact coordinates are not set.
