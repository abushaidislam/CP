"use client";

import React from "react";
import { VoiceAgentHeroCard } from "@/components/ui/component";

const settings = {
  theme: "auto",
  headline: "Build customer service agents with empathy",
  description:
    "Bring human-like voice AI agents online to handle calls, qualify leads, and support customers 24/7.",
  callLabel: "Incoming call",
  callTime: "09:17",
  duration: 6,
  showBinaryOverlay: true,
};

type ThemeOption = "auto" | "light" | "dark";

const VALID_THEMES: ThemeOption[] = ["auto", "light", "dark"];

export default function VoiceAgentHeroCardDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: ThemeOption = VALID_THEMES.includes(config.theme as ThemeOption)
    ? (config.theme as ThemeOption)
    : "auto";

  const duration =
    typeof config.duration === "number" && Number.isFinite(config.duration)
      ? Math.max(1, Math.min(3600, Math.round(config.duration)))
      : 6;

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-6 sm:p-10">
      <VoiceAgentHeroCard
        theme={theme}
        headline={String(config.headline)}
        description={String(config.description)}
        callLabel={String(config.callLabel)}
        callTime={String(config.callTime)}
        duration={duration}
        showBinaryOverlay={Boolean(config.showBinaryOverlay)}
      />
    </div>
  );
}