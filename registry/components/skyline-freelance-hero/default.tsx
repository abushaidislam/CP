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
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=85",
  theme: "auto",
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
        theme={resolvedTheme}
      />
    </div>
  );
}

export { SkylineFreelanceHeroDemo as Demo, SkylineFreelanceHeroDemo as demo };