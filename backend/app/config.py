from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Twiggy Genie"
    app_env: str = "development"
    secret_key: str = "dev-secret-key-change-in-production-twiggy-genie-2026"
    access_token_expire_minutes: int = 1440

    database_url: str = f"sqlite:///{(ROOT_DIR / 'twiggy_genie.db').as_posix()}"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    dataset_dir: str = str(ROOT_DIR / "dataset" / "twiggy_genie_v1")

    llm_provider: str = "openai"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"

    mcp_host: str = "0.0.0.0"
    mcp_port: int = 8001
    mcp_mount_path: str = "/mcp"

    demo_operator_email: str = "operator@twiggygenie.local"
    demo_operator_password: str = "operator1234"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
