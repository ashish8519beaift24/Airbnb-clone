import { format, parseISO } from "date-fns";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyExact(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatShortDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), "MMM d");
  } catch {
    return dateStr;
  }
}

export function formatFullDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), "MMM d, yyyy");
  } catch {
    return dateStr;
  }
}

export function formatDateRange(checkIn?: string, checkOut?: string): string {
  if (!checkIn || !checkOut) return "Any week";
  try {
    const start = parseISO(checkIn);
    const end = parseISO(checkOut);
    if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
      return `${format(start, "MMM d")} – ${format(end, "d")}`;
    }
    return `${format(start, "MMM d")} – ${format(end, "MMM d")}`;
  } catch {
    return `${checkIn} – ${checkOut}`;
  }
}

export function formatMonthYear(dateStr: string): string {
  try {
    return format(parseISO(dateStr), "MMMM yyyy");
  } catch {
    return dateStr;
  }
}

export function isDateBooked(day: Date, bookedRanges: Array<{ check_in: string; check_out: string }>): boolean {
  const iso = format(day, "yyyy-MM-dd");
  return bookedRanges.some((r) => iso >= r.check_in && iso < r.check_out);
}
