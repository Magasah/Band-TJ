import random
import string
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, inspect, text
from pydantic import BaseModel
from datetime import datetime, time, timedelta
from typing import List, Optional
import httpx

from backend.bot.instance import get_bot, set_bot
from backend.config import get_settings
from backend.database import engine, Base, get_db
from backend.deps import get_current_user, require_staff, require_superadmin
from backend.rbac_checks import assert_telegram_identity
from backend.models import Club, Room, User, Booking, MatchParticipant
from backend.booking_serializers import enrich_booking
from backend.routers import admin as admin_router
from backend.routers import bookings as bookings_router
from backend.routers import clubs as clubs_router
from backend.routers import favorites as favorites_router
from backend.routers import reviews as reviews_router
from backend.routers import tariffs as tariffs_router
from backend.routers import addons as addons_router
from backend.routers import auth as auth_router
from backend.routers import subscriptions as subscriptions_router
from backend.routers import upload as upload_router
from backend.routers import rooms as rooms_router
from backend.routers import superadmin as superadmin_router
from backend.upload_service import ensure_upload_dir
from backend.models import Tariff
from backend.reliability import cash_allowed
from backend.scheduler import start_scheduler, stop_scheduler
from backend.club_media import dump_photos
import backend.schemas as schemas
from backend.rate_limit import limiter

Base.metadata.create_all(bind=engine)


def ensure_schema():
    """Idempotent SQLite migration: adds new columns to existing tables so an
    older database keeps working after the model was extended."""
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    migrations = {
        "users": {
            "role": "VARCHAR DEFAULT 'client'",
            "username": "VARCHAR",
            "avatar_url": "VARCHAR",
            "reliability_score": "INTEGER DEFAULT 100",
            "no_show_count": "INTEGER DEFAULT 0",
        },
        "bookings": {
            "payment_method": "VARCHAR DEFAULT 'cash'",
            "receipt_id": "VARCHAR",
            "guests_count": "INTEGER DEFAULT 1",
            "attendance_status": "VARCHAR DEFAULT 'pending'",
            "reminder_sent": "INTEGER DEFAULT 0",
            "tariff_id": "INTEGER",
            "total_price": "REAL DEFAULT 0",
            "ends_next_day": "INTEGER DEFAULT 0",
            "is_open_match": "INTEGER DEFAULT 0",
            "missing_players": "INTEGER DEFAULT 0",
            "price_per_player": "REAL",
        },
        "rooms": {
            "max_capacity": "INTEGER DEFAULT 1",
            "amenities": "TEXT",
        },
        "clubs": {
            "instagram_url": "VARCHAR",
            "open_time": "TIME",
            "close_time": "TIME",
            "map_url": "VARCHAR",
            "latitude": "REAL",
            "longitude": "REAL",
            "category": "VARCHAR DEFAULT 'cyberclub'",
            "photos": "TEXT",
            "owner_id": "INTEGER",
            "is_active": "INTEGER DEFAULT 0",
            "subscription_ends_at": "DATETIME",
            "subscription_warning_sent": "INTEGER DEFAULT 0",
            "is_trial": "INTEGER DEFAULT 0",
            "moderation_status": "VARCHAR DEFAULT 'pending'",
        },
    }
    with engine.begin() as conn:
        for table, columns in migrations.items():
            if table not in tables:
                continue
            existing = {c["name"] for c in inspector.get_columns(table)}
            for column, ddl in columns.items():
                if column not in existing:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}"))

        for idx_sql in (
            "CREATE INDEX IF NOT EXISTS ix_bookings_room_date ON bookings (room_id, date)",
            "CREATE INDEX IF NOT EXISTS ix_bookings_room_date_status ON bookings (room_id, date, status)",
            "CREATE INDEX IF NOT EXISTS ix_bookings_overlap ON bookings (room_id, date, start_time, end_time)",
        ):
            conn.execute(text(idx_sql))

        if "clubs" in tables:
            conn.execute(
                text(
                    "UPDATE clubs SET category = 'cyberclub' "
                    "WHERE category IS NULL OR category = ''"
                )
            )
            conn.execute(
                text(
                    "UPDATE clubs SET category = 'football' "
                    "WHERE name LIKE '%Arena%' OR name LIKE '%поле%' OR name LIKE '%Camp%'"
                )
            )
            conn.execute(
                text(
                    "UPDATE clubs SET is_active = 1, subscription_ends_at = datetime('now', '+365 days') "
                    "WHERE subscription_ends_at IS NULL"
                )
            )
            conn.execute(
                text(
                    "UPDATE clubs SET moderation_status = 'approved' "
                    "WHERE moderation_status IS NULL OR moderation_status = ''"
                )
            )


ensure_schema()


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    bot = get_bot()
    if bot is None and settings.bot_configured():
        try:
            from backend.bot.app import build_bot

            bot = build_bot(settings)
            set_bot(bot)
        except ImportError:
            pass
    start_scheduler()
    yield
    stop_scheduler()
    if bot:
        await bot.session.close()


app = FastAPI(title="B2B Booking MVP API", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.include_router(clubs_router.router)
app.include_router(reviews_router.router)
app.include_router(admin_router.router)
app.include_router(bookings_router.router)
app.include_router(favorites_router.router)
app.include_router(tariffs_router.router)
app.include_router(addons_router.router)
app.include_router(auth_router.router)
app.include_router(subscriptions_router.router)
app.include_router(upload_router.router)
app.include_router(rooms_router.router)
app.include_router(superadmin_router.router)

_uploads_dir = ensure_upload_dir()
app.mount("/static/uploads", StaticFiles(directory=_uploads_dir), name="uploads")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def strip_api_prefix(request: Request, call_next):
    """Frontend calls /api/clubs — same origin when ngrok points to :8000."""
    path = request.url.path
    if path == "/api" or path.startswith("/api/"):
        request.scope["path"] = path[4:] if len(path) > 4 else "/"
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# --- Helpers ---

def generate_receipt_id(db: Session) -> str:
    chars = string.ascii_uppercase + string.digits
    while True:
        code = "#" + "".join(random.choices(chars, k=4))
        exists = db.query(Booking).filter(Booking.receipt_id == code).first()
        if not exists:
            return code

def parse_time_str(time_str: str) -> time:
    for fmt in ("%H:%M", "%H:%M:%S"):
        try:
            return datetime.strptime(time_str, fmt).time()
        except ValueError:
            continue
    raise HTTPException(status_code=400, detail=f"Invalid time format: {time_str}")

def time_to_decimal(t: time) -> float:
    return t.hour + t.minute / 60


# --- Telegram Webhook (legacy inline buttons from old admin messages) ---

@app.post("/telegram/webhook")
async def telegram_webhook(payload: dict, db: Session = Depends(get_db)):
    if "callback_query" not in payload:
        return {"status": "ignored"}

    cq = payload["callback_query"]
    data = cq.get("data", "")
    message = cq.get("message", {})
    chat_id = message.get("chat", {}).get("id")
    message_id = message.get("message_id")

    if not data or "_" not in data:
        return {"status": "ok"}

    action, booking_id_str = data.split("_", 1)
    booking = db.query(Booking).filter(Booking.id == int(booking_id_str)).first()
    if not booking:
        return {"status": "booking_not_found"}

    notify_client = False
    if action == "confirm":
        booking.status = "confirmed"
        status_text = "✅ Подтверждено"
        notify_client = True
    elif action == "cancel":
        booking.status = "cancelled"
        status_text = "❌ Отклонено"
    else:
        return {"status": "unknown_action"}

    db.commit()

    if notify_client:
        await notify_client_booking_confirmed(booking.id, db)

    settings = get_settings()
    bot_token = settings.telegram_bot_token
    start_str = booking.start_time.strftime("%H:%M")
    end_str = booking.end_time.strftime("%H:%M")
    booking_date = booking.date.strftime("%d.%m.%Y")
    payment_label = "💳 Карта" if booking.payment_method == "card" else "💵 Наличные"

    updated_text = (
        f"🔔 *Бронь {booking.receipt_id}* — {status_text}\n\n"
        f"🏢 {booking.room.club.name} / {booking.room.name}\n"
        f"👤 {booking.user.name} | 📞 {booking.user.phone or '—'}\n"
        f"📅 {booking_date}, {start_str}–{end_str}\n"
        f"💰 {payment_label}"
    )

    async with httpx.AsyncClient() as client:
        await client.post(
            f"https://api.telegram.org/bot{bot_token}/editMessageText",
            json={"chat_id": chat_id, "message_id": message_id, "text": updated_text, "parse_mode": "Markdown"}
        )

    return {"status": "ok", "booking_status": booking.status}


# --- Startup Seed ---

@app.on_event("startup")
def seed_data():
    db = next(get_db())
    if db.query(Club).count() == 0:
        ps5_cover = "https://images.unsplash.com/photo-1600861195091-690c92f1d2cc?q=80&w=500&auto=format&fit=crop"
        football_cover = "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=500&auto=format&fit=crop"
        sub_end = datetime.utcnow() + timedelta(days=365)
        club1 = Club(
            name="Cyber Arena PS5",
            description="Премиальный PS5 клуб с 4K экранами, кожаными диванами и библиотекой топовых игр.",
            address="Душанбе, пр. Рудаки, 45",
            map_url="https://yandex.ru/maps/?text=Душанбе%20пр.%20Рудаки%2045",
            category="cyberclub",
            photo=ps5_cover,
            photos=dump_photos([ps5_cover]),
            open_time=time(10, 0),
            close_time=time(23, 0),
            is_active=True,
            subscription_ends_at=sub_end,
        )
        club2 = Club(
            name="Camp Nou Arena",
            description="Современные мини-футбольные поля с искусственным газоном, освещением и раздевалками.",
            address="Душанбе, ул. Каратегинская, 12",
            map_url="https://yandex.ru/maps/?text=Душанбе%20ул.%20Каратегинская%2012",
            category="football",
            photo=football_cover,
            photos=dump_photos([football_cover]),
            open_time=time(8, 0),
            close_time=time(22, 0),
            is_active=True,
            subscription_ends_at=sub_end,
        )
        db.add_all([club1, club2])
        db.commit()
        db.refresh(club1)
        db.refresh(club2)

        rooms = [
            Room(club_id=club1.id, name="VIP Room 1 (PS5 Pro)", price_per_hour=50.0, max_capacity=2),
            Room(club_id=club1.id, name="VIP Room 2 (PS5 Pro)", price_per_hour=50.0, max_capacity=2),
            Room(club_id=club1.id, name="Общий зал (PS5 Slim)", price_per_hour=30.0, max_capacity=4),
            Room(club_id=club2.id, name="Крытое поле A", price_per_hour=120.0, max_capacity=10),
            Room(club_id=club2.id, name="Открытое поле B", price_per_hour=100.0, max_capacity=12),
        ]
        db.add_all(rooms)
        db.commit()
        print("[OK] Seed data created.")

    _ensure_default_tariffs(db)
    db.close()


def _ensure_default_tariffs(db: Session) -> None:
    from backend.models import Room as RoomModel

    for room in db.query(RoomModel).all():
        if db.query(Tariff).filter(Tariff.room_id == room.id).count() > 0:
            continue
        db.add(
            Tariff(
                room_id=room.id,
                name="Почасовой",
                price=float(room.price_per_hour),
                duration_hours=1,
                tariff_type="hourly",
                is_active=True,
            )
        )
        db.add(
            Tariff(
                room_id=room.id,
                name="Пакет День",
                price=float(room.price_per_hour) * 8,
                duration_hours=8,
                tariff_type="fixed_pass",
                pass_start_time=time(9, 0),
                pass_end_time=time(17, 0),
                is_active=True,
            )
        )
        db.add(
            Tariff(
                room_id=room.id,
                name="Пакет Ночь",
                price=float(room.price_per_hour) * 10,
                duration_hours=10,
                tariff_type="fixed_pass",
                pass_start_time=time(22, 0),
                pass_end_time=time(8, 0),
                ends_next_day=True,
                is_active=True,
            )
        )
    db.commit()


# --- API Routes ---

@app.get("/health")
def health():
    return {"message": "B2B Booking MVP API", "status": "ok"}


def _user_response(user: User) -> schemas.UserResponse:
    data = schemas.UserResponse.model_validate(user)
    return data.model_copy(update={"cash_allowed": cash_allowed(user)})


# Users
@app.get("/users/{telegram_id}", response_model=schemas.UserResponse)
def get_user(
    telegram_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, telegram_id)
    user = current_user
    _apply_platform_roles(user)
    db.commit()
    db.refresh(user)
    return _user_response(user)

def _apply_platform_roles(user: User) -> None:
    settings = get_settings()
    if user.telegram_id in settings.superadmin_id_set:
        user.role = "superadmin"
    elif user.telegram_id in settings.admin_id_set and user.role not in ("superadmin",):
        user.role = "admin"


@app.post("/users/", response_model=schemas.UserResponse)
def create_or_update_user(
    user_data: schemas.UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, user_data.telegram_id)
    user = db.query(User).filter(User.telegram_id == user_data.telegram_id).first()
    if user:
        user.name = user_data.name
        if user_data.username is not None:
            user.username = user_data.username
        if user_data.phone:
            user.phone = user_data.phone
        _apply_platform_roles(user)
    else:
        user = User(**user_data.model_dump())
        _apply_platform_roles(user)
        db.add(user)
    db.commit()
    db.refresh(user)
    return _user_response(user)

class AdminBootstrap(BaseModel):
    secret: str
    telegram_id: int
    name: str
    phone: Optional[str] = None

@app.post("/admin/bootstrap", response_model=schemas.UserResponse)
def bootstrap_admin(body: AdminBootstrap, db: Session = Depends(get_db)):
    settings = get_settings()
    if not settings.bootstrap_secret or body.secret != settings.bootstrap_secret:
        raise HTTPException(status_code=403, detail="Invalid bootstrap secret")
    user = db.query(User).filter(User.telegram_id == body.telegram_id).first()
    if user:
        user.role = "superadmin"
        user.name = body.name
        if body.phone:
            user.phone = body.phone
    else:
        user = User(telegram_id=body.telegram_id, name=body.name, phone=body.phone, role="superadmin")
        db.add(user)
    db.commit()
    db.refresh(user)
    return user

@app.post("/users/{telegram_id}/role", response_model=schemas.UserResponse)
def update_user_role(
    telegram_id: int,
    body: schemas.UserRoleUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_superadmin),
):
    user = db.query(User).filter(User.telegram_id == telegram_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if body.role not in ("client", "admin", "superadmin"):
        raise HTTPException(status_code=400, detail="Role must be client, admin, or superadmin")
    user.role = body.role
    db.commit()
    db.refresh(user)
    return user

@app.get("/users/{telegram_id}/bookings", response_model=List[schemas.BookingResponse])
def get_user_bookings(
    telegram_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assert_telegram_identity(current_user, telegram_id)
    user = current_user
    rows = (
        db.query(Booking)
        .options(
            joinedload(Booking.room).joinedload(Room.club),
            joinedload(Booking.tariff),
            joinedload(Booking.addons),
            joinedload(Booking.participants).joinedload(MatchParticipant.user),
        )
        .filter(Booking.user_id == user.id)
        .order_by(Booking.date.desc(), Booking.start_time.desc())
        .all()
    )
    return [enrich_booking(b) for b in rows]


# Room bookings
@app.get("/rooms/{room_id}/bookings", response_model=List[schemas.BookingResponse])
def get_room_bookings(room_id: int, date_str: str, db: Session = Depends(get_db)):
    try:
        target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Use YYYY-MM-DD")
    return db.query(Booking).filter(
        and_(Booking.room_id == room_id, Booking.date == target_date, Booking.status != "cancelled")
    ).all()


# React build (ngrok -> :8000 serves API + Web App)
_FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
_SPA_API_PREFIXES = frozenset({
    "clubs", "users", "bookings", "rooms", "auth", "admin", "reviews",
    "favorites", "tariffs", "addons", "subscriptions", "telegram", "health", "superadmin",
})


def _register_spa(app: FastAPI) -> None:
    if not _FRONTEND_DIST.is_dir():
        return

    assets_dir = _FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="frontend-assets")

    favicon_ico = _FRONTEND_DIST / "favicon.ico"
    favicon_32 = _FRONTEND_DIST / "favicon-32x32.png"

    @app.get("/favicon.ico", include_in_schema=False)
    def spa_favicon_ico():
        if favicon_ico.is_file():
            return FileResponse(favicon_ico)
        raise HTTPException(status_code=404)

    @app.get("/favicon.svg", include_in_schema=False)
    def spa_favicon():
        if favicon_32.is_file():
            return FileResponse(favicon_32, media_type="image/png")
        if favicon_ico.is_file():
            return FileResponse(favicon_ico)
        raise HTTPException(status_code=404)

    @app.get("/{spa_path:path}", include_in_schema=False)
    def spa_fallback(spa_path: str = ""):
        first = spa_path.split("/", 1)[0] if spa_path else ""
        if first in _SPA_API_PREFIXES:
            raise HTTPException(status_code=404)
        candidate = _FRONTEND_DIST / spa_path
        if spa_path and candidate.is_file():
            return FileResponse(candidate)
        index = _FRONTEND_DIST / "index.html"
        if not index.is_file():
            raise HTTPException(status_code=404, detail="Frontend build missing")
        return FileResponse(index)


_register_spa(app)
