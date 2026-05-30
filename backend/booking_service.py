from datetime import date, datetime, time, timedelta

from sqlalchemy.orm import Session

from backend.errors import booking_overlap_error, invalid_time_range_error, outside_working_hours_error
from backend.models import Booking, Club, Room


def _window(booking_date: date, start: time, end: time, ends_next_day: bool) -> tuple[datetime, datetime]:
    start_dt = datetime.combine(booking_date, start)
    if ends_next_day or end <= start:
        end_dt = datetime.combine(booking_date + timedelta(days=1), end)
    else:
        end_dt = datetime.combine(booking_date, end)
    return start_dt, end_dt


def find_overlapping_booking(
    db: Session,
    room_id: int,
    booking_date: date,
    start: time,
    end: time,
    *,
    ends_next_day: bool = False,
    exclude_booking_id: int | None = None,
) -> Booking | None:
    new_start, new_end = _window(booking_date, start, end, ends_next_day)

    dates = {booking_date, booking_date - timedelta(days=1)}
    q = db.query(Booking).filter(
        Booking.room_id == room_id,
        Booking.status != "cancelled",
        Booking.date.in_(list(dates)),
    )
    if exclude_booking_id is not None:
        q = q.filter(Booking.id != exclude_booking_id)

    for existing in q.all():
        ex_start, ex_end = _window(
            existing.date,
            existing.start_time,
            existing.end_time,
            bool(existing.ends_next_day),
        )
        if new_start < ex_end and new_end > ex_start:
            return existing
    return None


def lock_room(db: Session, room_id: int) -> Room | None:
    return db.query(Room).filter(Room.id == room_id).with_for_update().first()


def assert_slot_available(
    db: Session,
    room: Room,
    booking_date: date,
    start: time,
    end: time,
    *,
    ends_next_day: bool = False,
    exclude_booking_id: int | None = None,
) -> None:
    if not ends_next_day and start >= end:
        raise invalid_time_range_error()

    if not ends_next_day:
        club = db.query(Club).filter(Club.id == room.club_id).first()
        if club and (start < club.open_time or end > club.close_time):
            raise outside_working_hours_error(club.open_time, club.close_time)

    overlap = find_overlapping_booking(
        db,
        room.id,
        booking_date,
        start,
        end,
        ends_next_day=ends_next_day,
        exclude_booking_id=exclude_booking_id,
    )
    if overlap:
        raise booking_overlap_error(overlap.start_time, overlap.end_time)
