"use client";

import React from "react";
import { InkWaveField, type InkWaveTheme } from "@/components/ui/component";

const settings = {
  theme: "auto",
  speed: 1,
  density: 1,
  amplitude: 1,
  interactive: true,
};

const VALID_THEMES: InkWaveTheme[] = ["auto", "light", "dark"];

export default function InkWaveFieldDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const theme: InkWaveTheme = VALID_THEMES.includes(config.theme as InkWaveTheme)
    ? (config.theme as InkWaveTheme)
    : "auto";

  const speed =
    typeof config.speed === "number" && Number.isFinite(config.speed)
      ? Math.max(0, Math.min(3, config.speed))
      : 1;

  const density =
    typeof config.density === "number" && Number.isFinite(config.density)
      ? Math.max(0.4, Math.min(1.6, config.density))
      : 1;

  const amplitude =
    typeof config.amplitude === "number" && Number.isFinite(config.amplitude)
      ? Math.max(0.4, Math.min(1.5, config.amplitude))
      : 1;

  const interactive = Boolean(config.interactive);

  return (
    <div className="w-full min-h-[460px] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[750px] aspect-[750/736] rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm">
        <InkWaveField
          theme={theme}
          speed={speed}
          density={density}
          amplitude={amplitude}
          interactive={interactive}
        />
      </div>
    </div>
  );
}

export { InkWaveFieldDemo as Demo, InkWaveFieldDemo as demo };