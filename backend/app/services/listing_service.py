from datetime import date
from typing import List, Optional, Set, Tuple

from fastapi import HTTPException, status
from sqlalchemy import and_, exists, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.booking import Booking
from app.models.listing import Amenity, Listing, ListingImage, listing_amenities
from app.models.review_wishlist import Review, Wishlist
from app.models.user import User
from app.schemas.listing import (
    AmenityOut,
    AvailabilityResponse,
    BookedRange,
    ListingCardOut,
    ListingCreate,
    ListingDetailOut,
    ListingImageOut,
    ListingListResponse,
    ListingUpdate,
    RatingBreakdown,
)


def _wishlisted_ids_for_user(db: Session, user_id: Optional[int]) -> Set[int]:
    if not user_id:
        return set()
    rows = db.scalars(select(Wishlist.listing_id).where(Wishlist.user_id == user_id)).all()
    return set(rows)


def serialize_listing_card(listing: Listing, wishlisted_ids: Set[int]) -> ListingCardOut:
    is_guest_favorite = listing.rating_avg >= 4.85 and listing.review_count >= 5
    return ListingCardOut(
        id=listing.id,
        host_id=listing.host_id,
        title=listing.title,
        property_type=listing.property_type,
        place_type=listing.place_type,
        category=listing.category,
        price_per_night=listing.price_per_night,
        cleaning_fee=listing.cleaning_fee,
        service_fee_pct=listing.service_fee_pct,
        city=listing.city,
        state=listing.state,
        country=listing.country,
        latitude=listing.latitude,
        longitude=listing.longitude,
        max_guests=listing.max_guests,
        bedrooms=listing.bedrooms,
        beds=listing.beds,
        bathrooms=listing.bathrooms,
        rating_avg=round(listing.rating_avg, 2),
        review_count=listing.review_count,
        is_superhost=listing.is_superhost,
        is_guest_favorite=is_guest_favorite,
        host_name=listing.host.name if listing.host else "",
        images=[ListingImageOut.model_validate(img) for img in listing.images],
        is_wishlisted=listing.id in wishlisted_ids,
    )


def list_amenities(db: Session) -> List[AmenityOut]:
    amenities = db.scalars(select(Amenity).order_by(Amenity.id)).all()
    return [AmenityOut.model_validate(a) for a in amenities]


def search_listings(
    db: Session,
    *,
    location: Optional[str] = None,
    check_in: Optional[date] = None,
    check_out: Optional[date] = None,
    guests: Optional[int] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    property_type: Optional[str] = None,
    place_type: Optional[str] = None,
    category: Optional[str] = None,
    amenities: Optional[str] = None,
    bedrooms: Optional[int] = None,
    beds: Optional[int] = None,
    bathrooms: Optional[float] = None,
    superhost_only: Optional[bool] = None,
    sort: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
    current_user_id: Optional[int] = None,
) -> ListingListResponse:
    if (check_in and not check_out) or (check_out and not check_in):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both check_in and check_out must be provided together.",
        )
    if check_in and check_out and check_out <= check_in:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="check_out must be after check_in.",
        )

    stmt = (
        select(Listing)
        .options(selectinload(Listing.images), selectinload(Listing.host))
    )

    filters = []
    if location and location.strip():
        loc = f"%{location.strip()}%"
        filters.append(
            or_(
                Listing.city.ilike(loc),
                Listing.state.ilike(loc),
                Listing.country.ilike(loc),
                Listing.title.ilike(loc),
                Listing.address.ilike(loc),
            )
        )

    if guests is not None and guests > 0:
        filters.append(Listing.max_guests >= guests)

    if min_price is not None:
        filters.append(Listing.price_per_night >= min_price)

    if max_price is not None:
        filters.append(Listing.price_per_night <= max_price)

    if property_type and property_type.strip():
        pt_list = [p.strip() for p in property_type.split(",") if p.strip()]
        if len(pt_list) == 1:
            filters.append(Listing.property_type.ilike(pt_list[0]))
        elif pt_list:
            filters.append(Listing.property_type.in_(pt_list))

    if place_type and place_type.strip() and place_type.lower() != "any":
        filters.append(Listing.place_type.ilike(place_type.strip()))

    if category and category.strip() and category.lower() != "all":
        filters.append(Listing.category.ilike(category.strip()))

    if bedrooms is not None and bedrooms > 0:
        filters.append(Listing.bedrooms >= bedrooms)

    if beds is not None and beds > 0:
        filters.append(Listing.beds >= beds)

    if bathrooms is not None and bathrooms > 0:
        filters.append(Listing.bathrooms >= bathrooms)

    if superhost_only:
        filters.append(Listing.is_superhost.is_(True))

    if check_in and check_out:
        overlapping = exists(
            select(Booking.id).where(
                and_(
                    Booking.listing_id == Listing.id,
                    Booking.status == "confirmed",
                    Booking.check_in < check_out,
                    Booking.check_out > check_in,
                )
            )
        )
        filters.append(~overlapping)

    if amenities and amenities.strip():
        amenity_tokens = [a.strip() for a in amenities.split(",") if a.strip()]
        for token in amenity_tokens:
            if token.isdigit():
                sub = exists(
                    select(listing_amenities.c.listing_id).where(
                        and_(
                            listing_amenities.c.listing_id == Listing.id,
                            listing_amenities.c.amenity_id == int(token),
                        )
                    )
                )
            else:
                sub = exists(
                    select(listing_amenities.c.listing_id)
                    .join(Amenity, Amenity.id == listing_amenities.c.amenity_id)
                    .where(
                        and_(
                            listing_amenities.c.listing_id == Listing.id,
                            or_(
                                Amenity.name.ilike(token),
                                Amenity.icon_key.ilike(token),
                            ),
                        )
                    )
                )
            filters.append(sub)

    if filters:
        stmt = stmt.where(and_(*filters))

    count_stmt = select(func.count(Listing.id))
    if filters:
        count_stmt = count_stmt.where(and_(*filters))
    total = db.scalar(count_stmt) or 0

    if sort == "price_asc":
        stmt = stmt.order_by(Listing.price_per_night.asc(), Listing.id.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Listing.price_per_night.desc(), Listing.id.asc())
    elif sort == "rating":
        stmt = stmt.order_by(Listing.rating_avg.desc(), Listing.review_count.desc(), Listing.id.asc())
    elif sort == "newest":
        stmt = stmt.order_by(Listing.created_at.desc(), Listing.id.desc())
    else:
        stmt = stmt.order_by(Listing.is_superhost.desc(), Listing.rating_avg.desc(), Listing.id.asc())

    offset = (page - 1) * page_size
    listings = list(db.scalars(stmt.offset(offset).limit(page_size)).all())

    wishlisted_ids = _wishlisted_ids_for_user(db, current_user_id)
    items = [serialize_listing_card(listing, wishlisted_ids) for listing in listings]
    has_more = (offset + len(items)) < total

    return ListingListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        has_more=has_more,
    )


def get_listing_detail(
    db: Session, listing_id: int, current_user_id: Optional[int] = None
) -> ListingDetailOut:
    stmt = (
        select(Listing)
        .options(
            selectinload(Listing.images),
            selectinload(Listing.amenities),
            selectinload(Listing.host),
            selectinload(Listing.reviews),
        )
        .where(Listing.id == listing_id)
    )
    listing = db.scalar(stmt)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    reviews = listing.reviews
    if reviews:
        n = len(reviews)
        breakdown = RatingBreakdown(
            cleanliness=round(sum(r.cleanliness for r in reviews) / n, 2),
            accuracy=round(sum(r.accuracy for r in reviews) / n, 2),
            checkin=round(sum(r.checkin for r in reviews) / n, 2),
            communication=round(sum(r.communication for r in reviews) / n, 2),
            location=round(sum(r.location for r in reviews) / n, 2),
            value=round(sum(r.value for r in reviews) / n, 2),
        )
    else:
        breakdown = RatingBreakdown(
            cleanliness=5.0, accuracy=5.0, checkin=5.0, communication=5.0, location=5.0, value=5.0
        )

    wishlisted_ids = _wishlisted_ids_for_user(db, current_user_id)
    is_guest_favorite = listing.rating_avg >= 4.85 and listing.review_count >= 5

    return ListingDetailOut(
        id=listing.id,
        host_id=listing.host_id,
        title=listing.title,
        description=listing.description,
        property_type=listing.property_type,
        place_type=listing.place_type,
        category=listing.category,
        price_per_night=listing.price_per_night,
        cleaning_fee=listing.cleaning_fee,
        service_fee_pct=listing.service_fee_pct,
        city=listing.city,
        state=listing.state,
        country=listing.country,
        address=listing.address,
        latitude=listing.latitude,
        longitude=listing.longitude,
        max_guests=listing.max_guests,
        bedrooms=listing.bedrooms,
        beds=listing.beds,
        bathrooms=listing.bathrooms,
        rating_avg=round(listing.rating_avg, 2),
        review_count=listing.review_count,
        is_superhost=listing.is_superhost,
        is_guest_favorite=is_guest_favorite,
        created_at=listing.created_at,
        updated_at=listing.updated_at,
        host=listing.host,
        images=[ListingImageOut.model_validate(img) for img in listing.images],
        amenities=[AmenityOut.model_validate(am) for am in listing.amenities],
        rating_breakdown=breakdown,
        is_wishlisted=listing.id in wishlisted_ids,
    )


def get_listing_availability(db: Session, listing_id: int) -> AvailabilityResponse:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    bookings = db.scalars(
        select(Booking)
        .where(
            and_(
                Booking.listing_id == listing_id,
                Booking.status == "confirmed",
                Booking.check_out >= date.today(),
            )
        )
        .order_by(Booking.check_in.asc())
    ).all()

    return AvailabilityResponse(
        listing_id=listing_id,
        booked_ranges=[BookedRange(check_in=b.check_in, check_out=b.check_out) for b in bookings],
    )


def create_listing(db: Session, host: User, payload: ListingCreate) -> ListingDetailOut:
    if not host.is_host:
        host.is_host = True
        db.add(host)

    listing = Listing(
        host_id=host.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        property_type=payload.property_type.strip(),
        place_type=payload.place_type.strip(),
        category=payload.category.strip(),
        price_per_night=payload.price_per_night,
        cleaning_fee=payload.cleaning_fee,
        service_fee_pct=payload.service_fee_pct,
        city=payload.city.strip(),
        state=payload.state.strip() if payload.state else None,
        country=payload.country.strip(),
        address=payload.address.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        max_guests=payload.max_guests,
        bedrooms=payload.bedrooms,
        beds=payload.beds,
        bathrooms=payload.bathrooms,
        rating_avg=0.0,
        review_count=0,
        is_superhost=False,
    )

    if payload.amenity_ids:
        amenities = list(db.scalars(select(Amenity).where(Amenity.id.in_(payload.amenity_ids))).all())
        listing.amenities = amenities

    for idx, url in enumerate(payload.image_urls):
        if url.strip():
            listing.images.append(ListingImage(url=url.strip(), position=idx))

    db.add(listing)
    db.commit()
    db.refresh(listing)
    return get_listing_detail(db, listing.id, host.id)


def update_listing(
    db: Session, listing_id: int, host: User, payload: ListingUpdate
) -> ListingDetailOut:
    listing = db.scalar(
        select(Listing)
        .options(selectinload(Listing.images), selectinload(Listing.amenities))
        .where(Listing.id == listing_id)
    )
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if listing.host_id != host.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner can update this listing",
        )

    update_data = payload.model_dump(exclude_unset=True)
    amenity_ids = update_data.pop("amenity_ids", None)
    image_urls = update_data.pop("image_urls", None)

    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(listing, field, value)

    if amenity_ids is not None:
        amenities = list(db.scalars(select(Amenity).where(Amenity.id.in_(amenity_ids))).all())
        listing.amenities = amenities

    if image_urls is not None:
        listing.images.clear()
        db.flush()
        for idx, url in enumerate(image_urls):
            if url.strip():
                listing.images.append(ListingImage(url=url.strip(), position=idx))

    db.add(listing)
    db.commit()
    return get_listing_detail(db, listing.id, host.id)


def delete_listing(db: Session, listing_id: int, host: User) -> None:
    listing = db.get(Listing, listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if listing.host_id != host.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner can delete this listing",
        )
    db.delete(listing)
    db.commit()


def get_host_listings(db: Session, host: User) -> List[ListingCardOut]:
    stmt = (
        select(Listing)
        .options(selectinload(Listing.images), selectinload(Listing.host))
        .where(Listing.host_id == host.id)
        .order_by(Listing.created_at.desc(), Listing.id.desc())
    )
    listings = list(db.scalars(stmt).all())
    wishlisted_ids = _wishlisted_ids_for_user(db, host.id)
    return [serialize_listing_card(l, wishlisted_ids) for l in listings]
