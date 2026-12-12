"use client";

import React, { useEffect, useMemo } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Star } from "lucide-react";
import type { ListingCard } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface ListingsMapProps {
  listings: ListingCard[];
  center?: [number, number];
  zoom?: number;
}

function FitBoundsController({
  listings,
  explicitCenter,
}: {
  listings: ListingCard[];
  explicitCenter?: [number, number];
}) {
  const map = useMap();

  useEffect(() => {
    const handleResize = () => {
      map.invalidateSize();
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [map]);

  useEffect(() => {
    if (explicitCenter || listings.length <= 1) return;
    const bounds = L.latLngBounds(
      listings.map((item) => [item.latitude, item.longitude] as [number, number])
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 12 });
  }, [map, listings, explicitCenter]);

  return null;
}

export default function ListingsMap({
  listings,
  center,
  zoom = 2,
}: ListingsMapProps) {
  const computedCenter: [number, number] = useMemo(() => {
    if (center) return center;
    if (listings.length === 1) {
      return [listings[0].latitude, listings[0].longitude];
    }
    if (listings.length > 1) {
      const avgLat =
        listings.reduce((acc, l) => acc + l.latitude, 0) / listings.length;
      const avgLng =
        listings.reduce((acc, l) => acc + l.longitude, 0) / listings.length;
      return [avgLat, avgLng];
    }
    return [34.0365, -118.6788];
  }, [center, listings]);

  return (
    <MapContainer
      center={computedCenter}
      zoom={listings.length === 1 ? 12 : zoom}
      scrollWheelZoom
      className="z-0 h-full w-full rounded-2xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBoundsController listings={listings} explicitCenter={center} />
      {listings.map((item) => {
        const icon = L.divIcon({
          className: "airbnb-price-pin",
          html: `<div class="airbnb-price-bubble">${formatCurrency(item.price_per_night)}</div>`,
          iconSize: [70, 30],
          iconAnchor: [35, 15],
        });

        return (
          <Marker
            key={item.id}
            position={[item.latitude, item.longitude]}
            icon={icon}
          >
            <Popup className="airbnb-map-popup" maxWidth={260}>
              <Link href={`/listings/${item.id}`} className="block w-56">
                <img
                  src={
                    item.images[0]?.url ||
                    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80"
                  }
                  alt={item.title}
                  className="h-32 w-full rounded-lg object-cover"
                />
                <div className="mt-2 flex items-center justify-between gap-2 text-xs font-bold text-[#222222]">
                  <span className="truncate">
                    {item.city}, {item.country}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5">
                    <Star className="h-3 w-3 fill-current" />
                    {item.review_count > 0 ? item.rating_avg.toFixed(2) : "New"}
                  </span>
                </div>
                <div className="truncate text-xs text-[#717171]">{item.title}</div>
                <div className="mt-1 text-xs font-semibold text-[#222222]">
                  {formatCurrency(item.price_per_night)} night
                </div>
              </Link>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
