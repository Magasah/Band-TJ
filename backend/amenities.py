"""Venue amenity keys by club category."""

CYBERCLUB_AMENITIES = frozenset({
    "vip",
    "ps5",
    "pc",
    "hookah",
    "bar",
})

FOOTBALL_AMENITIES = frozenset({
    "natural_grass",
    "artificial_turf",
    "shower",
    "lighting",
})

ALL_AMENITIES = CYBERCLUB_AMENITIES | FOOTBALL_AMENITIES


def amenities_for_category(category: str) -> frozenset[str]:
    if category == "football":
        return FOOTBALL_AMENITIES
    return CYBERCLUB_AMENITIES


def validate_amenities(category: str, items: list[str] | None) -> list[str]:
    if not items:
        return []
    allowed = amenities_for_category(category)
    out: list[str] = []
    for key in items:
        if isinstance(key, str) and key in allowed and key not in out:
            out.append(key)
    return out
