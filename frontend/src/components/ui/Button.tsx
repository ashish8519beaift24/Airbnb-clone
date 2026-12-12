"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "dark" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  className,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-gradient-to-r from-[#FF385C] via-[#E61E4D] to-[#D70466] text-white hover:from-[#E31C5F] hover:to-[#BD1E59] shadow-sm",
    dark: "bg-[#222222] text-white hover:bg-black dark:bg-white dark:text-[#222222] dark:hover:bg-neutral-200",
    outline:
      "border border-[#222222] bg-white text-[#222222] hover:bg-[#F7F7F7] dark:border-neutral-600 dark:bg-neutral-900 dark:text-white dark:hover:bg-neutral-800",
    ghost:
      "bg-transparent text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800",
    danger:
      "bg-red-600 text-white hover:bg-red-700",
  };

  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "px-3.5 py-1.5 text-sm",
    md: "px-5 py-2.5 text-sm",
    lg: "px-6 py-3.5 text-base",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
