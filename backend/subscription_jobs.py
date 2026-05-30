import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session, joinedload

from backend.bot.instance import get_bot
from backend.config import get_settings
from backend.models import Club, User

logger = logging.getLogger(__name__)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _naive(dt: datetime) -> datetime:
    if dt.tzinfo is not None:
        return dt.replace(tzinfo=None)
    return dt


async def process_subscription_warnings(db: Session) -> None:
    now = _utcnow()
    window_start = now + timedelta(hours=23)
    window_end = now + timedelta(hours=25)

    clubs = (
        db.query(Club)
        .options(joinedload(Club.owner))
        .filter(
            Club.is_active.is_(True),
            Club.subscription_ends_at.isnot(None),
            Club.subscription_warning_sent.is_(False),
        )
        .all()
    )

    settings = get_settings()
    bot = get_bot()
    if not bot or not settings.bot_configured():
        for club in clubs:
            ends = _naive(club.subscription_ends_at)
            if ends and window_start <= ends <= window_end:
                logger.info("[TG MOCK] subscription warning club_id=%s", club.id)
                club.subscription_warning_sent = True
        db.commit()
        return

    from aiogram.exceptions import TelegramAPIError

    text = (
        "⚠️ Срок размещения вашего заведения на Band TJ истекает завтра. "
        "Оплатите подписку, чтобы не потерять клиентов."
    )

    for club in clubs:
        ends = _naive(club.subscription_ends_at)
        if not ends or not (window_start <= ends <= window_end):
            continue

        owner: User | None = club.owner
        if not owner or not owner.telegram_id:
            club.subscription_warning_sent = True
            continue

        try:
            await bot.send_message(owner.telegram_id, text)
            club.subscription_warning_sent = True
        except TelegramAPIError as exc:
            logger.warning(
                "subscription warning failed club_id=%s tg=%s: %s",
                club.id,
                owner.telegram_id,
                exc,
            )

    db.commit()
