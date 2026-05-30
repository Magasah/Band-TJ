from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo


def _with_query(url: str, **params: str) -> str:
    base = url.rstrip("/")
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return f"{base}?{query}" if "?" not in base else f"{base}&{query}"


def webapp_keyboard(url: str, *, text: str = "🎮 Открыть Band TJ") -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text=text, web_app=WebAppInfo(url=url))],
        ]
    )


def admin_keyboard(webapp_url: str) -> InlineKeyboardMarkup:
    panel_url = _with_query(webapp_url, tab="admin")
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="🛠 Открыть Админ-Панель",
                    web_app=WebAppInfo(url=panel_url),
                )
            ],
            [InlineKeyboardButton(text="📊 Статистика за сегодня", callback_data="admin:stats_today")],
        ]
    )
