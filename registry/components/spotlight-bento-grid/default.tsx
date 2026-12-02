"use client";

import React from "react";
import { SpotlightBentoGrid } from "@/components/ui/component";

const settings = {
  radius: 350,
  color: "#262626",
  animationSpeed: 5,
  dotSize: 3,
};

export default function SpotlightBentoGridDemo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };

  return (
    <div className="flex min-h-[640px] w-full items-center justify-center p-4 sm:p-8">
      <SpotlightBentoGrid
        radius={s.radius}
        color={s.color}
        animationSpeed={s.animationSpeed}
        dotSize={s.dotSize}
      />
    </div>
  );
}

export const Demo = SpotlightBentoGridDemo;
export const demo = SpotlightBentoGridDemo;
