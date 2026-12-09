"use client";

import React from "react";
import { AppEcosystemBento } from "@/components/ui/component";

const settings = {
  brandName: "Nuvora",
  accentColor: "#f04e32",
  animateDataPulses: true,
  interactivePreview: true,
};

export default function AppEcosystemBentoDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const brandName =
    typeof config.brandName === "string" && config.brandName.trim().length > 0
      ? config.brandName
      : "Nuvora";

  const accentColor =
    typeof config.accentColor === "string" &&
    config.accentColor.trim().length > 0
      ? config.accentColor
      : "#f04e32";

  return (
    <div className="flex min-h-[540px] w-full items-center justify-center p-4 sm:p-8">
      <AppEcosystemBento
        brandName={brandName}
        accentColor={accentColor}
        animateDataPulses={Boolean(config.animateDataPulses)}
        interactivePreview={Boolean(config.interactivePreview)}
      />
    </div>
  );
}

export { AppEcosystemBentoDemo as Demo, AppEcosystemBentoDemo as demo };