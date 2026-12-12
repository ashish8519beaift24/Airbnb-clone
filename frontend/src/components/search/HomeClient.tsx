"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { List, Loader2, Map as MapIcon, RefreshCw, SearchX, WifiOff } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CategoryBar } from "@/components/search/CategoryBar";
import { FiltersModal } from "@/components/search/FiltersModal";
import { ListingCard } from "@/components/listing/ListingCard";
import { ListingCardSkeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { api, subscribeWakeState } from "@/lib/api";
import type { Amenity, ListingCard as ListingCardType, SearchFilters } from "@/lib/types";
import { cn, formatDateRange } from "@/lib/utils";

const ListingsMap = dynamic(() => import("@/components/listing/ListingsMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#F7F7F7] text-sm text-[#717171] dark:bg-neutral-900">
      Loading map...
    </div>
  ),
});

function parseFiltersFromParams(sp: URLSearchParams): SearchFilters {
  const num = (k: string) => {
    const v = sp.get(k);
    return v && !Number.isNaN(Number(v)) ? Number(v) : undefined;
  };
  return {
    location: sp.get("location") || undefined,
    check_in: sp.get("check_in") || undefined,
    check_out: sp.get("check_out") || undefined,
    guests: num("guests"),
    min_price: num("min_price"),
    max_price: num("max_price"),
    property_type: sp.get("property_type") || undefined,
    place_type: sp.get("place_type") || undefined,
    category: sp.get("category") || undefined,
    amenities: sp.get("amenities") || undefined,
    bedrooms: num("bedrooms"),
    beds: num("beds"),
    bathrooms: num("bathrooms"),
    superhost_only: sp.get("superhost_only") === "true" || undefined,
    sort: sp.get("sort") || undefined,
  };
}

function buildSearchParams(filters: SearchFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (filters.location) sp.set("location", filters.location);
  if (filters.check_in) sp.set("check_in", filters.check_in);
  if (filters.check_out) sp.set("check_out", filters.check_out);
  if (filters.guests) sp.set("guests", String(filters.guests));
  if (filters.min_price !== undefined) sp.set("min_price", String(filters.min_price));
  if (filters.max_price !== undefined) sp.set("max_price", String(filters.max_price));
  if (filters.property_type) sp.set("property_type", filters.property_type);
  if (filters.place_type && filters.place_type !== "any") sp.set("place_type", filters.place_type);
  if (filters.category && filters.category !== "All") sp.set("category", filters.category);
  if (filters.amenities) sp.set("amenities", filters.amenities);
  if (filters.bedrooms) sp.set("bedrooms", String(filters.bedrooms));
  if (filters.beds) sp.set("beds", String(filters.beds));
  if (filters.bathrooms) sp.set("bathrooms", String(filters.bathrooms));
  if (filters.superhost_only) sp.set("superhost_only", "true");
  if (filters.sort) sp.set("sort", filters.sort);
  return sp;
}

export function HomeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters = useMemo(
    () => parseFiltersFromParams(new URLSearchParams(searchParams.toString())),
    [searchParams]
  );

  const [items, setItems] = useState<ListingCardType[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wakingServer, setWakingServer] = useState(false);

  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeWakeState(setWakingServer), []);

  useEffect(() => {
    api
      .getAmenities()
      .then(setAmenities)
      .catch(() => setAmenities([]));
  }, []);

  const fetchListings = useCallback(
    async (pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await api.getListings({
          ...filters,
          page: pageNum,
          page_size: 20,
        });
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotal(res.total);
        setPage(res.page);
        setHasMore(res.has_more);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load listings");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    fetchListings(1, false);
  }, [fetchListings]);

  // Infinite scroll IntersectionObserver
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || loadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchListings(page + 1, true);
        }
      },
      { rootMargin: "240px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, page, fetchListings]);

  const applyFilters = (next: SearchFilters) => {
    const sp = buildSearchParams(next);
    const qs = sp.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });
  };

  const clearAllFilters = () => {
    router.replace("/", { scroll: false });
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.place_type) count++;
    if (filters.min_price !== undefined || filters.max_price !== undefined) count++;
    if (filters.bedrooms) count++;
    if (filters.beds) count++;
    if (filters.bathrooms) count++;
    if (filters.property_type) count++;
    if (filters.amenities) count++;
    if (filters.superhost_only) count++;
    if (filters.sort) count++;
    return count;
  }, [filters]);

  const carryParams = useMemo(() => {
    const sp = new URLSearchParams();
    if (filters.check_in) sp.set("check_in", filters.check_in);
    if (filters.check_out) sp.set("check_out", filters.check_out);
    if (filters.guests) sp.set("guests", String(filters.guests));
    return sp.toString();
  }, [filters]);

  const hasAnyActiveCriteria = Boolean(
    filters.location ||
      filters.check_in ||
      filters.guests ||
      (filters.category && filters.category !== "All") ||
      activeFilterCount > 0
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        filters={filters}
        onApplyFilters={applyFilters}
        onOpenMobileFilters={() => setFiltersOpen(true)}
      />

      <CategoryBar
        selectedCategory={filters.category || "All"}
        onSelectCategory={(category) =>
          applyFilters({
            ...filters,
            category: category === "All" ? undefined : category,
          })
        }
        activeFilterCount={activeFilterCount}
        onOpenFilters={() => setFiltersOpen(true)}
      />

      <main className="mx-auto w-full max-w-airbnb flex-1 px-6 pb-20 pt-6 md:px-10 xl:px-20">
        {/* Active search / filter summary */}
        {hasAnyActiveCriteria && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#222222] dark:text-neutral-200">
              <span className="font-semibold">
                {loading ? "Searching..." : `${total} place${total === 1 ? "" : "s"}`}
              </span>
              {filters.location && (
                <span className="rounded-full bg-[#F7F7F7] px-3 py-1 text-xs font-medium dark:bg-neutral-800">
                  in {filters.location}
                </span>
              )}
              {filters.check_in && filters.check_out && (
                <span className="rounded-full bg-[#F7F7F7] px-3 py-1 text-xs font-medium dark:bg-neutral-800">
                  {formatDateRange(filters.check_in, filters.check_out)}
                </span>
              )}
              {filters.guests && (
                <span className="rounded-full bg-[#F7F7F7] px-3 py-1 text-xs font-medium dark:bg-neutral-800">
                  {filters.guests} guest{filters.guests > 1 ? "s" : ""}
                </span>
              )}
              {filters.category && filters.category !== "All" && (
                <span className="rounded-full bg-[#F7F7F7] px-3 py-1 text-xs font-medium dark:bg-neutral-800">
                  {filters.category}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold underline text-[#222222] hover:text-[#FF385C] dark:text-white"
            >
              Clear all filters
            </button>
          </div>
        )}

        {wakingServer && loading && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7] px-5 py-3.5 text-sm font-medium text-[#222222] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#FF385C]" />
            <span>Waking up the server, this can take up to a minute…</span>
          </div>
        )}

        <div className={cn(showMap ? "grid grid-cols-1 gap-6 lg:grid-cols-12" : "")}>
          {/* Grid Column */}
          <div className={cn(showMap ? "hidden lg:block lg:col-span-7" : "")}>
            {loading ? (
              <div
                className={cn(
                  "grid gap-x-6 gap-y-10",
                  showMap
                    ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                    : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
                )}
              >
                {Array.from({ length: 12 }).map((_, idx) => (
                  <ListingCardSkeleton key={idx} />
                ))}
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]/60 px-6 py-20 text-center dark:border-neutral-800 dark:bg-neutral-900/40">
                <WifiOff className="h-12 w-12 text-[#717171]" />
                <h2 className="mt-4 text-xl font-bold text-[#222222] dark:text-white">
                  Could not connect to the server
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#717171] dark:text-neutral-400">
                  {error}. Please check your connection or retry in a moment.
                </p>
                <div className="mt-6">
                  <Button variant="dark" onClick={() => fetchListings(1, false)}>
                    <RefreshCw className="h-4 w-4" />
                    Retry
                  </Button>
                </div>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]/50 px-6 py-20 text-center dark:border-neutral-800 dark:bg-neutral-900/40">
                <SearchX className="h-12 w-12 text-[#717171]" />
                <h2 className="mt-4 text-xl font-bold text-[#222222] dark:text-white">
                  No exact matches
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#717171] dark:text-neutral-400">
                  Try changing or removing some of your filters, adjusting your dates, or searching a broader destination.
                </p>
                <div className="mt-6">
                  <Button variant="dark" onClick={clearAllFilters}>
                    Remove all filters
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div
                  className={cn(
                    "grid gap-x-6 gap-y-10",
                    showMap
                      ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                      : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
                  )}
                >
                  {items.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      searchQueryString={carryParams}
                    />
                  ))}
                </div>

                {/* Infinite scroll sentinel & Show more fallback */}
                <div ref={sentinelRef} className="mt-12 flex flex-col items-center gap-4">
                  {loadingMore && (
                    <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <ListingCardSkeleton key={i} />
                      ))}
                    </div>
                  )}
                  {hasMore && !loadingMore && (
                    <div className="flex flex-col items-center gap-2">
                      <p className="text-sm font-medium text-[#717171]">
                        Showing {items.length} of {total} stays
                      </p>
                      <Button
                        variant="dark"
                        size="lg"
                        onClick={() => fetchListings(page + 1, true)}
                      >
                        Show more
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Interactive Map Split Column */}
          {showMap && (
            <div className="h-[calc(100vh-220px)] min-h-[420px] lg:sticky lg:top-[170px] lg:col-span-5 lg:h-[calc(100vh-195px)]">
              <ListingsMap listings={items} />
            </div>
          )}
        </div>
      </main>

      {/* Floating Show Map / Show List Pill */}
      <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 md:bottom-10">
        <button
          type="button"
          onClick={() => setShowMap((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-full bg-[#222222] px-5 py-3 text-sm font-semibold text-white shadow-airbnb-modal transition hover:scale-105 hover:bg-black dark:bg-white dark:text-[#222222]"
        >
          {showMap ? (
            <>
              <span>Show list</span>
              <List className="h-4 w-4" />
            </>
          ) : (
            <>
              <span>Show map</span>
              <MapIcon className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      <FiltersModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        amenities={amenities}
        onApply={applyFilters}
      />

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
