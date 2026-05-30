from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from backend.models import Booking, Club, Room
from backend.rbac import can_manage_club
from backend.models import User


def get_club_or_403(db: Session, user: User, club_id: int) -> Club:
    club = db.query(Club).filter(Club.id == club_id).first()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    if not can_manage_club(user, club):
        raise HTTPException(status_code=403, detail="You can only manage your venues")
    return club


def get_room_for_staff(db: Session, user: User, room_id: int) -> Room:
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    get_club_or_403(db, user, room.club_id)
    return room


def get_booking_for_staff(db: Session, user: User, booking_id: int) -> Booking:
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.room))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    club = db.query(Club).filter(Club.id == booking.room.club_id).first()
    if not club or not can_manage_club(user, club):
        raise HTTPException(status_code=403, detail="You can only manage your venues")
    return booking


def assert_telegram_identity(user: User, telegram_id: int) -> None:
    if user.telegram_id != telegram_id:
        raise HTTPException(status_code=403, detail="Forbidden")
