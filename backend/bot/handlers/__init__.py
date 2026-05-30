from aiogram import Router

from backend.bot.handlers.admin import router as admin_router
from backend.bot.handlers.callbacks import router as callbacks_router
from backend.bot.handlers.start import router as start_router


def setup_routers() -> Router:
    root = Router()
    root.include_router(start_router)
    root.include_router(admin_router)
    root.include_router(callbacks_router)
    return root
