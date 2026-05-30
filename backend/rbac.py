from backend.models import Club, User

ROLES = frozenset({"client", "admin", "superadmin"})
CLUB_CATEGORIES = frozenset({"cyberclub", "football"})


def is_superadmin(user: User) -> bool:
    return user.role == "superadmin"


def is_club_admin(user: User) -> bool:
    return user.role == "admin"


def is_staff(user: User) -> bool:
    return user.role in ("admin", "superadmin")


def can_manage_club(user: User, club: Club) -> bool:
    if is_superadmin(user):
        return True
    return is_club_admin(user) and club.owner_id == user.id


def clubs_query_for_user(db, user: User):
    q = db.query(Club)
    if is_superadmin(user):
        return q
    if is_club_admin(user):
        return q.filter(Club.owner_id == user.id)
    return q.filter(False)
