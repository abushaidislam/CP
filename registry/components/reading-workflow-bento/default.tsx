"use client";

import React from "react";
import { ReadingWorkflowBento } from "@/components/ui/component";

const settings = {
  heading: "How it works",
  brandName: "Folio",
  initialGoal: 7,
  autoPlay: true,
  theme: "auto",
};

const VALID_THEMES = ["auto", "light", "dark"] as const;

export default function ReadingWorkflowBentoDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const safeTheme = VALID_THEMES.includes(
    config.theme as (typeof VALID_THEMES)[number]
  )
    ? (config.theme as "auto" | "light" | "dark")
    : "auto";

  const safeGoal =
    typeof config.initialGoal === "number" && Number.isFinite(config.initialGoal)
      ? Math.min(12, Math.max(1, Math.round(config.initialGoal)))
      : 7;

  return (
    <div className="w-full min-h-[600px] flex items-center justify-center py-8">
      <ReadingWorkflowBento
        heading={typeof config.heading === "string" ? config.heading : "How it works"}
        brandName={typeof config.brandName === "string" ? config.brandName : "Folio"}
        initialGoal={safeGoal}
        autoPlay={Boolean(config.autoPlay)}
        theme={safeTheme}
      />
    </div>
  );
}

export { ReadingWorkflowBentoDemo as Demo, ReadingWorkflowBentoDemo as demo };