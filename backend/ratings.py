from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.models import Review


def club_rating_map(db: Session, club_ids: list[int]) -> dict[int, dict]:
    if not club_ids:
        return {}
    rows = (
        db.query(
            Review.club_id,
            func.avg(Review.rating).label("avg_rating"),
            func.count(Review.id).label("review_count"),
        )
        .filter(Review.club_id.in_(club_ids))
        .group_by(Review.club_id)
        .all()
    )
    return {
        row.club_id: {
            "avg_rating": round(float(row.avg_rating or 0), 2),
            "review_count": int(row.review_count or 0),
        }
        for row in rows
    }
