"use client";

import React, { useState } from "react";
import { Check, ShieldCheck, UserCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function AuthModal() {
  const { user, users, isAuthModalOpen, closeAuthModal, loginAsUser } = useAuth();
  const [submittingId, setSubmittingId] = useState<number | null>(null);

  const guests = users.filter((u) => !u.is_host);
  const hosts = users.filter((u) => u.is_host);

  const handleSelect = async (id: number) => {
    setSubmittingId(id);
    try {
      await loginAsUser(id);
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <Modal
      open={isAuthModalOpen}
      onClose={closeAuthModal}
      title="Log in or switch demo account"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="rounded-xl bg-[#F7F7F7] p-3.5 text-xs text-[#717171] dark:bg-neutral-800 dark:text-neutral-300">
          <div className="flex items-center gap-2 font-semibold text-[#222222] dark:text-white">
            <ShieldCheck className="h-4 w-4 text-[#FF385C]" />
            Instant Mock Authentication
          </div>
          <p className="mt-1">
            Pick any seeded guest or host below to test bookings, wishlists, reviews, and host listing management.
          </p>
        </div>

        <div>
          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#717171]">
            Travelers (Guests)
          </h3>
          <div className="space-y-2">
            {guests.map((u) => {
              const active = user?.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={submittingId !== null}
                  onClick={() => handleSelect(u.id)}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-xl border p-3 text-left transition",
                    active
                      ? "border-[#222222] bg-[#F7F7F7] dark:border-white dark:bg-neutral-800"
                      : "border-[#DDDDDD] hover:border-[#222222] dark:border-neutral-700 dark:hover:border-neutral-400"
                  )}
                >
                  <img
                    src={u.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80"}
                    alt={u.name}
                    className="h-11 w-11 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[#222222] dark:text-white">
                        {u.name}
                      </span>
                      <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-semibold text-[#222222] dark:bg-neutral-700 dark:text-neutral-200">
                        Guest
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#717171] dark:text-neutral-400">
                      {u.email}
                    </p>
                  </div>
                  {active && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF385C] text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#717171]">
            Hosts (Manage Listings & Reservations)
          </h3>
          <div className="space-y-2">
            {hosts.map((u) => {
              const active = user?.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={submittingId !== null}
                  onClick={() => handleSelect(u.id)}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-xl border p-3 text-left transition",
                    active
                      ? "border-[#222222] bg-[#F7F7F7] dark:border-white dark:bg-neutral-800"
                      : "border-[#DDDDDD] hover:border-[#222222] dark:border-neutral-700 dark:hover:border-neutral-400"
                  )}
                >
                  <img
                    src={u.avatar_url || "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80"}
                    alt={u.name}
                    className="h-11 w-11 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[#222222] dark:text-white">
                        {u.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FF385C]/10 px-2 py-0.5 text-[10px] font-semibold text-[#FF385C]">
                        <UserCheck className="h-3 w-3" />
                        Host
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#717171] dark:text-neutral-400">
                      {u.email}
                    </p>
                  </div>
                  {active && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF385C] text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
