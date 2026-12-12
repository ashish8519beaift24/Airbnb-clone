"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { ListingCard } from "@/components/listing/ListingCard";
import { ListingCardSkeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { ListingCard as ListingCardType } from "@/lib/types";

export default function WishlistsPage() {
  const { user, wishlistIds, openAuthModal } = useAuth();
  const [items, setItems] = useState<ListingCardType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const list = await api.getWishlist();
        if (active) setItems(list);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const visibleItems = items.filter((item) => wishlistIds.has(item.id));

  return (
    <div className="flex min-h-screen flex-col">
      <Header showSearchBar={false} />

      <main className="mx-auto w-full max-w-airbnb flex-1 px-6 py-10 md:px-10 xl:px-20">
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#222222] dark:text-white">
              Wishlists
            </h1>
            {user && !loading && (
              <p className="mt-1 text-sm text-[#717171]">
                {visibleItems.length} saved stay{visibleItems.length === 1 ? "" : "s"}
              </p>
            )}
          </div>
        </div>

        {!user ? (
          <div className="mt-8 rounded-2xl border border-[#DDDDDD] p-10 text-center dark:border-neutral-800">
            <Heart className="mx-auto h-10 w-10 text-[#FF385C]" />
            <h2 className="mt-4 text-xl font-bold">Log in to view your wishlists</h2>
            <p className="mt-2 text-sm text-[#717171]">
              Save your favorite homes, cabins, and villas to compare later.
            </p>
            <Button className="mt-5" onClick={openAuthModal}>
              Log in
            </Button>
          </div>
        ) : loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <ListingCardSkeleton key={idx} />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]/60 p-12 text-center dark:border-neutral-800 dark:bg-neutral-900/40">
            <Heart className="mx-auto h-10 w-10 text-[#717171]" />
            <h2 className="mt-4 text-xl font-bold text-[#222222] dark:text-white">
              Create your first wishlist
            </h2>
            <p className="mt-2 text-sm text-[#717171]">
              As you search, tap the heart icon to save your favorite places to stay.
            </p>
            <Link href="/" className="mt-6 inline-block">
              <Button variant="dark">Explore stays</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visibleItems.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
