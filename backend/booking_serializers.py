from backend.models import Booking


def spots_left(booking: Booking) -> int:
    if not booking.is_open_match:
        return 0
    joined = len(booking.participants or [])
    return max(0, int(booking.missing_players or 0) - joined)


def enrich_booking(booking: Booking) -> Booking:
    booking.spots_left = spots_left(booking)  # type: ignore[attr-defined]
    return booking
