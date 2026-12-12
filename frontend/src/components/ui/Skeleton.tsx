import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800",
        className
      )}
    />
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <Skeleton className="aspect-[20/19] w-full rounded-xl" />
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-2/3 rounded" />
        <Skeleton className="h-4 w-10 rounded" />
      </div>
      <Skeleton className="h-3.5 w-1/2 rounded" />
      <Skeleton className="h-3.5 w-1/3 rounded" />
      <Skeleton className="h-4 w-1/4 rounded" />
    </div>
  );
}
