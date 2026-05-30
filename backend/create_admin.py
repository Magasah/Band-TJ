"""First-admin bootstrap script.

Usage:
    python -m backend.create_admin <telegram_id> "<name>" [phone]

Creates a new user with role="admin" or promotes an existing one.
"""
import sys

from backend.database import SessionLocal, engine, Base
from backend.models import User

Base.metadata.create_all(bind=engine)


def create_admin(telegram_id: int, name: str, phone: str | None = None) -> User:
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.telegram_id == telegram_id).first()
        if user:
            user.role = "admin"
            if name:
                user.name = name
            if phone:
                user.phone = phone
            action = "promoted"
        else:
            user = User(telegram_id=telegram_id, name=name, phone=phone, role="admin")
            db.add(user)
            action = "created"
        db.commit()
        db.refresh(user)
        print(f"[OK] Admin {action}: id={user.id}, telegram_id={user.telegram_id}, name={user.name}")
        return user
    finally:
        db.close()


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print('Usage: python -m backend.create_admin <telegram_id> "<name>" [phone]')
        sys.exit(1)
    create_admin(int(sys.argv[1]), sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
