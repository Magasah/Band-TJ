from datetime import date

from sqlalchemy.orm import Session, joinedload

from backend.models import Booking


def _booking_hours(booking: Booking) -> float:
    start = booking.start_time.hour + booking.start_time.minute / 60
    end = booking.end_time.hour + booking.end_time.minute / 60
    return max(0.0, end - start)


def get_today_stats(db: Session) -> dict:
    today = date.today()
    rows = (
        db.query(Booking)
        .options(joinedload(Booking.room))
        .filter(Booking.date == today, Booking.status != "cancelled")
        .all()
    )

    total = 0.0
    for b in rows:
        if b.room:
            total += b.room.price_per_hour * _booking_hours(b)

    return {
        "date": today,
        "count": len(rows),
        "total": round(total, 2),
        "pending": sum(1 for b in rows if b.status == "pending"),
        "confirmed": sum(1 for b in rows if b.status == "confirmed"),
    }
