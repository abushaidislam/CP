"use client";

import React from "react";
import { HangingTeamCards } from "@/components/ui/component";

const settings = {
  shimmerIntensity: 0.85,
  swingPhysics: true,
  wireSag: 28,
  allowMultipleFlipped: false,
  showFooterHints: true,
};

export default function HangingTeamCardsDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const shimmerIntensity =
    typeof config.shimmerIntensity === "number" && Number.isFinite(config.shimmerIntensity)
      ? Math.max(0, Math.min(1, config.shimmerIntensity))
      : 0.85;

  const wireSag =
    typeof config.wireSag === "number" && Number.isFinite(config.wireSag)
      ? Math.max(0, Math.min(64, config.wireSag))
      : 28;

  return (
    <div className="w-full">
      <HangingTeamCards
        shimmerIntensity={shimmerIntensity}
        swingPhysics={Boolean(config.swingPhysics)}
        wireSag={wireSag}
        allowMultipleFlipped={Boolean(config.allowMultipleFlipped)}
        showFooterHints={Boolean(config.showFooterHints)}
      />
    </div>
  );
}

export { HangingTeamCardsDemo as Demo, HangingTeamCardsDemo as demo };
