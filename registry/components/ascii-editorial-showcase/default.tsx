"use client";

import React from "react";
import { AsciiEditorialShowcase } from "@/components/ui/component";

const settings = {
  brandName: "NUVORA",
  intensity: 0.72,
  speed: 1,
  showHeader: true,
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
      ? Math.max(0.2, Math.min(2.5, config.speed))
      : settings.speed;

  const showHeader =
    typeof config.showHeader === "boolean"
      ? config.showHeader
      : settings.showHeader;

  return (
    <div className="w-full min-h-[520px] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[960px] h-[540px] overflow-hidden rounded-[20px] border border-neutral-200 dark:border-neutral-800/80 shadow-2xl">
        <AsciiEditorialShowcase
          brandName={brandName}
          intensity={intensity}
          speed={speed}
          showHeader={showHeader}
          theme="dark"
        />
      </div>
    </div>
  );
}

export {
  AsciiEditorialShowcaseDemo as Demo,
  AsciiEditorialShowcaseDemo as demo,
};
