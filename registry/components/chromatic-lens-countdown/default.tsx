"use client";

import React from "react";
import { ChromaticLensCountdown } from "@/components/ui/component";

const settings = {
  size: 320,
  stepDuration: 1,
  dispersion: 1,
  autoPlay: true,
  loop: true,
  interactive: true,
};

export default function ChromaticLensCountdownDemo(
  props: Partial<typeof settings>
) {
  const config = {
    ...settings,
    ...props,
  };

  const size =
    typeof config.size === "number" && Number.isFinite(config.size)
      ? Math.min(560, Math.max(140, config.size))
      : 320;

  const stepDuration =
    typeof config.stepDuration === "number" && Number.isFinite(config.stepDuration)
      ? Math.min(3, Math.max(0.4, config.stepDuration))
      : 1;

  const dispersion =
    typeof config.dispersion === "number" && Number.isFinite(config.dispersion)
      ? Math.min(1.8, Math.max(0, config.dispersion))
      : 1;

  const autoPlay = Boolean(config.autoPlay);
  const loop = Boolean(config.loop);
  const interactive = Boolean(config.interactive);

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-8">
      <ChromaticLensCountdown
        size={size}
        stepDuration={stepDuration}
        dispersion={dispersion}
        autoPlay={autoPlay}
        loop={loop}
        interactive={interactive}
      />
    </div>
  );
}

export { ChromaticLensCountdownDemo as Demo, ChromaticLensCountdownDemo as demo };