import secrets
import string
from datetime import date
from typing import List

from fastapi import HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.orm import Session, selectinload

from app.models.booking import Booking
from app.models.listing import Listing
from app.models.review_wishlist import Review
from app.models.user import User
from app.schemas.booking import (
    BookingCreate,
    BookingOut,
    BookingTripOut,
    HostBookingOut,
    MyTripsResponse,
    QuoteRequest,
    QuoteResponse,
)
from app.schemas.user import UserOut
from app.services.listing_service import _wishlisted_ids_for_user, serialize_listing_card


def _generate_confirmation_code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "HM" + "".join(secrets.choice(alphabet) for _ in range(8))


def calculate_quote(db: Session, payload: QuoteRequest) -> QuoteResponse:
    listing = db.get(Listing, payload.listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    if payload.check_out <= payload.check_in:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Check-out date must be after check-in date.",
        )

    if payload.guests > listing.max_guests:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This place accommodates up to {listing.max_guests} guests.",
        )

    nights = (payload.check_out - payload.check_in).days
    nightly_rate = round(float(listing.price_per_night), 2)
    subtotal = round(nightly_rate * nights, 2)
    cleaning_fee = round(float(listing.cleaning_fee), 2)
    service_fee = round(subtotal * float(listing.service_fee_pct), 2)
    total_price = round(subtotal + cleaning_fee + service_fee, 2)

    return QuoteResponse(
        listing_id=listing.id,
        check_in=payload.check_in,
        check_out=payload.check_out,
        guests=payload.guests,
        nights=nights,
        nightly_rate=nightly_rate,
        subtotal=subtotal,
        cleaning_fee=cleaning_fee,
        service_fee=service_fee,
        total_price=total_price,
    )


def has_overlapping_booking(
    db: Session, listing_id: int, check_in: date, check_out: date
) -> bool:
    # Overlap rule: new.check_in < existing.check_out AND new.check_out > existing.check_in
    conflict = db.scalar(
        select(Booking.id).where(
            and_(
                Booking.listing_id == listing_id,
                Booking.status == "confirmed",
                Booking.check_in < check_out,
                Booking.check_out > check_in,
            )
        )
    )
    return conflict is not None


def create_booking(db: Session, guest: User, payload: BookingCreate) -> BookingOut:
    if payload.check_out <= payload.check_in:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Check-out date must be after check-in date.",
        )
    if payload.check_in < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Check-in date cannot be in the past.",
        )

    listing = db.get(Listing, payload.listing_id)
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    if payload.guests > listing.max_guests:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Guest count exceeds maximum capacity of {listing.max_guests}.",
        )

    if has_overlapping_booking(db, listing.id, payload.check_in, payload.check_out):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Those dates are no longer available. Please select different dates.",
        )

    nights = (payload.check_out - payload.check_in).days
    nightly_rate = round(float(listing.price_per_night), 2)
    subtotal = round(nightly_rate * nights, 2)
    cleaning_fee = round(float(listing.cleaning_fee), 2)
    service_fee = round(subtotal * float(listing.service_fee_pct), 2)
    total_price = round(subtotal + cleaning_fee + service_fee, 2)

    code = _generate_confirmation_code()
    while db.scalar(select(Booking.id).where(Booking.confirmation_code == code)) is not None:
        code = _generate_confirmation_code()

    booking = Booking(
        listing_id=listing.id,
        guest_id=guest.id,
        check_in=payload.check_in,
        check_out=payload.check_out,
        guests=payload.guests,
        nightly_rate=nightly_rate,
        nights=nights,
        cleaning_fee=cleaning_fee,
        service_fee=service_fee,
        total_price=total_price,
        status="confirmed",
        confirmation_code=code,
        guest_message=payload.guest_message.strip() if payload.guest_message else None,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return BookingOut.model_validate(booking)


def get_my_trips(db: Session, guest: User) -> MyTripsResponse:
    stmt = (
        select(Booking)
        .options(
            selectinload(Booking.listing).selectinload(Listing.images),
            selectinload(Booking.listing).selectinload(Listing.host),
            selectinload(Booking.review),
        )
        .where(Booking.guest_id == guest.id)
        .order_by(Booking.check_in.desc(), Booking.id.desc())
    )
    bookings = list(db.scalars(stmt).all())
    wishlisted_ids = _wishlisted_ids_for_user(db, guest.id)

    reviewed_listing_ids = set(
        db.scalars(select(Review.listing_id).where(Review.user_id == guest.id)).all()
    )

    today = date.today()
    upcoming: List[BookingTripOut] = []
    past: List[BookingTripOut] = []
    cancelled: List[BookingTripOut] = []

    for b in bookings:
        listing_card = serialize_listing_card(b.listing, wishlisted_ids)
        has_review = (b.review is not None) or (b.listing_id in reviewed_listing_ids)
        trip = BookingTripOut(
            id=b.id,
            listing_id=b.listing_id,
            guest_id=b.guest_id,
            check_in=b.check_in,
            check_out=b.check_out,
            guests=b.guests,
            nightly_rate=b.nightly_rate,
            nights=b.nights,
            cleaning_fee=b.cleaning_fee,
            service_fee=b.service_fee,
            total_price=b.total_price,
            status="completed" if (b.status == "confirmed" and b.check_out <= today) else b.status,
            confirmation_code=b.confirmation_code,
            guest_message=b.guest_message,
            created_at=b.created_at,
            listing=listing_card,
            has_review=has_review,
        )
        if b.status == "cancelled":
            cancelled.append(trip)
        elif b.status == "completed" or b.check_out <= today:
            past.append(trip)
        else:
            upcoming.append(trip)

    upcoming.sort(key=lambda t: t.check_in)
    return MyTripsResponse(upcoming=upcoming, past=past, cancelled=cancelled)


def cancel_booking(db: Session, booking_id: int, user: User) -> BookingOut:
    booking = db.scalar(
        select(Booking).options(selectinload(Booking.listing)).where(Booking.id == booking_id)
    )
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    is_guest = booking.guest_id == user.id
    is_host = booking.listing is not None and booking.listing.host_id == user.id
    if not (is_guest or is_host):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to cancel this booking.",
        )

    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled.",
        )

    if booking.status == "completed" or booking.check_out <= date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Completed bookings cannot be cancelled.",
        )

    booking.status = "cancelled"
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return BookingOut.model_validate(booking)


def get_host_bookings(db: Session, host: User) -> List[HostBookingOut]:
    stmt = (
        select(Booking)
        .join(Listing, Booking.listing_id == Listing.id)
        .options(
            selectinload(Booking.listing).selectinload(Listing.images),
            selectinload(Booking.guest),
        )
        .where(Listing.host_id == host.id)
        .order_by(Booking.check_in.desc(), Booking.id.desc())
    )
    bookings = list(db.scalars(stmt).all())
    today = date.today()

    result: List[HostBookingOut] = []
    for b in bookings:
        first_image = b.listing.images[0].url if b.listing and b.listing.images else None
        effective_status = (
            "completed" if (b.status == "confirmed" and b.check_out <= today) else b.status
        )
        result.append(
            HostBookingOut(
                id=b.id,
                listing_id=b.listing_id,
                guest_id=b.guest_id,
                check_in=b.check_in,
                check_out=b.check_out,
                guests=b.guests,
                nightly_rate=b.nightly_rate,
                nights=b.nights,
                cleaning_fee=b.cleaning_fee,
                service_fee=b.service_fee,
                total_price=b.total_price,
                status=effective_status,
                confirmation_code=b.confirmation_code,
                guest_message=b.guest_message,
                created_at=b.created_at,
                listing_title=b.listing.title if b.listing else "",
                listing_city=b.listing.city if b.listing else "",
                listing_country=b.listing.country if b.listing else "",
                listing_image=first_image,
                guest=UserOut.model_validate(b.guest),
            )
        )
    return result
