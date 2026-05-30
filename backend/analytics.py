from datetime import date, datetime, timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.models import Booking, Club, Room, User
from backend.rbac import can_manage_club

REVENUE_STATUSES = ("confirmed", "completed")


def _booking_hours(booking: Booking) -> float:
    sh = booking.start_time.hour + booking.start_time.minute / 60
    eh = booking.end_time.hour + booking.end_time.minute / 60
    return max(0.0, eh - sh)


def _booking_revenue(booking: Booking) -> float:
    if booking.status not in REVENUE_STATUSES:
        return 0.0
    if booking.total_price and booking.total_price > 0:
        return float(booking.total_price)
    price = booking.room.price_per_hour if booking.room else 0
    return price * _booking_hours(booking)


def _period_start(period: str, today: date) -> date:
    if period == "today":
        return today
    if period == "week":
        return today - timedelta(days=today.weekday())
    return today.replace(day=1)


def club_analytics(db: Session, club: Club, user: User) -> dict:
    if not can_manage_club(user, club):
        raise PermissionError("forbidden")

    today = date.today()
    week_start = _period_start("week", today)
    month_start = _period_start("month", today)

    bookings = (
        db.query(Booking)
        .join(Room, Room.id == Booking.room_id)
        .filter(Room.club_id == club.id)
        .all()
    )

    for b in bookings:
        if b.room is None:
            b.room = db.query(Room).filter(Room.id == b.room_id).first()

    def in_period(b: Booking, start: date) -> bool:
        return b.date >= start and b.date <= today

    def sum_revenue(items: list[Booking]) -> float:
        return round(sum(_booking_revenue(b) for b in items), 2)

    today_b = [b for b in bookings if b.date == today]
    week_b = [b for b in bookings if in_period(b, week_start)]
    month_b = [b for b in bookings if in_period(b, month_start)]

    marked = [b for b in bookings if b.attendance_status in ("attended", "no_show")]
    no_shows = sum(1 for b in marked if b.attendance_status == "no_show")
    no_show_rate = round((no_shows / len(marked) * 100) if marked else 0.0, 1)

    cancellations = sum(1 for b in bookings if b.status == "cancelled")

    daily = []
    for i in range(13, -1, -1):
        d = today - timedelta(days=i)
        day_items = [b for b in bookings if b.date == d]
        daily.append(
            {
                "date": d.isoformat(),
                "label": d.strftime("%d.%m"),
                "revenue": sum_revenue(day_items),
                "bookings": len([b for b in day_items if b.status in REVENUE_STATUSES]),
            }
        )

    return {
        "club_id": club.id,
        "club_name": club.name,
        "revenue_today": sum_revenue(today_b),
        "revenue_week": sum_revenue(week_b),
        "revenue_month": sum_revenue(month_b),
        "bookings_today": len([b for b in today_b if b.status in REVENUE_STATUSES]),
        "bookings_week": len([b for b in week_b if b.status in REVENUE_STATUSES]),
        "bookings_month": len([b for b in month_b if b.status in REVENUE_STATUSES]),
        "no_show_rate": no_show_rate,
        "cancellations": cancellations,
        "daily_revenue": daily,
    }
