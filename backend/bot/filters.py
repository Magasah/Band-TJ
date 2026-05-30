from typing import Any

from aiogram.filters import BaseFilter
from aiogram.types import CallbackQuery, Message, TelegramObject
from sqlalchemy.orm import Session

from backend.bot.access import is_admin
from backend.config import Settings


class AdminFilter(BaseFilter):
    async def __call__(
        self,
        event: TelegramObject,
        db: Session,
        settings: Settings,
    ) -> bool:
        tg_user = None
        if isinstance(event, Message):
            tg_user = event.from_user
        elif isinstance(event, CallbackQuery):
            tg_user = event.from_user
        return is_admin(tg_user, db, settings)
