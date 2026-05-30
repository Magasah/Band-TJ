from datetime import datetime, timedelta, timezone

from backend.models import Club

ALLOWED_MONTHS = frozenset({1, 3, 6, 12})
TRIAL_DAYS = 7


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _naive(dt: datetime) -> datetime:
    if dt.tzinfo is not None:
        return dt.replace(tzinfo=None)
    return dt


def subscription_days_left(club: Club, now: datetime | None = None) -> int:
    now = now or _utcnow()
    if not club.subscription_ends_at:
        return 0
    ends = _naive(club.subscription_ends_at)
    delta = ends - now
    return max(0, delta.days + (1 if delta.seconds > 0 else 0))


def start_trial_period(club: Club, days: int = TRIAL_DAYS) -> datetime:
    now = _utcnow()
    current_end = _naive(club.subscription_ends_at) if club.subscription_ends_at else None
    base = current_end if current_end and current_end > now else now
    new_end = base + timedelta(days=days)
    club.subscription_ends_at = new_end
    club.is_active = True
    club.is_trial = True
    club.subscription_warning_sent = False
    return new_end


def extend_subscription(club: Club, months: int) -> datetime:
    if months not in ALLOWED_MONTHS:
        raise ValueError(f"months must be one of {sorted(ALLOWED_MONTHS)}")
    now = _utcnow()
    current_end = _naive(club.subscription_ends_at) if club.subscription_ends_at else None
    base = current_end if current_end and current_end > now else now
    new_end = base + timedelta(days=30 * months)
    club.subscription_ends_at = new_end
    club.is_active = True
    club.is_trial = False
    club.subscription_warning_sent = False
    return new_end


def deactivate_club(club: Club) -> None:
    club.is_active = False
