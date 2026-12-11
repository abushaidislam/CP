"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type PixelLeafTreeTheme = "auto" | "light" | "dark";
export type PixelLeafTreeSeason = "summer" | "autumn" | "sakura" | "frost";

export interface PixelLeafTreeProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Color theme mode. Defaults to "auto" to follow host light/dark mode. */
  theme?: PixelLeafTreeTheme;
  /** Botanical foliage palette preset. Defaults to "summer" matching the reference. */
  season?: PixelLeafTreeSeason;
  /** Ambient rightward wind force (0 = calm, 1 = strong continuous gust). */
  windStrength?: number;
  /** Pointer disturbance radius in logical pixel-art units (8 to 48). */
  brushRadius?: number;
  /** Automatically regrow shed leaves after a brief pause. */
  autoRegrow?: boolean;
  /** Delay in seconds before shed leaves begin regrowing when autoRegrow is enabled. */
  regrowDelay?: number;
  /** Enables pointer hover/drag leaf shedding and click-to-gust/regrow interaction. */
  interactive?: boolean;
  /** Deterministic PRNG seed controlling branch and foliage layout. */
  seed?: number;
  /** Accessible label describing the interactive pixel-art tree. */
  ariaLabel?: string;
  /** Callback fired when the ratio of attached canopy leaves changes significantly. */
  onCanopyChange?: (attachedRatio: number) => void;
  /** Optional foreground overlay content. */
  children?: React.ReactNode;
}

// Logical pixel-art buffer dimensions (crisp retro pixel grid, scaled via nearest-neighbor)
const GRID_W = 240;
const GRID_H = 180;
const TREE_CX = 120;
const GROUND_Y = 158;

// Deterministic Mulberry32 PRNG
function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SeasonPalette {
  /** 8-step leaf ramp from deepest shadow [0] to brightest top-left highlight [7] */
  leaves: readonly string[];
  /** 4-step grass/ground pad ramp from deep shadow [0] to sunlit highlight [3] */
  grass: readonly string[];
  /** 5-step bark ramp from deep espresso shadow [0] to sunlit warm bark [4] */
  bark: readonly string[];
}

const SEASON_PALETTES: Record<PixelLeafTreeSeason, SeasonPalette> = {
  summer: {
    leaves: [
      "#10220a",
      "#18320f",
      "#234715",
      "#315d1c",
      "#447724",
      "#5d942e",
      "#7cb33b",
      "#a3cf52",
    ],
    grass: ["#1f3411", "#35531a", "#587d28", "#7ca239"],
    bark: ["#24140a", "#382012", "#52321d", "#6e462a", "#8b5e3c"],
  },
  autumn: {
    leaves: [
      "#36140c",
      "#521d11",
      "#732914",
      "#963817",
      "#ba4d1b",
      "#d96c22",
      "#eb922f",
      "#f7bc48",
    ],
    grass: ["#3d2614", "#5c3b1e", "#825829", "#a87938"],
    bark: ["#24140b", "#382012", "#4e2e1a", "#694126", "#825535"],
  },
  sakura: {
    leaves: [
      "#4f1d32",
      "#6e2b47",
      "#8f3e5f",
      "#b05579",
      "#cf7296",
      "#e694b4",
      "#f5b8cf",
      "#fde0eb",
    ],
    grass: ["#243819", "#3c5927", "#5c7d3b", "#82a152"],
    bark: ["#26181a", "#3b2629", "#52373b", "#6b4a4f", "#856167"],
  },
  frost: {
    leaves: [
      "#182c3b",
      "#244154",
      "#335870",
      "#48728c",
      "#638fa8",
      "#86b0c7",
      "#b0d2e3",
      "#dff0f7",
    ],
    grass: ["#2c3e4d", "#455e70", "#6c8799", "#9cb4c4"],
    bark: ["#1f1c1d", "#332e30", "#4a4345", "#635a5c", "#7d7375"],
  },
};

interface LeafParticle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0 = attached, 1 = falling, 2 = settled, 3 = regrowing */
  state: number;
  /** 0..7 index into SeasonPalette.leaves */
  shadeIdx: number;
  /** 0 = behind branches, 1 = front canopy */
  layer: number;
  /** 0..2 shape variant */
  shape: number;
  /** Ground landing Y coordinate */
  groundY: number;
  /** Individual flutter phase */
  phase: number;
  /** Individual flutter frequency */
  freq: number;
  /** Time spent in current non-attached state */
  timer: number;
  /** Distance from canopy core (0..1) for inner-to-outer regrowth waves */
  radialNorm: number;
  /** Delay before regrowing pops in */
  regrowOffset: number;
}

interface BranchSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  r0: number;
  r1: number;
  depth: number;
}

interface FoliageLobe {
  x: number;
  y: number;
  rx: number;
  ry: number;
  layer: number;
  brightnessBias: number;
}

interface TreeModel {
  branches: BranchSegment[];
  leaves: LeafParticle[];
}

function drawPixelDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  bark: readonly string[]
): void {
  const rInt = Math.ceil(radius);
  const rSq = radius * radius;
  const xStart = Math.round(cx - rInt);
  const xEnd = Math.round(cx + rInt);
  const yStart = Math.round(cy - rInt);
  const yEnd = Math.round(cy + rInt);

  for (let py = yStart; py <= yEnd; py++) {
    const dy = py - cy;
    for (let px = xStart; px <= xEnd; px++) {
      const dx = px - cx;
      if (dx * dx + dy * dy <= rSq + 0.15) {
        const nx = radius > 0.6 ? dx / radius : 0;
        const ny = radius > 0.6 ? dy / radius : 0;
        const light = -nx * 0.72 - ny * 0.35;
        let idx = 2;
        if (light > 0.42) idx = 4;
        else if (light > 0.12) idx = 3;
        else if (light < -0.45) idx = 0;
        else if (light < -0.15) idx = 1;
        ctx.fillStyle = bark[idx];
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }
}

function drawPixelBranch(
  ctx: CanvasRenderingContext2D,
  seg: BranchSegment,
  bark: readonly string[]
): void {
  const dx = seg.x1 - seg.x0;
  const dy = seg.y1 - seg.y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist * 1.4));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = seg.x0 + dx * t;
    const y = seg.y0 + dy * t;
    const r = seg.r0 + (seg.r1 - seg.r0) * t;
    if (r <= 0.65) {
      ctx.fillStyle = seg.depth >= 3 ? bark[1] : bark[2];
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    } else {
      drawPixelDisc(ctx, x, y, r, bark);
    }
  }
}

function isInsideCrownLimit(x: number, y: number): boolean {
  const ny = (y - 84) / 50;
  const widthAtY =
    ny > 0 ? 46 : 46 * (1 - 0.55 * Math.pow(-ny, 1.35));
  const nx = (x - TREE_CX) / Math.max(12, widthAtY);
  return nx * nx + ny * ny <= 1 && y >= 34;
}

function buildTreeModel(seed: number): TreeModel {
  const rand = createMulberry32(seed);
  const branches: BranchSegment[] = [];

  // 1. Flared root base & curved main trunk
  const rootBaseY = GROUND_Y - 1;
  const trunkMidX = TREE_CX - 1;
  const trunkMidY = GROUND_Y - 17;
  const forkX = TREE_CX;
  const forkY = GROUND_Y - 33;

  branches.push(
    { x0: TREE_CX - 6, y0: rootBaseY + 1, x1: TREE_CX - 2, y1: rootBaseY - 4, r0: 1.3, r1: 3.0, depth: 0 },
    { x0: TREE_CX + 6, y0: rootBaseY + 1, x1: TREE_CX + 2, y1: rootBaseY - 4, r0: 1.4, r1: 3.0, depth: 0 },
    { x0: TREE_CX, y0: rootBaseY + 1, x1: trunkMidX, y1: trunkMidY, r0: 4.2, r1: 3.2, depth: 0 },
    { x0: trunkMidX, y0: trunkMidY, x1: forkX, y1: forkY, r0: 3.2, r1: 2.5, depth: 0 }
  );

  // Recursive organic bough & twig generator kept strictly inside the oak crown
  const growBranch = (
    x0: number,
    y0: number,
    angle: number,
    length: number,
    radius: number,
    depth: number
  ) => {
    const midBend = (rand() - 0.5) * 0.18;
    let segLen = length;
    let xm = x0 + Math.cos(angle + midBend) * (segLen * 0.5);
    let ym = y0 + Math.sin(angle + midBend) * (segLen * 0.5);
    let x1 = x0 + Math.cos(angle) * segLen;
    let y1 = y0 + Math.sin(angle) * segLen;

    if (!isInsideCrownLimit(x1, y1)) {
      segLen *= 0.62;
      xm = x0 + Math.cos(angle + midBend) * (segLen * 0.5);
      ym = y0 + Math.sin(angle + midBend) * (segLen * 0.5);
      x1 = x0 + Math.cos(angle) * segLen;
      y1 = y0 + Math.sin(angle) * segLen;
    }

    const rMid = radius * 0.84;
    const rEnd = Math.max(0.45, radius * 0.66);

    branches.push(
      { x0, y0, x1: xm, y1: ym, r0: radius, r1: rMid, depth },
      { x0: xm, y0: ym, x1, y1, r0: rMid, r1: rEnd, depth }
    );

    if (depth >= 4 || segLen < 5.5 || !isInsideCrownLimit(x1, y1)) {
      return;
    }

    const childCount = depth <= 1 ? 3 : 2;
    const spreadBase = depth === 1 ? 0.52 : depth === 2 ? 0.48 : 0.44;

    for (let i = 0; i < childCount; i++) {
      const frac = childCount === 1 ? 0 : i / (childCount - 1) - 0.5;
      const jitter = (rand() - 0.5) * 0.22;
      const rawAngle = angle + frac * spreadBase * 2 + jitter;
      const clampedAngle = Math.max(-Math.PI * 0.92, Math.min(-Math.PI * 0.08, rawAngle));
      const nextLen = segLen * (0.68 + rand() * 0.14);
      const startT = childCount === 3 && i === 1 ? 1 : 0.7 + rand() * 0.3;
      const sx = x0 + (x1 - x0) * startT;
      const sy = y0 + (y1 - y0) * startT;
      growBranch(sx, sy, clampedAngle, nextLen, rEnd, depth + 1);
    }
  };

  // 5 primary boughs matching the balanced oak crown skeleton
  const primaryBoughs = [
    { angle: -Math.PI * 0.8, len: 23, r: 1.85, ox: -2, oy: 2 },
    { angle: -Math.PI * 0.63, len: 27, r: 2.05, ox: -1, oy: 0 },
    { angle: -Math.PI * 0.5, len: 29, r: 2.15, ox: 0, oy: -1 },
    { angle: -Math.PI * 0.37, len: 27, r: 2.0, ox: 1, oy: 0 },
    { angle: -Math.PI * 0.2, len: 23, r: 1.8, ox: 2, oy: 2 },
  ];

  for (const b of primaryBoughs) {
    growBranch(forkX + b.ox, forkY + b.oy, b.angle, b.len, b.r, 1);
  }

  // 2. Cohesive, billowy domed oak foliage lobes covering all upper/outer twigs
  const crownCenterY = 84;
  const lobes: FoliageLobe[] = [
    { x: TREE_CX - 28, y: 102, rx: 24, ry: 18, layer: 0, brightnessBias: -0.35 },
    { x: TREE_CX + 28, y: 100, rx: 25, ry: 19, layer: 0, brightnessBias: -0.45 },
    { x: TREE_CX - 20, y: 74, rx: 26, ry: 22, layer: 0, brightnessBias: -0.22 },
    { x: TREE_CX + 20, y: 76, rx: 26, ry: 22, layer: 0, brightnessBias: -0.38 },
    { x: TREE_CX, y: 52, rx: 25, ry: 22, layer: 0, brightnessBias: -0.15 },
    { x: TREE_CX, y: 88, rx: 30, ry: 24, layer: 0, brightnessBias: -0.42 },

    { x: TREE_CX - 42, y: 108, rx: 16, ry: 13, layer: 1, brightnessBias: 0.08 },
    { x: TREE_CX - 24, y: 114, rx: 18, ry: 13, layer: 1, brightnessBias: -0.06 },
    { x: TREE_CX + 22, y: 113, rx: 19, ry: 13, layer: 1, brightnessBias: -0.3 },
    { x: TREE_CX + 41, y: 106, rx: 17, ry: 13, layer: 1, brightnessBias: -0.36 },

    { x: TREE_CX - 39, y: 88, rx: 19, ry: 15, layer: 1, brightnessBias: 0.24 },
    { x: TREE_CX - 16, y: 94, rx: 19, ry: 15, layer: 1, brightnessBias: 0.16 },
    { x: TREE_CX + 13, y: 93, rx: 20, ry: 15, layer: 1, brightnessBias: -0.18 },
    { x: TREE_CX + 38, y: 86, rx: 19, ry: 15, layer: 1, brightnessBias: -0.3 },

    { x: TREE_CX - 28, y: 66, rx: 19, ry: 15, layer: 1, brightnessBias: 0.36 },
    { x: TREE_CX - 4, y: 72, rx: 20, ry: 15, layer: 1, brightnessBias: 0.28 },
    { x: TREE_CX + 22, y: 68, rx: 19, ry: 15, layer: 1, brightnessBias: -0.12 },
    { x: TREE_CX + 36, y: 68, rx: 14, ry: 12, layer: 1, brightnessBias: -0.28 },

    { x: TREE_CX - 16, y: 48, rx: 17, ry: 14, layer: 1, brightnessBias: 0.44 },
    { x: TREE_CX + 8, y: 50, rx: 17, ry: 14, layer: 1, brightnessBias: 0.12 },
    { x: TREE_CX + 22, y: 52, rx: 13, ry: 11, layer: 1, brightnessBias: -0.12 },
    { x: TREE_CX - 5, y: 36, rx: 15, ry: 12, layer: 1, brightnessBias: 0.5 },
    { x: TREE_CX + 8, y: 38, rx: 13, ry: 11, layer: 1, brightnessBias: 0.18 },
    { x: TREE_CX - 1, y: 28, rx: 10, ry: 8, layer: 1, brightnessBias: 0.52 },
  ];

  // 3. Populate crisp pixel leaf particles inside lobes with dual-level top-left lighting
  const leaves: LeafParticle[] = [];
  const occupied = new Uint8Array(GRID_W * GRID_H);

  for (let li = 0; li < lobes.length; li++) {
    const lobe = lobes[li];
    const area = Math.PI * lobe.rx * lobe.ry;
    const count = Math.round(area * (lobe.layer === 0 ? 0.28 : 0.38));

    for (let k = 0; k < count; k++) {
      const theta = rand() * Math.PI * 2;
      const rDist = Math.sqrt(rand());
      const ruffle = 0.88 + Math.sin(theta * 5 + li) * 0.12;
      const lx = lobe.x + Math.cos(theta) * lobe.rx * rDist * ruffle;
      const ly = lobe.y + Math.sin(theta) * lobe.ry * rDist * ruffle;

      const px = Math.round(lx);
      const py = Math.round(ly);
      if (px < 12 || px >= GRID_W - 12 || py < 12 || py >= GROUND_Y - 12) continue;

      const forkDist = Math.hypot(px - forkX, py - (forkY + 4));
      if (lobe.layer === 1 && forkDist < 7.5 && rand() < 0.72) continue;

      const cellIdx = py * GRID_W + px;
      if (occupied[cellIdx] >= 2) continue;
      occupied[cellIdx] += 1;

      const localNx = (lx - lobe.x) / Math.max(1, lobe.rx);
      const localNy = (ly - lobe.y) / Math.max(1, lobe.ry);
      const localLight = -localNx * 0.64 - localNy * 0.72;

      const globalNx = (lx - TREE_CX) / 54;
      const globalNy = (ly - crownCenterY) / 46;
      const globalLight = -globalNx * 0.38 - globalNy * 0.42;

      const noiseJitter = (rand() - 0.5) * 0.28;
      const combined =
        localLight * 0.58 + globalLight * 0.42 + lobe.brightnessBias * 0.44 + noiseJitter;

      const normalized = Math.max(0, Math.min(1, (combined + 0.85) / 1.7));
      const shadeIdx = Math.min(7, Math.max(0, Math.floor(normalized * 8)));

      const radialNorm = Math.min(
        1,
        Math.hypot((lx - TREE_CX) / 56, (ly - crownCenterY) / 50)
      );

      leaves.push({
        homeX: px,
        homeY: py,
        x: px,
        y: py,
        vx: 0,
        vy: 0,
        state: 0,
        shadeIdx,
        layer: lobe.layer,
        shape: Math.floor(rand() * 3),
        groundY: GROUND_Y - 2 + Math.round((rand() - 0.35) * 5),
        phase: rand() * Math.PI * 2,
        freq: 3.4 + rand() * 3.2,
        timer: 0,
        radialNorm,
        regrowOffset: radialNorm * 0.75 + rand() * 0.45,
      });
    }
  }

  return { branches, leaves };
}

function renderStaticSkeleton(
  model: TreeModel,
  palette: SeasonPalette
): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = GRID_W;
  off.height = GRID_H;
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  ctx.imageSmoothingEnabled = false;

  const grassRx = 33;
  const grassRy = 3.2;
  for (let py = Math.floor(GROUND_Y - grassRy - 1); py <= Math.ceil(GROUND_Y + grassRy + 1); py++) {
    const dy = (py - GROUND_Y) / grassRy;
    for (let px = TREE_CX - grassRx - 2; px <= TREE_CX + grassRx + 2; px++) {
      const dx = (px - TREE_CX) / grassRx;
      const dSq = dx * dx + dy * dy;
      const edgeJitter = (((px * 17 + py * 31) & 7) / 7 - 0.5) * 0.14;
      if (dSq <= 1 + edgeJitter) {
        let gIdx = 2;
        if (dx > -0.18 && dx < 0.42 && dy > -0.45) gIdx = 0;
        else if (dx > 0.2 || dy > 0.3) gIdx = 1;
        else if (dx < -0.25 && dy < 0.15) gIdx = 3;
        ctx.fillStyle = palette.grass[gIdx];
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }

  for (let i = 0; i < model.branches.length; i++) {
    drawPixelBranch(ctx, model.branches[i], palette.bark);
  }

  return off;
}

function drawLeafPixelStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shape: number,
  tumbleFrame: number,
  isDetached: boolean
): void {
  const ix = Math.round(x);
  const iy = Math.round(y);

  if (isDetached) {
    if (tumbleFrame === 0) {
      ctx.fillRect(ix, iy, 2, 1);
      ctx.fillRect(ix + 1, iy + 1, 2, 1);
    } else if (tumbleFrame === 1) {
      ctx.fillRect(ix, iy, 2, 2);
    } else {
      ctx.fillRect(ix + 1, iy, 2, 1);
      ctx.fillRect(ix, iy + 1, 2, 1);
    }
    return;
  }

  if (shape === 0) {
    ctx.fillRect(ix, iy, 3, 2);
  } else if (shape === 1) {
    ctx.fillRect(ix, iy, 2, 3);
  } else {
    ctx.fillRect(ix, iy, 2, 2);
    ctx.fillRect(ix + 1, iy - 1, 2, 2);
  }
}

export const PixelLeafTree = React.forwardRef<HTMLDivElement, PixelLeafTreeProps>(
  function PixelLeafTree(
    {
      theme = "auto",
      season = "summer",
      windStrength = 0.25,
      brushRadius = 22,
      autoRegrow = true,
      regrowDelay = 4.2,
      interactive = true,
      seed = 4207,
      ariaLabel = "Interactive pixel-art deciduous tree with physics-driven leaf shedding and regrowth",
      onCanopyChange,
      className,
      children,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const labelId = `pixel-tree-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    const modelRef = useRef<TreeModel | null>(null);
    const skeletonCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const bufferCanvasRef = useRef<HTMLCanvasElement | null>(null);

    const configRef = useRef({
      season,
      windStrength,
      brushRadius,
      autoRegrow,
      regrowDelay,
      interactive,
      reducedMotion: false,
      onCanopyChange,
    });

    configRef.current = {
      season,
      windStrength: Number.isFinite(windStrength)
        ? Math.max(0, Math.min(1, windStrength))
        : 0.25,
      brushRadius: Number.isFinite(brushRadius)
        ? Math.max(8, Math.min(48, brushRadius))
        : 22,
      autoRegrow: Boolean(autoRegrow),
      regrowDelay: Number.isFinite(regrowDelay)
        ? Math.max(1, Math.min(20, regrowDelay))
        : 4.2,
      interactive: Boolean(interactive),
      reducedMotion: prefersReducedMotion,
      onCanopyChange,
    };

    const pointerRef = useRef({
      active: false,
      x: -100,
      y: -100,
      prevX: -100,
      prevY: -100,
      vx: 0,
      vy: 0,
    });

    const gustImpulseRef = useRef(0);
    const regrowTriggerRef = useRef(false);
    const reducedBareRef = useRef(false);
    const lastReportedRatioRef = useRef(1);

    useEffect(() => {
      if (typeof window === "undefined" || !window.matchMedia) return;
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => setPrefersReducedMotion(mq.matches);
      update();
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }, []);

    useEffect(() => {
      modelRef.current = buildTreeModel(seed);
      skeletonCanvasRef.current = null;
    }, [seed]);

    useEffect(() => {
      if (!modelRef.current) {
        modelRef.current = buildTreeModel(seed);
      }
      const palette = SEASON_PALETTES[season] ?? SEASON_PALETTES.summer;
      skeletonCanvasRef.current = renderStaticSkeleton(modelRef.current, palette);
    }, [season, seed]);

    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) return;

      if (!bufferCanvasRef.current) {
        const buf = document.createElement("canvas");
        buf.width = GRID_W;
        buf.height = GRID_H;
        bufferCanvasRef.current = buf;
      }
      const bufCanvas = bufferCanvasRef.current;
      const bctx = bufCanvas.getContext("2d", { alpha: true });
      if (!bctx) return;

      if (!modelRef.current) {
        modelRef.current = buildTreeModel(seed);
      }
      if (!skeletonCanvasRef.current) {
        const pal = SEASON_PALETTES[configRef.current.season] ?? SEASON_PALETTES.summer;
        skeletonCanvasRef.current = renderStaticSkeleton(modelRef.current, pal);
      }

      let width = 0;
      let height = 0;
      let dpr = 1;
      let rafId = 0;
      let lastTs = 0;
      let elapsed = 0;

      const resize = () => {
        const rect = container.getBoundingClientRect();
        width = Math.max(1, Math.round(rect.width));
        height = Math.max(1, Math.round(rect.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
      };

      const renderFrame = (dt: number) => {
        if (width <= 0 || height <= 0) return;
        const model = modelRef.current;
        const skeleton = skeletonCanvasRef.current;
        if (!model || !skeleton) return;

        const {
          season: currentSeason,
          windStrength: baseWind,
          brushRadius: bRadius,
          autoRegrow: shouldRegrow,
          regrowDelay: rDelay,
          interactive: isInteractive,
          reducedMotion,
          onCanopyChange: notifyCanopy,
        } = configRef.current;

        const palette = SEASON_PALETTES[currentSeason] ?? SEASON_PALETTES.summer;
        const leaves = model.leaves;
        const ptr = pointerRef.current;

        if (gustImpulseRef.current > 0.001) {
          gustImpulseRef.current = Math.max(0, gustImpulseRef.current - dt * 0.72);
        }

        const windGustWave =
          baseWind > 0.01
            ? baseWind * (0.65 + 0.35 * Math.sin(elapsed * 0.9) + 0.2 * Math.sin(elapsed * 2.1))
            : 0;
        const totalWind = windGustWave + gustImpulseRef.current * 1.35;

        const triggerManualRegrow = regrowTriggerRef.current;
        if (triggerManualRegrow) {
          regrowTriggerRef.current = false;
        }

        const brushRadSq = bRadius * bRadius;
        let attachedCount = 0;

        if (!reducedMotion) {
          for (let i = 0; i < leaves.length; i++) {
            const leaf = leaves[i];

            if (leaf.state === 0) {
              attachedCount++;

              if (isInteractive && ptr.active) {
                const dx = leaf.homeX - ptr.x;
                const dy = leaf.homeY - ptr.y;
                const dSq = dx * dx + dy * dy;
                if (dSq < brushRadSq) {
                  const dist = Math.sqrt(dSq);
                  const proximity = 1 - dist / bRadius;
                  const speedBoost = Math.min(2.2, Math.hypot(ptr.vx, ptr.vy) * 0.035);
                  const detachChance = (0.14 + proximity * 0.62 + speedBoost * 0.35) * dt * 18;
                  if (Math.random() < detachChance) {
                    leaf.state = 1;
                    leaf.timer = 0;
                    const pushX = dist > 0.5 ? (dx / dist) * 14 : (Math.random() - 0.5) * 12;
                    const pushY = dist > 0.5 ? (dy / dist) * 8 : -4;
                    leaf.vx = pushX + ptr.vx * 0.22 + (Math.random() - 0.5) * 12;
                    leaf.vy = pushY - 4 + ptr.vy * 0.14 + Math.random() * 8;
                    continue;
                  }
                }
              }

              if (totalWind > 0.32) {
                const rightExposure = Math.max(0, (leaf.homeX - (TREE_CX - 34)) / 78);
                const gustRate = (totalWind - 0.3) * (0.28 + rightExposure * 0.95) * dt;
                if (Math.random() < gustRate) {
                  leaf.state = 1;
                  leaf.timer = 0;
                  leaf.vx = 18 + totalWind * 42 + Math.random() * 14;
                  leaf.vy = -4 + Math.random() * 10;
                  continue;
                }
              }
            } else if (leaf.state === 1) {
              leaf.timer += dt;

              const flutter = Math.sin(leaf.timer * leaf.freq + leaf.phase);
              const windAccel = totalWind * 48 + flutter * 24;
              leaf.vx += windAccel * dt;
              leaf.vy += (26 + Math.abs(flutter) * 6) * dt;

              const drag = Math.pow(0.24, dt);
              leaf.vx *= 0.985;
              leaf.vy = Math.min(34, leaf.vy * (0.88 + 0.12 * drag));

              leaf.x += leaf.vx * dt;
              leaf.y += leaf.vy * dt;

              if (leaf.y >= leaf.groundY) {
                leaf.y = leaf.groundY;
                leaf.vx = 0;
                leaf.vy = 0;
                leaf.state = 2;
                leaf.timer = 0;
              } else if (leaf.x > GRID_W + 8 || leaf.x < -8) {
                leaf.state = 2;
                leaf.timer = rDelay * 0.65;
              }

              if (triggerManualRegrow) {
                leaf.state = 3;
                leaf.timer = -leaf.regrowOffset * 0.45;
              }
            } else if (leaf.state === 2) {
              leaf.timer += dt;
              if (triggerManualRegrow || (shouldRegrow && leaf.timer >= rDelay + leaf.regrowOffset)) {
                leaf.state = 3;
                leaf.timer = triggerManualRegrow ? -leaf.regrowOffset * 0.55 : 0;
              }
            } else if (leaf.state === 3) {
              leaf.timer += dt;
              if (leaf.timer >= 0.45) {
                leaf.state = 0;
                leaf.x = leaf.homeX;
                leaf.y = leaf.homeY;
                leaf.vx = 0;
                leaf.vy = 0;
                leaf.timer = 0;
                attachedCount++;
              }
            }
          }
        } else {
          attachedCount = reducedBareRef.current ? 0 : leaves.length;
        }

        ptr.vx *= 0.8;
        ptr.vy *= 0.8;

        if (notifyCanopy && leaves.length > 0) {
          const ratio = attachedCount / leaves.length;
          if (Math.abs(ratio - lastReportedRatioRef.current) >= 0.05) {
            lastReportedRatioRef.current = ratio;
            notifyCanopy(Number(ratio.toFixed(2)));
          }
        }

        bctx.clearRect(0, 0, GRID_W, GRID_H);
        bctx.imageSmoothingEnabled = false;

        if (!reducedMotion || !reducedBareRef.current) {
          for (let shade = 0; shade < 8; shade++) {
            bctx.fillStyle = palette.leaves[shade];
            for (let i = 0; i < leaves.length; i++) {
              const leaf = leaves[i];
              if (leaf.layer !== 0 || leaf.shadeIdx !== shade) continue;
              if (leaf.state === 0) {
                const swayX =
                  !reducedMotion && totalWind > 0.1
                    ? Math.round(Math.sin(elapsed * 3.2 + leaf.phase) * totalWind * 0.8)
                    : 0;
                drawLeafPixelStamp(bctx, leaf.homeX + swayX, leaf.homeY, leaf.shape, 0, false);
              } else if (leaf.state === 3 && leaf.timer > 0) {
                bctx.fillRect(leaf.homeX, leaf.homeY, 2, 2);
              }
            }
          }
        }

        bctx.drawImage(skeleton, 0, 0);

        if (!reducedMotion || !reducedBareRef.current) {
          for (let shade = 0; shade < 8; shade++) {
            bctx.fillStyle = palette.leaves[shade];
            for (let i = 0; i < leaves.length; i++) {
              const leaf = leaves[i];
              if (leaf.layer !== 1 || leaf.shadeIdx !== shade) continue;
              if (leaf.state === 0) {
                const swayX =
                  !reducedMotion && totalWind > 0.1
                    ? Math.round(Math.sin(elapsed * 3.5 + leaf.phase) * totalWind * 0.9)
                    : 0;
                drawLeafPixelStamp(bctx, leaf.homeX + swayX, leaf.homeY, leaf.shape, 0, false);
              } else if (leaf.state === 3 && leaf.timer > 0) {
                const bloomSize = leaf.timer > 0.24 ? 2 : 1;
                bctx.fillRect(leaf.homeX, leaf.homeY, bloomSize, bloomSize);
              }
            }
          }
        }

        if (!reducedMotion) {
          for (let shade = 0; shade < 8; shade++) {
            bctx.fillStyle = palette.leaves[shade];
            for (let i = 0; i < leaves.length; i++) {
              const leaf = leaves[i];
              if (leaf.shadeIdx !== shade) continue;
              if (leaf.state === 1) {
                const tumble = Math.floor(leaf.timer * 7 + leaf.phase) % 3;
                drawLeafPixelStamp(bctx, leaf.x, leaf.y, leaf.shape, tumble, true);
              } else if (leaf.state === 2 && leaf.x >= 0 && leaf.x < GRID_W && leaf.timer < rDelay) {
                const fadeFrac = leaf.timer / Math.max(0.1, rDelay);
                if (fadeFrac < 0.85 || ((i + Math.floor(elapsed * 10)) & 1) === 0) {
                  bctx.fillRect(Math.round(leaf.x), Math.round(leaf.y), 2, 1);
                }
              }
            }
          }
        }

        ctx.clearRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = false;

        const scale = Math.min(width / GRID_W, height / GRID_H);
        const drawW = Math.round(GRID_W * scale);
        const drawH = Math.round(GRID_H * scale);
        const offsetX = Math.round((width - drawW) * 0.5);
        const offsetY = Math.round((height - drawH) * 0.5);

        ctx.drawImage(bufCanvas, 0, 0, GRID_W, GRID_H, offsetX, offsetY, drawW, drawH);
      };

      const tick = (ts: number) => {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        elapsed += dt;

        renderFrame(dt);
        if (!configRef.current.reducedMotion) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      resize();
      const resizeObserver = new ResizeObserver(() => {
        resize();
        renderFrame(0);
      });
      resizeObserver.observe(container);

      if (prefersReducedMotion) {
        renderFrame(0);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }

      return () => {
        window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
      };
    }, [seed, season, prefersReducedMotion]);

    const mapPointerToGrid = (clientX: number, clientY: number) => {
      const container = containerRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const scale = Math.min(rect.width / GRID_W, rect.height / GRID_H);
      const drawW = GRID_W * scale;
      const drawH = GRID_H * scale;
      const offsetX = (rect.width - drawW) * 0.5;
      const offsetY = (rect.height - drawH) * 0.5;
      const gx = (clientX - rect.left - offsetX) / scale;
      const gy = (clientY - rect.top - offsetY) / scale;
      return { gx, gy };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!configRef.current.interactive || configRef.current.reducedMotion) return;
      const pos = mapPointerToGrid(e.clientX, e.clientY);
      if (!pos) return;
      const ptr = pointerRef.current;
      if (ptr.active) {
        ptr.vx = (pos.gx - ptr.x) * 4.5;
        ptr.vy = (pos.gy - ptr.y) * 4.5;
      }
      ptr.prevX = ptr.x;
      ptr.prevY = ptr.y;
      ptr.x = pos.gx;
      ptr.y = pos.gy;
      ptr.active = true;
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.vx = 0;
      pointerRef.current.vy = 0;
    };

    const triggerTreeAction = () => {
      if (!configRef.current.interactive) return;
      const model = modelRef.current;
      if (!model) return;

      if (configRef.current.reducedMotion) {
        reducedBareRef.current = !reducedBareRef.current;
        const canvas = canvasRef.current;
        const buf = bufferCanvasRef.current;
        const skeleton = skeletonCanvasRef.current;
        if (canvas && buf && skeleton) {
          const ctx = canvas.getContext("2d");
          const bctx = buf.getContext("2d");
          const container = containerRef.current;
          if (ctx && bctx && container) {
            const palette = SEASON_PALETTES[configRef.current.season] ?? SEASON_PALETTES.summer;
            bctx.clearRect(0, 0, GRID_W, GRID_H);
            if (!reducedBareRef.current) {
              for (let s = 0; s < 8; s++) {
                bctx.fillStyle = palette.leaves[s];
                for (let i = 0; i < model.leaves.length; i++) {
                  const lf = model.leaves[i];
                  if (lf.layer === 0 && lf.shadeIdx === s) {
                    drawLeafPixelStamp(bctx, lf.homeX, lf.homeY, lf.shape, 0, false);
                  }
                }
              }
            }
            bctx.drawImage(skeleton, 0, 0);
            if (!reducedBareRef.current) {
              for (let s = 0; s < 8; s++) {
                bctx.fillStyle = palette.leaves[s];
                for (let i = 0; i < model.leaves.length; i++) {
                  const lf = model.leaves[i];
                  if (lf.layer === 1 && lf.shadeIdx === s) {
                    drawLeafPixelStamp(bctx, lf.homeX, lf.homeY, lf.shape, 0, false);
                  }
                }
              }
            }
            const rect = container.getBoundingClientRect();
            const scale = Math.min(rect.width / GRID_W, rect.height / GRID_H);
            const drawW = Math.round(GRID_W * scale);
            const drawH = Math.round(GRID_H * scale);
            const offsetX = Math.round((rect.width - drawW) * 0.5);
            const offsetY = Math.round((rect.height - drawH) * 0.5);
            ctx.clearRect(0, 0, rect.width, rect.height);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(buf, 0, 0, GRID_W, GRID_H, offsetX, offsetY, drawW, drawH);
          }
        }
        return;
      }

      let attached = 0;
      for (let i = 0; i < model.leaves.length; i++) {
        if (model.leaves[i].state === 0) attached++;
      }
      const ratio = model.leaves.length > 0 ? attached / model.leaves.length : 1;

      if (ratio < 0.65) {
        regrowTriggerRef.current = true;
      } else {
        gustImpulseRef.current = 1.0;
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!configRef.current.interactive) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerTreeAction();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        regrowTriggerRef.current = true;
      } else if (e.key === "w" || e.key === "W") {
        e.preventDefault();
        gustImpulseRef.current = 1.0;
      }
    };

    const surfaceThemeClasses =
      theme === "light"
        ? "bg-[#f7f7f7] text-neutral-900"
        : theme === "dark"
          ? "bg-neutral-950 text-neutral-100"
          : "bg-[#f7f7f7] text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100";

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
        role={interactive ? "button" : "img"}
        tabIndex={interactive ? 0 : undefined}
        aria-labelledby={labelId}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={triggerTreeAction}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative w-full h-full min-h-[360px] overflow-hidden select-none tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          interactive ? "cursor-pointer" : "cursor-default",
          surfaceThemeClasses,
          className
        )}
        {...rest}
      >
        <span id={labelId} className="sr-only">
          {ariaLabel}
          {interactive
            ? " Hover or drag across the canopy to shed leaves, click or press Enter to trigger a wind gust or regrow the foliage, press W for wind, or press R to regrow."
            : ""}
        </span>

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block w-full h-full pointer-events-none"
          style={{ imageRendering: "pixelated" }}
        />

        {children ? (
          <div className="relative z-10 w-full h-full pointer-events-none">{children}</div>
        ) : null}
      </div>
    );
  }
);

PixelLeafTree.displayName = "PixelLeafTree";

export { PixelLeafTree as component, PixelLeafTree as Component };
export default PixelLeafTree;