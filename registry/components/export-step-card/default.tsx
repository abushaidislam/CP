"use client";

import React from "react";
import {
  ExportStepCard,
  type ExportAccent,
  type ExportCardVariant,
} from "@/components/ui/component";

const settings = {
  variant: "rim-glow",
  accent: "ember",
  fileLabel: "PPT",
  interactive: true,
};

const VALID_VARIANTS: ExportCardVariant[] = ["default", "rim-glow"];
const VALID_ACCENTS: ExportAccent[] = [
  "ember",
  "indigo",
  "blue",
  "violet",
  "emerald",
];

export default function ExportStepCardDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const variant: ExportCardVariant = VALID_VARIANTS.includes(
    config.variant as ExportCardVariant
  )
    ? (config.variant as ExportCardVariant)
    : "rim-glow";

  const accent: ExportAccent = VALID_ACCENTS.includes(
    config.accent as ExportAccent
  )
    ? (config.accent as ExportAccent)
    : "ember";

  return (
    <div className="flex w-full items-center justify-center p-6">
      <ExportStepCard
        variant={variant}
        accent={accent}
        fileLabel={typeof config.fileLabel === "string" ? config.fileLabel : "PPT"}
        interactive={Boolean(config.interactive)}
      />
    </div>
  );
}

export { ExportStepCardDemo as Demo, ExportStepCardDemo as demo };
