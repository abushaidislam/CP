"use client";

import React from "react";
import {
  ObsidianCalligraphicIcon,
  type MotionMode,
} from "@/components/ui/component";

const settings = {
  motionMode: "ambient",
  size: 280,
  grainIntensity: 0.46,
  autoPlay: true,
  replayOnClick: true,
  animationDuration: 1.1,
  tiltStrength: 12,
};

const VALID_MODES: MotionMode[] = ["ambient", "dock", "logo"];

export default function ObsidianCalligraphicIconDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const motionMode: MotionMode = VALID_MODES.includes(
    config.motionMode as MotionMode
  )
    ? (config.motionMode as MotionMode)
    : "ambient";

  const size =
    typeof config.size === "number" && Number.isFinite(config.size)
      ? Math.min(Math.max(config.size, 64), 480)
      : settings.size;

  const grainIntensity =
    typeof config.grainIntensity === "number" &&
    Number.isFinite(config.grainIntensity)
      ? Math.min(Math.max(config.grainIntensity, 0), 1)
      : settings.grainIntensity;

  const animationDuration =
    typeof config.animationDuration === "number" &&
    Number.isFinite(config.animationDuration)
      ? Math.min(Math.max(config.animationDuration, 0.4), 2.5)
      : settings.animationDuration;

  const tiltStrength =
    typeof config.tiltStrength === "number" &&
    Number.isFinite(config.tiltStrength)
      ? Math.min(Math.max(config.tiltStrength, 0), 24)
      : settings.tiltStrength;

  const autoPlay = Boolean(config.autoPlay);
  const replayOnClick = Boolean(config.replayOnClick);

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-8">
      <ObsidianCalligraphicIcon
        motionMode={motionMode}
        size={size}
        grainIntensity={grainIntensity}
        autoPlay={autoPlay}
        replayOnClick={replayOnClick}
        animationDuration={animationDuration}
        tiltStrength={tiltStrength}
      />
    </div>
  );
}

export {
  ObsidianCalligraphicIconDemo as Demo,
  ObsidianCalligraphicIconDemo as demo,
};
