"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";

function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(" ");
}

export type KineticEchoPalette =
  | "cobalt"
  | "violet"
  | "emerald"
  | "amber"
  | "crimson";

export type KineticEchoDirection = "outward" | "inward";

export type KineticEchoAnchorMode =
  | "alternating"
  | "bottom-left"
  | "top-right"
  | "center";

export interface KineticEchoTextProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Short text, numeral, or monogram to render (1–8 characters recommended). */
  text?: string;
  /** Number of concentric telescopic echo layers per character (3–14). */
  layers?: number;
  /** Playback speed multiplier (1 = 0.5s per echo step; 0 pauses). */
  speed?: number;
  /** Direction of the infinite telescopic motion. */
  direction?: KineticEchoDirection;
  /** Luminous optical color palette. */
  palette?: KineticEchoPalette;
  /** Corner or center anchor mode for each character's expansion origin. */
  anchorMode?: KineticEchoAnchorMode;
  /** Whether the animation is actively playing. */
  playing?: boolean;
  /** Font family stack used to rasterize the glyph sprites. */
  fontFamily?: string;
  /** Gap between characters as a ratio of glyph height (default 0.025). */
  letterGap?: number;
}

interface ColorStop {
  t: number;
  c: [number, number, number];
}

interface PaletteSpec {
  deep: ColorStop[];
  mist: ColorStop[];
  rim: [number, number, number];
  shadow: string;
}

const PALETTES: Record<KineticEchoPalette, PaletteSpec> = {
  cobalt: {
    deep: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.14, c: [216, 228, 255] },
      { t: 0.32, c: [128, 166, 255] },
      { t: 0.55, c: [28, 108, 252] },
      { t: 0.78, c: [2, 62, 198] },
      { t: 0.92, c: [0, 24, 92] },
      { t: 1.0, c: [0, 6, 28] },
    ],
    mist: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.25, c: [232, 238, 255] },
      { t: 0.55, c: [178, 198, 255] },
      { t: 0.85, c: [128, 162, 255] },
      { t: 1.0, c: [96, 138, 252] },
    ],
    rim: [222, 234, 255],
    shadow: "rgba(0, 6, 28, 0.62)",
  },
  violet: {
    deep: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.14, c: [236, 224, 255] },
      { t: 0.34, c: [178, 138, 255] },
      { t: 0.58, c: [124, 58, 237] },
      { t: 0.8, c: [76, 29, 149] },
      { t: 0.94, c: [38, 12, 84] },
      { t: 1.0, c: [15, 4, 38] },
    ],
    mist: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.28, c: [242, 232, 255] },
      { t: 0.6, c: [204, 178, 255] },
      { t: 1.0, c: [154, 114, 250] },
    ],
    rim: [236, 224, 255],
    shadow: "rgba(18, 4, 42, 0.62)",
  },
  emerald: {
    deep: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.14, c: [212, 252, 236] },
      { t: 0.34, c: [92, 232, 182] },
      { t: 0.58, c: [16, 185, 129] },
      { t: 0.8, c: [4, 110, 82] },
      { t: 0.94, c: [2, 52, 40] },
      { t: 1.0, c: [1, 22, 18] },
    ],
    mist: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.28, c: [224, 252, 240] },
      { t: 0.6, c: [152, 240, 206] },
      { t: 1.0, c: [82, 212, 168] },
    ],
    rim: [214, 252, 238],
    shadow: "rgba(2, 28, 22, 0.62)",
  },
  amber: {
    deep: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.14, c: [255, 240, 212] },
      { t: 0.34, c: [252, 198, 96] },
      { t: 0.58, c: [245, 134, 14] },
      { t: 0.8, c: [168, 68, 6] },
      { t: 0.94, c: [84, 28, 2] },
      { t: 1.0, c: [38, 12, 0] },
    ],
    mist: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.28, c: [255, 244, 220] },
      { t: 0.6, c: [254, 214, 142] },
      { t: 1.0, c: [248, 172, 74] },
    ],
    rim: [255, 242, 214],
    shadow: "rgba(38, 12, 0, 0.62)",
  },
  crimson: {
    deep: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.14, c: [255, 220, 230] },
      { t: 0.34, c: [255, 122, 158] },
      { t: 0.58, c: [225, 29, 72] },
      { t: 0.8, c: [136, 12, 44] },
      { t: 0.94, c: [68, 4, 22] },
      { t: 1.0, c: [28, 2, 10] },
    ],
    mist: [
      { t: 0.0, c: [255, 255, 255] },
      { t: 0.28, c: [255, 228, 236] },
      { t: 0.6, c: [255, 166, 192] },
      { t: 1.0, c: [246, 102, 142] },
    ],
    rim: [255, 224, 234],
    shadow: "rgba(36, 2, 14, 0.62)",
  },
};

interface GlyphSprite {
  deep: HTMLCanvasElement;
  mist: HTMLCanvasElement;
  inkW: number;
  inkH: number;
  pad: number;
  isSpace: boolean;
}

/** 1D separable box blur pass (O(W*H), cross-browser deterministic Gaussian approximation). */
function boxBlurPass(
  src: Float32Array,
  dst: Float32Array,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.max(1, Math.round(radius));
  const inv = 1 / (r * 2 + 1);
  const tmp = new Float32Array(w * h);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = src[row] * (r + 1);
    for (let x = 1; x <= r; x++) {
      sum += src[row + Math.min(w - 1, x)];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum * inv;
      const addIdx = Math.min(w - 1, x + r + 1);
      const subIdx = Math.max(0, x - r);
      sum += src[row + addIdx] - src[row + subIdx];
    }
  }

  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sum = tmp[x] * (r + 1);
    for (let y = 1; y <= r; y++) {
      sum += tmp[Math.min(h - 1, y) * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum * inv;
      const addIdx = Math.min(h - 1, y + r + 1);
      const subIdx = Math.max(0, y - r);
      sum += tmp[addIdx * w + x] - tmp[subIdx * w + x];
    }
  }
}

function sampleRamp(
  stops: ColorStop[],
  u: number
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, u));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const f = (clamped - a.t) / (b.t - a.t || 1);
      return [
        Math.round(a.c[0] + (b.c[0] - a.c[0]) * f),
        Math.round(a.c[1] + (b.c[1] - a.c[1]) * f),
        Math.round(a.c[2] + (b.c[2] - a.c[2]) * f),
      ];
    }
  }
  return stops[stops.length - 1].c;
}

function buildGlyphSprite(
  ch: string,
  paletteSpec: PaletteSpec,
  fontFamily: string
): GlyphSprite {
  const emptyCanvas = document.createElement("canvas");
  emptyCanvas.width = 1;
  emptyCanvas.height = 1;

  if (ch.trim().length === 0) {
    return {
      deep: emptyCanvas,
      mist: emptyCanvas,
      inkW: 120,
      inkH: 340,
      pad: 0,
      isSpace: true,
    };
  }

  const tmpW = 420;
  const tmpH = 500;
  const tmp = document.createElement("canvas");
  tmp.width = tmpW;
  tmp.height = tmpH;
  const tctx = tmp.getContext("2d", { willReadFrequently: true });
  if (!tctx) {
    return {
      deep: emptyCanvas,
      mist: emptyCanvas,
      inkW: 200,
      inkH: 340,
      pad: 0,
      isSpace: true,
    };
  }

  tctx.clearRect(0, 0, tmpW, tmpH);
  tctx.fillStyle = "#ffffff";
  tctx.font = `900 380px ${fontFamily}`;
  tctx.textAlign = "center";
  tctx.textBaseline = "middle";
  tctx.fillText(ch, tmpW / 2, tmpH / 2 + 10);

  const imgData = tctx.getImageData(0, 0, tmpW, tmpH);
  const d = imgData.data;

  let minX = tmpW;
  let minY = tmpH;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < tmpH; y++) {
    for (let x = 0; x < tmpW; x++) {
      if (d[(y * tmpW + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return {
      deep: emptyCanvas,
      mist: emptyCanvas,
      inkW: 140,
      inkH: 340,
      pad: 0,
      isSpace: true,
    };
  }

  const pad = 16;
  const inkW = maxX - minX + 1;
  const inkH = maxY - minY + 1;
  const w = inkW + pad * 2;
  const h = inkH + pad * 2;

  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = w;
  baseCanvas.height = h;
  const bctx = baseCanvas.getContext("2d", { willReadFrequently: true });
  if (!bctx) {
    return {
      deep: emptyCanvas,
      mist: emptyCanvas,
      inkW,
      inkH,
      pad,
      isSpace: false,
    };
  }
  bctx.drawImage(tmp, minX, minY, inkW, inkH, pad, pad, inkW, inkH);

  const cropped = bctx.getImageData(0, 0, w, h).data;
  const total = w * h;
  const maskF = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    maskF[i] = cropped[i * 4 + 3] / 255;
  }

  // Three-pass separable box blur produces a silky Gaussian inner-glow field
  const blurRadius = Math.max(8, Math.round(Math.min(inkW, inkH) * 0.082));
  const bufA = new Float32Array(total);
  const bufB = new Float32Array(total);
  boxBlurPass(maskF, bufA, w, h, blurRadius);
  boxBlurPass(bufA, bufB, w, h, blurRadius);
  boxBlurPass(bufB, bufA, w, h, Math.max(4, Math.round(blurRadius * 0.7)));

  // Soft outer rim halo field
  const rimField = new Float32Array(total);
  boxBlurPass(maskF, rimField, w, h, 4);

  const renderVariant = (stops: ColorStop[], rimOpacity: number) => {
    const outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    const octx = outCanvas.getContext("2d");
    if (!octx) return outCanvas;

    const outImg = octx.createImageData(w, h);
    const od = outImg.data;
    const [rr, rg, rb] = paletteSpec.rim;

    for (let i = 0; i < total; i++) {
      const alphaByte = cropped[i * 4 + 3];
      const idx4 = i * 4;
      if (alphaByte > 0) {
        // Interior Gaussian falloff: ~0.46 at edge -> ~0.99 at stroke core
        const raw = Math.max(0, Math.min(1, (bufA[i] - 0.45) / 0.53));
        const u = Math.pow(raw, 0.78);
        const [r, g, b] = sampleRamp(stops, u);
        od[idx4] = r;
        od[idx4 + 1] = g;
        od[idx4 + 2] = b;
        od[idx4 + 3] = alphaByte;
      } else {
        const halo = rimField[i];
        if (halo > 0.02) {
          const glow = Math.pow(Math.min(1, halo * 1.45), 1.65) * rimOpacity;
          od[idx4] = rr;
          od[idx4 + 1] = rg;
          od[idx4 + 2] = rb;
          od[idx4 + 3] = Math.round(glow * 255);
        }
      }
    }

    octx.putImageData(outImg, 0, 0);
    return outCanvas;
  };

  return {
    deep: renderVariant(paletteSpec.deep, 0.58),
    mist: renderVariant(paletteSpec.mist, 0.74),
    inkW,
    inkH,
    pad,
    isSpace: false,
  };
}

export const KineticEchoText = React.forwardRef<
  HTMLDivElement,
  KineticEchoTextProps
>(
  (
    {
      text = "25",
      layers = 8,
      speed = 1,
      direction = "outward",
      palette = "cobalt",
      anchorMode = "alternating",
      playing = true,
      fontFamily = '"Inter Display", "Inter", "Plus Jakarta Sans", "Helvetica Neue", Arial, sans-serif',
      letterGap = 0.025,
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const labelId = useId().replace(/:/g, "");
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const spritesRef = useRef<GlyphSprite[]>([]);
    const phaseRef = useRef<number>(0.25);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [fontEpoch, setFontEpoch] = useState(0);

    const safeText = useMemo(() => {
      const trimmed = (text ?? "25").slice(0, 12);
      return trimmed.length > 0 ? trimmed : "25";
    }, [text]);

    const safeLayers = useMemo(
      () => Math.max(3, Math.min(14, Math.round(layers))),
      [layers]
    );

    const safeSpeed = useMemo(
      () => Math.max(0, Math.min(4, Number.isFinite(speed) ? speed : 1)),
      [speed]
    );

    const paletteSpec = useMemo(
      () => PALETTES[palette] ?? PALETTES.cobalt,
      [palette]
    );

    // Detect prefers-reduced-motion
    useEffect(() => {
      if (typeof window === "undefined" || !window.matchMedia) return;
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => setReducedMotion(mq.matches);
      update();
      mq.addEventListener?.("change", update);
      return () => mq.removeEventListener?.("change", update);
    }, []);

    // Re-bake glyph sprites once web fonts finish loading
    useEffect(() => {
      if (typeof document === "undefined" || !("fonts" in document)) return;
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (!cancelled) setFontEpoch((n) => n + 1);
      });
      return () => {
        cancelled = true;
      };
    }, [fontFamily]);

    // Pre-compute high-res Gaussian inner-glow glyph sprites per character
    useEffect(() => {
      if (typeof document === "undefined") return;
      const chars = Array.from(safeText);
      spritesRef.current = chars.map((ch) =>
        buildGlyphSprite(ch, paletteSpec, fontFamily)
      );
    }, [safeText, paletteSpec, fontFamily, fontEpoch]);

    // Render loop + ResizeObserver
    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      let cssW = container.clientWidth || 520;
      let cssH = container.clientHeight || 380;

      const syncCanvasSize = () => {
        cssW = Math.max(120, container.clientWidth || 520);
        cssH = Math.max(120, container.clientHeight || 380);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      syncCanvasSize();

      const drawFrame = (phase: number) => {
        ctx.clearRect(0, 0, cssW, cssH);
        const sprites = spritesRef.current;
        if (sprites.length === 0) return;

        // Compute normalized aspect widths so the entire string fits cleanly with margin
        const aspectWidths = sprites.map((sp) => sp.inkW / Math.max(1, sp.inkH));
        const totalAspectW =
          aspectWidths.reduce((acc, w) => acc + w, 0) +
          Math.max(0, sprites.length - 1) * letterGap;

        const padXOuter = cssW * 0.06;
        const padYOuter = cssH * 0.08;
        const availW = Math.max(40, cssW - padXOuter * 2);
        const availH = Math.max(40, cssH - padYOuter * 2);

        const targetH = Math.min(availH, availW / Math.max(0.2, totalAspectW));
        const gapPx = targetH * letterGap;
        const glyphWidths = aspectWidths.map((aw) => aw * targetH);
        const totalW =
          glyphWidths.reduce((acc, w) => acc + w, 0) +
          Math.max(0, sprites.length - 1) * gapPx;

        let cursorX = (cssW - totalW) / 2;
        const baseY = (cssH - targetH) / 2;

        for (let charIdx = 0; charIdx < sprites.length; charIdx++) {
          const sp = sprites[charIdx];
          const tw = glyphWidths[charIdx];
          const th = targetH;

          if (!sp.isSpace) {
            let ax = 0;
            let ay = 1;
            if (anchorMode === "alternating") {
              ax = charIdx % 2 === 0 ? 0 : 1;
              ay = charIdx % 2 === 0 ? 1 : 0;
            } else if (anchorMode === "bottom-left") {
              ax = 0;
              ay = 1;
            } else if (anchorMode === "top-right") {
              ax = 1;
              ay = 0;
            } else {
              ax = 0.5;
              ay = 0.5;
            }

            const drawLayer = (
              scale: number,
              alpha: number,
              castShadow: boolean
            ) => {
              const dw = tw * scale;
              const dh = th * scale;
              if (dw < 2 || dh < 2) return;

              const padX = (sp.pad / Math.max(1, sp.inkW)) * dw;
              const padY = (sp.pad / Math.max(1, sp.inkH)) * dh;
              const dx = cursorX + ax * (tw - dw);
              const dy = baseY + ay * (th - dh);

              // Smaller emerging layers glow with milky luminous mist; outer layers deepen to rich core
              const mistMix = Math.max(
                0,
                Math.min(1, 1 - (scale - 0.14) / 0.46)
              );

              ctx.save();
              if (castShadow) {
                ctx.shadowColor = paletteSpec.shadow;
                ctx.shadowBlur = Math.max(2, 11 * scale);
                ctx.shadowOffsetX =
                  (ax === 0 ? 2.5 : ax === 1 ? -2.5 : 0) * scale;
                ctx.shadowOffsetY =
                  (ay === 1 ? -2.5 : ay === 0 ? 2.5 : 0) * scale;
              }

              if (mistMix < 0.98) {
                ctx.globalAlpha = alpha * (1 - mistMix * 0.82);
                ctx.drawImage(
                  sp.deep,
                  dx - padX,
                  dy - padY,
                  dw + padX * 2,
                  dh + padY * 2
                );
              }
              if (mistMix > 0.02) {
                ctx.shadowColor = "transparent";
                ctx.globalAlpha = alpha * mistMix;
                ctx.drawImage(
                  sp.mist,
                  dx - padX,
                  dy - padY,
                  dw + padX * 2,
                  dh + padY * 2
                );
              }
              ctx.restore();
            };

            // 1. Outermost full-scale shell keeps outer silhouette rock-solid
            drawLayer(1.0, 1.0, false);

            // 2. Concentric nested layers drawn back-to-front (largest -> smallest)
            const effectivePhase =
              direction === "inward" ? (1 - phase) % 1 : phase;

            for (let i = safeLayers - 1; i >= 0; i--) {
              const t = (i + effectivePhase) / safeLayers;
              const s = Math.pow(t, 1.04);
              if (s < 0.04) continue;
              const fadeIn = s < 0.11 ? (s - 0.04) / 0.07 : 1;
              drawLayer(s, fadeIn, true);
            }
          }

          cursorX += tw + gapPx;
        }
      };

      const ro = new ResizeObserver(() => {
        syncCanvasSize();
        drawFrame(phaseRef.current);
      });
      ro.observe(container);

      const shouldAnimate = playing && !reducedMotion && safeSpeed > 0;
      if (!shouldAnimate) {
        drawFrame(phaseRef.current);
        return () => ro.disconnect();
      }

      let rafId = 0;
      let lastTime = performance.now();
      const stepDurationMs = 500; // Matches 0.5s/step (12.5 frames @ 25fps) reference rhythm

      const tick = (now: number) => {
        const dt = Math.min(64, now - lastTime);
        lastTime = now;
        phaseRef.current =
          (phaseRef.current + (dt / stepDurationMs) * safeSpeed) % 1;
        drawFrame(phaseRef.current);
        rafId = window.requestAnimationFrame(tick);
      };

      drawFrame(phaseRef.current);
      rafId = window.requestAnimationFrame(tick);

      return () => {
        window.cancelAnimationFrame(rafId);
        ro.disconnect();
      };
    }, [
      safeText,
      safeLayers,
      safeSpeed,
      direction,
      paletteSpec,
      anchorMode,
      playing,
      reducedMotion,
      letterGap,
      fontEpoch,
    ]);

    const setMergedRef = (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    return (
      <div
        ref={setMergedRef}
        role="img"
        aria-labelledby={labelId}
        className={cn(
          "relative flex w-full h-[360px] sm:h-[440px] items-center justify-center select-none overflow-hidden tabular-nums text-foreground dark:text-white",
          className
        )}
        style={style}
        {...rest}
      >
        <span id={labelId} className="sr-only">
          {safeText}
        </span>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full drop-shadow-[0_10px_24px_rgba(2,24,80,0.22)] dark:drop-shadow-none"
        />
      </div>
    );
  }
);

KineticEchoText.displayName = "KineticEchoText";

export { KineticEchoText as component, KineticEchoText as Component };
export default KineticEchoText;