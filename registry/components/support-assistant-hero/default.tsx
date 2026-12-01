"use client";

import React from "react";
import {
  SupportAssistantHero,
  type SupportHeroAccent,
  type SupportHeroTheme,
} from "@/components/ui/component";

const settings = {
  theme: "auto",
  brandName: "Nuvora.Bot",
  ctaLabel: "Automate support",
  trialBadgeText: "14-day free trial",
  marqueeSpeed: 26,
  interactiveRobot: true,
  accentColor: "magenta",
};

const VALID_THEMES: SupportHeroTheme[] = ["auto", "light", "dark"];
const VALID_ACCENTS: SupportHeroAccent[] = ["magenta", "emerald", "violet"];

export function SupportAssistantHeroDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const theme: SupportHeroTheme = VALID_THEMES.includes(
    config.theme as SupportHeroTheme
  )
    ? (config.theme as SupportHeroTheme)
    : "auto";

  const accentColor: SupportHeroAccent = VALID_ACCENTS.includes(
    config.accentColor as SupportHeroAccent
  )
    ? (config.accentColor as SupportHeroAccent)
    : "magenta";

  const marqueeSpeed =
    typeof config.marqueeSpeed === "number" &&
    Number.isFinite(config.marqueeSpeed)
      ? Math.max(8, Math.min(90, config.marqueeSpeed))
      : 26;

  const brandName =
    typeof config.brandName === "string" && config.brandName.trim().length > 0
      ? config.brandName
      : "Nuvora.Bot";

  const ctaLabel =
    typeof config.ctaLabel === "string" && config.ctaLabel.trim().length > 0
      ? config.ctaLabel
      : "Automate support";

  const trialBadgeText =
    typeof config.trialBadgeText === "string" ? config.trialBadgeText : "";

  const interactiveRobot = Boolean(config.interactiveRobot);

  return (
    <div className="w-full min-h-screen">
      <SupportAssistantHero
        theme={theme}
        brandName={brandName}
        ctaLabel={ctaLabel}
        trialBadgeText={trialBadgeText}
        marqueeSpeed={marqueeSpeed}
        interactiveRobot={interactiveRobot}
        accentColor={accentColor}
      />
    </div>
  );
}

export {
  SupportAssistantHeroDemo as Demo,
  SupportAssistantHeroDemo as demo,
};
export default SupportAssistantHeroDemo;
