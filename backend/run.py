"""Run FastAPI and optionally Telegram bot (polling)."""
import asyncio
import logging

import uvicorn

from backend.bot.instance import set_bot
from backend.config import get_settings
from backend.database import Base, engine

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")
log = logging.getLogger("booking")


async def main() -> None:
    settings = get_settings()
    Base.metadata.create_all(bind=engine)

    api = uvicorn.Server(
        uvicorn.Config("backend.main:app", host="0.0.0.0", port=8000, reload=False)
    )
    tasks = [api.serve()]

    if settings.bot_configured():
        try:
            from backend.bot.app import build_bot, build_dispatcher

            bot = build_bot(settings)
            set_bot(bot)
            dp = build_dispatcher(settings)
            tasks.append(dp.start_polling(bot))
            log.info("API :8000 + bot polling")
        except ImportError as exc:
            log.warning("Bot offline (install aiogram): %s", exc)
            log.info("API only on :8000")
    else:
        log.info("API only on :8000 (set TELEGRAM_BOT_TOKEN for bot)")

    await asyncio.gather(*tasks)


if __name__ == "__main__":
    asyncio.run(main())
