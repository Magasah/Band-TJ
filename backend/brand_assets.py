from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "frontend" / "public"
DIST = ROOT / "frontend" / "dist"

BRAND_HERO = PUBLIC / "brand-hero.jpg"
BRAND_ICON = PUBLIC / "android-chrome-192x192.png"


def resolve_brand_hero() -> Path | None:
    for path in (BRAND_HERO, PUBLIC / "photo_2026-05-30_11-04-30.jpg", DIST / "brand-hero.jpg"):
        if path.is_file():
            return path
    return None
