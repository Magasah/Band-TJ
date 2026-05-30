from datetime import date, datetime, time
from typing import Optional, List

from pydantic import BaseModel, Field, field_validator

from backend.club_media import MAX_CLUB_PHOTOS, parse_photos
from backend.moderation import MODERATION_APPROVED, MODERATION_PENDING
from backend.rbac import CLUB_CATEGORIES
from backend.room_amenities import parse_amenities
from backend.sanitize import sanitize_plain_text


def _clean_text(value: str | None, *, max_length: int = 500) -> str | None:
    if value is None:
        return None
    return sanitize_plain_text(value, max_length=max_length)


class UserBase(BaseModel):
    telegram_id: int
    name: str
    username: Optional[str] = None
    phone: Optional[str] = None

    @field_validator("name", "username", "phone")
    @classmethod
    def sanitize_user_text(cls, v: Optional[str]) -> Optional[str]:
        return _clean_text(v, max_length=200)


class UserCreate(UserBase):
    pass


class UserRoleUpdate(BaseModel):
    role: str

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        if v not in ("client", "admin", "superadmin"):
            raise ValueError("role must be client, admin, or superadmin")
        return v


class UserResponse(UserBase):
    id: int
    role: str
    avatar_url: Optional[str] = None
    reliability_score: int = 100
    no_show_count: int = 0
    cash_allowed: bool = True

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class TariffBase(BaseModel):
    name: str
    price: float = Field(gt=0)

    @field_validator("name")
    @classmethod
    def sanitize_tariff_name(cls, v: str) -> str:
        return _clean_text(v, max_length=120) or ""
    duration_hours: int = Field(default=1, ge=1)
    tariff_type: str = "hourly"
    pass_start_time: Optional[time] = None
    pass_end_time: Optional[time] = None
    ends_next_day: bool = False

    @field_validator("tariff_type")
    @classmethod
    def validate_tariff_type(cls, v: str) -> str:
        if v not in ("hourly", "fixed_pass"):
            raise ValueError("tariff_type must be hourly or fixed_pass")
        return v


class TariffCreate(TariffBase):
    pass


class TariffUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    duration_hours: Optional[int] = Field(default=None, ge=1)
    tariff_type: Optional[str] = None
    pass_start_time: Optional[time] = None
    pass_end_time: Optional[time] = None
    ends_next_day: Optional[bool] = None
    is_active: Optional[bool] = None


class TariffResponse(TariffBase):
    id: int
    room_id: int
    is_active: bool = True

    class Config:
        from_attributes = True


class ClubBrief(BaseModel):
    id: int
    name: str
    address: str
    map_url: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    instagram_url: Optional[str] = None
    category: str = "cyberclub"
    open_time: Optional[time] = None
    close_time: Optional[time] = None
    avg_rating: float = 0
    review_count: int = 0

    class Config:
        from_attributes = True


class RoomBase(BaseModel):
    name: str
    price_per_hour: float = Field(gt=0)
    max_capacity: int = Field(default=1, ge=1, le=100)
    amenities: List[str] = Field(default_factory=list)

    @field_validator("amenities", mode="before")
    @classmethod
    def normalize_amenities(cls, v):
        if isinstance(v, str):
            return parse_amenities(v)
        return v or []


class RoomUpdate(BaseModel):
    name: Optional[str] = None
    price_per_hour: Optional[float] = Field(default=None, gt=0)
    max_capacity: Optional[int] = Field(default=None, ge=1, le=100)
    amenities: Optional[List[str]] = None

    @field_validator("name")
    @classmethod
    def sanitize_room_name(cls, v: Optional[str]) -> Optional[str]:
        return _clean_text(v, max_length=120)


class RoomCreate(RoomBase):
    club_id: int


class RoomResponse(RoomBase):
    id: int
    club_id: int
    club: Optional[ClubBrief] = None
    tariffs: List["TariffResponse"] = []

    class Config:
        from_attributes = True


class BookingBase(BaseModel):
    room_id: int
    date: date
    start_time: time
    end_time: time


class BookingCreate(BookingBase):
    user_id: int


class AddonBase(BaseModel):
    name: str
    price: float = Field(default=0, ge=0)

    @field_validator("name")
    @classmethod
    def sanitize_addon_name(cls, v: str) -> str:
        return _clean_text(v, max_length=120) or ""


class AddonCreate(AddonBase):
    pass


class AddonUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class AddonResponse(AddonBase):
    id: int
    club_id: int
    is_active: bool = True

    class Config:
        from_attributes = True


class MatchParticipantResponse(BaseModel):
    id: int
    user_id: int
    user: Optional[UserResponse] = None

    class Config:
        from_attributes = True


class BookingResponse(BookingBase):
    id: int
    user_id: int
    tariff_id: Optional[int] = None
    status: str
    payment_method: str
    receipt_id: str
    guests_count: int = 1
    total_price: float = 0
    ends_next_day: bool = False
    attendance_status: str = "pending"
    is_open_match: bool = False
    missing_players: int = 0
    price_per_player: Optional[float] = None
    spots_left: Optional[int] = None
    user: Optional[UserResponse] = None
    room: Optional[RoomResponse] = None
    tariff: Optional[TariffResponse] = None
    addons: List[AddonResponse] = []
    participants: List[MatchParticipantResponse] = []

    class Config:
        from_attributes = True


class ClubBase(BaseModel):
    name: str
    description: Optional[str] = None
    address: str

    @field_validator("name", "description", "address")
    @classmethod
    def sanitize_club_text(cls, v: Optional[str]) -> Optional[str]:
        return _clean_text(v, max_length=2000)
    map_url: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    instagram_url: Optional[str] = None
    category: str = "cyberclub"
    photo: Optional[str] = None
    photos: List[str] = Field(default_factory=list)
    open_time: Optional[time] = time(9, 0)
    close_time: Optional[time] = time(22, 0)

    @field_validator("photos", mode="before")
    @classmethod
    def normalize_photos(cls, v):
        if isinstance(v, str):
            return parse_photos(v)
        return v or []

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        if v not in CLUB_CATEGORIES:
            raise ValueError(f"category must be one of {sorted(CLUB_CATEGORIES)}")
        return v

    @field_validator("photos")
    @classmethod
    def cap_photos(cls, v: list[str]) -> list[str]:
        return [p.strip() for p in v if p and p.strip()][:MAX_CLUB_PHOTOS]


class ClubCreate(ClubBase):
    pass


class AdminClubCreate(ClubBase):
    default_room_name: str = "Зал 1"
    price_per_hour: float = Field(default=50.0, gt=0)
    max_capacity: int = Field(default=4, ge=1, le=100)
    room_amenities: List[str] = Field(default_factory=list)
    owner_telegram_id: Optional[int] = None


class ClubUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None

    @field_validator("name", "description", "address")
    @classmethod
    def sanitize_club_update_text(cls, v: Optional[str]) -> Optional[str]:
        return _clean_text(v, max_length=2000)
    map_url: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    instagram_url: Optional[str] = None
    category: Optional[str] = None
    photo: Optional[str] = None
    photos: Optional[List[str]] = None
    open_time: Optional[time] = None
    close_time: Optional[time] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in CLUB_CATEGORIES:
            raise ValueError(f"category must be one of {sorted(CLUB_CATEGORIES)}")
        return v

    @field_validator("photos")
    @classmethod
    def cap_photos(cls, v: Optional[list[str]]) -> Optional[list[str]]:
        if v is None:
            return v
        return [p.strip() for p in v if p and p.strip()][:MAX_CLUB_PHOTOS]


class ClubHoursUpdate(BaseModel):
    open_time: time
    close_time: time


class ClubResponse(ClubBase):
    id: int
    owner_id: Optional[int] = None
    avg_rating: float = 0
    review_count: int = 0
    rooms: List[RoomResponse] = []
    is_active: Optional[bool] = None
    is_trial: Optional[bool] = None
    subscription_ends_at: Optional[datetime] = None
    moderation_status: Optional[str] = MODERATION_PENDING

    class Config:
        from_attributes = True


class ClubModerationResponse(ClubResponse):
    owner_name: Optional[str] = None
    owner_username: Optional[str] = None
    owner_phone: Optional[str] = None
    owner_telegram_id: Optional[int] = None


class ReviewCreate(BaseModel):
    telegram_id: int
    club_id: int
    booking_id: int
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = None

    @field_validator("comment")
    @classmethod
    def sanitize_comment(cls, v: Optional[str]) -> Optional[str]:
        return _clean_text(v, max_length=2000)


class ReviewResponse(BaseModel):
    id: int
    club_id: int
    booking_id: int
    rating: int
    comment: Optional[str] = None
    user: Optional[UserResponse] = None
    created_label: Optional[str] = None

    class Config:
        from_attributes = True


class ReviewEligibility(BaseModel):
    can_review: bool
    reason: Optional[str] = None
    booking_id: Optional[int] = None


class AdminStats(BaseModel):
    role: str
    clubs_count: int
    pending_bookings: int
    completed_bookings: int
    total_reviews: int
    clubs: List[dict] = []


class DailyRevenuePoint(BaseModel):
    date: str
    label: str
    revenue: float
    bookings: int


class ClubAnalytics(BaseModel):
    club_id: int
    club_name: str
    revenue_today: float
    revenue_week: float
    revenue_month: float
    bookings_today: int
    bookings_week: int
    bookings_month: int
    no_show_rate: float
    cancellations: int
    daily_revenue: List[DailyRevenuePoint] = []
