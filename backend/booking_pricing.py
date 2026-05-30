"""Server-side booking total: (tariff × guests) + addons."""

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.models import Addon


def load_club_addons(db: Session, club_id: int, addon_ids: list[int]) -> list[Addon]:
    if not addon_ids:
        return []
    unique_ids = list(dict.fromkeys(addon_ids))
    addons = (
        db.query(Addon)
        .filter(
            Addon.club_id == club_id,
            Addon.id.in_(unique_ids),
            Addon.is_active.is_(True),
        )
        .all()
    )
    if len(addons) != len(unique_ids):
        raise HTTPException(status_code=400, detail="One or more addons are invalid for this venue")
    return addons


def compute_booking_total(
    tariff_amount: float,
    addons: list[Addon],
    *,
    guests_count: int = 1,
) -> float:
    guests = max(1, int(guests_count or 1))
    tariff_part = round(float(tariff_amount) * guests, 2)
    addon_sum = sum(float(a.price or 0) for a in addons)
    return round(tariff_part + addon_sum, 2)
