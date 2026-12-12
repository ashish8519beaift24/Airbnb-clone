from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.booking import HostBookingOut
from app.schemas.listing import ListingCardOut
from app.services import booking_service, listing_service

router = APIRouter(prefix="/host", tags=["Host"])


@router.get("/listings", response_model=List[ListingCardOut])
def get_host_listings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[ListingCardOut]:
    return listing_service.get_host_listings(db, current_user)


@router.get("/bookings", response_model=List[HostBookingOut])
def get_host_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[HostBookingOut]:
    return booking_service.get_host_bookings(db, current_user)
