"use client";

import React from "react";
import { AsciiEditorialShowcase } from "@/components/ui/component";

const settings = {
  brandName: "NUVORA",
  intensity: 0.72,
  speed: 1,
  showHeader: false,
};

export default function AsciiEditorialShowcaseDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const brandName =
    typeof config.brandName === "string" && config.brandName.trim().length > 0
      ? config.brandName
      : settings.brandName;

  const intensity =
    typeof config.intensity === "number" && Number.isFinite(config.intensity)
      ? Math.max(0.25, Math.min(1, config.intensity))
      : settings.intensity;

  const speed =
    typeof config.speed === "number" && Number.isFinite(config.speed)
      ? Math.max(0.25, Math.min(2.5, config.speed))
      : settings.speed;

  const showHeader =
    typeof config.showHeader === "boolean"
      ? config.showHeader
      : settings.showHeader;

  return (
    <div className="w-full h-screen min-h-[100dvh] overflow-hidden">
      <AsciiEditorialShowcase
        brandName={brandName}
        intensity={intensity}
        speed={speed}
        showHeader={showHeader}
        theme="dark"
      />
    </div>
  );
}

export {
  AsciiEditorialShowcaseDemo as Demo,
  AsciiEditorialShowcaseDemo as demo,
};
