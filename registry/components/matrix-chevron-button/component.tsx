"use client";

import React, { useId, useMemo, useRef, useState, useEffect } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";

function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(" ");
}

export type MatrixChevronAccent = "default" | "lime" | "amber" | "cyan" | "coral";
export type MatrixChevronSize = "sm" | "md" | "lg";
export type MatrixChevronTrigger = "click" | "hover";

export interface MatrixChevronButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "className"> {
  /** Primary button label displayed in the resting state. */
  label?: string;
  /** Accent color preset: "default" uses shadcn/ui monochrome zinc light/dark colors. */
  accent?: MatrixChevronAccent;
  /** Size preset scaling height, pill width, chevron matrix, and typography. */
  size?: MatrixChevronSize;
  /** Interaction mode: click to toggle expansion (default) or hover to expand. */
  trigger?: MatrixChevronTrigger;
  /** Duration in seconds for one full left-to-right dot-matrix wave cycle. */
  waveSpeed?: number;
  /** Optional controlled expanded state (overrides internal click/hover state). */
  expanded?: boolean;
  /** Callback fired when the expanded state toggles in click mode. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Optional custom classes merged onto the button element. */
  className?: string;
}

interface AccentPalette {
  pillGradient: string;
  pillInnerShadow: string;
  pillGloss: string;
  dotActive: string;
  dotMid: string;
  dotDimFill: string;
  dotDimStroke: string;
  dotGlow: string;
  ambientGlowDark: string;
  focusRing: string;
}

const ACCENT_PALETTES: Record<Exclude<MatrixChevronAccent, "default">, AccentPalette> = {
  lime: {
    pillGradient:
      "linear-gradient(180deg, #e7ff72 0%, #d8fd35 46%, #d2fe00 100%)",
    pillInnerShadow:
      "inset 0 1.5px 1px rgba(255, 255, 255, 0.8), inset 0 -1.5px 1.5px rgba(120, 152, 0, 0.35), inset 1px 0 1px rgba(255, 255, 255, 0.35), inset -1px 0 1px rgba(255, 255, 255, 0.35)",
    pillGloss:
      "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 100%)",
    dotActive: "#1a2016",
    dotMid: "#5b7119",
    dotDimFill: "#d6fe28",
    dotDimStroke: "rgba(26, 32, 22, 0.36)",
    dotGlow: "rgba(255, 255, 255, 0.42)",
    ambientGlowDark: "rgba(210, 254, 0, 0.22)",
    focusRing: "focus-visible:ring-[#d2fe00]/70",
  },
  amber: {
    pillGradient:
      "linear-gradient(180deg, #ffe27a 0%, #ffc426 48%, #ffaa00 100%)",
    pillInnerShadow:
      "inset 0 1.5px 1px rgba(255, 255, 255, 0.8), inset 0 -1.5px 1.5px rgba(168, 96, 0, 0.35), inset 1px 0 1px rgba(255, 255, 255, 0.35), inset -1px 0 1px rgba(255, 255, 255, 0.35)",
    pillGloss:
      "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 100%)",
    dotActive: "#23190b",
    dotMid: "#82560c",
    dotDimFill: "#ffbe1f",
    dotDimStroke: "rgba(35, 25, 11, 0.34)",
    dotGlow: "rgba(255, 255, 255, 0.42)",
    ambientGlowDark: "rgba(255, 176, 0, 0.24)",
    focusRing: "focus-visible:ring-[#ffb800]/70",
  },
  cyan: {
    pillGradient:
      "linear-gradient(180deg, #8ef8ff 0%, #3ce9ff 48%, #00d9f5 100%)",
    pillInnerShadow:
      "inset 0 1.5px 1px rgba(255, 255, 255, 0.82), inset 0 -1.5px 1.5px rgba(0, 125, 150, 0.35), inset 1px 0 1px rgba(255, 255, 255, 0.35), inset -1px 0 1px rgba(255, 255, 255, 0.35)",
    pillGloss:
      "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 100%)",
    dotActive: "#0b1e26",
    dotMid: "#126072",
    dotDimFill: "#2be4fc",
    dotDimStroke: "rgba(11, 30, 38, 0.34)",
    dotGlow: "rgba(255, 255, 255, 0.45)",
    ambientGlowDark: "rgba(0, 217, 245, 0.24)",
    focusRing: "focus-visible:ring-[#00d9f5]/70",
  },
  coral: {
    pillGradient:
      "linear-gradient(180deg, #ff9d7e 0%, #ff744d 48%, #ff572c 100%)",
    pillInnerShadow:
      "inset 0 1.5px 1px rgba(255, 255, 255, 0.72), inset 0 -1.5px 1.5px rgba(156, 36, 10, 0.38), inset 1px 0 1px rgba(255, 255, 255, 0.3), inset -1px 0 1px rgba(255, 255, 255, 0.3)",
    pillGloss:
      "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 100%)",
    dotActive: "#260f0a",
    dotMid: "#7d2914",
    dotDimFill: "#ff6e47",
    dotDimStroke: "rgba(38, 15, 10, 0.36)",
    dotGlow: "rgba(255, 255, 255, 0.36)",
    ambientGlowDark: "rgba(255, 87, 44, 0.26)",
    focusRing: "focus-visible:ring-[#ff6a42]/70",
  },
};

interface SizeMetrics {
  height: number;
  inset: number;
  outerRadius: number;
  innerRadius: number;
  idlePillWidth: number;
  chevronWidth: number;
  chevronHeight: number;
  idealChevronGap: number;
  textPaddingLeft: number;
  textPaddingRight: number;
  fontSizeClass: string;
}

const SIZE_METRICS: Record<MatrixChevronSize, SizeMetrics> = {
  sm: {
    height: 48,
    inset: 2.5,
    outerRadius: 8,
    innerRadius: 5.5,
    idlePillWidth: 52,
    chevronWidth: 12.5,
    chevronHeight: 15.5,
    idealChevronGap: 9.5,
    textPaddingLeft: 70,
    textPaddingRight: 18,
    fontSizeClass: "text-[14px]",
  },
  md: {
    height: 58,
    inset: 3,
    outerRadius: 10,
    innerRadius: 7,
    idlePillWidth: 62,
    chevronWidth: 14.5,
    chevronHeight: 18.5,
    idealChevronGap: 11,
    textPaddingLeft: 86,
    textPaddingRight: 22,
    fontSizeClass: "text-[17px]",
  },
  lg: {
    height: 68,
    inset: 3.5,
    outerRadius: 11.5,
    innerRadius: 8,
    idlePillWidth: 74,
    chevronWidth: 17.5,
    chevronHeight: 22,
    idealChevronGap: 13,
    textPaddingLeft: 102,
    textPaddingRight: 26,
    fontSizeClass: "text-[20px]",
  },
};

// 10-dot chevron matrix on a 4-column x 5-row grid (exact reference geometry)
const CHEVRON_DOTS: ReadonlyArray<{ col: number; row: number }> = [
  { col: 0, row: 0 },
  { col: 1, row: 0 },
  { col: 1, row: 1 },
  { col: 2, row: 1 },
  { col: 2, row: 2 },
  { col: 3, row: 2 },
  { col: 1, row: 3 },
  { col: 2, row: 3 },
  { col: 0, row: 4 },
  { col: 1, row: 4 },
];

const EXPAND_TRANSITION = {
  type: "spring" as const,
  stiffness: 320,
  damping: 32,
  mass: 0.85,
};

export const MatrixChevronButton = React.forwardRef<
  HTMLButtonElement,
  MatrixChevronButtonProps
>(function MatrixChevronButton(
  {
    label = "Book a demo",
    accent = "default",
    size = "md",
    trigger = "click",
    waveSpeed = 1.6,
    expanded: controlledExpanded,
    onExpandedChange,
    disabled = false,
    className,
    onClick,
    onKeyDown,
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
    type = "button",
    ...rest
  },
  forwardedRef
) {
  const rawId = useId();
  const safeId = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ""), [rawId]);
  const prefersReducedMotion = useReducedMotion();

  const innerRef = useRef<HTMLButtonElement | null>(null);
  const [isClickedOpen, setIsClickedOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [buttonWidth, setButtonWidth] = useState<number>(0);

  const isShadcnDefault = accent === "default" || !(accent in ACCENT_PALETTES);
  const customPalette = !isShadcnDefault
    ? ACCENT_PALETTES[accent as Exclude<MatrixChevronAccent, "default">]
    : null;

  const metrics = SIZE_METRICS[size] ?? SIZE_METRICS.md;
  const clampedWaveSpeed = Number.isFinite(waveSpeed)
    ? Math.min(Math.max(waveSpeed, 0.5), 5)
    : 1.6;

  useEffect(() => {
    if (disabled) {
      setIsClickedOpen(false);
      setIsHovered(false);
      setIsFocused(false);
    }
  }, [disabled]);

  useEffect(() => {
    const node = innerRef.current;
    if (!node) return;

    const updateWidth = () => {
      const nextWidth = node.getBoundingClientRect().width;
      if (nextWidth > 0) setButtonWidth(nextWidth);
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, [label, size]);

  const setRefs = (node: HTMLButtonElement | null) => {
    innerRef.current = node;
    if (typeof forwardedRef === "function") {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  const isExpanded =
    !disabled &&
    (controlledExpanded !== undefined
      ? controlledExpanded
      : trigger === "hover"
        ? isHovered || isFocused
        : isClickedOpen);

  // Guaranteed symmetrical left/right margins + even chevron spacing for any label width
  const sideMargin = (metrics.idlePillWidth - metrics.chevronWidth) / 2;
  const fallbackInnerWidth =
    sideMargin * 2 + metrics.chevronWidth * 7 + metrics.idealChevronGap * 6;
  const expandedInnerWidth =
    buttonWidth > 0
      ? Math.max(metrics.idlePillWidth, buttonWidth - metrics.inset * 2)
      : fallbackInnerWidth;

  const usableSpan = Math.max(
    metrics.chevronWidth,
    expandedInnerWidth - sideMargin * 2
  );
  const idealPitch = metrics.chevronWidth + metrics.idealChevronGap;
  const chevronCount = Math.max(
    2,
    Math.round((usableSpan + metrics.idealChevronGap) / idealPitch)
  );
  const dynamicGap =
    chevronCount > 1
      ? Math.max(
          4,
          (usableSpan - chevronCount * metrics.chevronWidth) /
            (chevronCount - 1)
        )
      : 0;

  const expandedWidth =
    buttonWidth > 0
      ? expandedInnerWidth
      : `calc(100% - ${metrics.inset * 2}px)`;

  const scopeClass = `mcb-scope-${safeId}`;
  const keyframesName = `mcb-wave-${safeId}`;

  return (
    <div
      className={cn(
        scopeClass,
        "relative isolate inline-flex items-center justify-center"
      )}
    >
      {/* Scoped theme tokens + zero-rerender 60fps dot-matrix traveling wave */}
      <style>{`
        .${scopeClass} {
          --mcb-pill-bg: ${
            customPalette
              ? customPalette.pillGradient
              : "linear-gradient(180deg, #ffffff 0%, #f4f4f5 52%, #e4e4e7 100%)"
          };
          --mcb-pill-shadow: ${
            customPalette
              ? customPalette.pillInnerShadow
              : "inset 0 1.5px 1px rgba(255, 255, 255, 0.95), inset 0 -1.5px 1.5px rgba(24, 24, 27, 0.16), inset 1px 0 1px rgba(255, 255, 255, 0.65), inset -1px 0 1px rgba(255, 255, 255, 0.65)"
          };
          --mcb-pill-gloss: ${
            customPalette
              ? customPalette.pillGloss
              : "linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 100%)"
          };
          --mcb-dot-active: ${customPalette ? customPalette.dotActive : "#18181b"};
          --mcb-dot-mid: ${customPalette ? customPalette.dotMid : "#71717a"};
          --mcb-dot-dim-fill: ${customPalette ? customPalette.dotDimFill : "#e4e4e7"};
          --mcb-dot-dim-stroke: ${
            customPalette ? customPalette.dotDimStroke : "rgba(24, 24, 27, 0.34)"
          };
          --mcb-dot-glow: ${
            customPalette ? customPalette.dotGlow : "rgba(255, 255, 255, 0.65)"
          };
          --mcb-glow-dark: ${
            customPalette ? customPalette.ambientGlowDark : "rgba(250, 250, 250, 0.16)"
          };
        }
        ${
          isShadcnDefault
            ? `
        .dark .${scopeClass} {
          --mcb-pill-bg: linear-gradient(180deg, #3f3f46 0%, #27272a 48%, #18181b 100%);
          --mcb-pill-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.22), inset 0 -1.5px 1.5px rgba(0, 0, 0, 0.55), inset 1px 0 1px rgba(255, 255, 255, 0.08), inset -1px 0 1px rgba(255, 255, 255, 0.08);
          --mcb-pill-gloss: linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 100%);
          --mcb-dot-active: #fafafa;
          --mcb-dot-mid: #a1a1aa;
          --mcb-dot-dim-fill: #27272a;
          --mcb-dot-dim-stroke: rgba(250, 250, 250, 0.34);
          --mcb-dot-glow: rgba(255, 255, 255, 0.12);
          --mcb-glow-dark: rgba(250, 250, 250, 0.14);
        }`
            : ""
        }
        ${
          !prefersReducedMotion
            ? `
        @keyframes ${keyframesName} {
          0%, 100% {
            fill: var(--mcb-dot-active);
            stroke: var(--mcb-dot-active);
            stroke-opacity: 0;
            opacity: 1;
          }
          18% {
            fill: var(--mcb-dot-mid);
            stroke: var(--mcb-dot-dim-stroke);
            stroke-opacity: 0.4;
            opacity: 0.92;
          }
          42% {
            fill: var(--mcb-dot-dim-fill);
            stroke: var(--mcb-dot-dim-stroke);
            stroke-opacity: 0.95;
            opacity: 0.82;
          }
          68% {
            fill: var(--mcb-dot-mid);
            stroke: var(--mcb-dot-dim-stroke);
            stroke-opacity: 0.35;
            opacity: 0.94;
          }
          88% {
            fill: var(--mcb-dot-active);
            stroke: var(--mcb-dot-active);
            stroke-opacity: 0;
            opacity: 1;
          }
        }`
            : ""
        }
      `}</style>

      {/* Dynamic elevation shadow anchored to the expanding tactile pill */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          width: isExpanded ? expandedWidth : metrics.idlePillWidth,
          opacity: disabled ? 0.2 : 1,
        }}
        transition={
          prefersReducedMotion ? { duration: 0 } : EXPAND_TRANSITION
        }
        style={{
          left: metrics.inset,
          bottom: 2,
          height: Math.round(metrics.height * 0.55),
          borderRadius: metrics.innerRadius,
        }}
        className={cn(
          "pointer-events-none absolute z-0",
          "shadow-[0_14px_24px_-4px_rgba(24,24,27,0.28),0_6px_12px_-3px_rgba(24,24,27,0.16)]",
          "dark:shadow-[0_14px_28px_-4px_var(--mcb-glow-dark),0_8px_16px_-4px_rgba(0,0,0,0.65)]"
        )}
      />

      <motion.button
        ref={setRefs}
        type={type}
        disabled={disabled}
        aria-label={label}
        aria-pressed={trigger === "click" ? isExpanded : undefined}
        whileTap={
          disabled || prefersReducedMotion ? undefined : { scale: 0.985 }
        }
        transition={{ duration: 0.12 }}
        onClick={(e) => {
          if (!disabled && trigger === "click") {
            const next = !isExpanded;
            if (controlledExpanded === undefined) {
              setIsClickedOpen(next);
            }
            onExpandedChange?.(next);
          }
          onClick?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && trigger === "click" && isExpanded) {
            if (controlledExpanded === undefined) {
              setIsClickedOpen(false);
            }
            onExpandedChange?.(false);
          }
          onKeyDown?.(e);
        }}
        onMouseEnter={(e) => {
          if (trigger === "hover") setIsHovered(true);
          onMouseEnter?.(e);
        }}
        onMouseLeave={(e) => {
          if (trigger === "hover") setIsHovered(false);
          onMouseLeave?.(e);
        }}
        onFocus={(e) => {
          if (trigger === "hover" && e.target.matches(":focus-visible")) {
            setIsFocused(true);
          }
          onFocus?.(e);
        }}
        onBlur={(e) => {
          if (trigger === "hover") setIsFocused(false);
          onBlur?.(e);
        }}
        style={{
          height: metrics.height,
          borderRadius: metrics.outerRadius,
          paddingLeft: metrics.textPaddingLeft,
          paddingRight: metrics.textPaddingRight,
        }}
        className={cn(
          "relative z-10 inline-flex select-none items-center justify-center overflow-hidden",
          "font-semibold tracking-[-0.015em] whitespace-nowrap",
          isShadcnDefault
            ? "bg-zinc-900 text-zinc-50 ring-1 ring-inset ring-zinc-800/80 dark:bg-zinc-50 dark:text-zinc-900 dark:ring-zinc-200/80 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-300"
            : cn(
                "bg-zinc-900 text-zinc-50 ring-1 ring-inset ring-white/[0.08] dark:ring-white/[0.12]",
                customPalette?.focusRing
              ),
          "outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950",
          disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
          metrics.fontSizeClass,
          className
        )}
        {...rest}
      >
        {/* Stationary label smoothly wiped beneath the expanding pill */}
        <span className="relative z-0 leading-none">{label}</span>

        {/* Expanding tactile glossy keycap pill with clipped chevron matrix */}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{
            width: isExpanded ? expandedWidth : metrics.idlePillWidth,
          }}
          transition={
            prefersReducedMotion ? { duration: 0 } : EXPAND_TRANSITION
          }
          style={{
            top: metrics.inset,
            bottom: metrics.inset,
            left: metrics.inset,
            borderRadius: metrics.innerRadius,
            background: "var(--mcb-pill-bg)",
            boxShadow: "var(--mcb-pill-shadow)",
          }}
          className="pointer-events-none absolute z-10 overflow-hidden"
        >
          {/* Subtle top glossy highlight band for sculpted 3D surface depth */}
          <span
            className="pointer-events-none absolute inset-x-0 top-0 h-[44%]"
            style={{
              background: "var(--mcb-pill-gloss)",
            }}
          />

          {/* Symmetrical row of dot-matrix chevrons anchored to Chevron #1's idle center */}
          <span
            className="absolute inset-y-0 left-0 flex items-center"
            style={{
              width: expandedInnerWidth,
              paddingLeft: sideMargin,
              paddingRight: sideMargin,
              gap: dynamicGap,
            }}
          >
            {Array.from({ length: chevronCount }).map((_, chevronIdx) => {
              const isSecondary = chevronIdx > 0;
              return (
                <motion.svg
                  key={chevronIdx}
                  width={metrics.chevronWidth}
                  height={metrics.chevronHeight}
                  viewBox="0 0 21 26"
                  fill="none"
                  initial={false}
                  animate={{
                    opacity: isSecondary ? (isExpanded ? 1 : 0) : 1,
                  }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          duration: isExpanded ? 0.14 : 0.1,
                          delay: isExpanded ? Math.min(chevronIdx * 0.02, 0.12) : 0,
                        }
                  }
                  className="shrink-0 overflow-visible"
                >
                  {CHEVRON_DOTS.map(({ col, row }, dotIdx) => {
                    const cx = 3 + col * 5.0;
                    const cy = 3.0 + row * 5.0;
                    // Continuous left-to-right phase across chevrons AND dot columns
                    const phaseFraction =
                      (chevronIdx + col * 0.14) / Math.max(chevronCount, 2);
                    const delaySeconds = -(
                      (1 - (phaseFraction % 1)) *
                      clampedWaveSpeed
                    );

                    return (
                      <g key={dotIdx}>
                        {/* Subtle recessed luminous rim behind each dot */}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={2.65}
                          fill="var(--mcb-dot-glow)"
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={2.2}
                          fill="var(--mcb-dot-active)"
                          stroke="var(--mcb-dot-dim-stroke)"
                          strokeWidth={0.55}
                          strokeOpacity={0}
                          style={
                            prefersReducedMotion || disabled
                              ? undefined
                              : {
                                  animationName: keyframesName,
                                  animationDuration: `${clampedWaveSpeed}s`,
                                  animationTimingFunction: "ease-in-out",
                                  animationIterationCount: "infinite",
                                  animationDelay: `${delaySeconds.toFixed(3)}s`,
                                }
                          }
                        />
                      </g>
                    );
                  })}
                </motion.svg>
              );
            })}
          </span>
        </motion.span>
      </motion.button>
    </div>
  );
});

MatrixChevronButton.displayName = "MatrixChevronButton";

export {
  MatrixChevronButton as component,
  MatrixChevronButton as Component,
};
export default MatrixChevronButton;
