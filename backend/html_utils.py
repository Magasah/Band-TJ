import html


def escape_html(value: object) -> str:
    """Escape text for Telegram HTML parse_mode."""
    if value is None:
        return ""
    return html.escape(str(value), quote=False)
