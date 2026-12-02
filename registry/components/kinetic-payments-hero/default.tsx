"use client";

import React from "react";
import { KineticPaymentsHero } from "@/components/ui/component";

const settings = {
  theme: "auto",
  brandName: "Veltro",
  subtitle:
    "A faster, lower-cost way to move and settle global digital payments in real time.",
  animateTokens: true,
  interactiveTilt: true,
};

const VALID_THEMES = ["auto", "light", "dark"] as const;
type ThemeOption = (typeof VALID_THEMES)[number];

export default function KineticPaymentsHeroDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: ThemeOption = VALID_THEMES.includes(config.theme as ThemeOption)
    ? (config.theme as ThemeOption)
    : "auto";

  const brandName =
    typeof config.brandName === "string" && config.brandName.trim().length > 0
      ? config.brandName
      : settings.brandName;

  const subtitle =
    typeof config.subtitle === "string"
      ? config.subtitle
      : settings.subtitle;

  return (
    <div className="w-full">
      <KineticPaymentsHero
        theme={theme}
        brandName={brandName}
        subtitle={subtitle}
        animateTokens={Boolean(config.animateTokens)}
        interactiveTilt={Boolean(config.interactiveTilt)}
      />
    </div>
  );
}

export { KineticPaymentsHeroDemo as Demo, KineticPaymentsHeroDemo as demo };