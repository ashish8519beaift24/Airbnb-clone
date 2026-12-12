import React, { Suspense } from "react";
import { HomeClient } from "@/components/search/HomeClient";
import { ListingCardSkeleton } from "@/components/ui/Skeleton";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-airbnb px-6 py-20 md:px-10 xl:px-20">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <ListingCardSkeleton key={idx} />
            ))}
          </div>
        </div>
      }
    >
      <HomeClient />
    </Suspense>
  );
}
