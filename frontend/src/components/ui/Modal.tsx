"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  bodyClassName?: string;
  hideHeader?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidthClass = "max-w-xl",
  bodyClassName,
  hideHeader = false,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const timer = window.setTimeout(() => {
      panelRef.current?.focus();
    }, 10);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[1px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title || "Dialog"}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-airbnb-modal outline-none sm:rounded-2xl dark:bg-neutral-900 dark:border dark:border-neutral-800",
          maxWidthClass
        )}
      >
        {!hideHeader && (
          <div className="relative flex items-center justify-center border-b border-[#EBEBEB] px-6 py-4 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute left-4 flex h-8 w-8 items-center justify-center rounded-full text-[#222222] transition hover:bg-[#F7F7F7] dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="text-base font-bold text-[#222222] dark:text-white">
              {title}
            </h2>
          </div>
        )}
        <div className={cn("flex-1 overflow-y-auto px-6 py-5", bodyClassName)}>
          {children}
        </div>
        {footer && (
          <div className="border-t border-[#EBEBEB] bg-white px-6 py-4 dark:border-neutral-800 dark:bg-neutral-900">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
