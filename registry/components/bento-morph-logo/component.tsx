'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type BentoMorphLogoVariant = 'morph' | 'pulse' | 'assemble' | 'interactive';
export type BentoMorphLogoTheme = 'auto' | 'light' | 'dark';

export interface BentoMorphLogoProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Overall square size of the logo in pixels. */
  size?: number;
  /** Animation choreography mode. */
  variant?: BentoMorphLogoVariant;
  /** Playback speed multiplier (0.25 to 3). */
  speed?: number;
  /** Color theme mode. Defaults to 'auto' to follow site light/dark mode. */
  theme?: BentoMorphLogoTheme;
  /** Wraps the logo mark in an official shadcn-style architectural tile frame. */
  showFrame?: boolean;
  /** Pauses autonomous animation loops. */
  paused?: boolean;
  /** Enables hover illumination and click-to-morph interaction. */
  interactive?: boolean;
  /** Accessible label describing the logo mark. */
  ariaLabel?: string;
  /** Callback fired whenever the morph layout step changes. */
  onStepChange?: (stepIndex: number) => void;
}

interface TileSlot {
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
}

/**
 * Collision-free 5-tile permutations on a 3x2 grid (4 unit tiles + 1 double-cell hero pill).
 * Tile index order in Home state (0): 0=TL, 1=TM, 2=BL, 3=BM, 4=R.
 */
const MORPH_STATES: ReadonlyArray<ReadonlyArray<TileSlot>> = [
  // State 0: Home (1:1 reference mark — right vertical pill)
  [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 0, colSpan: 1, rowSpan: 2 },
  ],
  // State 1: Top-right horizontal pill
  [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 2, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
  ],
  // State 2: Center vertical spine
  [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 2 },
    { col: 0, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 0, colSpan: 1, rowSpan: 1 },
  ],
  // State 3: Bottom-left horizontal pill
  [
    { col: 0, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 0, row: 1, colSpan: 2, rowSpan: 1 },
    { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 0, colSpan: 1, rowSpan: 1 },
  ],
  // State 4: Left vertical spine (mirror of Home)
  [
    { col: 0, row: 0, colSpan: 1, rowSpan: 2 },
    { col: 1, row: 0, colSpan: 1, rowSpan: 1 },
    { col: 1, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 1, colSpan: 1, rowSpan: 1 },
    { col: 2, row: 0, colSpan: 1, rowSpan: 1 },
  ],
];

// Measured clockwise luminance order from reference recording:
// R (4) -> BM (3) -> BL (2) -> TL (0) -> TM (1)
const PULSE_ORDER: ReadonlyArray<number> = [4, 3, 2, 0, 1];

// Measured 1:1 proportions from 135x135 reference logo:
// Cols: 41 + 6 + 41 + 6 + 41 = 135; Rows: 64.5 + 6 + 64.5 = 135
const GRID_TOTAL = 135;
const COL_W = 41;
const ROW_H = 64.5;
const GAP = 6;
const OUTER_RADIUS_RATIO = 15 / GRID_TOTAL;
const INNER_RADIUS_RATIO = 5 / GRID_TOTAL;

function getTileGeometry(slot: TileSlot, markSize: number) {
  const scale = markSize / GRID_TOTAL;
  const x = slot.col * (COL_W + GAP) * scale;
  const y = slot.row * (ROW_H + GAP) * scale;
  const width = (slot.colSpan * COL_W + (slot.colSpan - 1) * GAP) * scale;
  const height = (slot.rowSpan * ROW_H + (slot.rowSpan - 1) * GAP) * scale;

  const outerR = Math.max(4, markSize * OUTER_RADIUS_RATIO);
  const innerR = Math.max(2, markSize * INNER_RADIUS_RATIO);

  const touchesLeft = slot.col === 0;
  const touchesRight = slot.col + slot.colSpan === 3;
  const touchesTop = slot.row === 0;
  const touchesBottom = slot.row + slot.rowSpan === 2;

  return {
    x,
    y,
    width,
    height,
    borderTopLeftRadius: touchesLeft && touchesTop ? outerR : innerR,
    borderTopRightRadius: touchesRight && touchesTop ? outerR : innerR,
    borderBottomRightRadius: touchesRight && touchesBottom ? outerR : innerR,
    borderBottomLeftRadius: touchesLeft && touchesBottom ? outerR : innerR,
  };
}

const THEME_TOKENS: Record<BentoMorphLogoTheme, string> = {
  auto: [
    '[--bml-rest:#e4e4e7]',
    '[--bml-peak:#09090b]',
    '[--bml-rim:rgba(9,9,11,0.06)]',
    '[--bml-frame-bg:#ffffff]',
    '[--bml-frame-border:#e4e4e7]',
    '[--bml-frame-sheen:rgba(9,9,11,0.03)]',
    'dark:[--bml-rest:#403e46]',
    'dark:[--bml-peak:#fafafa]',
    'dark:[--bml-rim:rgba(255,255,255,0.08)]',
    'dark:[--bml-frame-bg:#09090b]',
    'dark:[--bml-frame-border:#27272a]',
    'dark:[--bml-frame-sheen:rgba(255,255,255,0.06)]',
  ].join(' '),
  light: [
    '[--bml-rest:#e4e4e7]',
    '[--bml-peak:#09090b]',
    '[--bml-rim:rgba(9,9,11,0.06)]',
    '[--bml-frame-bg:#ffffff]',
    '[--bml-frame-border:#e4e4e7]',
    '[--bml-frame-sheen:rgba(9,9,11,0.03)]',
  ].join(' '),
  dark: [
    '[--bml-rest:#403e46]',
    '[--bml-peak:#fafafa]',
    '[--bml-rim:rgba(255,255,255,0.08)]',
    '[--bml-frame-bg:#09090b]',
    '[--bml-frame-border:#27272a]',
    '[--bml-frame-sheen:rgba(255,255,255,0.06)]',
  ].join(' '),
};

export const BentoMorphLogo = React.forwardRef<HTMLDivElement, BentoMorphLogoProps>(
  function BentoMorphLogo(
    {
      size = 96,
      variant = 'morph',
      speed = 1,
      theme = 'auto',
      showFrame = false,
      paused = false,
      interactive = true,
      ariaLabel = 'Animated bento grid logo',
      className,
      onStepChange,
      onClick,
      onKeyDown,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = useReducedMotion();
    const clampedSize = Math.max(24, Math.min(320, Number.isFinite(size) ? size : 96));
    const clampedSpeed = Math.max(0.25, Math.min(3, Number.isFinite(speed) ? speed : 1));

    const [morphStep, setMorphStep] = React.useState(0);
    const [pulseCursor, setPulseCursor] = React.useState(0);
    const [assembled, setAssembled] = React.useState(true);
    const [hoveredTile, setHoveredTile] = React.useState<number | null>(null);
    const [isPressed, setIsPressed] = React.useState(false);

    const hasMountedRef = React.useRef(false);
    const isStatic = Boolean(prefersReducedMotion || paused);

    // Notify parent cleanly outside render/updater phase
    React.useEffect(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      onStepChange?.(morphStep);
    }, [morphStep, onStepChange]);

    // Reset layout to Home when switching to pulse or reduced motion
    React.useEffect(() => {
      if (variant === 'pulse' || prefersReducedMotion) {
        setMorphStep(0);
        setAssembled(true);
      }
    }, [variant, prefersReducedMotion]);

    // Clockwise luminance wave (reference measured period: 1.8s total = 360ms per tile)
    React.useEffect(() => {
      if (isStatic || variant === 'interactive') return;
      const stepMs = Math.round(360 / clampedSpeed);
      const timer = window.setInterval(() => {
        setPulseCursor((prev) => (prev + 1) % PULSE_ORDER.length);
      }, stepMs);
      return () => window.clearInterval(timer);
    }, [isStatic, variant, clampedSpeed]);

    // Morph layout choreography loop
    React.useEffect(() => {
      if (isStatic || variant !== 'morph') return;
      const morphMs = Math.round(1650 / clampedSpeed);
      const timer = window.setInterval(() => {
        setMorphStep((prev) => (prev + 1) % MORPH_STATES.length);
      }, morphMs);
      return () => window.clearInterval(timer);
    }, [isStatic, variant, clampedSpeed]);

    // Assemble choreography loop
    React.useEffect(() => {
      if (isStatic || variant !== 'assemble') {
        setAssembled(true);
        return;
      }
      let expandTimer: number | undefined;
      const cycleMs = Math.round(2800 / clampedSpeed);
      const holdCollapsedMs = Math.round(480 / clampedSpeed);

      const runCycle = () => {
        setAssembled(false);
        expandTimer = window.setTimeout(() => {
          setMorphStep((prev) => (prev + 1) % MORPH_STATES.length);
          setAssembled(true);
        }, holdCollapsedMs);
      };

      const collapseTimer = window.setInterval(runCycle, cycleMs);
      return () => {
        window.clearInterval(collapseTimer);
        if (expandTimer !== undefined) window.clearTimeout(expandTimer);
      };
    }, [isStatic, variant, clampedSpeed]);

    const triggerManualAdvance = React.useCallback(() => {
      if (!interactive) return;
      if (variant === 'pulse') {
        setPulseCursor((prev) => (prev + 1) % PULSE_ORDER.length);
        return;
      }
      setMorphStep((prev) => (prev + 1) % MORPH_STATES.length);
      setPulseCursor((prev) => (prev + 1) % PULSE_ORDER.length);
    }, [interactive, variant]);

    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
      triggerManualAdvance();
      onClick?.(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (interactive && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        triggerManualAdvance();
      }
      onKeyDown?.(event);
    };

    const activeLayout = MORPH_STATES[variant === 'pulse' ? 0 : morphStep];
    const peakTileIndex = PULSE_ORDER[pulseCursor];
    const trailTileIndex =
      PULSE_ORDER[(pulseCursor - 1 + PULSE_ORDER.length) % PULSE_ORDER.length];

    const markSize = showFrame ? Math.round(clampedSize * 0.66) : clampedSize;
    const frameRadius = Math.round(clampedSize * 0.22);

    const springTransition = prefersReducedMotion
      ? { duration: 0 }
      : {
          type: 'spring' as const,
          stiffness: 270 * Math.min(1.4, Math.max(0.7, clampedSpeed)),
          damping: 25,
          mass: 0.85,
        };

    const getTileIntensity = (tileIndex: number): number => {
      if (interactive && hoveredTile !== null) {
        if (hoveredTile === tileIndex) return 1;
        const pos = PULSE_ORDER.indexOf(hoveredTile);
        const neighborPrev = PULSE_ORDER[(pos - 1 + PULSE_ORDER.length) % PULSE_ORDER.length];
        if (neighborPrev === tileIndex) return 0.28;
        return 0;
      }
      if (tileIndex === peakTileIndex) return 1;
      if (tileIndex === trailTileIndex) return 0.28;
      return 0;
    };

    return (
      <div
        ref={ref}
        role={interactive ? 'button' : 'img'}
        tabIndex={interactive ? 0 : undefined}
        aria-label={ariaLabel}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onPointerDown={() => interactive && setIsPressed(true)}
        onPointerUp={() => setIsPressed(false)}
        onPointerLeave={() => {
          setIsPressed(false);
          setHoveredTile(null);
        }}
        style={{
          width: clampedSize,
          height: clampedSize,
          borderRadius: showFrame ? frameRadius : undefined,
          backgroundColor: showFrame ? 'var(--bml-frame-bg)' : undefined,
          borderColor: showFrame ? 'var(--bml-frame-border)' : undefined,
          boxShadow: showFrame ? 'inset 0 1px 0 var(--bml-frame-sheen)' : undefined,
        }}
        className={cn(
          'relative inline-flex select-none items-center justify-center align-middle',
          THEME_TOKENS[theme],
          showFrame && 'border shadow-sm',
          interactive &&
            'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/25 dark:focus-visible:ring-zinc-100/25',
          className
        )}
        {...rest}
      >
        <motion.div
          animate={{ scale: isPressed && !prefersReducedMotion ? 0.96 : 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          style={{ width: markSize, height: markSize }}
          className="relative"
        >
          {activeLayout.map((slot, tileIndex) => {
            const geom = getTileGeometry(slot, markSize);
            const intensity = getTileIntensity(tileIndex);
            const isHeroPill = slot.colSpan > 1 || slot.rowSpan > 1;
            const collapsedCenter = markSize * 0.5 - geom.width * 0.5;
            const collapsedTop = markSize * 0.5 - geom.height * 0.5;

            return (
              <motion.div
                key={tileIndex}
                onPointerEnter={() => interactive && setHoveredTile(tileIndex)}
                initial={false}
                animate={{
                  x: assembled ? geom.x : collapsedCenter,
                  y: assembled ? geom.y : collapsedTop,
                  width: geom.width,
                  height: geom.height,
                  scale: assembled
                    ? intensity === 1 && !prefersReducedMotion
                      ? 1.015
                      : 1
                    : 0.72,
                  opacity: assembled ? 1 : isHeroPill ? 0.92 : 0.45,
                  borderTopLeftRadius: geom.borderTopLeftRadius,
                  borderTopRightRadius: geom.borderTopRightRadius,
                  borderBottomRightRadius: geom.borderBottomRightRadius,
                  borderBottomLeftRadius: geom.borderBottomLeftRadius,
                }}
                transition={{
                  ...springTransition,
                  delay:
                    variant === 'assemble' && !prefersReducedMotion
                      ? tileIndex * (0.035 / clampedSpeed)
                      : 0,
                }}
                style={{
                  backgroundColor: 'var(--bml-rest)',
                  boxShadow: 'inset 0 0 0 1px var(--bml-rim)',
                  zIndex: intensity === 1 ? 2 : isHeroPill ? 1 : 0,
                }}
                className="absolute left-0 top-0 overflow-hidden will-change-transform"
              >
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: intensity }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.34 / clampedSpeed,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                  style={{ backgroundColor: 'var(--bml-peak)' }}
                  className="pointer-events-none h-full w-full"
                />
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    );
  }
);

BentoMorphLogo.displayName = 'BentoMorphLogo';

export const component = BentoMorphLogo;
export const Component = BentoMorphLogo;
export default BentoMorphLogo;