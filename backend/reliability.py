from sqlalchemy.orm import Session

from backend.errors import cash_not_allowed_error, guests_capacity_error, http_error
from backend.models import Booking, Room, User

NO_SHOW_CASH_BLOCK_THRESHOLD = 2
RELIABILITY_PENALTY = 10


def cash_allowed(user: User) -> bool:
    return user.no_show_count < NO_SHOW_CASH_BLOCK_THRESHOLD


def assert_payment_method(user: User, payment_method: str) -> None:
    if payment_method not in ("cash", "card"):
        raise http_error(400, {"code": "invalid_payment", "message": {"ru": "Неверный способ оплаты", "tg": "Усули пардохт нодуруст"}})
    if payment_method == "cash" and not cash_allowed(user):
        raise cash_not_allowed_error()


def assert_guests_count(room: Room, guests_count: int) -> None:
    cap = room.max_capacity or 1
    if guests_count < 1:
        raise guests_capacity_error(cap, "min")
    if guests_count > cap:
        raise guests_capacity_error(cap, "max")


def apply_attendance(db: Session, booking: Booking, attendance_status: str) -> User:
    if attendance_status not in ("attended", "no_show"):
        raise http_error(
            400,
            {
                "code": "invalid_attendance",
                "message": {
                    "ru": "Статус явки: attended или no_show",
                    "tg": "Ҳолати ҳузур: attended ё no_show",
                },
            },
        )

    if booking.attendance_status == attendance_status:
        return booking.user

    previous = booking.attendance_status
    booking.attendance_status = attendance_status
    user = booking.user

    if attendance_status == "no_show" and previous != "no_show":
        user.no_show_count = (user.no_show_count or 0) + 1
        user.reliability_score = max(0, (user.reliability_score or 100) - RELIABILITY_PENALTY)
    elif attendance_status == "attended" and previous == "no_show":
        user.no_show_count = max(0, (user.no_show_count or 0) - 1)
        user.reliability_score = min(100, (user.reliability_score or 0) + RELIABILITY_PENALTY)

    db.commit()
    db.refresh(booking)
    db.refresh(user)
    return user
