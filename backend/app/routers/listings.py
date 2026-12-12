from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_optional_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.listing import (
    AmenityOut,
    AvailabilityResponse,
    ListingCreate,
    ListingDetailOut,
    ListingListResponse,
    ListingUpdate,
    ReviewCreate,
    ReviewOut,
)
from app.services import listing_service, review_service

router = APIRouter(tags=["Listings"])


@router.get("/amenities", response_model=List[AmenityOut])
def get_amenities(db: Session = Depends(get_db)) -> List[AmenityOut]:
    return listing_service.list_amenities(db)


@router.get("/listings", response_model=ListingListResponse)
def get_listings(
    location: Optional[str] = Query(default=None),
    check_in: Optional[date] = Query(default=None),
    check_out: Optional[date] = Query(default=None),
    guests: Optional[int] = Query(default=None, ge=1),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    property_type: Optional[str] = Query(default=None),
    place_type: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    amenities: Optional[str] = Query(default=None),
    bedrooms: Optional[int] = Query(default=None, ge=0),
    beds: Optional[int] = Query(default=None, ge=0),
    bathrooms: Optional[float] = Query(default=None, ge=0),
    superhost_only: Optional[bool] = Query(default=None),
    sort: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
) -> ListingListResponse:
    return listing_service.search_listings(
        db,
        location=location,
        check_in=check_in,
        check_out=check_out,
        guests=guests,
        min_price=min_price,
        max_price=max_price,
        property_type=property_type,
        place_type=place_type,
        category=category,
        amenities=amenities,
        bedrooms=bedrooms,
        beds=beds,
        bathrooms=bathrooms,
        superhost_only=superhost_only,
        sort=sort,
        page=page,
        page_size=page_size,
        current_user_id=current_user.id if current_user else None,
    )


@router.get("/listings/{listing_id}", response_model=ListingDetailOut)
def get_listing(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
) -> ListingDetailOut:
    return listing_service.get_listing_detail(
        db, listing_id, current_user_id=current_user.id if current_user else None
    )


@router.get("/listings/{listing_id}/availability", response_model=AvailabilityResponse)
def get_listing_availability(
    listing_id: int,
    db: Session = Depends(get_db),
) -> AvailabilityResponse:
    return listing_service.get_listing_availability(db, listing_id)


@router.get("/listings/{listing_id}/reviews", response_model=List[ReviewOut])
def get_listing_reviews(
    listing_id: int,
    db: Session = Depends(get_db),
) -> List[ReviewOut]:
    return review_service.get_listing_reviews(db, listing_id)


@router.post(
    "/listings/{listing_id}/reviews",
    response_model=ReviewOut,
    status_code=status.HTTP_201_CREATED,
)
def create_listing_review(
    listing_id: int,
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReviewOut:
    return review_service.create_review(db, listing_id, current_user, payload)


@router.post(
    "/listings",
    response_model=ListingDetailOut,
    status_code=status.HTTP_201_CREATED,
)
def create_listing(
    payload: ListingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ListingDetailOut:
    return listing_service.create_listing(db, current_user, payload)


@router.put("/listings/{listing_id}", response_model=ListingDetailOut)
def update_listing(
    listing_id: int,
    payload: ListingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ListingDetailOut:
    return listing_service.update_listing(db, listing_id, current_user, payload)


@router.delete("/listings/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_listing(
    listing_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    listing_service.delete_listing(db, listing_id, current_user)
