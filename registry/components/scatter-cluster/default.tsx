"use client";

import React from "react";
import {
  ScatterCluster,
  type ScatterClusterMode,
  type ScatterClusterTheme,
} from "@/components/ui/component";

const settings = {
  mode: "scroll",
  headline: "One studio.\nEvery discipline.",
  description:
    "Track, court, road and snow. Built for the work, measured the same way everywhere it competes.",
  spread: 1,
  theme: "auto",
};

const VALID_MODES: ScatterClusterMode[] = ["scroll", "hover", "autoplay"];
const VALID_THEMES: ScatterClusterTheme[] = ["auto", "light", "dark"];

export default function ScatterClusterDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const mode: ScatterClusterMode = VALID_MODES.includes(
    config.mode as ScatterClusterMode
  )
    ? (config.mode as ScatterClusterMode)
    : "scroll";

  const theme: ScatterClusterTheme = VALID_THEMES.includes(
    config.theme as ScatterClusterTheme
  )
    ? (config.theme as ScatterClusterTheme)
    : "auto";

  const spread =
    typeof config.spread === "number" && Number.isFinite(config.spread)
      ? Math.max(0.6, Math.min(1.25, config.spread))
      : 1;

  return (
    <div className="h-[100dvh] min-h-[480px] w-full overflow-hidden">
      <ScatterCluster
        mode={mode}
        headline={
          typeof config.headline === "string"
            ? config.headline
            : settings.headline
        }
        description={
          typeof config.description === "string"
            ? config.description
            : settings.description
        }
        spread={spread}
        theme={theme}
        className="h-full w-full"
      />
    </div>
  );
}

export { ScatterClusterDemo as Demo, ScatterClusterDemo as demo };
