from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

import jwt

from backend.config import get_settings
from backend.jwt_tokens import decode_access_token


def _client_key(request: Request) -> str:
    auth = request.headers.get("Authorization", "")
    if auth.lower().startswith("bearer "):
        token = auth[7:].strip()
        try:
            payload = decode_access_token(token)
            return f"user:{payload['sub']}"
        except jwt.PyJWTError:
            pass
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return get_remote_address(request)


limiter = Limiter(key_func=_client_key, default_limits=[])
