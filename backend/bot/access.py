from aiogram.types import User as TgUser
from sqlalchemy.orm import Session

from backend.config import Settings
from backend.models import User


def is_admin(tg: TgUser | None, db: Session, settings: Settings) -> bool:
    if not tg:
        return False
    if tg.id in settings.superadmin_id_set or tg.id in settings.admin_id_set:
        return True
    row = db.query(User).filter(User.telegram_id == tg.id).first()
    return row is not None and row.role in ("admin", "superadmin")
