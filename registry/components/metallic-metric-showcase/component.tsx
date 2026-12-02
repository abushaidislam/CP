"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type MetallicMetricTheme = "auto" | "light" | "dark";

export interface MetallicMetricShowcaseProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Primary numeric figure to display and animate */
  value?: number;
  /** Currency or unit prefix (e.g., "$", "€", "") */
  prefix?: string;
  /** Optional trailing unit suffix (e.g., "+", "%", "M") */
  suffix?: string;
  /** Number of decimal places to format (defaults to 2) */
  decimals?: number;
  /** BCP 47 locale for number grouping and decimal formatting */
  locale?: string;
  /** Descriptive caption rendered directly below the sculpted metric */
  subtitle?: string;
  /** Toggle the radial-masked 60px architectural background grid */
  showGrid?: boolean;
  /** Toggle the brushed-metal geometric emblem at the top */
  showLogo?: boolean;
  /** Optional custom emblem slot to replace the default geometric mark */
  logo?: React.ReactNode;
  /** Toggle the precision tapered hairline divider at the bottom */
  showDivider?: boolean;
  /** Animate the metric count-up on mount and value updates */
  animateValue?: boolean;
  /** Animation duration in seconds for numeric transitions */
  duration?: number;
  /** Enable subtle pointer-tracking studio specular reflection */
  interactiveGlow?: boolean;
  /** Theme surface mode: follows system/app dark class in "auto" */
  theme?: MetallicMetricTheme;
}

const THEME_CLASSES: Record<MetallicMetricTheme, string> = {
  auto: [
    "[--mm-bg:#fafafa] dark:[--mm-bg:#0c0c0c]",
    "[--mm-border:rgba(24,24,27,0.09)] dark:[--mm-border:rgba(255,255,255,0.08)]",
    "[--mm-grid:rgba(24,24,27,0.055)] dark:[--mm-grid:rgba(255,255,255,0.042)]",
    "[--mm-spot-a:rgba(24,24,27,0.05)] dark:[--mm-spot-a:rgba(220,228,242,0.085)]",
    "[--mm-spot-b:rgba(24,24,27,0.03)] dark:[--mm-spot-b:rgba(255,255,255,0.05)]",
    "[--mm-face:linear-gradient(180deg,#18181b_0%,#3f3f46_28%,#63636e_52%,#27272a_74%,#52525b_92%,#18181b_100%)]",
    "dark:[--mm-face:linear-gradient(180deg,#fefefe_0%,#c8c8cc_28%,#97979b_50%,#707075_72%,#dedee2_92%,#f0f0f2_100%)]",
    "[--mm-extrude:#d4d4d8] dark:[--mm-extrude:#1f1f23]",
    "[--mm-shadow:0_3px_0_rgba(24,24,27,0.14),0_10px_24px_rgba(24,24,27,0.12)]",
    "dark:[--mm-shadow:0_3px_0_rgba(14,14,17,0.96),0_6px_14px_rgba(0,0,0,0.85),0_18px_36px_rgba(0,0,0,0.72)]",
    "[--mm-sub:#52525b] dark:[--mm-sub:#d4d4d8]",
    "[--mm-line:rgba(24,24,27,0.22)] dark:[--mm-line:rgba(255,255,255,0.34)]",
    "[--mm-glint:rgba(255,255,255,0.55)] dark:[--mm-glint:rgba(255,255,255,0.42)]",
    "[--mm-logo-top:#27272a] dark:[--mm-logo-top:#ffffff]",
    "[--mm-logo-mid:#71717a] dark:[--mm-logo-mid:#a1a1aa]",
    "[--mm-logo-bot:#3f3f46] dark:[--mm-logo-bot:#e4e4e7]",
  ].join(" "),
  light: [
    "[--mm-bg:#fafafa]",
    "[--mm-border:rgba(24,24,27,0.09)]",
    "[--mm-grid:rgba(24,24,27,0.055)]",
    "[--mm-spot-a:rgba(24,24,27,0.05)]",
    "[--mm-spot-b:rgba(24,24,27,0.03)]",
    "[--mm-face:linear-gradient(180deg,#18181b_0%,#3f3f46_28%,#63636e_52%,#27272a_74%,#52525b_92%,#18181b_100%)]",
    "[--mm-extrude:#d4d4d8]",
    "[--mm-shadow:0_3px_0_rgba(24,24,27,0.14),0_10px_24px_rgba(24,24,27,0.12)]",
    "[--mm-sub:#52525b]",
    "[--mm-line:rgba(24,24,27,0.22)]",
    "[--mm-glint:rgba(255,255,255,0.55)]",
    "[--mm-logo-top:#27272a]",
    "[--mm-logo-mid:#71717a]",
    "[--mm-logo-bot:#3f3f46]",
  ].join(" "),
  dark: [
    "[--mm-bg:#0c0c0c]",
    "[--mm-border:rgba(255,255,255,0.08)]",
    "[--mm-grid:rgba(255,255,255,0.042)]",
    "[--mm-spot-a:rgba(220,228,242,0.085)]",
    "[--mm-spot-b:rgba(255,255,255,0.05)]",
    "[--mm-face:linear-gradient(180deg,#fefefe_0%,#c8c8cc_28%,#97979b_50%,#707075_72%,#dedee2_92%,#f0f0f2_100%)]",
    "[--mm-extrude:#1f1f23]",
    "[--mm-shadow:0_3px_0_rgba(14,14,17,0.96),0_6px_14px_rgba(0,0,0,0.85),0_18px_36px_rgba(0,0,0,0.72)]",
    "[--mm-sub:#d4d4d8]",
    "[--mm-line:rgba(255,255,255,0.34)]",
    "[--mm-glint:rgba(255,255,255,0.42)]",
    "[--mm-logo-top:#ffffff]",
    "[--mm-logo-mid:#a1a1aa]",
    "[--mm-logo-bot:#e4e4e7]",
  ].join(" "),
};

function formatMetricValue(
  numericValue: number,
  decimals: number,
  locale: string
): string {
  const safeDecimals = Math.max(0, Math.min(6, Math.round(decimals)));
  try {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: safeDecimals,
      maximumFractionDigits: safeDecimals,
    }).format(numericValue);
  } catch {
    return numericValue.toFixed(safeDecimals);
  }
}

interface EmblemProps {
  gradientId: string;
}

function SculptedEmblem({ gradientId }: EmblemProps) {
  return (
    <svg
      width="30"
      height="26"
      viewBox="0 0 32 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-[26px] w-[30px] drop-shadow-[0_4px_10px_rgba(0,0,0,0.35)]"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="16"
          y1="1"
          x2="16"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="var(--mm-logo-top)" />
          <stop offset="55%" stopColor="var(--mm-logo-mid)" />
          <stop offset="100%" stopColor="var(--mm-logo-bot)" />
        </linearGradient>
      </defs>
      {/* Original interlocking prism-ribbon emblem */}
      <path
        d="M3 4.5C7.6 4.5 10.6 6.8 13.6 11.4L15.4 14.1L13.1 17.5C10.5 21.4 7.7 23.5 3 23.5V19.4C6.1 19.4 7.9 18.0 9.9 14.9L10.5 14.0L9.9 13.1C7.9 10.0 6.1 8.6 3 8.6V4.5Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M29 4.5C24.4 4.5 21.4 6.8 18.4 11.4L16.6 14.1L18.9 17.5C21.5 21.4 24.3 23.5 29 23.5V19.4C25.9 19.4 24.1 18.0 22.1 14.9L21.5 14.0L22.1 13.1C24.1 10.0 25.9 8.6 29 8.6V4.5Z"
        fill={`url(#${gradientId})`}
        fillOpacity="0.92"
      />
      <path
        d="M16 9.8L18.7 14L16 18.2L13.3 14L16 9.8Z"
        fill={`url(#${gradientId})`}
      />
    </svg>
  );
}

export const MetallicMetricShowcase = React.forwardRef<
  HTMLElement,
  MetallicMetricShowcaseProps
>(function MetallicMetricShowcase(
  {
    value = 175720.76,
    prefix = "$",
    suffix = "",
    decimals = 2,
    locale = "en-US",
    subtitle = "Partner fees distributed in November",
    showGrid = true,
    showLogo = true,
    logo,
    showDivider = true,
    animateValue = true,
    duration = 1.25,
    interactiveGlow = true,
    theme = "auto",
    className,
    style,
    ...rest
  },
  ref
) {
  const uid = useId().replace(/:/g, "");
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLElement | null>(null);

  const safeValue = Number.isFinite(value) ? value : 0;
  const safeDuration = Math.max(
    0.15,
    Math.min(4, Number.isFinite(duration) ? duration : 1.25)
  );

  const [displayValue, setDisplayValue] = useState<number>(() =>
    animateValue && !prefersReducedMotion ? safeValue * 0.88 : safeValue
  );
  const previousValueRef = useRef<number>(
    animateValue && !prefersReducedMotion ? safeValue * 0.88 : safeValue
  );

  // Pointer-tracking studio light (zero React re-renders)
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(44);
  const smoothX = useSpring(pointerX, { stiffness: 180, damping: 28, mass: 0.4 });
  const smoothY = useSpring(pointerY, { stiffness: 180, damping: 28, mass: 0.4 });
  const glowOpacity = useMotionValue(0);
  const smoothGlowOpacity = useSpring(glowOpacity, { stiffness: 220, damping: 30 });

  const ambientSpot = useMotionTemplate`radial-gradient(360px 200px at ${smoothX}% ${smoothY}%, var(--mm-spot-a), transparent 72%)`;
  const textGlint = useMotionTemplate`radial-gradient(220px 140px at ${smoothX}% ${smoothY}%, var(--mm-glint), transparent 70%)`;

  useEffect(() => {
    if (!animateValue || prefersReducedMotion) {
      previousValueRef.current = safeValue;
      setDisplayValue(safeValue);
      return;
    }

    const from = previousValueRef.current;
    if (from === safeValue) {
      setDisplayValue(safeValue);
      return;
    }

    const controls = animate(from, safeValue, {
      duration: safeDuration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        previousValueRef.current = latest;
        setDisplayValue(latest);
      },
      onComplete: () => {
        previousValueRef.current = safeValue;
        setDisplayValue(safeValue);
      },
    });

    return () => {
      controls.stop();
    };
  }, [safeValue, animateValue, prefersReducedMotion, safeDuration]);

  const formattedDisplay = useMemo(
    () => `${prefix}${formatMetricValue(displayValue, decimals, locale)}${suffix}`,
    [prefix, displayValue, decimals, locale, suffix]
  );

  const formattedFinal = useMemo(
    () => `${prefix}${formatMetricValue(safeValue, decimals, locale)}${suffix}`,
    [prefix, safeValue, decimals, locale, suffix]
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!interactiveGlow || prefersReducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    pointerX.set(Math.max(0, Math.min(100, xPct)));
    pointerY.set(Math.max(0, Math.min(100, yPct)));
    glowOpacity.set(1);
  };

  const handlePointerLeave = () => {
    pointerX.set(50);
    pointerY.set(44);
    glowOpacity.set(0);
  };

  const setRefs = (node: HTMLElement | null) => {
    containerRef.current = node;
    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  return (
    <section
      ref={setRefs}
      aria-label={subtitle ? `${formattedFinal} — ${subtitle}` : formattedFinal}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "relative w-full max-w-[736px] aspect-[4/3] min-h-[280px] overflow-hidden rounded-2xl border select-none",
        "flex flex-col items-center justify-between px-6 py-7 sm:px-10 sm:py-8",
        "bg-[var(--mm-bg)] border-[var(--mm-border)]",
        THEME_CLASSES[theme],
        className
      )}
      style={{
        containerType: "inline-size",
        fontFamily:
          '"Plus Jakarta Sans", "Inter", "Satoshi", ui-sans-serif, system-ui, -apple-system, sans-serif',
        ...style,
      }}
      {...rest}
    >
      {/* Subtle 60px architectural square grid with radial edge falloff */}
      {showGrid && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--mm-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--mm-grid) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
            backgroundPosition: "center center",
            maskImage:
              "radial-gradient(ellipse 72% 64% at 50% 52%, black 22%, transparent 80%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 72% 64% at 50% 52%, black 22%, transparent 80%)",
          }}
        />
      )}

      {/* Overhead studio specular light pools matching the reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: [
            "radial-gradient(24% 18% at 22% 41%, var(--mm-spot-a), transparent 75%)",
            "radial-gradient(28% 20% at 52% 40%, var(--mm-spot-b), transparent 75%)",
            "radial-gradient(24% 18% at 80% 41%, var(--mm-spot-a), transparent 75%)",
          ].join(", "),
        }}
      />

      {/* Interactive pointer-reactive studio bloom */}
      {interactiveGlow && !prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: ambientSpot,
            opacity: smoothGlowOpacity,
          }}
        />
      )}

      {/* Top centered geometric emblem */}
      <div className="relative z-10 flex min-h-[28px] items-center justify-center">
        {showLogo && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            {logo ?? <SculptedEmblem gradientId={`${uid}-emblem`} />}
          </motion.div>
        )}
      </div>

      {/* Center hero sculpted metric + caption */}
      <div className="relative z-10 flex w-full flex-col items-center justify-center text-center">
        {/* Screen-reader-clean final figure */}
        <span className="sr-only" aria-live="polite">
          {formattedFinal}
        </span>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative inline-grid max-w-full place-items-center"
        >
          {/* Rear 3D machined extrusion & deep cast shadow */}
          <span
            aria-hidden="true"
            className="col-start-1 row-start-1 whitespace-nowrap font-bold tabular-nums leading-[1.02] tracking-[-0.036em] translate-y-[2.5px]"
            style={{
              fontSize: "clamp(2rem, 12.2cqi, 5.65rem)",
              color: "var(--mm-extrude)",
              textShadow: "var(--mm-shadow)",
            }}
          >
            {formattedDisplay}
          </span>

          {/* Primary brushed-chrome metallic gradient face */}
          <span
            aria-hidden="true"
            className="col-start-1 row-start-1 whitespace-nowrap bg-clip-text font-bold tabular-nums leading-[1.02] tracking-[-0.036em] text-transparent"
            style={{
              fontSize: "clamp(2rem, 12.2cqi, 5.65rem)",
              backgroundImage: "var(--mm-face)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {formattedDisplay}
          </span>

          {/* Pointer-reactive specular catch-light across the brushed metal */}
          {interactiveGlow && !prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none col-start-1 row-start-1 whitespace-nowrap bg-clip-text font-bold tabular-nums leading-[1.02] tracking-[-0.036em] text-transparent"
              style={{
                fontSize: "clamp(2rem, 12.2cqi, 5.65rem)",
                backgroundImage: textGlint,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                opacity: smoothGlowOpacity,
              }}
            >
              {formattedDisplay}
            </motion.span>
          )}
        </motion.div>

        {subtitle && (
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.1,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="mt-3 max-w-[34ch] text-balance text-[14px] font-normal leading-snug tracking-[-0.012em] sm:mt-3.5 sm:text-[17px]"
            style={{ color: "var(--mm-sub)" }}
          >
            {subtitle}
          </motion.p>
        )}
      </div>

      {/* Bottom tapered precision hairline */}
      <div className="relative z-10 flex min-h-[24px] w-full items-end justify-center pb-5 sm:pb-7">
        {showDivider && (
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? false : { opacity: 0, scaleX: 0.6 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{
              duration: 0.75,
              delay: 0.18,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="h-px w-[188px] max-w-[42%]"
            style={{
              backgroundImage:
                "linear-gradient(90deg, transparent 0%, var(--mm-line) 28%, var(--mm-line) 72%, transparent 100%)",
            }}
          />
        )}
      </div>
    </section>
  );
});

MetallicMetricShowcase.displayName = "MetallicMetricShowcase";

export {
  MetallicMetricShowcase as component,
  MetallicMetricShowcase as Component,
};
export default MetallicMetricShowcase;