"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

type Rgb = { r: number; g: number; b: number };

function parseHexColor(hex: string): Rgb {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return { r, g, b };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return { r, g, b };
  }
  // Fallback to reference electric cobalt (#2639f0)
  return { r: 38, g: 57, b: 240 };
}

function mixRgb(a: Rgb, b: Rgb, weightB: number): Rgb {
  const w = Math.max(0, Math.min(1, weightB));
  return {
    r: Math.round(a.r * (1 - w) + b.r * w),
    g: Math.round(a.g * (1 - w) + b.g * w),
    b: Math.round(a.b * (1 - w) + b.b * w),
  };
}

function toRgba(rgb: Rgb, alpha = 1): string {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export type ChromaticSweepElement = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
export type ChromaticSweepDirection = "ltr" | "rtl";
export type ChromaticSweepTrigger = "inView" | "mount";
export type ChromaticSweepTheme = "auto" | "light" | "dark";

export interface ChromaticSweepTextProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** Text content to reveal. Newlines (`\\n`) are preserved as individually staggered lines. */
  text?: string;
  /** Alternative string children when `text` is omitted. */
  children?: string;
  /** Semantic HTML tag rendered for the outer text element. */
  as?: ChromaticSweepElement;
  /** Number of leading lines styled in secondary muted ink (for editorial two-tone hierarchy). */
  mutedLines?: number;
  /** Hex color for the chromatic sweep edge (defaults to reference cobalt `#2639f0`). */
  accentColor?: string;
  /** Duration in seconds for each line's sweep. */
  duration?: number;
  /** Delay in seconds between consecutive lines. */
  stagger?: number;
  /** Initial delay in seconds before the first line begins sweeping. */
  delay?: number;
  /** Horizontal direction of the chromatic sweep. */
  direction?: ChromaticSweepDirection;
  /** When the sweep starts: upon entering the viewport or immediately on mount. */
  trigger?: ChromaticSweepTrigger;
  /** When `trigger="inView"`, whether to animate only the first time it enters view. */
  once?: boolean;
  /** Continuously replay the sweep after a pause. */
  loop?: boolean;
  /** Pause duration in seconds before restarting when `loop` is enabled. */
  loopDelay?: number;
  /** Allow clicking or pressing Enter/Space to replay the sweep. */
  replayOnClick?: boolean;
  /** Theme surface adaptation (`auto` follows Tailwind `dark:` class). */
  theme?: ChromaticSweepTheme;
  /** Additional classes applied to each individual line wrapper. */
  lineClassName?: string;
  /** Callback fired after the final line finishes sweeping. */
  onComplete?: () => void;
}

const SWEEP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const ChromaticSweepText = React.forwardRef<HTMLElement, ChromaticSweepTextProps>(
  function ChromaticSweepText(
    {
      text,
      children,
      as = "h2",
      mutedLines = 0,
      accentColor = "#2639f0",
      duration = 1.15,
      stagger = 0.14,
      delay = 0,
      direction = "ltr",
      trigger = "inView",
      once = true,
      loop = false,
      loopDelay = 2.2,
      replayOnClick = false,
      theme = "auto",
      className,
      lineClassName,
      onComplete,
      onClick,
      onKeyDown,
      ...rest
    },
    forwardedRef
  ) {
    const uid = useId().replace(/:/g, "");
    const localRef = useRef<HTMLElement | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const setRefs = useCallback(
      (node: HTMLElement | null) => {
        localRef.current = node;
        if (typeof forwardedRef === "function") {
          forwardedRef(node);
        } else if (forwardedRef) {
          (forwardedRef as React.MutableRefObject<HTMLElement | null>).current = node;
        }
      },
      [forwardedRef]
    );

    const isInView = useInView(localRef, {
      once,
      amount: 0.25,
    });

    const content = typeof text === "string" ? text : typeof children === "string" ? children : "";
    const lines = useMemo(() => content.split("\n"), [content]);

    const safeDuration = Number.isFinite(duration) ? Math.max(0.2, Math.min(5, duration)) : 1.15;
    const safeStagger = Number.isFinite(stagger) ? Math.max(0, Math.min(1.5, stagger)) : 0.14;
    const safeDelay = Number.isFinite(delay) ? Math.max(0, Math.min(5, delay)) : 0;
    const safeMutedLines = Number.isFinite(mutedLines) ? Math.max(0, Math.floor(mutedLines)) : 0;
    const safeLoopDelay = Number.isFinite(loopDelay) ? Math.max(0.5, Math.min(15, loopDelay)) : 2.2;

    const [cycle, setCycle] = useState(0);

    // Replay cleanly when key animation props change (e.g. via live controls)
    const configSignature = `${content}|${accentColor}|${safeDuration}|${safeStagger}|${direction}`;
    const prevSigRef = useRef(configSignature);
    useEffect(() => {
      if (prevSigRef.current !== configSignature) {
        prevSigRef.current = configSignature;
        setCycle((c) => c + 1);
      }
    }, [configSignature]);

    const isActive = trigger === "mount" ? true : isInView;

    // Optional continuous loop
    useEffect(() => {
      if (!loop || !isActive || shouldReduceMotion) return;
      const totalMs =
        (safeDelay + Math.max(0, lines.length - 1) * safeStagger + safeDuration + safeLoopDelay) *
        1000;
      const timer = window.setTimeout(() => {
        setCycle((c) => c + 1);
      }, totalMs);
      return () => window.clearTimeout(timer);
    }, [loop, isActive, shouldReduceMotion, cycle, safeDelay, lines.length, safeStagger, safeDuration, safeLoopDelay]);

    const chromaticStops = useMemo(() => {
      const base = parseHexColor(accentColor);
      const deep = mixRgb(base, { r: 12, g: 16, b: 64 }, 0.35);
      const soft = mixRgb(base, { r: 215, g: 222, b: 255 }, 0.56);
      return {
        deep: toRgba(deep, 1),
        vivid: toRgba(base, 1),
        soft: toRgba(soft, 0.85),
        clear: toRgba(soft, 0),
      };
    }, [accentColor]);

    const themeVarClass =
      theme === "light"
        ? "[--cst-ink:#09090b] [--cst-muted-ink:#8a8c94]"
        : theme === "dark"
          ? "[--cst-ink:#fafafa] [--cst-muted-ink:#71717a]"
          : "[--cst-ink:#09090b] dark:[--cst-ink:#fafafa] [--cst-muted-ink:#8a8c94] dark:[--cst-muted-ink:#71717a]";

    const handleReplay = useCallback(() => {
      if (!shouldReduceMotion) {
        setCycle((c) => c + 1);
      }
    }, [shouldReduceMotion]);

    const handleClick = (e: React.MouseEvent<HTMLElement>) => {
      if (replayOnClick) {
        handleReplay();
      }
      onClick?.(e);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
      if (replayOnClick && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleReplay();
      }
      onKeyDown?.(e);
    };

    const gradientAngle = direction === "rtl" ? "270deg" : "90deg";
    const startPosition = direction === "rtl" ? "0% 0%" : "100% 0%";
    const endPosition = direction === "rtl" ? "100% 0%" : "0% 0%";

    const accessibleText = useMemo(
      () => lines.map((l) => l.trim()).filter(Boolean).join(" "),
      [lines]
    );

    const Tag = as as React.ElementType;

    return (
      <Tag
        ref={setRefs}
        id={`cst-${uid}`}
        aria-label={accessibleText || undefined}
        role={replayOnClick ? "button" : rest.role}
        tabIndex={replayOnClick ? 0 : rest.tabIndex}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={cn(
          themeVarClass,
          "select-text",
          replayOnClick &&
            "cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/70 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950",
          className
        )}
        {...rest}
      >
        {lines.map((line, index) => {
          const isMuted = index < safeMutedLines;
          const inkVar = isMuted ? "var(--cst-muted-ink)" : "var(--cst-ink)";
          const isLastLine = index === lines.length - 1;
          const lineDelay = safeDelay + index * safeStagger;

          if (!line.trim()) {
            return (
              <span key={`${uid}-empty-${index}`} aria-hidden="true" className="block h-[0.6em]" />
            );
          }

          if (shouldReduceMotion) {
            return (
              <span
                key={`${uid}-static-${index}`}
                aria-hidden="true"
                className={cn("block", lineClassName)}
                style={{ color: inkVar }}
              >
                {line}
              </span>
            );
          }

          const gradient = `linear-gradient(${gradientAngle}, ${inkVar} 0%, ${inkVar} 33%, ${chromaticStops.deep} 42%, ${chromaticStops.vivid} 50%, ${chromaticStops.soft} 58%, ${chromaticStops.clear} 66%, ${chromaticStops.clear} 100%)`;

          return (
            <span
              key={`${uid}-line-${index}`}
              aria-hidden="true"
              className={cn("block", lineClassName)}
            >
              <motion.span
                key={`${uid}-sweep-${index}-${cycle}`}
                initial={{ backgroundPosition: startPosition }}
                animate={
                  isActive
                    ? { backgroundPosition: endPosition }
                    : { backgroundPosition: startPosition }
                }
                transition={{
                  duration: safeDuration,
                  delay: lineDelay,
                  ease: SWEEP_EASE,
                }}
                onAnimationComplete={isLastLine && isActive ? onComplete : undefined}
                className="inline-block max-w-full"
                style={{
                  backgroundImage: gradient,
                  backgroundSize: "320% 100%",
                  backgroundRepeat: "no-repeat",
                  backgroundClip: "text",
                  WebkitBackgroundClip: "text",
                  color: "transparent",
                  WebkitTextFillColor: "transparent",
                  willChange: "background-position",
                }}
              >
                {line}
              </motion.span>
            </span>
          );
        })}
      </Tag>
    );
  }
);

ChromaticSweepText.displayName = "ChromaticSweepText";

export { ChromaticSweepText as component, ChromaticSweepText as Component };
export default ChromaticSweepText;