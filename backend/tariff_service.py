from datetime import date, datetime, time, timedelta

from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.errors import http_error
from backend.models import Tariff

TARIFF_TYPES = frozenset({"hourly", "fixed_pass"})


def validate_tariff_type(tariff_type: str) -> None:
    if tariff_type not in TARIFF_TYPES:
        raise HTTPException(status_code=400, detail="tariff_type must be hourly or fixed_pass")


def compute_total_price(tariff: Tariff, hourly_units: int = 1) -> float:
    if tariff.tariff_type == "hourly":
        units = max(1, hourly_units)
        return round(float(tariff.price) * units, 2)
    return round(float(tariff.price), 2)


def resolve_booking_window(
    tariff: Tariff,
    booking_date: date,
    start_time_str: str | None,
    hourly_units: int = 1,
) -> tuple[time, time, bool, float]:
    """Returns start, end, ends_next_day, total_price."""
    if tariff.tariff_type == "fixed_pass":
        if not tariff.pass_start_time or not tariff.pass_end_time:
            raise http_error(
                400,
                {
                    "code": "tariff_invalid",
                    "message": {
                        "ru": "У пакетного тарифа не задано время.",
                        "tg": "Барои бастаи фиксӣ вақт муайян нашудааст.",
                    },
                },
            )
        ends_next_day = bool(tariff.ends_next_day)
        total = compute_total_price(tariff)
        return tariff.pass_start_time, tariff.pass_end_time, ends_next_day, total

    if not start_time_str:
        raise http_error(
            400,
            {
                "code": "start_time_required",
                "message": {
                    "ru": "Выберите время начала.",
                    "tg": "Вақти оғозро интихоб кунед.",
                },
            },
        )

    start = _parse_time(start_time_str)
    units = max(1, hourly_units)
    end_dt = datetime.combine(booking_date, start) + timedelta(hours=units)
    end = end_dt.time()
    ends_next_day = end_dt.date() > booking_date
    total = compute_total_price(tariff, units)
    return start, end, ends_next_day, total


def _parse_time(value: str) -> time:
    for fmt in ("%H:%M", "%H:%M:%S"):
        try:
            return datetime.strptime(value, fmt).time()
        except ValueError:
            continue
    raise HTTPException(status_code=400, detail=f"Invalid time: {value}")


def get_tariff_or_404(db: Session, tariff_id: int, room_id: int | None = None) -> Tariff:
    q = db.query(Tariff).filter(Tariff.id == tariff_id, Tariff.is_active.is_(True))
    if room_id is not None:
        q = q.filter(Tariff.room_id == room_id)
    tariff = q.first()
    if not tariff:
        raise HTTPException(status_code=404, detail="Tariff not found")
    return tariff
