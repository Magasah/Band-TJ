from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import backend.schemas as schemas
from backend.database import get_db
from backend.deps import require_staff
from backend.models import Addon, Club, User
from backend.rbac_checks import get_club_or_403

router = APIRouter(tags=["addons"])


def _club_public(db: Session, club_id: int) -> Club:
    club = db.query(Club).filter(Club.id == club_id).first()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    return club


@router.get("/clubs/{club_id}/addons", response_model=list[schemas.AddonResponse])
def list_club_addons(club_id: int, db: Session = Depends(get_db)):
    _club_public(db, club_id)
    return (
        db.query(Addon)
        .filter(Addon.club_id == club_id, Addon.is_active.is_(True))
        .order_by(Addon.id.asc())
        .all()
    )


@router.get("/admin/clubs/{club_id}/addons", response_model=list[schemas.AddonResponse])
def admin_list_addons(
    club_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    get_club_or_403(db, user, club_id)
    return db.query(Addon).filter(Addon.club_id == club_id).order_by(Addon.id.asc()).all()


@router.post("/admin/clubs/{club_id}/addons", response_model=schemas.AddonResponse)
def create_addon(
    club_id: int,
    body: schemas.AddonCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    get_club_or_403(db, user, club_id)
    if not body.name.strip():
        raise HTTPException(status_code=400, detail="Addon name is required")
    addon = Addon(
        club_id=club_id,
        name=body.name.strip(),
        price=float(body.price),
        is_active=True,
    )
    db.add(addon)
    db.commit()
    db.refresh(addon)
    return addon


@router.put("/admin/addons/{addon_id}", response_model=schemas.AddonResponse)
def update_addon(
    addon_id: int,
    body: schemas.AddonUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    addon = db.query(Addon).filter(Addon.id == addon_id).first()
    if not addon:
        raise HTTPException(status_code=404, detail="Addon not found")
    get_club_or_403(db, user, addon.club_id)
    data = body.model_dump(exclude_unset=True)
    if "name" in data and data["name"] is not None:
        data["name"] = data["name"].strip()
    for field, value in data.items():
        setattr(addon, field, value)
    db.commit()
    db.refresh(addon)
    return addon


@router.delete("/admin/addons/{addon_id}")
def delete_addon(
    addon_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    addon = db.query(Addon).filter(Addon.id == addon_id).first()
    if not addon:
        raise HTTPException(status_code=404, detail="Addon not found")
    get_club_or_403(db, user, addon.club_id)
    addon.is_active = False
    db.commit()
    return {"ok": True}
