from aiogram import F, Router
from aiogram.types import CallbackQuery
from sqlalchemy.orm import Session, joinedload

from backend.bot.filters import AdminFilter
from backend.bot.notifications import notify_client_booking_confirmed
from backend.models import Booking, Room, User
from backend.rbac import is_superadmin

router = Router(name="callbacks")


def _load(db: Session, booking_id: int) -> Booking | None:
    return (
        db.query(Booking)
        .options(joinedload(Booking.room).joinedload(Room.club), joinedload(Booking.user))
        .filter(Booking.id == booking_id)
        .first()
    )


def _can_manage_booking(db: Session, telegram_id: int, booking: Booking) -> bool:
    user = db.query(User).filter(User.telegram_id == telegram_id).first()
    if not user:
        return False
    if is_superadmin(user):
        return True
    club = booking.room.club if booking.room else None
    return bool(club and club.owner_id == user.id)


def _summary(booking: Booking, status_line: str) -> str:
    payment = "💳 Карта" if booking.payment_method == "card" else "💵 Наличные"
    return (
        f"🔔 <b>Бронь {booking.receipt_id}</b> — {status_line}\n\n"
        f"🏢 {booking.room.club.name} / {booking.room.name}\n"
        f"👤 {booking.user.name} | 📞 {booking.user.phone or '—'}\n"
        f"📅 {booking.date.strftime('%d.%m.%Y')}, "
        f"{booking.start_time.strftime('%H:%M')}–{booking.end_time.strftime('%H:%M')}\n"
        f"💰 {payment}"
    )


@router.callback_query(F.data.startswith("confirm_"), AdminFilter())
async def cb_confirm(callback: CallbackQuery, db: Session) -> None:
    booking = _load(db, int(callback.data.split("_", 1)[1]))
    if not booking:
        await callback.answer("Бронь не найдена", show_alert=True)
        return
    if not _can_manage_booking(db, callback.from_user.id, booking):
        await callback.answer("Нет доступа к этой брони", show_alert=True)
        return

    booking.status = "confirmed"
    db.commit()
    await notify_client_booking_confirmed(booking.id, db)
    await callback.message.edit_text(_summary(booking, "✅ Подтверждено"))
    await callback.answer("Подтверждено")


@router.callback_query(F.data.startswith("cancel_"), AdminFilter())
async def cb_cancel(callback: CallbackQuery, db: Session) -> None:
    booking = _load(db, int(callback.data.split("_", 1)[1]))
    if not booking:
        await callback.answer("Бронь не найдена", show_alert=True)
        return
    if not _can_manage_booking(db, callback.from_user.id, booking):
        await callback.answer("Нет доступа к этой брони", show_alert=True)
        return

    booking.status = "cancelled"
    db.commit()
    await callback.message.edit_text(_summary(booking, "❌ Отклонено"))
    await callback.answer("Отклонено")
