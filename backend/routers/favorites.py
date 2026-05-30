from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.database import get_db
from backend.deps import get_current_user
from backend.models import Club, Favorite, User
from backend.rbac_checks import assert_telegram_identity
from backend.club_visibility import club_visible_to_public
from backend.routers.clubs import _enrich_club
from backend.ratings import club_rating_map

router = APIRouter(tags=["favorites"])


class FavoriteToggle(BaseModel):
    telegram_id: int
    club_id: int


@router.get("/users/{telegram_id}/favorites", response_model=list[schemas.ClubResponse])
def list_favorites(
    telegram_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, telegram_id)
    user = current_user
    favs = (
        db.query(Favorite)
        .filter(Favorite.user_id == user.id)
        .all()
    )
    club_ids = [f.club_id for f in favs]
    if not club_ids:
        return []
    clubs = db.query(Club).options(joinedload(Club.rooms)).filter(Club.id.in_(club_ids)).all()
    clubs = [c for c in clubs if club_visible_to_public(c)]
    ratings = club_rating_map(db, [c.id for c in clubs])
    return [_enrich_club(c, ratings) for c in clubs]


@router.post("/favorites/toggle")
def toggle_favorite(
    body: FavoriteToggle,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, body.telegram_id)
    user = current_user
    club = db.query(Club).filter(Club.id == body.club_id).first()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")

    existing = (
        db.query(Favorite)
        .filter(Favorite.user_id == user.id, Favorite.club_id == body.club_id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"favorited": False, "club_id": body.club_id}

    db.add(Favorite(user_id=user.id, club_id=body.club_id))
    db.commit()
    return {"favorited": True, "club_id": body.club_id}


@router.get("/users/{telegram_id}/favorite-ids", response_model=list[int])
def favorite_ids(
    telegram_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, telegram_id)
    user = current_user
    rows = db.query(Favorite.club_id).filter(Favorite.user_id == user.id).all()
    return [r[0] for r in rows]
