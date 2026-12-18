'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type PixelChevronAccentPreset =
  | 'electric-indigo'
  | 'cobalt-cyan'
  | 'obsidian-lime'
  | 'crimson-pulse';

export type PixelChevronSize = 'sm' | 'md' | 'lg';
export type PixelChevronRadius = 'sharp' | 'subtle' | 'rounded';

export interface PixelChevronButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onDragStart' | 'onDragEnd' | 'onDrag'
  > {
  /** Uppercase button label text. */
  label?: string;
  /** Visual color preset for the expanding inner block. */
  accentPreset?: PixelChevronAccentPreset;
  /** Proportional size variant. `lg` matches the 296×97px reference geometry. */
  size?: PixelChevronSize;
  /** Corner radius preset. `sharp` matches the 0px outer / 7px inner reference. */
  radius?: PixelChevronRadius;
  /** Optional controlled visual stage (0 = default, 1 = expanded, 2 = double, 3 = burst). */
  stage?: 0 | 1 | 2 | 3;
  /** Delay before transitioning from expanded (stage 1) to double chevron (stage 2) in ms. */
  stageDelayMs?: number;
  /** Optional custom CSS class for the outer button container. */
  className?: string;
}

const ACCENT_MAP: Record<
  PixelChevronAccentPreset,
  {
    fill: string;
    outer: string;
    foreground: string;
    innerForeground: string;
    ring: string;
  }
> = {
  'electric-indigo': {
    fill: '#5C3BFF',
    outer: '#000000',
    foreground: '#FFFFFF',
    innerForeground: '#FFFFFF',
    ring: '#5C3BFF',
  },
  'cobalt-cyan': {
    fill: '#0EA5E9',
    outer: '#05080F',
    foreground: '#FFFFFF',
    innerForeground: '#FFFFFF',
    ring: '#0EA5E9',
  },
  'obsidian-lime': {
    fill: '#84CC16',
    outer: '#09090B',
    foreground: '#FAFAFA',
    innerForeground: '#09090B',
    ring: '#84CC16',
  },
  'crimson-pulse': {
    fill: '#E11D48',
    outer: '#0A0607',
    foreground: '#FFFFFF',
    innerForeground: '#FFFFFF',
    ring: '#E11D48',
  },
};

const SIZE_METRICS: Record<
  PixelChevronSize,
  {
    width: number;
    height: number;
    inset: number;
    textClass: string;
    chevronScale: number;
    chevronRestLeft: number;
    chevronBurstLeft: number;
    labelPaddingLeft: number;
  }
> = {
  sm: {
    width: 184,
    height: 60,
    inset: 4,
    textClass: 'text-xs tracking-[0.18em]',
    chevronScale: 0.62,
    chevronRestLeft: 24,
    chevronBurstLeft: 18,
    labelPaddingLeft: 56,
  },
  md: {
    width: 228,
    height: 74,
    inset: 4,
    textClass: 'text-sm tracking-[0.2em]',
    chevronScale: 0.78,
    chevronRestLeft: 30,
    chevronBurstLeft: 22,
    labelPaddingLeft: 70,
  },
  lg: {
    width: 296,
    height: 97,
    inset: 5,
    textClass: 'text-lg tracking-[0.22em]',
    chevronScale: 1,
    chevronRestLeft: 38.5,
    chevronBurstLeft: 28,
    labelPaddingLeft: 92,
  },
};

const RADIUS_MAP: Record<PixelChevronRadius, { outer: number; inner: number }> = {
  sharp: { outer: 0, inner: 7 },
  subtle: { outer: 6, inner: 5 },
  rounded: { outer: 14, inner: 10 },
};

const PIXEL_CELLS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 0, y: 0 },
  { x: 7, y: 7 },
  { x: 14, y: 14 },
  { x: 7, y: 21 },
  { x: 0, y: 28 },
];

const SMART_EASE = [0.4, 0, 0.2, 1] as const;
const TRANSITION_DURATION_S = 0.15;

interface PixelChevronGlyphProps {
  color: string;
  scale: number;
}

const PixelChevronGlyph = React.memo(function PixelChevronGlyph({
  color,
  scale,
}: PixelChevronGlyphProps) {
  const width = 20 * scale;
  const height = 34 * scale;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 34"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {PIXEL_CELLS.map((cell, index) => (
        <rect
          key={index}
          x={cell.x}
          y={cell.y}
          width={6}
          height={6}
          fill={color}
        />
      ))}
    </svg>
  );
});

export const PixelChevronButton = React.forwardRef<
  HTMLButtonElement,
  PixelChevronButtonProps
>(function PixelChevronButton(
  {
    label = 'CREATE',
    accentPreset = 'electric-indigo',
    size = 'lg',
    radius = 'sharp',
    stage: controlledStage,
    stageDelayMs = 150,
    disabled = false,
    type = 'button',
    className,
    onMouseEnter,
    onMouseLeave,
    onFocus,
    onBlur,
    children,
    ...rest
  },
  ref
) {
  const shouldReduceMotion = useReducedMotion();
  const [internalStage, setInternalStage] = React.useState<0 | 1 | 2 | 3>(0);
  const timersRef = React.useRef<number[]>([]);

  const clearTimers = React.useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  React.useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const activeStage = controlledStage ?? internalStage;
  const isExpanded = activeStage >= 1;
  const showSecondChevron = activeStage >= 2;
  const showThirdChevron = activeStage >= 3;

  const palette = ACCENT_MAP[accentPreset] ?? ACCENT_MAP['electric-indigo'];
  const metrics = SIZE_METRICS[size] ?? SIZE_METRICS.lg;
  const radii = RADIUS_MAP[radius] ?? RADIUS_MAP.sharp;

  const innerRestSize = metrics.height - metrics.inset * 2;
  const innerExpandedWidth = metrics.width - metrics.inset * 2;

  const handleEnter = React.useCallback(() => {
    if (disabled || controlledStage !== undefined) return;
    clearTimers();
    setInternalStage(1);

    if (shouldReduceMotion) {
      setInternalStage(2);
      return;
    }

    const t1 = window.setTimeout(() => {
      setInternalStage(2);
    }, Math.max(40, stageDelayMs));

    const t2 = window.setTimeout(() => {
      setInternalStage(3);
    }, Math.max(120, stageDelayMs * 2 + 30));

    timersRef.current = [t1, t2];
  }, [clearTimers, controlledStage, disabled, shouldReduceMotion, stageDelayMs]);

  const handleLeave = React.useCallback(() => {
    if (controlledStage !== undefined) return;
    clearTimers();
    setInternalStage(0);
  }, [clearTimers, controlledStage]);

  const handleMouseEnter = (event: React.MouseEvent<HTMLButtonElement>) => {
    handleEnter();
    onMouseEnter?.(event);
  };

  const handleMouseLeave = (event: React.MouseEvent<HTMLButtonElement>) => {
    handleLeave();
    onMouseLeave?.(event);
  };

  const handleFocus = (event: React.FocusEvent<HTMLButtonElement>) => {
    handleEnter();
    onFocus?.(event);
  };

  const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
    handleLeave();
    onBlur?.(event);
  };

  const duration = shouldReduceMotion ? 0 : TRANSITION_DURATION_S;
  const displayText = children ?? label;
  const chevronShift = showSecondChevron
    ? metrics.chevronBurstLeft - metrics.chevronRestLeft
    : 0;
  const chevronStep = 15 * metrics.chevronScale;
  const trailingStep = 30 * metrics.chevronScale;

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={{
        width: metrics.width,
        height: metrics.height,
        backgroundColor: palette.outer,
        borderRadius: radii.outer,
        ['--tw-ring-color' as string]: palette.ring,
      }}
      className={cn(
        'group relative inline-flex max-w-full shrink-0 select-none items-center overflow-hidden border border-transparent bg-background font-sans text-foreground outline-none transition-opacity dark:border-border',
        'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'active:scale-[0.985]',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className
      )}
      {...rest}
    >
      {/* Inner expanding color block (87×87 default → full interior width on hover) */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          width: isExpanded ? innerExpandedWidth : innerRestSize,
        }}
        transition={{
          duration,
          ease: SMART_EASE,
        }}
        style={{
          top: metrics.inset,
          bottom: metrics.inset,
          left: metrics.inset,
          backgroundColor: palette.fill,
          borderRadius: radii.inner,
        }}
        className="pointer-events-none absolute z-0"
      />

      {/* Pixelated chevron trail container (Stage 0: single >, Stage 2: >>, Stage 3: staggered burst) */}
      <span
        aria-hidden="true"
        style={{
          left: metrics.chevronRestLeft,
        }}
        className="pointer-events-none absolute top-1/2 z-10 flex -translate-y-1/2 items-center"
      >
        <motion.span
          initial={false}
          animate={{ x: chevronShift }}
          transition={{ duration, ease: SMART_EASE }}
          className="relative flex items-center"
          style={{ height: 34 * metrics.chevronScale }}
        >
          {/* Primary default chevron */}
          <span className="flex items-center">
            <PixelChevronGlyph
              color={palette.innerForeground}
              scale={metrics.chevronScale}
            />
          </span>

          {/* Secondary chevron (Variant3: double chevron >>) */}
          <motion.span
            initial={false}
            animate={{
              x: showSecondChevron ? chevronStep : chevronStep * 0.3,
              opacity: showSecondChevron ? 1 : 0,
              scale: showSecondChevron ? 1 : 0.85,
            }}
            transition={{ duration, ease: SMART_EASE }}
            className="absolute left-0 flex items-center"
          >
            <PixelChevronGlyph
              color={palette.innerForeground}
              scale={metrics.chevronScale}
            />
          </motion.span>

          {/* Trailing motion-burst chevron (Variant4: staggered multi-chevron burst) */}
          <motion.span
            initial={false}
            animate={{
              x: showThirdChevron ? trailingStep : chevronStep,
              opacity: showThirdChevron ? 0.45 : 0,
              scale: showThirdChevron ? 0.94 : 0.8,
            }}
            transition={{ duration, ease: SMART_EASE }}
            className="absolute left-0 flex items-center"
          >
            <PixelChevronGlyph
              color={palette.innerForeground}
              scale={metrics.chevronScale}
            />
          </motion.span>
        </motion.span>
      </span>

      {/* Foreground button label */}
      <motion.span
        initial={false}
        animate={{
          x: showThirdChevron
            ? 10 * metrics.chevronScale
            : showSecondChevron
              ? 6 * metrics.chevronScale
              : 0,
        }}
        transition={{ duration, ease: SMART_EASE }}
        style={{
          paddingLeft: metrics.labelPaddingLeft,
          paddingRight: 20,
          color: isExpanded ? palette.innerForeground : palette.foreground,
        }}
        className={cn(
          'relative z-10 flex w-full items-center justify-center font-medium uppercase tabular-nums leading-none whitespace-nowrap',
          metrics.textClass
        )}
      >
        {displayText}
      </motion.span>
    </button>
  );
});

export const component = PixelChevronButton;
export const Component = PixelChevronButton;
export default PixelChevronButton;