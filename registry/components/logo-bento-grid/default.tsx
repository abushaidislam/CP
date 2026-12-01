"use client";

import React from "react";
import { LogoBentoGrid, type LogoBentoTheme } from "@/components/ui/component";

const settings = {
  headline: "Built for teams that\nship and scale",
  theme: "auto",
  autoShuffle: true,
  shuffleInterval: 3200,
  interactive: true,
};

const VALID_THEMES: LogoBentoTheme[] = ["auto", "dark", "light"];

export default function LogoBentoGridDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const theme: LogoBentoTheme = VALID_THEMES.includes(
    config.theme as LogoBentoTheme
  )
    ? (config.theme as LogoBentoTheme)
    : "auto";

  const headline =
    typeof config.headline === "string" && config.headline.trim().length > 0
      ? config.headline
      : settings.headline;

  const shuffleInterval =
    typeof config.shuffleInterval === "number" &&
    Number.isFinite(config.shuffleInterval)
      ? Math.min(10000, Math.max(1400, config.shuffleInterval))
      : settings.shuffleInterval;

  return (
    <div className="w-full min-h-[420px] flex items-center justify-center p-4 sm:p-8">
      <LogoBentoGrid
        headline={headline}
        theme={theme}
        autoShuffle={Boolean(config.autoShuffle)}
        shuffleInterval={shuffleInterval}
        interactive={Boolean(config.interactive)}
      />
    </div>
  );
}

export { LogoBentoGridDemo as Demo, LogoBentoGridDemo as demo };
