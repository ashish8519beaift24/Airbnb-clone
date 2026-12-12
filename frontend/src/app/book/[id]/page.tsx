"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  CreditCard,
  Lock,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { DateRangeCalendar } from "@/components/ui/DateRangeCalendar";
import { Stepper } from "@/components/ui/Stepper";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import type {
  BookedRange,
  Booking,
  ListingDetail,
  QuoteResponse,
} from "@/lib/types";
import {
  cn,
  formatCurrencyExact,
  formatDateRange,
  formatFullDate,
} from "@/lib/utils";

function CheckoutContent({ listingId }: { listingId: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [bookedRanges, setBookedRanges] = useState<BookedRange[]>([]);
  const [checkIn, setCheckIn] = useState<string>(
    searchParams.get("check_in") || ""
  );
  const [checkOut, setCheckOut] = useState<string>(
    searchParams.get("check_out") || ""
  );
  const [guests, setGuests] = useState<number>(
    Math.max(1, Number(searchParams.get("guests")) || 1)
  );

  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [payMethod, setPayMethod] = useState<"card" | "apple" | "paypal">("card");
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [expiry, setExpiry] = useState("08/28");
  const [cvv, setCvv] = useState("842");
  const [zip, setZip] = useState("90265");
  const [guestMessage, setGuestMessage] = useState("");

  const [editDatesOpen, setEditDatesOpen] = useState(false);
  const [editGuestsOpen, setEditGuestsOpen] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [detail, avail] = await Promise.all([
          api.getListing(listingId),
          api.getAvailability(listingId),
        ]);
        if (!active) return;
        setListing(detail);
        setBookedRanges(avail.booked_ranges);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load listing");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [listingId]);

  useEffect(() => {
    if (!listing || !checkIn || !checkOut) return;
    setError(null);
    api
      .getQuote({
        listing_id: listing.id,
        check_in: checkIn,
        check_out: checkOut,
        guests,
      })
      .then(setQuote)
      .catch((err) => {
        setQuote(null);
        setError(err instanceof ApiError ? err.message : "Invalid trip dates");
      });
  }, [listing, checkIn, checkOut, guests]);

  const handleConfirmAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    if (!user) {
      openAuthModal();
      return;
    }
    if (!checkIn || !checkOut) {
      setError("Please select check-in and check-out dates.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const booking = await api.createBooking({
        listing_id: listing.id,
        check_in: checkIn,
        check_out: checkOut,
        guests,
        guest_message: guestMessage.trim() || undefined,
      });
      setConfirmedBooking(booking);
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast(
        `Reservation confirmed! Code: ${booking.confirmation_code}`,
        "success"
      );
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Could not complete booking. Please try again.";
      setError(msg);
      showToast(msg, "error");
      // Refresh availability in case of 409 conflict
      api
        .getAvailability(listing.id)
        .then((a) => setBookedRanges(a.booked_ranges))
        .catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-12">
        <Skeleton className="h-10 w-64" />
        <div className="mt-8 grid gap-10 md:grid-cols-12">
          <Skeleton className="h-96 md:col-span-7" />
          <Skeleton className="h-96 md:col-span-5" />
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="text-2xl font-bold">Listing not found</h1>
        <Button className="mt-4" onClick={() => router.push("/")}>
          Back to Explore
        </Button>
      </div>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="rounded-3xl border border-[#EBEBEB] bg-white p-8 shadow-airbnb-card dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center gap-3 text-emerald-600">
            <CheckCircle2 className="h-10 w-10" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">
                Reservation confirmed
              </p>
              <h1 className="text-2xl font-extrabold text-[#222222] dark:text-white">
                You&apos;re going to {listing.city}!
              </h1>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-2xl bg-[#F7F7F7] p-4 dark:bg-neutral-800">
            <div>
              <span className="text-xs font-medium text-[#717171]">
                Confirmation code
              </span>
              <div className="text-lg font-extrabold tracking-wide text-[#222222] dark:text-white">
                {confirmedBooking.confirmation_code}
              </div>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Confirmed
            </span>
          </div>

          <div className="mt-6 flex flex-col gap-4 border-t border-[#EBEBEB] pt-6 sm:flex-row dark:border-neutral-800">
            <img
              src={
                listing.images[0]?.url ||
                "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80"
              }
              alt={listing.title}
              className="h-28 w-full rounded-xl object-cover sm:w-40"
            />
            <div className="space-y-1 text-sm">
              <div className="font-bold text-[#222222] dark:text-white">
                {listing.title}
              </div>
              <div className="text-[#717171]">
                {listing.city}, {listing.country}
              </div>
              <div className="pt-1 font-medium">
                {formatFullDate(confirmedBooking.check_in)} –{" "}
                {formatFullDate(confirmedBooking.check_out)} ({confirmedBooking.nights}{" "}
                nights)
              </div>
              <div className="text-[#717171]">
                {confirmedBooking.guests} guest{confirmedBooking.guests > 1 ? "s" : ""} · Total paid{" "}
                <span className="font-bold text-[#222222] dark:text-white">
                  {formatCurrencyExact(confirmedBooking.total_price)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              variant="primary"
              size="lg"
              onClick={() => router.push("/trips")}
            >
              View My Trips
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => router.push(`/listings/${listing.id}`)}
            >
              Back to listing
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1120px] px-6 py-10 md:px-10">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#F7F7F7] dark:hover:bg-neutral-800"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold tracking-tight md:text-[30px]">
          Confirm and pay
        </h1>
      </div>

      <form
        onSubmit={handleConfirmAndPay}
        className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12"
      >
        {/* Left Column */}
        <div className="space-y-8 lg:col-span-7">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Your Trip */}
          <div className="border-b border-[#EBEBEB] pb-6 dark:border-neutral-800">
            <h2 className="text-xl font-bold">Your trip</h2>
            <div className="mt-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">Dates</div>
                <div className="text-sm text-[#717171]">
                  {checkIn && checkOut
                    ? formatDateRange(checkIn, checkOut)
                    : "Select dates"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditDatesOpen(true)}
                className="text-sm font-bold underline"
              >
                Edit
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold">Guests</div>
                <div className="text-sm text-[#717171]">
                  {guests} guest{guests > 1 ? "s" : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditGuestsOpen(true)}
                className="text-sm font-bold underline"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Pay with (Mocked) */}
          <div className="border-b border-[#EBEBEB] pb-6 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Pay with</h2>
              <span className="inline-flex items-center gap-1 text-xs text-[#717171]">
                <Lock className="h-3.5 w-3.5" />
                Mocked checkout (no real charge)
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[
                { id: "card", label: "Credit or debit card" },
                { id: "apple", label: "Apple Pay" },
                { id: "paypal", label: "PayPal" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayMethod(m.id as "card" | "apple" | "paypal")}
                  className={cn(
                    "rounded-xl border px-3 py-3 text-xs font-semibold transition",
                    payMethod === m.id
                      ? "border-2 border-[#222222] bg-[#F7F7F7] dark:border-white dark:bg-neutral-800"
                      : "border-[#DDDDDD] dark:border-neutral-700"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {payMethod === "card" && (
              <div className="mt-4 overflow-hidden rounded-xl border border-[#B0B0B0] dark:border-neutral-700">
                <div className="flex items-center gap-2 border-b border-[#B0B0B0] px-3.5 py-2.5 dark:border-neutral-700">
                  <CreditCard className="h-4 w-4 text-[#717171]" />
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    aria-label="Card number"
                    className="w-full bg-transparent text-sm focus:outline-none"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 border-b border-[#B0B0B0] dark:border-neutral-700">
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="MM/YY"
                    aria-label="Expiration"
                    className="border-r border-[#B0B0B0] bg-transparent px-3.5 py-2.5 text-sm focus:outline-none dark:border-neutral-700"
                    required
                  />
                  <input
                    type="text"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    placeholder="CVV"
                    aria-label="Security code"
                    className="bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                    required
                  />
                </div>
                <input
                  type="text"
                  value={zip}
                  onChange={(e) => setZip(e.target.value)}
                  placeholder="ZIP code"
                  aria-label="Postal code"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                  required
                />
              </div>
            )}
          </div>

          {/* Message to host */}
          <div className="border-b border-[#EBEBEB] pb-6 dark:border-neutral-800">
            <h2 className="text-xl font-bold">Write a message to the host</h2>
            <p className="mt-1 text-sm text-[#717171]">
              Let {listing.host.name} know why you&apos;re traveling and when you plan to arrive.
            </p>
            <textarea
              rows={3}
              value={guestMessage}
              onChange={(e) => setGuestMessage(e.target.value)}
              placeholder={`Hi ${listing.host.name}, looking forward to staying at your place!`}
              className="mt-3 w-full rounded-xl border border-[#B0B0B0] bg-transparent p-3.5 text-sm focus:border-[#222222] focus:outline-none dark:border-neutral-700 dark:focus:border-white"
            />
          </div>

          {/* Cancellation policy & ground rules */}
          <div className="space-y-4 border-b border-[#EBEBEB] pb-6 text-sm dark:border-neutral-800">
            <h2 className="text-xl font-bold">Cancellation policy</h2>
            <p className="text-[#717171]">
              Free cancellation before check-in. You can cancel anytime from your Trips dashboard for a full refund in this demo.
            </p>
            <div className="flex items-start gap-2.5 rounded-xl bg-[#F7F7F7] p-3.5 text-xs text-[#717171] dark:bg-neutral-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF385C]" />
              <span>
                By selecting the button below, I agree to the Host&apos;s House Rules, Ground rules for guests, and Airbnb&apos;s Rebooking and Refund Policy.
              </span>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            loading={submitting}
            disabled={!quote || Boolean(error)}
            className="w-full sm:w-auto sm:px-10"
          >
            Confirm and pay
          </Button>
        </div>

        {/* Right Column: Sticky Price Summary Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 rounded-2xl border border-[#DDDDDD] bg-white p-6 shadow-airbnb-card dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex gap-4 border-b border-[#EBEBEB] pb-5 dark:border-neutral-800">
              <img
                src={
                  listing.images[0]?.url ||
                  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80"
                }
                alt={listing.title}
                className="h-24 w-28 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs text-[#717171]">{listing.place_type}</div>
                <div className="line-clamp-2 text-sm font-semibold text-[#222222] dark:text-white">
                  {listing.title}
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs font-semibold">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}
                  </span>
                  <span className="text-[#717171]">({listing.review_count} reviews)</span>
                </div>
              </div>
            </div>

            {quote ? (
              <div className="mt-5 space-y-3 text-sm">
                <h3 className="text-base font-bold">Price details</h3>
                <div className="flex justify-between">
                  <span>
                    {formatCurrencyExact(quote.nightly_rate)} × {quote.nights} night
                    {quote.nights === 1 ? "" : "s"}
                  </span>
                  <span>{formatCurrencyExact(quote.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cleaning fee</span>
                  <span>{formatCurrencyExact(quote.cleaning_fee)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Airbnb service fee</span>
                  <span>{formatCurrencyExact(quote.service_fee)}</span>
                </div>
                <div className="flex justify-between border-t border-[#EBEBEB] pt-4 text-base font-bold dark:border-neutral-800">
                  <span>Total (USD)</span>
                  <span>{formatCurrencyExact(quote.total_price)}</span>
                </div>
              </div>
            ) : (
              <p className="mt-5 text-sm text-[#717171]">
                Select valid dates to view your total price breakdown.
              </p>
            )}
          </div>
        </div>
      </form>

      {/* Edit Dates Modal */}
      <Modal
        open={editDatesOpen}
        onClose={() => setEditDatesOpen(false)}
        title="Edit trip dates"
        maxWidthClass="max-w-2xl"
      >
        <DateRangeCalendar
          checkIn={checkIn || undefined}
          checkOut={checkOut || undefined}
          bookedRanges={bookedRanges}
          onChange={(ci, co) => {
            setCheckIn(ci || "");
            setCheckOut(co || "");
          }}
          numberOfMonths={2}
        />
        <div className="mt-4 flex justify-end">
          <Button variant="dark" onClick={() => setEditDatesOpen(false)}>
            Save dates
          </Button>
        </div>
      </Modal>

      {/* Edit Guests Modal */}
      <Modal
        open={editGuestsOpen}
        onClose={() => setEditGuestsOpen(false)}
        title="Edit guests"
        maxWidthClass="max-w-sm"
      >
        <Stepper
          label="Guests"
          subtitle={`Max ${listing.max_guests} guests`}
          value={guests}
          min={1}
          max={listing.max_guests}
          onChange={setGuests}
        />
        <div className="mt-4 flex justify-end">
          <Button variant="dark" onClick={() => setEditGuestsOpen(false)}>
            Save
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default function BookListingPage({ params }: { params: { id: string } }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearchBar={false} />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-5xl px-6 py-12">
              <Skeleton className="h-96 w-full rounded-2xl" />
            </div>
          }
        >
          <CheckoutContent listingId={Number(params.id)} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
