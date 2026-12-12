"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Globe,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { AirbnbLogo } from "./AirbnbLogo";
import { SearchBar } from "@/components/search/SearchBar";
import { AuthModal } from "./AuthModal";
import { ComingSoonModal, type PlaceholderTopic } from "./ComingSoonModal";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import type { SearchFilters } from "@/lib/types";
import { cn, formatDateRange } from "@/lib/utils";

interface HeaderProps {
  filters?: SearchFilters;
  onApplyFilters?: (next: SearchFilters) => void;
  showSearchBar?: boolean;
  onOpenMobileFilters?: () => void;
}

export function Header({
  filters = {},
  onApplyFilters,
  showSearchBar = true,
  onOpenMobileFilters,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, openAuthModal, logout, toggleHostMode } = useAuth();
  const { dark, toggleDark } = useTheme();

  const [condensed, setCondensed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [placeholderTopic, setPlaceholderTopic] = useState<PlaceholderTopic | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setCondensed(window.scrollY > 36);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  const handleSearch = (next: SearchFilters) => {
    if (onApplyFilters) {
      onApplyFilters(next);
      return;
    }
    const params = new URLSearchParams();
    if (next.location) params.set("location", next.location);
    if (next.check_in) params.set("check_in", next.check_in);
    if (next.check_out) params.set("check_out", next.check_out);
    if (next.guests) params.set("guests", String(next.guests));
    router.push(`/${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const openPlaceholder = (title: string, description: string) => {
    setMenuOpen(false);
    setPlaceholderTopic({ title, description });
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-30 border-b border-[#EBEBEB] bg-white/95 backdrop-blur-md transition-all dark:border-neutral-800 dark:bg-neutral-950/95",
          condensed ? "h-[72px]" : "h-20"
        )}
      >
        <div className="mx-auto flex h-full max-w-airbnb items-center justify-between gap-4 px-6 md:px-10 xl:px-20">
          {/* Left: Logo */}
          <Link href="/" className="shrink-0" aria-label="Airbnb Home">
            <AirbnbLogo />
          </Link>

          {/* Center: Desktop Search Pill */}
          {showSearchBar && (
            <div className="hidden flex-1 justify-center md:flex">
              <SearchBar
                filters={filters}
                onApply={handleSearch}
                condensed={condensed}
                mobileOpen={mobileSearchOpen}
                onMobileClose={() => setMobileSearchOpen(false)}
              />
            </div>
          )}

          {/* Mobile Search Bar */}
          {showSearchBar && (
            <div className="flex flex-1 items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setMobileSearchOpen(true)}
                className="flex flex-1 items-center gap-3 rounded-full border border-[#DDDDDD] bg-white px-4 py-2 text-left shadow-airbnb-pill dark:border-neutral-700 dark:bg-neutral-900"
              >
                <Search className="h-4 w-4 shrink-0 text-[#222222] dark:text-white" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#222222] dark:text-white">
                    {filters.location || "Where to?"}
                  </div>
                  <div className="truncate text-[11px] text-[#717171] dark:text-neutral-400">
                    {formatDateRange(filters.check_in, filters.check_out)} •{" "}
                    {filters.guests ? `${filters.guests} guests` : "Add guests"}
                  </div>
                </div>
              </button>
              {onOpenMobileFilters && (
                <button
                  type="button"
                  onClick={onOpenMobileFilters}
                  aria-label="Filters"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              )}
              <SearchBar
                filters={filters}
                onApply={handleSearch}
                condensed={condensed}
                mobileOpen={mobileSearchOpen}
                onMobileClose={() => setMobileSearchOpen(false)}
                hideTrigger
              />
            </div>
          )}

          {/* Right: Host Link + Theme/Globe + User Dropdown */}
          <div className="hidden shrink-0 items-center gap-1 md:flex">
            <Link
              href={user?.is_host || pathname.startsWith("/host") ? "/host" : "/host"}
              className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-[#222222] transition hover:bg-[#F7F7F7] lg:inline-block dark:text-white dark:hover:bg-neutral-800"
            >
              {user?.is_host ? "Host dashboard" : "Airbnb your home"}
            </Link>

            <button
              type="button"
              onClick={toggleDark}
              aria-label="Toggle dark mode"
              title="Toggle theme"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#222222] transition hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() =>
                openPlaceholder(
                  "Language & currency",
                  "Multi-currency and regional language localization are coming soon. Currently showing English (US) and USD ($)."
                )
              }
              aria-label="Choose language and currency"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#222222] transition hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <Globe className="h-4 w-4" />
            </button>

            <div ref={menuRef} className="relative ml-1">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="User menu"
                aria-expanded={menuOpen}
                className="flex items-center gap-3 rounded-full border border-[#DDDDDD] bg-white py-1.5 pl-3.5 pr-1.5 transition hover:shadow-airbnb-floating dark:border-neutral-700 dark:bg-neutral-900"
              >
                <Menu className="h-4 w-4 text-[#222222] dark:text-white" />
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#717171] text-white">
                    <UserIcon className="h-4 w-4" />
                  </div>
                )}
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-2xl border border-[#EBEBEB] bg-white py-2 shadow-airbnb-modal dark:border-neutral-800 dark:bg-neutral-900">
                  {user ? (
                    <>
                      <div className="border-b border-[#EBEBEB] px-4 py-2.5 dark:border-neutral-800">
                        <div className="truncate text-sm font-bold text-[#222222] dark:text-white">
                          {user.name}
                        </div>
                        <div className="text-xs text-[#717171] dark:text-neutral-400">
                          {user.is_host ? "Host account" : "Traveler account"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openPlaceholder(
                            "Messages",
                            "Real-time host & guest inbox messaging is coming soon."
                          )
                        }
                        className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-[#222222] hover:bg-[#F7F7F7] dark:text-white dark:hover:bg-neutral-800"
                      >
                        Messages
                      </button>
                      <Link
                        href="/trips"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#F7F7F7] dark:text-white dark:hover:bg-neutral-800"
                      >
                        Trips
                      </Link>
                      <Link
                        href="/wishlists"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#F7F7F7] dark:text-white dark:hover:bg-neutral-800"
                      >
                        Wishlists
                      </Link>
                      <div className="my-1.5 border-t border-[#EBEBEB] dark:border-neutral-800" />
                      <Link
                        href="/host"
                        onClick={() => setMenuOpen(false)}
                        className="block px-4 py-2.5 text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        Manage listings
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          toggleHostMode();
                        }}
                        className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        {user.is_host ? "Switch to traveling" : "Switch to hosting"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openAuthModal();
                        }}
                        className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        Switch demo user
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openAuthModal();
                        }}
                        className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-[#222222] hover:bg-[#F7F7F7] dark:text-white dark:hover:bg-neutral-800"
                      >
                        Sign up
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          openAuthModal();
                        }}
                        className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        Log in
                      </button>
                    </>
                  )}
                  <div className="my-1.5 border-t border-[#EBEBEB] dark:border-neutral-800" />
                  <button
                    type="button"
                    onClick={() =>
                      openPlaceholder(
                        "Identity verification",
                        "Government ID verification is mocked for this local demo environment."
                      )
                    }
                    className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    Identity verification
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPlaceholder(
                        "Gift cards",
                        "Digital Airbnb gift cards and balance redemption are coming soon."
                      )
                    }
                    className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    Gift cards
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPlaceholder(
                        "Help Center",
                        "24/7 traveler & host support articles and live chat are coming soon."
                      )
                    }
                    className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    Help Center
                  </button>
                  {user && (
                    <>
                      <div className="my-1.5 border-t border-[#EBEBEB] dark:border-neutral-800" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                        }}
                        className="block w-full px-4 py-2.5 text-left text-sm text-[#222222] hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
                      >
                        Log out
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <AuthModal />
      <ComingSoonModal
        topic={placeholderTopic}
        onClose={() => setPlaceholderTopic(null)}
      />
    </>
  );
}
