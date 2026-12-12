"use client";

import React, { useMemo, useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { addDays, format, isBefore, parseISO, startOfDay } from "date-fns";
import type { BookedRange } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DateRangeCalendarProps {
  checkIn?: string;
  checkOut?: string;
  bookedRanges?: BookedRange[];
  onChange: (checkIn?: string, checkOut?: string) => void;
  numberOfMonths?: number;
  showFlexibilityTabs?: boolean;
}

export function DateRangeCalendar({
  checkIn,
  checkOut,
  bookedRanges = [],
  onChange,
  numberOfMonths = 2,
  showFlexibilityTabs = false,
}: DateRangeCalendarProps) {
  const [flexibility, setFlexibility] = useState<string>("Exact dates");

  const today = useMemo(() => startOfDay(new Date()), []);

  const selected: DateRange | undefined = useMemo(() => {
    if (!checkIn) return undefined;
    return {
      from: parseISO(checkIn),
      to: checkOut ? parseISO(checkOut) : undefined,
    };
  }, [checkIn, checkOut]);

  const disabledMatchers = useMemo(() => {
    const matchers: Array<{ before: Date } | ((date: Date) => boolean)> = [
      { before: today },
    ];
    if (bookedRanges.length > 0) {
      matchers.push((day: Date) => {
        const iso = format(day, "yyyy-MM-dd");
        return bookedRanges.some((r) => iso >= r.check_in && iso < r.check_out);
      });
    }
    return matchers;
  }, [today, bookedRanges]);

  const rangeIncludesBookedNight = (from: Date, to: Date): boolean => {
    let cursor = from;
    while (isBefore(cursor, to)) {
      const iso = format(cursor, "yyyy-MM-dd");
      if (bookedRanges.some((r) => iso >= r.check_in && iso < r.check_out)) {
        return true;
      }
      cursor = addDays(cursor, 1);
    }
    return false;
  };

  const handleSelect = (range: DateRange | undefined) => {
    if (!range || !range.from) {
      onChange(undefined, undefined);
      return;
    }
    const fromIso = format(range.from, "yyyy-MM-dd");
    if (!range.to || format(range.to, "yyyy-MM-dd") === fromIso) {
      onChange(fromIso, undefined);
      return;
    }
    if (rangeIncludesBookedNight(range.from, range.to)) {
      // Restart selection at the newly clicked date if range crossed a booked night
      onChange(format(range.to, "yyyy-MM-dd"), undefined);
      return;
    }
    onChange(fromIso, format(range.to, "yyyy-MM-dd"));
  };

  return (
    <div className="airbnb-calendar flex flex-col items-center">
      {showFlexibilityTabs && (
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          {["Exact dates", "± 1 day", "± 2 days", "± 3 days", "± 7 days"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFlexibility(tab)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                flexibility === tab
                  ? "border-[#222222] bg-[#F7F7F7] font-semibold text-[#222222] dark:border-white dark:bg-neutral-800 dark:text-white"
                  : "border-[#DDDDDD] text-[#717171] hover:border-[#222222] dark:border-neutral-700 dark:text-neutral-300"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      <DayPicker
        mode="range"
        selected={selected}
        onSelect={handleSelect}
        numberOfMonths={numberOfMonths}
        disabled={disabledMatchers}
        showOutsideDays={false}
        className="mx-auto"
      />

      {(checkIn || checkOut) && (
        <div className="mt-2 flex w-full justify-end">
          <button
            type="button"
            onClick={() => onChange(undefined, undefined)}
            className="text-sm font-semibold underline text-[#222222] hover:text-black dark:text-white"
          >
            Clear dates
          </button>
        </div>
      )}
    </div>
  );
}
