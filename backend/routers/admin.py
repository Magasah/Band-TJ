from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.amenities import validate_amenities
from backend.club_media import dump_photos
from backend.room_amenities import dump_amenities
from backend.database import get_db
from backend.deps import require_staff, require_superadmin
from backend.models import Booking, Club, Review, Room, User
from backend.moderation import MODERATION_APPROVED, MODERATION_PENDING
from backend.rbac import clubs_query_for_user, is_superadmin
from backend.routers.bookings import list_staff_bookings
from backend.routers.clubs import _enrich_club
from backend.ratings import club_rating_map
from backend.analytics import club_analytics

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/clubs/", response_model=schemas.ClubResponse)
def admin_create_club(
    body: schemas.AdminClubCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    if body.open_time >= body.close_time:
        raise HTTPException(status_code=400, detail="open_time must be before close_time")

    owner_id = user.id
    if is_superadmin(user) and body.owner_telegram_id:
        owner = db.query(User).filter(User.telegram_id == body.owner_telegram_id).first()
        if not owner:
            raise HTTPException(status_code=404, detail="Owner user not found")
        owner_id = owner.id
        if owner.role == "client":
            owner.role = "admin"
    elif not is_superadmin(user):
        owner_id = user.id

    photos = body.photos or []
    moderation_status = MODERATION_APPROVED if is_superadmin(user) else MODERATION_PENDING
    club = Club(
        owner_id=owner_id,
        name=body.name.strip(),
        description=body.description,
        address=body.address.strip(),
        map_url=body.map_url.strip() if body.map_url else None,
        latitude=body.latitude,
        longitude=body.longitude,
        instagram_url=body.instagram_url.strip() if body.instagram_url else None,
        category=body.category,
        photo=photos[0] if photos else body.photo,
        photos=dump_photos(photos),
        open_time=body.open_time,
        close_time=body.close_time,
        moderation_status=moderation_status,
    )
    db.add(club)
    db.flush()

    room_amenities = validate_amenities(body.category, body.room_amenities)
    room = Room(
        club_id=club.id,
        name=body.default_room_name.strip() or "Зал 1",
        price_per_hour=body.price_per_hour,
        max_capacity=body.max_capacity,
        amenities=dump_amenities(room_amenities),
    )
    db.add(room)
    db.commit()
    db.refresh(club)
    ratings = club_rating_map(db, [club.id])
    return _enrich_club(club, ratings)


@router.get("/stats", response_model=schemas.AdminStats)
def admin_stats(db: Session = Depends(get_db), user: User = Depends(require_staff)):
    owned = clubs_query_for_user(db, user).all()
    club_ids = [c.id for c in owned]

    pending = 0
    completed = 0
    if club_ids:
        pending = (
            db.query(Booking)
            .join(Room)
            .filter(Room.club_id.in_(club_ids), Booking.status == "pending")
            .count()
        )
        completed = (
            db.query(Booking)
            .join(Room)
            .filter(Room.club_id.in_(club_ids), Booking.status == "completed")
            .count()
        )

    total_reviews = db.query(Review).filter(Review.club_id.in_(club_ids)).count() if club_ids else 0

    club_rows = []
    for club in owned:
        c_pending = (
            db.query(Booking)
            .join(Room)
            .filter(Room.club_id == club.id, Booking.status == "pending")
            .count()
        )
        avg = (
            db.query(func.avg(Review.rating))
            .filter(Review.club_id == club.id)
            .scalar()
        )
        club_rows.append(
            {
                "id": club.id,
                "name": club.name,
                "category": club.category,
                "pending_bookings": c_pending,
                "avg_rating": round(float(avg or 0), 2),
            }
        )

    return schemas.AdminStats(
        role=user.role,
        clubs_count=len(owned),
        pending_bookings=pending,
        completed_bookings=completed,
        total_reviews=total_reviews,
        clubs=club_rows,
    )


@router.patch("/users/{telegram_id}/role", response_model=schemas.UserResponse)
def set_user_role(
    telegram_id: int,
    body: schemas.UserRoleUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_superadmin),
):
    user = db.query(User).filter(User.telegram_id == telegram_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if body.role == "client" and user.owned_clubs:
        raise HTTPException(
            status_code=400,
            detail="Cannot demote club owner with active venues; reassign clubs first",
        )
    user.role = body.role
    db.commit()
    db.refresh(user)
    return user


@router.get("/stats/{club_id}", response_model=schemas.ClubAnalytics)
def admin_club_stats(
    club_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    club = db.query(Club).filter(Club.id == club_id).first()
    if not club:
        raise HTTPException(status_code=404, detail="Club not found")
    try:
        data = club_analytics(db, club, user)
    except PermissionError:
        raise HTTPException(status_code=403, detail="You can only view your venues")
    return data


@router.get("/bookings", response_model=list[schemas.BookingResponse])
def admin_list_bookings(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    return list_staff_bookings(db, user, status=status)
