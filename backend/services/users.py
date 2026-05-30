from aiogram.types import User as TgUser
from sqlalchemy.orm import Session

from backend.models import User


def display_name(tg: TgUser) -> str:
    if tg.full_name:
        return tg.full_name.strip()
    if tg.first_name:
        return tg.first_name.strip()
    if tg.username:
        return f"@{tg.username}"
    return "Гость"


def upsert_telegram_user(db: Session, tg: TgUser, *, admin_ids: frozenset[int] | None = None) -> User:
    row = db.query(User).filter(User.telegram_id == tg.id).first()
    name = display_name(tg)
    username = tg.username

    if row:
        row.name = name
        row.username = username
        if admin_ids and tg.id in admin_ids:
            row.role = "admin"
    else:
        role = "admin" if admin_ids and tg.id in admin_ids else "client"
        row = User(
            telegram_id=tg.id,
            name=name,
            username=username,
            role=role,
        )
        db.add(row)

    db.commit()
    db.refresh(row)
    return row
