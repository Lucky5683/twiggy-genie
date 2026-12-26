from contextlib import asynccontextmanager
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import SessionLocal, init_db
from app.models.restaurant import Restaurant
from app.routers import agent, auth, cart, dishes, health, operator, orders, restaurants
from app.services.auth_service import ensure_demo_operator, ensure_demo_user
from app.services.exceptions import ServiceError
from app.services.ingestion_service import ingest_dataset


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    init_db()
    db = SessionLocal()
    try:
        ensure_demo_user(db)
        ensure_demo_operator(db)
        if db.query(Restaurant).count() == 0:
            dataset_path = Path(settings.dataset_dir)
            if dataset_path.exists():
                ingest_dataset(db, dataset_path)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description="Twiggy Genie Commerce Backend & AI Agent API",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(ServiceError)
    async def service_error_handler(_request: Request, exc: ServiceError):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})

    @app.get("/", tags=["health"])
    def root():
        return {
            "name": settings.app_name,
            "version": "1.0.0",
            "docs": "/docs",
            "health": "/health",
        }

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(restaurants.router)
    app.include_router(dishes.router)
    app.include_router(cart.router)
    app.include_router(orders.router)
    app.include_router(operator.router)
    app.include_router(agent.router)

    return app


app = create_app()
