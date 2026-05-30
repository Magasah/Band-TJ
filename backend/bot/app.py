from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode

from backend.bot.handlers import setup_routers
from backend.bot.middlewares import DbSessionMiddleware, SettingsMiddleware
from backend.config import Settings, get_settings


def build_bot(settings: Settings | None = None) -> Bot:
    cfg = settings or get_settings()
    if not cfg.telegram_bot_token:
        raise RuntimeError("TELEGRAM_BOT_TOKEN is not set")
    return Bot(
        token=cfg.telegram_bot_token,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML),
    )


def build_dispatcher(settings: Settings | None = None) -> Dispatcher:
    dp = Dispatcher()
    dp.update.middleware(SettingsMiddleware())
    dp.update.middleware(DbSessionMiddleware())
    dp.include_router(setup_routers())
    return dp
