from datetime import time
from typing import Any

from fastapi import HTTPException


def _fmt(t: time) -> str:
    return t.strftime("%H:%M")


def http_error(status: int, payload: dict[str, Any]) -> HTTPException:
    return HTTPException(status_code=status, detail=payload)


def booking_overlap_error(existing_start: time, existing_end: time) -> HTTPException:
    s, e = _fmt(existing_start), _fmt(existing_end)
    return http_error(
        409,
        {
            "code": "booking_overlap",
            "message": {
                "ru": f"Это время уже занято ({s}–{e}). Выберите другой интервал.",
                "tg": f"Ин вақт банд аст ({s}–{e}). Лутфан вақти дигар интихоб кунед.",
            },
            "conflict": {"start": s, "end": e},
        },
    )


def invalid_time_range_error() -> HTTPException:
    return http_error(
        400,
        {
            "code": "invalid_time_range",
            "message": {
                "ru": "Время окончания должно быть позже времени начала.",
                "tg": "Вақти анҷом бояд аз вақти оғоз дертар бошад.",
            },
        },
    )


def cash_not_allowed_error() -> HTTPException:
    return http_error(
        403,
        {
            "code": "cash_not_allowed",
            "message": {
                "ru": "Наличные недоступны: у вас 2+ неявок. Оплатите картой.",
                "tg": "Пули нақд дастрас нест: 2+ ғайбият. Танҳо бо корт пардохт кунед.",
            },
        },
    )


def guests_capacity_error(capacity: int, kind: str) -> HTTPException:
    if kind == "min":
        msg_ru, msg_tg = "Минимум 1 гость.", "Ҳадди ақал 1 меҳмон."
    else:
        msg_ru = f"Максимум {capacity} гостей для этой комнаты."
        msg_tg = f"Ҳадди аксар {capacity} меҳмон барои ин толор."
    return http_error(
        400,
        {
            "code": "guests_capacity",
            "message": {"ru": msg_ru, "tg": msg_tg},
            "max_capacity": capacity,
        },
    )


def outside_working_hours_error(open_t: time, close_t: time) -> HTTPException:
    return http_error(
        400,
        {
            "code": "outside_working_hours",
            "message": {
                "ru": f"Бронь возможна только с {_fmt(open_t)} до {_fmt(close_t)}.",
                "tg": f"Брон танҳо аз {_fmt(open_t)} то {_fmt(close_t)} имконпазир аст.",
            },
        },
    )
