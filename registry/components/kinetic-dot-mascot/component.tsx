'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export type MascotPhase = 'ring' | 'morph' | 'stand' | 'wave' | 'crouch' | 'leap' | 'hold';
export type MascotPose = 'sequence' | 'ring' | 'stand' | 'wave' | 'crouch' | 'leap';
export type MascotTheme = 'auto' | 'light' | 'dark';

export interface KineticDotMascotProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Rendered width and height of the 10-dot SVG mark in pixels. */
  size?: number;
  /** Playback speed multiplier for the full choreographed sequence. */
  speed?: number;
  /** Whether the full 8-second sequence loops continuously. */
  loop?: boolean;
  /** Controlled play/pause state when pose is "sequence". */
  playing?: boolean;
  /** Play the full sequence or hold/spring-morph to a specific iconic pose. */
  pose?: MascotPose;
  /** Dot radius in 160x160 SVG viewBox units (calibrated optical match: 7.75). */
  dotRadius?: number;
  /** Render the soft pastel atmospheric backdrop frame from the reference. */
  showBackdrop?: boolean;
  /** Allow clicking or pressing Enter/Space to replay the sequence from t=0. */
  replayOnClick?: boolean;
  /** Color theme mode ("auto" follows system/shadcn dark mode). */
  theme?: MascotTheme;
  /** Accessible label describing the animated brand mark. */
  label?: string;
  /** Optional callback fired whenever the active choreography phase changes. */
  onPhaseChange?: (phase: MascotPhase) => void;
}

type Point2D = readonly [number, number];

interface Keyframe {
  readonly t: number;
  readonly pts: readonly Point2D[];
}

const VIEWBOX_SIZE = 160;
const RING_CENTER_X = 79.6;
const RING_CENTER_Y = 82.0;
const RING_RADIUS = 53.2;
const RING_END_TIME = 1.467;
const SEQUENCE_DURATION = 8.0;
const LOOP_FADE_START = 7.55;

// Exact angles (deg) at t = 1.467s (F45) so Phase 1 orbit joins Phase 2 with 0.0px seam
const RING_BASE_ANGLES_DEG: readonly number[] = [
  -177.52, -141.41, -105.47, -69.49, -33.51, 2.59, 38.34, 74.5, 110.58, 146.64,
];

// Fade-in order: Dot 4 appears first (~10 o'clock), proceeding counter-clockwise while ring orbits clockwise
const RING_FADE_ORDER: readonly number[] = [4, 3, 2, 1, 0, 9, 8, 7, 6, 5];

// Measured 10-dot keyframes extracted from 240-frame 30fps forensic tracking (mean error < 0.4px)
// Dot indices: 0=LHand, 1=LShoulder, 2=Head, 3=RShoulder, 4=RHand, 5=RHip, 6=RFoot, 7=Chest, 8=LFoot, 9=LHip
const KEYFRAMES: readonly Keyframe[] = [
  { t: 1.467, pts: [[26.4, 79.7], [38.0, 48.8], [65.4, 30.7], [98.3, 32.0], [124.0, 52.6], [132.7, 84.4], [121.2, 114.9], [93.8, 133.2], [60.9, 131.8], [35.1, 111.3]] },
  { t: 1.567, pts: [[27.2, 77.1], [39.9, 47.0], [68.3, 30.0], [101.0, 33.8], [125.2, 55.8], [131.5, 87.5], [118.8, 117.7], [90.4, 131.5], [58.8, 130.9], [34.7, 108.6]] },
  { t: 1.700, pts: [[31.7, 78.6], [43.0, 48.7], [71.4, 29.3], [104.2, 39.5], [124.4, 64.0], [121.0, 91.5], [112.5, 123.7], [84.0, 110.5], [60.5, 131.7], [43.0, 103.7]] },
  { t: 1.833, pts: [[36.9, 82.5], [45.2, 52.2], [74.1, 29.0], [106.7, 46.2], [121.3, 73.4], [107.5, 94.0], [104.9, 129.5], [79.9, 82.2], [64.0, 133.7], [54.7, 99.8]] },
  { t: 1.967, pts: [[39.7, 84.6], [46.8, 54.0], [76.0, 28.9], [108.0, 50.4], [119.5, 78.9], [99.7, 95.0], [99.5, 132.8], [78.7, 65.9], [65.4, 134.9], [61.4, 97.8]] },
  { t: 2.133, pts: [[40.8, 85.1], [47.9, 54.4], [77.8, 28.9], [109.2, 52.9], [118.5, 82.1], [95.6, 95.7], [96.2, 134.6], [78.9, 57.9], [65.1, 135.3], [64.6, 97.0]] },
  { t: 2.300, pts: [[41.0, 84.2], [48.1, 54.2], [78.8, 29.0], [109.9, 53.4], [118.3, 83.3], [94.7, 96.0], [95.1, 134.8], [79.2, 57.5], [64.6, 135.1], [64.5, 96.2]] },
  { t: 2.500, pts: [[40.9, 83.9], [48.4, 54.0], [79.4, 29.0], [110.2, 53.8], [118.3, 83.8], [94.6, 96.1], [94.7, 134.9], [79.5, 57.5], [64.0, 135.0], [64.2, 96.2]] },
  { t: 2.633, pts: [[40.8, 83.9], [48.4, 54.0], [79.3, 29.0], [110.1, 53.8], [119.3, 83.5], [94.6, 96.2], [94.6, 134.9], [79.4, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 2.767, pts: [[40.5, 84.8], [48.0, 54.8], [78.0, 29.0], [109.2, 52.2], [135.8, 68.2], [94.6, 96.2], [94.6, 134.9], [79.0, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 2.900, pts: [[39.9, 86.1], [46.9, 56.0], [75.8, 29.1], [107.8, 50.1], [132.9, 32.0], [94.6, 96.2], [94.6, 134.9], [78.1, 57.6], [63.9, 134.9], [64.2, 96.2]] },
  { t: 3.000, pts: [[39.7, 87.0], [46.3, 56.9], [74.2, 29.3], [106.8, 48.8], [112.9, 18.4], [94.6, 96.2], [94.6, 134.9], [77.8, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 3.133, pts: [[39.5, 87.3], [46.1, 57.2], [73.8, 29.2], [106.4, 48.3], [102.9, 17.4], [94.6, 96.2], [94.6, 134.9], [77.3, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 3.300, pts: [[39.7, 84.9], [47.7, 55.0], [77.4, 29.0], [108.8, 51.8], [118.5, 22.6], [94.6, 96.2], [94.6, 134.9], [79.0, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 3.467, pts: [[39.9, 83.7], [48.4, 54.0], [79.4, 29.0], [109.9, 53.7], [129.0, 29.5], [94.6, 96.2], [94.6, 134.9], [79.5, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 3.633, pts: [[39.3, 85.1], [47.4, 55.1], [76.9, 29.0], [108.2, 50.8], [116.9, 21.2], [94.6, 96.2], [94.6, 134.9], [78.7, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 3.800, pts: [[39.3, 86.0], [47.0, 56.0], [75.4, 29.2], [107.3, 49.2], [106.6, 18.2], [94.6, 96.2], [94.6, 134.9], [78.2, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 3.967, pts: [[39.6, 84.3], [48.0, 54.7], [78.2, 29.0], [109.2, 52.0], [120.2, 23.5], [94.6, 96.2], [94.6, 134.9], [79.0, 57.5], [63.9, 134.9], [64.2, 96.2]] },
  { t: 4.133, pts: [[39.8, 83.5], [48.5, 54.0], [79.7, 29.0], [110.0, 53.8], [130.1, 30.4], [94.6, 96.2], [94.6, 134.9], [79.6, 57.5], [64.0, 135.0], [64.2, 96.1]] },
  { t: 4.267, pts: [[39.8, 83.5], [48.5, 54.0], [79.7, 29.0], [110.2, 53.1], [135.9, 36.2], [94.6, 96.2], [94.6, 134.9], [79.6, 57.5], [64.0, 135.0], [64.2, 96.1]] },
  { t: 4.400, pts: [[39.7, 84.1], [48.6, 54.8], [79.7, 30.0], [110.2, 53.7], [140.9, 53.0], [94.6, 96.3], [94.6, 134.9], [79.6, 58.2], [64.0, 135.0], [64.2, 96.4]] },
  { t: 4.533, pts: [[40.6, 95.5], [49.7, 69.3], [79.6, 46.8], [108.9, 68.4], [133.0, 84.5], [94.9, 101.9], [94.5, 134.9], [79.6, 73.0], [64.0, 135.0], [64.1, 102.8]] },
  { t: 4.667, pts: [[41.9, 110.8], [51.0, 88.7], [79.6, 69.0], [107.7, 87.8], [121.2, 110.3], [95.3, 109.9], [94.5, 134.9], [79.6, 92.3], [64.0, 135.0], [63.9, 111.1]] },
  { t: 4.800, pts: [[42.4, 115.9], [51.6, 95.2], [79.6, 76.4], [107.2, 94.2], [117.7, 116.8], [95.5, 114.6], [94.5, 134.9], [79.6, 98.8], [64.0, 134.9], [63.9, 114.9]] },
  { t: 4.967, pts: [[42.4, 115.9], [51.6, 95.2], [79.6, 76.4], [107.2, 94.2], [117.7, 116.8], [95.5, 114.6], [94.5, 134.9], [79.6, 98.8], [64.0, 134.9], [63.9, 114.9]] },
  { t: 5.000, pts: [[42.1, 115.4], [51.7, 94.9], [78.3, 74.4], [107.0, 93.4], [122.5, 113.1], [95.4, 113.1], [94.5, 134.9], [79.7, 98.3], [64.0, 135.0], [63.9, 113.3]] },
  { t: 5.033, pts: [[41.1, 113.4], [52.0, 93.4], [76.3, 70.1], [105.9, 90.0], [130.9, 87.8], [95.4, 111.7], [94.5, 134.9], [80.1, 96.8], [63.9, 134.9], [63.9, 111.8]] },
  { t: 5.067, pts: [[38.8, 108.1], [53.2, 89.5], [75.0, 63.8], [103.4, 81.6], [123.3, 66.5], [96.9, 109.8], [94.5, 134.9], [81.2, 92.8], [63.9, 134.8], [64.5, 111.0]] },
  { t: 5.100, pts: [[37.0, 95.9], [55.9, 80.7], [75.6, 53.0], [102.1, 67.9], [117.0, 47.8], [100.7, 104.8], [94.5, 135.1], [83.8, 83.4], [63.9, 134.8], [66.1, 109.3]] },
  { t: 5.133, pts: [[36.8, 83.4], [58.9, 71.7], [77.0, 42.3], [102.3, 55.7], [114.2, 33.2], [107.7, 96.0], [96.8, 131.6], [86.8, 74.0], [63.9, 134.8], [69.3, 105.8]] },
  { t: 5.167, pts: [[36.8, 75.9], [60.8, 66.9], [77.7, 36.4], [102.4, 48.5], [113.0, 24.7], [112.8, 89.5], [100.3, 125.7], [88.6, 69.0], [64.0, 133.6], [72.1, 102.7]] },
  { t: 5.300, pts: [[37.4, 65.0], [64.0, 62.4], [78.0, 28.7], [102.0, 38.7], [112.6, 13.7], [120.1, 80.8], [106.0, 117.0], [91.4, 62.9], [64.2, 131.5], [76.3, 98.5]] },
  { t: 5.467, pts: [[37.1, 63.4], [64.2, 63.1], [77.4, 29.0], [101.5, 38.0], [112.1, 13.0], [121.4, 79.9], [108.1, 114.1], [91.5, 63.0], [64.2, 131.3], [77.4, 98.0]] },
  { t: 5.767, pts: [[37.1, 63.7], [64.0, 63.5], [77.2, 29.4], [101.5, 38.4], [112.0, 13.4], [121.3, 80.2], [108.2, 114.2], [91.5, 63.4], [64.2, 131.8], [77.4, 98.5]] },
];

const POSE_TIME_MAP: Record<Exclude<MascotPose, 'sequence'>, number> = {
  ring: 1.467,
  stand: 2.5,
  wave: 3.133,
  crouch: 4.88,
  leap: 5.767,
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(v: number): number {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
}

function getPhaseForTime(t: number): MascotPhase {
  if (t < 1.5) return 'ring';
  if (t < 2.45) return 'morph';
  if (t < 2.65) return 'stand';
  if (t < 4.35) return 'wave';
  if (t < 5.0) return 'crouch';
  if (t < 5.75) return 'leap';
  return 'hold';
}

interface SampledDot {
  x: number;
  y: number;
  opacity: number;
}

function sampleTimeline(t: number, loopFade: boolean, out: SampledDot[]): void {
  const time = Math.max(0, Math.min(SEQUENCE_DURATION, t));

  const tailFade =
    loopFade && time > LOOP_FADE_START
      ? 1 - smoothstep((time - LOOP_FADE_START) / (SEQUENCE_DURATION - LOOP_FADE_START))
      : 1;

  if (time <= RING_END_TIME) {
    const p = clamp01(time / RING_END_TIME);
    const easedOrbit = 1 - Math.pow(1 - p, 1.85);
    const orbitOffsetDeg = -168 * (1 - easedOrbit);

    for (let i = 0; i < 10; i++) {
      const angRad = ((RING_BASE_ANGLES_DEG[i] + orbitOffsetDeg) * Math.PI) / 180;
      const orderIdx = RING_FADE_ORDER[i];
      const appearStart = 0.06 + orderIdx * 0.132;
      const appearDur = 0.26;
      const alpha = smoothstep((time - appearStart) / appearDur);

      out[i].x = RING_CENTER_X + RING_RADIUS * Math.cos(angRad);
      out[i].y = RING_CENTER_Y + RING_RADIUS * Math.sin(angRad);
      out[i].opacity = alpha * tailFade;
    }
    return;
  }

  const lastKf = KEYFRAMES[KEYFRAMES.length - 1];
  if (time >= lastKf.t) {
    for (let i = 0; i < 10; i++) {
      out[i].x = lastKf.pts[i][0];
      out[i].y = lastKf.pts[i][1];
      out[i].opacity = tailFade;
    }
    return;
  }

  let seg = 0;
  for (let k = 0; k < KEYFRAMES.length - 1; k++) {
    if (time >= KEYFRAMES[k].t && time <= KEYFRAMES[k + 1].t) {
      seg = k;
      break;
    }
  }

  const k0 = KEYFRAMES[seg];
  const k1 = KEYFRAMES[seg + 1];
  const span = k1.t - k0.t;
  const u = span > 0 ? clamp01((time - k0.t) / span) : 0;

  const km1 = KEYFRAMES[Math.max(0, seg - 1)];
  const kp2 = KEYFRAMES[Math.min(KEYFRAMES.length - 1, seg + 2)];
  const u2 = u * u;
  const u3 = u2 * u;

  const lastDotAlpha = smoothstep((time - (0.06 + 9 * 0.132)) / 0.26);

  for (let i = 0; i < 10; i++) {
    const p0 = km1.pts[i];
    const p1 = k0.pts[i];
    const p2 = k1.pts[i];
    const p3 = kp2.pts[i];

    const useLinear = k0.t >= 4.78 && k1.t <= 5.05;
    if (useLinear) {
      out[i].x = p1[0] + (p2[0] - p1[0]) * u;
      out[i].y = p1[1] + (p2[1] - p1[1]) * u;
    } else {
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * u +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * u +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);
      out[i].x = x;
      out[i].y = y;
    }

    const dotAlpha = i === 5 ? lastDotAlpha : 1;
    out[i].opacity = dotAlpha * tailFade;
  }
}

export const KineticDotMascot = React.forwardRef<HTMLDivElement, KineticDotMascotProps>(
  function KineticDotMascot(
    {
      size = 180,
      speed = 1,
      loop = true,
      playing = true,
      pose = 'sequence',
      dotRadius = 7.75,
      showBackdrop = true,
      replayOnClick = true,
      theme = 'auto',
      label = 'Animated ten-dot brand mascot',
      onPhaseChange,
      className,
      onClick,
      onKeyDown,
      style,
      ...rest
    },
    ref
  ) {
    const rawId = React.useId();
    const uid = React.useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);

    const circleRefs = React.useRef<Array<SVGCircleElement | null>>([]);
    const timeRef = React.useRef<number>(0);
    const lastTsRef = React.useRef<number | null>(null);
    const phaseRef = React.useRef<MascotPhase>('ring');
    const onPhaseChangeRef = React.useRef(onPhaseChange);
    onPhaseChangeRef.current = onPhaseChange;

    const currentDotsRef = React.useRef<SampledDot[]>(
      Array.from({ length: 10 }, () => ({ x: 80, y: 80, opacity: 0 }))
    );
    const targetDotsRef = React.useRef<SampledDot[]>(
      Array.from({ length: 10 }, () => ({ x: 80, y: 80, opacity: 1 }))
    );

    const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);

    React.useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mq.matches);
      const handleChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }, []);

    const applyDotsToDom = React.useCallback((dots: SampledDot[]) => {
      for (let i = 0; i < 10; i++) {
        const el = circleRefs.current[i];
        if (!el) continue;
        el.setAttribute('cx', dots[i].x.toFixed(2));
        el.setAttribute('cy', dots[i].y.toFixed(2));
        el.setAttribute('fill-opacity', dots[i].opacity.toFixed(3));
      }
    }, []);

    const replay = React.useCallback(() => {
      timeRef.current = 0;
      lastTsRef.current = null;
      if (prefersReducedMotion) {
        const targetT = pose === 'sequence' ? POSE_TIME_MAP.leap : POSE_TIME_MAP[pose];
        sampleTimeline(targetT, false, currentDotsRef.current);
        applyDotsToDom(currentDotsRef.current);
      }
    }, [applyDotsToDom, pose, prefersReducedMotion]);

    React.useEffect(() => {
      const clampedSpeed = Math.max(0.15, Math.min(4, Number.isFinite(speed) ? speed : 1));

      if (prefersReducedMotion) {
        const staticT = pose === 'sequence' ? POSE_TIME_MAP.leap : POSE_TIME_MAP[pose];
        sampleTimeline(staticT, false, currentDotsRef.current);
        applyDotsToDom(currentDotsRef.current);
        return;
      }

      if (pose !== 'sequence') {
        const targetT = POSE_TIME_MAP[pose];
        sampleTimeline(targetT, false, targetDotsRef.current);
        let rafId = 0;
        let prevTs: number | null = null;

        const stepPose = (ts: number) => {
          const dt = prevTs === null ? 0.016 : Math.min(0.05, (ts - prevTs) / 1000);
          prevTs = ts;
          const factor = 1 - Math.exp(-11 * dt);
          let maxDelta = 0;

          for (let i = 0; i < 10; i++) {
            const cur = currentDotsRef.current[i];
            const tgt = targetDotsRef.current[i];
            const dx = tgt.x - cur.x;
            const dy = tgt.y - cur.y;
            const da = tgt.opacity - cur.opacity;
            cur.x += dx * factor;
            cur.y += dy * factor;
            cur.opacity += da * factor;
            maxDelta = Math.max(maxDelta, Math.abs(dx), Math.abs(dy), Math.abs(da) * 100);
          }

          applyDotsToDom(currentDotsRef.current);
          if (maxDelta > 0.08) {
            rafId = window.requestAnimationFrame(stepPose);
          } else {
            for (let i = 0; i < 10; i++) {
              currentDotsRef.current[i].x = targetDotsRef.current[i].x;
              currentDotsRef.current[i].y = targetDotsRef.current[i].y;
              currentDotsRef.current[i].opacity = targetDotsRef.current[i].opacity;
            }
            applyDotsToDom(currentDotsRef.current);
          }
        };

        rafId = window.requestAnimationFrame(stepPose);
        return () => window.cancelAnimationFrame(rafId);
      }

      let rafId = 0;
      lastTsRef.current = null;

      sampleTimeline(timeRef.current, loop, currentDotsRef.current);
      applyDotsToDom(currentDotsRef.current);

      if (!playing) {
        return;
      }

      const tick = (ts: number) => {
        if (lastTsRef.current === null) {
          lastTsRef.current = ts;
        }
        const dt = Math.min(0.05, (ts - lastTsRef.current) / 1000);
        lastTsRef.current = ts;

        let nextTime = timeRef.current + dt * clampedSpeed;
        if (loop) {
          if (nextTime >= SEQUENCE_DURATION) {
            nextTime = nextTime % SEQUENCE_DURATION;
          }
        } else if (nextTime >= SEQUENCE_DURATION) {
          nextTime = SEQUENCE_DURATION;
        }
        timeRef.current = nextTime;

        sampleTimeline(nextTime, loop, currentDotsRef.current);
        applyDotsToDom(currentDotsRef.current);

        const nextPhase = getPhaseForTime(nextTime);
        if (nextPhase !== phaseRef.current) {
          phaseRef.current = nextPhase;
          onPhaseChangeRef.current?.(nextPhase);
        }

        if (loop || nextTime < SEQUENCE_DURATION) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    }, [applyDotsToDom, loop, playing, pose, prefersReducedMotion, speed]);

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (replayOnClick && pose === 'sequence') {
        replay();
      }
      onClick?.(e);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (replayOnClick && pose === 'sequence' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        replay();
      }
      onKeyDown?.(e);
    };

    const safeSize = Math.max(32, Math.min(640, Number.isFinite(size) ? size : 180));
    const safeRadius = Math.max(3, Math.min(14, Number.isFinite(dotRadius) ? dotRadius : 7.75));
    const interactive = replayOnClick && pose === 'sequence';

    const themeScopeClass = `kdm-scope-${uid}`;
    const resolvedBackdropCss = `
      .${themeScopeClass} {
        --kdm-ink: #2a2b2d;
        --kdm-bg: #f6f4f5;
        --kdm-border: rgba(42, 43, 45, 0.08);
        --kdm-aura:
          radial-gradient(68% 58% at 16% 12%, rgba(164, 146, 212, 0.72) 0%, rgba(164, 146, 212, 0) 70%),
          radial-gradient(60% 52% at 32% 28%, rgba(242, 194, 184, 0.68) 0%, rgba(242, 194, 184, 0) 68%),
          radial-gradient(65% 60% at 12% 62%, rgba(196, 206, 232, 0.62) 0%, rgba(196, 206, 232, 0) 68%),
          radial-gradient(60% 55% at 88% 22%, rgba(255, 250, 245, 0.96) 0%, rgba(255, 250, 245, 0) 75%),
          radial-gradient(70% 60% at 74% 88%, rgba(236, 234, 240, 0.85) 0%, rgba(236, 234, 240, 0) 72%);
      }
      ${
        theme === 'dark'
          ? `
      .${themeScopeClass} {
        --kdm-ink: #f4f4f6;
        --kdm-bg: #121216;
        --kdm-border: rgba(255, 255, 255, 0.1);
        --kdm-aura:
          radial-gradient(68% 58% at 16% 12%, rgba(124, 102, 196, 0.36) 0%, rgba(124, 102, 196, 0) 70%),
          radial-gradient(60% 52% at 34% 28%, rgba(214, 134, 134, 0.24) 0%, rgba(214, 134, 134, 0) 68%),
          radial-gradient(65% 60% at 14% 64%, rgba(102, 128, 196, 0.26) 0%, rgba(102, 128, 196, 0) 68%),
          radial-gradient(60% 55% at 86% 24%, rgba(36, 36, 44, 0.6) 0%, rgba(36, 36, 44, 0) 75%);
      }`
          : theme === 'auto'
            ? `
      .dark .${themeScopeClass} {
        --kdm-ink: #f4f4f6;
        --kdm-bg: #121216;
        --kdm-border: rgba(255, 255, 255, 0.1);
        --kdm-aura:
          radial-gradient(68% 58% at 16% 12%, rgba(124, 102, 196, 0.36) 0%, rgba(124, 102, 196, 0) 70%),
          radial-gradient(60% 52% at 34% 28%, rgba(214, 134, 134, 0.24) 0%, rgba(214, 134, 134, 0) 68%),
          radial-gradient(65% 60% at 14% 64%, rgba(102, 128, 196, 0.26) 0%, rgba(102, 128, 196, 0) 68%),
          radial-gradient(60% 55% at 86% 24%, rgba(36, 36, 44, 0.6) 0%, rgba(36, 36, 44, 0) 75%);
      }
      @media (prefers-color-scheme: dark) {
        :root:not(.light) .${themeScopeClass} {
          --kdm-ink: #f4f4f6;
          --kdm-bg: #121216;
          --kdm-border: rgba(255, 255, 255, 0.1);
          --kdm-aura:
            radial-gradient(68% 58% at 16% 12%, rgba(124, 102, 196, 0.36) 0%, rgba(124, 102, 196, 0) 70%),
            radial-gradient(60% 52% at 34% 28%, rgba(214, 134, 134, 0.24) 0%, rgba(214, 134, 134, 0) 68%),
            radial-gradient(65% 60% at 14% 64%, rgba(102, 128, 196, 0.26) 0%, rgba(102, 128, 196, 0) 68%),
            radial-gradient(60% 55% at 86% 24%, rgba(36, 36, 44, 0.6) 0%, rgba(36, 36, 44, 0) 75%);
        }
      }`
            : ''
      }
    `;

    const initialPoints =
      pose === 'sequence'
        ? KEYFRAMES[KEYFRAMES.length - 1].pts
        : KEYFRAMES[
            pose === 'ring'
              ? 0
              : pose === 'stand'
                ? 7
                : pose === 'wave'
                  ? 12
                  : pose === 'crouch'
                    ? 23
                    : KEYFRAMES.length - 1
          ].pts;

    return (
      <div
        ref={ref}
        role={interactive ? 'button' : 'img'}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? `${label} (activate to replay)` : label}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        style={
          showBackdrop
            ? {
                backgroundColor: 'var(--kdm-bg)',
                backgroundImage: 'var(--kdm-aura)',
                borderColor: 'var(--kdm-border)',
                ...style,
              }
            : style
        }
        className={cn(
          themeScopeClass,
          'relative inline-flex items-center justify-center select-none tabular-nums',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          interactive && 'cursor-pointer',
          showBackdrop && 'aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-3xl border p-8',
          className
        )}
        {...rest}
      >
        <style>{resolvedBackdropCss}</style>
        <svg
          width={safeSize}
          height={safeSize}
          viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
          fill="none"
          aria-hidden="true"
          className="block shrink-0 overflow-visible"
        >
          {initialPoints.map((pt, idx) => (
            <circle
              key={idx}
              ref={(node) => {
                circleRefs.current[idx] = node;
              }}
              cx={pt[0]}
              cy={pt[1]}
              r={safeRadius}
              fill="var(--kdm-ink)"
              fillOpacity={1}
            />
          ))}
        </svg>
      </div>
    );
  }
);

KineticDotMascot.displayName = 'KineticDotMascot';

export const component = KineticDotMascot;
export const Component = KineticDotMascot;
export default KineticDotMascot;