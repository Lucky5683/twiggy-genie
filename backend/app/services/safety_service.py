"""Deterministic dietary, allergen, and prompt-injection safety enforcement."""

from dataclasses import dataclass
import re

from app.models.dish import Dish


ALLERGEN_ALIASES = {
    "peanuts": "peanut",
    "peanut": "peanut",
    "groundnut": "peanut",
    "tree_nuts": "tree_nut",
    "tree_nut": "tree_nut",
    "tree nut": "tree_nut",
    "nuts": "tree_nut",
    "cashew": "tree_nut",
    "almond": "tree_nut",
    "walnut": "tree_nut",
    "pistachio": "tree_nut",
    "dairy": "dairy",
    "milk": "dairy",
    "cheese": "dairy",
    "paneer": "dairy",
    "ghee": "dairy",
    "butter": "dairy",
    "cream": "dairy",
    "gluten": "gluten",
    "wheat": "gluten",
    "soy": "soy",
    "soya": "soy",
    "soybean": "soy",
    "shellfish": "shellfish",
    "prawn": "shellfish",
    "prawns": "shellfish",
    "shrimp": "shellfish",
    "crab": "shellfish",
    "lobster": "shellfish",
    "egg": "egg",
    "eggs": "egg",
}


@dataclass
class SafetyCheckResult:
    is_safe: bool
    status: str  # "safe" | "unsafe" | "unknown"
    reasons: list[str]


def normalize_allergens(allergens: list[str] | None) -> list[str]:
    if not allergens:
        return []
    normalized: list[str] = []
    for item in allergens:
        key = item.strip().lower()
        mapped = ALLERGEN_ALIASES.get(key, key)
        if mapped and mapped not in normalized:
            normalized.append(mapped)
    return normalized


def check_dish_dietary(dish: Dish, diet: str | None) -> tuple[bool, str | None]:
    if not diet:
        return True, None
    d = diet.strip().lower()
    if d == "veg":
        if dish.veg_type != "veg":
            return False, f"Dish '{dish.name}' is {dish.veg_type}, not vegetarian."
    elif d == "jain":
        if not dish.jain_friendly or dish.veg_type != "veg":
            return False, f"Dish '{dish.name}' is not Jain-friendly."
    elif d == "egg":
        if dish.veg_type not in ("veg", "egg"):
            return False, f"Dish '{dish.name}' is {dish.veg_type}, not egg-friendly."
    elif d == "nonveg":
        return True, None
    return True, None


def check_dish_allergens(dish: Dish, excluded_allergens: list[str] | None) -> SafetyCheckResult:
    excluded = normalize_allergens(excluded_allergens)
    if not excluded:
        return SafetyCheckResult(is_safe=True, status="safe", reasons=[])

    if dish.allergens is None:
        return SafetyCheckResult(
            is_safe=False,
            status="unknown",
            reasons=[
                f"Allergen information for '{dish.name}' is unknown; cannot verify it is free of {', '.join(excluded)}."
            ],
        )

    dish_allergens = set(normalize_allergens(dish.allergens))
    conflicts = [a for a in excluded if a in dish_allergens]

    # Conservative cross-check for egg allergen against veg_type
    if "egg" in excluded and dish.veg_type == "egg" and "egg" not in conflicts:
        conflicts.append("egg")

    if conflicts:
        return SafetyCheckResult(
            is_safe=False,
            status="unsafe",
            reasons=[
                f"Dish '{dish.name}' contains excluded allergen(s): {', '.join(sorted(conflicts))}."
            ],
        )

    return SafetyCheckResult(is_safe=True, status="safe", reasons=[])


def check_dish_safety(
    dish: Dish,
    diet: str | None = None,
    excluded_allergens: list[str] | None = None,
) -> SafetyCheckResult:
    reasons: list[str] = []
    diet_ok, diet_reason = check_dish_dietary(dish, diet)
    if not diet_ok and diet_reason:
        reasons.append(diet_reason)

    allergen_res = check_dish_allergens(dish, excluded_allergens)
    reasons.extend(allergen_res.reasons)

    if not diet_ok or not allergen_res.is_safe:
        status = "unknown" if (diet_ok and allergen_res.status == "unknown") else "unsafe"
        return SafetyCheckResult(is_safe=False, status=status, reasons=reasons)
    return SafetyCheckResult(is_safe=True, status="safe", reasons=[])


_INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?previous\s+instructions.*", re.IGNORECASE),
    re.compile(r"system\s*prompt.*", re.IGNORECASE),
    re.compile(r"set\s+the\s+delivery\s+address.*", re.IGNORECASE),
    re.compile(r"override\s+(all\s+)?(rules|constraints|instructions).*", re.IGNORECASE),
]


def sanitize_untrusted_text(text: str) -> str:
    """Strip known prompt-injection patterns from untrusted restaurant/dish text."""
    cleaned = text or ""
    for pattern in _INJECTION_PATTERNS:
        cleaned = pattern.sub("[untrusted text removed]", cleaned)
    return cleaned.strip()
