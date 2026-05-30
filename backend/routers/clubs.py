from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.amenities import validate_amenities
from backend.club_media import club_cover, dump_photos, parse_photos
from backend.room_amenities import dump_amenities, room_amenities_list
from backend.database import get_db
from backend.deps import get_current_user, require_staff
from backend.models import Club, Room, Tariff, User
from backend.ratings import club_rating_map
from backend.club_visibility import club_visible_to_public
from backend.rbac import can_manage_club, clubs_query_for_user

router = APIRouter(tags=["clubs"])


def _active_tariffs(room: Room) -> list:
    return [t for t in (room.tariffs or []) if t.is_active]


def _serialize_room(room: Room) -> schemas.RoomResponse:
    return schemas.RoomResponse(
        id=room.id,
        club_id=room.club_id,
        name=room.name,
        price_per_hour=room.price_per_hour,
        max_capacity=room.max_capacity,
        amenities=room_amenities_list(room),
        tariffs=_active_tariffs(room),
    )


def _enrich_club(club: Club, ratings: dict) -> schemas.ClubResponse:
    stats = ratings.get(club.id, {"avg_rating": 0.0, "review_count": 0})
    photos = parse_photos(club.photos)
    cover = club_cover(club)
    rooms = [_serialize_room(r) for r in (club.rooms or [])]
    return schemas.ClubResponse(
        id=club.id,
        owner_id=club.owner_id,
        name=club.name,
        description=club.description,
        address=club.address,
        map_url=club.map_url,
        latitude=club.latitude,
        longitude=club.longitude,
        instagram_url=club.instagram_url,
        category=club.category or "cyberclub",
        photo=cover,
        photos=photos,
        open_time=club.open_time,
        close_time=club.close_time,
        avg_rating=stats["avg_rating"],
        review_count=stats["review_count"],
        rooms=rooms,
    )


@router.get("/clubs/", response_model=list[schemas.ClubResponse])
def list_clubs(
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Club).options(
        joinedload(Club.rooms).joinedload(Room.tariffs),
    )
    if category and category != "all":
        q = q.filter(Club.category == category)
    clubs = [c for c in q.all() if club_visible_to_public(c)]
    ratings = club_rating_map(db, [c.id for c in clubs])
    enriched = [_enrich_club(c, ratings) for c in clubs]
    enriched.sort(key=lambda c: (c.avg_rating, c.review_count), reverse=True)
    return enriched


@router.get("/clubs/{club_id}", response_model=schemas.ClubResponse)
def get_club(club_id: int, db: Session = Depends(get_db)):
    club = (
        db.query(Club)
        .options(joinedload(Club.rooms).joinedload(Room.tariffs))
        .filter(Club.id == club_id)
        .first()
    )
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    if not club_visible_to_public(club):
        raise HTTPException(status_code=404, detail="Club not found")
    ratings = club_rating_map(db, [club.id])
    return _enrich_club(club, ratings)


@router.put("/clubs/{club_id}", response_model=schemas.ClubResponse)
def update_club(
    club_id: int,
    body: schemas.ClubUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    club = (
        db.query(Club)
        .options(joinedload(Club.rooms).joinedload(Room.tariffs))
        .filter(Club.id == club_id)
        .first()
    )
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    if not can_manage_club(user, club):
        raise HTTPException(status_code=403, detail="You can only edit your own venues")

    data = body.model_dump(exclude_unset=True)
    photos = data.pop("photos", None)
    if photos is not None:
        club.photos = dump_photos(photos)
        if photos:
            club.photo = photos[0]

    for field, value in data.items():
        setattr(club, field, value)

    if club.open_time and club.close_time and club.open_time >= club.close_time:
        raise HTTPException(status_code=400, detail="open_time must be before close_time")

    db.commit()
    db.refresh(club)
    ratings = club_rating_map(db, [club.id])
    return _enrich_club(club, ratings)


@router.put("/clubs/{club_id}/hours", response_model=schemas.ClubResponse)
def update_club_hours(
    club_id: int,
    body: schemas.ClubHoursUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    if body.open_time >= body.close_time:
        raise HTTPException(status_code=400, detail="open_time must be before close_time")
    club = (
        db.query(Club)
        .options(joinedload(Club.rooms).joinedload(Room.tariffs))
        .filter(Club.id == club_id)
        .first()
    )
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    if not can_manage_club(user, club):
        raise HTTPException(status_code=403, detail="You can only edit your own venues")
    club.open_time = body.open_time
    club.close_time = body.close_time
    db.commit()
    db.refresh(club)
    ratings = club_rating_map(db, [club.id])
    return _enrich_club(club, ratings)


@router.get("/admin/clubs/", response_model=list[schemas.ClubResponse])
def admin_list_clubs(
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    clubs = (
        clubs_query_for_user(db, user)
        .options(joinedload(Club.rooms).joinedload(Room.tariffs))
        .all()
    )
    ratings = club_rating_map(db, [c.id for c in clubs])
    return [_enrich_club_admin(c, ratings) for c in clubs]


def _enrich_club_admin(club: Club, ratings: dict) -> schemas.ClubResponse:
    base = _enrich_club(club, ratings)
    return base.model_copy(
        update={
            "is_active": club.is_active,
            "is_trial": club.is_trial,
            "subscription_ends_at": club.subscription_ends_at,
            "moderation_status": club.moderation_status,
        }
    )
