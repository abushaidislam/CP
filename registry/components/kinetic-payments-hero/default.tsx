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
    <div className="flex min-h-[680px] w-full items-center justify-center p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-[1160px]">
        <KineticPaymentsHero
          theme={theme}
          brandName={brandName}
          subtitle={subtitle}
          animateTokens={Boolean(config.animateTokens)}
          interactiveTilt={Boolean(config.interactiveTilt)}
        />
      </div>
    </div>
  );
}

export { KineticPaymentsHeroDemo as Demo, KineticPaymentsHeroDemo as demo };