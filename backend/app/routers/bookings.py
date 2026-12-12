from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.booking import (
    BookingCreate,
    BookingOut,
    MyTripsResponse,
    QuoteRequest,
    QuoteResponse,
)
from app.services import booking_service

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.post("/quote", response_model=QuoteResponse)
def get_quote(payload: QuoteRequest, db: Session = Depends(get_db)) -> QuoteResponse:
    return booking_service.calculate_quote(db, payload)


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingOut:
    return booking_service.create_booking(db, current_user, payload)


@router.get("/me", response_model=MyTripsResponse)
def get_my_trips(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MyTripsResponse:
    return booking_service.get_my_trips(db, current_user)


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingOut:
    return booking_service.cancel_booking(db, booking_id, current_user)
