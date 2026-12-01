"use client";

import React, { useId, useState, useCallback, useEffect, useRef } from "react";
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
 * Reference-matched multi-ridge biometric fingerprint SVG paths (64x64 viewBox).
 * Ordered and timed to trace from right/center tips outward during Phase 1 scan.
 */
const FINGERPRINT_RIDGES: Array<{
  d: string;
  delay: number;
  duration: number;
  fallbackLen: number;
}> = [
  // 1. Top crown arc (draws right-to-left)
  {
    d: "M 42.5 14.2 C 36.8 10.6, 27.2 10.6, 21.5 14.2",
    delay: 0.02,
    duration: 0.36,
    fallbackLen: 24,
  },
  // 2. Second upper arch curving down right
  {
    d: "M 47.8 21.8 C 42.2 14.6, 21.8 14.6, 16.2 21.8",
    delay: 0.06,
    duration: 0.4,
    fallbackLen: 38,
  },
  // 3. Third wide arch wrapping down right flank
  {
    d: "M 49.6 33.5 C 49.8 23.5, 41.2 19.2, 32 19.2 C 21.8 19.2, 14.6 25.6, 14.6 34.5 C 14.6 38.2, 15.6 41.4, 17.2 44.2",
    delay: 0.04,
    duration: 0.48,
    fallbackLen: 68,
  },
  // 4. Right outer lower flank
  {
    d: "M 48.2 38.8 C 47.2 43.2, 44.6 47, 40.8 49.6",
    delay: 0.1,
    duration: 0.3,
    fallbackLen: 16,
  },
  // 5. Fourth arch around core (starts lower-right, arches over core, descends left)
  {
    d: "M 43.4 42.2 C 45.2 37.6, 44.6 31.2, 40.6 27.2 C 35.8 22.6, 27.4 23.2, 23 28.4 C 19.2 32.8, 19.2 40.2, 22.6 46.2",
    delay: 0.0,
    duration: 0.5,
    fallbackLen: 64,
  },
  // 6. Inner core loop & bottom sweep
  {
    d: "M 38.2 46.8 C 34.2 49.4, 28.8 48.8, 25.8 44.4 C 23.4 40.8, 23.6 34.6, 27.2 31.2 C 30.8 27.8, 36.8 28.6, 38.8 33.2 C 40.4 36.8, 38.6 41.6, 35 42.4 C 31.8 43.1, 29.6 40.2, 30.4 36.8 C 31 34.4, 33.2 33.6, 34.4 35.2",
    delay: 0.05,
    duration: 0.52,
    fallbackLen: 72,
  },
  // 7. Bottom-center anchor curve
  {
    d: "M 33.8 52.2 C 29.4 51.6, 25.4 49.6, 22.8 46.8",
    delay: 0.14,
    duration: 0.32,
    fallbackLen: 15,
  },
  // 8. Inner-right lower tail
  {
    d: "M 43.2 43.4 C 41.2 46.2, 38.4 48.4, 35.4 49.6",
    delay: 0.12,
    duration: 0.28,
    fallbackLen: 12,
  },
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
  /**
   * Reference-accurate 2-stage choreography:
   * Phase 1 (0ms..780ms): Fingerprint ridges trace along SVG paths while vault doors stay closed.
   * Phase 2 (780ms+): Outer cyan moat ring flashes, rounded-chamfer vault doors slide apart,
   * and the LED dot-matrix chamber illuminates with a radial light sweep.
   */
  const [isUnlocked, setIsUnlocked] = useState(autoScan);
  const [unlockCycle, setUnlockCycle] = useState(0);

  const pathRefs = useRef(new Map<number, SVGPathElement>());
  const [pathLengths, setPathLengths] = useState<number[]>(() =>
    FINGERPRINT_RIDGES.map((r) => r.fallbackLen)
  );

  useEffect(() => {
    const measured = FINGERPRINT_RIDGES.map((ridge, idx) => {
      const el = pathRefs.current.get(idx);
      if (el && typeof el.getTotalLength === "function") {
        const len = el.getTotalLength();
        return Number.isFinite(len) && len > 0
          ? Math.ceil(len) + 2
          : ridge.fallbackLen;
      }
      return ridge.fallbackLen;
    });
    setPathLengths(measured);
  }, []);

  const isScanning = autoScan || isHovered || isPinned;

  useEffect(() => {
    if (!isScanning) {
      setIsUnlocked(false);
      return;
    }

    if (autoScan || prefersReducedMotion) {
      setIsUnlocked(true);
      setUnlockCycle((k) => k + 1);
      return;
    }

    const unlockTimer = window.setTimeout(() => {
      setIsUnlocked(true);
      setUnlockCycle((k) => k + 1);
    }, 780);

    return () => {
      window.clearTimeout(unlockTimer);
    };
  }, [isScanning, autoScan, prefersReducedMotion]);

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
    ? "bg-[#212126] border-white/[0.08] text-[#f4f4f6] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)]"
    : isLightForced
      ? "bg-[#f6f7f9] border-black/[0.08] text-[#14161b] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.9)]"
      : "bg-[#f6f7f9] dark:bg-[#212126] border-black/[0.08] dark:border-white/[0.08] text-[#14161b] dark:text-[#f4f4f6] shadow-[0_18px_40px_-18px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)]";

  const bayClasses = isDarkForced
    ? "bg-[#15151a]"
    : isLightForced
      ? "bg-[#e7ecf3]"
      : "bg-[#e7ecf3] dark:bg-[#15151a]";

  const doorFillClass = isDarkForced
    ? "fill-[#212126]"
    : isLightForced
      ? "fill-[#f2f4f7]"
      : "fill-[#f2f4f7] dark:fill-[#212126]";

  const doorEdgeClass = isDarkForced
    ? "stroke-white/[0.06]"
    : isLightForced
      ? "stroke-black/[0.08]"
      : "stroke-black/[0.08] dark:stroke-white/[0.06]";

  const seamLineClass = isDarkForced
    ? "bg-[#101014] border-x border-white/[0.05]"
    : isLightForced
      ? "bg-black/[0.12] border-x border-white/70"
      : "bg-black/[0.12] border-x border-white/70 dark:bg-[#101014] dark:border-white/[0.05]";

  const guideRingClass = isDarkForced
    ? "border-white/[0.028]"
    : isLightForced
      ? "border-black/[0.04]"
      : "border-black/[0.04] dark:border-white/[0.028]";

  const fadeOverlayClass = isDarkForced
    ? "from-transparent via-[#212126]/75 to-[#212126]"
    : isLightForced
      ? "from-transparent via-[#f6f7f9]/75 to-[#f6f7f9]"
      : "from-transparent via-[#f6f7f9]/75 to-[#f6f7f9] dark:via-[#212126]/75 dark:to-[#212126]";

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

  const moatIdleClass = isDarkForced
    ? "bg-[#0d0d11] border-white/[0.06] shadow-[inset_0_3px_8px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.05)]"
    : isLightForced
      ? "bg-[#d5dce6] border-black/[0.1] shadow-[inset_0_2px_6px_rgba(15,23,42,0.18),0_1px_0_rgba(255,255,255,0.85)]"
      : "bg-[#d5dce6] dark:bg-[#0d0d11] border-black/[0.1] dark:border-white/[0.06] shadow-[inset_0_2px_6px_rgba(15,23,42,0.18),0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[inset_0_3px_8px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.05)]";

  const discIdleClass = isDarkForced
    ? "bg-gradient-to-br from-[#2a2a32] via-[#26262d] to-[#1e1e24] border-white/[0.1]"
    : isLightForced
      ? "bg-gradient-to-br from-[#ffffff] via-[#f1f4f8] to-[#e2e7ef] border-black/[0.09]"
      : "bg-gradient-to-br from-[#ffffff] via-[#f1f4f8] to-[#e2e7ef] dark:from-[#2a2a32] dark:via-[#26262d] dark:to-[#1e1e24] border-black/[0.09] dark:border-white/[0.1]";

  const fpEngravedDarkClass = isDarkForced
    ? "stroke-[#141418]"
    : isLightForced
      ? "stroke-[#aeb6c4]"
      : "stroke-[#aeb6c4] dark:stroke-[#141418]";

  const fpEngravedHighlightClass = isDarkForced
    ? "stroke-white/[0.09]"
    : isLightForced
      ? "stroke-white/80"
      : "stroke-white/80 dark:stroke-white/[0.09]";

  const doorTransition = prefersReducedMotion
    ? { duration: 0.15 }
    : isUnlocked
      ? { duration: 0.54, ease: [0.22, 1, 0.36, 1] as const }
      : { duration: 0.34, ease: [0.4, 0, 0.2, 1] as const };

  const dotBasePatternId = `vault-dots-base-${uid}`;
  const dotBrightPatternId = `vault-dots-bright-${uid}`;
  const dotMaskGradId = `vault-dot-mask-${uid}`;
  const dotMaskId = `vault-dot-mask-el-${uid}`;
  const fpGlowId = `vault-fp-glow-${uid}`;

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-pressed={isPinned}
      aria-label={`${title}. ${
        isUnlocked
          ? "Biometric vault unlocked and scanning"
          : isScanning
            ? "Biometric fingerprint scanning"
            : "Hover or press to activate biometric security scan"
      }`}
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
      {/* Upper interactive biometric vault stage (matched 1.53:1 reference geometry) */}
      <div className={cn("relative h-[186px] w-full overflow-hidden", bayClasses)}>
        {/* LED Dot-Matrix Security Bay (revealed when rounded-chamfer doors slide apart) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            {/* Base steady cyan dot matrix */}
            <pattern
              id={dotBasePatternId}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <rect
                x="1.75"
                y="1.75"
                width="1.5"
                height="1.5"
                rx="0.4"
                fill={accentColor}
                fillOpacity="0.48"
              />
            </pattern>

            {/* Brighter upper-weighted radial mask matching reference dot fade */}
            <radialGradient id={dotMaskGradId} cx="50%" cy="44%" r="48%">
              <stop offset="0%" stopColor="white" stopOpacity="1" />
              <stop offset="48%" stopColor="white" stopOpacity="0.72" />
              <stop offset="82%" stopColor="white" stopOpacity="0.18" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
            <mask id={dotMaskId}>
              <rect width="100%" height="100%" fill={`url(#${dotMaskGradId})`} />
            </mask>

            {/* High-intensity dots for the radial light-wave sweep */}
            <pattern
              id={dotBrightPatternId}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <rect
                x="1.6"
                y="1.6"
                width="1.8"
                height="1.8"
                rx="0.5"
                fill={accentColor}
                fillOpacity="0.95"
              />
            </pattern>
          </defs>

          {/* Steady ambient dot-matrix layer */}
          <rect
            width="100%"
            height="100%"
            fill={`url(#${dotBasePatternId})`}
            mask={`url(#${dotMaskId})`}
            style={{
              opacity: isUnlocked ? 1 : 0,
              transition: isUnlocked
                ? "opacity 460ms cubic-bezier(0.22, 1, 0.36, 1)"
                : "opacity 220ms ease-out",
            }}
          />
        </svg>

        {/* Radial light-wave sweep illuminating the dot matrix outward (no wireframe ring) */}
        {isUnlocked && !prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[92px] h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2"
          >
            <motion.div
              key={unlockCycle}
              className="h-full w-full rounded-full"
              initial={{ scale: 0.38, opacity: 0.85 }}
              animate={{ scale: 1.25, opacity: 0 }}
              transition={{
                duration: 2.1,
                repeat: Infinity,
                ease: [0.16, 1, 0.3, 1],
                repeatDelay: 0.25,
              }}
              style={{
                background: `radial-gradient(circle, transparent 36%, rgba(${accentRgb}, 0.24) 52%, rgba(${accentRgb}, 0.06) 66%, transparent 74%)`,
              }}
            />
          </div>
        )}

        {/* Ambient radial cyan backlight behind the medallion & bay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[92px] h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2"
        >
          <motion.div
            className="h-full w-full rounded-full"
            initial={false}
            animate={{
              opacity: isUnlocked ? 0.92 : 0,
              scale: isUnlocked ? 1 : 0.65,
            }}
            transition={{
              duration: prefersReducedMotion ? 0.15 : isUnlocked ? 0.5 : 0.26,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              background: `radial-gradient(circle, rgba(${accentRgb}, 0.26) 0%, rgba(${accentRgb}, 0.1) 42%, transparent 72%)`,
            }}
          />
        </div>

        {/* Twin sliding vault doors with smooth rounded-chamfer fillets */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Left Vault Door */}
          <motion.div
            className="absolute inset-y-0 left-0 w-1/2"
            initial={false}
            animate={{ x: isUnlocked ? -88 : 0 }}
            transition={doorTransition}
          >
            <svg
              viewBox="0 0 220 186"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible drop-shadow-[8px_0_16px_rgba(0,0,0,0.52)]"
            >
              {/* Smoothly rounded chamfer profile matching reference */}
              <path
                d="M 0 0 L 219 0 L 219 36 Q 219 46 211 53 L 204 59 Q 197 65 197 75 L 197 111 Q 197 121 204 127 L 211 133 Q 219 140 219 150 L 219 186 L 0 186 Z"
                className={cn(doorFillClass, doorEdgeClass)}
                strokeWidth="1"
              />
            </svg>
          </motion.div>

          {/* Right Vault Door */}
          <motion.div
            className="absolute inset-y-0 right-0 w-1/2"
            initial={false}
            animate={{ x: isUnlocked ? 88 : 0 }}
            transition={doorTransition}
          >
            <svg
              viewBox="0 0 220 186"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible drop-shadow-[-8px_0_16px_rgba(0,0,0,0.52)]"
            >
              <path
                d="M 220 0 L 1 0 L 1 36 Q 1 46 9 53 L 16 59 Q 23 65 23 75 L 23 111 Q 23 121 16 127 L 9 133 Q 1 140 1 150 L 1 186 L 220 186 Z"
                className={cn(doorFillClass, doorEdgeClass)}
                strokeWidth="1"
              />
            </svg>
          </motion.div>

          {/* Subtle concentric instrument guide grooves on the matte vault surface */}
          <div
            className={cn(
              "pointer-events-none absolute left-1/2 top-[92px] h-[218px] w-[218px] -translate-x-1/2 -translate-y-1/2 rounded-full border",
              guideRingClass
            )}
          />
          <div
            className={cn(
              "pointer-events-none absolute left-1/2 top-[92px] h-[296px] w-[296px] -translate-x-1/2 -translate-y-1/2 rounded-full border",
              guideRingClass
            )}
          />

          {/* Center vertical recessed conduit seam (visible while doors are closed) */}
          <div className="pointer-events-none absolute left-1/2 top-0 h-full w-[4px] -translate-x-1/2">
            <motion.div
              className={cn("h-full w-full", seamLineClass)}
              initial={false}
              animate={{ opacity: isUnlocked ? 0 : 0.94 }}
              transition={{ duration: 0.18 }}
            />
          </div>
        </div>

        {/* Bottom vertical gradient blend so stage dissolves seamlessly into card body */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b",
            fadeOverlayClass
          )}
        />

        {/* Central Circular Biometric Medallion */}
        <div className="pointer-events-none absolute left-1/2 top-[92px] -translate-x-1/2 -translate-y-1/2">
          {/* Outer deep pitch-black recessed moat + razor-sharp Phase 2 cyan ring */}
          <motion.div
            className={cn(
              "relative flex h-[96px] w-[96px] items-center justify-center rounded-full border transition-colors duration-300",
              moatIdleClass
            )}
            initial={false}
            animate={{
              borderColor: isUnlocked
                ? `rgba(${accentRgb}, 0.85)`
                : undefined,
              boxShadow: isUnlocked
                ? `0 0 22px rgba(${accentRgb}, 0.36), 0 0 7px rgba(${accentRgb}, 0.55), inset 0 0 10px rgba(${accentRgb}, 0.18)`
                : undefined,
            }}
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.3 }}
          >
            {/* Phase 2 unlock flash that settles into a calm ambient cyan rim */}
            {isUnlocked && !prefersReducedMotion && (
              <motion.span
                key={unlockCycle}
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[1px] rounded-full"
                initial={{ opacity: 1 }}
                animate={{ opacity: [1, 0.32, 0.65, 0.32] }}
                transition={{
                  duration: 2.3,
                  times: [0, 0.32, 0.66, 1],
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                style={{
                  border: `1.25px solid rgba(${accentRgb}, 0.95)`,
                  boxShadow: `0 0 18px rgba(${accentRgb}, 0.5)`,
                }}
              />
            )}

            {/* Inner raised satin metallic disc */}
            <div
              className={cn(
                "relative flex h-[78px] w-[78px] items-center justify-center overflow-hidden rounded-full border transition-[border-color,box-shadow] duration-300",
                discIdleClass
              )}
              style={
                isScanning
                  ? {
                      borderColor: isUnlocked
                        ? `rgba(${accentRgb}, 0.45)`
                        : "rgba(255, 255, 255, 0.16)",
                      boxShadow: isUnlocked
                        ? `inset 0 1px 1px rgba(255,255,255,0.22), inset 0 0 18px rgba(${accentRgb}, 0.16), 0 2px 10px rgba(0,0,0,0.6)`
                        : "inset 0 1px 1px rgba(255,255,255,0.14), 0 2px 8px rgba(0,0,0,0.55)",
                    }
                  : {
                      boxShadow:
                        "inset 0 1px 1px rgba(255,255,255,0.1), 0 2px 8px rgba(0,0,0,0.55)",
                    }
              }
            >
              {/* Diagonal 45-degree brushed-metallic glass sheen (bottom-left to top-right, matching reference closeup) */}
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full"
                initial={false}
                animate={{ opacity: isUnlocked ? 1 : isScanning ? 0.68 : 0.2 }}
                transition={{ duration: 0.38 }}
                style={{
                  background: `linear-gradient(135deg, rgba(10,14,18,0.45) 0%, rgba(${accentRgb}, 0.06) 28%, rgba(210,235,248,0.22) 50%, rgba(${accentRgb}, 0.08) 70%, rgba(10,14,18,0.5) 100%)`,
                }}
              />

              {/* Multi-ridge Biometric Fingerprint SVG */}
              <svg
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
                className="relative z-10 h-[46px] w-[46px]"
              >
                <defs>
                  <filter
                    id={fpGlowId}
                    x="-40%"
                    y="-40%"
                    width="180%"
                    height="180%"
                  >
                    <feGaussianBlur stdDeviation="1.9" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Engraved/debossed idle ridges: subtle 1px bottom-right highlight */}
                <g
                  transform="translate(0.7, 0.8)"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.15"
                  className={cn(
                    fpEngravedHighlightClass,
                    "transition-opacity duration-300"
                  )}
                  style={{ opacity: isScanning ? 0.15 : 0.9 }}
                >
                  {FINGERPRINT_RIDGES.map((ridge, idx) => (
                    <path key={`hi-${idx}`} d={ridge.d} />
                  ))}
                </g>

                {/* Engraved/debossed idle ridges: dark recessed groove */}
                <g
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.2"
                  className={cn(
                    fpEngravedDarkClass,
                    "transition-opacity duration-300"
                  )}
                  style={{ opacity: isScanning ? 0.35 : 0.95 }}
                >
                  {FINGERPRINT_RIDGES.map((ridge, idx) => (
                    <path key={`base-${idx}`} d={ridge.d} />
                  ))}
                </g>

                {/* Phase 1 traced glowing cyan ridges (true stroke-dashoffset draw) */}
                <g
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.3"
                  filter={isScanning ? `url(#${fpGlowId})` : undefined}
                >
                  {FINGERPRINT_RIDGES.map((ridge, idx) => {
                    const len = pathLengths[idx] ?? ridge.fallbackLen;
                    return (
                      <motion.path
                        key={`active-${idx}`}
                        ref={(el) => {
                          if (el) {
                            pathRefs.current.set(idx, el);
                          } else {
                            pathRefs.current.delete(idx);
                          }
                        }}
                        d={ridge.d}
                        stroke={accentColor}
                        strokeDasharray={len}
                        initial={false}
                        animate={{
                          strokeDashoffset: isScanning ? 0 : len,
                          opacity: isScanning ? 1 : 0,
                        }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.14 }
                            : isScanning
                              ? {
                                  strokeDashoffset: {
                                    duration: ridge.duration,
                                    delay: ridge.delay,
                                    ease: [0.22, 1, 0.36, 1],
                                  },
                                  opacity: {
                                    duration: 0.14,
                                    delay: ridge.delay,
                                  },
                                }
                              : {
                                  strokeDashoffset: {
                                    duration: 0.26,
                                    ease: [0.4, 0, 0.2, 1],
                                  },
                                  opacity: {
                                    duration: 0.22,
                                    ease: "easeOut",
                                  },
                                }
                        }
                      />
                    );
                  })}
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
            "text-[15.5px] font-semibold leading-snug tracking-[-0.015em]",
            titleClasses
          )}
        >
          {title}
        </h3>
        <p
          className={cn(
            "mt-2 text-[13.5px] font-normal leading-[1.55]",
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
