from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import FSInputFile, Message
from sqlalchemy.orm import Session

from backend.bot.keyboards import webapp_keyboard
from backend.brand_assets import resolve_brand_hero
from backend.config import Settings
from backend.html_utils import escape_html
from backend.services.users import upsert_telegram_user

router = Router(name="start")


def _welcome_caption(greeting: str) -> str:
    safe = escape_html(greeting)
    return (
        f"👋 Привет, <b>{safe}</b>!\n\n"
        "🎮 <b>Band TJ</b> — бронь PS5-клубов и мини-футбольных полей "
        "в пару касаний.\n\n"
        "Нажмите кнопку ниже — выберите зал, время и способ оплаты."
    )


@router.message(CommandStart())
async def cmd_start(message: Message, db: Session, settings: Settings) -> None:
    tg = message.from_user
    if not tg:
        return

    user = upsert_telegram_user(db, tg, admin_ids=settings.admin_id_set)
    greeting = user.name or tg.first_name or "друг"
    caption = _welcome_caption(greeting)
    keyboard = webapp_keyboard(settings.webapp_url)

    hero = resolve_brand_hero()
    if hero:
        await message.answer_photo(
            FSInputFile(hero),
            caption=caption,
            parse_mode="HTML",
            reply_markup=keyboard,
        )
        return

    await message.answer(caption, parse_mode="HTML", reply_markup=keyboard)
