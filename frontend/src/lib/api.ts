import type {
  Amenity,
  AvailabilityResponse,
  Booking,
  HostBooking,
  ListingCard,
  ListingDetail,
  ListingListResponse,
  ListingPayload,
  LoginResponse,
  MyTripsResponse,
  QuoteResponse,
  Review,
  SearchFilters,
  User,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000/api/v1";

const RETRYABLE_STATUSES = new Set([404, 502, 503, 504]);
const MAX_COLD_START_RETRIES = 8;
const RETRY_DELAY_MS = 5000;

type WakeListener = (waking: boolean) => void;
const wakeListeners = new Set<WakeListener>();
let activeWakeCount = 0;

function notifyWakeListeners() {
  const waking = activeWakeCount > 0;
  wakeListeners.forEach((cb) => cb(waking));
}

export function subscribeWakeState(listener: WakeListener): () => void {
  wakeListeners.add(listener);
  listener(activeWakeCount > 0);
  return () => {
    wakeListeners.delete(listener);
  };
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getStoredUserId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("airbnb_user_id");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryColdStart = false
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const userId = getStoredUserId();
  if (userId && !headers.has("X-User-Id")) {
    headers.set("X-User-Id", userId);
  }

  const maxAttempts = retryColdStart ? MAX_COLD_START_RETRIES + 1 : 1;
  let enteredWake = false;

  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetch(`${API_BASE}${path}`, {
          ...options,
          headers,
          cache: "no-store",
        });

        if (res.ok) {
          if (res.status === 204) {
            return undefined as T;
          }
          return (await res.json()) as T;
        }

        let message = `Request failed (${res.status})`;
        try {
          const errBody = await res.json();
          if (typeof errBody?.detail === "string") {
            message = errBody.detail;
          } else if (typeof errBody?.error?.message === "string") {
            message = errBody.error.message;
          }
        } catch {
          // ignore json parse errors
        }

        if (
          retryColdStart &&
          RETRYABLE_STATUSES.has(res.status) &&
          attempt < maxAttempts
        ) {
          if (!enteredWake) {
            enteredWake = true;
            activeWakeCount += 1;
            notifyWakeListeners();
          }
          await sleep(RETRY_DELAY_MS);
          continue;
        }

        throw new ApiError(message, res.status);
      } catch (err) {
        if (err instanceof ApiError) {
          throw err;
        }
        // Network failure (e.g. TypeError: Failed to fetch while backend wakes up)
        if (retryColdStart && attempt < maxAttempts) {
          if (!enteredWake) {
            enteredWake = true;
            activeWakeCount += 1;
            notifyWakeListeners();
          }
          await sleep(RETRY_DELAY_MS);
          continue;
        }
        throw new ApiError(
          err instanceof Error
            ? err.message
            : "Unable to reach the server. Please try again.",
          0
        );
      }
    }
    throw new ApiError("Unable to reach the server. Please try again.", 0);
  } finally {
    if (enteredWake) {
      activeWakeCount = Math.max(0, activeWakeCount - 1);
      notifyWakeListeners();
    }
  }
}

export const api = {
  // Auth & Users
  getUsers: () => request<User[]>("/users", {}, true),
  login: (payload: { user_id?: number; email?: string }) =>
    request<LoginResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      true
    ),
  getMe: () => request<User>("/me", {}, true),
  switchRole: (is_host: boolean) =>
    request<User>("/me/role", {
      method: "PATCH",
      body: JSON.stringify({ is_host }),
    }),

  // Amenities
  getAmenities: () => request<Amenity[]>("/amenities", {}, true),

  // Listings
  getListings: (filters: SearchFilters & { page?: number; page_size?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.location) params.set("location", filters.location);
    if (filters.check_in) params.set("check_in", filters.check_in);
    if (filters.check_out) params.set("check_out", filters.check_out);
    if (filters.guests && filters.guests > 0) params.set("guests", String(filters.guests));
    if (filters.min_price !== undefined) params.set("min_price", String(filters.min_price));
    if (filters.max_price !== undefined) params.set("max_price", String(filters.max_price));
    if (filters.property_type) params.set("property_type", filters.property_type);
    if (filters.place_type && filters.place_type !== "any") {
      params.set("place_type", filters.place_type);
    }
    if (filters.category && filters.category !== "All") {
      params.set("category", filters.category);
    }
    if (filters.amenities) params.set("amenities", filters.amenities);
    if (filters.bedrooms && filters.bedrooms > 0) params.set("bedrooms", String(filters.bedrooms));
    if (filters.beds && filters.beds > 0) params.set("beds", String(filters.beds));
    if (filters.bathrooms && filters.bathrooms > 0) {
      params.set("bathrooms", String(filters.bathrooms));
    }
    if (filters.superhost_only) params.set("superhost_only", "true");
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.page_size) params.set("page_size", String(filters.page_size));

    const qs = params.toString();
    return request<ListingListResponse>(`/listings${qs ? `?${qs}` : ""}`, {}, true);
  },
  getListing: (id: number) => request<ListingDetail>(`/listings/${id}`, {}, true),
  getAvailability: (id: number) =>
    request<AvailabilityResponse>(`/listings/${id}/availability`, {}, true),
  getReviews: (id: number) => request<Review[]>(`/listings/${id}/reviews`, {}, true),
  createReview: (
    id: number,
    payload: { rating: number; comment: string; booking_id?: number }
  ) =>
    request<Review>(`/listings/${id}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Bookings
  getQuote: (payload: {
    listing_id: number;
    check_in: string;
    check_out: string;
    guests: number;
  }) =>
    request<QuoteResponse>("/bookings/quote", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createBooking: (payload: {
    listing_id: number;
    check_in: string;
    check_out: string;
    guests: number;
    guest_message?: string;
  }) =>
    request<Booking>("/bookings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getMyTrips: () => request<MyTripsResponse>("/bookings/me", {}, true),
  cancelBooking: (id: number) =>
    request<Booking>(`/bookings/${id}/cancel`, { method: "POST" }),

  // Wishlist
  getWishlist: () => request<ListingCard[]>("/wishlist", {}, true),
  addWishlist: (listingId: number) =>
    request<{ listing_id: number; wishlisted: boolean }>(`/wishlist/${listingId}`, {
      method: "POST",
    }),
  removeWishlist: (listingId: number) =>
    request<{ listing_id: number; wishlisted: boolean }>(`/wishlist/${listingId}`, {
      method: "DELETE",
    }),

  // Host CRUD
  getHostListings: () => request<ListingCard[]>("/host/listings", {}, true),
  getHostBookings: () => request<HostBooking[]>("/host/bookings", {}, true),
  createListing: (payload: ListingPayload) =>
    request<ListingDetail>("/listings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateListing: (id: number, payload: Partial<ListingPayload>) =>
    request<ListingDetail>(`/listings/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteListing: (id: number) =>
    request<void>(`/listings/${id}`, { method: "DELETE" }),

  // Uploads
  uploadImage: async (file: File): Promise<{ filename: string; url: string }> => {
    const formData = new FormData();
    formData.append("file", file);
    return request<{ filename: string; url: string }>("/uploads", {
      method: "POST",
      body: formData,
    });
  },
};
