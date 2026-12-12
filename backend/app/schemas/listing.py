from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.user import UserOut


class AmenityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    icon_key: str
    category: str = "Essentials"


class ListingImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    position: int


class RatingBreakdown(BaseModel):
    cleanliness: float
    accuracy: float
    checkin: float
    communication: float
    location: float
    value: float


class ListingCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    host_id: int
    title: str
    property_type: str
    place_type: str
    category: str
    price_per_night: float
    cleaning_fee: float
    service_fee_pct: float
    city: str
    state: Optional[str] = None
    country: str
    latitude: float
    longitude: float
    max_guests: int
    bedrooms: int
    beds: int
    bathrooms: float
    rating_avg: float
    review_count: int
    is_superhost: bool
    is_guest_favorite: bool = False
    host_name: str = ""
    images: List[ListingImageOut] = []
    is_wishlisted: bool = False


class ListingDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    host_id: int
    title: str
    description: str
    property_type: str
    place_type: str
    category: str
    price_per_night: float
    cleaning_fee: float
    service_fee_pct: float
    city: str
    state: Optional[str] = None
    country: str
    address: str
    latitude: float
    longitude: float
    max_guests: int
    bedrooms: int
    beds: int
    bathrooms: float
    rating_avg: float
    review_count: int
    is_superhost: bool
    is_guest_favorite: bool = False
    created_at: datetime
    updated_at: datetime
    host: UserOut
    images: List[ListingImageOut] = []
    amenities: List[AmenityOut] = []
    rating_breakdown: RatingBreakdown
    is_wishlisted: bool = False


class ListingListResponse(BaseModel):
    items: List[ListingCardOut]
    total: int
    page: int
    page_size: int
    has_more: bool


class ListingCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    description: str = Field(..., min_length=20)
    property_type: str = Field(..., min_length=2, max_length=60)
    place_type: str = Field(default="Entire home", max_length=60)
    category: str = Field(..., min_length=2, max_length=60)
    price_per_night: float = Field(..., gt=0, le=50000)
    cleaning_fee: float = Field(default=45.0, ge=0, le=5000)
    service_fee_pct: float = Field(default=0.14, ge=0, le=0.5)
    city: str = Field(..., min_length=1, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    country: str = Field(..., min_length=1, max_length=100)
    address: str = Field(..., min_length=2, max_length=255)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    max_guests: int = Field(..., ge=1, le=50)
    bedrooms: int = Field(..., ge=0, le=30)
    beds: int = Field(..., ge=1, le=50)
    bathrooms: float = Field(..., ge=0.5, le=30)
    amenity_ids: List[int] = Field(default_factory=list)
    image_urls: List[str] = Field(default_factory=list, min_length=1)


class ListingUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=5, max_length=200)
    description: Optional[str] = Field(default=None, min_length=20)
    property_type: Optional[str] = Field(default=None, min_length=2, max_length=60)
    place_type: Optional[str] = Field(default=None, max_length=60)
    category: Optional[str] = Field(default=None, min_length=2, max_length=60)
    price_per_night: Optional[float] = Field(default=None, gt=0, le=50000)
    cleaning_fee: Optional[float] = Field(default=None, ge=0, le=5000)
    service_fee_pct: Optional[float] = Field(default=None, ge=0, le=0.5)
    city: Optional[str] = Field(default=None, min_length=1, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    country: Optional[str] = Field(default=None, min_length=1, max_length=100)
    address: Optional[str] = Field(default=None, min_length=2, max_length=255)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    max_guests: Optional[int] = Field(default=None, ge=1, le=50)
    bedrooms: Optional[int] = Field(default=None, ge=0, le=30)
    beds: Optional[int] = Field(default=None, ge=1, le=50)
    bathrooms: Optional[float] = Field(default=None, ge=0.5, le=30)
    amenity_ids: Optional[List[int]] = None
    image_urls: Optional[List[str]] = None


class BookedRange(BaseModel):
    check_in: date
    check_out: date


class AvailabilityResponse(BaseModel):
    listing_id: int
    booked_ranges: List[BookedRange]


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    listing_id: int
    user_id: int
    booking_id: Optional[int] = None
    rating: int
    cleanliness: float
    accuracy: float
    checkin: float
    communication: float
    location: float
    value: float
    comment: str
    created_at: datetime
    user: UserOut


class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    cleanliness: Optional[float] = Field(default=None, ge=1, le=5)
    accuracy: Optional[float] = Field(default=None, ge=1, le=5)
    checkin: Optional[float] = Field(default=None, ge=1, le=5)
    communication: Optional[float] = Field(default=None, ge=1, le=5)
    location: Optional[float] = Field(default=None, ge=1, le=5)
    value: Optional[float] = Field(default=None, ge=1, le=5)
    comment: str = Field(..., min_length=5, max_length=2000)
    booking_id: Optional[int] = None
