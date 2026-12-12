"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, Star, Ticket } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import type { BookingTrip, MyTripsResponse } from "@/lib/types";
import { cn, formatCurrencyExact, formatFullDate } from "@/lib/utils";

type TripTab = "upcoming" | "past" | "cancelled";

export default function TripsPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [trips, setTrips] = useState<MyTripsResponse>({
    upcoming: [],
    past: [],
    cancelled: [],
  });
  const [activeTab, setActiveTab] = useState<TripTab>("upcoming");
  const [loading, setLoading] = useState(true);

  const [cancelTarget, setCancelTarget] = useState<BookingTrip | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<BookingTrip | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadTrips = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getMyTrips();
      setTrips(data);
    } catch {
      showToast("Failed to load your trips", "error");
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.cancelBooking(cancelTarget.id);
      showToast("Reservation cancelled", "info");
      setCancelTarget(null);
      await loadTrips();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not cancel booking",
        "error"
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    if (reviewComment.trim().length < 5) {
      showToast("Please write at least 5 characters for your review.", "error");
      return;
    }
    setSubmittingReview(true);
    try {
      await api.createReview(reviewTarget.listing_id, {
        rating: reviewRating,
        comment: reviewComment.trim(),
        booking_id: reviewTarget.id,
      });
      showToast("Thank you for your review!", "success");
      setReviewTarget(null);
      setReviewComment("");
      setReviewRating(5);
      await loadTrips();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not submit review",
        "error"
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const currentList = trips[activeTab];

  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearchBar={false} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10 md:px-10">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#222222] dark:text-white">
          Trips
        </h1>

        {!user ? (
          <div className="mt-8 rounded-2xl border border-[#DDDDDD] p-8 text-center dark:border-neutral-800">
            <h2 className="text-xl font-bold">Sign in to view your trips</h2>
            <p className="mt-2 text-sm text-[#717171]">
              View upcoming reservations, past stays, and confirmation codes.
            </p>
            <Button className="mt-5" onClick={openAuthModal}>
              Log in
            </Button>
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div className="mt-6 flex gap-6 border-b border-[#EBEBEB] dark:border-neutral-800">
              {(
                [
                  { id: "upcoming", label: "Upcoming", count: trips.upcoming.length },
                  { id: "past", label: "Past", count: trips.past.length },
                  { id: "cancelled", label: "Cancelled", count: trips.cancelled.length },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "border-b-2 pb-3 text-sm font-semibold transition",
                    activeTab === tab.id
                      ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                      : "border-transparent text-[#717171] hover:text-[#222222] dark:text-neutral-400"
                  )}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            {loading ? (
              <div className="mt-8 space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-40 w-full rounded-2xl" />
                ))}
              </div>
            ) : currentList.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]/60 p-10 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
                <h2 className="text-lg font-bold text-[#222222] dark:text-white">
                  No {activeTab} trips yet
                </h2>
                <p className="mt-2 text-sm text-[#717171]">
                  Time to dust off your bags and start planning your next adventure.
                </p>
                <Link href="/" className="mt-5 inline-block">
                  <Button variant="outline">Start searching</Button>
                </Link>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {currentList.map((trip) => (
                  <div
                    key={trip.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#DDDDDD] bg-white shadow-sm transition hover:shadow-airbnb-card sm:flex-row dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <Link
                      href={`/listings/${trip.listing_id}`}
                      className="h-48 w-full shrink-0 sm:h-auto sm:w-64"
                    >
                      <img
                        src={
                          trip.listing.images[0]?.url ||
                          "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80"
                        }
                        alt={trip.listing.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/listings/${trip.listing_id}`}
                              className="text-lg font-bold text-[#222222] hover:underline dark:text-white"
                            >
                              {trip.listing.title}
                            </Link>
                            <div className="mt-0.5 flex items-center gap-1.5 text-sm text-[#717171]">
                              <MapPin className="h-3.5 w-3.5" />
                              <span>
                                {trip.listing.city}, {trip.listing.country}
                              </span>
                            </div>
                          </div>

                          <Badge
                            variant={
                              trip.status === "cancelled"
                                ? "danger"
                                : trip.status === "completed"
                                  ? "neutral"
                                  : "success"
                            }
                          >
                            {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
                          </Badge>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#222222] dark:text-neutral-200">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-[#717171]" />
                            {formatFullDate(trip.check_in)} – {formatFullDate(trip.check_out)} ({trip.nights} nights)
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                            <Ticket className="h-4 w-4 text-[#717171]" />
                            {trip.confirmation_code}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EBEBEB] pt-4 dark:border-neutral-800">
                        <div className="text-sm">
                          <span className="text-[#717171]">Total: </span>
                          <span className="font-bold">
                            {formatCurrencyExact(trip.total_price)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Link href={`/listings/${trip.listing_id}`}>
                            <Button variant="outline" size="sm">
                              View place
                            </Button>
                          </Link>
                          {activeTab === "upcoming" && trip.status === "confirmed" && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setCancelTarget(trip)}
                            >
                              Cancel reservation
                            </Button>
                          )}
                          {activeTab === "past" && !trip.has_review && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setReviewTarget(trip);
                                setReviewRating(5);
                                setReviewComment("");
                              }}
                            >
                              Write a review
                            </Button>
                          )}
                          {activeTab === "past" && trip.has_review && (
                            <Badge variant="neutral">Reviewed</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Cancel Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel reservation?"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-[#717171]">
          Are you sure you want to cancel your stay at{" "}
          <span className="font-semibold text-[#222222] dark:text-white">
            {cancelTarget?.listing.title}
          </span>{" "}
          ({cancelTarget ? formatFullDate(cancelTarget.check_in) : ""} –{" "}
          {cancelTarget ? formatFullDate(cancelTarget.check_out) : ""})? These dates will be released immediately.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setCancelTarget(null)}>
            Keep trip
          </Button>
          <Button
            variant="danger"
            loading={cancelling}
            onClick={handleConfirmCancel}
          >
            Yes, cancel reservation
          </Button>
        </div>
      </Modal>

      {/* Write Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review ${reviewTarget?.listing.title || ""}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold">Overall rating</label>
            <div className="mt-2 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 transition hover:scale-110"
                >
                  <Star
                    className={cn(
                      "h-7 w-7",
                      star <= reviewRating
                        ? "fill-[#FF385C] text-[#FF385C]"
                        : "text-[#DDDDDD]"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold">Your review</label>
            <textarea
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share what you loved about the space, location, and host..."
              className="mt-2 w-full rounded-xl border border-[#B0B0B0] bg-transparent p-3 text-sm focus:border-[#222222] focus:outline-none dark:border-neutral-700 dark:focus:border-white"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submittingReview}>
              Submit review
            </Button>
          </div>
        </form>
      </Modal>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
