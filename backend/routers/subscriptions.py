from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.club_subscription import ALLOWED_MONTHS, TRIAL_DAYS, deactivate_club, extend_subscription, start_trial_period
from backend.database import get_db
from backend.deps import require_superadmin
from backend.models import Club, Room, User
from backend.ratings import club_rating_map
from backend.routers.clubs import _enrich_club_admin

router = APIRouter(prefix="/admin/clubs", tags=["subscriptions"])


class SubscriptionPayRequest(BaseModel):
    months: int = Field(..., description="1, 3, 6 or 12")


@router.post("/{club_id}/subscription/pay", response_model=schemas.ClubResponse)
def pay_subscription(
    club_id: int,
    body: SubscriptionPayRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_superadmin),
):
    if body.months not in ALLOWED_MONTHS:
        raise HTTPException(status_code=400, detail="months must be 1, 3, 6 or 12")

    club = (
        db.query(Club)
        .options(joinedload(Club.rooms).joinedload(Room.tariffs))
        .filter(Club.id == club_id)
        .first()
    )
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")

    extend_subscription(club, body.months)
    db.commit()
    db.refresh(club)
    ratings = club_rating_map(db, [club.id])
    return _enrich_club_admin(club, ratings)


@router.post("/{club_id}/subscription/trial", response_model=schemas.ClubResponse)
def trial_subscription(
    club_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_superadmin),
):
    club = (
        db.query(Club)
        .options(joinedload(Club.rooms).joinedload(Room.tariffs))
        .filter(Club.id == club_id)
        .first()
    )
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")

    start_trial_period(club, TRIAL_DAYS)
    db.commit()
    db.refresh(club)
    ratings = club_rating_map(db, [club.id])
    return _enrich_club_admin(club, ratings)


@router.post("/{club_id}/subscription/deactivate", response_model=schemas.ClubResponse)
def deactivate_subscription(
    club_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_superadmin),
):
    club = (
        db.query(Club)
        .options(joinedload(Club.rooms).joinedload(Room.tariffs))
        .filter(Club.id == club_id)
        .first()
    )
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")

    deactivate_club(club)
    db.commit()
    db.refresh(club)
    ratings = club_rating_map(db, [club.id])
    return _enrich_club_admin(club, ratings)
