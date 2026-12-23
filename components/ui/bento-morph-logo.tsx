"use client";

import * as React from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";

export type BentoMorphLogoTrigger = "hover" | "loop" | "pulse";
export type BentoMorphLogoTheme = "auto" | "light" | "dark";

export interface BentoMorphLogoProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Overall square size of the logo mark in pixels (20 to 240). */
  size?: number;
  /** Motion mode: 'hover' (morphs into block monogram on hover), 'loop' (alternates bento mark and monogram), or 'pulse' (60fps continuous orbital wave). */
  trigger?: BentoMorphLogoTrigger;
  /** Color theme mode. Defaults to 'auto' to follow site light/dark mode. */
  theme?: BentoMorphLogoTheme;
  /** Playback speed multiplier (0.5 to 2). */
  speed?: number;
  /** Wraps the logo mark in a machined architectural icon tile. */
  showFrame?: boolean;
  /** Optional brand wordmark rendered beside the icon mark for navbar/header lockups. */
  brandName?: string;
  /** Accessible label describing the logo. */
  ariaLabel?: string;
  /** Callback fired whenever the monogram morphed state toggles. */
  onMorphChange?: (isMonogram: boolean) => void;
}

interface TileBox {
  x: number;
  y: number;
  w: number;
  h: number;
  r: readonly [number, number, number, number]; // TL, TR, BR, BL
}

// Measured 1:1 proportions from 135x135 reference bento mark:
// Cols: 41 + 6 + 41 + 6 + 41 = 135; Rows: 64.5 + 6 + 64.5 = 135
const GRID_TOTAL = 135;

const HOME_TILES: ReadonlyArray<TileBox> = [
  { x: 0, y: 0, w: 41, h: 64.5, r: [15, 5, 5, 5] }, // 0: Top-Left
  { x: 47, y: 0, w: 41, h: 64.5, r: [5, 5, 5, 5] }, // 1: Top-Mid
  { x: 0, y: 70.5, w: 41, h: 64.5, r: [5, 5, 5, 15] }, // 2: Bottom-Left
  { x: 47, y: 70.5, w: 41, h: 64.5, r: [5, 5, 5, 5] }, // 3: Bottom-Mid
  { x: 94, y: 0, w: 41, h: 135, r: [5, 15, 15, 5] }, // 4: Right Hero Pill
];

// Block-wise geometric monogram formed from the exact same 5 tiles inside 135x135:
// Tiles 0, 1, 2 -> modular letter C (spine + top bar + bottom bar)
// Tiles 3, 4 -> modular letter P (stem + hollow rounded bowl with true transparent counter)
const MONOGRAM_TILES: ReadonlyArray<TileBox> = [
  { x: 4, y: 18, w: 18, h: 99, r: [10, 3, 3, 10] }, // 0: C left spine
  { x: 26, y: 18, w: 35, h: 18, r: [3, 8, 3, 3] }, // 1: C top arm
  { x: 26, y: 99, w: 35, h: 18, r: [3, 3, 8, 3] }, // 2: C bottom arm
  { x: 74, y: 18, w: 18, h: 99, r: [6, 3, 3, 6] }, // 3: P vertical stem
  { x: 96, y: 18, w: 35, h: 58, r: [3, 26, 26, 3] }, // 4: P hollow bowl
];

// Clockwise phase order for 60fps continuous orbital wave:
// R(4) -> BM(3) -> BL(2) -> TL(0) -> TM(1)
const TILE_PHASE_ORDER: ReadonlyArray<number> = [3, 4, 2, 1, 0];

interface ThemeClassSet {
  rest: string;
  restAlt: string;
  peakBg: string;
  peakBorder: string;
  tileRing: string;
  frame: string;
  text: string;
  focusRing: string;
  sheenBg: string;
  sheenPeakBg: string;
}

const THEME_CLASSES: Record<BentoMorphLogoTheme, ThemeClassSet> = {
  auto: {
    rest: "bg-zinc-300 dark:bg-zinc-700",
    restAlt: "bg-zinc-400 dark:bg-zinc-600",
    peakBg: "bg-zinc-950 dark:bg-zinc-50",
    peakBorder: "border-zinc-950 dark:border-zinc-50",
    tileRing: "ring-1 ring-inset ring-zinc-950/5 dark:ring-white/10",
    frame:
      "border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950",
    text: "text-zinc-950 dark:text-zinc-50",
    focusRing:
      "focus-visible:ring-zinc-950/25 dark:focus-visible:ring-zinc-50/30",
    sheenBg: "from-transparent via-white/35 to-transparent dark:via-white/25",
    sheenPeakBg:
      "from-transparent via-white/35 to-transparent dark:via-zinc-950/20",
  },
  light: {
    rest: "bg-zinc-300",
    restAlt: "bg-zinc-400",
    peakBg: "bg-zinc-950",
    peakBorder: "border-zinc-950",
    tileRing: "ring-1 ring-inset ring-zinc-950/5",
    frame: "border border-zinc-200 bg-white shadow-sm",
    text: "text-zinc-950",
    focusRing: "focus-visible:ring-zinc-950/25",
    sheenBg: "from-transparent via-white/35 to-transparent",
    sheenPeakBg: "from-transparent via-white/35 to-transparent",
  },
  dark: {
    rest: "bg-zinc-700",
    restAlt: "bg-zinc-600",
    peakBg: "bg-zinc-50",
    peakBorder: "border-zinc-50",
    tileRing: "ring-1 ring-inset ring-white/10",
    frame: "border border-zinc-800 bg-zinc-950 shadow-sm",
    text: "text-zinc-50",
    focusRing: "focus-visible:ring-zinc-50/30",
    sheenBg: "from-transparent via-white/25 to-transparent",
    sheenPeakBg: "from-transparent via-zinc-950/20 to-transparent",
  },
};

interface MorphTileProps {
  tileIndex: number;
  isMonogram: boolean;
  isPulseMode: boolean;
  markSize: number;
  pulseOpacity: MotionValue<number>;
  prefersReducedMotion: boolean;
  speed: number;
  sheenRunId: number;
  palette: ThemeClassSet;
}

function MorphTile({
  tileIndex,
  isMonogram,
  isPulseMode,
  markSize,
  pulseOpacity,
  prefersReducedMotion,
  speed,
  sheenRunId,
  palette,
}: MorphTileProps) {
  const scale = markSize / GRID_TOTAL;
  const box = isMonogram ? MONOGRAM_TILES[tileIndex] : HOME_TILES[tileIndex];

  const x = box.x * scale;
  const y = box.y * scale;
  const width = box.w * scale;
  const height = box.h * scale;
  const [rTL, rTR, rBR, rBL] = box.r.map((val) => Math.max(1.25, val * scale));

  const springTransition = prefersReducedMotion
    ? { duration: 0 }
    : {
        type: "spring" as const,
        stiffness: 235 * Math.min(1.35, Math.max(0.7, speed)),
        damping: 25,
        mass: 0.86,
        delay: tileIndex * 0.016,
      };

  // Tile 4 (Right Pill -> Hollow P-Bowl) uses inward border-box borders so the P counter is genuinely transparent on any light/dark background
  if (tileIndex === 4 && !isPulseMode) {
    const stroke = Math.max(2, 17 * scale);
    const solidFillBorder = Math.ceil((41 * scale) / 2) + 1;

    return (
      <motion.div
        key="tile-4-hollow"
        initial={false}
        animate={{
          x,
          y,
          width,
          height,
          borderTopLeftRadius: rTL,
          borderTopRightRadius: rTR,
          borderBottomRightRadius: rBR,
          borderBottomLeftRadius: rBL,
          borderTopWidth: isMonogram ? stroke : solidFillBorder,
          borderRightWidth: isMonogram ? stroke : solidFillBorder,
          borderBottomWidth: isMonogram ? stroke : solidFillBorder,
          borderLeftWidth: isMonogram ? 0 : solidFillBorder,
        }}
        transition={springTransition}
        style={{
          boxSizing: "border-box",
          borderStyle: "solid",
          backgroundColor: "transparent",
          zIndex: 2,
        }}
        className={cn(
          "absolute left-0 top-0 will-change-transform",
          palette.peakBorder
        )}
      />
    );
  }

  const isSecondaryRest = !isMonogram && tileIndex === 1;
  const showPeakSolid = isMonogram || tileIndex === 4;
  const activeSheenClass =
    isMonogram && !isPulseMode ? palette.sheenPeakBg : palette.sheenBg;

  return (
    <motion.div
      key={`tile-${tileIndex}-solid`}
      initial={false}
      animate={{
        x,
        y,
        width,
        height,
        borderTopLeftRadius: rTL,
        borderTopRightRadius: rTR,
        borderBottomRightRadius: rBR,
        borderBottomLeftRadius: rBL,
      }}
      transition={springTransition}
      style={{ zIndex: tileIndex === 4 ? 2 : 1 }}
      className="absolute left-0 top-0 overflow-hidden will-change-transform"
    >
      {isPulseMode ? (
        <>
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0",
              isSecondaryRest ? palette.restAlt : palette.rest,
              palette.tileRing
            )}
          />
          <motion.div
            aria-hidden="true"
            style={{ opacity: pulseOpacity }}
            className={cn("pointer-events-none absolute inset-0", palette.peakBg)}
          />
        </>
      ) : (
        <>
          {/* Dedicated resting layer fades out once peak ink settles to avoid subpixel gray corner fringe */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: showPeakSolid ? 0 : 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : showPeakSolid
                  ? {
                      duration: 0.16 / speed,
                      delay: 0.2 / speed + tileIndex * 0.018,
                      ease: [0.22, 1, 0.36, 1],
                    }
                  : {
                      duration: 0.16 / speed,
                      delay: tileIndex * 0.018,
                      ease: [0.22, 1, 0.36, 1],
                    }
            }
            className={cn(
              "pointer-events-none absolute inset-0",
              isSecondaryRest ? palette.restAlt : palette.rest,
              palette.tileRing
            )}
          />
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: showPeakSolid ? 1 : 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : {
                    duration: 0.36 / speed,
                    delay: tileIndex * 0.018,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
            className={cn("pointer-events-none absolute inset-0", palette.peakBg)}
          />
        </>
      )}

      {/* Tile-clipped specular sheen with theme-contrasting glint on light & dark morphed ink */}
      {!prefersReducedMotion && sheenRunId > 0 ? (
        <motion.div
          key={sheenRunId}
          aria-hidden="true"
          initial={{ x: "-140%", opacity: 0 }}
          animate={{ x: "160%", opacity: [0, 0.85, 0] }}
          transition={{
            duration: 0.62 / speed,
            delay: tileIndex * 0.025,
            ease: [0.16, 1, 0.3, 1],
          }}
          className={cn(
            "pointer-events-none absolute inset-0 bg-gradient-to-r",
            activeSheenClass
          )}
        />
      ) : null}
    </motion.div>
  );
}

export const BentoMorphLogo = React.forwardRef<HTMLDivElement, BentoMorphLogoProps>(
  function BentoMorphLogo(
    {
      size = 72,
      trigger = "hover",
      speed = 1,
      theme = "auto",
      showFrame = false,
      brandName = "",
      ariaLabel,
      className,
      onMorphChange,
      onClick,
      onKeyDown,
      onPointerEnter,
      onPointerLeave,
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = Boolean(useReducedMotion());
    const clampedSize = Math.max(
      16,
      Math.min(240, Number.isFinite(size) ? size : 72)
    );
    const clampedSpeed = Math.max(
      0.5,
      Math.min(2, Number.isFinite(speed) ? speed : 1)
    );
    const resolvedTrigger: BentoMorphLogoTrigger =
      trigger === "loop" || trigger === "pulse" ? trigger : "hover";

    const [isHovered, setIsHovered] = React.useState(false);
    const [isLocked, setIsLocked] = React.useState(false);
    const [isPressed, setIsPressed] = React.useState(false);
    const [loopMonogram, setLoopMonogram] = React.useState(false);
    const [loopCycleKey, setLoopCycleKey] = React.useState(0);
    const [sheenRunId, setSheenRunId] = React.useState(0);

    const palette = THEME_CLASSES[theme] ?? THEME_CLASSES.auto;

    // 5 zero-rerender MotionValues for 60fps orbital luminance in 'pulse' mode
    const p0 = useMotionValue(0);
    const p1 = useMotionValue(0.26);
    const p2 = useMotionValue(0);
    const p3 = useMotionValue(0);
    const p4 = useMotionValue(1);
    const pulseValues = React.useMemo(
      () => [p0, p1, p2, p3, p4],
      [p0, p1, p2, p3, p4]
    );

    const isMonogram =
      resolvedTrigger === "pulse"
        ? false
        : resolvedTrigger === "hover"
          ? isHovered || isLocked
          : !prefersReducedMotion && loopMonogram;

    const onMorphChangeRef = React.useRef(onMorphChange);
    React.useEffect(() => {
      onMorphChangeRef.current = onMorphChange;
    }, [onMorphChange]);

    const prevMonogramRef = React.useRef<boolean>(isMonogram);

    // Notify parent cleanly only on real transitions (StrictMode & inline-callback safe)
    React.useEffect(() => {
      if (prevMonogramRef.current === isMonogram) return;
      prevMonogramRef.current = isMonogram;
      onMorphChangeRef.current?.(isMonogram);
    }, [isMonogram]);

    // 60fps continuous orbital luminance wave for 'pulse' mode (1.8s period at 1x)
    React.useEffect(() => {
      if (resolvedTrigger !== "pulse") return;
      if (prefersReducedMotion) {
        pulseValues[0].set(0);
        pulseValues[1].set(0.26);
        pulseValues[2].set(0);
        pulseValues[3].set(0);
        pulseValues[4].set(1);
        return;
      }

      if (typeof window === "undefined") return;

      let rafId = 0;
      const startTime = performance.now();
      const periodMs = 1800 / clampedSpeed;

      const tick = (now: number) => {
        const progress = ((now - startTime) % periodMs) / periodMs;
        const waveAngle = progress * Math.PI * 2;

        for (let i = 0; i < 5; i++) {
          const tileAngle = (TILE_PHASE_ORDER[i] / 5) * Math.PI * 2;
          const raw = Math.cos(waveAngle - tileAngle);
          pulseValues[i].set(raw > 0 ? Math.pow(raw, 3.2) : 0);
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    }, [resolvedTrigger, prefersReducedMotion, clampedSpeed, pulseValues]);

    // Calm showcase loop alternating Bento Logo <-> Block Monogram
    React.useEffect(() => {
      if (resolvedTrigger !== "loop" || prefersReducedMotion) return;
      if (typeof window === "undefined") return;
      const intervalMs = Math.round(2400 / clampedSpeed);
      const timer = window.setInterval(() => {
        setLoopMonogram((prev) => !prev);
        setSheenRunId((prev) => prev + 1);
      }, intervalMs);
      return () => window.clearInterval(timer);
    }, [resolvedTrigger, prefersReducedMotion, clampedSpeed, loopCycleKey]);

    const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
      setIsHovered(true);
      if (!prefersReducedMotion) {
        setSheenRunId((prev) => prev + 1);
      }
      onPointerEnter?.(event);
    };

    const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
      setIsHovered(false);
      setIsPressed(false);
      onPointerLeave?.(event);
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      setIsPressed(true);
      onPointerDown?.(event);
    };

    const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
      setIsPressed(false);
      onPointerUp?.(event);
    };

    const handlePointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
      setIsPressed(false);
      onPointerCancel?.(event);
    };

    const handleActivate = () => {
      if (resolvedTrigger === "hover") {
        setIsLocked((prev) => !prev);
      } else if (resolvedTrigger === "loop") {
        setLoopMonogram((prev) => !prev);
        setLoopCycleKey((prev) => prev + 1);
      }
      if (!prefersReducedMotion) {
        setSheenRunId((prev) => prev + 1);
      }
    };

    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
      handleActivate();
      onClick?.(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleActivate();
      }
      onKeyDown?.(event);
    };

    const markSize = showFrame ? Math.round(clampedSize * 0.64) : clampedSize;
    const frameRadius = Math.round(clampedSize * 0.22);
    const hasWordmark = brandName.trim().length > 0;
    const wordmarkFontSize = Math.max(14, Math.round(clampedSize * 0.4));
    const isInteractive = Boolean(onClick);

    return (
      <div
        ref={ref}
        role={isInteractive ? "button" : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        aria-label={
          isInteractive
            ? ariaLabel || (hasWordmark ? `${brandName} logo` : "Bento monogram logo")
            : ariaLabel
        }
        aria-pressed={isInteractive && resolvedTrigger === "hover" ? isLocked : undefined}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClick={isInteractive ? handleClick : undefined}
        onKeyDown={isInteractive ? handleKeyDown : undefined}
        className={cn(
          "group inline-flex select-none items-center rounded-lg align-middle",
          isInteractive && "cursor-pointer focus-visible:outline-none focus-visible:ring-2",
          isInteractive && palette.focusRing,
          hasWordmark && "gap-3 pr-1",
          className
        )}
        {...rest}
      >
        <motion.div
          animate={{
            scale: prefersReducedMotion ? 1 : isPressed ? 0.95 : 1,
          }}
          transition={{ type: "spring", stiffness: 460, damping: 28 }}
          style={{
            width: clampedSize,
            height: clampedSize,
            borderRadius: showFrame ? frameRadius : undefined,
          }}
          className={cn(
            "relative inline-flex shrink-0 items-center justify-center",
            showFrame && palette.frame
          )}
        >
          <div
            style={{
              width: markSize,
              height: markSize,
            }}
            className="relative"
          >
            {[0, 1, 2, 3, 4].map((tileIndex) => (
              <MorphTile
                key={tileIndex}
                tileIndex={tileIndex}
                isMonogram={isMonogram}
                isPulseMode={resolvedTrigger === "pulse"}
                markSize={markSize}
                pulseOpacity={pulseValues[tileIndex]}
                prefersReducedMotion={prefersReducedMotion}
                speed={clampedSpeed}
                sheenRunId={sheenRunId}
                palette={palette}
              />
            ))}
          </div>
        </motion.div>

        {hasWordmark ? (
          <span
            style={{ fontSize: wordmarkFontSize }}
            className={cn(
              "font-sans font-semibold tracking-tight leading-none",
              palette.text
            )}
          >
            {brandName}
          </span>
        ) : null}
      </div>
    );
  }
);

BentoMorphLogo.displayName = "BentoMorphLogo";

export default BentoMorphLogo;
