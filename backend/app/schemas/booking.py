from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.listing import ListingCardOut
from app.schemas.user import UserOut


class QuoteRequest(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    guests: int = Field(default=1, ge=1)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.check_out <= self.check_in:
            raise ValueError("check_out must be after check_in")
        return self


class QuoteResponse(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    guests: int
    nights: int
    nightly_rate: float
    subtotal: float
    cleaning_fee: float
    service_fee: float
    total_price: float


class BookingCreate(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    guests: int = Field(default=1, ge=1)
    guest_message: Optional[str] = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.check_out <= self.check_in:
            raise ValueError("check_out must be after check_in")
        return self


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    listing_id: int
    guest_id: int
    check_in: date
    check_out: date
    guests: int
    nightly_rate: float
    nights: int
    cleaning_fee: float
    service_fee: float
    total_price: float
    status: str
    confirmation_code: str
    guest_message: Optional[str] = None
    created_at: datetime


class BookingTripOut(BookingOut):
    listing: ListingCardOut
    has_review: bool = False


class MyTripsResponse(BaseModel):
    upcoming: List[BookingTripOut]
    past: List[BookingTripOut]
    cancelled: List[BookingTripOut]


class HostBookingOut(BookingOut):
    listing_title: str
    listing_city: str
    listing_country: str
    listing_image: Optional[str] = None
    guest: UserOut
