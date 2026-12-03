"use client";

import React, { useEffect, useState } from "react";
import {
  WeatherModePill,
  type WeatherModePillSize,
  type WeatherModePillTheme,
} from "@/components/ui/component";

const settings = {
  defaultValue: "snow",
  size: "md",
  theme: "auto",
  tintedRim: true,
  disabled: false,
};

const VALID_MODES = ["sun", "snow", "rain", "night"] as const;
const VALID_SIZES: WeatherModePillSize[] = ["sm", "md", "lg"];
const VALID_THEMES: WeatherModePillTheme[] = ["auto", "light", "dark"];

export default function WeatherModePillDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const validMode = VALID_MODES.includes(
    config.defaultValue as (typeof VALID_MODES)[number]
  )
    ? config.defaultValue
    : "snow";

  const size: WeatherModePillSize = VALID_SIZES.includes(
    config.size as WeatherModePillSize
  )
    ? (config.size as WeatherModePillSize)
    : "md";

  const theme: WeatherModePillTheme = VALID_THEMES.includes(
    config.theme as WeatherModePillTheme
  )
    ? (config.theme as WeatherModePillTheme)
    : "auto";

  const [mode, setMode] = useState<string>(validMode);

  useEffect(() => {
    setMode(validMode);
  }, [validMode]);

  return (
    <div className="w-full min-h-[320px] flex items-center justify-center p-8">
      <WeatherModePill
        value={mode}
        onValueChange={setMode}
        size={size}
        theme={theme}
        tintedRim={Boolean(config.tintedRim)}
        disabled={Boolean(config.disabled)}
      />
    </div>
  );
}

export { WeatherModePillDemo as Demo, WeatherModePillDemo as demo };