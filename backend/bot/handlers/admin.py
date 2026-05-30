from aiogram import F, Router
from aiogram.filters import Command
from aiogram.types import CallbackQuery, Message
from sqlalchemy.orm import Session

from backend.bot.access import is_admin
from backend.bot.filters import AdminFilter
from backend.bot.keyboards import admin_keyboard
from backend.config import Settings
from backend.services.stats import get_today_stats

router = Router(name="admin")


def _format_stats(stats: dict) -> str:
    day = stats["date"].strftime("%d.%m.%Y")
    return (
        f"📊 <b>Статистика за {day}</b>\n\n"
        f"Броней: <b>{stats['count']}</b>\n"
        f"Ожидают: {stats['pending']} · Подтверждено: {stats['confirmed']}\n"
        f"Сумма: <b>{stats['total']:.0f} сом.</b>"
    )


@router.message(Command("admin"))
async def cmd_admin(message: Message, db: Session, settings: Settings) -> None:
    if not is_admin(message.from_user, db, settings):
        await message.answer("⛔ Команда доступна только администраторам клуба.")
        return

    await message.answer(
        "Панель управления клубом. Откройте админку в приложении или посмотрите сводку за сегодня.",
        reply_markup=admin_keyboard(settings.webapp_url),
    )


@router.callback_query(F.data == "admin:stats_today", AdminFilter())
async def cb_stats_today(callback: CallbackQuery, db: Session) -> None:
    stats = get_today_stats(db)
    await callback.message.answer(_format_stats(stats))
    await callback.answer()
