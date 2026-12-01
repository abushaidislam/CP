"use client";

import React, { useEffect, useState } from "react";
import {
  SegmentedProgressCard,
  type SegmentedProgressTheme,
} from "@/components/ui/component";

const settings = {
  value: 66,
  trend: 30,
  segments: 33,
  title: "Progress Indicator",
  subtitle: "You are on track to finish the goal three days early",
  interactive: true,
  theme: "auto",
};

const VALID_THEMES: SegmentedProgressTheme[] = ["auto", "dark", "light"];

export default function SegmentedProgressCardDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const safeInitialValue =
    typeof config.value === "number" && Number.isFinite(config.value)
      ? Math.min(100, Math.max(0, Math.round(config.value)))
      : 66;

  const [value, setValue] = useState<number>(safeInitialValue);

  useEffect(() => {
    setValue(safeInitialValue);
  }, [safeInitialValue]);

  const safeTrend =
    typeof config.trend === "number" && Number.isFinite(config.trend)
      ? Math.round(config.trend)
      : 30;

  const safeSegments =
    typeof config.segments === "number" && Number.isFinite(config.segments)
      ? Math.min(60, Math.max(5, Math.round(config.segments)))
      : 33;

  const safeTheme: SegmentedProgressTheme = VALID_THEMES.includes(
    config.theme as SegmentedProgressTheme
  )
    ? (config.theme as SegmentedProgressTheme)
    : "auto";

  return (
    <div className="w-full min-h-[380px] flex items-center justify-center p-6 sm:p-8">
      <SegmentedProgressCard
        value={value}
        onValueChange={setValue}
        trend={safeTrend}
        segments={safeSegments}
        title={
          typeof config.title === "string" ? config.title : settings.title
        }
        subtitle={
          typeof config.subtitle === "string"
            ? config.subtitle
            : settings.subtitle
        }
        interactive={Boolean(config.interactive)}
        theme={safeTheme}
      />
    </div>
  );
}

export {
  SegmentedProgressCardDemo as Demo,
  SegmentedProgressCardDemo as demo,
};