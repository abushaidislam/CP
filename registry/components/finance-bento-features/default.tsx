"use client";

import React from "react";
import {
  FinanceBentoFeatures,
  type FinanceBentoTheme,
} from "@/components/ui/component";

const settings = {
  brandName: "Veltro",
  showBadge: true,
  interactive: true,
  theme: "auto",
};

const VALID_THEMES: FinanceBentoTheme[] = ["auto", "light", "dark"];

export function FinanceBentoFeaturesDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: FinanceBentoTheme = VALID_THEMES.includes(
    config.theme as FinanceBentoTheme
  )
    ? (config.theme as FinanceBentoTheme)
    : "auto";

  const brandName =
    typeof config.brandName === "string" && config.brandName.trim().length > 0
      ? config.brandName.trim()
      : "Veltro";

  return (
    <div className="flex w-full items-center justify-center p-4 sm:p-6">
      <FinanceBentoFeatures
        brandName={brandName}
        showBadge={Boolean(config.showBadge)}
        interactive={Boolean(config.interactive)}
        theme={theme}
      />
    </div>
  );
}

export {
  FinanceBentoFeaturesDemo as Demo,
  FinanceBentoFeaturesDemo as demo,
};
export default FinanceBentoFeaturesDemo;