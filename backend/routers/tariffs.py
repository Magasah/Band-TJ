from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import backend.schemas as schemas
from backend.database import get_db
from backend.deps import require_staff
from backend.models import Club, Room, Tariff, User
from backend.rbac_checks import get_club_or_403, get_room_for_staff
from backend.tariff_service import validate_tariff_type

router = APIRouter(tags=["tariffs"])


@router.get("/rooms/{room_id}/tariffs", response_model=list[schemas.TariffResponse])
def list_room_tariffs(room_id: int, db: Session = Depends(get_db)):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    return (
        db.query(Tariff)
        .filter(Tariff.room_id == room_id, Tariff.is_active.is_(True))
        .order_by(Tariff.id.asc())
        .all()
    )


@router.post("/admin/rooms/{room_id}/tariffs", response_model=schemas.TariffResponse)
def create_tariff(
    room_id: int,
    body: schemas.TariffCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    get_room_for_staff(db, user, room_id)
    validate_tariff_type(body.tariff_type)
    tariff = Tariff(
        room_id=room_id,
        name=body.name.strip(),
        price=body.price,
        duration_hours=body.duration_hours,
        tariff_type=body.tariff_type,
        pass_start_time=body.pass_start_time,
        pass_end_time=body.pass_end_time,
        ends_next_day=body.ends_next_day,
        is_active=True,
    )
    db.add(tariff)
    db.commit()
    db.refresh(tariff)
    return tariff


@router.put("/admin/tariffs/{tariff_id}", response_model=schemas.TariffResponse)
def update_tariff(
    tariff_id: int,
    body: schemas.TariffUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    tariff = db.query(Tariff).filter(Tariff.id == tariff_id).first()
    if not tariff:
        raise HTTPException(status_code=404, detail="Tariff not found")
    get_room_for_staff(db, user, tariff.room_id)

    data = body.model_dump(exclude_unset=True)
    if "tariff_type" in data:
        validate_tariff_type(data["tariff_type"])
    for key, value in data.items():
        setattr(tariff, key, value)
    db.commit()
    db.refresh(tariff)
    return tariff


@router.delete("/admin/tariffs/{tariff_id}")
def delete_tariff(
    tariff_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    tariff = db.query(Tariff).filter(Tariff.id == tariff_id).first()
    if not tariff:
        raise HTTPException(status_code=404, detail="Tariff not found")
    get_room_for_staff(db, user, tariff.room_id)
    tariff.is_active = False
    db.commit()
    return {"ok": True}
