"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type ScatterClusterMode = "scroll" | "hover" | "autoplay";
export type ScatterClusterTheme = "auto" | "light" | "dark";

export type ScatterCardArtwork =
  | "metric"
  | "racquets"
  | "runner"
  | "sphere"
  | "court"
  | "profile"
  | "sparkline";

export interface ScatterCardItem {
  id: string;
  /** Accessible title for the card */
  title: string;
  /** Built-in editorial artwork preset when imageUrl is not supplied */
  artwork?: ScatterCardArtwork;
  /** Optional custom image URL to override built-in editorial artwork */
  imageUrl?: string;
  /** Metric label (used for metric or sparkline cards) */
  label?: string;
  /** Primary metric value (e.g. "128") */
  metric?: string;
  /** Secondary caption below metric */
  sublabel?: string;
  /** Optional sparkline polyline values (0-100 normalized) */
  sparkline?: number[];
  /** Card base width in px at reference 720px constellation width */
  width: number;
  /** Card base height in px at reference 720px constellation width */
  height: number;
  /** Clustered X offset as fraction of constellation width (-0.5 to 0.5) */
  clusterX: number;
  /** Clustered Y offset as fraction of constellation height (-0.5 to 0.5) */
  clusterY: number;
  /** Clustered rotation in degrees */
  clusterRotate: number;
  /** Clustered scale multiplier */
  clusterScale: number;
  /** Scattered X offset as fraction of constellation width (-0.5 to 0.5) */
  scatterX: number;
  /** Scattered Y offset as fraction of constellation height (-0.5 to 0.5) */
  scatterY: number;
  /** Scattered rotation in degrees */
  scatterRotate: number;
  /** Scattered scale multiplier */
  scatterScale: number;
  /** Stacking order in clustered pile */
  zIndex: number;
  /** Motion stagger window [start, end] within 0..1 progress */
  motionWindow: [number, number];
}

export interface ScatterClusterProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Interaction mode driving the cluster-to-scatter transition */
  mode?: ScatterClusterMode;
  /** Center editorial headline (supports \n for explicit line breaks) */
  headline?: string;
  /** Center editorial supporting caption */
  description?: string;
  /** Radial spread multiplier (0.6 to 1.25) */
  spread?: number;
  /** Color theme mode */
  theme?: ScatterClusterTheme;
  /** Custom card definitions (defaults to the 7 editorial discipline cards) */
  cards?: ScatterCardItem[];
  /** Optional controlled progress value (0 = clustered, 1 = scattered) */
  progress?: number;
  /** Callback invoked when scatter progress changes */
  onProgressChange?: (progress: number) => void;
}

export const DEFAULT_SCATTER_CARDS: ScatterCardItem[] = [
  {
    id: "race-days",
    title: "Race days metric card",
    artwork: "metric",
    label: "Race days",
    metric: "128",
    sublabel: "across four disciplines",
    width: 114,
    height: 98,
    clusterX: -0.058,
    clusterY: -0.075,
    clusterRotate: -9,
    clusterScale: 1.12,
    scatterX: -0.105,
    scatterY: -0.32,
    scatterRotate: 0,
    scatterScale: 1,
    zIndex: 18,
    motionWindow: [0.02, 0.94],
  },
  {
    id: "racquets",
    title: "Crossed racquets studio card",
    artwork: "racquets",
    width: 114,
    height: 114,
    clusterX: 0.068,
    clusterY: -0.135,
    clusterRotate: 9,
    clusterScale: 1.04,
    scatterX: 0.115,
    scatterY: -0.335,
    scatterRotate: 0,
    scatterScale: 1,
    zIndex: 13,
    motionWindow: [0.0, 0.92],
  },
  {
    id: "runner",
    title: "Sprinter silhouette card",
    artwork: "runner",
    width: 142,
    height: 176,
    clusterX: -0.088,
    clusterY: -0.11,
    clusterRotate: -15,
    clusterScale: 1.0,
    scatterX: -0.335,
    scatterY: -0.02,
    scatterRotate: -1,
    scatterScale: 1,
    zIndex: 12,
    motionWindow: [0.0, 0.95],
  },
  {
    id: "sphere",
    title: "Suspended ball against sky card",
    artwork: "sphere",
    width: 98,
    height: 120,
    clusterX: 0.128,
    clusterY: -0.035,
    clusterRotate: 14,
    clusterScale: 1.06,
    scatterX: 0.325,
    scatterY: 0.02,
    scatterRotate: 0,
    scatterScale: 1,
    zIndex: 15,
    motionWindow: [0.03, 0.96],
  },
  {
    id: "court",
    title: "Sunlit court geometry card",
    artwork: "court",
    width: 156,
    height: 108,
    clusterX: -0.165,
    clusterY: 0.085,
    clusterRotate: -11,
    clusterScale: 1.02,
    scatterX: -0.305,
    scatterY: 0.335,
    scatterRotate: 0,
    scatterScale: 1,
    zIndex: 14,
    motionWindow: [0.04, 0.98],
  },
  {
    id: "profile",
    title: "Athlete profile silhouette card",
    artwork: "profile",
    width: 150,
    height: 86,
    clusterX: -0.02,
    clusterY: 0.135,
    clusterRotate: 7,
    clusterScale: 1.1,
    scatterX: 0.0,
    scatterY: 0.335,
    scatterRotate: 0,
    scatterScale: 1,
    zIndex: 16,
    motionWindow: [0.05, 1.0],
  },
  {
    id: "season-load",
    title: "Season load sparkline card",
    artwork: "sparkline",
    label: "Season load",
    sparkline: [22, 30, 26, 48, 41, 62, 66],
    width: 122,
    height: 84,
    clusterX: 0.095,
    clusterY: 0.09,
    clusterRotate: 11,
    clusterScale: 1.12,
    scatterX: 0.275,
    scatterY: 0.325,
    scatterRotate: 0,
    scatterScale: 1,
    zIndex: 20,
    motionWindow: [0.06, 1.0],
  },
];

function CardArtworkRenderer({
  card,
  uid,
  cardW,
}: {
  card: ScatterCardItem;
  uid: string;
  cardW: number;
}) {
  if (card.imageUrl) {
    return (
      <img
        src={card.imageUrl}
        alt={card.title}
        draggable={false}
        className="h-full w-full object-cover select-none"
      />
    );
  }

  switch (card.artwork) {
    case "metric": {
      const labelSize = Math.max(8, Math.min(14, Math.round(cardW * 0.088)));
      const valueSize = Math.max(20, Math.min(54, Math.round(cardW * 0.31)));
      const subSize = Math.max(7, Math.min(12, Math.round(cardW * 0.075)));
      return (
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden p-[11%]"
          style={{
            background:
              "radial-gradient(120% 100% at 15% 0%, #242429 0%, #121215 62%, #0c0c0e 100%)",
          }}
        >
          <span
            className="font-normal tracking-tight text-zinc-400"
            style={{ fontSize: labelSize, lineHeight: 1.2 }}
          >
            {card.label ?? "Race days"}
          </span>
          <div
            className="my-auto leading-none font-light tracking-[-0.04em] text-zinc-50 tabular-nums"
            style={{ fontSize: valueSize }}
          >
            {card.metric ?? "128"}
          </div>
          <span
            className="truncate font-normal tracking-tight text-zinc-500"
            style={{ fontSize: subSize, lineHeight: 1.2 }}
          >
            {card.sublabel ?? "across four disciplines"}
          </span>
        </div>
      );
    }

    case "racquets": {
      const bgId = `${uid}-racq-bg`;
      const ballId = `${uid}-racq-ball`;
      return (
        <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id={bgId} cx="50%" cy="72%" r="72%">
              <stop offset="0%" stopColor="#F2BC8A" />
              <stop offset="48%" stopColor="#B86B43" />
              <stop offset="100%" stopColor="#72371F" />
            </radialGradient>
            <radialGradient id={ballId} cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#F0F57A" />
              <stop offset="65%" stopColor="#C4D43B" />
              <stop offset="100%" stopColor="#768517" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${bgId})`} />
          <g transform="rotate(24 44 52)">
            <ellipse
              cx="42"
              cy="46"
              rx="18"
              ry="26"
              fill="rgba(255,235,215,0.10)"
              stroke="#231610"
              strokeWidth="3.2"
            />
            <ellipse
              cx="42"
              cy="46"
              rx="15.5"
              ry="23.5"
              fill="none"
              stroke="rgba(255,210,175,0.4)"
              strokeWidth="0.7"
            />
            <g stroke="rgba(45,25,16,0.34)" strokeWidth="0.65">
              <line x1="32" y1="24" x2="32" y2="68" />
              <line x1="37" y1="21" x2="37" y2="71" />
              <line x1="42" y1="20" x2="42" y2="72" />
              <line x1="47" y1="21" x2="47" y2="71" />
              <line x1="52" y1="24" x2="52" y2="68" />
              <line x1="25" y1="34" x2="59" y2="34" />
              <line x1="24" y1="42" x2="60" y2="42" />
              <line x1="24" y1="50" x2="60" y2="50" />
              <line x1="26" y1="58" x2="58" y2="58" />
            </g>
            <path
              d="M34 70 L40 94 L44 94 L50 70"
              fill="none"
              stroke="#1C120E"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="39.5" y="92" width="5" height="36" rx="1.5" fill="#17110E" />
          </g>
          <g transform="rotate(-24 76 52)">
            <ellipse
              cx="78"
              cy="46"
              rx="18"
              ry="26"
              fill="rgba(255,235,215,0.10)"
              stroke="#231610"
              strokeWidth="3.2"
            />
            <ellipse
              cx="78"
              cy="46"
              rx="15.5"
              ry="23.5"
              fill="none"
              stroke="rgba(255,210,175,0.4)"
              strokeWidth="0.7"
            />
            <g stroke="rgba(45,25,16,0.34)" strokeWidth="0.65">
              <line x1="68" y1="24" x2="68" y2="68" />
              <line x1="73" y1="21" x2="73" y2="71" />
              <line x1="78" y1="20" x2="78" y2="72" />
              <line x1="83" y1="21" x2="83" y2="71" />
              <line x1="88" y1="24" x2="88" y2="68" />
              <line x1="61" y1="34" x2="95" y2="34" />
              <line x1="60" y1="42" x2="96" y2="42" />
              <line x1="60" y1="50" x2="96" y2="50" />
              <line x1="62" y1="58" x2="94" y2="58" />
            </g>
            <path
              d="M70 70 L76 94 L80 94 L86 70"
              fill="none"
              stroke="#1C120E"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <rect x="75.5" y="92" width="5" height="36" rx="1.5" fill="#17110E" />
          </g>
          <circle cx="60" cy="64" r="6.8" fill={`url(#${ballId})`} />
          <path
            d="M55 60.5 C57.5 63.2, 57.5 65.5, 55.2 68.2 M65 60.5 C62.5 63.2, 62.5 65.5, 64.8 68.2"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="0.9"
          />
        </svg>
      );
    }

    case "runner": {
      const bgId = `${uid}-run-bg`;
      const glowId = `${uid}-run-glow`;
      return (
        <svg viewBox="0 0 144 180" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={bgId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#CC1100" />
              <stop offset="52%" stopColor="#F23805" />
              <stop offset="100%" stopColor="#FF8844" />
            </linearGradient>
            <radialGradient id={glowId} cx="52%" cy="55%" r="55%">
              <stop offset="0%" stopColor="rgba(255,165,80,0.45)" />
              <stop offset="100%" stopColor="rgba(204,17,0,0)" />
            </radialGradient>
          </defs>
          <rect width="144" height="180" fill={`url(#${bgId})`} />
          <rect width="144" height="180" fill={`url(#${glowId})`} />
          <ellipse cx="64" cy="166" rx="44" ry="4.5" fill="rgba(120,12,0,0.42)" />
          <path
            d="M84 26 C89 26 93 30 92.5 35.5 C92 40 88.5 43 85 43.5 L84.5 47.5 L92 52.5 C96 55 98 59 95.5 64 L91 72 L99 67.5 C102.5 65.5 106 67 107 70 C108 73 105.5 76.5 102 78.5 L88 85 C86.5 86 84 85.5 83 84 L80 94 L98 103 C103 105.5 105 110.5 103 116 L93 136 L97 142 C98.5 144.5 97 147.5 94 148 L82 146 C79.5 145.5 78.5 142.5 80 140 L83 134 L89 116 L71 107 L56 124 L40 146 L42 153 C42.5 156 39.5 158 36.5 157 L26 151 C24 149.8 24 147 26 145 L31 141 L46 116 L58 95 L61 73 L50 75 L42 86 C40 88.5 36.5 88.5 34.5 86.5 C32.5 84.5 33 81 35 78.5 L45 64 C47 61 50 59.5 54 59 L70 55 L74 44 C72.5 41 72 37.5 73.5 33.5 C75 28.5 79.5 26 84 26 Z"
            fill="#0A0403"
          />
        </svg>
      );
    }

    case "sphere": {
      const skyId = `${uid}-sky-bg`;
      const ballId = `${uid}-sky-ball`;
      return (
        <svg viewBox="0 0 100 122" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={skyId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#071C5E" />
              <stop offset="52%" stopColor="#1B57BA" />
              <stop offset="100%" stopColor="#7DC0EE" />
            </linearGradient>
            <radialGradient id={ballId} cx="36%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#B89B82" />
              <stop offset="42%" stopColor="#6E5341" />
              <stop offset="85%" stopColor="#2A1F18" />
              <stop offset="100%" stopColor="#140F0C" />
            </radialGradient>
          </defs>
          <rect width="100" height="122" fill={`url(#${skyId})`} />
          <line x1="50" y1="0" x2="50" y2="28" stroke="#E4EEF8" strokeWidth="3.2" />
          <ellipse cx="50" cy="27" rx="4.2" ry="2.8" fill="#D5E3F2" />
          <g stroke="rgba(235,244,252,0.88)" strokeWidth="1.2" fill="none">
            <path d="M50 28 L30 56" />
            <path d="M50 28 L42 52" />
            <path d="M50 28 L58 52" />
            <path d="M50 28 L70 56" />
          </g>
          <circle cx="50" cy="70" r="24" fill={`url(#${ballId})`} />
          <g stroke="rgba(255,245,235,0.22)" strokeWidth="0.9" fill="none">
            <polygon points="50,55 61,63 57,76 43,76 39,63" />
            <path d="M50 55 L50 46 M61 63 L72 59 M57 76 L64 89 M43 76 L36 89 M39 63 L28 59" />
          </g>
          <g stroke="rgba(238,246,255,0.75)" strokeWidth="1.05" fill="none">
            <path d="M30 56 Q50 64 70 56" />
            <path d="M26 70 Q50 80 74 70" />
            <path d="M33 85 Q50 93 67 85" />
            <path d="M36 50 Q31 70 40 91" />
            <path d="M50 46 Q49 70 50 94" />
            <path d="M64 50 Q69 70 60 91" />
          </g>
        </svg>
      );
    }

    case "court": {
      const clayId = `${uid}-court-clay`;
      const shadeId = `${uid}-court-shade`;
      return (
        <svg viewBox="0 0 160 110" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={clayId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D38562" />
              <stop offset="55%" stopColor="#B85C3A" />
              <stop offset="100%" stopColor="#8E3D22" />
            </linearGradient>
            <linearGradient id={shadeId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#091C28" />
              <stop offset="100%" stopColor="#051018" />
            </linearGradient>
          </defs>
          <rect width="160" height="110" fill={`url(#${clayId})`} />
          <polygon points="0,0 160,0 160,24 0,18" fill="#CFA488" opacity="0.7" />
          <polygon points="0,28 114,22 146,44 38,110 0,110" fill={`url(#${shadeId})`} />
          <g stroke="rgba(244,244,245,0.85)" strokeWidth="1.1" fill="none">
            <line x1="0" y1="30" x2="114" y2="23" />
            <line x1="114" y1="23" x2="144" y2="44" />
            <line x1="144" y1="44" x2="36" y2="110" />
            <line x1="0" y1="54" x2="94" y2="108" />
            <line x1="38" y1="28" x2="112" y2="63" />
            <line x1="12" y1="62" x2="64" y2="92" />
          </g>
          <polygon points="0,12 128,6 128,17 0,24" fill="rgba(22,20,18,0.52)" />
          <line x1="0" y1="12" x2="128" y2="6" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
          <polygon points="100,110 160,72 160,110" fill="rgba(25,10,5,0.32)" />
        </svg>
      );
    }

    case "profile": {
      const bgId = `${uid}-prof-bg`;
      return (
        <svg viewBox="0 0 154 88" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF5F22" />
              <stop offset="55%" stopColor="#FF823B" />
              <stop offset="100%" stopColor="#FFA55E" />
            </linearGradient>
          </defs>
          <rect width="154" height="88" fill={`url(#${bgId})`} />
          <path
            d="M78 10 C87 10 93.5 16 94.5 25 C95.2 31.5 93 38 89.5 43.5 L89.5 54 C96 58 102 66 105 88 L59 88 C60 72 64.5 62 70 57 L69.5 48 C65.5 47.5 62.8 45.8 62.2 43.2 C61.8 41.2 63.2 39.8 62.4 38.6 C61.2 37.2 60.5 36.2 61.5 34.8 C59.8 33.4 59.5 32 61.5 30.2 L59.4 26.8 C58.8 25.6 59.5 24.4 61 23.6 C61.5 19.2 63.5 15 67.5 12.2 C70.5 10.4 74.2 10 78 10 Z"
            fill="#0D0807"
          />
        </svg>
      );
    }

    case "sparkline": {
      const pts =
        card.sparkline && card.sparkline.length >= 2
          ? card.sparkline
          : [22, 30, 26, 48, 41, 62, 66];
      const maxX = 112;
      const minX = 12;
      const minY = 30;
      const maxY = 72;
      const coords = pts.map((val, i) => {
        const clamped = Math.max(0, Math.min(100, val));
        const x = minX + (i / (pts.length - 1)) * (maxX - minX);
        const y = maxY - (clamped / 100) * (maxY - minY);
        return { x, y };
      });
      const polyPoints = coords
        .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(" ");
      const last = coords[coords.length - 1];
      const labelSize = Math.max(8, Math.min(14, Math.round(cardW * 0.082)));
      return (
        <div
          className="relative flex h-full w-full flex-col justify-between overflow-hidden p-[10%]"
          style={{
            background:
              "radial-gradient(120% 100% at 85% 0%, #222228 0%, #121216 65%, #0c0c0f 100%)",
          }}
        >
          <span
            className="font-normal tracking-tight text-zinc-400"
            style={{ fontSize: labelSize, lineHeight: 1.2 }}
          >
            {card.label ?? "Season load"}
          </span>
          <svg
            viewBox="0 0 124 84"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <polyline
              points={polyPoints}
              fill="none"
              stroke="rgba(244,244,245,0.78)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={last.x} cy={last.y} r="2.6" fill="#FFFFFF" />
          </svg>
        </div>
      );
    }

    default:
      return null;
  }
}

interface ScatterCardNodeProps {
  card: ScatterCardItem;
  progress: MotionValue<number>;
  constellationWidth: number;
  constellationHeight: number;
  cardScale: number;
  spread: number;
  uid: string;
  reducedMotion: boolean;
}

function ScatterCardNode({
  card,
  progress,
  constellationWidth,
  constellationHeight,
  cardScale,
  spread,
  uid,
  reducedMotion,
}: ScatterCardNodeProps) {
  const cardW = Math.round(card.width * cardScale);
  const cardH = Math.round(card.height * cardScale);
  const radius = Math.max(8, Math.min(18, Math.round(12 * cardScale)));

  const [winStart, winEnd] = card.motionWindow;

  const fromX = card.clusterX * constellationWidth;
  const toX = card.scatterX * constellationWidth * spread;
  const fromY = card.clusterY * constellationHeight;
  const toY = card.scatterY * constellationHeight * spread;

  const x = useTransform(progress, [winStart, winEnd], [fromX, toX]);
  const y = useTransform(progress, [winStart, winEnd], [fromY, toY]);
  const rotate = useTransform(
    progress,
    [winStart, winEnd],
    [card.clusterRotate, card.scatterRotate]
  );
  const scale = useTransform(
    progress,
    [winStart, winEnd],
    [card.clusterScale, card.scatterScale]
  );

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
      style={{ zIndex: card.zIndex }}
    >
      <motion.div
        style={{
          width: cardW,
          height: cardH,
          borderRadius: radius,
          x: reducedMotion ? toX : x,
          y: reducedMotion ? toY : y,
          rotate: reducedMotion ? card.scatterRotate : rotate,
          scale: reducedMotion ? card.scatterScale : scale,
          borderColor: "var(--sc-card-ring)",
        }}
        className="pointer-events-auto relative overflow-hidden border shadow-[0_14px_36px_-8px_rgba(0,0,0,0.26)] will-change-transform select-none"
        role="img"
        aria-label={card.title}
      >
        <motion.div
          className="h-full w-full"
          whileHover={reducedMotion ? undefined : { scale: 1.045 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
        >
          <CardArtworkRenderer card={card} uid={`${uid}-${card.id}`} cardW={cardW} />
        </motion.div>
      </motion.div>
    </div>
  );
}

export const ScatterCluster = React.forwardRef<HTMLDivElement, ScatterClusterProps>(
  function ScatterCluster(
    {
      mode = "scroll",
      headline = "One studio.\nEvery discipline.",
      description = "Track, court, road and snow. Built for the work, measured the same way everywhere it competes.",
      spread = 1,
      theme = "auto",
      cards = DEFAULT_SCATTER_CARDS,
      progress: controlledProgress,
      onProgressChange,
      className,
      style,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const uid = useMemo(() => rawId.replace(/:/g, ""), [rawId]);
    const prefersReducedMotion = useReducedMotion() ?? false;

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);

    const [stageSize, setStageSize] = useState({ width: 1200, height: 720 });
    const [isHovered, setIsHovered] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);

    const clampedSpread = Number.isFinite(spread)
      ? Math.max(0.6, Math.min(1.25, spread))
      : 1;

    useEffect(() => {
      const node = stageRef.current;
      if (!node || typeof ResizeObserver === "undefined") return;

      const updateSize = () => {
        const rect = node.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setStageSize({ width: rect.width, height: rect.height });
        }
      };

      updateSize();
      const observer = new ResizeObserver(updateSize);
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    // Aspect-locked constellation envelope that scales cleanly from 360px mobile to 4K full-screen
    const layout = useMemo(() => {
      const isPortrait = stageSize.height > stageSize.width * 1.05;
      const maxConstellationW = isPortrait
        ? stageSize.width * 0.94
        : Math.min(stageSize.width * 0.92, stageSize.height * 1.62);
      const maxConstellationH = isPortrait
        ? Math.min(stageSize.height * 0.78, stageSize.width * 1.25)
        : Math.min(stageSize.height * 0.88, maxConstellationW / 1.48);

      const cardScale = Math.max(
        0.46,
        Math.min(1.52, Math.min(maxConstellationW / 720, maxConstellationH / 460))
      );

      return {
        constellationWidth: maxConstellationW,
        constellationHeight: maxConstellationH,
        cardScale,
      };
    }, [stageSize.width, stageSize.height]);

    const targetProgress = useMotionValue(prefersReducedMotion ? 1 : 0);
    const smoothProgress = useSpring(targetProgress, {
      stiffness: 150,
      damping: 28,
      mass: 0.42,
    });

    const { scrollYProgress } = useScroll({
      container: scrollContainerRef,
    });

    useEffect(() => {
      if (!onProgressChange) return;
      return smoothProgress.on("change", (val) => {
        onProgressChange(Math.max(0, Math.min(1, val)));
      });
    }, [smoothProgress, onProgressChange]);

    useEffect(() => {
      if (
        typeof controlledProgress === "number" &&
        Number.isFinite(controlledProgress)
      ) {
        targetProgress.set(Math.max(0, Math.min(1, controlledProgress)));
      }
    }, [controlledProgress, targetProgress]);

    useEffect(() => {
      if (typeof controlledProgress === "number") return;
      if (prefersReducedMotion) {
        targetProgress.set(1);
        return;
      }
      if (mode !== "scroll") return;

      targetProgress.set(scrollYProgress.get());
      return scrollYProgress.on("change", (val) => {
        targetProgress.set(val);
      });
    }, [
      mode,
      scrollYProgress,
      targetProgress,
      controlledProgress,
      prefersReducedMotion,
    ]);

    useEffect(() => {
      if (typeof controlledProgress === "number") return;
      if (prefersReducedMotion) {
        targetProgress.set(1);
        return;
      }
      if (mode !== "hover") return;
      targetProgress.set(isHovered || isExpanded ? 1 : 0);
    }, [
      mode,
      isHovered,
      isExpanded,
      targetProgress,
      controlledProgress,
      prefersReducedMotion,
    ]);

    useEffect(() => {
      if (typeof controlledProgress === "number") return;
      if (prefersReducedMotion) {
        targetProgress.set(1);
        return;
      }
      if (mode !== "autoplay") return;

      let scattered = true;
      targetProgress.set(1);

      const timer = window.setInterval(() => {
        if (isHovered) return;
        scattered = !scattered;
        targetProgress.set(scattered ? 1 : 0);
      }, 2400);

      return () => window.clearInterval(timer);
    }, [mode, isHovered, targetProgress, controlledProgress, prefersReducedMotion]);

    const handleToggle = useCallback(() => {
      if (typeof controlledProgress === "number") return;

      if (mode === "scroll") {
        const el = scrollContainerRef.current;
        if (!el) return;
        const maxScroll = el.scrollHeight - el.clientHeight;
        if (maxScroll <= 0) return;
        const goingToExpand = el.scrollTop < maxScroll * 0.5;
        el.scrollTo({
          top: goingToExpand ? maxScroll : 0,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      } else if (mode === "hover") {
        setIsExpanded((prev) => !prev);
      } else if (mode === "autoplay") {
        const next = targetProgress.get() < 0.5 ? 1 : 0;
        targetProgress.set(next);
      }
    }, [mode, controlledProgress, prefersReducedMotion, targetProgress]);

    const handleKeyDown = useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleToggle();
        }
      },
      [handleToggle]
    );

    const textOpacity = useTransform(smoothProgress, [0.12, 0.78], [0.15, 1]);
    const textScale = useTransform(smoothProgress, [0.12, 0.82], [0.94, 1]);

    const headlineLines = useMemo(() => {
      const normalized = headline.replace(/\\n/g, "\n");
      return normalized.split("\n").filter((line) => line.trim().length > 0);
    }, [headline]);

    const themeClassName =
      theme === "dark"
        ? "[--sc-canvas:#0C0C0E] [--sc-ink:#F4F4F5] [--sc-muted:#A1A1AA] [--sc-card-ring:rgba(255,255,255,0.10)]"
        : theme === "light"
          ? "[--sc-canvas:#E8E8E8] [--sc-ink:#141416] [--sc-muted:#5C5C62] [--sc-card-ring:rgba(0,0,0,0.08)]"
          : "[--sc-canvas:#E8E8E8] [--sc-ink:#141416] [--sc-muted:#5C5C62] [--sc-card-ring:rgba(0,0,0,0.08)] dark:[--sc-canvas:#0C0C0E] dark:[--sc-ink:#F4F4F5] dark:[--sc-muted:#A1A1AA] dark:[--sc-card-ring:rgba(255,255,255,0.10)]";

    const isScrollMode = mode === "scroll";

    const headlineFontSize = Math.max(
      24,
      Math.min(68, Math.round(42 * layout.cardScale))
    );
    const descriptionFontSize = Math.max(
      10,
      Math.min(16, Math.round(11.5 * layout.cardScale))
    );
    const textMaxWidth = Math.max(
      220,
      Math.min(540, Math.round(350 * layout.cardScale))
    );

    return (
      <div
        ref={ref}
        role="region"
        tabIndex={0}
        aria-label={`Scatter cluster showcase: ${headline.replace(/\n/g, " ")}`}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative h-[100dvh] min-h-[480px] w-full overflow-hidden font-sans outline-none focus-visible:ring-2 focus-visible:ring-zinc-500/60",
          themeClassName,
          className
        )}
        style={{
          backgroundColor: "var(--sc-canvas)",
          ...style,
        }}
        {...rest}
      >
        <div
          ref={scrollContainerRef}
          className={cn(
            "h-full w-full",
            isScrollMode
              ? "overflow-y-auto overscroll-contain [scrollbar-color:rgba(113,113,122,0.55)_transparent] [scrollbar-width:thin]"
              : "overflow-hidden"
          )}
        >
          <div
            className={cn("relative w-full", isScrollMode ? "h-[225%]" : "h-full")}
          >
            <div
              className={cn(
                "w-full",
                isScrollMode ? "sticky top-0 h-[44.444444%]" : "h-full"
              )}
            >
              <div
                ref={stageRef}
                onClick={handleToggle}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className="relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden select-none"
              >
                <motion.div
                  style={{
                    opacity: prefersReducedMotion ? 1 : textOpacity,
                    scale: prefersReducedMotion ? 1 : textScale,
                    maxWidth: textMaxWidth,
                  }}
                  className="pointer-events-none relative z-[1] mx-auto flex flex-col items-center px-4 text-center"
                >
                  <h2
                    className="leading-[1.06] font-light tracking-[-0.035em]"
                    style={{
                      color: "var(--sc-ink)",
                      fontSize: headlineFontSize,
                    }}
                  >
                    {headlineLines.map((line, index) => (
                      <span key={`${uid}-hl-${index}`} className="block">
                        {line}
                      </span>
                    ))}
                  </h2>
                  {description ? (
                    <p
                      className="mt-3 leading-[1.45] font-normal tracking-[-0.01em] sm:mt-4"
                      style={{
                        color: "var(--sc-muted)",
                        fontSize: descriptionFontSize,
                        maxWidth: Math.round(textMaxWidth * 0.88),
                      }}
                    >
                      {description}
                    </p>
                  ) : null}
                </motion.div>

                {cards.map((card) => (
                  <ScatterCardNode
                    key={card.id}
                    card={card}
                    progress={smoothProgress}
                    constellationWidth={layout.constellationWidth}
                    constellationHeight={layout.constellationHeight}
                    cardScale={layout.cardScale}
                    spread={clampedSpread}
                    uid={uid}
                    reducedMotion={prefersReducedMotion}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

ScatterCluster.displayName = "ScatterCluster";

export { ScatterCluster as component, ScatterCluster as Component };
export default ScatterCluster;
