"use client";

import React from "react";
import {
  WorkspaceBentoGrid,
  type WorkspaceBentoTheme,
} from "@/components/ui/component";

const settings = {
  theme: "auto",
  autoPlay: true,
  marqueeSpeed: 22,
  globeSpeed: 1,
};

const VALID_THEMES: WorkspaceBentoTheme[] = ["auto", "light", "dark"];

export default function WorkspaceBentoGridDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: WorkspaceBentoTheme = VALID_THEMES.includes(
    config.theme as WorkspaceBentoTheme
  )
    ? (config.theme as WorkspaceBentoTheme)
    : "auto";

  const marqueeSpeed =
    typeof config.marqueeSpeed === "number" && Number.isFinite(config.marqueeSpeed)
      ? Math.min(60, Math.max(6, config.marqueeSpeed))
      : 22;

  const globeSpeed =
    typeof config.globeSpeed === "number" && Number.isFinite(config.globeSpeed)
      ? Math.min(3, Math.max(0.2, config.globeSpeed))
      : 1;

  return (
    <div className="mx-auto flex w-full max-w-5xl items-center justify-center p-4 sm:p-6">
      <WorkspaceBentoGrid
        theme={theme}
        autoPlay={Boolean(config.autoPlay)}
        marqueeSpeed={marqueeSpeed}
        globeSpeed={globeSpeed}
      />
    </div>
  );
}

export { WorkspaceBentoGridDemo as Demo, WorkspaceBentoGridDemo as demo };