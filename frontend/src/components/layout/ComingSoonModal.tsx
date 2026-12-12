"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export interface PlaceholderTopic {
  title: string;
  description: string;
}

export function ComingSoonModal({
  topic,
  onClose,
}: {
  topic: PlaceholderTopic | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={Boolean(topic)}
      onClose={onClose}
      title={topic?.title || "Coming soon"}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center py-4 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF385C]/10 text-[#FF385C]">
          <Sparkles className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-bold text-[#222222] dark:text-white">
          {topic?.title} is coming soon
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#717171] dark:text-neutral-400">
          {topic?.description}
        </p>
        <div className="mt-6 w-full">
          <Button variant="dark" fullWidth onClick={onClose}>
            Got it
          </Button>
        </div>
      </div>
    </Modal>
  );
}
