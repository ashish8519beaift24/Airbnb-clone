import React, { Suspense } from "react";
import { ListingDetailClient } from "@/components/listing/ListingDetailClient";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ListingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const listingId = Number(params.id);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-12">
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <ListingDetailClient listingId={listingId} />
    </Suspense>
  );
}
