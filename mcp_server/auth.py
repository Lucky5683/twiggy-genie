"""Per-user Bearer token authentication for the Twiggy MCP Server."""

from contextvars import ContextVar
import sys
from pathlib import Path

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / "backend") not in sys.path:
    sys.path.insert(0, str(ROOT / "backend"))

from app.database import SessionLocal  # noqa: E402
from app.services.auth_service import get_user_from_token  # noqa: E402
from app.services.exceptions import ServiceError  # noqa: E402


current_user_id_var: ContextVar[int | None] = ContextVar("current_user_id", default=None)


class MCPBearerAuthMiddleware(BaseHTTPMiddleware):
    """Authenticate every MCP HTTP request via Bearer JWT and bind user_id to ContextVar."""

    async def dispatch(self, request: Request, call_next):
        if request.url.path == "/health":
            return await call_next(request)

        auth_header = request.headers.get("authorization") or ""
        if not auth_header.lower().startswith("bearer "):
            return JSONResponse(
                status_code=401,
                content={"error": "unauthorized", "detail": "Missing Bearer token."},
                headers={"WWW-Authenticate": "Bearer"},
            )

        token = auth_header.split(" ", 1)[1].strip()
        db = SessionLocal()
        try:
            user = get_user_from_token(db, token)
            token_ctx = current_user_id_var.set(user.id)
        except ServiceError as exc:
            return JSONResponse(
                status_code=exc.status_code,
                content={"error": "unauthorized", "detail": exc.message},
                headers={"WWW-Authenticate": "Bearer"},
            )
        finally:
            db.close()

        try:
            return await call_next(request)
        finally:
            current_user_id_var.reset(token_ctx)
