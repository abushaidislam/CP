"use client";

import * as React from "react";
import {
  OrbitalDateDial,
  type OrbitalDateDialSize,
  type OrbitalDateDialTheme,
} from "@/components/ui/component";

const settings = {
  defaultValue: 25,
  min: 1,
  max: 31,
  autoPlay: true,
  stepIntervalMs: 1000,
  size: "lg",
  theme: "auto",
  showHousing: true,
  padZero: false,
  loop: false,
};

function resolveSize(value: unknown): OrbitalDateDialSize {
  if (value === "sm" || value === "md" || value === "lg") return value;
  return "lg";
}

function resolveTheme(value: unknown): OrbitalDateDialTheme {
  if (value === "auto" || value === "light" || value === "dark") return value;
  return "auto";
}

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };
  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-8">
      <OrbitalDateDial
        defaultValue={typeof merged.defaultValue === "number" ? merged.defaultValue : 25}
        min={typeof merged.min === "number" ? merged.min : 1}
        max={typeof merged.max === "number" ? merged.max : 31}
        autoPlay={Boolean(merged.autoPlay)}
        stepIntervalMs={
          typeof merged.stepIntervalMs === "number" ? merged.stepIntervalMs : 1000
        }
        size={resolveSize(merged.size)}
        theme={resolveTheme(merged.theme)}
        showHousing={Boolean(merged.showHousing)}
        padZero={Boolean(merged.padZero)}
        loop={Boolean(merged.loop)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;