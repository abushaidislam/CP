"use client";

import React from "react";
import { PostcardGlobeComposer } from "@/components/ui/component";

const settings = {
  theme: "auto",
  initialRecipient: "mia",
  flightDuration: 6.5,
  showStamp: true,
};

type ValidTheme = "auto" | "light" | "dark";
type ValidRecipient = "mia" | "liam" | "hana";

const VALID_THEMES: ValidTheme[] = ["auto", "light", "dark"];
const VALID_RECIPIENTS: ValidRecipient[] = ["mia", "liam", "hana"];

export function PostcardGlobeComposerDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: ValidTheme = VALID_THEMES.includes(config.theme as ValidTheme)
    ? (config.theme as ValidTheme)
    : "auto";

  const initialRecipient: ValidRecipient = VALID_RECIPIENTS.includes(
    config.initialRecipient as ValidRecipient
  )
    ? (config.initialRecipient as ValidRecipient)
    : "mia";

  const flightDuration =
    typeof config.flightDuration === "number" &&
    Number.isFinite(config.flightDuration)
      ? Math.min(12, Math.max(2.5, config.flightDuration))
      : 6.5;

  const showStamp =
    typeof config.showStamp === "boolean" ? config.showStamp : true;

  return (
    <div className="w-full min-h-[520px] flex items-center justify-center p-6 sm:p-10">
      <PostcardGlobeComposer
        theme={theme}
        initialRecipient={initialRecipient}
        flightDuration={flightDuration}
        showStamp={showStamp}
      />
    </div>
  );
}

export {
  PostcardGlobeComposerDemo as Demo,
  PostcardGlobeComposerDemo as demo,
};
export default PostcardGlobeComposerDemo;