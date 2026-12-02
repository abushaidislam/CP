"use client";

import React from "react";
import {
  CollaborativeAgencyHero,
  type CollaborativeHeroTheme,
} from "@/components/ui/component";

const settings = {
  theme: "auto",
  autoPlay: true,
  cycleSpeed: 1,
  brandName: "kora.",
  ctaLabel: "Get in touch",
};

const VALID_THEMES: CollaborativeHeroTheme[] = ["auto", "light", "dark"];

export default function CollaborativeAgencyHeroDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: CollaborativeHeroTheme = VALID_THEMES.includes(
    config.theme as CollaborativeHeroTheme
  )
    ? (config.theme as CollaborativeHeroTheme)
    : "auto";

  const cycleSpeed =
    typeof config.cycleSpeed === "number" && Number.isFinite(config.cycleSpeed)
      ? Math.min(2.5, Math.max(0.4, config.cycleSpeed))
      : 1;

  return (
    <div className="flex w-full items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl">
        <CollaborativeAgencyHero
          theme={theme}
          autoPlay={Boolean(config.autoPlay)}
          cycleSpeed={cycleSpeed}
          brandName={
            typeof config.brandName === "string" && config.brandName.trim()
              ? config.brandName
              : "kora."
          }
          ctaLabel={
            typeof config.ctaLabel === "string" && config.ctaLabel.trim()
              ? config.ctaLabel
              : "Get in touch"
          }
        />
      </div>
    </div>
  );
}

export {
  CollaborativeAgencyHeroDemo as Demo,
  CollaborativeAgencyHeroDemo as demo,
};