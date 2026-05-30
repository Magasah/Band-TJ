import asyncio
import logging

from backend.bot.app import build_bot, build_dispatcher
from backend.bot.instance import set_bot
from backend.config import get_settings
from backend.database import Base, engine

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger("booking.bot")


async def main() -> None:
    settings = get_settings()
    Base.metadata.create_all(bind=engine)

    bot = build_bot(settings)
    set_bot(bot)
    dp = build_dispatcher(settings)

    logger.info("Bot polling started")
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
