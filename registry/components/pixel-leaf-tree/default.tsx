"use client";

import React from "react";
import {
  PixelLeafTree,
  type PixelLeafTreeSeason,
  type PixelLeafTreeTheme,
} from "@/components/ui/component";

const settings = {
  theme: "auto",
  season: "summer",
  windStrength: 0.25,
  brushRadius: 22,
  autoRegrow: true,
  interactive: true,
};

const VALID_THEMES: PixelLeafTreeTheme[] = ["auto", "light", "dark"];
const VALID_SEASONS: PixelLeafTreeSeason[] = ["summer", "autumn", "sakura", "frost"];

export default function PixelLeafTreeDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const theme: PixelLeafTreeTheme = VALID_THEMES.includes(
    config.theme as PixelLeafTreeTheme
  )
    ? (config.theme as PixelLeafTreeTheme)
    : "auto";

  const season: PixelLeafTreeSeason = VALID_SEASONS.includes(
    config.season as PixelLeafTreeSeason
  )
    ? (config.season as PixelLeafTreeSeason)
    : "summer";

  const windStrength =
    typeof config.windStrength === "number" && Number.isFinite(config.windStrength)
      ? Math.max(0, Math.min(1, config.windStrength))
      : 0.25;

  const brushRadius =
    typeof config.brushRadius === "number" && Number.isFinite(config.brushRadius)
      ? Math.max(8, Math.min(48, config.brushRadius))
      : 22;

  const autoRegrow = Boolean(config.autoRegrow);
  const interactive = Boolean(config.interactive);

  return (
    <div className="w-full min-h-[480px] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[780px] aspect-[4/3] rounded-2xl overflow-hidden border border-border shadow-sm">
        <PixelLeafTree
          theme={theme}
          season={season}
          windStrength={windStrength}
          brushRadius={brushRadius}
          autoRegrow={autoRegrow}
          interactive={interactive}
        />
      </div>
    </div>
  );
}

export { PixelLeafTreeDemo as Demo, PixelLeafTreeDemo as demo };