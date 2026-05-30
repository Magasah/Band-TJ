import re
from html import unescape

_TAG_RE = re.compile(r"<[^>]*>", re.DOTALL)
_EVENT_HANDLER_RE = re.compile(r"(?i)\bon\w+\s*=", re.DOTALL)
_DANGEROUS_URI_RE = re.compile(r"(?i)(javascript:|vbscript:|data:text/html)")


def sanitize_plain_text(value: str | None, *, max_length: int = 2000) -> str | None:
    if value is None:
        return None
    text = unescape(str(value)).strip()
    if not text:
        return ""
    text = _TAG_RE.sub("", text)
    text = _EVENT_HANDLER_RE.sub("", text)
    text = _DANGEROUS_URI_RE.sub("", text)
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)
    return text[:max_length]
