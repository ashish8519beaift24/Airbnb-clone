"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Heart, Star } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import type { ListingCard as ListingCardType } from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

interface ListingCardProps {
  listing: ListingCardType;
  searchQueryString?: string;
}

export function ListingCard({ listing, searchQueryString = "" }: ListingCardProps) {
  const { wishlistIds, toggleWishlist } = useAuth();
  const [imgIdx, setImgIdx] = useState(0);
  const [animatingHeart, setAnimatingHeart] = useState(false);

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
  const href = `/listings/${listing.id}${searchQueryString ? `?${searchQueryString}` : ""}`;

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleHeart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAnimatingHeart(true);
    window.setTimeout(() => setAnimatingHeart(false), 300);
    await toggleWishlist(listing.id);
  };

  return (
    <Link
      href={href}
      className="group flex flex-col gap-2.5 focus:outline-none"
    >
      {/* Image Carousel */}
      <div className="relative aspect-[20/19] w-full overflow-hidden rounded-xl bg-neutral-200 dark:bg-neutral-800">
        <img
          src={images[imgIdx]?.url}
          alt={listing.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />

        {/* Top-left Badge */}
        {(listing.is_guest_favorite || listing.is_superhost) && (
          <div className="pointer-events-none absolute left-3 top-3">
            <Badge variant={listing.is_guest_favorite ? "guest-favorite" : "superhost"}>
              {listing.is_guest_favorite ? "Guest favourite" : "Superhost"}
            </Badge>
          </div>
        )}

        {/* Top-right Wishlist Heart */}
        <button
          type="button"
          onClick={handleHeart}
          aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className={cn(
            "absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:scale-110",
            animatingHeart && "scale-125"
          )}
        >
          <Heart
            className={cn(
              "h-6 w-6 stroke-[2] drop-shadow",
              isWishlisted
                ? "fill-[#FF385C] text-[#FF385C]"
                : "fill-black/45 text-white"
            )}
          />
        </button>

        {/* Carousel Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] opacity-0 shadow-md transition hover:scale-105 hover:bg-white group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] opacity-0 shadow-md transition hover:scale-105 hover:bg-white group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Pagination Dots */}
        {images.length > 1 && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
            {images.slice(0, 5).map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "h-1.5 w-1.5 rounded-full transition-all",
                  imgIdx === idx ? "scale-110 bg-white" : "bg-white/60"
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[15px] font-semibold text-[#222222] dark:text-white">
            {listing.city}, {listing.country}
          </h3>
          <div className="flex shrink-0 items-center gap-1 text-sm text-[#222222] dark:text-white">
            <Star className="h-3.5 w-3.5 fill-current" />
            <span className="tabular-nums">
              {listing.review_count > 0 ? listing.rating_avg.toFixed(2) : "New"}
            </span>
          </div>
        </div>

        <p className="truncate text-sm text-[#717171] dark:text-neutral-400">
          {listing.title}
        </p>

        <p className="truncate text-sm text-[#717171] dark:text-neutral-400">
          {listing.max_guests} guests · {listing.bedrooms} bedroom
          {listing.bedrooms === 1 ? "" : "s"} · {listing.beds} bed
          {listing.beds === 1 ? "" : "s"}
        </p>

        <p className="mt-1 text-[15px] text-[#222222] dark:text-white">
          <span className="font-semibold">
            {formatCurrency(listing.price_per_night)}
          </span>{" "}
          <span className="font-normal">night</span>
        </p>
      </div>
    </Link>
  );
}
