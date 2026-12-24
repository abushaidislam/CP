"use client";

import React from "react";
import { ExportStepCard, type ExportAccent } from "@/components/ui/component";

const settings = {
  accent: "indigo",
  fileLabel: "PPT",
  interactive: true,
};

const VALID_ACCENTS: ExportAccent[] = ["indigo", "blue", "violet", "emerald"];

export default function ExportStepCardDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const accent: ExportAccent = VALID_ACCENTS.includes(
    config.accent as ExportAccent
  )
    ? (config.accent as ExportAccent)
    : "indigo";

  return (
    <div className="flex w-full items-center justify-center p-6">
      <ExportStepCard
        accent={accent}
        fileLabel={typeof config.fileLabel === "string" ? config.fileLabel : "PPT"}
        interactive={Boolean(config.interactive)}
      />
    </div>
  );
}

export { ExportStepCardDemo as Demo, ExportStepCardDemo as demo };