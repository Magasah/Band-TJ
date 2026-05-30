from sqlalchemy.orm import Session

from backend.models import (
    Addon,
    Booking,
    Club,
    Favorite,
    MatchParticipant,
    Review,
    Room,
    Tariff,
    booking_addons,
)


def delete_club_cascade(db: Session, club_id: int) -> bool:
    """
    Remove a club and all dependent rows (rooms, tariffs, bookings, reviews, etc.).
    Returns False if club not found.
    """
    club = db.query(Club).filter(Club.id == club_id).first()
    if not club:
        return False

    room_ids = [r.id for r in db.query(Room.id).filter(Room.club_id == club_id).all()]
    booking_ids: list[int] = []
    if room_ids:
        booking_ids = [
            b.id
            for b in db.query(Booking.id).filter(Booking.room_id.in_(room_ids)).all()
        ]

    if booking_ids:
        db.query(Review).filter(Review.booking_id.in_(booking_ids)).delete(
            synchronize_session=False
        )
        db.query(MatchParticipant).filter(
            MatchParticipant.booking_id.in_(booking_ids)
        ).delete(synchronize_session=False)
        db.execute(
            booking_addons.delete().where(booking_addons.c.booking_id.in_(booking_ids))
        )
        db.query(Booking).filter(Booking.id.in_(booking_ids)).delete(synchronize_session=False)

    db.query(Review).filter(Review.club_id == club_id).delete(synchronize_session=False)

    if room_ids:
        db.query(Tariff).filter(Tariff.room_id.in_(room_ids)).delete(synchronize_session=False)
        db.query(Room).filter(Room.id.in_(room_ids)).delete(synchronize_session=False)

    db.query(Addon).filter(Addon.club_id == club_id).delete(synchronize_session=False)
    db.query(Favorite).filter(Favorite.club_id == club_id).delete(synchronize_session=False)
    db.query(Club).filter(Club.id == club_id).delete(synchronize_session=False)
    db.commit()
    return True
