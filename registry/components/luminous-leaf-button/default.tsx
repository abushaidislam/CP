"use client";

import * as React from "react";
import {
  LuminousLeafButton,
  type LuminousLeafCorner,
  type LuminousLeafSize,
  type LuminousLeafVariant,
} from "@/components/ui/component";

const settings = {
  label: "Create",
  variant: "azure",
  size: "lg",
  sharpCorner: "top-right",
  interactiveGlow: true,
  loading: false,
  disabled: false,
};

const VALID_VARIANTS = new Set<LuminousLeafVariant>([
  "azure",
  "violet",
  "emerald",
  "amber",
]);
const VALID_SIZES = new Set<LuminousLeafSize>(["sm", "md", "lg"]);
const VALID_CORNERS = new Set<LuminousLeafCorner>([
  "top-right",
  "top-left",
  "bottom-right",
  "bottom-left",
]);

export interface DemoProps {
  label?: string;
  variant?: string;
  size?: string;
  sharpCorner?: string;
  interactiveGlow?: boolean;
  loading?: boolean;
  disabled?: boolean;
}

export function Demo(props: DemoProps) {
  const merged = { ...settings, ...props };

  const variant: LuminousLeafVariant = VALID_VARIANTS.has(
    merged.variant as LuminousLeafVariant
  )
    ? (merged.variant as LuminousLeafVariant)
    : "azure";

  const size: LuminousLeafSize = VALID_SIZES.has(
    merged.size as LuminousLeafSize
  )
    ? (merged.size as LuminousLeafSize)
    : "lg";

  const sharpCorner: LuminousLeafCorner = VALID_CORNERS.has(
    merged.sharpCorner as LuminousLeafCorner
  )
    ? (merged.sharpCorner as LuminousLeafCorner)
    : "top-right";

  const [pressCount, setPressCount] = React.useState(0);

  return (
    <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-4 p-8">
      <LuminousLeafButton
        label={typeof merged.label === "string" ? merged.label : "Create"}
        variant={variant}
        size={size}
        sharpCorner={sharpCorner}
        interactiveGlow={Boolean(merged.interactiveGlow)}
        loading={Boolean(merged.loading)}
        disabled={Boolean(merged.disabled)}
        onClick={() => setPressCount((count) => count + 1)}
      />
      <p
        aria-live="polite"
        className="text-xs font-medium tracking-wide text-muted-foreground tabular-nums"
      >
        {pressCount === 0
          ? "Click or press Enter to trigger action"
          : `Triggered ${pressCount} ${pressCount === 1 ? "time" : "times"}`}
      </p>
    </div>
  );
}

export { Demo as demo };
export default Demo;