import hashlib
import hmac
import json
from typing import Any
from urllib.parse import parse_qsl


class TelegramAuthError(Exception):
    pass


def validate_init_data(init_data: str, bot_token: str) -> dict[str, Any]:
    if not init_data or not bot_token:
        raise TelegramAuthError("init_data and bot_token are required")

    pairs = parse_qsl(init_data, keep_blank_values=True)
    data = dict(pairs)
    received_hash = data.pop("hash", None)
    if not received_hash:
        raise TelegramAuthError("hash missing")

    check_string = "\n".join(f"{k}={v}" for k, v in sorted(data.items()))
    secret = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    calculated = hmac.new(secret, check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(calculated, received_hash):
        raise TelegramAuthError("invalid init_data signature")

    user_raw = data.get("user")
    if not user_raw:
        raise TelegramAuthError("user missing in init_data")

    try:
        user = json.loads(user_raw)
    except json.JSONDecodeError as exc:
        raise TelegramAuthError("invalid user payload") from exc

    if not user.get("id"):
        raise TelegramAuthError("telegram user id missing")

    return user
