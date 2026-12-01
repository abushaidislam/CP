"use client";

import React from "react";
import { FluidAuraStats } from "@/components/ui/component";
import type { FluidStatsTheme } from "@/components/ui/component";

const settings = {
  theme: "auto",
  speed: 1,
  interactive: true,
  defaultActiveIndex: -1,
  showDividers: true,
};

const VALID_THEMES: FluidStatsTheme[] = ["auto", "light", "dark"];

export default function FluidAuraStatsDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: FluidStatsTheme = VALID_THEMES.includes(
    config.theme as FluidStatsTheme
  )
    ? (config.theme as FluidStatsTheme)
    : "auto";

  const speed =
    typeof config.speed === "number" && Number.isFinite(config.speed)
      ? Math.min(3, Math.max(0.2, config.speed))
      : 1;

  const defaultActiveIndex =
    typeof config.defaultActiveIndex === "number" &&
    Number.isFinite(config.defaultActiveIndex)
      ? Math.min(2, Math.max(-1, Math.round(config.defaultActiveIndex)))
      : -1;

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-4 sm:p-8">
      <FluidAuraStats
        theme={theme}
        speed={speed}
        interactive={Boolean(config.interactive)}
        defaultActiveIndex={defaultActiveIndex}
        showDividers={Boolean(config.showDividers)}
      />
    </div>
  );
}

export { FluidAuraStatsDemo as Demo, FluidAuraStatsDemo as demo };