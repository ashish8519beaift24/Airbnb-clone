from typing import List

from fastapi import HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.orm import Session, selectinload

from app.models.listing import Listing
from app.models.review_wishlist import Wishlist
from app.models.user import User
from app.schemas.listing import ListingCardOut
from app.schemas.wishlist import WishlistStatusOut
from app.services.listing_service import serialize_listing_card


def get_wishlist(db: Session, user: User) -> List[ListingCardOut]:
    stmt = (
        select(Wishlist)
        .options(
            selectinload(Wishlist.listing).selectinload(Listing.images),
            selectinload(Wishlist.listing).selectinload(Listing.host),
        )
        .where(Wishlist.user_id == user.id)
        .order_by(Wishlist.created_at.desc(), Wishlist.id.desc())
    )
    entries = list(db.scalars(stmt).all())
    wishlisted_ids = {w.listing_id for w in entries}
    return [serialize_listing_card(w.listing, wishlisted_ids) for w in entries if w.listing]


def add_to_wishlist(db: Session, user: User, listing_id: int) -> WishlistStatusOut:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    existing = db.scalar(
        select(Wishlist).where(
            and_(Wishlist.user_id == user.id, Wishlist.listing_id == listing_id)
        )
    )
    if not existing:
        db.add(Wishlist(user_id=user.id, listing_id=listing_id))
        db.commit()

    return WishlistStatusOut(listing_id=listing_id, wishlisted=True)


def remove_from_wishlist(db: Session, user: User, listing_id: int) -> WishlistStatusOut:
    existing = db.scalar(
        select(Wishlist).where(
            and_(Wishlist.user_id == user.id, Wishlist.listing_id == listing_id)
        )
    )
    if existing:
        db.delete(existing)
        db.commit()

    return WishlistStatusOut(listing_id=listing_id, wishlisted=False)
