"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, Map, Search, UserCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { openAuthModal } = useAuth();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-[#EBEBEB] bg-white px-2 md:hidden dark:border-neutral-800 dark:bg-neutral-950"
    >
      <Link
        href="/"
        className={cn(
          "flex flex-col items-center gap-1 text-[10px] font-semibold",
          pathname === "/" ? "text-[#FF385C]" : "text-[#717171] dark:text-neutral-400"
        )}
      >
        <Search className="h-5 w-5" />
        <span>Explore</span>
      </Link>

      <Link
        href="/wishlists"
        className={cn(
          "flex flex-col items-center gap-1 text-[10px] font-semibold",
          pathname.startsWith("/wishlists")
            ? "text-[#FF385C]"
            : "text-[#717171] dark:text-neutral-400"
        )}
      >
        <Heart className="h-5 w-5" />
        <span>Wishlists</span>
      </Link>

      <Link
        href="/trips"
        className={cn(
          "flex flex-col items-center gap-1 text-[10px] font-semibold",
          pathname.startsWith("/trips")
            ? "text-[#FF385C]"
            : "text-[#717171] dark:text-neutral-400"
        )}
      >
        <Map className="h-5 w-5" />
        <span>Trips</span>
      </Link>

      <Link
        href="/host"
        className={cn(
          "flex flex-col items-center gap-1 text-[10px] font-semibold",
          pathname.startsWith("/host")
            ? "text-[#FF385C]"
            : "text-[#717171] dark:text-neutral-400"
        )}
      >
        <Home className="h-5 w-5" />
        <span>Host</span>
      </Link>

      <button
        type="button"
        onClick={openAuthModal}
        className="flex flex-col items-center gap-1 text-[10px] font-semibold text-[#717171] dark:text-neutral-400"
      >
        <UserCircle className="h-5 w-5" />
        <span>Profile</span>
      </button>
    </nav>
  );
}
