"use client";

import React from "react";
import { LogoBentoGrid, type LogoBentoTheme } from "@/components/ui/component";

const settings = {
  headline: "Built for teams that\nship and scale",
  theme: "auto",
  interactive: true,
  animatedStripes: false,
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

  return (
    <div className="w-full min-h-[420px] flex items-center justify-center p-4 sm:p-8">
      <LogoBentoGrid
        headline={headline}
        theme={theme}
        interactive={Boolean(config.interactive)}
        animatedStripes={Boolean(config.animatedStripes)}
      />
    </div>
  );
}

export { LogoBentoGridDemo as Demo, LogoBentoGridDemo as demo };