"use client";

import React, { useEffect, useState } from "react";
import { PrecisionArcDial } from "@/components/ui/component";

const settings = {
  defaultValue: 49,
  min: 0,
  max: 100,
  step: 1,
  unit: "",
  soundEnabled: true,
};

export default function PrecisionArcDialDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const safeMin =
    typeof config.min === "number" && Number.isFinite(config.min)
      ? config.min
      : 0;
  const safeMax =
    typeof config.max === "number" &&
    Number.isFinite(config.max) &&
    config.max > safeMin
      ? config.max
      : safeMin + 100;
  const safeStep =
    typeof config.step === "number" &&
    Number.isFinite(config.step) &&
    config.step > 0
      ? config.step
      : 1;
  const safeInitial =
    typeof config.defaultValue === "number" &&
    Number.isFinite(config.defaultValue)
      ? Math.min(safeMax, Math.max(safeMin, config.defaultValue))
      : safeMin;
  const safeUnit = typeof config.unit === "string" ? config.unit : "";
  const safeSound =
    typeof config.soundEnabled === "boolean" ? config.soundEnabled : true;

  const [value, setValue] = useState<number>(safeInitial);

  useEffect(() => {
    setValue(safeInitial);
  }, [safeInitial]);

  return (
    <div className="w-full min-h-[340px] flex items-center justify-center p-6 sm:p-10">
      <PrecisionArcDial
        value={value}
        onChange={setValue}
        min={safeMin}
        max={safeMax}
        step={safeStep}
        unit={safeUnit}
        soundEnabled={safeSound}
      />
    </div>
  );
}

export { PrecisionArcDialDemo as Demo, PrecisionArcDialDemo as demo };