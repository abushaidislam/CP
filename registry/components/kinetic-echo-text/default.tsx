"use client";

import React from "react";
import {
  KineticEchoText,
  type KineticEchoAnchorMode,
  type KineticEchoDirection,
  type KineticEchoPalette,
} from "@/components/ui/component";

const settings = {
  text: "25",
  layers: 8,
  speed: 1,
  direction: "outward",
  palette: "cobalt",
  anchorMode: "alternating",
};

const VALID_DIRECTIONS: KineticEchoDirection[] = ["outward", "inward"];
const VALID_PALETTES: KineticEchoPalette[] = [
  "cobalt",
  "violet",
  "emerald",
  "amber",
  "crimson",
];
const VALID_ANCHORS: KineticEchoAnchorMode[] = [
  "alternating",
  "bottom-left",
  "top-right",
  "center",
];

export default function KineticEchoTextDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const direction: KineticEchoDirection = VALID_DIRECTIONS.includes(
    config.direction as KineticEchoDirection
  )
    ? (config.direction as KineticEchoDirection)
    : "outward";

  const palette: KineticEchoPalette = VALID_PALETTES.includes(
    config.palette as KineticEchoPalette
  )
    ? (config.palette as KineticEchoPalette)
    : "cobalt";

  const anchorMode: KineticEchoAnchorMode = VALID_ANCHORS.includes(
    config.anchorMode as KineticEchoAnchorMode
  )
    ? (config.anchorMode as KineticEchoAnchorMode)
    : "alternating";

  const layers =
    typeof config.layers === "number" && Number.isFinite(config.layers)
      ? Math.max(3, Math.min(14, Math.round(config.layers)))
      : 8;

  const speed =
    typeof config.speed === "number" && Number.isFinite(config.speed)
      ? Math.max(0, Math.min(4, config.speed))
      : 1;

  const text = typeof config.text === "string" ? config.text : "25";

  return (
    <div className="flex w-full min-h-[420px] items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-[680px]">
        <KineticEchoText
          text={text}
          layers={layers}
          speed={speed}
          direction={direction}
          palette={palette}
          anchorMode={anchorMode}
        />
      </div>
    </div>
  );
}

export { KineticEchoTextDemo as Demo, KineticEchoTextDemo as demo };