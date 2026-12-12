"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";

interface StepperProps {
  label: string;
  subtitle?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
}

export function Stepper({
  label,
  subtitle,
  value,
  min = 0,
  max = 20,
  step = 1,
  onChange,
}: StepperProps) {
  const canDecrement = value > min;
  const canIncrement = value < max;

  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <div className="text-sm font-semibold text-[#222222] dark:text-white">{label}</div>
        {subtitle && (
          <div className="text-xs text-[#717171] dark:text-neutral-400">{subtitle}</div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!canDecrement}
          onClick={() => onChange(Math.max(min, value - step))}
          aria-label={`Decrease ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#B0B0B0] text-[#717171] transition hover:border-[#222222] hover:text-[#222222] disabled:cursor-not-allowed disabled:border-[#EBEBEB] disabled:text-[#DDDDDD] dark:border-neutral-600 dark:text-neutral-300 dark:hover:border-white dark:hover:text-white dark:disabled:border-neutral-800 dark:disabled:text-neutral-700"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center text-sm font-medium tabular-nums text-[#222222] dark:text-white">
          {value}
        </span>
        <button
          type="button"
          disabled={!canIncrement}
          onClick={() => onChange(Math.min(max, value + step))}
          aria-label={`Increase ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#B0B0B0] text-[#717171] transition hover:border-[#222222] hover:text-[#222222] disabled:cursor-not-allowed disabled:border-[#EBEBEB] disabled:text-[#DDDDDD] dark:border-neutral-600 dark:text-neutral-300 dark:hover:border-white dark:hover:text-white dark:disabled:border-neutral-800 dark:disabled:text-neutral-700"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
