export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  is_host: boolean;
  bio: string | null;
  created_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Amenity {
  id: number;
  name: string;
  icon_key: string;
  category: string;
}

export interface ListingImage {
  id: number;
  url: string;
  position: number;
}

export interface RatingBreakdown {
  cleanliness: number;
  accuracy: number;
  checkin: number;
  communication: number;
  location: number;
  value: number;
}

export interface ListingCard {
  id: number;
  host_id: number;
  title: string;
  property_type: string;
  place_type: string;
  category: string;
  price_per_night: number;
  cleaning_fee: number;
  service_fee_pct: number;
  city: string;
  state: string | null;
  country: string;
  latitude: number;
  longitude: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  rating_avg: number;
  review_count: number;
  is_superhost: boolean;
  is_guest_favorite: boolean;
  host_name: string;
  images: ListingImage[];
  is_wishlisted: boolean;
}

export interface ListingDetail extends ListingCard {
  description: string;
  address: string;
  created_at: string;
  updated_at: string;
  host: User;
  amenities: Amenity[];
  rating_breakdown: RatingBreakdown;
}

export interface ListingListResponse {
  items: ListingCard[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

export interface BookedRange {
  check_in: string;
  check_out: string;
}

export interface AvailabilityResponse {
  listing_id: number;
  booked_ranges: BookedRange[];
}

export interface Review {
  id: number;
  listing_id: number;
  user_id: number;
  booking_id: number | null;
  rating: number;
  cleanliness: number;
  accuracy: number;
  checkin: number;
  communication: number;
  location: number;
  value: number;
  comment: string;
  created_at: string;
  user: User;
}

export interface QuoteResponse {
  listing_id: number;
  check_in: string;
  check_out: string;
  guests: number;
  nights: number;
  nightly_rate: number;
  subtotal: number;
  cleaning_fee: number;
  service_fee: number;
  total_price: number;
}

export interface Booking {
  id: number;
  listing_id: number;
  guest_id: number;
  check_in: string;
  check_out: string;
  guests: number;
  nightly_rate: number;
  nights: number;
  cleaning_fee: number;
  service_fee: number;
  total_price: number;
  status: "confirmed" | "cancelled" | "completed";
  confirmation_code: string;
  guest_message: string | null;
  created_at: string;
}

export interface BookingTrip extends Booking {
  listing: ListingCard;
  has_review: boolean;
}

export interface MyTripsResponse {
  upcoming: BookingTrip[];
  past: BookingTrip[];
  cancelled: BookingTrip[];
}

export interface HostBooking extends Booking {
  listing_title: string;
  listing_city: string;
  listing_country: string;
  listing_image: string | null;
  guest: User;
}

export interface SearchFilters {
  location?: string;
  check_in?: string;
  check_out?: string;
  guests?: number;
  adults?: number;
  children?: number;
  infants?: number;
  pets?: number;
  min_price?: number;
  max_price?: number;
  property_type?: string;
  place_type?: string;
  category?: string;
  amenities?: string;
  bedrooms?: number;
  beds?: number;
  bathrooms?: number;
  superhost_only?: boolean;
  sort?: string;
}

export interface ListingPayload {
  title: string;
  description: string;
  property_type: string;
  place_type: string;
  category: string;
  price_per_night: number;
  cleaning_fee: number;
  service_fee_pct?: number;
  city: string;
  state?: string | null;
  country: string;
  address: string;
  latitude: number;
  longitude: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  amenity_ids: number[];
  image_urls: string[];
}
