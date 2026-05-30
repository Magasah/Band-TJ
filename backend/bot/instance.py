from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from aiogram import Bot

_bot: Any = None


def get_bot() -> "Bot | None":
    return _bot


def set_bot(bot: Any) -> None:
    global _bot
    _bot = bot
