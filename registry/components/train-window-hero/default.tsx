"use client";

import React from "react";
import { TrainWindowHero, type TrainAtmosphere } from "@/components/ui/component";

const settings = {
  brandName: "Wayline",
  badgeText: "12K+ already on board",
  atmosphere: "daylight",
  speed: 1,
  cabinSway: true,
};

const VALID_ATMOSPHERES: TrainAtmosphere[] = [
  "daylight",
  "golden-hour",
  "dusk",
];

export default function TrainWindowHeroDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const atmosphere: TrainAtmosphere = VALID_ATMOSPHERES.includes(
    config.atmosphere as TrainAtmosphere
  )
    ? (config.atmosphere as TrainAtmosphere)
    : "daylight";

  const speed =
    typeof config.speed === "number" && Number.isFinite(config.speed)
      ? Math.max(0, Math.min(3, config.speed))
      : 1;

  return (
    <div className="w-full">
      <TrainWindowHero
        brandName={String(config.brandName ?? settings.brandName)}
        badgeText={String(config.badgeText ?? settings.badgeText)}
        atmosphere={atmosphere}
        speed={speed}
        cabinSway={Boolean(config.cabinSway)}
      />
    </div>
  );
}

export { TrainWindowHeroDemo as Demo, TrainWindowHeroDemo as demo };