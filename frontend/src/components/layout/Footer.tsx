"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Globe } from "lucide-react";
import { ComingSoonModal, type PlaceholderTopic } from "./ComingSoonModal";

export function Footer() {
  const [topic, setTopic] = useState<PlaceholderTopic | null>(null);

  const openInfo = (title: string) => {
    setTopic({
      title,
      description: `${title} documentation and policies are simulated for this Airbnb clone demo.`,
    });
  };

  return (
    <footer className="border-t border-[#EBEBEB] bg-[#F7F7F7] pb-20 pt-10 md:pb-8 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mx-auto max-w-airbnb px-6 md:px-10 xl:px-20">
        <div className="grid grid-cols-1 gap-8 border-b border-[#DDDDDD] pb-10 sm:grid-cols-3 dark:border-neutral-800">
          <div>
            <h3 className="mb-3 text-sm font-bold text-[#222222] dark:text-white">
              Support
            </h3>
            <ul className="space-y-2.5 text-sm text-[#222222] dark:text-neutral-300">
              {["Help Center", "AirCover", "Anti-discrimination", "Disability support", "Cancellation options"].map(
                (label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => openInfo(label)}
                      className="hover:underline"
                    >
                      {label}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-[#222222] dark:text-white">
              Hosting
            </h3>
            <ul className="space-y-2.5 text-sm text-[#222222] dark:text-neutral-300">
              <li>
                <Link href="/host" className="hover:underline">
                  Airbnb your home
                </Link>
              </li>
              {["AirCover for Hosts", "Hosting resources", "Community forum", "Hosting responsibly"].map(
                (label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => openInfo(label)}
                      className="hover:underline"
                    >
                      {label}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold text-[#222222] dark:text-white">
              Airbnb
            </h3>
            <ul className="space-y-2.5 text-sm text-[#222222] dark:text-neutral-300">
              {["Newsroom", "New features", "Careers", "Investors", "Gift cards"].map(
                (label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => openInfo(label)}
                      className="hover:underline"
                    >
                      {label}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-6 text-sm text-[#222222] sm:flex-row sm:items-center dark:text-neutral-300">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>© {new Date().getFullYear()} Airbnb Clone Demo</span>
            <span>·</span>
            <button type="button" onClick={() => openInfo("Terms")} className="hover:underline">
              Terms
            </button>
            <span>·</span>
            <button type="button" onClick={() => openInfo("Sitemap")} className="hover:underline">
              Sitemap
            </button>
            <span>·</span>
            <button type="button" onClick={() => openInfo("Privacy")} className="hover:underline">
              Privacy
            </button>
          </div>

          <div className="flex items-center gap-5 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-4 w-4" />
              English (US)
            </span>
            <span>$ USD</span>
          </div>
        </div>
      </div>

      <ComingSoonModal topic={topic} onClose={() => setTopic(null)} />
    </footer>
  );
}
