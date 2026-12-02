"use client";

import React from "react";
import {
  MetallicMetricShowcase,
  type MetallicMetricTheme,
} from "@/components/ui/component";

const settings = {
  value: 175720.76,
  prefix: "$",
  subtitle: "Partner fees distributed in November",
  showGrid: true,
  theme: "auto",
};

const VALID_THEMES: MetallicMetricTheme[] = ["auto", "light", "dark"];

export default function MetallicMetricShowcaseDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const safeTheme: MetallicMetricTheme = VALID_THEMES.includes(
    config.theme as MetallicMetricTheme
  )
    ? (config.theme as MetallicMetricTheme)
    : "auto";

  const safeValue =
    typeof config.value === "number" && Number.isFinite(config.value)
      ? config.value
      : settings.value;

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-4 sm:p-8">
      <MetallicMetricShowcase
        value={safeValue}
        prefix={typeof config.prefix === "string" ? config.prefix : settings.prefix}
        subtitle={
          typeof config.subtitle === "string" ? config.subtitle : settings.subtitle
        }
        showGrid={Boolean(config.showGrid)}
        theme={safeTheme}
      />
    </div>
  );
}

export {
  MetallicMetricShowcaseDemo as Demo,
  MetallicMetricShowcaseDemo as demo,
};