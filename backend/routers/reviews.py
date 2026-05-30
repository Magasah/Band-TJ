from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.database import get_db
from backend.deps import get_current_user
from backend.errors import http_error
from backend.models import Booking, Review, Room, User

router = APIRouter(tags=["reviews"])


def _completed_booking_for_review(db: Session, user_id: int, club_id: int, booking_id: int) -> Booking | None:
    return (
        db.query(Booking)
        .join(Room, Room.id == Booking.room_id)
        .filter(
            Booking.id == booking_id,
            Booking.user_id == user_id,
            Room.club_id == club_id,
            Booking.status == "completed",
        )
        .first()
    )


@router.get("/clubs/{club_id}/reviews", response_model=list[schemas.ReviewResponse])
def list_club_reviews(club_id: int, db: Session = Depends(get_db)):
    rows = (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.club_id == club_id)
        .order_by(Review.id.desc())
        .limit(50)
        .all()
    )
    return rows


@router.get("/clubs/{club_id}/reviews/eligibility", response_model=schemas.ReviewEligibility)
def review_eligibility(
    club_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = current_user

    booking = (
        db.query(Booking)
        .join(Room, Room.id == Booking.room_id)
        .outerjoin(Review, Review.booking_id == Booking.id)
        .filter(
            Booking.user_id == user.id,
            Room.club_id == club_id,
            Booking.status == "completed",
            Review.id.is_(None),
        )
        .order_by(Booking.date.desc())
        .first()
    )
    if not booking:
        return schemas.ReviewEligibility(
            can_review=False,
            reason="no_completed_booking",
        )
    return schemas.ReviewEligibility(can_review=True, booking_id=booking.id)


@router.post("/reviews/", response_model=schemas.ReviewResponse)
def create_review(
    body: schemas.ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if body.telegram_id != current_user.telegram_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    user = current_user

    existing = db.query(Review).filter(Review.booking_id == body.booking_id).first()
    if existing:
        raise http_error(
            400,
            {
                "code": "review_exists",
                "message": {
                    "ru": "Вы уже оставили отзыв по этой брони.",
                    "tg": "Шумо аллакай барои ин брон баҳо гузоштаед.",
                },
            },
        )

    booking = _completed_booking_for_review(db, user.id, body.club_id, body.booking_id)
    if not booking:
        raise http_error(
            403,
            {
                "code": "review_not_allowed",
                "message": {
                    "ru": "Отзыв доступен только после завершённого визита в этот клуб.",
                    "tg": "Баҳо танҳо пас аз тамаоми брони анҷомёфта дастрас аст.",
                },
            },
        )

    review = Review(
        club_id=body.club_id,
        user_id=user.id,
        booking_id=body.booking_id,
        rating=body.rating,
        comment=(body.comment or "").strip() or None,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.id == review.id)
        .first()
    )
