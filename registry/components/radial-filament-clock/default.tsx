"use client";

import React from "react";
import {
  RadialFilamentClock,
  type RadialFilamentClockFormat,
  type RadialFilamentClockTheme,
} from "@/components/ui/component";

const settings = {
  timeFormat: "24h",
  organicSway: true,
  filamentOpacity: 0.38,
  showSecondsLabels: true,
  theme: "auto",
};

const VALID_FORMATS: RadialFilamentClockFormat[] = ["24h", "12h"];
const VALID_THEMES: RadialFilamentClockTheme[] = ["auto", "light", "dark"];

export default function RadialFilamentClockDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const timeFormat: RadialFilamentClockFormat = VALID_FORMATS.includes(
    config.timeFormat as RadialFilamentClockFormat
  )
    ? (config.timeFormat as RadialFilamentClockFormat)
    : "24h";

  const theme: RadialFilamentClockTheme = VALID_THEMES.includes(
    config.theme as RadialFilamentClockTheme
  )
    ? (config.theme as RadialFilamentClockTheme)
    : "auto";

  const filamentOpacity =
    typeof config.filamentOpacity === "number" &&
    Number.isFinite(config.filamentOpacity)
      ? Math.min(0.85, Math.max(0.15, config.filamentOpacity))
      : 0.38;

  return (
    <div className="flex min-h-[480px] w-full items-center justify-center p-6 sm:p-10">
      <RadialFilamentClock
        timeFormat={timeFormat}
        organicSway={Boolean(config.organicSway)}
        filamentOpacity={filamentOpacity}
        showSecondsLabels={Boolean(config.showSecondsLabels)}
        theme={theme}
      />
    </div>
  );
}

export { RadialFilamentClockDemo as Demo, RadialFilamentClockDemo as demo };
