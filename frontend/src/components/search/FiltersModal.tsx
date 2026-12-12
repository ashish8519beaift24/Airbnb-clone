"use client";

import React, { useEffect, useState } from "react";
import { Award, Check } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { AmenityIcon } from "@/components/ui/CategoryIcon";
import { api } from "@/lib/api";
import { PLACE_TYPES, PROPERTY_TYPES } from "@/lib/constants";
import type { Amenity, SearchFilters } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FiltersModalProps {
  open: boolean;
  onClose: () => void;
  filters: SearchFilters;
  amenities: Amenity[];
  onApply: (next: SearchFilters) => void;
}

const HISTOGRAM_BARS = [
  14, 22, 35, 58, 72, 90, 96, 84, 70, 62, 50, 44, 38, 30, 26, 20, 18, 12, 10, 8,
];

export function FiltersModal({
  open,
  onClose,
  filters,
  amenities,
  onApply,
}: FiltersModalProps) {
  const [placeType, setPlaceType] = useState<string>(filters.place_type || "any");
  const [minPrice, setMinPrice] = useState<number>(filters.min_price ?? 50);
  const [maxPrice, setMaxPrice] = useState<number>(filters.max_price ?? 2000);
  const [bedrooms, setBedrooms] = useState<number>(filters.bedrooms ?? 0);
  const [beds, setBeds] = useState<number>(filters.beds ?? 0);
  const [bathrooms, setBathrooms] = useState<number>(filters.bathrooms ?? 0);
  const [selectedProps, setSelectedProps] = useState<string[]>(
    filters.property_type ? filters.property_type.split(",") : []
  );
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(
    filters.amenities ? filters.amenities.split(",") : []
  );
  const [superhostOnly, setSuperhostOnly] = useState<boolean>(
    Boolean(filters.superhost_only)
  );
  const [sort, setSort] = useState<string>(filters.sort || "");
  const [previewCount, setPreviewCount] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setPlaceType(filters.place_type || "any");
    setMinPrice(filters.min_price ?? 50);
    setMaxPrice(filters.max_price ?? 2000);
    setBedrooms(filters.bedrooms ?? 0);
    setBeds(filters.beds ?? 0);
    setBathrooms(filters.bathrooms ?? 0);
    setSelectedProps(filters.property_type ? filters.property_type.split(",") : []);
    setSelectedAmenities(filters.amenities ? filters.amenities.split(",") : []);
    setSuperhostOnly(Boolean(filters.superhost_only));
    setSort(filters.sort || "");
  }, [open, filters]);

  const buildDraftFilters = (): SearchFilters => ({
    ...filters,
    place_type: placeType !== "any" ? placeType : undefined,
    min_price: minPrice > 50 ? minPrice : undefined,
    max_price: maxPrice < 2000 ? maxPrice : undefined,
    bedrooms: bedrooms > 0 ? bedrooms : undefined,
    beds: beds > 0 ? beds : undefined,
    bathrooms: bathrooms > 0 ? bathrooms : undefined,
    property_type: selectedProps.length > 0 ? selectedProps.join(",") : undefined,
    amenities: selectedAmenities.length > 0 ? selectedAmenities.join(",") : undefined,
    superhost_only: superhostOnly || undefined,
    sort: sort || undefined,
  });

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.getListings({
          ...buildDraftFilters(),
          page: 1,
          page_size: 1,
        });
        if (active) setPreviewCount(res.total);
      } catch {
        if (active) setPreviewCount(null);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    open,
    placeType,
    minPrice,
    maxPrice,
    bedrooms,
    beds,
    bathrooms,
    selectedProps,
    selectedAmenities,
    superhostOnly,
    sort,
  ]);

  const togglePropertyType = (pt: string) => {
    setSelectedProps((prev) =>
      prev.includes(pt) ? prev.filter((x) => x !== pt) : [...prev, pt]
    );
  };

  const toggleAmenity = (idStr: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr]
    );
  };

  const handleClear = () => {
    setPlaceType("any");
    setMinPrice(50);
    setMaxPrice(2000);
    setBedrooms(0);
    setBeds(0);
    setBathrooms(0);
    setSelectedProps([]);
    setSelectedAmenities([]);
    setSuperhostOnly(false);
    setSort("");
  };

  const handleApply = () => {
    onApply(buildDraftFilters());
    onClose();
  };

  const roomOptions = [0, 1, 2, 3, 4, 5];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Filters"
      maxWidthClass="max-w-3xl"
      footer={
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleClear}
            className="text-sm font-semibold underline text-[#222222] hover:text-black dark:text-white"
          >
            Clear all
          </button>
          <Button variant="dark" size="lg" onClick={handleApply}>
            Show {previewCount !== null ? `${previewCount} ` : ""}places
          </Button>
        </div>
      }
    >
      <div className="space-y-8 divide-y divide-[#EBEBEB] dark:divide-neutral-800">
        {/* Type of place */}
        <div>
          <h3 className="text-lg font-bold text-[#222222] dark:text-white">
            Type of place
          </h3>
          <p className="mt-1 text-sm text-[#717171] dark:text-neutral-400">
            Search rooms, entire homes, or any type of place
          </p>
          <div className="mt-4 grid grid-cols-3 rounded-xl border border-[#DDDDDD] p-1 dark:border-neutral-700">
            {PLACE_TYPES.map((pt) => (
              <button
                key={pt.value}
                type="button"
                onClick={() => setPlaceType(pt.value)}
                className={cn(
                  "rounded-lg py-2.5 text-sm font-semibold transition",
                  placeType === pt.value
                    ? "bg-[#222222] text-white dark:bg-white dark:text-[#222222]"
                    : "text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                )}
              >
                {pt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Price range with histogram */}
        <div className="pt-6">
          <h3 className="text-lg font-bold text-[#222222] dark:text-white">
            Price range
          </h3>
          <p className="mt-1 text-sm text-[#717171] dark:text-neutral-400">
            Nightly prices before fees and taxes
          </p>

          <div className="mt-6 flex h-20 items-end gap-1 px-2">
            {HISTOGRAM_BARS.map((height, idx) => {
              const barMin = 50 + (idx / HISTOGRAM_BARS.length) * 1950;
              const inRange = barMin >= minPrice && barMin <= maxPrice;
              return (
                <div
                  key={idx}
                  style={{ height: `${height}%` }}
                  className={cn(
                    "flex-1 rounded-t-sm transition-colors",
                    inRange
                      ? "bg-[#222222] dark:bg-white"
                      : "bg-[#DDDDDD] dark:bg-neutral-700"
                  )}
                />
              );
            })}
          </div>

          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs text-[#717171]">Minimum</label>
                <input
                  type="range"
                  min={50}
                  max={1900}
                  step={10}
                  value={minPrice}
                  onChange={(e) =>
                    setMinPrice(Math.min(Number(e.target.value), maxPrice - 50))
                  }
                  className="w-full accent-[#222222] dark:accent-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#717171]">Maximum</label>
                <input
                  type="range"
                  min={100}
                  max={2000}
                  step={10}
                  value={maxPrice}
                  onChange={(e) =>
                    setMaxPrice(Math.max(Number(e.target.value), minPrice + 50))
                  }
                  className="w-full accent-[#222222] dark:accent-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#B0B0B0] px-3.5 py-2 dark:border-neutral-700">
                <span className="block text-[11px] text-[#717171]">Minimum</span>
                <div className="flex items-center gap-1 text-sm font-medium">
                  <span>$</span>
                  <input
                    type="number"
                    min={0}
                    max={maxPrice}
                    value={minPrice}
                    onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-transparent focus:outline-none"
                  />
                </div>
              </div>
              <div className="rounded-xl border border-[#B0B0B0] px-3.5 py-2 dark:border-neutral-700">
                <span className="block text-[11px] text-[#717171]">Maximum</span>
                <div className="flex items-center gap-1 text-sm font-medium">
                  <span>$</span>
                  <input
                    type="number"
                    min={minPrice}
                    max={10000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                    className="w-full bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rooms and beds */}
        <div className="pt-6">
          <h3 className="text-lg font-bold text-[#222222] dark:text-white">
            Rooms and beds
          </h3>
          {[
            { label: "Bedrooms", value: bedrooms, setter: setBedrooms },
            { label: "Beds", value: beds, setter: setBeds },
            { label: "Bathrooms", value: bathrooms, setter: setBathrooms },
          ].map((row) => (
            <div key={row.label} className="mt-4">
              <div className="mb-2.5 text-sm font-medium text-[#222222] dark:text-neutral-200">
                {row.label}
              </div>
              <div className="flex flex-wrap gap-2">
                {roomOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => row.setter(opt)}
                    className={cn(
                      "min-w-[52px] rounded-full border px-4 py-2 text-xs font-semibold transition",
                      row.value === opt
                        ? "border-[#222222] bg-[#222222] text-white dark:border-white dark:bg-white dark:text-[#222222]"
                        : "border-[#DDDDDD] bg-white text-[#222222] hover:border-[#222222] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                    )}
                  >
                    {opt === 0 ? "Any" : opt === 5 ? "5+" : opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Top-tier stays & Sort */}
        <div className="pt-6">
          <h3 className="text-lg font-bold text-[#222222] dark:text-white">
            Top-tier stays &amp; sorting
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSuperhostOnly((p) => !p)}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-4 text-left transition",
                superhostOnly
                  ? "border-2 border-[#222222] bg-[#F7F7F7] dark:border-white dark:bg-neutral-800"
                  : "border-[#DDDDDD] hover:border-[#222222] dark:border-neutral-700"
              )}
            >
              <Award className="h-6 w-6 shrink-0 text-[#FF385C]" />
              <div>
                <div className="text-sm font-bold text-[#222222] dark:text-white">
                  Superhost stays
                </div>
                <div className="text-xs text-[#717171] dark:text-neutral-400">
                  Stay with recognized top-rated hosts
                </div>
              </div>
            </button>

            <div className="rounded-xl border border-[#DDDDDD] p-3.5 dark:border-neutral-700">
              <label className="block text-xs font-semibold text-[#717171]">
                Sort results by
              </label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-semibold text-[#222222] focus:outline-none dark:text-white"
              >
                <option value="" className="dark:bg-neutral-900">
                  Recommended
                </option>
                <option value="price_asc" className="dark:bg-neutral-900">
                  Price: Low to High
                </option>
                <option value="price_desc" className="dark:bg-neutral-900">
                  Price: High to Low
                </option>
                <option value="rating" className="dark:bg-neutral-900">
                  Top Rated
                </option>
                <option value="newest" className="dark:bg-neutral-900">
                  Newest Listings
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Property type */}
        <div className="pt-6">
          <h3 className="text-lg font-bold text-[#222222] dark:text-white">
            Property type
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {PROPERTY_TYPES.map((pt) => {
              const active = selectedProps.includes(pt);
              return (
                <button
                  key={pt}
                  type="button"
                  onClick={() => togglePropertyType(pt)}
                  className={cn(
                    "rounded-xl border px-3.5 py-3 text-left text-sm font-semibold transition",
                    active
                      ? "border-2 border-[#222222] bg-[#F7F7F7] dark:border-white dark:bg-neutral-800"
                      : "border-[#DDDDDD] hover:border-[#222222] dark:border-neutral-700"
                  )}
                >
                  {pt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Amenities */}
        <div className="pt-6">
          <h3 className="text-lg font-bold text-[#222222] dark:text-white">
            Amenities
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {amenities.map((am) => {
              const idStr = String(am.id);
              const checked = selectedAmenities.includes(idStr);
              return (
                <button
                  key={am.id}
                  type="button"
                  onClick={() => toggleAmenity(idStr)}
                  className="flex items-center justify-between rounded-xl px-2 py-2 text-left transition hover:bg-[#F7F7F7] dark:hover:bg-neutral-800"
                >
                  <div className="flex items-center gap-3 text-sm text-[#222222] dark:text-neutral-200">
                    <AmenityIcon iconKey={am.icon_key} className="h-5 w-5 text-[#717171]" />
                    <span>{am.name}</span>
                  </div>
                  <div
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded border transition",
                      checked
                        ? "border-[#222222] bg-[#222222] text-white dark:border-white dark:bg-white dark:text-[#222222]"
                        : "border-[#B0B0B0] dark:border-neutral-600"
                    )}
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
