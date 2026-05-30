from datetime import datetime, time

from sqlalchemy import (
    Column,
    Integer,
    String,
    BigInteger,
    ForeignKey,
    Date,
    DateTime,
    Time,
    Float,
    Boolean,
    Index,
    Text,
    UniqueConstraint,
    Table,
)
from sqlalchemy.orm import relationship

from backend.database import Base

booking_addons = Table(
    "booking_addons",
    Base.metadata,
    Column("booking_id", Integer, ForeignKey("bookings.id", ondelete="CASCADE"), primary_key=True),
    Column("addon_id", Integer, ForeignKey("addons.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    telegram_id = Column(BigInteger, unique=True, index=True, nullable=False)
    username = Column(String, nullable=True, index=True)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    avatar_url = Column(String, nullable=True)
    role = Column(String, default="client", nullable=False)
    reliability_score = Column(Integer, default=100, nullable=False)
    no_show_count = Column(Integer, default=0, nullable=False)

    bookings = relationship("Booking", back_populates="user")
    reviews = relationship("Review", back_populates="user")
    owned_clubs = relationship("Club", back_populates="owner")
    favorites = relationship("Favorite", back_populates="user", cascade="all, delete-orphan")
    match_participations = relationship("MatchParticipant", back_populates="user")


class Club(Base):
    __tablename__ = "clubs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    address = Column(String, nullable=False)
    map_url = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    instagram_url = Column(String, nullable=True)
    category = Column(String, default="cyberclub", nullable=False, index=True)
    photo = Column(String, nullable=True)
    photos = Column(Text, nullable=True)
    open_time = Column(Time, default=time(9, 0), nullable=False)
    close_time = Column(Time, default=time(22, 0), nullable=False)
    is_active = Column(Boolean, default=False, nullable=False)
    subscription_ends_at = Column(DateTime, nullable=True)
    subscription_warning_sent = Column(Boolean, default=False, nullable=False)
    is_trial = Column(Boolean, default=False, nullable=False)
    moderation_status = Column(String, default="pending", nullable=False, index=True)

    owner = relationship("User", back_populates="owned_clubs")
    rooms = relationship("Room", back_populates="club", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="club", cascade="all, delete-orphan")
    favorited_by = relationship("Favorite", back_populates="club", cascade="all, delete-orphan")
    addons = relationship("Addon", back_populates="club", cascade="all, delete-orphan")


class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    club_id = Column(Integer, ForeignKey("clubs.id"), nullable=False)
    name = Column(String, nullable=False)
    price_per_hour = Column(Float, nullable=False)
    max_capacity = Column(Integer, default=1, nullable=False)
    amenities = Column(Text, nullable=True)

    club = relationship("Club", back_populates="rooms")
    bookings = relationship("Booking", back_populates="room", cascade="all, delete-orphan")
    tariffs = relationship("Tariff", back_populates="room", cascade="all, delete-orphan")


class Tariff(Base):
    __tablename__ = "tariffs"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    duration_hours = Column(Integer, default=1, nullable=False)
    tariff_type = Column(String, default="hourly", nullable=False)
    pass_start_time = Column(Time, nullable=True)
    pass_end_time = Column(Time, nullable=True)
    ends_next_day = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    room = relationship("Room", back_populates="tariffs")
    bookings = relationship("Booking", back_populates="tariff")


class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        Index("ix_bookings_room_date", "room_id", "date"),
        Index("ix_bookings_room_date_status", "room_id", "date", "status"),
        Index("ix_bookings_overlap", "room_id", "date", "start_time", "end_time"),
        Index("ix_bookings_reminder", "reminder_sent", "status", "date"),
    )

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    tariff_id = Column(Integer, ForeignKey("tariffs.id"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    total_price = Column(Float, nullable=False, default=0)
    ends_next_day = Column(Boolean, default=False, nullable=False)
    date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    status = Column(String, default="pending", nullable=False)
    payment_method = Column(String, default="cash", nullable=False)
    receipt_id = Column(String, unique=True, index=True, nullable=False)
    guests_count = Column(Integer, default=1, nullable=False)
    attendance_status = Column(String, default="pending", nullable=False)
    reminder_sent = Column(Boolean, default=False, nullable=False)
    is_open_match = Column(Boolean, default=False, nullable=False)
    missing_players = Column(Integer, default=0, nullable=False)
    price_per_player = Column(Float, nullable=True)

    room = relationship("Room", back_populates="bookings")
    tariff = relationship("Tariff", back_populates="bookings")
    user = relationship("User", back_populates="bookings")
    review = relationship("Review", back_populates="booking", uselist=False)
    addons = relationship("Addon", secondary=booking_addons, backref="bookings")
    participants = relationship(
        "MatchParticipant",
        back_populates="booking",
        cascade="all, delete-orphan",
    )


class Addon(Base):
    __tablename__ = "addons"

    id = Column(Integer, primary_key=True, index=True)
    club_id = Column(Integer, ForeignKey("clubs.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    price = Column(Float, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    club = relationship("Club", back_populates="addons")


class MatchParticipant(Base):
    __tablename__ = "match_participants"
    __table_args__ = (UniqueConstraint("booking_id", "user_id", name="uq_match_participant"),)

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    booking = relationship("Booking", back_populates="participants")
    user = relationship("User", back_populates="match_participations")


class Favorite(Base):
    __tablename__ = "favorites"
    __table_args__ = (UniqueConstraint("user_id", "club_id", name="uq_favorites_user_club"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    club_id = Column(Integer, ForeignKey("clubs.id"), nullable=False, index=True)

    user = relationship("User", back_populates="favorites")
    club = relationship("Club", back_populates="favorited_by")


class Review(Base):
    __tablename__ = "reviews"
    __table_args__ = (
        UniqueConstraint("booking_id", name="uq_reviews_booking"),
        Index("ix_reviews_club_id", "club_id"),
    )

    id = Column(Integer, primary_key=True, index=True)
    club_id = Column(Integer, ForeignKey("clubs.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False)
    rating = Column(Integer, nullable=False)
    comment = Column(String, nullable=True)

    club = relationship("Club", back_populates="reviews")
    user = relationship("User", back_populates="reviews")
    booking = relationship("Booking", back_populates="review")
