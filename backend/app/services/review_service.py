from datetime import date
from typing import List

from fastapi import HTTPException, status
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.booking import Booking
from app.models.listing import Listing
from app.models.review_wishlist import Review
from app.models.user import User
from app.schemas.listing import ReviewCreate, ReviewOut


def get_listing_reviews(db: Session, listing_id: int) -> List[ReviewOut]:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    reviews = list(
        db.scalars(
            select(Review)
            .options(selectinload(Review.user))
            .where(Review.listing_id == listing_id)
            .order_by(Review.created_at.desc(), Review.id.desc())
        ).all()
    )
    return [ReviewOut.model_validate(r) for r in reviews]


def recompute_listing_rating(db: Session, listing: Listing) -> None:
    ratings = list(
        db.scalars(select(Review.rating).where(Review.listing_id == listing.id)).all()
    )
    if ratings:
        listing.review_count = len(ratings)
        listing.rating_avg = round(sum(ratings) / len(ratings), 2)
    else:
        listing.review_count = 0
        listing.rating_avg = 0.0
    db.add(listing)


def create_review(
    db: Session, listing_id: int, user: User, payload: ReviewCreate
) -> ReviewOut:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    today = date.today()
    completed_booking = db.scalar(
        select(Booking).where(
            and_(
                Booking.listing_id == listing_id,
                Booking.guest_id == user.id,
                or_(
                    Booking.status == "completed",
                    and_(Booking.status == "confirmed", Booking.check_out <= today),
                ),
            )
        ).order_by(Booking.check_out.desc())
    )
    if not completed_booking:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only leave a review after completing a stay at this listing.",
        )

    booking_id = payload.booking_id or completed_booking.id
    existing = db.scalar(
        select(Review).where(
            and_(
                Review.listing_id == listing_id,
                Review.user_id == user.id,
                Review.booking_id == booking_id,
            )
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already reviewed this stay.",
        )

    r_val = float(payload.rating)
    review = Review(
        listing_id=listing_id,
        user_id=user.id,
        booking_id=booking_id,
        rating=payload.rating,
        cleanliness=payload.cleanliness or r_val,
        accuracy=payload.accuracy or r_val,
        checkin=payload.checkin or r_val,
        communication=payload.communication or r_val,
        location=payload.location or r_val,
        value=payload.value or r_val,
        comment=payload.comment.strip(),
    )
    db.add(review)
    db.flush()

    recompute_listing_rating(db, listing)
    db.commit()

    review_loaded = db.scalar(
        select(Review).options(selectinload(Review.user)).where(Review.id == review.id)
    )
    return ReviewOut.model_validate(review_loaded)
