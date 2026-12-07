'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TriptychTheme = 'auto' | 'light' | 'dark';

export interface TriptychCardAction {
  cardId: 'overview' | 'manifesto' | 'partnership';
  action: 'arrow' | 'start' | 'version';
}

export interface DotMatrixEditorialTriptychProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Index number shown in dot-matrix on Card 1 (e.g. "04") */
  indexCode?: string;
  /** Brand prefix + index code shown on Cards 2 & 3 (e.g. "N/04") */
  brandCode?: string;
  /** Version label shown in Card 1 bottom-right tile (e.g. "V01") */
  versionCode?: string;
  /** Action word shown in Card 1 bottom-left tile (e.g. "START") */
  startLabel?: string;
  /** Brand name used in manifesto and micro-copy */
  brandName?: string;
  /** Two-line tagline under index number on Card 1 */
  overviewLead?: string;
  /** Shared banner statement across Cards 1 and 3 */
  bannerTagline?: string;
  /** Micro paragraph in Card 1 bottom-left tile */
  microSummary?: string;
  /** Manifesto paragraphs shown on Card 2 */
  manifestoLines?: string[];
  /** Two-line headline on Card 3 bottom panel */
  partnershipTitle?: string;
  /** Signature vermilion/orange accent hex color */
  accentColor?: string;
  /** Enable subtle canvas motion and pointer parallax */
  animated?: boolean;
  /** Theme mode: follows host light/dark in 'auto', or forces 'light' / 'dark' */
  theme?: TriptychTheme;
  /** Callback fired when an interactive CTA or tile is activated */
  onCardAction?: (payload: TriptychCardAction) => void;
}

const DOT_FONT: Record<string, string[]> = {
  '0': ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  '1': ['..X..', '.XX..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
  '2': ['.XXX.', 'X...X', '....X', '..XX.', '.X...', 'X....', 'XXXXX'],
  '3': ['.XXX.', 'X...X', '....X', '..XX.', '....X', 'X...X', '.XXX.'],
  '4': ['...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.'],
  '5': ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.'],
  '6': ['.XXX.', 'X....', 'XXXX.', 'X...X', 'X...X', 'X...X', '.XXX.'],
  '7': ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...', '.X...'],
  '8': ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'],
  '9': ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
  A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  B: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
  C: ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  F: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....'],
  G: ['.XXX.', 'X...X', 'X....', 'X..XX', 'X...X', 'X...X', '.XXX.'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  I: ['.XXX.', '..X..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
  J: ['..XXX', '...X.', '...X.', '...X.', 'X..X.', 'X..X.', '.XX..'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  L: ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X', 'X...X', 'X...X'],
  N: ['X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X', 'X...X'],
  O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
  Q: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X.X.X', 'X..X.', '.XX.X'],
  R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
  S: ['.XXX.', 'X...X', 'X....', '.XXX.', '....X', 'X...X', '.XXX.'],
  T: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  V: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
  W: ['X...X', 'X...X', 'X...X', 'X...X', 'X.X.X', 'XX.XX', 'X...X'],
  X: ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'],
  Y: ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
  Z: ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
  '/': ['....X', '...X.', '...X.', '..X..', '.X...', '.X...', 'X....'],
  '-': ['.....', '.....', '.....', 'XXXXX', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.....', '..X..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

interface DotMatrixTextProps {
  text: string;
  dotSize?: number;
  gap?: number;
  charGap?: number;
  className?: string;
}

function DotMatrixText({
  text,
  dotSize = 4,
  gap = 2,
  charGap = 5,
  className,
}: DotMatrixTextProps) {
  const chars = text.toUpperCase().split('');
  const step = dotSize + gap;
  const charWidth = 5 * step - gap;
  const height = 7 * step - gap;
  const width =
    chars.length > 0 ? chars.length * charWidth + (chars.length - 1) * charGap : 0;
  const radius = dotSize / 2;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      aria-label={text}
      role="img"
      className={cn('block shrink-0 select-none overflow-visible', className)}
    >
      {chars.map((char, cIdx) => {
        const glyph = DOT_FONT[char] ?? DOT_FONT[' '];
        const xOffset = cIdx * (charWidth + charGap);
        return glyph.map((row, rIdx) =>
          row.split('').map((cell, colIdx) => {
            if (cell !== 'X') return null;
            return (
              <circle
                key={`${cIdx}-${rIdx}-${colIdx}`}
                cx={xOffset + colIdx * step + radius}
                cy={rIdx * step + radius}
                r={radius}
              />
            );
          })
        );
      })}
    </svg>
  );
}

interface BrandBadgeProps {
  accentColor: string;
  label?: string;
}

function BrandBadge({ accentColor, label = 'Brand mark' }: BrandBadgeProps) {
  return (
    <span
      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[3px]"
      style={{ backgroundColor: accentColor }}
      aria-label={label}
      role="img"
    >
      <svg
        width="10"
        height="10"
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M2.2 9.5V2.5H3.9L8.1 7.3V2.5H9.8V9.5H8.1L3.9 4.7V9.5H2.2Z"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
}

interface OrangeArrowButtonProps {
  accentColor: string;
  ariaLabel: string;
  onClick?: () => void;
  reducedMotion: boolean;
}

function OrangeArrowButton({
  accentColor,
  ariaLabel,
  onClick,
  reducedMotion,
}: OrangeArrowButtonProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={ariaLabel}
      className="group relative inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[4px] text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      style={{ backgroundColor: accentColor }}
    >
      <motion.span
        className="inline-flex items-center justify-center"
        animate={
          reducedMotion
            ? undefined
            : {
                x: hovered ? 2 : 0,
              }
        }
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      >
        <ArrowRight className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
      </motion.span>
    </button>
  );
}

interface DotHorizonCanvasProps {
  variant: 'light' | 'dark' | 'adaptive-light';
  animated: boolean;
  reducedMotion: boolean;
  pointerRef: React.RefObject<{ x: number; y: number; active: boolean }>;
  className?: string;
}

function DotHorizonCanvas({
  variant,
  animated,
  reducedMotion,
  pointerRef,
  className,
}: DotHorizonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    let smoothX = 0;
    let smoothY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const resolveIsDarkSurface = () => {
      if (variant === 'dark') return true;
      if (variant === 'light') return false;
      const computed = window.getComputedStyle(canvas).color;
      const match = computed.match(/\d+/g);
      if (!match || match.length < 3) return false;
      const lum =
        (Number(match[0]) * 299 + Number(match[1]) * 587 + Number(match[2]) * 114) /
        1000;
      return lum > 150;
    };

    const drawFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w === 0 || h === 0) return;

      const isDarkCard = resolveIsDarkSurface();
      const isHeroDark = variant === 'dark';

      const ptr = pointerRef.current ?? { x: 0, y: 0, active: false };
      const targetX = ptr.active ? ptr.x : 0;
      const targetY = ptr.active ? ptr.y : 0;
      smoothX += (targetX - smoothX) * 0.08;
      smoothY += (targetY - smoothY) * 0.08;

      ctx.clearRect(0, 0, w, h);

      // Soft horizon crest luminance
      const glowCx = w * (0.5 + smoothX * 0.05);
      const glowCy = isHeroDark ? h * 0.38 : h * 0.48;
      const glowRadius = w * 0.74;
      const grad = ctx.createRadialGradient(
        glowCx,
        glowCy,
        w * 0.02,
        glowCx,
        glowCy,
        glowRadius
      );

      if (isHeroDark) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
        grad.addColorStop(0.24, 'rgba(255, 255, 255, 0.09)');
        grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.015)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else if (isDarkCard) {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
        grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        grad.addColorStop(0.38, 'rgba(255, 255, 255, 0.55)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 3D parametric dome projection
      const rings = 38;
      const cols = 80;
      const radius = w * 0.88;
      const centerY = isHeroDark ? h * 1.15 : h * 1.24;
      const tiltX = 0.4 + smoothY * 0.07;
      const yawOffset = phase + smoothX * 0.2;
      const focal = w * 1.65;

      const cosTilt = Math.cos(tiltX);
      const sinTilt = Math.sin(tiltX);

      for (let i = 0; i <= rings; i++) {
        const v = i / rings;
        const phi = 0.06 + v * 1.3;
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);

        for (let j = 0; j < cols; j++) {
          const theta = (j / cols) * Math.PI * 2 + yawOffset;
          const x3 = radius * sinPhi * Math.cos(theta);
          const y3 = -radius * cosPhi;
          const z3 = radius * sinPhi * Math.sin(theta);

          const ry = y3 * cosTilt - z3 * sinTilt;
          const rz = y3 * sinTilt + z3 * cosTilt;

          const depth = focal + rz + radius * 0.62;
          if (depth <= 10) continue;

          const scale = focal / depth;
          const px = w * 0.5 + x3 * scale;
          const py = centerY + ry * scale;

          if (px < -4 || px > w + 4 || py < -4 || py > h + 4) continue;

          const horizDist = Math.abs(px - w * 0.5) / (w * 0.56);
          const crestY = isHeroDark ? h * 0.38 : h * 0.48;
          const crestProximity = Math.exp(
            -Math.pow((py - crestY) / (h * 0.25), 2)
          );
          const frontFactor = Math.max(0, Math.min(1, (rz + radius) / (radius * 2)));
          const radialFade = Math.max(0, 1 - Math.pow(horizDist, 1.85));
          const bottomFade = Math.max(
            0,
            1 - Math.max(0, (py - h * 0.72) / (h * 0.29))
          );

          const alphaBase =
            radialFade *
            bottomFade *
            (0.16 + 0.84 * crestProximity) *
            (0.32 + 0.68 * frontFactor);

          if (alphaBase < 0.022) continue;

          if (isHeroDark) {
            const dotR = Math.max(0.5, (0.58 + crestProximity * 0.82) * scale);
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.96, alphaBase * 1.08).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          } else if (isDarkCard) {
            const dotR = Math.max(0.45, (0.5 + crestProximity * 0.5) * scale);
            ctx.fillStyle = `rgba(212, 212, 216, ${Math.min(0.32, alphaBase * 0.36).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const dotR = Math.max(0.45, (0.52 + crestProximity * 0.48) * scale);
            ctx.fillStyle = `rgba(170, 170, 178, ${Math.min(0.24, alphaBase * 0.3).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    const tick = () => {
      if (animated && !reducedMotion) {
        phase += 0.002;
      }
      drawFrame();
      if (animated && !reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [variant, animated, reducedMotion, pointerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none h-full w-full', className)}
    />
  );
}

interface HalftoneSculptCanvasProps {
  animated: boolean;
  reducedMotion: boolean;
  pointerRef: React.RefObject<{ x: number; y: number; active: boolean }>;
  className?: string;
}

function HalftoneSculptCanvas({
  animated,
  reducedMotion,
  pointerRef,
  className,
}: HalftoneSculptCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;
    let smoothX = 0;
    let smoothY = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const drawFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w === 0 || h === 0) return;

      const ptr = pointerRef.current ?? { x: 0, y: 0, active: false };
      const targetX = ptr.active ? ptr.x : 0;
      const targetY = ptr.active ? ptr.y : 0;
      smoothX += (targetX - smoothX) * 0.08;
      smoothY += (targetY - smoothY) * 0.08;

      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, w, h);

      const cell = 4.2;
      const cols = Math.ceil(w / cell) + 1;
      const rows = Math.ceil(h / cell) + 1;

      ctx.fillStyle = '#F5F5F5';

      for (let r = 0; r < rows; r++) {
        const y = r * cell + cell * 0.5;
        const ny = y / h;

        for (let c = 0; c < cols; c++) {
          const x = c * cell + (r % 2 === 0 ? cell * 0.5 : cell);
          const nx = x / w;

          const dx = nx - 0.88 - smoothX * 0.05;
          const dy = ny - 0.14 - smoothY * 0.05;

          const u = dx * 0.72 - dy * 0.69;
          const v = dx * 0.69 + dy * 0.72;

          const envelope =
            Math.exp(-Math.pow(u / 0.44, 2) * 1.15) *
            Math.exp(-Math.pow((v + 0.12) / 0.56, 2) * 1.15);

          const lobe1 = Math.exp(
            -Math.pow((nx - 0.84 - Math.sin(ny * 4.5 + t) * 0.015) / 0.24, 2) -
              Math.pow((ny - 0.24) / 0.11, 2)
          );
          const lobe2 = Math.exp(
            -Math.pow((nx - 0.64 + (ny - 0.46) * 0.65) / 0.18, 2) -
              Math.pow((ny - 0.46) / 0.16, 2)
          );
          const lobe3 = Math.exp(
            -Math.pow((nx - 0.71 - Math.cos(ny * 5.0 - t) * 0.012) / 0.15, 2) -
              Math.pow((ny - 0.56) / 0.08, 2)
          );
          const crease =
            0.56 *
            Math.exp(
              -Math.pow((nx - 0.75 + (ny - 0.36) * 0.55) / 0.075, 2) -
                Math.pow((ny - 0.36) / 0.18, 2)
            );
          const cornerMass = Math.exp(
            -Math.pow((nx - 0.96) / 0.28, 2) - Math.pow((ny - 0.08) / 0.22, 2)
          );
          const waveMod =
            0.055 * Math.sin(nx * 14 + ny * 10 - t * 1.1) * envelope;

          let lum =
            envelope * 0.42 +
            lobe1 * 0.74 +
            lobe2 * 0.58 +
            lobe3 * 0.68 +
            cornerMass * 0.9 +
            waveMod -
            crease;

          const voidMask =
            Math.max(0, Math.min(1, (nx - 0.12) * 1.6)) *
            Math.max(0, Math.min(1, (0.92 - ny) * 1.65));
          lum *= voidMask;

          if (lum <= 0.13) continue;

          const clamped = Math.pow(Math.min(1, (lum - 0.13) / 0.76), 0.92);
          const dotR = clamped * (cell * 0.46);
          if (dotR < 0.38) continue;

          ctx.beginPath();
          ctx.arc(x, y, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = () => {
      if (animated && !reducedMotion) {
        t += 0.014;
      }
      drawFrame();
      if (animated && !reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [animated, reducedMotion, pointerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('block h-full w-full', className)}
    />
  );
}

export const DotMatrixEditorialTriptych = React.forwardRef<
  HTMLElement,
  DotMatrixEditorialTriptychProps
>(function DotMatrixEditorialTriptych(
  {
    indexCode = '04',
    brandCode = 'N/04',
    versionCode = 'V01',
    startLabel = 'START',
    brandName = 'Nuvora',
    overviewLead = "Turning today's ambitions into tomorrow's realities\nthrough innovation, vision, and technology.",
    bannerTagline = "Tomorrow doesn't wait. Neither do we.",
    microSummary,
    manifestoLines,
    partnershipTitle = 'Beyond Services\nA Partnership for the Future',
    accentColor = '#FA4616',
    animated = true,
    theme = 'auto',
    onCardAction,
    className,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const sectionId = useId().replace(/:/g, '');
  const [activeCard, setActiveCard] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const card1Ptr = useRef({ x: 0, y: 0, active: false });
  const card2Ptr = useRef({ x: 0, y: 0, active: false });
  const card3Ptr = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const resolvedMicroSummary =
    microSummary ??
    `${brandName} is where ambition meets innovation. With a vision built on precision and a passion for technology, we create solutions that redefine the future.`;

  const resolvedManifestoLines = manifestoLines ?? [
    `At ${brandName}, we believe the future is not something we wait for it's something we create.`,
    'We are driven by ambition, guided by vision, and powered by technology.',
    'Every idea is a possibility. Every challenge is an opportunity.',
    "We exist to push boundaries, to innovate without limits, and to turn today's ambitions into tomorrow's realities.",
  ];

  const handlePointerMove =
    (ptrRef: React.RefObject<{ x: number; y: number; active: boolean }>) =>
    (e: React.PointerEvent<HTMLElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      if (ptrRef.current) {
        ptrRef.current.x = nx;
        ptrRef.current.y = ny;
        ptrRef.current.active = true;
      }
    };

  const handlePointerLeave =
    (ptrRef: React.RefObject<{ x: number; y: number; active: boolean }>) =>
    () => {
      if (ptrRef.current) {
        ptrRef.current.active = false;
      }
    };

  const triggerAction = (
    cardId: TriptychCardAction['cardId'],
    action: TriptychCardAction['action']
  ) => {
    setActiveCard(`${cardId}-${action}`);
    onCardAction?.({ cardId, action });
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setActiveCard(null);
      timerRef.current = null;
    }, 550);
  };

  // Theme-isolated light/dark/auto surface classes
  const lightCardSurface =
    theme === 'dark'
      ? 'bg-[#171719] text-[#F4F4F5] border-[#27272A]'
      : theme === 'light'
        ? 'bg-[#F8F8F9] text-[#141414] border-[#E4E4E7]'
        : 'bg-[#F8F8F9] text-[#141414] border-[#E4E4E7] dark:bg-[#171719] dark:text-[#F4F4F5] dark:border-[#27272A]';

  const lightSubSurface =
    theme === 'dark'
      ? 'bg-[#222226] text-[#F4F4F5]'
      : theme === 'light'
        ? 'bg-[#E9E9EB] text-[#141414]'
        : 'bg-[#E9E9EB] text-[#141414] dark:bg-[#222226] dark:text-[#F4F4F5]';

  const lightMutedText =
    theme === 'dark'
      ? 'text-[#D4D4D8]'
      : theme === 'light'
        ? 'text-[#222225]'
        : 'text-[#222225] dark:text-[#D4D4D8]';

  const darkCardSurface = 'bg-[#101012] text-[#F4F4F5] border-[#222226]';

  const enterTransition = (index: number) =>
    prefersReducedMotion
      ? { duration: 0 }
      : {
          duration: 0.55,
          delay: index * 0.09,
          ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
        };

  return (
    <section
      ref={ref}
      id={`triptych-${sectionId}`}
      aria-label={`${brandName} editorial showcase`}
      className={cn(
        'mx-auto w-full max-w-[1040px] font-sans tabular-nums antialiased',
        className
      )}
      {...rest}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* CARD 1: Light Overview & Bento Footer */}
        <motion.article
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={enterTransition(0)}
          onPointerMove={handlePointerMove(card1Ptr)}
          onPointerLeave={handlePointerLeave(card1Ptr)}
          className={cn(
            'relative flex aspect-[320/485] flex-col justify-between overflow-hidden rounded-[6px] border p-2.5 shadow-sm',
            lightCardSurface
          )}
        >
          {/* Subtle horizon canvas in middle */}
          <div className="pointer-events-none absolute inset-x-0 top-[24%] bottom-[34%] z-0">
            <DotHorizonCanvas
              variant={
                theme === 'dark'
                  ? 'adaptive-light'
                  : theme === 'light'
                    ? 'light'
                    : 'adaptive-light'
              }
              animated={animated}
              reducedMotion={prefersReducedMotion}
              pointerRef={card1Ptr}
            />
          </div>

          {/* Top Header */}
          <div className="relative z-10 flex flex-col gap-3.5 px-1.5 pt-2">
            <div className="flex items-start justify-between gap-2">
              <DotMatrixText text={indexCode} dotSize={4.2} gap={1.8} charGap={7} />
              <OrangeArrowButton
                accentColor={accentColor}
                ariaLabel={`Explore ${brandName} overview`}
                onClick={() => triggerAction('overview', 'arrow')}
                reducedMotion={prefersReducedMotion}
              />
            </div>

            <p
              className={cn(
                'max-w-[230px] whitespace-pre-line text-[11px] font-medium leading-[1.34] tracking-[-0.015em]',
                lightMutedText
              )}
            >
              {overviewLead}
            </p>
          </div>

          {/* Bottom Bento Sub-Grid */}
          <div className="relative z-10 flex flex-col gap-1.5">
            {/* Banner Strip */}
            <div
              className={cn(
                'flex h-10 items-center justify-between gap-2 rounded-[4px] px-3',
                lightSubSurface
              )}
            >
              <span className="truncate text-[11px] font-medium tracking-[-0.015em]">
                {bannerTagline}
              </span>
              <BrandBadge accentColor={accentColor} label={`${brandName} mark`} />
            </div>

            {/* 2-Column Split */}
            <div className="grid h-[116px] grid-cols-12 gap-1.5">
              <button
                type="button"
                onClick={() => triggerAction('overview', 'start')}
                aria-label={`${startLabel} ${brandName}`}
                className={cn(
                  'col-span-7 flex cursor-pointer flex-col justify-between rounded-[4px] p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  lightSubSurface,
                  activeCard === 'overview-start' && 'ring-1 ring-ring'
                )}
              >
                <p
                  className={cn(
                    'text-[7.5px] leading-[1.32] tracking-[-0.01em] opacity-80',
                    lightMutedText
                  )}
                >
                  {resolvedMicroSummary}
                </p>
                <div className="pt-1">
                  <DotMatrixText
                    text={startLabel}
                    dotSize={2.1}
                    gap={1.1}
                    charGap={3.2}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => triggerAction('overview', 'version')}
                aria-label={`Version ${versionCode}`}
                className={cn(
                  'col-span-5 flex cursor-pointer items-end justify-start rounded-[4px] p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  lightSubSurface,
                  activeCard === 'overview-version' && 'ring-1 ring-ring'
                )}
              >
                <DotMatrixText
                  text={versionCode}
                  dotSize={3.1}
                  gap={1.4}
                  charGap={4.5}
                />
              </button>
            </div>
          </div>
        </motion.article>

        {/* CARD 2: Dark Obsidian Manifesto & 3D Dotted Horizon */}
        <motion.article
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={enterTransition(1)}
          onPointerMove={handlePointerMove(card2Ptr)}
          onPointerLeave={handlePointerLeave(card2Ptr)}
          className={cn(
            'relative flex aspect-[320/485] flex-col justify-between overflow-hidden rounded-[6px] border p-4 shadow-sm',
            darkCardSurface
          )}
        >
          {/* Top Manifesto Copy + Orange CTA */}
          <div className="relative z-10 flex flex-col gap-6 pt-0.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex max-w-[228px] flex-col gap-2.5 text-[10.5px] font-normal leading-[1.36] tracking-[-0.012em] text-[#D8D8DC]">
                {resolvedManifestoLines.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
              <OrangeArrowButton
                accentColor={accentColor}
                ariaLabel={`Read ${brandName} manifesto`}
                onClick={() => triggerAction('manifesto', 'arrow')}
                reducedMotion={prefersReducedMotion}
              />
            </div>

            <DotMatrixText
              text={brandCode}
              dotSize={3.4}
              gap={1.5}
              charGap={5.5}
              className="text-white"
            />
          </div>

          {/* Bottom 3D Dotted Horizon Dome */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[56%]">
            <DotHorizonCanvas
              variant="dark"
              animated={animated}
              reducedMotion={prefersReducedMotion}
              pointerRef={card2Ptr}
            />
          </div>
        </motion.article>

        {/* CARD 3: Light Architectural Halftone & Partnership */}
        <motion.article
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={enterTransition(2)}
          onPointerMove={handlePointerMove(card3Ptr)}
          onPointerLeave={handlePointerLeave(card3Ptr)}
          className={cn(
            'relative flex aspect-[320/485] flex-col gap-1.5 overflow-hidden rounded-[6px] border p-2.5 shadow-sm',
            lightCardSurface
          )}
        >
          {/* Top Monochrome Halftone Window */}
          <div className="relative h-[47%] w-full overflow-hidden rounded-[4px] bg-[#0A0A0A]">
            <HalftoneSculptCanvas
              animated={animated}
              reducedMotion={prefersReducedMotion}
              pointerRef={card3Ptr}
            />
          </div>

          {/* Middle Banner Strip */}
          <div
            className={cn(
              'flex h-10 shrink-0 items-center justify-between gap-2 rounded-[4px] px-3',
              lightSubSurface
            )}
          >
            <span className="truncate text-[11px] font-medium tracking-[-0.015em]">
              {bannerTagline}
            </span>
            <BrandBadge accentColor={accentColor} label={`${brandName} mark`} />
          </div>

          {/* Bottom Partnership Panel */}
          <button
            type="button"
            onClick={() => triggerAction('partnership', 'arrow')}
            aria-label={partnershipTitle.replace('\n', ' ')}
            className={cn(
              'flex flex-1 cursor-pointer flex-col items-start justify-end gap-3 rounded-[4px] p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
              lightSubSurface,
              activeCard === 'partnership-arrow' && 'ring-1 ring-ring'
            )}
          >
            <DotMatrixText
              text={brandCode}
              dotSize={3.6}
              gap={1.6}
              charGap={5.5}
            />
            <h3 className="whitespace-pre-line text-[15px] font-medium leading-[1.18] tracking-[-0.025em]">
              {partnershipTitle}
            </h3>
          </button>
        </motion.article>
      </div>
    </section>
  );
});

export const component = DotMatrixEditorialTriptych;
export const Component = DotMatrixEditorialTriptych;
export default DotMatrixEditorialTriptych;