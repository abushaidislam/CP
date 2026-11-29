"use client";

import React from "react";
import { AsciiEditorialShowcase } from "@/components/ui/component";

const settings = {
  brandName: "NUVORA",
  ensHandle: "NUVORA.ETH",
  statusLabel: "FULL SITE COMING SOON",
  waveSpeed: 1,
  waveHeight: 0.62,
};

export default function AsciiEditorialShowcaseDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const brandName =
    typeof config.brandName === "string" && config.brandName.trim().length > 0
      ? config.brandName
      : settings.brandName;

  const ensHandle =
    typeof config.ensHandle === "string" && config.ensHandle.trim().length > 0
      ? config.ensHandle
      : settings.ensHandle;

  const statusLabel =
    typeof config.statusLabel === "string" &&
    config.statusLabel.trim().length > 0
      ? config.statusLabel
      : settings.statusLabel;

  const waveSpeed =
    typeof config.waveSpeed === "number" && Number.isFinite(config.waveSpeed)
      ? Math.max(0.2, Math.min(3, config.waveSpeed))
      : settings.waveSpeed;

  const waveHeight =
    typeof config.waveHeight === "number" && Number.isFinite(config.waveHeight)
      ? Math.max(0.25, Math.min(0.85, config.waveHeight))
      : settings.waveHeight;

  return (
    <div className="w-full min-h-[540px] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[960px] overflow-hidden rounded-[20px] border border-neutral-200 dark:border-neutral-800/80 shadow-2xl">
        <AsciiEditorialShowcase
          brandName={brandName}
          ensHandle={ensHandle}
          statusLabel={statusLabel}
          waveSpeed={waveSpeed}
          waveHeight={waveHeight}
          viewportHeight="580px"
        />
      </div>
    </div>
  );
}

export {
  AsciiEditorialShowcaseDemo as Demo,
  AsciiEditorialShowcaseDemo as demo,
};