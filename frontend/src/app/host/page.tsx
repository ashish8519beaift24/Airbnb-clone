"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  DollarSign,
  Edit3,
  ExternalLink,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { ListingWizardModal } from "@/components/host/ListingWizardModal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import type {
  Amenity,
  HostBooking,
  ListingCard,
  ListingDetail,
} from "@/lib/types";
import {
  cn,
  formatCurrency,
  formatCurrencyExact,
  formatFullDate,
} from "@/lib/utils";

export default function HostDashboardPage() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<"listings" | "reservations">("listings");
  const [listings, setListings] = useState<ListingCard[]>([]);
  const [bookings, setBookings] = useState<HostBooking[]>([]);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [loading, setLoading] = useState(true);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<ListingDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ListingCard | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [hostListings, hostBookings, allAmenities] = await Promise.all([
        api.getHostListings(),
        api.getHostBookings(),
        api.getAmenities(),
      ]);
      setListings(hostListings);
      setBookings(hostBookings);
      setAmenities(allAmenities);
    } catch {
      showToast("Failed to load host dashboard", "error");
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const activeBookings = bookings.filter((b) => b.status !== "cancelled");
    const revenue = activeBookings.reduce((sum, b) => sum + b.total_price, 0);
    const rated = listings.filter((l) => l.review_count > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, l) => sum + l.rating_avg, 0) / rated.length
        : 0;
    return {
      totalListings: listings.length,
      upcomingCount: bookings.filter((b) => b.status === "confirmed").length,
      revenue,
      avgRating,
    };
  }, [listings, bookings]);

  const handleEdit = async (listingId: number) => {
    try {
      const detail = await api.getListing(listingId);
      setEditingListing(detail);
      setWizardOpen(true);
    } catch {
      showToast("Could not load listing details", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteListing(deleteTarget.id);
      showToast("Listing deleted", "info");
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not delete listing",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearchBar={false} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#222222] dark:text-white">
              Host dashboard
            </h1>
            <p className="mt-1 text-sm text-[#717171]">
              {user
                ? `Welcome back, ${user.name}. Manage your listings and guest reservations.`
                : "Sign in to manage your properties."}
            </p>
          </div>
          {user && (
            <Button
              variant="primary"
              size="lg"
              onClick={() => {
                setEditingListing(null);
                setWizardOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create listing
            </Button>
          )}
        </div>

        {!user ? (
          <div className="mt-8 rounded-2xl border border-[#DDDDDD] p-10 text-center dark:border-neutral-800">
            <h2 className="text-xl font-bold">Sign in to start hosting</h2>
            <p className="mt-2 text-sm text-[#717171]">
              Switch to a seeded host account (like Maya Lin) or create a listing with any account.
            </p>
            <Button className="mt-5" onClick={openAuthModal}>
              Choose account
            </Button>
          </div>
        ) : loading ? (
          <div className="mt-8 space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-2xl border border-[#EBEBEB] bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex items-center justify-between text-xs font-semibold text-[#717171]">
                  <span>Active listings</span>
                  <Building2 className="h-4 w-4 text-[#FF385C]" />
                </div>
                <div className="mt-2 text-2xl font-extrabold">{stats.totalListings}</div>
              </div>
              <div className="rounded-2xl border border-[#EBEBEB] bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex items-center justify-between text-xs font-semibold text-[#717171]">
                  <span>Upcoming bookings</span>
                  <CalendarCheck className="h-4 w-4 text-[#FF385C]" />
                </div>
                <div className="mt-2 text-2xl font-extrabold">{stats.upcomingCount}</div>
              </div>
              <div className="rounded-2xl border border-[#EBEBEB] bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex items-center justify-between text-xs font-semibold text-[#717171]">
                  <span>Gross revenue</span>
                  <DollarSign className="h-4 w-4 text-[#FF385C]" />
                </div>
                <div className="mt-2 text-2xl font-extrabold">
                  {formatCurrency(stats.revenue)}
                </div>
              </div>
              <div className="rounded-2xl border border-[#EBEBEB] bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex items-center justify-between text-xs font-semibold text-[#717171]">
                  <span>Avg rating</span>
                  <Star className="h-4 w-4 fill-[#FF385C] text-[#FF385C]" />
                </div>
                <div className="mt-2 text-2xl font-extrabold">
                  {stats.avgRating > 0 ? stats.avgRating.toFixed(2) : "—"}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="mt-8 flex gap-6 border-b border-[#EBEBEB] dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setTab("listings")}
                className={cn(
                  "border-b-2 pb-3 text-sm font-semibold transition",
                  tab === "listings"
                    ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                    : "border-transparent text-[#717171] hover:text-[#222222]"
                )}
              >
                Listings ({listings.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("reservations")}
                className={cn(
                  "border-b-2 pb-3 text-sm font-semibold transition",
                  tab === "reservations"
                    ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                    : "border-transparent text-[#717171] hover:text-[#222222]"
                )}
              >
                Reservations ({bookings.length})
              </button>
            </div>

            {/* Listings Tab */}
            {tab === "listings" && (
              <div className="mt-6">
                {listings.length === 0 ? (
                  <div className="rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]/60 p-12 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
                    <h2 className="text-lg font-bold">No listings yet</h2>
                    <p className="mt-2 text-sm text-[#717171]">
                      Publish your first home or switch to a host account like Maya Lin to inspect existing listings.
                    </p>
                    <div className="mt-5 flex justify-center gap-3">
                      <Button
                        onClick={() => {
                          setEditingListing(null);
                          setWizardOpen(true);
                        }}
                      >
                        Create your first listing
                      </Button>
                      <Button variant="outline" onClick={openAuthModal}>
                        Switch to host user
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {listings.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DDDDDD] bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={
                              item.images[0]?.url ||
                              "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80"
                            }
                            alt={item.title}
                            className="h-20 w-28 shrink-0 rounded-xl object-cover"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-[#222222] dark:text-white">
                                {item.title}
                              </h3>
                              <Badge variant="neutral">{item.category}</Badge>
                            </div>
                            <p className="mt-0.5 text-xs text-[#717171]">
                              {item.city}, {item.country} · {item.max_guests} guests ·{" "}
                              {item.bedrooms} bd · {item.beds} beds
                            </p>
                            <div className="mt-1 flex items-center gap-3 text-sm font-semibold">
                              <span>{formatCurrency(item.price_per_night)} / night</span>
                              <span className="inline-flex items-center gap-1 text-xs font-normal text-[#717171]">
                                <Star className="h-3.5 w-3.5 fill-current text-[#222222] dark:text-white" />
                                {item.review_count > 0
                                  ? `${item.rating_avg.toFixed(2)} (${item.review_count})`
                                  : "New"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/listings/${item.id}`}>
                            <Button variant="ghost" size="sm">
                              <ExternalLink className="h-4 w-4" />
                              View
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(item.id)}
                          >
                            <Edit3 className="h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Reservations Tab */}
            {tab === "reservations" && (
              <div className="mt-6 overflow-hidden rounded-2xl border border-[#EBEBEB] bg-white dark:border-neutral-800 dark:bg-neutral-900">
                {bookings.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#717171]">
                    No reservations for your listings yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#EBEBEB] bg-[#F7F7F7] text-xs uppercase text-[#717171] dark:border-neutral-800 dark:bg-neutral-800/60">
                        <tr>
                          <th className="px-4 py-3.5">Guest</th>
                          <th className="px-4 py-3.5">Listing</th>
                          <th className="px-4 py-3.5">Dates</th>
                          <th className="px-4 py-3.5">Code</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBEBEB] dark:divide-neutral-800">
                        {bookings.map((b) => (
                          <tr key={b.id} className="hover:bg-[#F7F7F7]/50 dark:hover:bg-neutral-800/30">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={
                                    b.guest.avatar_url ||
                                    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80"
                                  }
                                  alt={b.guest.name}
                                  className="h-8 w-8 rounded-full object-cover"
                                />
                                <div>
                                  <div className="font-semibold">{b.guest.name}</div>
                                  <div className="text-xs text-[#717171]">
                                    {b.guests} guest{b.guests > 1 ? "s" : ""}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <Link
                                href={`/listings/${b.listing_id}`}
                                className="font-medium hover:underline"
                              >
                                {b.listing_title}
                              </Link>
                              <div className="text-xs text-[#717171]">
                                {b.listing_city}, {b.listing_country}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                              {formatFullDate(b.check_in)} – {formatFullDate(b.check_out)}
                              <div className="text-[#717171]">{b.nights} nights</div>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-xs">
                              {b.confirmation_code}
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge
                                variant={
                                  b.status === "cancelled"
                                    ? "danger"
                                    : b.status === "completed"
                                      ? "neutral"
                                      : "success"
                                }
                              >
                                {b.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold">
                              {formatCurrencyExact(b.total_price)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <ListingWizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        editingListing={editingListing}
        amenities={amenities}
        onSaved={loadData}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete listing?"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-[#717171]">
          Are you sure you want to permanently delete{" "}
          <span className="font-semibold text-[#222222] dark:text-white">
            {deleteTarget?.title}
          </span>
          ? This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={deleting}
            onClick={handleConfirmDelete}
          >
            Delete listing
          </Button>
        </div>
      </Modal>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
