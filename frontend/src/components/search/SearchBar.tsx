"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { DateRangeCalendar } from "@/components/ui/DateRangeCalendar";
import { Stepper } from "@/components/ui/Stepper";
import { Button } from "@/components/ui/Button";
import { SUGGESTED_DESTINATIONS } from "@/lib/constants";
import type { SearchFilters } from "@/lib/types";
import { cn, formatDateRange } from "@/lib/utils";

type ActiveTab = "where" | "when" | "who" | null;

interface SearchBarProps {
  filters: SearchFilters;
  onApply: (next: SearchFilters) => void;
  condensed?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  hideTrigger?: boolean;
}

export function SearchBar({
  filters,
  onApply,
  condensed = false,
  mobileOpen = false,
  onMobileClose,
  hideTrigger = false,
}: SearchBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>(null);
  const [draftLocation, setDraftLocation] = useState(filters.location || "");
  const [draftCheckIn, setDraftCheckIn] = useState<string | undefined>(filters.check_in);
  const [draftCheckOut, setDraftCheckOut] = useState<string | undefined>(filters.check_out);
  const [adults, setAdults] = useState(filters.adults ?? (filters.guests || 0));
  const [childrenCount, setChildrenCount] = useState(filters.children ?? 0);
  const [infants, setInfants] = useState(filters.infants ?? 0);
  const [pets, setPets] = useState(filters.pets ?? 0);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftLocation(filters.location || "");
    setDraftCheckIn(filters.check_in);
    setDraftCheckOut(filters.check_out);
    setAdults(filters.adults ?? (filters.guests || 0));
    setChildrenCount(filters.children ?? 0);
    setInfants(filters.infants ?? 0);
    setPets(filters.pets ?? 0);
  }, [filters]);

  useEffect(() => {
    if (!expanded) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
        setActiveTab(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        setActiveTab(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [expanded]);

  const totalGuests = adults + childrenCount;

  const filteredDestinations = SUGGESTED_DESTINATIONS.filter((d) => {
    if (!draftLocation.trim()) return true;
    const q = draftLocation.toLowerCase();
    return d.name.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q);
  });

  const handleSearchSubmit = () => {
    onApply({
      ...filters,
      location: draftLocation.trim() || undefined,
      check_in: draftCheckIn,
      check_out: draftCheckOut,
      guests: totalGuests > 0 ? totalGuests : undefined,
      adults: adults > 0 ? adults : undefined,
      children: childrenCount > 0 ? childrenCount : undefined,
      infants: infants > 0 ? infants : undefined,
      pets: pets > 0 ? pets : undefined,
    });
    setExpanded(false);
    setActiveTab(null);
    onMobileClose?.();
  };

  const guestSummary =
    totalGuests > 0
      ? `${totalGuests} guest${totalGuests > 1 ? "s" : ""}${infants > 0 ? `, ${infants} infant${infants > 1 ? "s" : ""}` : ""}`
      : "Add guests";

  const openPanel = (tab: ActiveTab) => {
    setExpanded(true);
    setActiveTab(tab);
  };

  return (
    <>
      {!hideTrigger && (
        <div ref={containerRef} className="relative flex flex-col items-center">
        {/* Collapsed Compact Pill */}
        {(!expanded || condensed) && !expanded ? (
          <div
            className={cn(
              "flex items-center rounded-full border border-[#DDDDDD] bg-white shadow-airbnb-pill transition-all duration-200 hover:shadow-airbnb-card dark:border-neutral-700 dark:bg-neutral-900",
              condensed ? "h-11 px-2" : "h-12 px-2"
            )}
          >
            <button
              type="button"
              onClick={() => openPanel("where")}
              className="truncate px-4 text-sm font-semibold text-[#222222] dark:text-white"
            >
              {filters.location || "Anywhere"}
            </button>
            <span className="h-6 w-px bg-[#DDDDDD] dark:bg-neutral-700" />
            <button
              type="button"
              onClick={() => openPanel("when")}
              className="whitespace-nowrap px-4 text-sm font-semibold text-[#222222] dark:text-white"
            >
              {formatDateRange(filters.check_in, filters.check_out)}
            </button>
            <span className="h-6 w-px bg-[#DDDDDD] dark:bg-neutral-700" />
            <button
              type="button"
              onClick={() => openPanel("who")}
              className={cn(
                "whitespace-nowrap pl-4 pr-3 text-sm",
                totalGuests > 0
                  ? "font-semibold text-[#222222] dark:text-white"
                  : "text-[#717171] dark:text-neutral-400"
              )}
            >
              {guestSummary}
            </button>
            <button
              type="button"
              onClick={() => openPanel("where")}
              aria-label="Search stays"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FF385C] text-white transition hover:bg-[#E31C5F]"
            >
              <Search className="h-4 w-4 stroke-[2.5]" />
            </button>
          </div>
        ) : (
          /* Expanded 3-Segment Search Bar */
          <div className="relative z-40 flex flex-col items-center">
            <div className="mb-3 hidden items-center gap-6 text-sm font-medium md:flex">
              <span className="border-b-2 border-[#222222] pb-1 font-semibold text-[#222222] dark:border-white dark:text-white">
                Stays
              </span>
              <span className="cursor-default pb-1 text-[#717171] dark:text-neutral-400">
                Experiences
              </span>
            </div>

            <div className="flex h-16 items-center rounded-full border border-[#DDDDDD] bg-[#EBEBEB] shadow-airbnb-card dark:border-neutral-700 dark:bg-neutral-800">
              {/* Where */}
              <div
                onClick={() => setActiveTab("where")}
                className={cn(
                  "flex h-full cursor-pointer flex-col justify-center rounded-full px-7 transition",
                  activeTab === "where"
                    ? "bg-white shadow-airbnb-card dark:bg-neutral-900"
                    : "hover:bg-neutral-200/70 dark:hover:bg-neutral-700/60"
                )}
              >
                <span className="text-xs font-bold text-[#222222] dark:text-white">
                  Where
                </span>
                <input
                  type="text"
                  value={draftLocation}
                  onChange={(e) => {
                    setDraftLocation(e.target.value);
                    setActiveTab("where");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearchSubmit();
                    }
                  }}
                  placeholder="Search destinations"
                  aria-label="Search destinations"
                  className="w-44 bg-transparent text-sm text-[#222222] placeholder:text-[#717171] focus:outline-none dark:text-white dark:placeholder:text-neutral-400"
                />
              </div>

              <span className="h-8 w-px bg-[#DDDDDD] dark:bg-neutral-700" />

              {/* When */}
              <button
                type="button"
                onClick={() => setActiveTab("when")}
                className={cn(
                  "flex h-full flex-col justify-center rounded-full px-6 text-left transition",
                  activeTab === "when"
                    ? "bg-white shadow-airbnb-card dark:bg-neutral-900"
                    : "hover:bg-neutral-200/70 dark:hover:bg-neutral-700/60"
                )}
              >
                <span className="text-xs font-bold text-[#222222] dark:text-white">
                  When
                </span>
                <span className="whitespace-nowrap text-sm text-[#717171] dark:text-neutral-300">
                  {draftCheckIn && draftCheckOut
                    ? formatDateRange(draftCheckIn, draftCheckOut)
                    : "Add dates"}
                </span>
              </button>

              <span className="h-8 w-px bg-[#DDDDDD] dark:bg-neutral-700" />

              {/* Who + Search CTA */}
              <div
                onClick={() => setActiveTab("who")}
                className={cn(
                  "flex h-full cursor-pointer items-center gap-4 rounded-full pl-6 pr-2.5 transition",
                  activeTab === "who"
                    ? "bg-white shadow-airbnb-card dark:bg-neutral-900"
                    : "hover:bg-neutral-200/70 dark:hover:bg-neutral-700/60"
                )}
              >
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-[#222222] dark:text-white">
                    Who
                  </span>
                  <span className="w-28 truncate text-sm text-[#717171] dark:text-neutral-300">
                    {guestSummary}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSearchSubmit();
                  }}
                  className="flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-[#FF385C] to-[#E31C5F] px-5 text-sm font-semibold text-white shadow-sm transition hover:from-[#E31C5F] hover:to-[#BD1E59]"
                >
                  <Search className="h-4 w-4 stroke-[2.5]" />
                  <span>Search</span>
                </button>
              </div>
            </div>

            {/* Popover Dropdown */}
            {activeTab && (
              <div className="absolute top-[calc(100%+12px)] z-50 rounded-3xl border border-[#EBEBEB] bg-white p-6 shadow-airbnb-modal dark:border-neutral-800 dark:bg-neutral-900">
                {activeTab === "where" && (
                  <div className="w-[360px] sm:w-[420px]">
                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#717171]">
                      Suggested destinations
                    </h4>
                    <div className="max-h-72 space-y-1 overflow-y-auto">
                      {filteredDestinations.map((dest) => (
                        <button
                          key={dest.name}
                          type="button"
                          onClick={() => {
                            setDraftLocation(dest.query);
                            setActiveTab("when");
                          }}
                          className="flex w-full items-center gap-3.5 rounded-xl p-2.5 text-left transition hover:bg-[#F7F7F7] dark:hover:bg-neutral-800"
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F7F7F7] text-[#222222] dark:bg-neutral-800 dark:text-neutral-200">
                            <MapPin className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-[#222222] dark:text-white">
                              {dest.name}
                            </div>
                            <div className="text-xs text-[#717171] dark:text-neutral-400">
                              {dest.subtitle}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "when" && (
                  <div className="w-auto min-w-[620px]">
                    <DateRangeCalendar
                      checkIn={draftCheckIn}
                      checkOut={draftCheckOut}
                      onChange={(ci, co) => {
                        setDraftCheckIn(ci);
                        setDraftCheckOut(co);
                      }}
                      numberOfMonths={2}
                      showFlexibilityTabs
                    />
                  </div>
                )}

                {activeTab === "who" && (
                  <div className="w-[340px] divide-y divide-[#EBEBEB] dark:divide-neutral-800">
                    <Stepper
                      label="Adults"
                      subtitle="Ages 13 or above"
                      value={adults}
                      min={0}
                      max={16}
                      onChange={setAdults}
                    />
                    <Stepper
                      label="Children"
                      subtitle="Ages 2–12"
                      value={childrenCount}
                      min={0}
                      max={10}
                      onChange={(val) => {
                        setChildrenCount(val);
                        if (val > 0 && adults === 0) setAdults(1);
                      }}
                    />
                    <Stepper
                      label="Infants"
                      subtitle="Under 2"
                      value={infants}
                      min={0}
                      max={5}
                      onChange={(val) => {
                        setInfants(val);
                        if (val > 0 && adults === 0) setAdults(1);
                      }}
                    />
                    <Stepper
                      label="Pets"
                      subtitle="Bringing a service animal?"
                      value={pets}
                      min={0}
                      max={5}
                      onChange={(val) => {
                        setPets(val);
                        if (val > 0 && adults === 0) setAdults(1);
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        </div>
      )}

      {/* Mobile Fullscreen Search Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#F7F7F7] dark:bg-neutral-950 md:hidden">
          <div className="flex items-center justify-between px-4 py-4">
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close search"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-[#222222] dark:text-white">
              Stays
            </span>
            <div className="w-9" />
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-24">
            <div className="rounded-2xl bg-white p-5 shadow-airbnb-card dark:bg-neutral-900">
              <h3 className="mb-3 text-lg font-bold text-[#222222] dark:text-white">
                Where to?
              </h3>
              <div className="flex items-center gap-2 rounded-xl border border-[#B0B0B0] px-3.5 py-2.5 dark:border-neutral-700">
                <Search className="h-4 w-4 text-[#717171]" />
                <input
                  type="text"
                  value={draftLocation}
                  onChange={(e) => setDraftLocation(e.target.value)}
                  placeholder="Search destinations"
                  className="w-full bg-transparent text-sm focus:outline-none dark:text-white"
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTED_DESTINATIONS.slice(1, 6).map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => setDraftLocation(d.query)}
                    className="rounded-full border border-[#DDDDDD] px-3 py-1.5 text-xs font-medium text-[#222222] hover:border-[#222222] dark:border-neutral-700 dark:text-neutral-200"
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-airbnb-card dark:bg-neutral-900">
              <h3 className="mb-3 text-lg font-bold text-[#222222] dark:text-white">
                When&apos;s your trip?
              </h3>
              <DateRangeCalendar
                checkIn={draftCheckIn}
                checkOut={draftCheckOut}
                onChange={(ci, co) => {
                  setDraftCheckIn(ci);
                  setDraftCheckOut(co);
                }}
                numberOfMonths={1}
              />
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-airbnb-card dark:bg-neutral-900">
              <h3 className="mb-2 text-lg font-bold text-[#222222] dark:text-white">
                Who&apos;s coming?
              </h3>
              <div className="divide-y divide-[#EBEBEB] dark:divide-neutral-800">
                <Stepper label="Adults" subtitle="Ages 13+" value={adults} min={0} max={16} onChange={setAdults} />
                <Stepper label="Children" subtitle="Ages 2–12" value={childrenCount} min={0} max={10} onChange={setChildrenCount} />
                <Stepper label="Infants" subtitle="Under 2" value={infants} min={0} max={5} onChange={setInfants} />
                <Stepper label="Pets" value={pets} min={0} max={5} onChange={setPets} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#EBEBEB] bg-white px-5 py-3.5 dark:border-neutral-800 dark:bg-neutral-900">
            <button
              type="button"
              onClick={() => {
                setDraftLocation("");
                setDraftCheckIn(undefined);
                setDraftCheckOut(undefined);
                setAdults(0);
                setChildrenCount(0);
                setInfants(0);
                setPets(0);
              }}
              className="text-sm font-semibold underline text-[#222222] dark:text-white"
            >
              Clear all
            </button>
            <Button onClick={handleSearchSubmit}>
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
