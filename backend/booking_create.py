import random
import string
from datetime import datetime

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session

from backend.booking_pricing import compute_booking_total, load_club_addons
from backend.booking_service import assert_slot_available, lock_room
from backend.errors import booking_overlap_error
from backend.models import Booking, Club, Room, Tariff, User
from backend.reliability import assert_guests_count, assert_payment_method
from backend.tariff_service import get_tariff_or_404, resolve_booking_window


def _generate_receipt_id(db: Session) -> str:
    chars = string.ascii_uppercase + string.digits
    for _ in range(32):
        code = "#" + "".join(random.choices(chars, k=4))
        if not db.query(Booking).filter(Booking.receipt_id == code).first():
            return code
    raise HTTPException(status_code=500, detail="Could not allocate receipt id")


def create_booking_locked(
    db: Session,
    *,
    user: User,
    room_id: int,
    tariff_id: int,
    booking_date,
    start_time: str | None,
    hourly_units: int,
    payment_method: str,
    guests_count: int,
    addon_ids: list[int],
    is_open_match: bool,
    missing_players: int,
    price_per_player: float | None,
) -> Booking:
    try:
        room = lock_room(db, room_id)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        club = db.query(Club).filter(Club.id == room.club_id).first()
        if not club:
            raise HTTPException(status_code=404, detail="Club not found")

        tariff = get_tariff_or_404(db, tariff_id, room_id)
        assert_guests_count(room, guests_count)
        assert_payment_method(user, payment_method)

        start, end, ends_next_day, tariff_total = resolve_booking_window(
            tariff,
            booking_date,
            start_time,
            hourly_units,
        )

        assert_slot_available(
            db,
            room,
            booking_date,
            start,
            end,
            ends_next_day=ends_next_day,
        )

        addons = load_club_addons(db, club.id, addon_ids)
        total_price = compute_booking_total(tariff_total, addons, guests_count=guests_count)

        booking = Booking(
            room_id=room_id,
            tariff_id=tariff.id,
            user_id=user.id,
            date=booking_date,
            start_time=start,
            end_time=end,
            ends_next_day=ends_next_day,
            status="pending",
            payment_method=payment_method,
            receipt_id=_generate_receipt_id(db),
            guests_count=guests_count,
            total_price=total_price,
            attendance_status="pending",
            reminder_sent=False,
            is_open_match=is_open_match,
            missing_players=missing_players if is_open_match else 0,
            price_per_player=price_per_player if is_open_match else None,
        )
        booking.addons = addons
        db.add(booking)
        db.commit()
        db.refresh(booking)
        return booking
    except HTTPException:
        db.rollback()
        raise
    except OperationalError as exc:
        db.rollback()
        if "database is locked" in str(exc).lower():
            raise booking_overlap_error(
                datetime.min.time(),
                datetime.min.time(),
            ) from exc
        raise HTTPException(status_code=503, detail="Database busy, retry") from exc
    except IntegrityError as exc:
        db.rollback()
        raise booking_overlap_error(datetime.min.time(), datetime.min.time()) from exc
