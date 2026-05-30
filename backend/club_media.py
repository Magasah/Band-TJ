import json
from typing import Any

MAX_CLUB_PHOTOS = 4


def parse_photos(raw: str | None) -> list[str]:
    if not raw:
        return []
    try:
        data = json.loads(raw)
    except (json.JSONDecodeError, TypeError):
        return []
    if not isinstance(data, list):
        return []
    out: list[str] = []
    for item in data:
        if isinstance(item, str) and item.strip():
            out.append(item.strip())
        if len(out) >= MAX_CLUB_PHOTOS:
            break
    return out


def dump_photos(urls: list[str] | None) -> str | None:
    if not urls:
        return None
    cleaned = []
    for url in urls:
        if isinstance(url, str) and url.strip():
            cleaned.append(url.strip())
        if len(cleaned) >= MAX_CLUB_PHOTOS:
            break
    return json.dumps(cleaned) if cleaned else None


def club_cover(club: Any) -> str | None:
    photos = parse_photos(getattr(club, "photos", None))
    if photos:
        return photos[0]
    return getattr(club, "photo", None)
