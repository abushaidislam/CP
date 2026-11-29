"use client";

import React from "react";
import { AsciiEditorialShowcase } from "@/components/ui/component";

const settings = {
  brandName: "SYED",
  fireIntensity: 0.68,
  fireSpeed: 1,
  showFire: true,
  theme: "auto",
};

const VALID_THEMES = ["auto", "light", "dark"] as const;
type ThemeOption = (typeof VALID_THEMES)[number];

export default function AsciiEditorialShowcaseDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const brandName =
    typeof config.brandName === "string" && config.brandName.trim().length > 0
      ? config.brandName
      : settings.brandName;

  const fireIntensity =
    typeof config.fireIntensity === "number" &&
    Number.isFinite(config.fireIntensity)
      ? Math.max(0.25, Math.min(1, config.fireIntensity))
      : settings.fireIntensity;

  const fireSpeed =
    typeof config.fireSpeed === "number" && Number.isFinite(config.fireSpeed)
      ? Math.max(0.25, Math.min(2.5, config.fireSpeed))
      : settings.fireSpeed;

  const showFire =
    typeof config.showFire === "boolean" ? config.showFire : settings.showFire;

  const theme: ThemeOption = VALID_THEMES.includes(config.theme as ThemeOption)
    ? (config.theme as ThemeOption)
    : "auto";

  return (
    <div className="w-full min-h-[100dvh] flex flex-col justify-end">
      <AsciiEditorialShowcase
        brandName={brandName}
        fireIntensity={fireIntensity}
        fireSpeed={fireSpeed}
        showFire={showFire}
        theme={theme}
      />
    </div>
  );
}

export {
  AsciiEditorialShowcaseDemo as Demo,
  AsciiEditorialShowcaseDemo as demo,
};
