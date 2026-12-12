from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.listing import ListingCardOut
from app.schemas.wishlist import WishlistStatusOut
from app.services import wishlist_service

router = APIRouter(prefix="/wishlist", tags=["Wishlist"])


@router.get("", response_model=List[ListingCardOut])
def get_wishlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[ListingCardOut]:
    return wishlist_service.get_wishlist(db, current_user)


@router.post("/{listing_id}", response_model=WishlistStatusOut)
def add_to_wishlist(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WishlistStatusOut:
    return wishlist_service.add_to_wishlist(db, current_user, listing_id)


@router.delete("/{listing_id}", response_model=WishlistStatusOut)
def remove_from_wishlist(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WishlistStatusOut:
    return wishlist_service.remove_from_wishlist(db, current_user, listing_id)
