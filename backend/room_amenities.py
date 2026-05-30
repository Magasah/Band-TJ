import json
from typing import Any


def parse_amenities(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        data = json.loads(raw)
    except (json.JSONDecodeError, TypeError):
        return []
    if not isinstance(data, list):
        return []
    return [str(x) for x in data if isinstance(x, str) and x.strip()]


def dump_amenities(items: list[str] | None) -> str | None:
    if not items:
        return None
    cleaned = [x.strip() for x in items if isinstance(x, str) and x.strip()]
    return json.dumps(cleaned) if cleaned else None


def room_amenities_list(room: Any) -> list[str]:
    return parse_amenities(getattr(room, "amenities", None))
