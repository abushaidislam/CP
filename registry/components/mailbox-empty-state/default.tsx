"use client";

import React from "react";
import {
  MailboxEmptyState,
  type MailboxEmptyStateSize,
} from "@/components/ui/component";

const settings = {
  title: "You’re all caught up!",
  description:
    "When you receive order updates, mentions, or automation alerts, they'll show up here to keep you in the loop.",
  accentColor: "#FF5D00",
  size: "md",
  interactive: true,
};

const VALID_SIZES: MailboxEmptyStateSize[] = ["sm", "md", "lg"];

export default function MailboxEmptyStateDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const size: MailboxEmptyStateSize = VALID_SIZES.includes(
    config.size as MailboxEmptyStateSize
  )
    ? (config.size as MailboxEmptyStateSize)
    : "md";

  const accentColor =
    typeof config.accentColor === "string" &&
    config.accentColor.trim().length > 0
      ? config.accentColor
      : "#FF5D00";

  return (
    <div className="flex min-h-[380px] w-full items-center justify-center p-6">
      <MailboxEmptyState
        title={typeof config.title === "string" ? config.title : settings.title}
        description={
          typeof config.description === "string"
            ? config.description
            : settings.description
        }
        accentColor={accentColor}
        size={size}
        interactive={Boolean(config.interactive)}
      />
    </div>
  );
}

export { MailboxEmptyStateDemo as Demo, MailboxEmptyStateDemo as demo };