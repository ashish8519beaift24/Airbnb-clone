"use client";

import React from "react";
import {
  Anchor,
  Building2,
  Castle,
  Compass,
  Flame,
  Home,
  Landmark,
  Mountain,
  Rocket,
  Sparkles,
  Tent,
  Tractor,
  TreeDeciduous,
  Trees,
  Umbrella,
  Waves,
  Wifi,
  Utensils,
  Shirt,
  Wind,
  Snowflake,
  Laptop,
  Tv,
  Bath,
  Car,
  Zap,
  Dumbbell,
  Sun,
  KeyRound,
  ShieldCheck,
  PawPrint,
  Check,
} from "lucide-react";

export function CategoryIcon({
  iconKey,
  className = "h-6 w-6",
}: {
  iconKey: string;
  className?: string;
}) {
  switch (iconKey) {
    case "sparkles":
      return <Sparkles className={className} strokeWidth={1.6} />;
    case "mountain":
      return <Mountain className={className} strokeWidth={1.6} />;
    case "umbrella":
      return <Umbrella className={className} strokeWidth={1.6} />;
    case "cabin":
      return <Home className={className} strokeWidth={1.6} />;
    case "trees":
      return <Trees className={className} strokeWidth={1.6} />;
    case "home":
      return <Home className={className} strokeWidth={1.6} />;
    case "tree":
      return <TreeDeciduous className={className} strokeWidth={1.6} />;
    case "palmtree":
      return <Sun className={className} strokeWidth={1.6} />;
    case "compass":
      return <Compass className={className} strokeWidth={1.6} />;
    case "waves":
      return <Waves className={className} strokeWidth={1.6} />;
    case "tent":
      return <Tent className={className} strokeWidth={1.6} />;
    case "tractor":
      return <Tractor className={className} strokeWidth={1.6} />;
    case "anchor":
      return <Anchor className={className} strokeWidth={1.6} />;
    case "landmark":
      return <Building2 className={className} strokeWidth={1.6} />;
    case "castle":
      return <Castle className={className} strokeWidth={1.6} />;
    case "flame":
      return <Flame className={className} strokeWidth={1.6} />;
    case "ufo":
      return <Rocket className={className} strokeWidth={1.6} />;
    default:
      return <Landmark className={className} strokeWidth={1.6} />;
  }
}

export function AmenityIcon({
  iconKey,
  className = "h-5 w-5",
}: {
  iconKey: string;
  className?: string;
}) {
  switch (iconKey) {
    case "wifi":
      return <Wifi className={className} strokeWidth={1.7} />;
    case "utensils":
      return <Utensils className={className} strokeWidth={1.7} />;
    case "shirt":
      return <Shirt className={className} strokeWidth={1.7} />;
    case "wind":
      return <Wind className={className} strokeWidth={1.7} />;
    case "snowflake":
      return <Snowflake className={className} strokeWidth={1.7} />;
    case "flame":
      return <Flame className={className} strokeWidth={1.7} />;
    case "laptop":
      return <Laptop className={className} strokeWidth={1.7} />;
    case "tv":
      return <Tv className={className} strokeWidth={1.7} />;
    case "waves":
      return <Waves className={className} strokeWidth={1.7} />;
    case "bath":
      return <Bath className={className} strokeWidth={1.7} />;
    case "car":
      return <Car className={className} strokeWidth={1.7} />;
    case "zap":
      return <Zap className={className} strokeWidth={1.7} />;
    case "dumbbell":
      return <Dumbbell className={className} strokeWidth={1.7} />;
    case "sun":
      return <Sun className={className} strokeWidth={1.7} />;
    case "umbrella":
      return <Umbrella className={className} strokeWidth={1.7} />;
    case "anchor":
      return <Anchor className={className} strokeWidth={1.7} />;
    case "mountain":
      return <Mountain className={className} strokeWidth={1.7} />;
    case "key":
      return <KeyRound className={className} strokeWidth={1.7} />;
    case "shield":
      return <ShieldCheck className={className} strokeWidth={1.7} />;
    case "paw":
      return <PawPrint className={className} strokeWidth={1.7} />;
    default:
      return <Check className={className} strokeWidth={1.7} />;
  }
}
