"use client";

import React from "react";
import {
  SkylineFreelanceHero,
  type HeroThemeMode,
} from "@/components/ui/component";

const settings = {
  brandName: "Flinkeo",
  headlineLine1: "Run your freelance",
  headlineLine2: "business like a pro",
  primaryCtaLabel: "Try Flinkeo free",
  secondaryCtaLabel: "See features",
  dashboardImageUrl:
    "https://miro.medium.com/v2/resize:fit:1400/1*LTNqM0iQkzBHQ4ryLz_3TQ.png",
  tiltAngle: 20,
  theme: "light",
};

const VALID_THEMES: HeroThemeMode[] = ["auto", "light", "dark"];

export default function SkylineFreelanceHeroDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };
  const resolvedTheme: HeroThemeMode = VALID_THEMES.includes(
    config.theme as HeroThemeMode
  )
    ? (config.theme as HeroThemeMode)
    : "auto";

  return (
    <div className="w-full">
      <SkylineFreelanceHero
        brandName={config.brandName}
        headlineLine1={config.headlineLine1}
        headlineLine2={config.headlineLine2}
        primaryCtaLabel={config.primaryCtaLabel}
        secondaryCtaLabel={config.secondaryCtaLabel}
        dashboardImageUrl={config.dashboardImageUrl}
        tiltAngle={config.tiltAngle}
        theme={resolvedTheme}
      />
    </div>
  );
}

export { SkylineFreelanceHeroDemo as Demo, SkylineFreelanceHeroDemo as demo };
