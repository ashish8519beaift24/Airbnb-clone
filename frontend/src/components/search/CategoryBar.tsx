"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { cn } from "@/lib/utils";

interface CategoryBarProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
}

export function CategoryBar({
  selectedCategory,
  onSelectCategory,
  activeFilterCount,
  onOpenFilters,
}: CategoryBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, []);

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div className="sticky top-[72px] z-20 border-b border-[#EBEBEB] bg-white/95 backdrop-blur-sm md:top-20 dark:border-neutral-800 dark:bg-neutral-950/95">
      <div className="mx-auto flex h-[78px] max-w-airbnb items-center gap-4 px-6 md:px-10 xl:px-20">
        {/* Scrollable Category Strip */}
        <div className="relative flex min-w-0 flex-1 items-center">
          {canScrollLeft && (
            <div className="pointer-events-none absolute left-0 top-0 z-10 flex h-full items-center bg-gradient-to-r from-white via-white/90 to-transparent pr-6 dark:from-neutral-950 dark:via-neutral-950/90">
              <button
                type="button"
                onClick={() => scrollBy(-320)}
                aria-label="Scroll categories left"
                className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] shadow-sm transition hover:scale-105 hover:shadow-airbnb-floating dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}

          <div
            ref={scrollRef}
            onScroll={checkScroll}
            className="no-scrollbar flex items-center gap-8 overflow-x-auto scroll-smooth py-2"
          >
            {CATEGORIES.map((cat) => {
              const active = (selectedCategory || "All") === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  aria-pressed={active}
                  className={cn(
                    "group flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2.5 pt-1 transition-all",
                    active
                      ? "border-[#222222] text-[#222222] dark:border-white dark:text-white"
                      : "border-transparent text-[#717171] hover:border-[#DDDDDD] hover:text-[#222222] dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-white"
                  )}
                >
                  <CategoryIcon
                    iconKey={cat.iconKey}
                    className={cn(
                      "h-6 w-6 transition-transform group-hover:scale-105",
                      active ? "opacity-100" : "opacity-75 group-hover:opacity-100"
                    )}
                  />
                  <span className="whitespace-nowrap text-xs font-semibold">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <div className="pointer-events-none absolute right-0 top-0 z-10 flex h-full items-center bg-gradient-to-l from-white via-white/90 to-transparent pl-6 dark:from-neutral-950 dark:via-neutral-950/90">
              <button
                type="button"
                onClick={() => scrollBy(320)}
                aria-label="Scroll categories right"
                className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] shadow-sm transition hover:scale-105 hover:shadow-airbnb-floating dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Filters Button */}
        <button
          type="button"
          onClick={onOpenFilters}
          className={cn(
            "relative hidden shrink-0 items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition md:inline-flex",
            activeFilterCount > 0
              ? "border-[#222222] bg-[#F7F7F7] text-[#222222] dark:border-white dark:bg-neutral-800 dark:text-white"
              : "border-[#DDDDDD] bg-white text-[#222222] hover:border-[#222222] dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-neutral-400"
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#222222] px-1.5 text-[11px] font-bold text-white dark:bg-white dark:text-[#222222]">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
