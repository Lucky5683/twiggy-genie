"""Idempotent dataset ingestion for Twiggy Genie."""

import csv
import json
from dataclasses import dataclass, field
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.dish import Dish
from app.models.restaurant import Restaurant


@dataclass
class IngestionReport:
    restaurants_imported: int = 0
    restaurants_skipped: int = 0
    restaurants_invalid: int = 0
    dishes_imported: int = 0
    dishes_skipped: int = 0
    dishes_invalid: int = 0
    errors: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "restaurants_imported": self.restaurants_imported,
            "restaurants_skipped": self.restaurants_skipped,
            "restaurants_invalid": self.restaurants_invalid,
            "dishes_imported": self.dishes_imported,
            "dishes_skipped": self.dishes_skipped,
            "dishes_invalid": self.dishes_invalid,
            "errors": self.errors[:50],
        }


def _load_records(json_path: Path, csv_path: Path, is_dish: bool = False) -> list[dict]:
    if json_path.exists():
        with json_path.open("r", encoding="utf-8") as f:
            data = json.load(f)
            if not isinstance(data, list):
                raise ValueError(f"Expected list in {json_path}")
            return data
    if csv_path.exists():
        rows: list[dict] = []
        with csv_path.open("r", encoding="utf-8", newline="") as f:
            reader = csv.DictReader(f)
            for row in reader:
                if is_dish and isinstance(row.get("allergens"), str):
                    raw = row["allergens"].strip()
                    row["allergens"] = [a.strip() for a in raw.split(";") if a.strip()] if raw else []
                rows.append(row)
            return rows
    raise FileNotFoundError(f"Neither {json_path} nor {csv_path} found.")


def _parse_bool(val) -> bool:
    if isinstance(val, bool):
        return val
    if isinstance(val, str):
        v = val.strip().lower()
        if v in ("true", "1", "yes"):
            return True
        if v in ("false", "0", "no"):
            return False
    raise ValueError(f"Invalid boolean value: {val!r}")


def ingest_dataset(db: Session, dataset_dir: str | Path) -> IngestionReport:
    base = Path(dataset_dir)
    report = IngestionReport()

    restaurants_data = _load_records(base / "restaurants.json", base / "restaurants.csv", is_dish=False)
    existing_restaurant_ids = {r[0] for r in db.query(Restaurant.id).all()}

    seen_restaurant_ids: set[str] = set()
    for idx, row in enumerate(restaurants_data):
        try:
            rid = str(row["id"]).strip()
            name = str(row["name"]).strip()
            city = str(row["city"]).strip()
            cuisine = str(row["cuisine"]).strip()
            if not rid or not name or not city or not cuisine:
                raise ValueError("Missing required string field")
            if rid in existing_restaurant_ids or rid in seen_restaurant_ids:
                report.restaurants_skipped += 1
                continue

            restaurant = Restaurant(
                id=rid,
                name=name,
                city=city,
                cuisine=cuisine,
                description=str(row.get("description") or "").strip(),
                lat=float(row["lat"]),
                lng=float(row["lng"]),
                rating=float(row["rating"]),
                open_hours=str(row["open_hours"]).strip(),
                is_open=_parse_bool(row["is_open"]),
                price_band=int(row["price_band"]),
            )
            db.add(restaurant)
            seen_restaurant_ids.add(rid)
            existing_restaurant_ids.add(rid)
            report.restaurants_imported += 1
        except (KeyError, ValueError, TypeError) as exc:
            report.restaurants_invalid += 1
            report.errors.append(f"Restaurant row {idx}: {exc}")

    db.flush()

    dishes_data = _load_records(base / "dishes.json", base / "dishes.csv", is_dish=True)
    existing_dish_ids = {d[0] for d in db.query(Dish.id).all()}
    seen_dish_ids: set[str] = set()

    for idx, row in enumerate(dishes_data):
        try:
            did = str(row["id"]).strip()
            rid = str(row["restaurant_id"]).strip()
            name = str(row["name"]).strip()
            veg_type = str(row["veg_type"]).strip().lower()
            if not did or not rid or not name:
                raise ValueError("Missing required dish field")
            if veg_type not in ("veg", "egg", "nonveg"):
                raise ValueError(f"Invalid veg_type: {veg_type!r}")
            if rid not in existing_restaurant_ids:
                raise ValueError(f"Unknown restaurant_id: {rid!r}")
            if did in existing_dish_ids or did in seen_dish_ids:
                report.dishes_skipped += 1
                continue

            raw_allergens = row.get("allergens")
            if raw_allergens is None:
                allergens = None
            elif isinstance(raw_allergens, list):
                allergens = [str(a).strip().lower() for a in raw_allergens if str(a).strip()]
            else:
                raise ValueError(f"Invalid allergens format: {raw_allergens!r}")

            price = int(row["price"])
            prep_minutes = int(row["prep_minutes"])
            spice_level = int(row["spice_level"])
            if price <= 0 or prep_minutes <= 0:
                raise ValueError("price and prep_minutes must be positive")

            dish = Dish(
                id=did,
                restaurant_id=rid,
                name=name,
                veg_type=veg_type,
                jain_friendly=_parse_bool(row["jain_friendly"]),
                spice_level=spice_level,
                allergens=allergens,
                price=price,
                prep_minutes=prep_minutes,
                rating=float(row["rating"]),
            )
            db.add(dish)
            seen_dish_ids.add(did)
            existing_dish_ids.add(did)
            report.dishes_imported += 1
        except (KeyError, ValueError, TypeError) as exc:
            report.dishes_invalid += 1
            report.errors.append(f"Dish row {idx}: {exc}")

    db.commit()
    return report
