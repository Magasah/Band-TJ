__all__ = ("build_bot", "build_dispatcher")

def __getattr__(name: str):
    if name in __all__:
        from backend.bot.app import build_bot, build_dispatcher
        return {"build_bot": build_bot, "build_dispatcher": build_dispatcher}[name]
    raise AttributeError(name)
