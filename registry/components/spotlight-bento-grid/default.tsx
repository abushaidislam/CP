"use client";

import React from "react";
import { SpotlightBentoGrid } from "@/components/ui/component";

const settings = {
  radius: 320,
  animationSpeed: 4.5,
  dotSize: 3,
  showDots: true,
};

export default function SpotlightBentoGridDemo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };

  return (
    <div className="flex min-h-[640px] w-full items-center justify-center p-4 sm:p-8">
      <SpotlightBentoGrid
        radius={s.radius}
        animationSpeed={s.animationSpeed}
        dotSize={s.dotSize}
        showDots={s.showDots}
      />
    </div>
  );
}

export const Demo = SpotlightBentoGridDemo;
export const demo = SpotlightBentoGridDemo;