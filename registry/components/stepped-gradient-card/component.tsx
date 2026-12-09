'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

export type GradientPresetId = 'sky' | 'mint' | 'midnight';
export type CardThemeMode = 'auto' | 'light' | 'dark';

export interface SteppedGradientCardProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** Brand or series label displayed on the first headline line */
  brand?: string;
  /** Primary card title displayed below the brand label */
  title?: string;
  /** Author or speaker display name */
  authorName?: string;
  /** Author or speaker role / title */
  authorRole?: string;
  /** Optional portrait image URL (rendered monochrome editorial style) */
  authorAvatar?: string;
  /** Controlled gradient preset; when omitted, cycles automatically if autoPlay is true */
  activePreset?: GradientPresetId;
  /** Callback invoked when the user clicks/activates the gradient panel to step presets */
  onPresetChange?: (preset: GradientPresetId) => void;
  /** Enable the continuous 6-second stepped-band gradient loop */
  autoPlay?: boolean;
  /** Playback speed multiplier (default 1 = 6.0s loop) */
  speed?: number;
  /** Number of horizontal stepped bands in the wipe transition (default 10) */
  bands?: number;
  /** Visual surface theme for the editorial text panel */
  theme?: CardThemeMode;
  /** Show the synchronized kinetic orbital emblem in the top-right corner */
  showEmblem?: boolean;
}

type RGB = [number, number, number];

interface GradientStops {
  left: RGB;
  right: RGB;
}

const PRESET_ORDER: GradientPresetId[] = ['sky', 'mint', 'midnight'];

const GRADIENTS: Record<GradientPresetId, GradientStops> = {
  sky: {
    left: [106, 162, 255], // #6AA2FF
    right: [144, 195, 254], // #90C3FE
  },
  mint: {
    left: [92, 229, 114], // #5CE572
    right: [171, 251, 146], // #ABFB92
  },
  midnight: {
    left: [29, 69, 151], // #1D4597
    right: [3, 11, 27], // #030B1B
  },
};

const EMERALD_EDGE: RGB = [12, 220, 82]; // #0CDC52
const ROYAL_BRIDGE: RGB = [35, 82, 196]; // #2352C4
const EMERALD_BURST: RGB = [1, 229, 77]; // #01E54D

const CYCLE_DURATION_SEC = 6.0;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleGradient(stops: GradientStops, u: number): RGB {
  const t = clamp01(u);
  return [
    lerp(stops.left[0], stops.right[0], t),
    lerp(stops.left[1], stops.right[1], t),
    lerp(stops.left[2], stops.right[2], t),
  ];
}

function mixRGB(a: RGB, b: RGB, t: number): RGB {
  const k = clamp01(t);
  return [
    Math.round(lerp(a[0], b[0], k)),
    Math.round(lerp(a[1], b[1], k)),
    Math.round(lerp(a[2], b[2], k)),
  ];
}

function rgbStr(c: RGB): string {
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/**
 * Evaluates a single horizontal band's color stops at cycle time `tSec` (0..6s).
 * Reproduces the three measured stepped-band transitions:
 *  - 0.65s..2.05s: Sky -> Mint diagonal staircase (bottom-right to top-left)
 *  - 2.65s..4.05s: Mint -> Midnight diagonal staircase (top-right to bottom-left)
 *  - 4.05s..5.75s: Midnight -> Vivid Emerald center-outward burst -> Sky return
 */
function drawSteppedBand(
  ctx: CanvasRenderingContext2D,
  w: number,
  y: number,
  h: number,
  bandIndex: number,
  bandCount: number,
  tSec: number
): void {
  const rowNorm = bandCount > 1 ? bandIndex / (bandCount - 1) : 0.5;
  const grad = ctx.createLinearGradient(0, y, w, y);

  const fillSolidGrad = (stops: GradientStops) => {
    grad.addColorStop(0, rgbStr(stops.left));
    grad.addColorStop(1, rgbStr(stops.right));
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, h);
  };

  // Phase 0: Hold Sky (0.00s - 0.65s)
  if (tSec < 0.65) {
    fillSolidGrad(GRADIENTS.sky);
    return;
  }

  // Transition 1: Sky -> Mint (0.65s - 2.05s), bottom row leads -> top row trails
  if (tSec < 2.05) {
    const localT = (tSec - 0.65) / 1.4;
    const delay = (1 - rowNorm) * 0.42;
    const p = easeInOutCubic((localT - delay) / 0.58);
    if (p <= 0) {
      fillSolidGrad(GRADIENTS.sky);
      return;
    }
    if (p >= 1) {
      fillSolidGrad(GRADIENTS.mint);
      return;
    }
    const edge = 1 - p;
    const feather = 0.28;
    const samples = 8;
    for (let s = 0; s <= samples; s++) {
      const u = s / samples;
      const raw = clamp01((u - (edge - feather * 0.5)) / feather);
      const blend = easeInOutCubic(raw);
      const base = mixRGB(
        sampleGradient(GRADIENTS.sky, u),
        sampleGradient(GRADIENTS.mint, u),
        blend
      );
      const frontPulse = Math.sin(blend * Math.PI) * 0.35;
      const c = mixRGB(base, EMERALD_EDGE, frontPulse);
      grad.addColorStop(u, rgbStr(c));
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, h);
    return;
  }

  // Phase 1: Hold Mint (2.05s - 2.65s)
  if (tSec < 2.65) {
    fillSolidGrad(GRADIENTS.mint);
    return;
  }

  // Transition 2: Mint -> Midnight (2.65s - 4.05s), top row leads -> bottom row trails
  if (tSec < 4.05) {
    const localT = (tSec - 2.65) / 1.4;
    const delay = rowNorm * 0.42;
    const p = easeInOutCubic((localT - delay) / 0.58);
    if (p <= 0) {
      fillSolidGrad(GRADIENTS.mint);
      return;
    }
    if (p >= 1) {
      fillSolidGrad(GRADIENTS.midnight);
      return;
    }
    const edge = 1 - p;
    const feather = 0.28;
    const samples = 8;
    for (let s = 0; s <= samples; s++) {
      const u = s / samples;
      const raw = clamp01((u - (edge - feather * 0.5)) / feather);
      const blend = easeInOutCubic(raw);
      const base = mixRGB(
        sampleGradient(GRADIENTS.mint, u),
        sampleGradient(GRADIENTS.midnight, u),
        blend
      );
      const bridgePulse = Math.sin(blend * Math.PI) * 0.45;
      const c = mixRGB(base, ROYAL_BRIDGE, bridgePulse);
      grad.addColorStop(u, rgbStr(c));
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, h);
    return;
  }

  // Transition 3: Midnight -> Vivid Emerald stepped burst (4.05s - 5.75s) chased by Sky
  if (tSec < 5.75) {
    const centerDist = Math.abs(rowNorm - 0.5) * 2;

    const greenT = (tSec - 4.05) / 0.95;
    const greenDelay = centerDist * 0.38;
    const greenP = easeOutQuart((greenT - greenDelay) / 0.62);
    const greenEdge = 1 - greenP;

    const skyT = (tSec - 4.68) / 1.02;
    const skyDelay = centerDist * 0.34;
    const skyP = easeInOutCubic((skyT - skyDelay) / 0.66);
    const skyEdge = 1 - skyP;

    if (skyP >= 1) {
      fillSolidGrad(GRADIENTS.sky);
      return;
    }

    fillSolidGrad(GRADIENTS.midnight);

    if (greenP > 0) {
      const gx = Math.floor(greenEdge * w);
      ctx.fillStyle = rgbStr(EMERALD_BURST);
      ctx.fillRect(gx, y, w - gx + 1, h);
    }

    if (skyP > 0) {
      const feather = 0.18;
      const startU = clamp01(skyEdge - feather);
      const skyGrad = ctx.createLinearGradient(0, y, w, y);
      const samples = 6;
      for (let s = 0; s <= samples; s++) {
        const u = lerp(startU, 1, s / samples);
        const alpha = easeInOutCubic(
          clamp01((u - startU) / Math.max(feather, 0.001))
        );
        const skyRGB = sampleGradient(GRADIENTS.sky, u);
        skyGrad.addColorStop(
          s / samples,
          `rgba(${skyRGB[0]},${skyRGB[1]},${skyRGB[2]},${alpha.toFixed(3)})`
        );
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(Math.floor(startU * w), y, w - Math.floor(startU * w) + 1, h);
    }
    return;
  }

  fillSolidGrad(GRADIENTS.sky);
}

/**
 * Synchronized geometric emblem in the top-right corner of the gradient panel:
 * morphs between a rotating wireframe globe and a twin-ellipse orbital atom,
 * inverting to crisp white when the dark Midnight Cobalt wave covers the corner.
 */
function drawOrbitalEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tSec: number
): void {
  const isDarkCorner = tSec >= 2.85 && tSec < 4.55;
  const strokeColor = isDarkCorner ? '#FFFFFF' : '#0B0B0C';

  let morph = 0;
  if (tSec >= 1.1 && tSec < 1.7) {
    morph = easeInOutCubic((tSec - 1.1) / 0.6);
  } else if (tSec >= 1.7 && tSec < 2.75) {
    morph = 1;
  } else if (tSec >= 2.75 && tSec < 3.1) {
    morph = 1 - easeInOutCubic((tSec - 2.75) / 0.35);
  } else if (tSec >= 4.2 && tSec < 4.75) {
    morph = easeInOutCubic((tSec - 4.2) / 0.55);
  } else if (tSec >= 4.75 && tSec < 5.65) {
    morph = 1;
  } else if (tSec >= 5.65) {
    morph = 1 - easeInOutCubic((tSec - 5.65) / 0.35);
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.8, radius * 0.115);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const spin = (tSec / CYCLE_DURATION_SEC) * Math.PI * 4;

  if (morph < 0.5) {
    const localScale = 1 - morph * 0.12;
    ctx.scale(localScale, localScale);
    ctx.rotate(spin * 0.45);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    const ry1 = Math.max(
      radius * 0.14,
      Math.abs(Math.cos(spin * 0.9)) * radius * 0.78
    );
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, ry1, 0, 0, Math.PI * 2);
    ctx.stroke();

    const rx2 = Math.max(
      radius * 0.12,
      Math.abs(Math.sin(spin * 0.9)) * radius * 0.62
    );
    ctx.beginPath();
    ctx.ellipse(0, 0, rx2, radius, Math.PI * 0.15, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const atomAlpha = (morph - 0.5) * 2;
    const rx = radius * (0.94 + 0.08 * atomAlpha);
    const ry = radius * lerp(0.56, 0.42, atomAlpha);
    const baseAngle = Math.PI / 4 + Math.sin(spin * 0.5) * 0.16;

    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, baseAngle, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, baseAngle + Math.PI / 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function presetToCycleTime(preset: GradientPresetId): number {
  if (preset === 'mint') return 2.3;
  if (preset === 'midnight') return 4.0;
  return 0.2;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const SteppedGradientCard = forwardRef<HTMLElement, SteppedGradientCardProps>(
  function SteppedGradientCard(
    {
      brand = 'Nuvora',
      title = 'Expert Shorts',
      authorName = 'Soren Lindqvist',
      authorRole = 'CTO, Nuvora',
      authorAvatar = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&h=240&q=85',
      activePreset,
      onPresetChange,
      autoPlay = true,
      speed = 1,
      bands = 10,
      theme = 'auto',
      showEmblem = true,
      className,
      ...rest
    },
    ref
  ) {
    const headingId = useId().replace(/:/g, '');
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const timeRef = useRef<number>(
      activePreset ? presetToCycleTime(activePreset) : 0
    );
    const [internalPresetIndex, setInternalPresetIndex] = useState<number>(0);
    const [imgError, setImgError] = useState<boolean>(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

    const safeBands = Math.max(4, Math.min(24, Math.round(bands)));
    const safeSpeed = Math.max(0.25, Math.min(3, speed));
    const isControlled = activePreset !== undefined;
    const currentPreset: GradientPresetId = isControlled
      ? activePreset
      : PRESET_ORDER[internalPresetIndex];

    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setPrefersReducedMotion(mq.matches);
      update();
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }, []);

    useEffect(() => {
      if (isControlled && activePreset) {
        timeRef.current = presetToCycleTime(activePreset);
      }
    }, [isControlled, activePreset]);

    useEffect(() => {
      setImgError(false);
    }, [authorAvatar]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let rafId = 0;
      let lastTs = performance.now();

      const renderFrame = (tSec: number) => {
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (
          canvas.width !== Math.round(width * dpr) ||
          canvas.height !== Math.round(height * dpr)
        ) {
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
        }

        ctx.save();
        ctx.scale(dpr, dpr);

        const bandHeight = height / safeBands;
        for (let i = 0; i < safeBands; i++) {
          const y0 = Math.floor(i * bandHeight);
          const y1 = i === safeBands - 1 ? height : Math.ceil((i + 1) * bandHeight);
          drawSteppedBand(ctx, width, y0, y1 - y0, i, safeBands, tSec);
        }

        if (showEmblem) {
          const emblemRadius = Math.max(15, Math.min(23, width * 0.068));
          const pad = Math.max(18, Math.min(28, width * 0.08));
          drawOrbitalEmblem(
            ctx,
            width - pad - emblemRadius,
            pad + emblemRadius,
            emblemRadius,
            tSec
          );
        }

        ctx.restore();
      };

      const shouldAnimate = autoPlay && !prefersReducedMotion && !isControlled;

      if (!shouldAnimate) {
        const staticT = presetToCycleTime(currentPreset);
        timeRef.current = staticT;
        renderFrame(staticT);
        const ro = new ResizeObserver(() => renderFrame(staticT));
        ro.observe(canvas);
        return () => ro.disconnect();
      }

      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        timeRef.current =
          (timeRef.current + dt * safeSpeed) % CYCLE_DURATION_SEC;
        renderFrame(timeRef.current);
        rafId = window.requestAnimationFrame(tick);
      };

      renderFrame(timeRef.current);
      rafId = window.requestAnimationFrame(tick);

      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }, [
      autoPlay,
      prefersReducedMotion,
      isControlled,
      currentPreset,
      safeBands,
      safeSpeed,
      showEmblem,
    ]);

    const handleStepPreset = useCallback(() => {
      const nextIndex = (PRESET_ORDER.indexOf(currentPreset) + 1) % PRESET_ORDER.length;
      const nextPreset = PRESET_ORDER[nextIndex];
      if (!isControlled) {
        setInternalPresetIndex(nextIndex);
        timeRef.current = presetToCycleTime(nextPreset);
      }
      onPresetChange?.(nextPreset);
    }, [currentPreset, isControlled, onPresetChange]);

    const handleKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStepPreset();
        }
      },
      [handleStepPreset]
    );

    const surfaceClasses =
      theme === 'light'
        ? 'bg-[#F7F5F3] text-[#141414]'
        : theme === 'dark'
          ? 'bg-[#141416] text-[#F5F5F5]'
          : 'bg-[#F7F5F3] text-[#141414] dark:bg-card dark:text-card-foreground';

    const roleClasses =
      theme === 'light'
        ? 'text-[#525252]'
        : theme === 'dark'
          ? 'text-[#A1A1AA]'
          : 'text-[#525252] dark:text-muted-foreground';

    const avatarFallbackClasses =
      theme === 'light'
        ? 'bg-[#FFFFFF] text-[#141414]'
        : theme === 'dark'
          ? 'bg-[#27272A] text-[#F5F5F5]'
          : 'bg-[#FFFFFF] text-[#141414] dark:bg-muted dark:text-foreground';

    return (
      <article
        ref={ref}
        aria-labelledby={headingId}
        className={cn(
          'relative w-full max-w-[652px] overflow-hidden rounded-xl border border-border shadow-sm',
          'grid grid-cols-1 sm:grid-cols-[52%_48%] sm:aspect-[3/2]',
          className
        )}
        {...rest}
      >
        {/* Left Editorial Panel */}
        <div
          className={cn(
            'flex flex-col justify-between p-6 sm:p-7 min-h-[240px] sm:min-h-0',
            surfaceClasses
          )}
        >
          <header>
            <h2
              id={headingId}
              className="font-sans tabular-nums text-[28px] sm:text-[32px] font-normal leading-[1.12] tracking-[-0.025em]"
            >
              <span className="block">{brand}</span>
              <span className="block">{title}</span>
            </h2>
          </header>

          <footer className="mt-8 sm:mt-0 flex items-end gap-3.5">
            <div
              className={cn(
                'relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[3px]',
                avatarFallbackClasses
              )}
            >
              {authorAvatar && !imgError ? (
                <img
                  src={authorAvatar}
                  alt={authorName}
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-top grayscale contrast-[1.08]"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm font-medium tracking-tight">
                  {getInitials(authorName)}
                </div>
              )}
            </div>

            <div className="min-w-0 pb-0.5 tabular-nums">
              <p className="truncate text-[13px] font-medium leading-[1.3] tracking-[-0.01em]">
                {authorName}
              </p>
              <p className={cn('truncate text-[11px] leading-[1.35]', roleClasses)}>
                {authorRole}
              </p>
            </div>
          </footer>
        </div>

        {/* Right Stepped-Band Gradient Panel */}
        <button
          type="button"
          onClick={handleStepPreset}
          onKeyDown={handleKeyDown}
          aria-label={`Stepped gradient surface (${currentPreset} preset). Activate to jump to next gradient phase.`}
          className="group relative block h-[220px] sm:h-full w-full cursor-pointer overflow-hidden border-0 p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="block h-full w-full"
          />
        </button>
      </article>
    );
  }
);

SteppedGradientCard.displayName = 'SteppedGradientCard';

export const component = SteppedGradientCard;
export const Component = SteppedGradientCard;
export default SteppedGradientCard;