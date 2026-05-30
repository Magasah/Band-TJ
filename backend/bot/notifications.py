import logging

from sqlalchemy.orm import Session, joinedload

from backend.bot.instance import get_bot
from backend.config import get_settings
from backend.html_utils import escape_html
from backend.models import Booking, Club, MatchParticipant, Room, User

logger = logging.getLogger(__name__)


def _load_booking(db: Session, booking_id: int) -> Booking | None:
    return (
        db.query(Booking)
        .options(
            joinedload(Booking.room).joinedload(Room.club),
            joinedload(Booking.user),
            joinedload(Booking.tariff),
            joinedload(Booking.addons),
            joinedload(Booking.participants).joinedload(MatchParticipant.user),
        )
        .filter(Booking.id == booking_id)
        .first()
    )


def _club_owner_chat_id(db: Session, club: Club) -> int | None:
    if not club.owner_id:
        return None
    owner = db.query(User).filter(User.id == club.owner_id).first()
    if owner and owner.telegram_id:
        return int(owner.telegram_id)
    return None


def _booking_keyboard(booking_id: int):
    from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup

    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(text="✅ Подтвердить", callback_data=f"confirm_{booking_id}"),
                InlineKeyboardButton(text="❌ Отклонить", callback_data=f"cancel_{booking_id}"),
            ]
        ]
    )


def _open_match_block(booking: Booking) -> str:
    if not booking.is_open_match:
        return ""
    price = f"{booking.price_per_player:.0f} TJS" if booking.price_per_player else "—"
    joined = len(booking.participants or [])
    spots = max(0, (booking.missing_players or 0) - joined)
    return (
        f"\n⚽ <b>Открытый матч</b> · нужно ещё {spots} игр.\n"
        f"Взнос с игрока: {escape_html(price)}"
    )


def _format_new_booking_message(booking: Booking) -> str:
    club = booking.room.club
    payment = "Карта" if booking.payment_method == "card" else "Наличные"
    receipt = escape_html(booking.receipt_id.lstrip("#"))
    amount = booking.total_price or 0
    date_str = booking.date.strftime("%d.%m.%Y")
    start_str = booking.start_time.strftime("%H:%M")
    end_str = booking.end_time.strftime("%H:%M")

    return (
        "🚨 <b>НОВАЯ БРОНЬ!</b>\n"
        f"🏢 Заведение: {escape_html(club.name)}\n"
        f"🚪 Комната/Поле: {escape_html(booking.room.name)}\n"
        f"📅 Дата и Время: {date_str} | {start_str} - {end_str}\n"
        f"👥 Количество гостей: {booking.guests_count or 1}\n"
        f"💳 Оплата: {escape_html(payment)}\n"
        f"💰 Сумма: {amount:.0f} TJS\n"
        f"🧾 Чек: #{receipt}"
        f"{_open_match_block(booking)}"
    )


async def notify_admins_new_booking(booking_id: int, db: Session) -> None:
    settings = get_settings()
    booking = _load_booking(db, booking_id)
    if not booking or not booking.room or not booking.room.club:
        return

    chat_id = _club_owner_chat_id(db, booking.room.club)
    if not chat_id:
        logger.info("No club owner for booking notify id=%s", booking_id)
        return

    text = _format_new_booking_message(booking)
    bot = get_bot()
    if not bot or not settings.bot_configured():
        logger.info("Telegram bot offline; booking notify skipped id=%s", booking_id)
        return

    from aiogram.exceptions import TelegramAPIError

    try:
        await bot.send_message(
            chat_id,
            text,
            parse_mode="HTML",
            reply_markup=_booking_keyboard(booking.id),
        )
    except TelegramAPIError as exc:
        logger.warning("owner notify failed chat_id=%s: %s", chat_id, exc)


async def notify_client_booking_confirmed(booking_id: int, db: Session) -> None:
    settings = get_settings()
    booking = _load_booking(db, booking_id)
    if not booking or not booking.user:
        return

    addon_part = ""
    if booking.addons:
        names = ", ".join(escape_html(a.name) for a in booking.addons)
        addon_part = f"\n🎒 {names}"

    text = (
        "✅ <b>Ваша бронь подтверждена!</b>\n\n"
        f"🧾 Чек: <b>{escape_html(booking.receipt_id)}</b>\n"
        "Покажите его на входе.\n\n"
        f"📅 {booking.date.strftime('%d.%m.%Y')}, "
        f"{booking.start_time.strftime('%H:%M')}–{booking.end_time.strftime('%H:%M')}\n"
        f"🏢 {escape_html(booking.room.club.name)} · {escape_html(booking.room.name)}"
        f"{addon_part}\n"
        f"👥 Гостей: {booking.guests_count or 1}\n"
        f"💰 Итого: {booking.total_price:.0f} TJS"
    )

    bot = get_bot()
    if not bot or not settings.bot_configured():
        logger.info("Telegram bot offline; client confirm skipped id=%s", booking_id)
        return

    from aiogram.exceptions import TelegramAPIError

    try:
        await bot.send_message(booking.user.telegram_id, text, parse_mode="HTML")
    except TelegramAPIError as exc:
        logger.warning("client notify failed tg_id=%s: %s", booking.user.telegram_id, exc)


async def notify_client_booking_reminder(booking_id: int, db: Session) -> None:
    settings = get_settings()
    booking = _load_booking(db, booking_id)
    if not booking or not booking.user:
        return

    text = (
        "⏰ <b>Напоминание о брони</b>\n\n"
        "Через 1 час начинается ваш сеанс.\n"
        f"🧾 Чек: <b>{escape_html(booking.receipt_id)}</b>\n\n"
        f"📅 {booking.date.strftime('%d.%m.%Y')}, "
        f"{booking.start_time.strftime('%H:%M')}–{booking.end_time.strftime('%H:%M')}\n"
        f"🏢 {escape_html(booking.room.club.name)} · {escape_html(booking.room.name)}\n"
        f"👥 Гостей: {booking.guests_count or 1}"
    )

    bot = get_bot()
    if not bot or not settings.bot_configured():
        logger.info("Telegram bot offline; reminder skipped id=%s", booking_id)
        return

    from aiogram.exceptions import TelegramAPIError

    try:
        await bot.send_message(booking.user.telegram_id, text, parse_mode="HTML")
    except TelegramAPIError as exc:
        logger.warning("reminder failed tg_id=%s: %s", booking.user.telegram_id, exc)
