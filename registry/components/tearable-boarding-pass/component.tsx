'use client';

import * as React from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TearableBoardingPassProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Eyebrow label above the airport route */
  headerLabel?: string;
  /** Three-letter origin airport code */
  origin?: string;
  /** Three-letter destination airport code */
  destination?: string;
  /** Flight number value */
  flight?: string;
  /** Departure gate value */
  gate?: string;
  /** Boarding time value */
  boards?: string;
  /** Eyebrow label above the seat code */
  seatLabel?: string;
  /** Seat assignment displayed on the tear-off stub */
  seat?: string;
  /** Seed string used to deterministically generate the vector barcode */
  barcodeValue?: string;
  /** Controlled torn state of the stub */
  torn?: boolean;
  /** Initial uncontrolled torn state */
  defaultTorn?: boolean;
  /** Callback invoked when the stub is torn off or reattached */
  onTearChange?: (torn: boolean) => void;
  /** Horizontal pull distance in pixels required to sever the perforation */
  tearThreshold?: number;
  /** Milliseconds after release before the stub automatically reattaches (0 disables auto-reset) */
  autoResetDelay?: number;
  /** Plays a subtle synthesized paper-tear sound via Web Audio API when severed */
  enableSound?: boolean;
  /** Disables drag and keyboard tear interactions */
  disabled?: boolean;
}

const CARD_WIDTH = 368;
const CARD_HEIGHT = 204;
const LEFT_WIDTH = 262;
const STUB_WIDTH = CARD_WIDTH - LEFT_WIDTH; // 106px (~28.8% stub ratio)
const CORNER_RADIUS = 22;
const PERF_COUNT = 19;
const PERF_INSET_Y = 9;
const NOTCH_RADIUS = 2.6;

/**
 * Generates deterministic vertical barcode bar specs from an arbitrary string.
 */
function generateBarcodeBars(seed: string): Array<{ x: number; w: number }> {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  const totalWidth = 60;

  // Left guard bars
  bars.push({ x: cursor, w: 1.8 });
  cursor += 3.2;
  bars.push({ x: cursor, w: 1.2 });
  cursor += 2.8;

  let step = 0;
  while (cursor < totalWidth - 6 && step < 40) {
    hash = Math.imul(hash ^ (step + 13), 1664525) + 1013904223;
    const widthChoice = Math.abs(hash) % 4;
    const barW =
      widthChoice === 0 ? 1.1 : widthChoice === 1 ? 1.8 : widthChoice === 2 ? 2.6 : 1.3;
    const gapW = Math.abs(hash >> 4) % 3 === 0 ? 1.5 : 2.1;

    if (cursor + barW <= totalWidth - 5) {
      bars.push({ x: Number(cursor.toFixed(2)), w: barW });
    }
    cursor += barW + gapW;
    step += 1;
  }

  // Right guard bars
  bars.push({ x: totalWidth - 4.2, w: 1.2 });
  bars.push({ x: totalWidth - 1.8, w: 1.8 });

  return bars;
}

/**
 * Builds an SVG path for the left main boarding pass with a scalloped right tear edge.
 */
function buildLeftSerratedPath(
  width: number,
  height: number,
  radius: number,
  notches: number,
  insetY: number,
  notchR: number
): string {
  const usable = height - insetY * 2;
  const step = usable / (notches - 1);
  const parts: string[] = [`M ${radius} 0`, `L ${width} 0`];

  for (let i = 0; i < notches; i += 1) {
    const cy = insetY + i * step;
    const yStart = Math.max(0, cy - notchR);
    const yEnd = Math.min(height, cy + notchR);
    parts.push(`L ${width} ${yStart.toFixed(2)}`);
    parts.push(`A ${notchR} ${notchR} 0 0 0 ${width} ${yEnd.toFixed(2)}`);
  }

  parts.push(
    `L ${width} ${height}`,
    `L ${radius} ${height}`,
    `A ${radius} ${radius} 0 0 1 0 ${height - radius}`,
    `L 0 ${radius}`,
    `A ${radius} ${radius} 0 0 1 ${radius} 0`,
    'Z'
  );

  return parts.join(' ');
}

/**
 * Builds an SVG path for the right tear-off stub with a matching scalloped left tear edge.
 */
function buildStubSerratedPath(
  width: number,
  height: number,
  radius: number,
  notches: number,
  insetY: number,
  notchR: number
): string {
  const usable = height - insetY * 2;
  const step = usable / (notches - 1);
  const parts: string[] = [
    'M 0 0',
    `L ${width - radius} 0`,
    `A ${radius} ${radius} 0 0 1 ${width} ${radius}`,
    `L ${width} ${height - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width - radius} ${height}`,
    `L 0 ${height}`,
  ];

  for (let i = notches - 1; i >= 0; i -= 1) {
    const cy = insetY + i * step;
    const yBottom = Math.min(height, cy + notchR);
    const yTop = Math.max(0, cy - notchR);
    parts.push(`L 0 ${yBottom.toFixed(2)}`);
    parts.push(`A ${notchR} ${notchR} 0 0 0 0 ${yTop.toFixed(2)}`);
  }

  parts.push('L 0 0', 'Z');
  return parts.join(' ');
}

/**
 * Synthesizes a short, realistic tactile paper-tear sound using Web Audio API.
 */
function playPaperTearSound(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  intensity: 'tick' | 'rip'
) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const duration = intensity === 'rip' ? 0.19 : 0.032;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i += 1) {
      const t = i / sampleCount;
      const envelope =
        intensity === 'rip'
          ? Math.pow(Math.sin(t * Math.PI), 0.7) * (1 - t * 0.45)
          : (1 - t) * (1 - t);
      const grain = Math.sin(i * 0.28) * 0.25 + 0.75;
      data[i] =
        (Math.random() * 2 - 1) * envelope * grain * (intensity === 'rip' ? 0.28 : 0.08);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(intensity === 'rip' ? 2400 : 3200, ctx.currentTime);
    if (intensity === 'rip') {
      filter.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + duration);
    }
    filter.Q.setValueAtTime(intensity === 'rip' ? 1.1 : 2.2, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(intensity === 'rip' ? 0.55 : 0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

const LEFT_PATH = buildLeftSerratedPath(
  LEFT_WIDTH,
  CARD_HEIGHT,
  CORNER_RADIUS,
  PERF_COUNT,
  PERF_INSET_Y,
  NOTCH_RADIUS
);
const STUB_PATH = buildStubSerratedPath(
  STUB_WIDTH,
  CARD_HEIGHT,
  CORNER_RADIUS,
  PERF_COUNT,
  PERF_INSET_Y,
  NOTCH_RADIUS
);

const PERF_DOT_YS = Array.from({ length: PERF_COUNT }, (_, idx) => {
  const usable = CARD_HEIGHT - PERF_INSET_Y * 2;
  return PERF_INSET_Y + (idx * usable) / (PERF_COUNT - 1);
});

export const TearableBoardingPass = React.forwardRef<
  HTMLDivElement,
  TearableBoardingPassProps
>(function TearableBoardingPass(
  {
    headerLabel = 'BOARDING PASS',
    origin = 'BCN',
    destination = 'TYO',
    flight = 'BN 204',
    gate = '12',
    boards = '09:40',
    seatLabel = 'SEAT',
    seat = '3A',
    barcodeValue = 'BN204-3A-BCNTYO',
    torn,
    defaultTorn = false,
    onTearChange,
    tearThreshold = 64,
    autoResetDelay = 900,
    enableSound = true,
    disabled = false,
    className,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = React.useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const leftClipId = `tbp-left-${safeId}`;
  const stubClipId = `tbp-stub-${safeId}`;

  const isControlled = typeof torn === 'boolean';
  const [internalTorn, setInternalTorn] = React.useState<boolean>(defaultTorn);
  const isTorn = isControlled ? torn : internalTorn;

  // Visual phase: 'intact' | 'dragging' | 'detached' | 'dropped' | 'reattaching'
  const [phase, setPhase] = React.useState<
    'intact' | 'dragging' | 'detached' | 'dropped' | 'reattaching'
  >(isTorn ? 'dropped' : 'intact');
  const [tearProgress, setTearProgress] = React.useState<number>(isTorn ? 1 : 0);
  const [announcement, setAnnouncement] = React.useState<string>('');

  const stubX = useMotionValue(0);
  const stubY = useMotionValue(0);
  const stubRotate = useMotionValue(0);
  const stubOpacity = useMotionValue(isTorn ? 0 : 1);

  const shadowAlpha = useTransform(stubX, [0, 80], [0.06, 0.16]);
  const stubFilter = useTransform(
    shadowAlpha,
    (alpha) =>
      `drop-shadow(0 12px 24px rgba(0, 0, 0, ${alpha.toFixed(3)})) drop-shadow(0 2px 6px rgba(0, 0, 0, ${(alpha * 0.55).toFixed(3)}))`
  );

  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const resetTimerRef = React.useRef<number | null>(null);
  const dragStateRef = React.useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    detachedDuringDrag: boolean;
    lastTickStep: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    detachedDuringDrag: false,
    lastTickStep: 0,
  });

  const barcodeBars = React.useMemo(
    () => generateBarcodeBars(barcodeValue),
    [barcodeValue]
  );

  const clearResetTimer = React.useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const setTornState = React.useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalTorn(next);
      }
      onTearChange?.(next);
    },
    [isControlled, onTearChange]
  );

  const reattachStub = React.useCallback(() => {
    clearResetTimer();
    setTornState(false);
    setPhase('reattaching');
    setAnnouncement('Boarding pass stub reattached');

    if (prefersReducedMotion) {
      stubX.set(0);
      stubY.set(0);
      stubRotate.set(0);
      stubOpacity.set(1);
      setTearProgress(0);
      setPhase('intact');
      return;
    }

    stubX.set(14);
    stubY.set(0);
    stubRotate.set(0);
    stubOpacity.set(0);

    void animate(stubOpacity, 1, { duration: 0.28, ease: [0.22, 1, 0.36, 1] });
    void animate(stubX, 0, {
      duration: 0.32,
      ease: [0.22, 1, 0.36, 1],
      onComplete: () => {
        setTearProgress(0);
        setPhase('intact');
      },
    });
  }, [clearResetTimer, prefersReducedMotion, setTornState, stubOpacity, stubRotate, stubX, stubY]);

  const scheduleAutoReset = React.useCallback(() => {
    clearResetTimer();
    if (autoResetDelay > 0 && !isControlled) {
      resetTimerRef.current = window.setTimeout(() => {
        reattachStub();
      }, autoResetDelay);
    }
  }, [autoResetDelay, clearResetTimer, isControlled, reattachStub]);

  const dropDetachedStub = React.useCallback(
    (vx: number) => {
      setPhase('dropped');

      if (prefersReducedMotion) {
        stubOpacity.set(0);
        scheduleAutoReset();
        return;
      }

      const currentX = stubX.get();
      const currentY = stubY.get();
      const currentRot = stubRotate.get();

      void animate(stubX, currentX + Math.max(-40, Math.min(80, vx * 120)), {
        duration: 0.38,
        ease: [0.25, 0.1, 0.25, 1],
      });
      void animate(stubY, currentY + 185, {
        duration: 0.38,
        ease: [0.36, 0, 0.66, 0],
      });
      void animate(stubRotate, currentRot + (vx >= 0 ? 18 : -14), {
        duration: 0.38,
        ease: [0.32, 0, 0.67, 0],
      });
      void animate(stubOpacity, 0, {
        duration: 0.32,
        ease: [0.32, 0, 0.67, 0],
        onComplete: () => {
          scheduleAutoReset();
        },
      });
    },
    [prefersReducedMotion, scheduleAutoReset, stubOpacity, stubRotate, stubX, stubY]
  );

  // Sync when controlled `torn` prop changes externally
  React.useEffect(() => {
    if (!isControlled) return;
    if (torn && phase === 'intact') {
      setTearProgress(1);
      dropDetachedStub(0.25);
    } else if (!torn && (phase === 'dropped' || phase === 'detached')) {
      reattachStub();
    }
  }, [dropDetachedStub, isControlled, phase, reattachStub, torn]);

  React.useEffect(() => {
    return () => {
      clearResetTimer();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [clearResetTimer]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || phase === 'dropped' || phase === 'reattaching') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.currentTarget.setPointerCapture(e.pointerId);
    clearResetTimer();

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      detachedDuringDrag: phase === 'detached',
      lastTickStep: 0,
    };

    if (phase === 'intact') {
      setPhase('dragging');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    const vx = (e.clientX - drag.lastX) / dt;
    drag.velocityX = drag.velocityX * 0.55 + vx * 0.45;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.detachedDuringDrag) {
      const pull = Math.max(0, dx * 0.92 + Math.max(0, dy) * 0.35);
      const safeThreshold = Math.max(24, tearThreshold);
      const progress = Math.min(1, pull / safeThreshold);
      setTearProgress(progress);

      // Subtle tactile fiber ticks during progressive tear
      const tickStep = Math.floor(progress * 5);
      if (tickStep > drag.lastTickStep && progress < 1) {
        drag.lastTickStep = tickStep;
        if (enableSound) {
          playPaperTearSound(audioCtxRef, 'tick');
        }
      }

      if (progress >= 1) {
        drag.detachedDuringDrag = true;
        setPhase('detached');
        setTornState(true);
        setAnnouncement(`Seat ${seat} boarding pass stub torn off`);
        if (enableSound) {
          playPaperTearSound(audioCtxRef, 'rip');
        }
        stubX.set(dx);
        stubY.set(dy);
        stubRotate.set(Math.max(-22, Math.min(30, 18 + drag.velocityX * 14)));
        return;
      }

      // Pivoting tear motion while still attached at the bottom hinge
      stubX.set(Math.max(-4, dx * 0.44));
      stubY.set(dy * 0.28 + progress * 7);
      const hingeTilt = progress * 22 + Math.max(-5, Math.min(8, dy * 0.05));
      stubRotate.set(hingeTilt);
    } else {
      // Free 2D flight while pointer remains pressed after detachment
      stubX.set(dx);
      stubY.set(dy);
      const flightTilt = Math.max(-28, Math.min(34, 16 + drag.velocityX * 18 + dy * 0.04));
      stubRotate.set(flightTilt);
    }
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    drag.active = false;
    drag.pointerId = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (drag.detachedDuringDrag) {
      dropDetachedStub(drag.velocityX);
    } else {
      // Elastic spring-back when released before tear threshold
      setTearProgress(0);
      setPhase('intact');
      if (prefersReducedMotion) {
        stubX.set(0);
        stubY.set(0);
        stubRotate.set(0);
      } else {
        void animate(stubX, 0, { type: 'spring', stiffness: 420, damping: 30, mass: 0.85 });
        void animate(stubY, 0, { type: 'spring', stiffness: 420, damping: 30, mass: 0.85 });
        void animate(stubRotate, 0, { type: 'spring', stiffness: 420, damping: 30, mass: 0.85 });
      }
    }
  };

  const handleStubKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (phase === 'intact') {
        setTearProgress(1);
        setTornState(true);
        setAnnouncement(`Seat ${seat} boarding pass stub torn off`);
        if (enableSound) {
          playPaperTearSound(audioCtxRef, 'rip');
        }
        if (prefersReducedMotion) {
          stubOpacity.set(0);
          setPhase('dropped');
          scheduleAutoReset();
        } else {
          setPhase('detached');
          void animate(stubX, 44, { duration: 0.16, ease: [0.22, 1, 0.36, 1] });
          void animate(stubRotate, 20, {
            duration: 0.16,
            ease: [0.22, 1, 0.36, 1],
            onComplete: () => {
              dropDetachedStub(0.35);
            },
          });
        }
      }
    }
  };

  const handleMainPassClick = () => {
    if (disabled) return;
    if (phase === 'dropped') {
      reattachStub();
    }
  };

  const handleMainPassKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if ((e.key === 'Enter' || e.key === ' ') && phase === 'dropped') {
      e.preventDefault();
      reattachStub();
    }
  };

  const showSerratedEdge = phase !== 'intact' || tearProgress > 0.02;
  const tornDotCount = Math.floor(tearProgress * PERF_COUNT);

  return (
    <div
      ref={ref}
      className={cn(
        'relative inline-flex select-none items-center justify-center font-sans antialiased',
        'origin-center scale-90 sm:scale-100',
        className
      )}
      {...rest}
    >
      {/* Hidden SVG clip paths for crisp serrated perforation edges */}
      <svg
        width={0}
        height={0}
        aria-hidden="true"
        className="pointer-events-none absolute overflow-hidden"
      >
        <defs>
          <clipPath id={leftClipId} clipPathUnits="userSpaceOnUse">
            <path d={LEFT_PATH} />
          </clipPath>
          <clipPath id={stubClipId} clipPathUnits="userSpaceOnUse">
            <path d={STUB_PATH} />
          </clipPath>
        </defs>
      </svg>

      {/* Screen-reader live region for tear / reattach updates */}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>

      {/* Boarding pass composite frame */}
      <div
        className="relative flex items-stretch"
        style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
      >
        {/* LEFT MAIN BOARDING PASS */}
        <div
          role={phase === 'dropped' ? 'button' : undefined}
          tabIndex={phase === 'dropped' && !disabled ? 0 : undefined}
          aria-label={
            phase === 'dropped'
              ? `Reattach seat ${seat} stub to boarding pass ${origin} to ${destination}`
              : undefined
          }
          onClick={handleMainPassClick}
          onKeyDown={handleMainPassKeyDown}
          className={cn(
            'relative z-10 flex shrink-0 flex-col justify-between bg-card text-card-foreground outline-none',
            'dark:bg-card dark:text-card-foreground dark:ring-1 dark:ring-inset dark:ring-border',
            'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            phase === 'dropped' && !disabled && 'cursor-pointer'
          )}
          style={{
            width: LEFT_WIDTH,
            height: CARD_HEIGHT,
            borderTopLeftRadius: CORNER_RADIUS,
            borderBottomLeftRadius: CORNER_RADIUS,
            clipPath: showSerratedEdge ? `url(#${leftClipId})` : undefined,
            filter:
              'drop-shadow(0 10px 24px rgba(0, 0, 0, 0.06)) drop-shadow(0 2px 5px rgba(0, 0, 0, 0.04))',
          }}
        >
          {/* Inner content padding matching measured reference geometry */}
          <div className="flex h-full flex-col justify-between px-7 py-6">
            {/* Top block: eyebrow + route */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground dark:text-muted-foreground">
                {headerLabel}
              </span>

              <div className="flex items-center gap-3">
                <span className="text-3xl font-medium leading-none tracking-tight text-card-foreground dark:text-card-foreground">
                  {origin}
                </span>
                <svg
                  width="18"
                  height="14"
                  viewBox="0 0 18 14"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0 text-muted-foreground opacity-60"
                >
                  <path
                    d="M1 7H16.25M16.25 7L11.5 2.25M16.25 7L11.5 11.75"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="text-3xl font-medium leading-none tracking-tight text-card-foreground dark:text-card-foreground">
                  {destination}
                </span>
              </div>
            </div>

            {/* Bottom block: Flight / Gate / Boards */}
            <div className="flex items-end gap-6">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-normal leading-none text-muted-foreground">
                  Flight
                </span>
                <span className="text-sm font-medium leading-none tabular-nums text-card-foreground">
                  {flight}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-normal leading-none text-muted-foreground">
                  Gate
                </span>
                <span className="text-sm font-medium leading-none tabular-nums text-card-foreground">
                  {gate}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-normal leading-none text-muted-foreground">
                  Boards
                </span>
                <span className="text-sm font-medium leading-none tabular-nums text-card-foreground">
                  {boards}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Perforation seam dots layered above the intact join; peel away top-to-bottom */}
        <svg
          width={8}
          height={CARD_HEIGHT}
          viewBox={`0 0 8 ${CARD_HEIGHT}`}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 z-30 text-muted-foreground"
          style={{ left: LEFT_WIDTH - 4 }}
        >
          {PERF_DOT_YS.map((cy, idx) => {
            const isTornDot = phase === 'dropped' || phase === 'detached' || idx < tornDotCount;
            return (
              <circle
                key={idx}
                cx={4}
                cy={cy}
                r={1.75}
                fill="currentColor"
                fillOpacity={isTornDot ? 0 : 0.42}
              />
            );
          })}
        </svg>

        {/* RIGHT TEAR-OFF STUB */}
        <motion.div
          role="button"
          tabIndex={disabled || phase === 'dropped' ? -1 : 0}
          aria-label={`Tear off ${seatLabel.toLowerCase()} ${seat} stub`}
          aria-pressed={isTorn}
          aria-disabled={disabled || undefined}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={finishPointerDrag}
          onKeyDown={handleStubKeyDown}
          className={cn(
            'relative z-20 flex shrink-0 touch-none flex-col items-center justify-between bg-card text-card-foreground outline-none',
            'dark:bg-card dark:text-card-foreground dark:ring-1 dark:ring-inset dark:ring-border',
            'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            !disabled && phase === 'intact' && 'cursor-grab',
            !disabled && (phase === 'dragging' || phase === 'detached') && 'cursor-grabbing',
            (disabled || phase === 'dropped') && 'pointer-events-none'
          )}
          style={{
            width: STUB_WIDTH,
            height: CARD_HEIGHT,
            borderTopRightRadius: CORNER_RADIUS,
            borderBottomRightRadius: CORNER_RADIUS,
            clipPath: showSerratedEdge ? `url(#${stubClipId})` : undefined,
            transformOrigin: phase === 'detached' ? '50% 50%' : '0% 94%',
            x: stubX,
            y: stubY,
            rotate: stubRotate,
            opacity: stubOpacity,
            filter: stubFilter,
          }}
        >
          <div className="flex h-full w-full flex-col items-center justify-between px-4 py-6">
            {/* Top block: SEAT + 3A */}
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                {seatLabel}
              </span>
              <span className="text-3xl font-medium leading-none tracking-tight tabular-nums text-card-foreground">
                {seat}
              </span>
            </div>

            {/* Bottom block: High-contrast vector barcode */}
            <svg
              width="60"
              height="44"
              viewBox="0 0 60 44"
              aria-hidden="true"
              className="shrink-0 text-card-foreground"
            >
              {barcodeBars.map((bar, idx) => (
                <rect
                  key={idx}
                  x={bar.x}
                  y={0}
                  width={bar.w}
                  height={44}
                  fill="currentColor"
                />
              ))}
            </svg>
          </div>
        </motion.div>
      </div>
    </div>
  );
});

TearableBoardingPass.displayName = 'TearableBoardingPass';

export { TearableBoardingPass as component, TearableBoardingPass as Component };
export default TearableBoardingPass;