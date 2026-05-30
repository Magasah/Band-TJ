import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from backend.database import SessionLocal
from backend.reminders import process_due_reminders
from backend.subscription_jobs import process_subscription_warnings

logger = logging.getLogger(__name__)
_scheduler: AsyncIOScheduler | None = None


async def _reminder_job() -> None:
    db = SessionLocal()
    try:
        await process_due_reminders(db)
        await process_subscription_warnings(db)
    except Exception:
        logger.exception("Reminder job failed")
    finally:
        db.close()


def start_scheduler() -> AsyncIOScheduler:
    global _scheduler
    if _scheduler is not None:
        return _scheduler
    _scheduler = AsyncIOScheduler()
    _scheduler.add_job(
        _reminder_job,
        IntervalTrigger(minutes=1),
        id="booking_reminders",
        replace_existing=True,
        max_instances=1,
    )
    _scheduler.start()
    logger.info("APScheduler started (booking reminders every 1 min)")
    return _scheduler


def stop_scheduler() -> None:
    global _scheduler
    if _scheduler:
        _scheduler.shutdown(wait=False)
        _scheduler = None
        logger.info("APScheduler stopped")
