"use client";

import * as React from "react";
import { RulerScrubSlider } from "@/components/ui/component";

const settings = {
  defaultValue: 1,
  min: 1,
  max: 30,
  step: 1,
  padDigits: 2,
  disabled: false,
};

export default function RulerScrubSliderDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const min =
    typeof config.min === "number" && Number.isFinite(config.min)
      ? config.min
      : settings.min;
  const max =
    typeof config.max === "number" && Number.isFinite(config.max) && config.max > min
      ? config.max
      : Math.max(min + 1, settings.max);
  const step =
    typeof config.step === "number" && Number.isFinite(config.step) && config.step > 0
      ? config.step
      : settings.step;
  const padDigits =
    typeof config.padDigits === "number" && Number.isFinite(config.padDigits)
      ? Math.min(4, Math.max(1, Math.floor(config.padDigits)))
      : settings.padDigits;
  const clampedInitial = Math.min(
    max,
    Math.max(
      min,
      typeof config.defaultValue === "number" && Number.isFinite(config.defaultValue)
        ? config.defaultValue
        : settings.defaultValue
    )
  );
  const disabled = Boolean(config.disabled);

  const [value, setValue] = React.useState<number>(clampedInitial);

  React.useEffect(() => {
    setValue(clampedInitial);
  }, [clampedInitial]);

  return (
    <div className="flex min-h-[360px] w-full items-center justify-center p-6">
      <RulerScrubSlider
        value={value}
        onChange={setValue}
        min={min}
        max={max}
        step={step}
        padDigits={padDigits}
        disabled={disabled}
      />
    </div>
  );
}

export { RulerScrubSliderDemo as Demo, RulerScrubSliderDemo as demo };