from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from backend.rate_limit import limiter
from backend.sanitize import sanitize_plain_text

import backend.schemas as schemas
from backend.config import get_settings
from backend.database import get_db
from backend.deps import get_current_user
from backend.jwt_tokens import create_access_token
from backend.models import User
from backend.reliability import cash_allowed
from backend.telegram_auth import TelegramAuthError, validate_init_data

router = APIRouter(prefix="/auth", tags=["auth"])


class TelegramAuthRequest(BaseModel):
    init_data: str


class ProfileUpdate(BaseModel):
    name: str | None = None
    phone: str | None = None

    @field_validator("name", "phone")
    @classmethod
    def sanitize_profile(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return sanitize_plain_text(v, max_length=200)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: schemas.UserResponse


def _apply_platform_roles(user: User) -> None:
    settings = get_settings()
    if user.telegram_id in settings.superadmin_id_set:
        user.role = "superadmin"
    elif user.telegram_id in settings.admin_id_set and user.role != "superadmin":
        user.role = "admin"


def _user_response(user: User) -> schemas.UserResponse:
    data = schemas.UserResponse.model_validate(user)
    return data.model_copy(update={"cash_allowed": cash_allowed(user)})


def _upsert_from_telegram(
    db: Session,
    tg_id: int,
    first_name: str | None,
    last_name: str | None,
    username: str | None,
    photo_url: str | None,
) -> User:
    name = " ".join(p for p in (first_name, last_name) if p).strip() or f"User_{tg_id}"
    user = db.query(User).filter(User.telegram_id == tg_id).first()
    if user:
        user.name = name
        user.username = username
        if photo_url:
            user.avatar_url = photo_url
    else:
        user = User(
            telegram_id=tg_id,
            name=name,
            username=username,
            avatar_url=photo_url,
            role="client",
        )
        db.add(user)
    _apply_platform_roles(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/telegram", response_model=AuthResponse)
@limiter.limit("5/minute")
def auth_telegram(
    request: Request,
    body: TelegramAuthRequest,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if not settings.bot_configured():
        raise HTTPException(status_code=503, detail="Telegram bot is not configured")

    try:
        tg_user = validate_init_data(body.init_data, settings.telegram_bot_token)
    except TelegramAuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    user = _upsert_from_telegram(
        db,
        int(tg_user["id"]),
        tg_user.get("first_name"),
        tg_user.get("last_name"),
        tg_user.get("username"),
        tg_user.get("photo_url"),
    )
    token = create_access_token(user.id, user.telegram_id)
    return AuthResponse(access_token=token, user=_user_response(user))


@router.patch("/me", response_model=schemas.UserResponse)
def update_profile(
    body: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.name is not None and body.name.strip():
        user.name = body.name.strip()
    if body.phone is not None:
        user.phone = body.phone.strip() or None
    db.commit()
    db.refresh(user)
    return _user_response(user)
