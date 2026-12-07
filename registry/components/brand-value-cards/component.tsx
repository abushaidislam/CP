'use client';

import React, { useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type BrandValueIllustration = 'convert' | 'thoughtful' | 'fast';

export interface BrandValueCardItem {
  id: string;
  title: string;
  description: string;
  illustration: BrandValueIllustration;
}

export interface BrandValueCardsProps
  extends React.HTMLAttributes<HTMLElement> {
  /** First muted line of the two-tone display heading */
  headingMuted?: string;
  /** Second high-contrast line of the two-tone display heading */
  headingPrimary?: string;
  /** Feature cards to display */
  items?: BrandValueCardItem[];
  /** Color theme mode ("auto" follows host shadcn/ui light/dark theme) */
  theme?: 'auto' | 'light' | 'dark';
  /** Enable interactive hover and focus motion on cards */
  interactive?: boolean;
  /** Optional callback fired when a card is clicked or activated via keyboard */
  onCardSelect?: (item: BrandValueCardItem, index: number) => void;
}

export const DEFAULT_BRAND_VALUE_ITEMS: BrandValueCardItem[] = [
  {
    id: 'designs-that-convert',
    title: 'Designs that convert',
    description: "Built for today, flexible for what's next.",
    illustration: 'convert',
  },
  {
    id: 'thoughtful-not-trendy',
    title: 'Thoughtful, not trendy',
    description: 'Our work is grounded in purpose, not passing fads.',
    illustration: 'thoughtful',
  },
  {
    id: 'fast-without-the-fuss',
    title: 'Fast without the fuss',
    description: 'A streamlined process. quick, clean, no chaos.',
    illustration: 'fast',
  },
];

const SPRING_CRISP = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 28,
  mass: 0.85,
};

const SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 220,
  damping: 26,
  mass: 0.9,
};

interface IllustrationProps {
  uid: string;
  isActive: boolean;
  reducedMotion: boolean;
}

function ConvertIllustration({
  uid,
  isActive,
  reducedMotion,
}: IllustrationProps) {
  const rippleGlowId = `${uid}-ripple-glow`;
  const rippleBlurId = `${uid}-ripple-blur`;
  const dollarGradId = `${uid}-dollar-grad`;
  const dollarShadowId = `${uid}-dollar-shadow`;

  const rings = [
    { r: 44, delay: 0, targetScale: 1.075 },
    { r: 74, delay: 0.04, targetScale: 1.055 },
    { r: 104, delay: 0.08, targetScale: 1.04 },
  ];

  return (
    <svg
      viewBox="0 0 320 208"
      fill="none"
      aria-hidden="true"
      className="h-full w-full select-none"
    >
      <defs>
        <radialGradient
          id={rippleGlowId}
          cx="50%"
          cy="50%"
          r="54%"
          fx="50%"
          fy="50%"
        >
          <stop
            offset="0%"
            stopColor="var(--bvc-ripple-center)"
            stopOpacity="1"
          />
          <stop
            offset="48%"
            stopColor="var(--bvc-ripple-mid)"
            stopOpacity="0.88"
          />
          <stop
            offset="78%"
            stopColor="var(--bvc-ripple-outer)"
            stopOpacity="0.52"
          />
          <stop
            offset="100%"
            stopColor="var(--bvc-stage-bg)"
            stopOpacity="0"
          />
        </radialGradient>

        <filter
          id={rippleBlurId}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feGaussianBlur stdDeviation="5" />
        </filter>

        <linearGradient id={dollarGradId} x1="25%" y1="10%" x2="80%" y2="95%">
          <stop offset="0%" stopColor="var(--bvc-sculpt-top)" />
          <stop offset="52%" stopColor="var(--bvc-sculpt-mid)" />
          <stop offset="100%" stopColor="var(--bvc-sculpt-bottom)" />
        </linearGradient>

        <filter
          id={dollarShadowId}
          x="-30%"
          y="-20%"
          width="160%"
          height="165%"
        >
          <feDropShadow
            dx="0"
            dy="12"
            stdDeviation="9"
            floodColor="var(--bvc-shadow-color)"
            floodOpacity="0.24"
          />
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="2.5"
            floodColor="var(--bvc-shadow-color)"
            floodOpacity="0.14"
          />
        </filter>
      </defs>

      {/* Ambient concentric studio lighting */}
      <circle cx="160" cy="104" r="128" fill={`url(#${rippleGlowId})`} />

      {/* Soft pillowy embossed concentric ripple rings */}
      <g filter={`url(#${rippleBlurId})`}>
        {rings.map((ring, idx) => (
          <motion.g
            key={ring.r}
            style={{ transformOrigin: '160px 104px' }}
            animate={
              isActive && !reducedMotion
                ? { scale: ring.targetScale }
                : { scale: 1 }
            }
            transition={{ ...SPRING_SOFT, delay: ring.delay }}
          >
            {/* Soft recessed shadow trough */}
            <circle
              cx="160"
              cy="104"
              r={ring.r}
              stroke="var(--bvc-ring-shadow)"
              strokeWidth={idx === 0 ? 12 : idx === 1 ? 14 : 16}
              strokeOpacity={idx === 0 ? 0.56 : idx === 1 ? 0.42 : 0.28}
            />
            {/* Raised soft white crest */}
            <circle
              cx="160"
              cy="104"
              r={ring.r - 5}
              stroke="var(--bvc-ring-highlight)"
              strokeWidth={idx === 0 ? 8 : 9}
              strokeOpacity={idx === 0 ? 0.96 : idx === 1 ? 0.8 : 0.55}
            />
          </motion.g>
        ))}
      </g>

      {/* Sculpted matte-obsidian dollar mark */}
      <motion.g
        style={{ transformOrigin: '160px 104px' }}
        animate={
          isActive && !reducedMotion
            ? { y: -4, scale: 1.045 }
            : { y: 0, scale: 1 }
        }
        transition={SPRING_CRISP}
        filter={`url(#${dollarShadowId})`}
      >
        {/* Vertical stem */}
        <path
          d="M160 46V162"
          stroke={`url(#${dollarGradId})`}
          strokeWidth="10.5"
          strokeLinecap="round"
        />
        {/* S-curve body */}
        <path
          d="M185.5 79.5C184.5 67.8 174 60.5 159.8 60.5C144.8 60.5 135 68.4 135 79.8C135 92.2 145.4 97.4 160.2 101.2C176.2 105.2 187.5 110.6 187.5 124.2C187.5 137.4 176.2 146 159.5 146C143.2 146 132.5 137.8 131.5 125"
          stroke={`url(#${dollarGradId})`}
          strokeWidth="12.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Subtle 1px specular rim highlight */}
        <path
          d="M184.5 78.2C183.5 67.2 173.4 60.5 159.8 60.5C145.6 60.5 136.2 67.8 135.8 78.4"
          stroke="#FFFFFF"
          strokeOpacity="0.16"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </motion.g>
    </svg>
  );
}

function ThoughtfulIllustration({
  uid,
  isActive,
  reducedMotion,
}: IllustrationProps) {
  const gridPatternId = `${uid}-grid-pattern`;
  const padGradId = `${uid}-pad-grad`;
  const padShadowId = `${uid}-pad-shadow`;
  const strokeGradId = `${uid}-stroke-grad`;
  const strokeGlowId = `${uid}-stroke-glow`;
  const penBodyGradId = `${uid}-pen-body`;
  const penTipGradId = `${uid}-pen-tip`;
  const penShadowId = `${uid}-pen-shadow`;

  const sketchPath =
    'M -52 2 C -30 0, -14 -1, -4 -1 C 6 -1, 10 4, 1 10 L -25 22 C -32 25, -28 31, -17 29 C 2 26, 22 20, 44 15';

  return (
    <svg
      viewBox="0 0 320 208"
      fill="none"
      aria-hidden="true"
      className="h-full w-full select-none"
    >
      <defs>
        <pattern
          id={gridPatternId}
          width="34"
          height="34"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 34 0 L 0 0 0 34"
            fill="none"
            stroke="var(--bvc-grid-line)"
            strokeWidth="1"
          />
        </pattern>

        <linearGradient id={padGradId} x1="15%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#26262A" />
          <stop offset="38%" stopColor="#121215" />
          <stop offset="100%" stopColor="#050507" />
        </linearGradient>

        <filter
          id={padShadowId}
          x="-20%"
          y="-20%"
          width="145%"
          height="155%"
        >
          <feDropShadow
            dx="2"
            dy="14"
            stdDeviation="11"
            floodColor="#000000"
            floodOpacity="0.24"
          />
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="3"
            floodColor="#000000"
            floodOpacity="0.14"
          />
        </filter>

        <linearGradient id={strokeGradId} x1="0%" y1="30%" x2="100%" y2="75%">
          <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.16" />
          <stop offset="34%" stopColor="#A5B4FC" stopOpacity="0.45" />
          <stop offset="62%" stopColor="#7DD3FC" stopOpacity="0.82" />
          <stop offset="86%" stopColor="#D9F99D" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="1" />
        </linearGradient>

        <filter
          id={strokeGlowId}
          x="-25%"
          y="-45%"
          width="150%"
          height="190%"
        >
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <linearGradient id={penBodyGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D4D4D8" />
          <stop offset="28%" stopColor="#FAFAFA" />
          <stop offset="56%" stopColor="#FFFFFF" />
          <stop offset="84%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#A1A1AA" />
        </linearGradient>

        <linearGradient id={penTipGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D4D4D8" />
          <stop offset="45%" stopColor="#F4F4F5" />
          <stop offset="100%" stopColor="#A1A1AA" />
        </linearGradient>

        <filter
          id={penShadowId}
          x="-40%"
          y="-20%"
          width="190%"
          height="160%"
        >
          <feDropShadow
            dx="4"
            dy="11"
            stdDeviation="6"
            floodColor="#000000"
            floodOpacity="0.28"
          />
        </filter>
      </defs>

      {/* Architectural grid background */}
      <rect
        x="0"
        y="0"
        width="320"
        height="208"
        fill={`url(#${gridPatternId})`}
      />

      {/* Tilted matte-obsidian sketchpad */}
      <motion.g
        style={{ transformOrigin: '154px 116px' }}
        animate={
          isActive && !reducedMotion
            ? { rotate: -3.5, y: -2 }
            : { rotate: -5.5, y: 0 }
        }
        transition={SPRING_SOFT}
      >
        <g transform="translate(154, 116)">
          {/* Pad body */}
          <rect
            x="-96"
            y="-58"
            width="192"
            height="116"
            rx="16"
            fill={`url(#${padGradId})`}
            filter={`url(#${padShadowId})`}
          />
          {/* Crisp 1px obsidian rim highlight */}
          <rect
            x="-95.5"
            y="-57.5"
            width="191"
            height="115"
            rx="15.5"
            stroke="#FFFFFF"
            strokeOpacity="0.11"
            strokeWidth="1"
          />

          {/* Subtle ambient glow under the active stroke tip */}
          <motion.circle
            cx="41"
            cy="15.5"
            r="14"
            fill="#FEF08A"
            animate={
              isActive && !reducedMotion
                ? { opacity: 0.24, scale: 1.2 }
                : { opacity: 0.13, scale: 1 }
            }
            transition={SPRING_SOFT}
            style={{ transformOrigin: '41px 15.5px' }}
          />

          {/* Soft glow calligraphic stroke */}
          <motion.path
            d={sketchPath}
            stroke={`url(#${strokeGradId})`}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${strokeGlowId})`}
            initial={false}
            animate={
              isActive && !reducedMotion
                ? { pathLength: [0.15, 1], opacity: [0.65, 1] }
                : { pathLength: 1, opacity: 1 }
            }
            transition={
              isActive && !reducedMotion
                ? { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
                : { duration: 0.25 }
            }
          />
        </g>
      </motion.g>

      {/* Sculpted 3D white digital stylus resting at the glowing tip */}
      <motion.g
        style={{ transformOrigin: '198px 128px' }}
        animate={
          isActive && !reducedMotion
            ? {
                x: [0, -8, -2, 0],
                y: [0, 3, -2, 0],
                rotate: [34, 30, 35.5, 34],
              }
            : { x: 0, y: 0, rotate: 34 }
        }
        transition={
          isActive && !reducedMotion
            ? { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            : SPRING_SOFT
        }
        filter={`url(#${penShadowId})`}
      >
        <g transform="translate(198, 128)">
          {/* Fine dark nib */}
          <path d="M -2.2 -7 L 0 0 L 2.2 -7 Z" fill="#3F3F46" />
          {/* Tapered nose cone */}
          <path
            d="M -9.5 -27 L -2.1 -6.5 L 2.1 -6.5 L 9.5 -27 Z"
            fill={`url(#${penTipGradId})`}
          />
          {/* Subtle cone collar seam */}
          <line
            x1="-9.3"
            y1="-27"
            x2="9.3"
            y2="-27"
            stroke="#A1A1AA"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          {/* Main cylindrical barrel */}
          <rect
            x="-9.5"
            y="-108"
            width="19"
            height="81.5"
            rx="2.5"
            fill={`url(#${penBodyGradId})`}
          />
          {/* Cap metallic band */}
          <rect x="-9.5" y="-113" width="19" height="5.5" fill="#E4E4E7" />
          <line
            x1="-9.5"
            y1="-107.8"
            x2="9.5"
            y2="-107.8"
            stroke="#A1A1AA"
            strokeOpacity="0.55"
            strokeWidth="0.9"
          />
          {/* Rounded eraser cap */}
          <path
            d="M -9.5 -113 C -9.5 -119.5, -5.2 -123, 0 -123 C 5.2 -123, 9.5 -119.5, 9.5 -113 Z"
            fill={`url(#${penBodyGradId})`}
          />
          {/* Crisp longitudinal specular highlight */}
          <rect
            x="-2.2"
            y="-116"
            width="3.2"
            height="87"
            rx="1.6"
            fill="#FFFFFF"
            fillOpacity="0.72"
          />
        </g>
      </motion.g>
    </svg>
  );
}

interface CursorBubbleSpec {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  delay: number;
}

const CURSOR_BUBBLES: CursorBubbleSpec[] = [
  { id: 'left', x: 56, y: 102, dx: 6, dy: 0, delay: 0 },
  { id: 'top-right', x: 230, y: 48, dx: -5, dy: 4, delay: 0.05 },
  { id: 'bottom-right', x: 238, y: 148, dx: -5, dy: -4, delay: 0.1 },
];

function FastIllustration({
  uid,
  isActive,
  reducedMotion,
}: IllustrationProps) {
  const dotPatternId = `${uid}-dot-pattern`;
  const medallionGradId = `${uid}-medallion-grad`;
  const medallionShadowId = `${uid}-medallion-shadow`;
  const pillShadowId = `${uid}-pill-shadow`;

  return (
    <svg
      viewBox="0 0 320 208"
      fill="none"
      aria-hidden="true"
      className="h-full w-full select-none"
    >
      <defs>
        <pattern
          id={dotPatternId}
          width="6.5"
          height="6.5"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="3.25" cy="3.25" r="0.9" fill="var(--bvc-dot-color)" />
        </pattern>

        <linearGradient
          id={medallionGradId}
          x1="30%"
          y1="0%"
          x2="75%"
          y2="100%"
        >
          <stop offset="0%" stopColor="var(--bvc-sculpt-top)" />
          <stop offset="48%" stopColor="var(--bvc-sculpt-mid)" />
          <stop offset="100%" stopColor="var(--bvc-sculpt-bottom)" />
        </linearGradient>

        <filter
          id={medallionShadowId}
          x="-35%"
          y="-25%"
          width="170%"
          height="175%"
        >
          <feDropShadow
            dx="0"
            dy="14"
            stdDeviation="11"
            floodColor="var(--bvc-shadow-color)"
            floodOpacity="0.28"
          />
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="3"
            floodColor="var(--bvc-shadow-color)"
            floodOpacity="0.16"
          />
        </filter>

        <filter
          id={pillShadowId}
          x="-30%"
          y="-30%"
          width="160%"
          height="180%"
        >
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="3.5"
            floodColor="var(--bvc-shadow-color)"
            floodOpacity="0.16"
          />
        </filter>
      </defs>

      {/* Fine halftone dot-matrix stage */}
      <rect
        x="0"
        y="0"
        width="320"
        height="208"
        fill={`url(#${dotPatternId})`}
      />

      {/* Three floating multiplayer cursor + chat-pill assemblies */}
      {CURSOR_BUBBLES.map((bubble) => (
        <motion.g
          key={bubble.id}
          animate={
            isActive && !reducedMotion
              ? { x: bubble.dx, y: bubble.dy }
              : { x: 0, y: 0 }
          }
          transition={{ ...SPRING_CRISP, delay: bubble.delay }}
        >
          <g transform={`translate(${bubble.x}, ${bubble.y})`}>
            {/* Outlined pointer cursor */}
            <path
              d="M 0 0 L 14.5 6.4 L 8.2 8.9 L 5.6 15.2 Z"
              fill="var(--bvc-cursor-fill)"
              stroke="var(--bvc-cursor-stroke)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Floating dark chat pill with three typing dots */}
            <g transform="translate(10, -17)" filter={`url(#${pillShadowId})`}>
              <rect
                x="0"
                y="0"
                width="33"
                height="15"
                rx="7.5"
                fill="var(--bvc-pill-bg)"
              />
              {[10.5, 16.5, 22.5].map((cx, dotIdx) => (
                <motion.circle
                  key={cx}
                  cx={cx}
                  cy="7.5"
                  r="1.65"
                  fill="var(--bvc-pill-dot)"
                  animate={
                    isActive && !reducedMotion
                      ? {
                          opacity: [0.45, 1, 0.45],
                          y: [0, -1.6, 0],
                        }
                      : { opacity: 0.9, y: 0 }
                  }
                  transition={
                    isActive && !reducedMotion
                      ? {
                          duration: 0.65,
                          delay: bubble.delay + dotIdx * 0.1,
                          ease: 'easeInOut',
                        }
                      : { duration: 0.2 }
                  }
                />
              ))}
            </g>
          </g>
        </motion.g>
      ))}

      {/* Central matte-obsidian lightning medallion */}
      <motion.g
        style={{ transformOrigin: '160px 104px' }}
        animate={
          isActive && !reducedMotion
            ? { scale: 1.065, y: -2 }
            : { scale: 1, y: 0 }
        }
        transition={SPRING_CRISP}
        filter={`url(#${medallionShadowId})`}
      >
        <circle cx="160" cy="104" r="44" fill={`url(#${medallionGradId})`} />
        {/* Crisp 1px top specular rim */}
        <circle
          cx="160"
          cy="104"
          r="43.25"
          stroke="#FFFFFF"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        {/* Crisp centered lightning bolt */}
        <motion.path
          d="M164.5 79.5L145 107.4H158.6L155.5 128.5L175 100.6H161.4L164.5 79.5Z"
          fill="var(--bvc-bolt-fill)"
          style={{ transformOrigin: '160px 104px' }}
          animate={isActive && !reducedMotion ? { scale: 1.08 } : { scale: 1 }}
          transition={SPRING_CRISP}
        />
      </motion.g>
    </svg>
  );
}

export const BrandValueCards = React.forwardRef<
  HTMLElement,
  BrandValueCardsProps
>(
  (
    {
      headingMuted = 'Why Brands Keep',
      headingPrimary = 'Coming Back.',
      items = DEFAULT_BRAND_VALUE_ITEMS,
      theme = 'auto',
      interactive = true,
      onCardSelect,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, '');
    const scopeClass = `bvc-scope-${uid}`;
    const reducedMotion = Boolean(useReducedMotion());
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const renderIllustration = (
      type: BrandValueIllustration,
      isActive: boolean,
      index: number
    ) => {
      const cardUid = `${uid}-${index}`;
      if (type === 'convert') {
        return (
          <ConvertIllustration
            uid={cardUid}
            isActive={isActive}
            reducedMotion={reducedMotion}
          />
        );
      }
      if (type === 'thoughtful') {
        return (
          <ThoughtfulIllustration
            uid={cardUid}
            isActive={isActive}
            reducedMotion={reducedMotion}
          />
        );
      }
      return (
        <FastIllustration
          uid={cardUid}
          isActive={isActive}
          reducedMotion={reducedMotion}
        />
      );
    };

    const scopedStyles = `
      .${scopeClass} {
        --bvc-heading-muted: #A3A3A3;
        --bvc-heading-primary: #0A0A0A;
        --bvc-card-bg: #FFFFFF;
        --bvc-card-border: #EBEBEB;
        --bvc-card-shadow: 0 14px 34px -14px rgba(0, 0, 0, 0.07), 0 2px 6px rgba(0, 0, 0, 0.03);
        --bvc-card-shadow-hover: 0 20px 42px -14px rgba(0, 0, 0, 0.11), 0 4px 10px rgba(0, 0, 0, 0.04);
        --bvc-stage-bg: #F4F4F5;
        --bvc-stage-border: #ECECEE;
        --bvc-title: #0A0A0A;
        --bvc-desc: #6B6B70;
        --bvc-ripple-center: #FFFFFF;
        --bvc-ripple-mid: #F7F7F8;
        --bvc-ripple-outer: #EFEFF1;
        --bvc-ring-shadow: #E4E4E7;
        --bvc-ring-highlight: #FFFFFF;
        --bvc-sculpt-top: #2E2E32;
        --bvc-sculpt-mid: #141416;
        --bvc-sculpt-bottom: #050506;
        --bvc-shadow-color: #000000;
        --bvc-grid-line: rgba(0, 0, 0, 0.045);
        --bvc-dot-color: rgba(0, 0, 0, 0.085);
        --bvc-cursor-fill: #FFFFFF;
        --bvc-cursor-stroke: #111113;
        --bvc-pill-bg: #0D0D0F;
        --bvc-pill-dot: #D4D4D8;
        --bvc-bolt-fill: #FFFFFF;
      }

      .${scopeClass}[data-bvc-theme="dark"],
      .dark .${scopeClass}[data-bvc-theme="auto"] {
        --bvc-heading-muted: #71717A;
        --bvc-heading-primary: #FAFAFA;
        --bvc-card-bg: #111113;
        --bvc-card-border: #242428;
        --bvc-card-shadow: 0 18px 38px -16px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.35);
        --bvc-card-shadow-hover: 0 24px 48px -16px rgba(0, 0, 0, 0.72), 0 4px 12px rgba(0, 0, 0, 0.45);
        --bvc-stage-bg: #18181B;
        --bvc-stage-border: #27272A;
        --bvc-title: #FAFAFA;
        --bvc-desc: #A1A1AA;
        --bvc-ripple-center: #27272A;
        --bvc-ripple-mid: #1F1F23;
        --bvc-ripple-outer: #1A1A1E;
        --bvc-ring-shadow: #09090B;
        --bvc-ring-highlight: #2E2E34;
        --bvc-sculpt-top: #FFFFFF;
        --bvc-sculpt-mid: #E4E4E7;
        --bvc-sculpt-bottom: #A1A1AA;
        --bvc-shadow-color: #000000;
        --bvc-grid-line: rgba(255, 255, 255, 0.055);
        --bvc-dot-color: rgba(255, 255, 255, 0.11);
        --bvc-cursor-fill: #18181B;
        --bvc-cursor-stroke: #F4F4F5;
        --bvc-pill-bg: #F4F4F5;
        --bvc-pill-dot: #3F3F46;
        --bvc-bolt-fill: #09090B;
      }
    `;

    return (
      <section
        ref={ref}
        data-bvc-theme={theme}
        aria-label={`${headingMuted} ${headingPrimary}`.trim()}
        className={cn(
          scopeClass,
          'w-full font-sans tabular-nums antialiased',
          theme === 'auto' && 'text-foreground',
          className
        )}
        {...rest}
      >
        <style>{scopedStyles}</style>

        <div className="mx-auto w-full max-w-[1080px] px-4 py-14 sm:px-6 sm:py-20">
          {/* Two-tone centered editorial headline */}
          <motion.header
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.48, ease: [0.22, 1, 0.36, 1] }
            }
            className="mx-auto mb-12 max-w-2xl text-center sm:mb-16"
          >
            <h2 className="text-[36px] font-bold leading-[1.03] tracking-[-0.04em] sm:text-[48px] md:text-[56px]">
              <span
                className={cn(
                  'block',
                  theme === 'auto' && 'text-foreground opacity-40'
                )}
                style={
                  theme === 'auto'
                    ? undefined
                    : { color: 'var(--bvc-heading-muted)' }
                }
              >
                {headingMuted}
              </span>
              <span
                className={cn('block', theme === 'auto' && 'text-foreground')}
                style={
                  theme === 'auto'
                    ? undefined
                    : { color: 'var(--bvc-heading-primary)' }
                }
              >
                {headingPrimary}
              </span>
            </h2>
          </motion.header>

          {/* 3-column feature card grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-[18px]">
            {items.map((item, index) => {
              const isActive = interactive && activeIndex === index;
              const isClickable = Boolean(onCardSelect);

              return (
                <motion.article
                  key={item.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.46,
                          delay: 0.08 + index * 0.07,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                  onMouseEnter={() => {
                    if (interactive) setActiveIndex(index);
                  }}
                  onMouseLeave={() => {
                    if (interactive) {
                      setActiveIndex((prev) => (prev === index ? null : prev));
                    }
                  }}
                  onFocus={() => {
                    if (interactive) setActiveIndex(index);
                  }}
                  onBlur={() => {
                    if (interactive) {
                      setActiveIndex((prev) => (prev === index ? null : prev));
                    }
                  }}
                  onClick={
                    isClickable ? () => onCardSelect?.(item, index) : undefined
                  }
                  onKeyDown={
                    isClickable
                      ? (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            onCardSelect?.(item, index);
                          }
                        }
                      : undefined
                  }
                  tabIndex={interactive || isClickable ? 0 : undefined}
                  role={isClickable ? 'button' : undefined}
                  aria-label={isClickable ? item.title : undefined}
                  className={cn(
                    'group relative flex flex-col rounded-[22px] border p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    theme === 'auto' && 'bg-card border-border',
                    isClickable && 'cursor-pointer'
                  )}
                  style={{
                    backgroundColor:
                      theme === 'auto' ? undefined : 'var(--bvc-card-bg)',
                    borderColor:
                      theme === 'auto' ? undefined : 'var(--bvc-card-border)',
                    boxShadow: isActive
                      ? 'var(--bvc-card-shadow-hover)'
                      : 'var(--bvc-card-shadow)',
                  }}
                >
                  {/* Inset visual illustration stage */}
                  <div
                    className={cn(
                      'relative aspect-[16/10.8] w-full overflow-hidden rounded-[17px] border',
                      theme === 'auto' && 'bg-muted border-border'
                    )}
                    style={{
                      backgroundColor:
                        theme === 'auto' ? undefined : 'var(--bvc-stage-bg)',
                      borderColor:
                        theme === 'auto'
                          ? undefined
                          : 'var(--bvc-stage-border)',
                    }}
                  >
                    {renderIllustration(item.illustration, isActive, index)}
                  </div>

                  {/* Card typography block */}
                  <div className="flex flex-1 flex-col px-3.5 pb-5 pt-6">
                    <h3
                      className={cn(
                        'text-[20px] font-semibold leading-[1.2] tracking-[-0.025em]',
                        theme === 'auto' && 'text-foreground'
                      )}
                      style={
                        theme === 'auto'
                          ? undefined
                          : { color: 'var(--bvc-title)' }
                      }
                    >
                      {item.title}
                    </h3>
                    <p
                      className={cn(
                        'mt-2 text-[15px] font-normal leading-[1.42] tracking-[-0.01em]',
                        theme === 'auto' && 'text-muted-foreground'
                      )}
                      style={
                        theme === 'auto'
                          ? undefined
                          : { color: 'var(--bvc-desc)' }
                      }
                    >
                      {item.description}
                    </p>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }
);

BrandValueCards.displayName = 'BrandValueCards';

export const component = BrandValueCards;
export const Component = BrandValueCards;
export default BrandValueCards;