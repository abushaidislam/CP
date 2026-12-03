'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export type SplitFlapMode = 'counter' | 'clock' | 'countdown' | 'static';
export type SplitFlapSize = 'sm' | 'md' | 'lg';

export interface SplitFlapDisplayProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  /** Controlled display value (e.g. "37" or 37). */
  value?: string | number;
  /** Uncontrolled initial display value. Defaults to "37" to match the reference composition. */
  defaultValue?: string | number;
  /** Callback invoked when the display value changes via interaction or auto-tick. */
  onValueChange?: (nextValue: string) => void;
  /** Number of primary flap slots to render. Defaults to 2. */
  digits?: number;
  /** Operating mode: manual/auto counter, live clock, countdown, or static. */
  mode?: SplitFlapMode;
  /** Size preset controlling flap dimensions while preserving the 3:4 card aspect ratio. */
  size?: SplitFlapSize;
  /** Automatically advance counter/countdown or tick clock when enabled. Defaults to false. */
  autoPlay?: boolean;
  /** Tick interval in milliseconds when autoPlay is enabled in counter/countdown mode. */
  intervalMs?: number;
  /** Mechanical 3D flip animation duration in milliseconds. */
  flipDurationMs?: number;
  /** Render the brushed-aluminum textured housing backdrop from the reference. */
  showHousing?: boolean;
  /** Render partially visible flanking edge flaps when showHousing is true. */
  showSideFlaps?: boolean;
  /** Enable click and keyboard stepping on each flap slot. */
  interactive?: boolean;
  /** Character set cycled when stepping individual slots interactively. */
  charset?: string;
  /** Accessible label for the display group. */
  ariaLabel?: string;
}

const DEFAULT_CHARSET = '0123456789';

const SIZE_CONFIG: Record<
  SplitFlapSize,
  {
    cardW: number;
    cardH: number;
    fontSize: number;
    radius: number;
    gap: number;
    hingeW: number;
    hingeH: number;
    notchW: number;
    notchH: number;
    deckStep: number;
    housingPadX: number;
    housingPadY: number;
  }
> = {
  sm: {
    cardW: 96,
    cardH: 128,
    fontSize: 116,
    radius: 5,
    gap: 12,
    hingeW: 3,
    hingeH: 7,
    notchW: 4,
    notchH: 9,
    deckStep: 1.5,
    housingPadX: 26,
    housingPadY: 32,
  },
  md: {
    cardW: 150,
    cardH: 200,
    fontSize: 182,
    radius: 7,
    gap: 19,
    hingeW: 4,
    hingeH: 10,
    notchW: 5,
    notchH: 13,
    deckStep: 2,
    housingPadX: 40,
    housingPadY: 50,
  },
  lg: {
    cardW: 186,
    cardH: 248,
    fontSize: 226,
    radius: 9,
    gap: 24,
    hingeW: 5,
    hingeH: 12,
    notchW: 6,
    notchH: 16,
    deckStep: 2.5,
    housingPadX: 50,
    housingPadY: 62,
  },
};

function normalizeValue(raw: string | number | undefined, digits: number): string {
  const safeDigits = Math.max(1, Math.min(8, Math.floor(digits)));
  if (raw === undefined || raw === null) {
    return '37'.padStart(safeDigits, '0').slice(-safeDigits);
  }
  const str = String(raw);
  if (/^\d+$/.test(str)) {
    return str.padStart(safeDigits, '0').slice(-safeDigits);
  }
  return str.toUpperCase().padStart(safeDigits, ' ').slice(-safeDigits);
}

function getClockDigits(digits: number): string {
  const now = new Date();
  if (digits <= 2) {
    return String(now.getSeconds()).padStart(2, '0').slice(-digits);
  }
  if (digits <= 4) {
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${mm}${ss}`.slice(-digits);
  }
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}${mm}${ss}`.padStart(digits, '0').slice(-digits);
}

interface FlapSlotProps {
  char: string;
  slotIndex: number;
  metrics: (typeof SIZE_CONFIG)[SplitFlapSize];
  flipDurationMs: number;
  reducedMotion: boolean;
  interactive: boolean;
  decorative?: boolean;
  scopeClass: string;
  onStep?: (slotIndex: number, delta: number) => void;
}

function SplitFlapCard({
  char,
  slotIndex,
  metrics,
  flipDurationMs,
  reducedMotion,
  interactive,
  decorative = false,
  scopeClass,
  onStep,
}: FlapSlotProps) {
  const [currentChar, setCurrentChar] = useState(char);
  const [previousChar, setPreviousChar] = useState(char);
  const [flipSeq, setFlipSeq] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (char === currentChar) return;
    if (reducedMotion || decorative) {
      setPreviousChar(char);
      setCurrentChar(char);
      setIsFlipping(false);
      return;
    }

    setPreviousChar(currentChar);
    setCurrentChar(char);
    setFlipSeq((seq) => seq + 1);
    setIsFlipping(true);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setIsFlipping(false);
      setPreviousChar(char);
    }, flipDurationMs + 30);
  }, [char, currentChar, flipDurationMs, reducedMotion, decorative]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = useCallback(() => {
    if (!interactive || decorative || !onStep) return;
    onStep(slotIndex, 1);
  }, [interactive, decorative, onStep, slotIndex]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive || decorative || !onStep) return;
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        onStep(slotIndex, 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onStep(slotIndex, -1);
      }
    },
    [interactive, decorative, onStep, slotIndex]
  );

  const halfDur = Math.max(80, Math.round(flipDurationMs / 2));
  const innerHalfH = (metrics.cardH - 2) / 2;
  const digitStyle: React.CSSProperties = {
    fontSize: `${metrics.fontSize}px`,
    lineHeight: `${metrics.cardH}px`,
    height: `${metrics.cardH}px`,
  };

  return (
    <div
      role={!decorative && interactive ? 'button' : undefined}
      tabIndex={!decorative && interactive ? 0 : undefined}
      aria-label={
        !decorative && interactive
          ? `Digit ${slotIndex + 1}, value ${currentChar}. Press Enter or Up Arrow to increment, Down Arrow to decrement.`
          : undefined
      }
      aria-hidden={decorative ? true : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        `${scopeClass}-card relative shrink-0 select-none`,
        !decorative &&
          interactive &&
          'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-300'
      )}
      style={{
        width: `${metrics.cardW}px`,
        height: `${metrics.cardH}px`,
        borderRadius: `${metrics.radius}px`,
        perspective: `${metrics.cardH * 4.5}px`,
        ['--sf-half-dur' as string]: `${halfDur}ms`,
      }}
    >
      {/* Stacked mechanical flap deck visible beneath the front card */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{
          top: `${metrics.deckStep * 3}px`,
          height: `${metrics.cardH}px`,
          borderRadius: `${metrics.radius}px`,
          background: '#4B4B4B',
          border: '1px solid #0B0B0B',
          boxShadow: '0 4px 8px -1px rgba(0, 0, 0, 0.42), 0 2px 3px rgba(0, 0, 0, 0.34)',
          zIndex: 1,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{
          top: `${metrics.deckStep * 2}px`,
          height: `${metrics.cardH}px`,
          borderRadius: `${metrics.radius}px`,
          background: '#4E4E4E',
          border: '1px solid #090909',
          zIndex: 2,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{
          top: `${metrics.deckStep}px`,
          height: `${metrics.cardH}px`,
          borderRadius: `${metrics.radius}px`,
          background: '#585858',
          border: '1px solid #020202',
          zIndex: 3,
        }}
      />

      {/* Main split-flap body */}
      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          borderRadius: `${metrics.radius}px`,
          border: '1px solid #020202',
          backgroundColor: '#1F1F1F',
          zIndex: 4,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Static Upper Half (shows upcoming/current char) */}
        <div
          className="absolute inset-x-0 top-0 h-1/2 overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, #4B4B4B 0%, #454545 20%, #3E3E3E 56%, #343434 95%, #2D2D2D 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(138, 138, 138, 0.78), inset 0 2px 0 rgba(87, 87, 87, 0.45), inset 1px 0 0 rgba(96, 96, 96, 0.52), inset -1px 0 0 rgba(96, 96, 96, 0.52)',
            zIndex: 1,
          }}
        >
          {!decorative && (
            <span
              className={`${scopeClass}-digit block w-full text-center font-bold tabular-nums`}
              style={{
                ...digitStyle,
                color: '#F2F2F2',
                transform: 'translateY(-1px)',
              }}
            >
              {currentChar}
            </span>
          )}
        </div>

        {/* Static Lower Half (holds previous char while flipping, then current char) */}
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, #323232 0%, #2E2E2E 8%, #272727 56%, #202020 96%, #1D1D1D 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(87, 87, 87, 0.92), inset 1px 0 0 rgba(76, 76, 76, 0.42), inset -1px 0 0 rgba(76, 76, 76, 0.42)',
            zIndex: 1,
          }}
        >
          {!decorative && (
            <span
              className={`${scopeClass}-digit block w-full text-center font-bold tabular-nums`}
              style={{
                ...digitStyle,
                color: '#E9E9E9',
                transform: `translateY(${-innerHalfH - 1}px)`,
              }}
            >
              {isFlipping ? previousChar : currentChar}
            </span>
          )}
          {/* Dynamic shadow cast by falling upper flap */}
          {isFlipping && !decorative && (
            <span
              key={`cast-${flipSeq}`}
              aria-hidden="true"
              className={`${scopeClass}-cast pointer-events-none absolute inset-0`}
            />
          )}
        </div>

        {/* Animated Upper Falling Flap (previous char folds down 0deg -> -90deg) */}
        {isFlipping && !decorative && (
          <div
            key={`top-${flipSeq}`}
            aria-hidden="true"
            className={`${scopeClass}-flip-top absolute inset-x-0 top-0 h-1/2 overflow-hidden`}
            style={{
              transformOrigin: '50% 100%',
              backfaceVisibility: 'hidden',
              background:
                'linear-gradient(180deg, #4B4B4B 0%, #454545 20%, #3E3E3E 56%, #343434 95%, #2D2D2D 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(138, 138, 138, 0.78), inset 0 2px 0 rgba(87, 87, 87, 0.45), inset 1px 0 0 rgba(96, 96, 96, 0.52), inset -1px 0 0 rgba(96, 96, 96, 0.52)',
              zIndex: 8,
            }}
          >
            <span
              className={`${scopeClass}-digit block w-full text-center font-bold tabular-nums`}
              style={{
                ...digitStyle,
                color: '#F2F2F2',
                transform: 'translateY(-1px)',
              }}
            >
              {previousChar}
            </span>
            <span
              className={`${scopeClass}-shade-top pointer-events-none absolute inset-0`}
            />
          </div>
        )}

        {/* Animated Lower Unfolding Flap (new char unfolds 90deg -> 0deg) */}
        {isFlipping && !decorative && (
          <div
            key={`bot-${flipSeq}`}
            aria-hidden="true"
            className={`${scopeClass}-flip-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden`}
            style={{
              transformOrigin: '50% 0%',
              backfaceVisibility: 'hidden',
              background:
                'linear-gradient(180deg, #323232 0%, #2E2E2E 8%, #272727 56%, #202020 96%, #1D1D1D 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(87, 87, 87, 0.92), inset 1px 0 0 rgba(76, 76, 76, 0.42), inset -1px 0 0 rgba(76, 76, 76, 0.42)',
              zIndex: 9,
            }}
          >
            <span
              className={`${scopeClass}-digit block w-full text-center font-bold tabular-nums`}
              style={{
                ...digitStyle,
                color: '#E9E9E9',
                transform: `translateY(${-innerHalfH - 1}px)`,
              }}
            >
              {currentChar}
            </span>
            <span
              className={`${scopeClass}-shade-bottom pointer-events-none absolute inset-0`}
            />
          </div>
        )}

        {/* Center horizontal split seam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0"
          style={{
            top: '50%',
            height: '2px',
            marginTop: '-1px',
            backgroundColor: '#000000',
            zIndex: 12,
          }}
        />
        {/* Crisp 1px top bevel highlight on lower flap edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0"
          style={{
            top: '50%',
            height: '1px',
            marginTop: '1px',
            backgroundColor: 'rgba(92, 92, 92, 0.85)',
            zIndex: 12,
          }}
        />

        {/* Recessed black hinge notches on inner left & right edges */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2"
          style={{
            width: `${metrics.notchW}px`,
            height: `${metrics.notchH}px`,
            backgroundColor: '#030303',
            borderRadius: '0 1px 1px 0',
            zIndex: 13,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2"
          style={{
            width: `${metrics.notchW}px`,
            height: `${metrics.notchH}px`,
            backgroundColor: '#030303',
            borderRadius: '1px 0 0 1px',
            zIndex: 13,
          }}
        />
      </div>

      {/* Protruding metallic cylindrical side hinges (left & right) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -translate-y-1/2"
        style={{
          left: `${-Math.round(metrics.hingeW / 2)}px`,
          width: `${metrics.hingeW}px`,
          height: `${metrics.hingeH}px`,
          borderRadius: `${metrics.hingeW}px`,
          background:
            'linear-gradient(180deg, #B5B5B5 0%, #EAEAEA 24%, #D2D2D2 48%, #9E9E9E 78%, #585858 100%)',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.55)',
          zIndex: 15,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -translate-y-1/2"
        style={{
          right: `${-Math.round(metrics.hingeW / 2)}px`,
          width: `${metrics.hingeW}px`,
          height: `${metrics.hingeH}px`,
          borderRadius: `${metrics.hingeW}px`,
          background:
            'linear-gradient(180deg, #B5B5B5 0%, #EAEAEA 24%, #D2D2D2 48%, #9E9E9E 78%, #585858 100%)',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.55)',
          zIndex: 15,
        }}
      />
    </div>
  );
}

export const SplitFlapDisplay = React.forwardRef<HTMLDivElement, SplitFlapDisplayProps>(
  function SplitFlapDisplay(
    {
      value,
      defaultValue = '37',
      onValueChange,
      digits = 2,
      mode = 'counter',
      size = 'md',
      autoPlay = false,
      intervalMs = 1200,
      flipDurationMs = 520,
      showHousing = true,
      showSideFlaps = true,
      interactive = true,
      charset = DEFAULT_CHARSET,
      ariaLabel = 'Split-flap display',
      className,
      style,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const scopeClass = `sf-${safeId}`;
    const noiseId = `sf-noise-${safeId}`;

    const safeDigits = Math.max(1, Math.min(8, Math.floor(digits)));
    const safeCharset = charset.length > 0 ? charset : DEFAULT_CHARSET;
    const isControlled = value !== undefined;

    const [internalValue, setInternalValue] = useState<string>(() =>
      mode === 'clock' && autoPlay
        ? getClockDigits(safeDigits)
        : normalizeValue(defaultValue, safeDigits)
    );

    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setReducedMotion(mq.matches);
      update();
      mq.addEventListener?.('change', update);
      return () => mq.removeEventListener?.('change', update);
    }, []);

    const displayString = useMemo(() => {
      if (isControlled) {
        return normalizeValue(value, safeDigits);
      }
      return normalizeValue(internalValue, safeDigits);
    }, [isControlled, value, internalValue, safeDigits]);

    const commitValue = useCallback(
      (next: string) => {
        const normalized = normalizeValue(next, safeDigits);
        if (!isControlled) {
          setInternalValue(normalized);
        }
        onValueChange?.(normalized);
      },
      [isControlled, onValueChange, safeDigits]
    );

    useEffect(() => {
      if (!isControlled && mode !== 'clock') {
        setInternalValue(normalizeValue(defaultValue, safeDigits));
      }
    }, [defaultValue, safeDigits, isControlled, mode]);

    useEffect(() => {
      if (!autoPlay || mode === 'static') return;

      const tickInterval = mode === 'clock' ? 1000 : Math.max(250, intervalMs);
      const id = setInterval(() => {
        if (mode === 'clock') {
          commitValue(getClockDigits(safeDigits));
          return;
        }
        const maxNum = Math.pow(10, safeDigits);
        const parsed = parseInt(displayString, 10);
        const base = Number.isNaN(parsed) ? 0 : parsed;
        const nextNum =
          mode === 'countdown' ? (base - 1 + maxNum) % maxNum : (base + 1) % maxNum;
        commitValue(String(nextNum).padStart(safeDigits, '0'));
      }, tickInterval);

      return () => clearInterval(id);
    }, [autoPlay, mode, intervalMs, safeDigits, displayString, commitValue]);

    const handleSlotStep = useCallback(
      (slotIndex: number, delta: number) => {
        if (mode === 'static' || !interactive) return;
        const chars = displayString.split('');
        const cur = chars[slotIndex] ?? safeCharset[0];
        const idx = safeCharset.indexOf(cur);
        const nextIdx =
          idx === -1
            ? 0
            : (idx + delta + safeCharset.length) % safeCharset.length;
        chars[slotIndex] = safeCharset[nextIdx];
        commitValue(chars.join(''));
      },
      [mode, interactive, displayString, safeCharset, commitValue]
    );

    const metrics = SIZE_CONFIG[size] ?? SIZE_CONFIG.md;
    const chars = displayString.split('');
    const isInteractive = interactive && mode !== 'static';

    const scopedCss = `
      .${scopeClass}-digit {
        font-family: "Helvetica Neue", "Inter", "Plus Jakarta Sans", Arial, sans-serif;
        letter-spacing: -0.04em;
        -webkit-font-smoothing: antialiased;
      }
      @keyframes ${scopeClass}-fold-top {
        0% { transform: rotateX(0deg); }
        100% { transform: rotateX(-90deg); }
      }
      @keyframes ${scopeClass}-unfold-bottom {
        0% { transform: rotateX(90deg); }
        100% { transform: rotateX(0deg); }
      }
      @keyframes ${scopeClass}-darken {
        0% { background-color: rgba(0, 0, 0, 0); }
        100% { background-color: rgba(0, 0, 0, 0.58); }
      }
      @keyframes ${scopeClass}-lighten {
        0% { background-color: rgba(0, 0, 0, 0.52); }
        100% { background-color: rgba(0, 0, 0, 0); }
      }
      @keyframes ${scopeClass}-cast-shadow {
        0% { background: linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0) 40%); }
        50% { background: linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.18) 65%, rgba(0,0,0,0) 100%); }
        100% { background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 100%); }
      }
      .${scopeClass}-flip-top {
        animation: ${scopeClass}-fold-top var(--sf-half-dur, 260ms) cubic-bezier(0.37, 0.01, 0.94, 0.35) forwards;
      }
      .${scopeClass}-flip-bottom {
        transform: rotateX(90deg);
        animation: ${scopeClass}-unfold-bottom var(--sf-half-dur, 260ms) cubic-bezier(0.15, 0.85, 0.45, 1) var(--sf-half-dur, 260ms) forwards;
      }
      .${scopeClass}-shade-top {
        animation: ${scopeClass}-darken var(--sf-half-dur, 260ms) ease-in forwards;
      }
      .${scopeClass}-shade-bottom {
        animation: ${scopeClass}-lighten var(--sf-half-dur, 260ms) ease-out var(--sf-half-dur, 260ms) forwards;
      }
      .${scopeClass}-cast {
        animation: ${scopeClass}-cast-shadow calc(var(--sf-half-dur, 260ms) * 2) linear forwards;
      }
      @media (prefers-reduced-motion: reduce) {
        .${scopeClass}-flip-top,
        .${scopeClass}-flip-bottom,
        .${scopeClass}-shade-top,
        .${scopeClass}-shade-bottom,
        .${scopeClass}-cast {
          animation: none !important;
        }
      }
    `;

    const primaryContentWidth =
      safeDigits * metrics.cardW + Math.max(0, safeDigits - 1) * metrics.gap;
    const housingWidth = primaryContentWidth + metrics.housingPadX * 2;
    const housingHeight = metrics.cardH + metrics.housingPadY * 2;

    return (
      <div
        ref={ref}
        role="group"
        aria-label={ariaLabel}
        className={cn(
          'relative inline-flex max-w-full items-center justify-center',
          showHousing && 'overflow-hidden rounded-xl shadow-sm ring-1 ring-black/10',
          className
        )}
        style={{
          ...(showHousing
            ? {
                width: `${housingWidth}px`,
                height: `${housingHeight}px`,
                background:
                  'linear-gradient(180deg, #B6B6B6 0%, #BEBEBE 14%, #B8B8B8 35%, #ADADAD 50%, #969696 74%, #868686 88%, #828282 100%)',
              }
            : {
                paddingBottom: `${metrics.deckStep * 3 + 4}px`,
              }),
          ...style,
        }}
        {...rest}
      >
        <style>{scopedCss}</style>

        {/* Fine-grain aluminum micro-texture when housing backdrop is enabled */}
        {showHousing && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09] mix-blend-overlay"
          >
            <filter id={noiseId}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.85"
                numOctaves="3"
                stitchTiles="stitch"
              />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${noiseId})`} />
          </svg>
        )}

        {/* Screen-reader live region announcing value updates */}
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {displayString}
        </span>

        {/* Flap row */}
        <div
          className="relative z-10 flex items-center justify-center"
          style={{ gap: `${metrics.gap}px` }}
        >
          {showHousing && showSideFlaps && (
            <SplitFlapCard
              char=" "
              slotIndex={-1}
              metrics={metrics}
              flipDurationMs={flipDurationMs}
              reducedMotion={true}
              interactive={false}
              decorative={true}
              scopeClass={scopeClass}
            />
          )}

          {chars.map((ch, idx) => (
            <SplitFlapCard
              key={idx}
              char={ch}
              slotIndex={idx}
              metrics={metrics}
              flipDurationMs={flipDurationMs}
              reducedMotion={reducedMotion}
              interactive={isInteractive}
              scopeClass={scopeClass}
              onStep={handleSlotStep}
            />
          ))}

          {showHousing && showSideFlaps && (
            <SplitFlapCard
              char=" "
              slotIndex={-2}
              metrics={metrics}
              flipDurationMs={flipDurationMs}
              reducedMotion={true}
              interactive={false}
              decorative={true}
              scopeClass={scopeClass}
            />
          )}
        </div>
      </div>
    );
  }
);

SplitFlapDisplay.displayName = 'SplitFlapDisplay';

export const component = SplitFlapDisplay;
export const Component = SplitFlapDisplay;
export default SplitFlapDisplay;