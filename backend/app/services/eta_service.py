"""Grounded delivery ETA estimation using Haversine distance + dish prep time."""

import math
from dataclasses import dataclass

from app.models.restaurant import Restaurant


CITY_CENTERS: dict[str, tuple[float, float]] = {
    "bengaluru": (12.9716, 77.5946),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
    "pune": (18.5204, 73.8567),
}

AVERAGE_DELIVERY_SPEED_KMPH = 24.0  # 0.4 km/min (~2.5 min/km)
BASE_DISPATCH_MINUTES = 4


@dataclass
class EtaEstimate:
    prep_minutes: int
    travel_minutes: int
    total_minutes: int
    is_exact_user_coords: bool
    note: str


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def estimate_travel_minutes(
    restaurant: Restaurant,
    user_lat: float | None = None,
    user_lng: float | None = None,
) -> tuple[int, bool, str]:
    if user_lat is not None and user_lng is not None:
        dist_km = haversine_km(restaurant.lat, restaurant.lng, user_lat, user_lng)
        travel = max(5, round((dist_km / AVERAGE_DELIVERY_SPEED_KMPH) * 60) + BASE_DISPATCH_MINUTES)
        return (
            travel,
            True,
            f"Estimated from {dist_km:.1f} km distance to your coordinates.",
        )

    center = CITY_CENTERS.get(restaurant.city.strip().lower())
    if center is not None:
        dist_km = haversine_km(restaurant.lat, restaurant.lng, center[0], center[1])
        travel = max(8, round((dist_km / AVERAGE_DELIVERY_SPEED_KMPH) * 60) + BASE_DISPATCH_MINUTES)
        return (
            travel,
            False,
            f"Approximate estimate from {restaurant.city} city center ({dist_km:.1f} km); exact address coordinates not set.",
        )

    return (
        20,
        False,
        "Approximate 20 min travel time (user coordinates unavailable).",
    )


def estimate_dish_eta(
    restaurant: Restaurant,
    prep_minutes: int,
    user_lat: float | None = None,
    user_lng: float | None = None,
) -> EtaEstimate:
    travel, is_exact, note = estimate_travel_minutes(restaurant, user_lat, user_lng)
    total = prep_minutes + travel
    return EtaEstimate(
        prep_minutes=prep_minutes,
        travel_minutes=travel,
        total_minutes=total,
        is_exact_user_coords=is_exact,
        note=f"{prep_minutes}m prep + {travel}m travel. {note}",
    )
