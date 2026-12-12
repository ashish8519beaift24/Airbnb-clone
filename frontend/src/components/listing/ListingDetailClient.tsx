"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Grid3X3,
  Heart,
  Loader2,
  RefreshCw,
  Share,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { ComingSoonModal, type PlaceholderTopic } from "@/components/layout/ComingSoonModal";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Stepper } from "@/components/ui/Stepper";
import { DateRangeCalendar } from "@/components/ui/DateRangeCalendar";
import { AmenityIcon } from "@/components/ui/CategoryIcon";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError, subscribeWakeState } from "@/lib/api";
import type {
  BookedRange,
  ListingDetail,
  QuoteResponse,
  Review,
} from "@/lib/types";
import {
  cn,
  formatCurrency,
  formatCurrencyExact,
  formatFullDate,
  formatMonthYear,
} from "@/lib/utils";

const ListingsMap = dynamic(() => import("@/components/listing/ListingsMap"), {
  ssr: false,
  loading: () => <Skeleton className="h-[380px] w-full rounded-2xl" />,
});

export function ListingDetailClient({ listingId }: { listingId: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, wishlistIds, toggleWishlist, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [bookedRanges, setBookedRanges] = useState<BookedRange[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wakingServer, setWakingServer] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const [checkIn, setCheckIn] = useState<string | undefined>(
    searchParams.get("check_in") || undefined
  );
  const [checkOut, setCheckOut] = useState<string | undefined>(
    searchParams.get("check_out") || undefined
  );
  const [adults, setAdults] = useState<number>(
    Math.max(1, Number(searchParams.get("guests")) || 1)
  );
  const [childrenCount, setChildrenCount] = useState<number>(0);
  const [infants, setInfants] = useState<number>(0);

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);

  const [guestDropdownOpen, setGuestDropdownOpen] = useState(false);
  const [inlineCalendarOpen, setInlineCalendarOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [descModalOpen, setDescModalOpen] = useState(false);
  const [amenitiesModalOpen, setAmenitiesModalOpen] = useState(false);
  const [reviewsModalOpen, setReviewsModalOpen] = useState(false);
  const [placeholderTopic, setPlaceholderTopic] = useState<PlaceholderTopic | null>(
    null
  );

  const calendarSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeWakeState(setWakingServer), []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [detail, avail, revs] = await Promise.all([
          api.getListing(listingId),
          api.getAvailability(listingId),
          api.getReviews(listingId),
        ]);
        if (!active) return;
        setListing(detail);
        setBookedRanges(avail.booked_ranges);
        setReviews(revs);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load listing");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [listingId, retryTick]);

  const totalGuests = adults + childrenCount;

  const hasOverlap = useMemo(() => {
    if (!checkIn || !checkOut) return false;
    return bookedRanges.some(
      (r) => checkIn < r.check_out && checkOut > r.check_in
    );
  }, [checkIn, checkOut, bookedRanges]);

  useEffect(() => {
    if (!listing || !checkIn || !checkOut) {
      setQuote(null);
      setQuoteError(null);
      return;
    }
    if (checkOut <= checkIn) {
      setQuote(null);
      setQuoteError("Check-out must be after check-in.");
      return;
    }
    if (hasOverlap) {
      setQuote(null);
      setQuoteError("Selected dates overlap with an existing reservation.");
      return;
    }
    if (totalGuests > listing.max_guests) {
      setQuote(null);
      setQuoteError(`Maximum ${listing.max_guests} guests allowed.`);
      return;
    }

    let active = true;
    setQuoting(true);
    setQuoteError(null);
    api
      .getQuote({
        listing_id: listing.id,
        check_in: checkIn,
        check_out: checkOut,
        guests: totalGuests,
      })
      .then((res) => {
        if (active) setQuote(res);
      })
      .catch((err) => {
        if (active) {
          setQuote(null);
          setQuoteError(
            err instanceof ApiError ? err.message : "Unable to calculate price"
          );
        }
      })
      .finally(() => {
        if (active) setQuoting(false);
      });

    return () => {
      active = false;
    };
  }, [listing, checkIn, checkOut, totalGuests, hasOverlap]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied to clipboard", "success");
    } catch {
      showToast("Share link ready in your browser bar", "info");
    }
  };

  const handleReserve = () => {
    if (!listing) return;
    if (!checkIn || !checkOut) {
      setInlineCalendarOpen(true);
      calendarSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("Select your check-in and check-out dates", "info");
      return;
    }
    if (hasOverlap || quoteError) {
      showToast(quoteError || "Please pick available dates", "error");
      return;
    }
    if (!user) {
      openAuthModal();
      showToast("Sign in to complete your reservation", "info");
      return;
    }
    const qs = new URLSearchParams({
      check_in: checkIn,
      check_out: checkOut,
      guests: String(totalGuests),
    });
    router.push(`/book/${listing.id}?${qs.toString()}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-6xl px-6 py-8">
          {wakingServer && (
            <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7] px-5 py-3.5 text-sm font-medium text-[#222222] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#FF385C]" />
              <span>Waking up the server, this can take up to a minute…</span>
            </div>
          )}
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="mt-4 h-[420px] w-full rounded-2xl" />
          <div className="mt-8 grid gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-32 w-full" />
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="h-80 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
          <h1 className="text-2xl font-bold text-[#222222] dark:text-white">
            Listing unavailable
          </h1>
          <p className="mt-2 text-sm text-[#717171]">
            {error || "We could not find this listing."}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Button variant="dark" onClick={() => setRetryTick((t) => t + 1)}>
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
            <Button variant="outline" onClick={() => router.push("/")}>
              Back to Explore
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const images =
    listing.images.length > 0
      ? listing.images
      : [
          {
            id: 0,
            url: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
            position: 0,
          },
        ];

  const isWishlisted = wishlistIds.has(listing.id) || listing.is_wishlisted;

  const groupedAmenities = listing.amenities.reduce<Record<string, typeof listing.amenities>>(
    (acc, am) => {
      const cat = am.category || "Essentials";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(am);
      return acc;
    },
    {}
  );

  const ratingBars = [
    { label: "Cleanliness", score: listing.rating_breakdown.cleanliness },
    { label: "Accuracy", score: listing.rating_breakdown.accuracy },
    { label: "Check-in", score: listing.rating_breakdown.checkin },
    { label: "Communication", score: listing.rating_breakdown.communication },
    { label: "Location", score: listing.rating_breakdown.location },
    { label: "Value", score: listing.rating_breakdown.value },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-6 pb-20 pt-6 md:px-10">
        {/* Title & Action Bar */}
        <section>
          <h1 className="text-2xl font-bold tracking-tight text-[#222222] md:text-[26px] dark:text-white">
            {listing.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#222222] dark:text-neutral-200">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="h-4 w-4 fill-current" />
                {listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}
              </span>
              <span>·</span>
              <a href="#reviews-section" className="font-semibold underline">
                {listing.review_count} review{listing.review_count === 1 ? "" : "s"}
              </a>
              {listing.is_superhost && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-4 w-4 text-[#FF385C]" />
                    Superhost
                  </span>
                </>
              )}
              <span>·</span>
              <span className="font-semibold underline">
                {listing.city}
                {listing.state ? `, ${listing.state}` : ""}, {listing.country}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold underline hover:bg-[#F7F7F7] dark:hover:bg-neutral-800"
              >
                <Share className="h-4 w-4" />
                Share
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(listing.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold underline hover:bg-[#F7F7F7] dark:hover:bg-neutral-800"
              >
                <Heart
                  className={cn(
                    "h-4 w-4",
                    isWishlisted ? "fill-[#FF385C] text-[#FF385C]" : ""
                  )}
                />
                {isWishlisted ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        </section>

        {/* Photo Gallery Grid (1 large + 4 small) */}
        <section className="relative mt-6">
          <div className="grid grid-cols-1 gap-2 overflow-hidden rounded-2xl md:h-[420px] md:grid-cols-4 md:grid-rows-2">
            <button
              type="button"
              onClick={() => {
                setGalleryIndex(0);
                setGalleryOpen(true);
              }}
              className="group relative h-64 overflow-hidden md:col-span-2 md:row-span-2 md:h-full"
            >
              <img
                src={images[0]?.url}
                alt={listing.title}
                className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
              />
            </button>

            {[1, 2, 3, 4].map((slot) => {
              const img = images[slot] || images[slot % images.length];
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setGalleryIndex(Math.min(slot, images.length - 1));
                    setGalleryOpen(true);
                  }}
                  className="group relative hidden h-full overflow-hidden md:block"
                >
                  <img
                    src={img.url}
                    alt={`${listing.title} photo ${slot + 1}`}
                    className="h-full w-full object-cover transition duration-300 group-hover:brightness-90"
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setGalleryIndex(0);
              setGalleryOpen(true);
            }}
            className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-lg border border-[#222222] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#222222] shadow-sm transition hover:bg-[#F7F7F7]"
          >
            <Grid3X3 className="h-4 w-4" />
            Show all photos
          </button>
        </section>

        {/* Main 2-Column Content */}
        <section className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-8 lg:col-span-7">
            {/* Host summary */}
            <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-6 dark:border-neutral-800">
              <div>
                <h2 className="text-xl font-bold text-[#222222] md:text-[22px] dark:text-white">
                  {listing.place_type} in {listing.city}, {listing.country}
                </h2>
                <p className="mt-1 text-sm text-[#222222] dark:text-neutral-300">
                  {listing.max_guests} guests · {listing.bedrooms} bedroom
                  {listing.bedrooms === 1 ? "" : "s"} · {listing.beds} bed
                  {listing.beds === 1 ? "" : "s"} · {listing.bathrooms} bath
                  {listing.bathrooms === 1 ? "" : "s"}
                </p>
              </div>
              <div className="relative shrink-0">
                <img
                  src={
                    listing.host.avatar_url ||
                    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80"
                  }
                  alt={listing.host.name}
                  className="h-14 w-14 rounded-full object-cover"
                />
                {listing.is_superhost && (
                  <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF385C] text-white shadow">
                    <Award className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            </div>

            {/* Guest Favorite Banner */}
            {listing.is_guest_favorite && (
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#DDDDDD] p-5 dark:border-neutral-800">
                <div className="flex items-center gap-4">
                  <Sparkles className="h-8 w-8 shrink-0 text-[#FF385C]" />
                  <div>
                    <div className="font-bold text-[#222222] dark:text-white">
                      Guest favourite
                    </div>
                    <p className="text-xs text-[#717171] dark:text-neutral-400">
                      One of the most loved homes on Airbnb based on ratings, reviews, and reliability
                    </p>
                  </div>
                </div>
                <div className="hidden text-center sm:block">
                  <div className="text-lg font-bold">{listing.rating_avg.toFixed(2)}</div>
                  <div className="text-[11px] font-semibold underline">
                    {listing.review_count} reviews
                  </div>
                </div>
              </div>
            )}

            {/* Highlights */}
            <div className="space-y-5 border-b border-[#EBEBEB] pb-7 dark:border-neutral-800">
              <div className="flex items-start gap-4">
                <DoorOpen className="mt-0.5 h-6 w-6 shrink-0 text-[#222222] dark:text-white" />
                <div>
                  <div className="font-semibold text-[#222222] dark:text-white">
                    Self check-in
                  </div>
                  <p className="text-sm text-[#717171] dark:text-neutral-400">
                    Check yourself in with the smartlock or lockbox.
                  </p>
                </div>
              </div>
              {listing.is_superhost && (
                <div className="flex items-start gap-4">
                  <Award className="mt-0.5 h-6 w-6 shrink-0 text-[#222222] dark:text-white" />
                  <div>
                    <div className="font-semibold text-[#222222] dark:text-white">
                      {listing.host.name} is a Superhost
                    </div>
                    <p className="text-sm text-[#717171] dark:text-neutral-400">
                      Superhosts are experienced, highly rated hosts committed to providing great stays.
                    </p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-4">
                <CalendarIcon className="mt-0.5 h-6 w-6 shrink-0 text-[#222222] dark:text-white" />
                <div>
                  <div className="font-semibold text-[#222222] dark:text-white">
                    Free cancellation before check-in
                  </div>
                  <p className="text-sm text-[#717171] dark:text-neutral-400">
                    Cancel your upcoming trip at any time directly from My Trips.
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="border-b border-[#EBEBEB] pb-7 dark:border-neutral-800">
              <p className="line-clamp-4 whitespace-pre-line text-[15px] leading-relaxed text-[#222222] dark:text-neutral-200">
                {listing.description}
              </p>
              <button
                type="button"
                onClick={() => setDescModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline text-[#222222] dark:text-white"
              >
                Show more
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Amenities */}
            <div className="border-b border-[#EBEBEB] pb-8 dark:border-neutral-800">
              <h3 className="text-xl font-bold text-[#222222] dark:text-white">
                What this place offers
              </h3>
              <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {listing.amenities.slice(0, 10).map((am) => (
                  <div
                    key={am.id}
                    className="flex items-center gap-3.5 text-[15px] text-[#222222] dark:text-neutral-200"
                  >
                    <AmenityIcon iconKey={am.icon_key} className="h-5 w-5 text-[#222222] dark:text-neutral-300" />
                    <span>{am.name}</span>
                  </div>
                ))}
              </div>
              {listing.amenities.length > 0 && (
                <Button
                  variant="outline"
                  className="mt-6"
                  onClick={() => setAmenitiesModalOpen(true)}
                >
                  Show all {listing.amenities.length} amenities
                </Button>
              )}
            </div>

            {/* Availability Calendar */}
            <div ref={calendarSectionRef} className="pb-4">
              <h3 className="text-xl font-bold text-[#222222] dark:text-white">
                {quote
                  ? `${quote.nights} night${quote.nights === 1 ? "" : "s"} in ${listing.city}`
                  : "Select check-in date"}
              </h3>
              <p className="mt-1 text-sm text-[#717171] dark:text-neutral-400">
                {checkIn && checkOut
                  ? `${formatFullDate(checkIn)} – ${formatFullDate(checkOut)}`
                  : "Add your travel dates for exact pricing. Crossed-out dates are already booked."}
              </p>

              <div className="mt-5 overflow-x-auto">
                <DateRangeCalendar
                  checkIn={checkIn}
                  checkOut={checkOut}
                  bookedRanges={bookedRanges}
                  onChange={(ci, co) => {
                    setCheckIn(ci);
                    setCheckOut(co);
                  }}
                  numberOfMonths={2}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Booking Card */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 rounded-2xl border border-[#DDDDDD] bg-white p-6 shadow-airbnb-card dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-[22px] font-bold text-[#222222] dark:text-white">
                    {formatCurrency(listing.price_per_night)}
                  </span>{" "}
                  <span className="text-sm text-[#717171]">night</span>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  <span>{listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}</span>
                  <span className="text-[#717171]">· {listing.review_count} reviews</span>
                </div>
              </div>

              {/* Date + Guest Picker Box */}
              <div className="relative mt-5 rounded-xl border border-[#B0B0B0] dark:border-neutral-700">
                <div className="grid grid-cols-2 border-b border-[#B0B0B0] dark:border-neutral-700">
                  <button
                    type="button"
                    onClick={() => setInlineCalendarOpen((p) => !p)}
                    className="border-r border-[#B0B0B0] px-3.5 py-2.5 text-left dark:border-neutral-700"
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222] dark:text-neutral-300">
                      Check-in
                    </span>
                    <span className="text-sm text-[#222222] dark:text-white">
                      {checkIn ? formatFullDate(checkIn) : "Add date"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInlineCalendarOpen((p) => !p)}
                    className="px-3.5 py-2.5 text-left"
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222] dark:text-neutral-300">
                      Checkout
                    </span>
                    <span className="text-sm text-[#222222] dark:text-white">
                      {checkOut ? formatFullDate(checkOut) : "Add date"}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setGuestDropdownOpen((p) => !p)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
                >
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222] dark:text-neutral-300">
                      Guests
                    </span>
                    <span className="text-sm text-[#222222] dark:text-white">
                      {totalGuests} guest{totalGuests === 1 ? "" : "s"}
                      {infants > 0 ? `, ${infants} infant${infants > 1 ? "s" : ""}` : ""}
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform",
                      guestDropdownOpen && "rotate-180"
                    )}
                  />
                </button>

                {/* Inline Popover Calendar inside Booking Card */}
                {inlineCalendarOpen && (
                  <div className="absolute right-0 top-14 z-30 w-[340px] rounded-2xl border border-[#DDDDDD] bg-white p-4 shadow-airbnb-modal sm:w-[620px] dark:border-neutral-700 dark:bg-neutral-900">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-bold">Select dates</span>
                      <button
                        type="button"
                        onClick={() => setInlineCalendarOpen(false)}
                        className="rounded-full p-1 hover:bg-[#F7F7F7] dark:hover:bg-neutral-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <DateRangeCalendar
                      checkIn={checkIn}
                      checkOut={checkOut}
                      bookedRanges={bookedRanges}
                      onChange={(ci, co) => {
                        setCheckIn(ci);
                        setCheckOut(co);
                        if (ci && co) setInlineCalendarOpen(false);
                      }}
                      numberOfMonths={1}
                    />
                  </div>
                )}

                {/* Guests Stepper Dropdown */}
                {guestDropdownOpen && (
                  <div className="absolute inset-x-0 top-[calc(100%+4px)] z-30 rounded-2xl border border-[#DDDDDD] bg-white p-4 shadow-airbnb-modal dark:border-neutral-700 dark:bg-neutral-900">
                    <div className="divide-y divide-[#EBEBEB] dark:divide-neutral-800">
                      <Stepper
                        label="Adults"
                        subtitle="Age 13+"
                        value={adults}
                        min={1}
                        max={Math.max(1, listing.max_guests - childrenCount)}
                        onChange={setAdults}
                      />
                      <Stepper
                        label="Children"
                        subtitle="Ages 2–12"
                        value={childrenCount}
                        min={0}
                        max={Math.max(0, listing.max_guests - adults)}
                        onChange={setChildrenCount}
                      />
                      <Stepper
                        label="Infants"
                        subtitle="Under 2"
                        value={infants}
                        min={0}
                        max={5}
                        onChange={setInfants}
                      />
                    </div>
                    <p className="mt-2 text-xs text-[#717171]">
                      This place has a maximum of {listing.max_guests} guests, not including infants.
                    </p>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setGuestDropdownOpen(false)}
                        className="text-sm font-semibold underline"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {quoteError && (
                <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {quoteError}
                </p>
              )}

              <Button
                fullWidth
                size="lg"
                className="mt-4"
                loading={quoting}
                onClick={handleReserve}
              >
                {checkIn && checkOut ? "Reserve" : "Check availability"}
              </Button>

              <p className="mt-3 text-center text-xs text-[#717171]">
                You won&apos;t be charged yet
              </p>

              {/* Price Breakdown */}
              {quote && (
                <div className="mt-5 space-y-3 border-t border-[#EBEBEB] pt-5 text-sm dark:border-neutral-800">
                  <div className="flex justify-between">
                    <span className="underline">
                      {formatCurrencyExact(quote.nightly_rate)} × {quote.nights} night
                      {quote.nights === 1 ? "" : "s"}
                    </span>
                    <span>{formatCurrencyExact(quote.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="underline">Cleaning fee</span>
                    <span>{formatCurrencyExact(quote.cleaning_fee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="underline">Airbnb service fee</span>
                    <span>{formatCurrencyExact(quote.service_fee)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#EBEBEB] pt-4 text-base font-bold dark:border-neutral-800">
                    <span>Total before taxes</span>
                    <span>{formatCurrencyExact(quote.total_price)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Reviews Section */}
        <section
          id="reviews-section"
          className="mt-12 border-t border-[#EBEBEB] pt-10 dark:border-neutral-800"
        >
          <div className="flex items-center gap-2 text-2xl font-bold text-[#222222] dark:text-white">
            <Star className="h-6 w-6 fill-current" />
            <span>
              {listing.review_count > 0
                ? `${listing.rating_avg.toFixed(2)} · ${listing.review_count} review${listing.review_count === 1 ? "" : "s"}`
                : "No reviews yet"}
            </span>
          </div>

          {listing.review_count > 0 && (
            <>
              {/* Category Rating Bars */}
              <div className="mt-6 grid grid-cols-1 gap-x-16 gap-y-3 border-b border-[#EBEBEB] pb-8 sm:grid-cols-2 dark:border-neutral-800">
                {ratingBars.map((bar) => (
                  <div key={bar.label} className="flex items-center justify-between gap-4">
                    <span className="text-sm text-[#222222] dark:text-neutral-200">
                      {bar.label}
                    </span>
                    <div className="flex w-40 items-center gap-3">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#DDDDDD] dark:bg-neutral-700">
                        <div
                          className="h-full rounded-full bg-[#222222] dark:bg-white"
                          style={{ width: `${(bar.score / 5) * 100}%` }}
                        />
                      </div>
                      <span className="w-7 text-right text-xs font-semibold tabular-nums">
                        {bar.score.toFixed(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Review Cards */}
              <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
                {reviews.slice(0, 6).map((rev) => (
                  <div key={rev.id} className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          rev.user.avatar_url ||
                          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80"
                        }
                        alt={rev.user.name}
                        className="h-11 w-11 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#222222] dark:text-white">
                          {rev.user.name}
                        </div>
                        <div className="text-xs text-[#717171]">
                          {formatMonthYear(rev.created_at)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-3 w-3",
                            i < rev.rating
                              ? "fill-[#222222] text-[#222222] dark:fill-white dark:text-white"
                              : "text-[#DDDDDD]"
                          )}
                        />
                      ))}
                    </div>
                    <p className="text-sm leading-relaxed text-[#222222] dark:text-neutral-300">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>

              {reviews.length > 6 && (
                <Button
                  variant="outline"
                  className="mt-6"
                  onClick={() => setReviewsModalOpen(true)}
                >
                  Show all {reviews.length} reviews
                </Button>
              )}
            </>
          )}
        </section>

        {/* Map Section */}
        <section className="mt-12 border-t border-[#EBEBEB] pt-10 dark:border-neutral-800">
          <h3 className="text-xl font-bold text-[#222222] dark:text-white">
            Where you&apos;ll be
          </h3>
          <p className="mt-1 text-sm text-[#717171] dark:text-neutral-400">
            {listing.city}
            {listing.state ? `, ${listing.state}` : ""}, {listing.country}
          </p>
          <div className="mt-5 h-[380px] w-full overflow-hidden rounded-2xl border border-[#EBEBEB] dark:border-neutral-800">
            <ListingsMap
              listings={[listing]}
              center={[listing.latitude, listing.longitude]}
              zoom={13}
            />
          </div>
        </section>

        {/* Meet Your Host */}
        <section className="mt-12 border-t border-[#EBEBEB] pt-10 dark:border-neutral-800">
          <h3 className="text-xl font-bold text-[#222222] dark:text-white">
            Meet your Host
          </h3>
          <div className="mt-6 grid grid-cols-1 gap-8 rounded-3xl bg-[#F0EFE9] p-6 md:grid-cols-12 md:p-8 dark:bg-neutral-900">
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-6 text-center shadow-airbnb-card md:col-span-5 dark:bg-neutral-800">
              <img
                src={
                  listing.host.avatar_url ||
                  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80"
                }
                alt={listing.host.name}
                className="h-24 w-24 rounded-full object-cover"
              />
              <h4 className="mt-3 text-2xl font-bold text-[#222222] dark:text-white">
                {listing.host.name}
              </h4>
              <p className="text-xs font-semibold text-[#717171]">
                {listing.is_superhost ? "Superhost" : "Host"}
              </p>
              <div className="mt-4 flex w-full justify-around border-t border-[#EBEBEB] pt-4 text-left dark:border-neutral-700">
                <div>
                  <div className="text-lg font-bold">{listing.review_count}</div>
                  <div className="text-[11px] text-[#717171]">Reviews</div>
                </div>
                <div>
                  <div className="text-lg font-bold">
                    {listing.review_count > 0 ? listing.rating_avg.toFixed(1) : "5.0"} ★
                  </div>
                  <div className="text-[11px] text-[#717171]">Rating</div>
                </div>
                <div>
                  <div className="text-lg font-bold">4</div>
                  <div className="text-[11px] text-[#717171]">Years hosting</div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-4 md:col-span-7">
              <div>
                <h4 className="text-lg font-bold text-[#222222] dark:text-white">
                  {listing.host.name} is a {listing.is_superhost ? "Superhost" : "verified host"}
                </h4>
                <p className="mt-2 text-sm leading-relaxed text-[#222222] dark:text-neutral-300">
                  {listing.host.bio ||
                    "Committed to providing thoughtful hospitality, spotless spaces, and insider local recommendations."}
                </p>
                <div className="mt-4 space-y-1 text-sm text-[#717171] dark:text-neutral-400">
                  <p>Response rate: 100%</p>
                  <p>Responds within an hour</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Button
                  variant="dark"
                  onClick={() =>
                    setPlaceholderTopic({
                      title: "Message host",
                      description:
                        "Direct messaging with hosts is coming soon. You can include a note for the host during checkout!",
                    })
                  }
                >
                  Message host
                </Button>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#717171]">
                  <ShieldCheck className="h-4 w-4 text-[#FF385C]" />
                  Always communicate through Airbnb to protect your payment.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Things to know */}
        <section className="mt-12 border-t border-[#EBEBEB] pt-10 dark:border-neutral-800">
          <h3 className="text-xl font-bold text-[#222222] dark:text-white">
            Things to know
          </h3>
          <div className="mt-5 grid grid-cols-1 gap-8 text-sm sm:grid-cols-3">
            <div className="space-y-2">
              <div className="font-bold">House rules</div>
              <p className="text-[#717171]">Check-in after 3:00 PM</p>
              <p className="text-[#717171]">Checkout before 11:00 AM</p>
              <p className="text-[#717171]">{listing.max_guests} guests maximum</p>
            </div>
            <div className="space-y-2">
              <div className="font-bold">Safety &amp; property</div>
              <p className="text-[#717171]">Carbon monoxide alarm installed</p>
              <p className="text-[#717171]">Smoke alarm installed</p>
              <p className="text-[#717171]">Exterior security camera present</p>
            </div>
            <div className="space-y-2">
              <div className="font-bold">Cancellation policy</div>
              <p className="text-[#717171]">
                Free cancellation before check-in. Review full cancellation terms in checkout.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Fullscreen Photo Lightbox Modal */}
      {galleryOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black text-white"
          role="dialog"
          aria-modal="true"
          aria-label="Photo gallery"
        >
          <div className="flex items-center justify-between px-6 py-4">
            <button
              type="button"
              onClick={() => setGalleryOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-white/10"
            >
              <X className="h-5 w-5" />
              Close
            </button>
            <span className="text-sm font-medium">
              {galleryIndex + 1} / {images.length}
            </span>
            <div className="w-16" />
          </div>

          <div className="relative flex flex-1 items-center justify-center px-12 pb-8">
            <button
              type="button"
              onClick={() =>
                setGalleryIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))
              }
              aria-label="Previous photo"
              className="absolute left-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/50 hover:bg-white/20"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <img
              src={images[galleryIndex]?.url}
              alt={`${listing.title} ${galleryIndex + 1}`}
              className="max-h-[78vh] max-w-full rounded-xl object-contain"
            />

            <button
              type="button"
              onClick={() =>
                setGalleryIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))
              }
              aria-label="Next photo"
              className="absolute right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/50 hover:bg-white/20"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        </div>
      )}

      {/* Description Modal */}
      <Modal
        open={descModalOpen}
        onClose={() => setDescModalOpen(false)}
        title="About this space"
      >
        <p className="whitespace-pre-line text-sm leading-relaxed text-[#222222] dark:text-neutral-200">
          {listing.description}
        </p>
      </Modal>

      {/* Amenities Modal */}
      <Modal
        open={amenitiesModalOpen}
        onClose={() => setAmenitiesModalOpen(false)}
        title="What this place offers"
      >
        <div className="space-y-6">
          {Object.entries(groupedAmenities).map(([cat, ams]) => (
            <div key={cat}>
              <h4 className="mb-3 text-base font-bold text-[#222222] dark:text-white">
                {cat}
              </h4>
              <div className="divide-y divide-[#EBEBEB] dark:divide-neutral-800">
                {ams.map((am) => (
                  <div key={am.id} className="flex items-center gap-4 py-3.5 text-sm">
                    <AmenityIcon iconKey={am.icon_key} className="h-5 w-5 text-[#717171]" />
                    <span>{am.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* All Reviews Modal */}
      <Modal
        open={reviewsModalOpen}
        onClose={() => setReviewsModalOpen(false)}
        title={`${listing.review_count} reviews`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-6">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="border-b border-[#EBEBEB] pb-5 last:border-none dark:border-neutral-800"
            >
              <div className="flex items-center gap-3">
                <img
                  src={
                    rev.user.avatar_url ||
                    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80"
                  }
                  alt={rev.user.name}
                  className="h-10 w-10 rounded-full object-cover"
                />
                <div>
                  <div className="text-sm font-bold">{rev.user.name}</div>
                  <div className="text-xs text-[#717171]">
                    {formatMonthYear(rev.created_at)} · {rev.rating} ★
                  </div>
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#222222] dark:text-neutral-300">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      </Modal>

      <ComingSoonModal
        topic={placeholderTopic}
        onClose={() => setPlaceholderTopic(null)}
      />

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
