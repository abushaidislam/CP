"use client";

import React, { useId, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type MailboxEmptyStateSize = "sm" | "md" | "lg";

export interface MailboxEmptyStateProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Primary headline displayed beneath the mailbox illustration. */
  title?: string;
  /** Supporting description explaining what will appear when items arrive. */
  description?: string;
  /** Primary hex color for the mailbox shell; interior and post shades derive automatically. */
  accentColor?: string;
  /** Controls the proportional scale of the illustration and typography. */
  size?: MailboxEmptyStateSize;
  /** Enables tactile spring animations on hover and click. */
  interactive?: boolean;
  /** Optional action element (e.g. a button or link) rendered below the description. */
  action?: React.ReactNode;
  /** Optional callback fired when the user interacts with the mailbox illustration. */
  onMailboxClick?: () => void;
}

interface MailboxPalette {
  shell: string;
  flap: string;
  postLeft: string;
  interior: string;
  interiorFloor: string;
  pivot: string;
}

const DEFAULT_ORANGE_HEX = "#FF5D00";

const DEFAULT_ORANGE_PALETTE: MailboxPalette = {
  shell: "#FF5D00",
  flap: "#FF6205",
  postLeft: "#EE5500",
  interior: "#692600",
  interiorFloor: "#421500",
  pivot: "#5C2100",
};

function parseHexColor(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function mixWithBlack(
  [r, g, b]: [number, number, number],
  factor: number
): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, "0");
  return `#${toHex(r * factor)}${toHex(g * factor)}${toHex(b * factor)}`;
}

function deriveMailboxPalette(accentColor: string): MailboxPalette {
  const normalized = accentColor.trim().toUpperCase();
  if (normalized === DEFAULT_ORANGE_HEX) {
    return DEFAULT_ORANGE_PALETTE;
  }
  const rgb = parseHexColor(normalized);
  if (!rgb) {
    return DEFAULT_ORANGE_PALETTE;
  }
  const cleanHex = `#${normalized.replace(/^#/, "")}`;
  return {
    shell: cleanHex,
    flap: cleanHex,
    postLeft: mixWithBlack(rgb, 0.92),
    interior: mixWithBlack(rgb, 0.41),
    interiorFloor: mixWithBlack(rgb, 0.25),
    pivot: mixWithBlack(rgb, 0.36),
  };
}

const SIZE_CONFIG: Record<
  MailboxEmptyStateSize,
  {
    svgClass: string;
    gapClass: string;
    titleClass: string;
    descriptionClass: string;
    maxWidthClass: string;
  }
> = {
  sm: {
    svgClass: "w-36 h-36",
    gapClass: "mt-4",
    titleClass: "text-base font-semibold tracking-tight",
    descriptionClass: "mt-1.5 text-xs leading-relaxed",
    maxWidthClass: "max-w-[300px]",
  },
  md: {
    svgClass: "w-48 h-48",
    gapClass: "mt-5",
    titleClass: "text-[19px] font-semibold tracking-[-0.015em]",
    descriptionClass: "mt-2 text-[13.5px] leading-[1.55]",
    maxWidthClass: "max-w-[385px]",
  },
  lg: {
    svgClass: "w-56 h-56",
    gapClass: "mt-6",
    titleClass: "text-2xl font-semibold tracking-[-0.02em]",
    descriptionClass: "mt-2.5 text-sm leading-relaxed",
    maxWidthClass: "max-w-[440px]",
  },
};

const MailboxEmptyState = React.forwardRef<HTMLDivElement, MailboxEmptyStateProps>(
  (
    {
      title = "You’re all caught up!",
      description = "When you receive order updates, mentions, or automation alerts, they'll show up here to keep you in the loop.",
      accentColor = DEFAULT_ORANGE_HEX,
      size = "md",
      interactive = true,
      action,
      onMailboxClick,
      className,
      ...props
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const postMaskId = `mailbox-post-mask-${uid}`;
    const postFadeGradId = `mailbox-post-fade-${uid}`;

    const shouldReduceMotion = useReducedMotion();
    const [isHovered, setIsHovered] = useState(false);
    const [isFlagChecked, setIsFlagChecked] = useState(false);

    const palette = useMemo(
      () => deriveMailboxPalette(accentColor),
      [accentColor]
    );
    const styles = SIZE_CONFIG[size] ?? SIZE_CONFIG.md;

    const handleTrigger = () => {
      if (!interactive) return;
      setIsFlagChecked((prev) => !prev);
      onMailboxClick?.();
    };

    const flagRotation =
      shouldReduceMotion || !interactive
        ? 0
        : isFlagChecked
          ? -24
          : isHovered
            ? -10
            : 0;

    const flapRotation =
      shouldReduceMotion || !interactive
        ? 0
        : isFlagChecked
          ? 5
          : isHovered
            ? 2.5
            : 0;

    return (
      <div
        ref={ref}
        role="status"
        aria-live="polite"
        className={cn(
          "flex w-full flex-col items-center justify-center px-6 py-10 text-center select-none",
          className
        )}
        {...props}
      >
        <motion.button
          type="button"
          disabled={!interactive}
          aria-label={
            interactive
              ? isFlagChecked
                ? "Lower mailbox flag"
                : "Raise mailbox flag"
              : undefined
          }
          aria-pressed={interactive ? isFlagChecked : undefined}
          onClick={handleTrigger}
          onMouseEnter={() => interactive && setIsHovered(true)}
          onMouseLeave={() => interactive && setIsHovered(false)}
          onFocus={() => interactive && setIsHovered(true)}
          onBlur={() => interactive && setIsHovered(false)}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
          }
          className={cn(
            "relative flex items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background dark:brightness-105",
            interactive ? "cursor-pointer" : "cursor-default"
          )}
        >
          <svg
            viewBox="0 0 220 205"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={cn(styles.svgClass, "overflow-visible")}
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={postFadeGradId}
                x1="0"
                y1="146"
                x2="0"
                y2="196"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>
              <mask id={postMaskId}>
                <rect x="0" y="0" width="220" height="146" fill="#FFFFFF" />
                <rect
                  x="0"
                  y="146"
                  width="220"
                  height="54"
                  fill={`url(#${postFadeGradId})`}
                />
              </mask>
            </defs>

            {/* Vertical Post with smooth bottom alpha fade */}
            <g mask={`url(#${postMaskId})`}>
              {/* Left sunlit face of post */}
              <rect
                x="119"
                y="96"
                width="8"
                height="100"
                fill={palette.postLeft}
              />
              {/* Right shaded face of post */}
              <rect
                x="127"
                y="94"
                width="12"
                height="102"
                fill={palette.interior}
              />
            </g>

            {/* Mailbox Outer Arch & Right Side Shell */}
            <path
              d="M84 22 H152 C170 22 183 36 183 56 V88 C183 90.5 181.2 92.6 178.7 93.1 L107 106 L84 22 Z"
              fill={palette.shell}
            />

            {/* Interior Cavity (Dark Brown Arch Opening) */}
            <path
              d="M60 94 V56 C60 36 71 22 84 22 C97 22 108 36 108 56 V106 L60 94 Z"
              fill={palette.interior}
            />

            {/* Interior Floor Shadow Plane */}
            <path
              d="M60 94 L108 87.5 V106 L60 94 Z"
              fill={palette.interiorFloor}
            />

            {/* Front Hinged Door Flap */}
            <motion.g
              style={{ transformOrigin: "84px 100px" }}
              animate={{ rotate: flapRotation }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 360, damping: 26, mass: 0.7 }
              }
            >
              <path
                d="M60 94 L38 116 A24.74 21 14 0 0 86 128 L108 106 Z"
                fill={palette.flap}
              />
            </motion.g>

            {/* Side Signal Flag Hub */}
            <circle cx="133" cy="68" r="10.5" fill={palette.pivot} />

            {/* White Signal Flag Arm */}
            <motion.g
              style={{ transformOrigin: "133px 68px" }}
              animate={{ rotate: flagRotation }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 420, damping: 24, mass: 0.65 }
              }
            >
              <path
                d="M133 68 L155 47 L163.5 55.5"
                stroke="#FFFFFF"
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.g>
          </svg>
        </motion.button>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.34, delay: 0.08, ease: [0.22, 1, 0.36, 1] }
          }
          className={cn(
            "flex flex-col items-center",
            styles.gapClass,
            styles.maxWidthClass
          )}
        >
          <h3 className={cn("text-foreground dark:text-foreground", styles.titleClass)}>
            {title}
          </h3>
          {description ? (
            <p
              className={cn(
                "tabular-nums text-muted-foreground dark:text-muted-foreground",
                styles.descriptionClass
              )}
            >
              {description}
            </p>
          ) : null}
          {action ? <div className="mt-5">{action}</div> : null}
        </motion.div>
      </div>
    );
  }
);

MailboxEmptyState.displayName = "MailboxEmptyState";

export {
  MailboxEmptyState,
  MailboxEmptyState as component,
  MailboxEmptyState as Component,
};
export default MailboxEmptyState;