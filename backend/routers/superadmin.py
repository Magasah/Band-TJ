from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.club_delete import delete_club_cascade
from backend.database import get_db
from backend.deps import get_current_superadmin
from backend.models import Club, Room, User
from backend.moderation import MODERATION_APPROVED, MODERATION_PENDING, MODERATION_REJECTED, MODERATION_STATUSES
from backend.rbac import is_superadmin
from backend.reliability import cash_allowed
from backend.routers.clubs import _enrich_club
from backend.ratings import club_rating_map

router = APIRouter(prefix="/superadmin", tags=["superadmin"])


class SuperadminRoleUpdate(BaseModel):
    role: Literal["admin", "client"]

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        if v not in ("admin", "client"):
            raise ValueError("role must be admin or client")
        return v


class ModerationStatusUpdate(BaseModel):
    status: Literal["approved", "rejected"]

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in (MODERATION_APPROVED, MODERATION_REJECTED):
            raise ValueError("status must be approved or rejected")
        return v


def _user_response(user: User) -> schemas.UserResponse:
    data = schemas.UserResponse.model_validate(user)
    return data.model_copy(update={"cash_allowed": cash_allowed(user)})


@router.get("/users", response_model=list[schemas.UserResponse])
def list_platform_users(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_superadmin),
):
    rows = db.query(User).order_by(User.id.desc()).all()
    return [_user_response(u) for u in rows]


@router.patch("/users/{user_id}/role", response_model=schemas.UserResponse)
def update_user_role(
    user_id: int,
    body: SuperadminRoleUpdate,
    db: Session = Depends(get_db),
    actor: User = Depends(get_current_superadmin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == actor.id:
        raise HTTPException(status_code=400, detail="Cannot change your own role")
    if is_superadmin(user):
        raise HTTPException(status_code=400, detail="Cannot change superadmin role")
    if body.role == "client" and user.owned_clubs:
        raise HTTPException(
            status_code=400,
            detail="Cannot demote club owner with active venues; reassign clubs first",
        )
    user.role = body.role
    db.commit()
    db.refresh(user)
    return _user_response(user)


@router.get("/clubs/moderation", response_model=list[schemas.ClubModerationResponse])
def list_pending_clubs(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_superadmin),
):
    clubs = (
        db.query(Club)
        .options(
            joinedload(Club.owner),
            joinedload(Club.rooms).joinedload(Room.tariffs),
        )
        .filter(Club.moderation_status == MODERATION_PENDING)
        .order_by(Club.id.desc())
        .all()
    )
    ratings = club_rating_map(db, [c.id for c in clubs])
    out: list[schemas.ClubModerationResponse] = []
    for club in clubs:
        base = _enrich_club(club, ratings)
        owner = club.owner
        out.append(
            schemas.ClubModerationResponse(
                **base.model_dump(),
                moderation_status=club.moderation_status,
                is_active=club.is_active,
                is_trial=club.is_trial,
                subscription_ends_at=club.subscription_ends_at,
                owner_name=owner.name if owner else None,
                owner_username=owner.username if owner else None,
                owner_phone=owner.phone if owner else None,
                owner_telegram_id=owner.telegram_id if owner else None,
            )
        )
    return out


@router.patch("/clubs/{club_id}/moderation", response_model=schemas.ClubModerationResponse)
def update_club_moderation(
    club_id: int,
    body: ModerationStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_superadmin),
):
    club = (
        db.query(Club)
        .options(
            joinedload(Club.owner),
            joinedload(Club.rooms).joinedload(Room.tariffs),
        )
        .filter(Club.id == club_id)
        .first()
    )
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    if club.moderation_status != MODERATION_PENDING:
        raise HTTPException(status_code=400, detail="Club is not pending moderation")

    club.moderation_status = body.status
    db.commit()
    db.refresh(club)

    ratings = club_rating_map(db, [club.id])
    base = _enrich_club(club, ratings)
    owner = club.owner
    return schemas.ClubModerationResponse(
        **base.model_dump(),
        moderation_status=club.moderation_status,
        is_active=club.is_active,
        is_trial=club.is_trial,
        subscription_ends_at=club.subscription_ends_at,
        owner_name=owner.name if owner else None,
        owner_username=owner.username if owner else None,
        owner_phone=owner.phone if owner else None,
        owner_telegram_id=owner.telegram_id if owner else None,
    )


@router.delete("/clubs/{club_id}", status_code=204)
def delete_club(
    club_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_superadmin),
):
    if not delete_club_cascade(db, club_id):
        raise HTTPException(status_code=404, detail="Club not found")
