from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.amenities import validate_amenities
from backend.database import get_db
from backend.deps import require_staff
from backend.models import Club, Room, User
from backend.rbac_checks import get_room_for_staff
from backend.room_amenities import dump_amenities, room_amenities_list

router = APIRouter(tags=["rooms"])


def _room_response(room: Room) -> schemas.RoomResponse:
    data = schemas.RoomResponse.model_validate(room)
    return data.model_copy(update={"amenities": room_amenities_list(room)})


@router.put("/rooms/{room_id}", response_model=schemas.RoomResponse)
def update_room(
    room_id: int,
    body: schemas.RoomUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    room = get_room_for_staff(db, user, room_id)
    club = db.query(Club).filter(Club.id == room.club_id).first()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")

    data = body.model_dump(exclude_unset=True)
    amenities = data.pop("amenities", None)
    if amenities is not None:
        room.amenities = dump_amenities(validate_amenities(club.category or "cyberclub", amenities))

    for field, value in data.items():
        setattr(room, field, value)

    db.commit()
    db.refresh(room)
    return _room_response(room)


@router.get("/rooms/{room_id}", response_model=schemas.RoomResponse)
def get_room(room_id: int, db: Session = Depends(get_db)):
    room = (
        db.query(Room)
        .options(joinedload(Room.club), joinedload(Room.tariffs))
        .filter(Room.id == room_id)
        .first()
    )
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    active = [t for t in (room.tariffs or []) if t.is_active]
    room.tariffs = active
    return _room_response(room)
