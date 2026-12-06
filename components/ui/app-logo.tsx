"use client";

import React from "react";
import { cn } from "@/lib/utils";
import {
  BentoMorphLogo,
  type BentoMorphLogoTheme,
  type BentoMorphLogoTrigger,
} from "@/components/ui/bento-morph-logo";

const SIZE_CONFIG = {
  xs: { markPx: 18, tilePx: 20, boxClass: "size-5" },
  sm: { markPx: 20, tilePx: 24, boxClass: "size-6" },
  md: { markPx: 22, tilePx: 28, boxClass: "size-7" },
  lg: { markPx: 30, tilePx: 36, boxClass: "size-9" },
  xl: { markPx: 40, tilePx: 48, boxClass: "size-12" },
} as const;

export interface AppLogoProps {
  size?: keyof typeof SIZE_CONFIG;
  /**
   * "mark" renders the frameless animated 5-tile Bento mark.
   * "tile" renders the Bento mark inside a framed architectural tile.
   */
  variant?: "mark" | "tile";
  /** Motion trigger mode (defaults to "hover" for interactive CP monogram morph). */
  trigger?: BentoMorphLogoTrigger;
  /** Theme adaptation mode (defaults to "auto" to match Day/Dark theme). */
  theme?: BentoMorphLogoTheme;
  /** Kept for backward compatibility with previous static image callers. */
  priority?: boolean;
  className?: string;
}

export function AppLogo({
  size = "md",
  variant = "mark",
  trigger = "hover",
  theme = "auto",
  className,
}: AppLogoProps) {
  const { markPx, tilePx, boxClass } = SIZE_CONFIG[size];
  const resolvedPx = variant === "tile" ? tilePx : markPx;

  return (
    <BentoMorphLogo
      size={resolvedPx}
      trigger={trigger}
      theme={theme}
      showFrame={variant === "tile"}
      ariaLabel="Component Studio"
      className={cn(boxClass, "shrink-0 justify-center", className)}
    />
  );
}
