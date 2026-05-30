from datetime import datetime, timezone

from backend.models import Club


from backend.moderation import MODERATION_APPROVED


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def club_visible_to_public(club: Club, now: datetime | None = None) -> bool:
    now = now or _utcnow()
    if getattr(club, "moderation_status", MODERATION_APPROVED) != MODERATION_APPROVED:
        return False
    if not club.is_active:
        return False
    if club.subscription_ends_at is None:
        return False
    ends = club.subscription_ends_at
    if ends.tzinfo is not None:
        ends = ends.replace(tzinfo=None)
    return ends >= now
