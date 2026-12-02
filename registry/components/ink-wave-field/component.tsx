"use client";

import React, { useEffect, useId, useRef, useState } from "react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type InkWaveTheme = "auto" | "light" | "dark";

export interface InkWaveFieldProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Color theme mode. Defaults to "auto" to follow system/host dark mode. */
  theme?: InkWaveTheme;
  /** Animation speed multiplier (0 freezes the wave into a static fine-art print). */
  speed?: number;
  /** Filament and charcoal stipple density multiplier (0.4 to 1.6). */
  density?: number;
  /** Vertical wave sweep and lobe amplitude multiplier (0.4 to 1.5). */
  amplitude?: number;
  /** Enables subtle pointer-driven ink filament deflection. */
  interactive?: boolean;
  /** Accessible label describing the generative ink wave artwork. */
  ariaLabel?: string;
  /** Optional foreground content overlaid above the ink wave field. */
  children?: React.ReactNode;
}

// Deterministic Mulberry32 PRNG for reproducible fine-art filament distribution
function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Precomputed permutation table for fast 2D gradient noise
const NOISE_PERM = (() => {
  const rand = createMulberry32(4219);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  return perm;
})();

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function grad2(hash: number, x: number, y: number): number {
  const h = hash & 7;
  const u = h < 4 ? x : y;
  const v = h < 4 ? y : x;
  return ((h & 1) !== 0 ? -u : u) + ((h & 2) !== 0 ? -2.0 * v : 2.0 * v);
}

function noise2D(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const X = xi & 255;
  const Y = yi & 255;
  const xf = x - xi;
  const yf = y - yi;
  const u = fade(xf);
  const v = fade(yf);

  const aa = NOISE_PERM[NOISE_PERM[X] + Y];
  const ab = NOISE_PERM[NOISE_PERM[X] + Y + 1];
  const ba = NOISE_PERM[NOISE_PERM[X + 1] + Y];
  const bb = NOISE_PERM[NOISE_PERM[X + 1] + Y + 1];

  const gAA = grad2(aa, xf, yf);
  const gBA = grad2(ba, xf - 1, yf);
  const gAB = grad2(ab, xf, yf - 1);
  const gBB = grad2(bb, xf - 1, yf - 1);

  const x1 = gAA + u * (gBA - gAA);
  const x2 = gAB + u * (gBB - gAB);
  return (x1 + v * (x2 - x1)) * 0.45;
}

interface CoreStrand {
  u: number;
  seed: number;
  lenJitter: number;
  alphaWeight: number;
  wiggle: number;
  bucket: number;
  edgeOffsetTop: number;
  edgeOffsetBot: number;
}

interface WispStrand {
  u: number;
  seed: number;
  dirRoll: number;
  lenFactor: number;
  wiggle: number;
  alphaWeight: number;
  yJitter: number;
  bucket: number;
}

interface GrainDot {
  u: number;
  ry: number;
  seed: number;
  size: number;
  bucket: number;
}

interface FilamentFieldData {
  coreStrands: CoreStrand[];
  wispStrands: WispStrand[];
  grainDots: GrainDot[];
}

function buildFilamentField(density: number): FilamentFieldData {
  const rand = createMulberry32(7731);
  const clampedDensity = Math.max(0.4, Math.min(1.6, density));

  const coreCount = Math.round(1350 * clampedDensity);
  const coreStrands: CoreStrand[] = new Array(coreCount);
  for (let i = 0; i < coreCount; i++) {
    const u = (i + rand()) / coreCount;
    const seed = rand() * 100;
    const alphaWeight = 0.45 + rand() * 0.55;
    coreStrands[i] = {
      u,
      seed,
      lenJitter: 0.78 + rand() * 0.5,
      alphaWeight,
      wiggle: 1.05 + rand() * 1.45,
      bucket: alphaWeight > 0.8 ? 3 : alphaWeight > 0.65 ? 2 : alphaWeight > 0.52 ? 1 : 0,
      edgeOffsetTop: noise2D(u * 36, seed * 0.2) * 0.032,
      edgeOffsetBot: noise2D(u * 36 + 17, seed * 0.2) * 0.032,
    };
  }

  const wispCount = Math.round(780 * clampedDensity);
  const wispStrands: WispStrand[] = new Array(wispCount);
  for (let i = 0; i < wispCount; i++) {
    const u = (i + rand()) / wispCount;
    const alphaWeight = 0.35 + rand() * 0.65;
    wispStrands[i] = {
      u,
      seed: rand() * 100,
      dirRoll: rand(),
      lenFactor: 0.42 + rand() * 0.88,
      wiggle: 1.4 + rand() * 1.8,
      alphaWeight,
      yJitter: (rand() - 0.5) * 0.04,
      bucket: alphaWeight > 0.78 ? 2 : alphaWeight > 0.55 ? 1 : 0,
    };
  }

  const grainCount = Math.round(3600 * clampedDensity);
  const grainDots: GrainDot[] = new Array(grainCount);
  for (let i = 0; i < grainCount; i++) {
    const ry = rand();
    grainDots[i] = {
      u: rand(),
      ry,
      seed: rand() * 100,
      size: 0.9 + rand() * 0.95,
      bucket: i % 3,
    };
  }

  return { coreStrands, wispStrands, grainDots };
}

interface WaveEnvelope {
  spine: number;
  halfTop: number;
  halfBot: number;
  coreDensity: number;
  upVeil: number;
  downVeil: number;
}

function sampleWaveEnvelope(u: number, time: number, amp: number): WaveEnvelope {
  const drift1 = Math.sin(time * 0.55) * 0.018;
  const drift2 = Math.cos(time * 0.42 + 1.1) * 0.015;
  const breathe = 1 + Math.sin(time * 0.38) * 0.045;

  const uLeft = 0.065 + drift1 * 0.5;
  const uMid = 0.42 + drift2 * 0.6;
  const uRight = 0.795 - drift1 * 0.5;
  const uPinch = 0.272 + drift2 * 0.35;
  const uGap = 0.635 - drift1 * 0.35;

  const leftLobe = Math.exp(-Math.pow((u - uLeft) / 0.165, 2));
  const midLobe = Math.exp(-Math.pow((u - uMid) / 0.125, 2));
  const rightLobe = Math.exp(-Math.pow((u - uRight) / 0.105, 2));
  const pinch = Math.exp(-Math.pow((u - uPinch) / 0.044, 2));
  const gap = Math.exp(-Math.pow((u - uGap) / 0.072, 2));

  const harmonic =
    Math.sin(u * Math.PI * 2.1 + time * 0.45) * 0.022 +
    Math.sin(u * Math.PI * 4.2 - time * 0.3) * 0.009;

  const spine =
    0.478 +
    (-0.085 * leftLobe + 0.132 * midLobe - 0.118 * rightLobe + harmonic) *
      amp *
      breathe;

  const pinchFactor = 1 - 0.74 * pinch;
  const gapTopFactor = 1 - 0.34 * gap;
  const gapBotFactor = 1 - 0.42 * gap;

  const halfTop =
    (0.036 + 0.095 * leftLobe + 0.078 * midLobe + 0.102 * rightLobe) *
    pinchFactor *
    gapTopFactor *
    amp;

  const halfBot =
    (0.038 + 0.102 * leftLobe + 0.088 * midLobe + 0.098 * rightLobe) *
    pinchFactor *
    gapBotFactor *
    amp;

  const maxLobe = Math.max(leftLobe, midLobe * 0.94, rightLobe);
  const coreDensity = Math.max(0.16, Math.min(1.0, 0.3 + 0.74 * maxLobe - 0.28 * gap));

  const upVeil =
    (0.275 * Math.exp(-Math.pow((u - (0.49 + drift1 * 0.4)) / 0.155, 2)) + 0.032) *
    amp;

  const downVeil =
    (0.195 * Math.exp(-Math.pow((u - (0.125 + drift1 * 0.3)) / 0.095, 2)) +
      0.07 * Math.exp(-Math.pow((u - uMid) / 0.09, 2)) +
      0.15 * Math.exp(-Math.pow((u - (0.765 - drift2 * 0.3)) / 0.105, 2)) +
      0.024) *
    amp;

  return { spine, halfTop, halfBot, coreDensity, upVeil, downVeil };
}

function parseRgbString(colorStr: string): [number, number, number] {
  const match = colorStr.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (match) {
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return [38, 38, 38];
}

export const InkWaveField = React.forwardRef<HTMLDivElement, InkWaveFieldProps>(
  function InkWaveField(
    {
      theme = "auto",
      speed = 1,
      density = 1,
      amplitude = 1,
      interactive = true,
      ariaLabel = "Generative charcoal ink filament wave artwork",
      className,
      children,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const labelId = `ink-wave-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    const configRef = useRef({
      speed,
      amplitude,
      interactive,
      reducedMotion: false,
    });
    configRef.current = {
      speed: Number.isFinite(speed) ? Math.max(0, Math.min(3, speed)) : 1,
      amplitude: Number.isFinite(amplitude) ? Math.max(0.4, Math.min(1.5, amplitude)) : 1,
      interactive: Boolean(interactive),
      reducedMotion: prefersReducedMotion,
    };

    const inkRgbRef = useRef<[number, number, number]>([38, 38, 38]);
    const fieldRef = useRef<FilamentFieldData>(buildFilamentField(density));
    const pointerRef = useRef({
      active: false,
      targetX: 0.5,
      targetY: 0.5,
      x: 0.5,
      y: 0.5,
      strength: 0,
    });

    useEffect(() => {
      const safeDensity = Number.isFinite(density) ? Math.max(0.4, Math.min(1.6, density)) : 1;
      fieldRef.current = buildFilamentField(safeDensity);
    }, [density]);

    useEffect(() => {
      if (typeof window === "undefined" || !window.matchMedia) return;
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => setPrefersReducedMotion(mq.matches);
      update();
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }, []);

    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) return;

      let width = 0;
      let height = 0;
      let dpr = 1;
      let rafId = 0;
      let lastTs = 0;
      let simTime = 0;

      const resize = () => {
        const rect = container.getBoundingClientRect();
        width = Math.max(1, Math.round(rect.width));
        height = Math.max(1, Math.round(rect.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const drawFrame = (t: number) => {
        if (width <= 0 || height <= 0) return;

        const computed = window.getComputedStyle(canvas).color;
        inkRgbRef.current = parseRgbString(computed);
        const [r, g, b] = inkRgbRef.current;

        ctx.clearRect(0, 0, width, height);

        const { amplitude: amp, interactive: isInteractive, reducedMotion } = configRef.current;
        const ptr = pointerRef.current;

        const targetStrength = !reducedMotion && isInteractive && ptr.active ? 1 : 0;
        ptr.strength += (targetStrength - ptr.strength) * 0.1;
        ptr.x += (ptr.targetX - ptr.x) * 0.14;
        ptr.y += (ptr.targetY - ptr.y) * 0.14;

        const ptrPxX = ptr.x * width;
        const ptrPxY = ptr.y * height;
        const ptrRadius = Math.min(width, height) * 0.22;
        const ptrRadiusSq = ptrRadius * ptrRadius;
        const usePtr = !reducedMotion && ptr.strength > 0.005;

        const { coreStrands, wispStrands, grainDots } = fieldRef.current;
        const noiseTime = t * 0.22;

        // 1. Core charcoal filaments (batched into 4 opacity passes)
        const coreAlphas = [0.24, 0.42, 0.62, 0.82];
        const coreWidths = [1.0, 1.15, 1.3, 1.45];

        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let bucket = 0; bucket < 4; bucket++) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${coreAlphas[bucket]})`;
          ctx.lineWidth = coreWidths[bucket];

          for (let i = 0; i < coreStrands.length; i++) {
            const s = coreStrands[i];
            if (s.bucket !== bucket) continue;

            const env = sampleWaveEnvelope(s.u, t, amp);
            if (env.coreDensity < 0.28 && bucket === 3) continue;

            const yTop = (env.spine - (env.halfTop * s.lenJitter + s.edgeOffsetTop)) * height;
            const yBot = (env.spine + (env.halfBot * s.lenJitter + s.edgeOffsetBot)) * height;
            const span = yBot - yTop;
            if (span < 3) continue;

            const segs = 12;
            const dy = span / segs;
            let cx = s.u * width;
            let cy = yTop;

            ctx.moveTo(cx, cy);
            for (let k = 1; k <= segs; k++) {
              cy = yTop + k * dy;
              const n1 = noise2D(cx * 0.022 + s.seed * 0.08 + noiseTime, cy * 0.022);
              const n2 = noise2D(cx * 0.078 + s.seed, cy * 0.078 - noiseTime * 0.7);
              cx += n1 * s.wiggle * 1.45 + n2 * 0.9;

              let drawX = cx;
              let drawY = cy;
              if (usePtr) {
                const dxp = drawX - ptrPxX;
                const dyp = drawY - ptrPxY;
                const dSq = dxp * dxp + dyp * dyp;
                if (dSq < ptrRadiusSq && dSq > 0.01) {
                  const dist = Math.sqrt(dSq);
                  const push = Math.pow(1 - dist / ptrRadius, 2) * 28 * ptr.strength;
                  drawX += (dxp / dist) * push;
                  drawY += (dyp / dist) * push * 0.55;
                }
              }

              ctx.lineTo(drawX, drawY);
            }
          }
          ctx.stroke();
        }

        // 2. Curly upward veil and hanging ink tendrils (batched into 3 hairline passes)
        const wispAlphas = [0.22, 0.38, 0.58];
        const wispWidths = [0.65, 0.78, 0.92];

        for (let bucket = 0; bucket < 3; bucket++) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${wispAlphas[bucket]})`;
          ctx.lineWidth = wispWidths[bucket];

          for (let i = 0; i < wispStrands.length; i++) {
            const w = wispStrands[i];
            if (w.bucket !== bucket) continue;

            const env = sampleWaveEnvelope(w.u, t, amp);
            const upRatio = env.upVeil / (env.upVeil + env.downVeil + 0.001);
            const dir = w.dirRoll < upRatio ? -1 : 1;
            const maxLen = (dir < 0 ? env.upVeil : env.downVeil) * w.lenFactor * height;
            if (maxLen < 12) continue;

            const segs = 14;
            const dy = (dir * maxLen) / segs;
            let cx = w.u * width;
            let cy =
              (env.spine +
                dir * (dir > 0 ? env.halfBot * 0.32 : env.halfTop * 0.32) +
                w.yJitter) *
              height;

            ctx.moveTo(cx, cy);
            for (let k = 1; k <= segs; k++) {
              const frac = k / segs;
              cy += dy;
              const n1 = noise2D(cx * 0.02 + w.seed * 0.1 + noiseTime * 0.85, cy * 0.02);
              const n2 = noise2D(cx * 0.075 + w.seed, cy * 0.075 - noiseTime * 0.6);
              cx += (n1 * w.wiggle * 1.9 + n2 * 1.3) * (0.6 + frac * 0.8);

              let drawX = cx;
              let drawY = cy;
              if (usePtr) {
                const dxp = drawX - ptrPxX;
                const dyp = drawY - ptrPxY;
                const dSq = dxp * dxp + dyp * dyp;
                if (dSq < ptrRadiusSq && dSq > 0.01) {
                  const dist = Math.sqrt(dSq);
                  const push = Math.pow(1 - dist / ptrRadius, 2) * 36 * ptr.strength;
                  drawX += (dxp / dist) * push;
                  drawY += (dyp / dist) * push * 0.65;
                }
              }

              ctx.lineTo(drawX, drawY);
            }
          }
          ctx.stroke();
        }

        // 3. Charcoal stipple grain
        const grainAlphas = [0.22, 0.44, 0.72];
        for (let bucket = 0; bucket < 3; bucket++) {
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${grainAlphas[bucket]})`;
          for (let i = 0; i < grainDots.length; i++) {
            const d = grainDots[i];
            if (d.bucket !== bucket) continue;

            const env = sampleWaveEnvelope(d.u, t, amp);
            const tSigned = d.ry * 2 - 1;
            const tShaped = Math.sign(tSigned) * Math.pow(Math.abs(tSigned), 0.82);

            const yNorm =
              tShaped < 0
                ? env.spine + tShaped * (env.halfTop + env.upVeil * 0.48)
                : env.spine + tShaped * (env.halfBot + env.downVeil * 0.42);

            const sway = noise2D(d.u * 18 + noiseTime, yNorm * 16 + d.seed * 0.05) * 10;
            let px = d.u * width + sway;
            let py = yNorm * height;

            if (usePtr) {
              const dxp = px - ptrPxX;
              const dyp = py - ptrPxY;
              const dSq = dxp * dxp + dyp * dyp;
              if (dSq < ptrRadiusSq && dSq > 0.01) {
                const dist = Math.sqrt(dSq);
                const push = Math.pow(1 - dist / ptrRadius, 2) * 30 * ptr.strength;
                px += (dxp / dist) * push;
                py += (dyp / dist) * push * 0.6;
              }
            }

            ctx.fillRect(px, py, d.size, d.size * 1.35);
          }
        }
      };

      const tick = (ts: number) => {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        const { speed: spd, reducedMotion } = configRef.current;
        if (!reducedMotion && spd > 0) {
          simTime += dt * spd;
        }

        drawFrame(simTime);

        if (!reducedMotion) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      resize();
      const resizeObserver = new ResizeObserver(() => {
        resize();
        drawFrame(simTime);
      });
      resizeObserver.observe(container);

      const themeObserver = new MutationObserver(() => {
        drawFrame(simTime);
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class", "data-theme", "style"],
      });

      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onSchemeChange = () => drawFrame(simTime);
      mq.addEventListener("change", onSchemeChange);

      if (prefersReducedMotion) {
        drawFrame(0);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }

      return () => {
        window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        themeObserver.disconnect();
        mq.removeEventListener("change", onSchemeChange);
      };
    }, [theme, density, amplitude, prefersReducedMotion]);

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!configRef.current.interactive || configRef.current.reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerRef.current.active = true;
      pointerRef.current.targetX = (e.clientX - rect.left) / rect.width;
      pointerRef.current.targetY = (e.clientY - rect.top) / rect.height;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    const surfaceThemeClasses =
      theme === "light"
        ? "bg-[#f5f5f5] text-[#262626]"
        : theme === "dark"
          ? "bg-zinc-950 text-zinc-200"
          : "bg-[#f5f5f5] text-[#262626] dark:bg-zinc-950 dark:text-zinc-200";

    return (
      <div
        ref={(node) => {
          containerRef.current = node;
          if (typeof ref === "function") {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        role="img"
        aria-labelledby={labelId}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          "relative w-full h-full min-h-[360px] overflow-hidden select-none",
          surfaceThemeClasses,
          className
        )}
        {...rest}
      >
        <span id={labelId} className="sr-only">
          {ariaLabel}
        </span>

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block w-full h-full pointer-events-none"
        />

        {children ? (
          <div className="relative z-10 w-full h-full">{children}</div>
        ) : null}
      </div>
    );
  }
);

InkWaveField.displayName = "InkWaveField";

export { InkWaveField as component, InkWaveField as Component };
export default InkWaveField;