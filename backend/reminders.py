import logging
from datetime import datetime, timedelta

from sqlalchemy.orm import Session, joinedload

from backend.bot.notifications import notify_client_booking_reminder
from backend.models import Booking, Room

logger = logging.getLogger(__name__)


def _booking_start(booking: Booking) -> datetime:
    return datetime.combine(booking.date, booking.start_time)


async def process_due_reminders(db: Session) -> int:
    now = datetime.now()
    window_start = now + timedelta(hours=1) - timedelta(minutes=1)
    window_end = now + timedelta(hours=1) + timedelta(minutes=1)

    candidates = (
        db.query(Booking)
        .options(
            joinedload(Booking.user),
            joinedload(Booking.room).joinedload(Room.club),
        )
        .filter(
            Booking.status == "confirmed",
            Booking.reminder_sent.is_(False),
        )
        .all()
    )

    sent = 0
    for booking in candidates:
        start = _booking_start(booking)
        if window_start <= start <= window_end:
            await notify_client_booking_reminder(booking.id, db)
            booking.reminder_sent = True
            sent += 1

    if sent:
        db.commit()
        logger.info("Sent %s booking reminders", sent)
    return sent
