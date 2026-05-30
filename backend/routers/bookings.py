from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request
from typing import Optional
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session, joinedload

import backend.schemas as schemas
from backend.booking_create import create_booking_locked
from backend.booking_serializers import enrich_booking
from backend.bot.notifications import notify_admins_new_booking, notify_client_booking_confirmed
from backend.database import get_db
from backend.deps import get_current_user, require_staff
from backend.models import Booking, Club, MatchParticipant, Room, User
from backend.rate_limit import limiter
from backend.rbac import clubs_query_for_user
from backend.rbac_checks import assert_telegram_identity, get_booking_for_staff
from backend.reliability import apply_attendance
from backend.sanitize import sanitize_plain_text

router = APIRouter(tags=["bookings"])

BOOKING_LOAD = (
    joinedload(Booking.user),
    joinedload(Booking.tariff),
    joinedload(Booking.addons),
    joinedload(Booking.participants).joinedload(MatchParticipant.user),
    joinedload(Booking.room).joinedload(Room.club),
)


def _booking_query(db: Session):
    return db.query(Booking).options(*BOOKING_LOAD)


def _get_booking(db: Session, booking_id: int) -> Booking | None:
    booking = _booking_query(db).filter(Booking.id == booking_id).first()
    return enrich_booking(booking) if booking else None


def _assert_open_match_fields(
    club: Club,
    is_open_match: bool,
    missing_players: int,
    price_per_player: Optional[float],
) -> None:
    if not is_open_match:
        return
    if club.category != "football":
        raise HTTPException(status_code=400, detail="Open matches are only available for football venues")
    if missing_players < 1:
        raise HTTPException(status_code=400, detail="missing_players must be at least 1")
    if price_per_player is not None and price_per_player < 0:
        raise HTTPException(status_code=400, detail="price_per_player cannot be negative")


def _booking_starts_at(booking: Booking) -> datetime:
    return datetime.combine(booking.date, booking.start_time)


def _is_future_booking(booking: Booking) -> bool:
    return _booking_starts_at(booking) > datetime.now()


class BookingRequest(BaseModel):
    telegram_id: int
    name: str
    phone: str
    room_id: int
    tariff_id: int
    date: str
    start_time: Optional[str] = None
    hourly_units: int = Field(default=1, ge=1)
    payment_method: str = "cash"
    guests_count: int = Field(default=1, ge=1)
    addon_ids: list[int] = Field(default_factory=list)
    is_open_match: bool = False
    missing_players: int = Field(default=0, ge=0)
    price_per_player: Optional[float] = Field(default=None, ge=0)

    @field_validator("name", "phone")
    @classmethod
    def sanitize_booking_text(cls, v: str) -> str:
        return sanitize_plain_text(v, max_length=200) or ""


class JoinMatchRequest(BaseModel):
    telegram_id: int
    name: str
    phone: Optional[str] = None

    @field_validator("name", "phone")
    @classmethod
    def sanitize_join_text(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return sanitize_plain_text(v, max_length=200)


class AttendanceUpdate(BaseModel):
    attendance_status: str


class RecurringBookingRequest(BookingRequest):
    weeks: int = Field(default=4, ge=1, le=12)


def _sync_user_profile(user: User, req: BookingRequest) -> None:
    user.name = req.name
    if req.phone:
        user.phone = req.phone


@router.post("/bookings/", response_model=schemas.BookingResponse)
@limiter.limit("3/minute")
async def create_booking(
    request: Request,
    req: BookingRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, req.telegram_id)
    _sync_user_profile(current_user, req)

    club = (
        db.query(Club)
        .join(Room, Room.club_id == Club.id)
        .filter(Room.id == req.room_id)
        .first()
    )
    if club:
        _assert_open_match_fields(club, req.is_open_match, req.missing_players, req.price_per_player)

    booking_date = datetime.strptime(req.date, "%Y-%m-%d").date()
    booking = create_booking_locked(
        db,
        user=current_user,
        room_id=req.room_id,
        tariff_id=req.tariff_id,
        booking_date=booking_date,
        start_time=req.start_time,
        hourly_units=req.hourly_units,
        payment_method=req.payment_method,
        guests_count=req.guests_count,
        addon_ids=req.addon_ids,
        is_open_match=req.is_open_match,
        missing_players=req.missing_players,
        price_per_player=req.price_per_player,
    )
    await notify_admins_new_booking(booking.id, db)
    return _get_booking(db, booking.id)


@router.get("/bookings/open-matches", response_model=list[schemas.BookingResponse])
def list_open_matches(db: Session = Depends(get_db)):
    now = datetime.now()
    today = now.date()
    bookings = (
        _booking_query(db)
        .filter(
            Booking.is_open_match.is_(True),
            Booking.status.in_(("pending", "confirmed")),
        )
        .order_by(Booking.date.asc(), Booking.start_time.asc())
        .all()
    )
    result = []
    for b in bookings:
        if b.date < today:
            continue
        if b.date == today and b.start_time <= now.time():
            continue
        enriched = enrich_booking(b)
        if enriched.spots_left > 0:  # type: ignore[attr-defined]
            result.append(enriched)
    return result


@router.post("/bookings/{booking_id}/join", response_model=schemas.BookingResponse)
@limiter.limit("10/minute")
def join_open_match(
    request: Request,
    booking_id: int,
    req: JoinMatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, req.telegram_id)
    booking = _booking_query(db).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if not booking.is_open_match:
        raise HTTPException(status_code=400, detail="This booking is not an open match")
    if booking.status == "cancelled":
        raise HTTPException(status_code=400, detail="Match was cancelled")
    if not _is_future_booking(booking):
        raise HTTPException(status_code=400, detail="Match has already started")

    user = current_user
    user.name = req.name or user.name
    if req.phone:
        user.phone = req.phone

    if user.id == booking.user_id:
        raise HTTPException(status_code=400, detail="You are already the host of this match")

    existing = (
        db.query(MatchParticipant)
        .filter(MatchParticipant.booking_id == booking_id, MatchParticipant.user_id == user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="You already joined this match")

    enriched = enrich_booking(booking)
    if enriched.spots_left <= 0:  # type: ignore[attr-defined]
        raise HTTPException(status_code=400, detail="No spots left in this match")

    db.add(MatchParticipant(booking_id=booking_id, user_id=user.id))
    db.commit()
    return _get_booking(db, booking_id)


@router.post("/admin/bookings/recurring", response_model=list[schemas.BookingResponse])
@limiter.limit("5/minute")
async def create_recurring_bookings(
    request: Request,
    req: RecurringBookingRequest,
    db: Session = Depends(get_db),
    staff: User = Depends(require_staff),
):
    from backend.rbac_checks import get_room_for_staff

    get_room_for_staff(db, staff, req.room_id)

    user = db.query(User).filter(User.telegram_id == req.telegram_id).first()
    if not user:
        user = User(telegram_id=req.telegram_id, name=req.name, phone=req.phone)
        db.add(user)
        db.flush()
    else:
        user.name = req.name
        if req.phone:
            user.phone = req.phone

    first_date = datetime.strptime(req.date, "%Y-%m-%d").date()
    created_ids: list[int] = []

    for week in range(req.weeks):
        booking_date = first_date + timedelta(days=7 * week)
        try:
            booking = create_booking_locked(
                db,
                user=user,
                room_id=req.room_id,
                tariff_id=req.tariff_id,
                booking_date=booking_date,
                start_time=req.start_time,
                hourly_units=req.hourly_units,
                payment_method=req.payment_method,
                guests_count=req.guests_count,
                addon_ids=req.addon_ids,
                is_open_match=False,
                missing_players=0,
                price_per_player=None,
            )
            created_ids.append(booking.id)
            await notify_admins_new_booking(booking.id, db)
        except HTTPException as exc:
            if week == 0:
                raise
            break

    return [_get_booking(db, bid) for bid in created_ids]


@router.patch("/bookings/{booking_id}/attendance", response_model=schemas.BookingResponse)
@limiter.limit("10/minute")
def update_attendance(
    request: Request,
    booking_id: int,
    body: AttendanceUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    booking = get_booking_for_staff(db, user, booking_id)

    if booking.status not in ("confirmed", "completed"):
        raise HTTPException(status_code=400, detail="Attendance only for confirmed or completed bookings")

    apply_attendance(db, booking, body.attendance_status)
    return enrich_booking(booking)


def list_staff_bookings(db: Session, user: User, status: Optional[str] = None):
    owned_ids = [c.id for c in clubs_query_for_user(db, user).all()]
    q = _booking_query(db)
    if owned_ids:
        q = q.join(Room).filter(Room.club_id.in_(owned_ids))
    else:
        q = q.filter(False)
    if status:
        q = q.filter(Booking.status == status)
    rows = q.order_by(Booking.date.desc(), Booking.start_time.desc()).all()
    return [enrich_booking(b) for b in rows]


@router.get("/bookings/", response_model=list[schemas.BookingResponse])
def get_all_bookings(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    return list_staff_bookings(db, user, status=status)


@router.patch("/bookings/{booking_id}/status")
@limiter.limit("10/minute")
async def update_booking_status(
    request: Request,
    booking_id: int,
    body: dict,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
):
    booking = get_booking_for_staff(db, user, booking_id)

    new_status = body.get("status")
    if new_status not in ("pending", "confirmed", "cancelled", "completed"):
        raise HTTPException(status_code=400, detail="Invalid status")

    was_confirmed = booking.status == "confirmed"
    booking.status = new_status
    db.commit()
    db.refresh(booking)

    if new_status == "confirmed" and not was_confirmed:
        await notify_client_booking_confirmed(booking.id, db)

    return booking
