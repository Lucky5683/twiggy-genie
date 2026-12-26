"""CLI script to ingest the Twiggy Genie dataset idempotently."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.config import get_settings  # noqa: E402
from app.database import SessionLocal, init_db  # noqa: E402
from app.services.ingestion_service import ingest_dataset  # noqa: E402


def main() -> None:
    settings = get_settings()
    init_db()
    db = SessionLocal()
    try:
        report = ingest_dataset(db, settings.dataset_dir)
        print(json.dumps(report.to_dict(), indent=2))
    finally:
        db.close()


if __name__ == "__main__":
    main()
