"use client";

import React, { useId, useState, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type BiometricVaultTheme = "auto" | "dark" | "light";

export interface BiometricVaultCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Primary heading displayed in the card footer. */
  title?: string;
  /** Supporting compliance or security description text. */
  description?: string;
  /** Accent color (hex/CSS color) for the biometric ring, fingerprint, and dot matrix. */
  accentColor?: string;
  /** Color theme mode: "auto" follows Tailwind dark mode, or force "dark" / "light". */
  theme?: BiometricVaultTheme;
  /** Keeps the vault doors open and biometric scanner active without requiring hover. */
  autoScan?: boolean;
  /** Optional callback fired when the user toggles the locked/active scan state via click or keyboard. */
  onScanChange?: (active: boolean) => void;
}

/**
 * Hand-crafted multi-ridge biometric fingerprint SVG paths matching the reference geometry.
 * Each ridge is an independent stroke so it can illuminate cleanly on hover or scan.
 */
const FINGERPRINT_RIDGES: Array<{ d: string; delay: number }> = [
  // Top outer crown arc
  { d: "M 22 15.5 C 27.5 11.2, 36.5 11.2, 42 15.5", delay: 0.0 },
  // Second upper arch
  { d: "M 17 22.5 C 22 15.5, 42 15.5, 47 22.5", delay: 0.03 },
  // Third arch wrapping right down
  {
    d: "M 14.5 31 C 15.5 21, 46.5 19.5, 49.5 30.5 C 50.5 34.5, 49.5 39, 47 43",
    delay: 0.06,
  },
  // Left descending ridge
  { d: "M 15.5 39.5 C 16.5 34, 18.5 29.5, 22 26.5", delay: 0.08 },
  // Inner core loop (outer)
  {
    d: "M 20.5 46 C 18.5 40, 19.5 31.5, 25 27.5 C 31.5 23, 41 25.5, 43.5 32.5 C 45.2 37.2, 43.5 42.5, 39.5 46.5",
    delay: 0.1,
  },
  // Inner core spiral
  {
    d: "M 26 49.5 C 22.5 44, 23 35.5, 27.5 31.8 C 32 28.2, 38.2 30.5, 38.8 35.8 C 39.3 40, 35.8 43.2, 32.8 41.2 C 30.8 39.8, 31 36.2, 33 35.2",
    delay: 0.12,
  },
  // Bottom inner anchor ridge
  { d: "M 32.5 51.5 C 28.5 47.5, 27.2 41, 29.2 36.2", delay: 0.14 },
  // Bottom right tail ridge
  { d: "M 38.5 50.5 C 42 47.5, 45 43.5, 46.5 38.5", delay: 0.15 },
];

function hexToRgbTuple(color: string): string {
  const cleaned = color.trim();
  const shortMatch = /^#([0-9a-f]{3})$/i.exec(cleaned);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1]
      .split("")
      .map((ch) => parseInt(ch + ch, 16));
    return `${r}, ${g}, ${b}`;
  }
  const fullMatch = /^#([0-9a-f]{6})$/i.exec(cleaned);
  if (fullMatch) {
    const hex = fullMatch[1];
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return "56, 232, 255";
}

export const BiometricVaultCard = React.forwardRef<
  HTMLDivElement,
  BiometricVaultCardProps
>(function BiometricVaultCard(
  {
    title = "Advanced security",
    description = "Nuvora is SOC 2 Type II and CCPA compliant. We conduct regular third-party audits and penetration tests.",
    accentColor = "#38e8ff",
    theme = "auto",
    autoScan = false,
    onScanChange,
    className,
    style,
    onMouseEnter,
    onMouseLeave,
    onClick,
    onKeyDown,
    ...rest
  },
  ref
) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const prefersReducedMotion = useReducedMotion();

  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const isEngaged = autoScan || isHovered || isPinned;
  const accentRgb = hexToRgbTuple(accentColor);

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      setIsHovered(true);
      onMouseEnter?.(e);
    },
    [onMouseEnter]
  );

  const handleMouseLeave = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      setIsHovered(false);
      onMouseLeave?.(e);
    },
    [onMouseLeave]
  );

  const togglePinned = useCallback(() => {
    setIsPinned((prev) => {
      const next = !prev;
      onScanChange?.(next);
      return next;
    });
  }, [onScanChange]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      togglePinned();
      onClick?.(e);
    },
    [togglePinned, onClick]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        togglePinned();
      }
      onKeyDown?.(e);
    },
    [togglePinned, onKeyDown]
  );

  const isDarkForced = theme === "dark";
  const isLightForced = theme === "light";

  const surfaceClasses = isDarkForced
    ? "bg-[#212126] border-white/[0.08] text-[#f4f4f6] shadow-[0_20px_50px_-16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]"
    : isLightForced
      ? "bg-[#f6f7f9] border-black/[0.08] text-[#14161b] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.9)]"
      : "bg-[#f6f7f9] dark:bg-[#212126] border-black/[0.08] dark:border-white/[0.08] text-[#14161b] dark:text-[#f4f4f6] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_20px_50px_-16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]";

  const bayClasses = isDarkForced
    ? "bg-[#17171c]"
    : isLightForced
      ? "bg-[#e9edf3]"
      : "bg-[#e9edf3] dark:bg-[#17171c]";

  const doorFillClass = isDarkForced
    ? "fill-[#212126]"
    : isLightForced
      ? "fill-[#f2f4f7]"
      : "fill-[#f2f4f7] dark:fill-[#212126]";

  const doorStrokeClass = isDarkForced
    ? "stroke-white/[0.07]"
    : isLightForced
      ? "stroke-black/[0.08]"
      : "stroke-black/[0.08] dark:stroke-white/[0.07]";

  const seamLineClass = isDarkForced
    ? "bg-[#121216] border-x border-white/[0.04]"
    : isLightForced
      ? "bg-black/[0.12] border-x border-white/60"
      : "bg-black/[0.12] border-x border-white/60 dark:bg-[#121216] dark:border-white/[0.04]";

  const guideRingClass = isDarkForced
    ? "border-white/[0.03]"
    : isLightForced
      ? "border-black/[0.04]"
      : "border-black/[0.04] dark:border-white/[0.03]";

  const fadeOverlayClass = isDarkForced
    ? "from-transparent via-[#212126]/65 to-[#212126]"
    : isLightForced
      ? "from-transparent via-[#f6f7f9]/70 to-[#f6f7f9]"
      : "from-transparent via-[#f6f7f9]/70 to-[#f6f7f9] dark:via-[#212126]/65 dark:to-[#212126]";

  const titleClasses = isDarkForced
    ? "text-[#f4f4f6]"
    : isLightForced
      ? "text-[#14161b]"
      : "text-[#14161b] dark:text-[#f4f4f6]";

  const descClasses = isDarkForced
    ? "text-[#8e909b]"
    : isLightForced
      ? "text-[#575c68]"
      : "text-[#575c68] dark:text-[#8e909b]";

  const trenchIdleClass = isDarkForced
    ? "bg-[#131317] border-white/[0.05] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.05)]"
    : isLightForced
      ? "bg-[#dfe4ec] border-black/[0.08] shadow-[inset_0_2px_6px_rgba(15,23,42,0.14),0_1px_0_rgba(255,255,255,0.85)]"
      : "bg-[#dfe4ec] dark:bg-[#131317] border-black/[0.08] dark:border-white/[0.05] shadow-[inset_0_2px_6px_rgba(15,23,42,0.14),0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.05)]";

  const discIdleClass = isDarkForced
    ? "bg-gradient-to-b from-[#2c2c34] via-[#24242b] to-[#1f1f25] border-white/[0.08]"
    : isLightForced
      ? "bg-gradient-to-b from-[#ffffff] via-[#f3f5f8] to-[#e6eaf0] border-black/[0.08]"
      : "bg-gradient-to-b from-[#ffffff] via-[#f3f5f8] to-[#e6eaf0] dark:from-[#2c2c34] dark:via-[#24242b] dark:to-[#1f1f25] border-black/[0.08] dark:border-white/[0.08]";

  const fpIdleStrokeClass = isDarkForced
    ? "stroke-[#3a3b45]"
    : isLightForced
      ? "stroke-[#9aa2b1]"
      : "stroke-[#9aa2b1] dark:stroke-[#3a3b45]";

  const doorSpring = prefersReducedMotion
    ? { duration: 0.15 }
    : { type: "spring" as const, stiffness: 210, damping: 28, mass: 0.95 };

  const dotPatternId = `vault-dots-${uid}`;
  const dotMaskId = `vault-dot-mask-${uid}`;
  const fpGlowId = `vault-fp-glow-${uid}`;

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-pressed={isPinned}
      aria-label={`${title}. ${isEngaged ? "Biometric security scan active" : "Hover or press to activate biometric security scan"}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{
        ["--vault-accent" as string]: accentColor,
        ["--vault-accent-rgb" as string]: accentRgb,
        ...style,
      }}
      className={cn(
        "group relative w-full max-w-[440px] select-none overflow-hidden rounded-2xl border transition-colors duration-300",
        "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--vault-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
        surfaceClasses,
        className
      )}
      {...rest}
    >
      {/* Upper interactive biometric vault stage */}
      <div className={cn("relative h-[196px] w-full overflow-hidden", bayClasses)}>
        {/* Ambient radial dot-matrix bay (revealed when doors slide apart) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <pattern
              id={dotPatternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <circle
                cx="3"
                cy="3"
                r="0.95"
                fill={accentColor}
                fillOpacity={isEngaged ? 0.65 : 0.14}
              />
            </pattern>
            <radialGradient id={dotMaskId} cx="50%" cy="49%" r="48%">
              <stop offset="0%" stopColor="white" stopOpacity="1" />
              <stop offset="52%" stopColor="white" stopOpacity="0.6" />
              <stop offset="85%" stopColor="white" stopOpacity="0.14" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
            <mask id={`${dotMaskId}-m`}>
              <rect width="100%" height="100%" fill={`url(#${dotMaskId})`} />
            </mask>
          </defs>

          <rect
            width="100%"
            height="100%"
            fill={`url(#${dotPatternId})`}
            mask={`url(#${dotMaskId}-m)`}
            style={{
              opacity: isEngaged ? 1 : 0,
              transition: "opacity 420ms ease",
            }}
          />
        </svg>

        {/* Soft radial accent wash behind the medallion */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[96px] h-[224px] w-[224px] -translate-x-1/2 -translate-y-1/2"
        >
          <motion.div
            className="h-full w-full rounded-full"
            initial={false}
            animate={{
              opacity: isEngaged ? 0.88 : 0,
              scale: isEngaged ? 1 : 0.72,
            }}
            transition={{
              duration: prefersReducedMotion ? 0.15 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              background: `radial-gradient(circle, rgba(${accentRgb}, 0.25) 0%, rgba(${accentRgb}, 0.08) 42%, transparent 72%)`,
            }}
          />
        </div>

        {/* Continuous sonar scan ripple wave while engaged */}
        {isEngaged && !prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[96px] h-[112px] w-[112px] -translate-x-1/2 -translate-y-1/2"
          >
            <motion.div
              className="h-full w-full rounded-full"
              initial={{ scale: 0.92, opacity: 0.55 }}
              animate={{ scale: 2.08, opacity: 0 }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                ease: [0.16, 1, 0.3, 1],
                repeatDelay: 0.25,
              }}
              style={{
                border: `1px solid rgba(${accentRgb}, 0.48)`,
                boxShadow: `0 0 22px rgba(${accentRgb}, 0.24)`,
              }}
            />
          </div>
        )}

        {/* Twin sliding chamfered vault doors */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Left Vault Door */}
          <motion.div
            className="absolute inset-y-0 left-0 w-1/2"
            initial={false}
            animate={{ x: isEngaged ? -96 : 0 }}
            transition={doorSpring}
          >
            <svg
              viewBox="0 0 220 196"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible drop-shadow-[6px_0_14px_rgba(0,0,0,0.45)]"
            >
              <path
                d="M 0 0 L 219 0 L 219 42 L 200 60 L 200 132 L 219 150 L 219 196 L 0 196 Z"
                className={cn(doorFillClass, doorStrokeClass)}
                strokeWidth="1"
              />
            </svg>
          </motion.div>

          {/* Right Vault Door */}
          <motion.div
            className="absolute inset-y-0 right-0 w-1/2"
            initial={false}
            animate={{ x: isEngaged ? 96 : 0 }}
            transition={doorSpring}
          >
            <svg
              viewBox="0 0 220 196"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible drop-shadow-[-6px_0_14px_rgba(0,0,0,0.45)]"
            >
              <path
                d="M 220 0 L 1 0 L 1 42 L 20 60 L 20 132 L 1 150 L 1 196 L 220 196 Z"
                className={cn(doorFillClass, doorStrokeClass)}
                strokeWidth="1"
              />
            </svg>
          </motion.div>

          {/* Subtle concentric instrument guide rings over the vault surface */}
          <div
            className={cn(
              "pointer-events-none absolute left-1/2 top-[96px] h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border",
              guideRingClass
            )}
          />
          <div
            className={cn(
              "pointer-events-none absolute left-1/2 top-[96px] h-[310px] w-[310px] -translate-x-1/2 -translate-y-1/2 rounded-full border",
              guideRingClass
            )}
          />

          {/* Center recessed vertical conduit seam (visible when doors are closed) */}
          <div className="pointer-events-none absolute left-1/2 top-0 h-full w-[4px] -translate-x-1/2">
            <motion.div
              className={cn("h-full w-full", seamLineClass)}
              initial={false}
              animate={{ opacity: isEngaged ? 0 : 0.92 }}
              transition={{ duration: 0.24 }}
            />
          </div>
        </div>

        {/* Bottom vertical gradient blend so stage dissolves cleanly into card body */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b",
            fadeOverlayClass
          )}
        />

        {/* Central Circular Biometric Medallion */}
        <div className="pointer-events-none absolute left-1/2 top-[96px] -translate-x-1/2 -translate-y-1/2">
          {/* Outer dark recessed trench + glowing cyan ring */}
          <motion.div
            className={cn(
              "relative flex h-[104px] w-[104px] items-center justify-center rounded-full border transition-colors duration-300",
              trenchIdleClass
            )}
            initial={false}
            animate={{
              borderColor: isEngaged
                ? `rgba(${accentRgb}, 0.72)`
                : undefined,
              boxShadow: isEngaged
                ? `0 0 24px rgba(${accentRgb}, 0.34), 0 0 8px rgba(${accentRgb}, 0.45), inset 0 0 12px rgba(${accentRgb}, 0.22)`
                : undefined,
            }}
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.35 }}
          >
            {/* Subtle breathing ring pulse while engaged */}
            {isEngaged && !prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[1px] rounded-full"
                animate={{ opacity: [0.35, 0.95, 0.35] }}
                transition={{
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                style={{
                  border: `1.5px solid rgba(${accentRgb}, 0.85)`,
                  boxShadow: `0 0 18px rgba(${accentRgb}, 0.45)`,
                }}
              />
            )}

            {/* Inner raised satin disc */}
            <div
              className={cn(
                "relative flex h-[86px] w-[86px] items-center justify-center overflow-hidden rounded-full border transition-[border-color,box-shadow] duration-300",
                discIdleClass
              )}
              style={
                isEngaged
                  ? {
                      borderColor: `rgba(${accentRgb}, 0.38)`,
                      boxShadow: `inset 0 0 22px rgba(${accentRgb}, 0.18), 0 2px 10px rgba(0,0,0,0.45)`,
                    }
                  : {
                      boxShadow:
                        "inset 0 1px 1px rgba(255,255,255,0.08), 0 2px 8px rgba(0,0,0,0.4)",
                    }
              }
            >
              {/* Frosted metallic inner sheen on engage */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full"
                initial={false}
                animate={{ opacity: isEngaged ? 1 : 0 }}
                transition={{ duration: 0.35 }}
                style={{
                  background: `radial-gradient(circle at 50% 42%, rgba(${accentRgb}, 0.18) 0%, rgba(${accentRgb}, 0.05) 55%, transparent 80%)`,
                }}
              />

              {/* Multi-ridge Biometric Fingerprint SVG */}
              <svg
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
                className="relative z-10 h-[50px] w-[50px]"
              >
                <defs>
                  <filter
                    id={fpGlowId}
                    x="-40%"
                    y="-40%"
                    width="180%"
                    height="180%"
                  >
                    <feGaussianBlur stdDeviation="2.1" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Base debossed fingerprint ridges (always present) */}
                <g
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.35"
                  className={cn(
                    fpIdleStrokeClass,
                    "transition-opacity duration-300"
                  )}
                  style={{ opacity: isEngaged ? 0.25 : 0.95 }}
                >
                  {FINGERPRINT_RIDGES.map((ridge, idx) => (
                    <path key={`base-${idx}`} d={ridge.d} />
                  ))}
                </g>

                {/* Illuminated accent fingerprint ridges (sweep in on engage) */}
                <g
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.4"
                  filter={isEngaged ? `url(#${fpGlowId})` : undefined}
                >
                  {FINGERPRINT_RIDGES.map((ridge, idx) => (
                    <motion.path
                      key={`active-${idx}`}
                      d={ridge.d}
                      stroke={accentColor}
                      initial={false}
                      animate={{
                        opacity: isEngaged ? 1 : 0,
                      }}
                      transition={{
                        duration: prefersReducedMotion ? 0.12 : 0.32,
                        delay:
                          isEngaged && !prefersReducedMotion ? ridge.delay : 0,
                        ease: "easeOut",
                      }}
                    />
                  ))}
                </g>
              </svg>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Footer Copy Block */}
      <div className="relative z-10 px-6 pb-6 pt-1">
        <h3
          className={cn(
            "text-[16.5px] font-semibold leading-snug tracking-[-0.015em]",
            titleClasses
          )}
        >
          {title}
        </h3>
        <p
          className={cn(
            "mt-2 text-[14px] font-normal leading-[1.55]",
            descClasses
          )}
        >
          {description}
        </p>
      </div>
    </div>
  );
});

export { BiometricVaultCard as component, BiometricVaultCard as Component };
export default BiometricVaultCard;