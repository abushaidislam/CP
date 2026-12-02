"use client";

import React from "react";
import {
  BillWorkflowShowcase,
  type BillWorkflowTheme,
} from "@/components/ui/component";

const settings = {
  theme: "auto",
  initialActiveIndex: 1,
  accentColor: "#7C5CFC",
  showMetrics: true,
  autoPlay: false,
};

const VALID_THEMES: BillWorkflowTheme[] = ["auto", "light", "dark"];

export default function BillWorkflowShowcaseDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: BillWorkflowTheme = VALID_THEMES.includes(
    config.theme as BillWorkflowTheme
  )
    ? (config.theme as BillWorkflowTheme)
    : "auto";

  const initialActiveIndex =
    typeof config.initialActiveIndex === "number" &&
    Number.isFinite(config.initialActiveIndex)
      ? Math.max(0, Math.min(2, Math.round(config.initialActiveIndex)))
      : 1;

  const accentColor =
    typeof config.accentColor === "string" && config.accentColor.trim()
      ? config.accentColor.trim()
      : "#7C5CFC";

  const showMetrics =
    typeof config.showMetrics === "boolean" ? config.showMetrics : true;

  const autoPlay =
    typeof config.autoPlay === "boolean" ? config.autoPlay : false;

  return (
    <div className="w-full min-h-[540px] flex items-center justify-center p-4 sm:p-8">
      <BillWorkflowShowcase
        theme={theme}
        initialActiveIndex={initialActiveIndex}
        accentColor={accentColor}
        showMetrics={showMetrics}
        autoPlay={autoPlay}
      />
    </div>
  );
}

export { BillWorkflowShowcaseDemo as Demo, BillWorkflowShowcaseDemo as demo };