"use client";

import React from "react";
import PdLogo from "../components/ui/component";

const settings = {
  noiseIntensity: 10,
  blurAmount: 10,
};

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };

  return (
    <div className="min-h-full w-full flex items-center justify-center p-6 font-sans">
      <PdLogo
        noiseIntensity={s.noiseIntensity}
        blurAmount={s.blurAmount}
      />
    </div>
  );
}
