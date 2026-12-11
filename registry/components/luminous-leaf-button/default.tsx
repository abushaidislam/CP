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

const STAGE_AMBIENT_GLOW: Record<LuminousLeafVariant, string> = {
  azure:
    "radial-gradient(62% 72% at 96% 96%, #133159 0%, #07162b 42%, #02050b 74%, #010205 100%)",
  violet:
    "radial-gradient(62% 72% at 96% 96%, #2a1857 0%, #110929 42%, #04030b 74%, #020105 100%)",
  emerald:
    "radial-gradient(62% 72% at 96% 96%, #0d3a2d 0%, #051a15 42%, #020706 74%, #010303 100%)",
  amber:
    "radial-gradient(62% 72% at 96% 96%, #45290c 0%, #1d1105 42%, #080502 74%, #030201 100%)",
};

const CARD_AMBIENT_BOUNCE: Record<LuminousLeafVariant, string> = {
  azure:
    "radial-gradient(280px 180px at 90% 88%, rgba(46, 142, 255, 0.14) 0%, rgba(18, 19, 23, 0) 72%)",
  violet:
    "radial-gradient(280px 180px at 90% 88%, rgba(139, 92, 246, 0.14) 0%, rgba(18, 19, 23, 0) 72%)",
  emerald:
    "radial-gradient(280px 180px at 90% 88%, rgba(16, 185, 129, 0.14) 0%, rgba(18, 19, 23, 0) 72%)",
  amber:
    "radial-gradient(280px 180px at 90% 88%, rgba(245, 158, 11, 0.14) 0%, rgba(18, 19, 23, 0) 72%)",
};

const CARD_OUTER_RADIUS: Record<LuminousLeafSize, string> = {
  sm: "36px",
  md: "42px",
  lg: "48px",
};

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
    <div className="flex h-full min-h-[540px] w-full items-stretch justify-stretch">
      {/* Full-bleed dark obsidian-to-midnight ambient showcase stage */}
      <div
        className="relative flex min-h-[540px] w-full flex-1 overflow-hidden rounded-[22px] border border-border"
        style={{
          backgroundColor: "#020408",
          backgroundImage: STAGE_AMBIENT_GLOW[variant],
        }}
      >
        {/* Full-width top-left cropped dark matte card with concentric bottom-right corner */}
        <div
          className="relative flex h-[76%] w-[82%] items-end justify-end p-5 sm:p-6"
          style={{
            backgroundColor: "#121317",
            backgroundImage: CARD_AMBIENT_BOUNCE[variant],
            borderRight: "1.5px solid #232731",
            borderBottom: "1.5px solid #232731",
            borderBottomRightRadius: CARD_OUTER_RADIUS[size],
            boxShadow:
              "0 28px 72px rgba(0, 0, 0, 0.78), inset -1px -1px 0 rgba(255, 255, 255, 0.035)",
          }}
        >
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
        </div>

        {/* Subtle live action counter tucked in the bottom-left margin */}
        {pressCount > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute bottom-5 left-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-slate-300 tabular-nums"
          >
            <span>Created</span>
            <span className="text-slate-400">×</span>
            <span>{pressCount}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export { Demo as demo };
export default Demo;
