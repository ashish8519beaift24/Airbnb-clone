import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "guest-favorite" | "superhost" | "success" | "danger" | "neutral";
  className?: string;
}

export function Badge({ children, variant = "default", className }: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-white/95 text-[#222222] shadow-sm",
    "guest-favorite":
      "bg-white/95 text-[#222222] shadow-airbnb-floating font-semibold",
    superhost:
      "bg-white/95 text-[#222222] shadow-airbnb-floating font-semibold",
    success: "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800",
    danger: "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800",
    neutral: "bg-[#F7F7F7] text-[#222222] border border-[#DDDDDD] dark:bg-neutral-800 dark:text-neutral-200 dark:border-neutral-700",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs leading-none",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
