'use client';

import React, { useId, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUp, Plus, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

export type GrowthBentoTheme = 'auto' | 'light' | 'dark';
export type GrowthBentoAccent = 'violet' | 'indigo' | 'blue' | 'emerald';

export interface GrowthAnalyticsBentoProps
  extends React.HTMLAttributes<HTMLElement> {
  theme?: GrowthBentoTheme;
  accent?: GrowthBentoAccent;
  interactive?: boolean;
  showShadow?: boolean;
  defaultChannelIndex?: number;
  defaultForecastMode?: 'likely' | 'risk';
  defaultEmailActive?: boolean;
  defaultInstagramActive?: boolean;
}

interface AccentPalette {
  primary: string;
  secondary: string;
  light: string;
  soft: string;
  glow: string;
  deep: string;
}

const ACCENT_PALETTES: Record<GrowthBentoAccent, AccentPalette> = {
  violet: {
    primary: '#7C4DFF',
    secondary: '#9333EA',
    light: '#A78BFA',
    soft: '#EDE9FE',
    glow: 'rgba(124, 77, 255, 0.16)',
    deep: '#5B21B6',
  },
  indigo: {
    primary: '#4F46E5',
    secondary: '#6366F1',
    light: '#818CF8',
    soft: '#E0E7FF',
    glow: 'rgba(79, 70, 229, 0.16)',
    deep: '#3730A3',
  },
  blue: {
    primary: '#2563EB',
    secondary: '#3B82F6',
    light: '#60A5FA',
    soft: '#DBEAFE',
    glow: 'rgba(37, 99, 235, 0.16)',
    deep: '#1D4ED8',
  },
  emerald: {
    primary: '#059669',
    secondary: '#10B981',
    light: '#34D399',
    soft: '#D1FAE5',
    glow: 'rgba(16, 185, 129, 0.16)',
    deep: '#047857',
  },
};

interface ConversionChannel {
  id: string;
  label: string;
  metric: string;
  activePath: string;
  activeNodes: Array<{ x: number; y: number }>;
}

const CONVERSION_CHANNELS: ConversionChannel[] = [
  {
    id: 'organic',
    label: 'Organic & Paid Mix',
    metric: '+34% Conversion',
    activePath:
      'M 86 154 L 86 130 L 122 96 L 122 72 L 136 58 L 180 58 L 246 58 L 246 32',
    activeNodes: [
      { x: 52, y: 102 },
      { x: 122, y: 72 },
      { x: 180, y: 102 },
      { x: 246, y: 72 },
      { x: 246, y: 32 },
      { x: 246, y: 102 },
    ],
  },
  {
    id: 'lifecycle',
    label: 'Lifecycle Retargeting',
    metric: '+28% Conversion',
    activePath: 'M 52 102 L 180 102 L 180 58 L 246 58 L 246 32',
    activeNodes: [
      { x: 52, y: 102 },
      { x: 180, y: 102 },
      { x: 246, y: 72 },
      { x: 246, y: 32 },
    ],
  },
  {
    id: 'product',
    label: 'Product-Led Funnel',
    metric: '+46% Conversion',
    activePath: 'M 90 32 L 122 72 L 180 72 L 246 72 L 246 32',
    activeNodes: [
      { x: 90, y: 32 },
      { x: 122, y: 72 },
      { x: 180, y: 32 },
      { x: 246, y: 72 },
      { x: 246, y: 32 },
    ],
  },
];

interface CustomerSignal {
  id: string;
  text: string;
  avatarType: 'person-a' | 'brand' | 'person-b';
  rotate: number;
  positionClass: string;
}

const CUSTOMER_SIGNALS: CustomerSignal[] = [
  {
    id: 'off-brand',
    text: 'This Ad Felt Off-Brand',
    avatarType: 'person-a',
    rotate: -2.5,
    positionClass: 'top-6 left-6 sm:left-8 max-w-[185px]',
  },
  {
    id: 'signal-logs',
    text: 'Thanks For The Signal, We Will Analyze The Logs To Identify The Cause',
    avatarType: 'brand',
    rotate: 2.2,
    positionClass: 'top-[68px] right-4 sm:right-6 max-w-[238px]',
  },
  {
    id: 'onboarding',
    text: 'Loved The Onboarding Experience',
    avatarType: 'person-b',
    rotate: -1.8,
    positionClass: 'bottom-9 left-8 sm:left-11 max-w-[218px]',
  },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeClockwiseArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? '1' : '0';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function describeSegmentPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function SignalAvatar({ type }: { type: CustomerSignal['avatarType'] }) {
  if (type === 'brand') {
    return (
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
          <circle
            cx="12"
            cy="12"
            r="6.5"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
          <path
            d="M12 5.5V8.5M17.6 15.2L15 13.7M6.4 15.2L9 13.7"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  if (type === 'person-a') {
    return (
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-100"
      >
        <svg viewBox="0 0 28 28" className="h-7 w-7" fill="none">
          <rect width="28" height="28" fill="#EFE7DC" />
          <path
            d="M5 28C5 22.8 9 19.5 14 19.5C19 19.5 23 22.8 23 28"
            fill="#6D637A"
          />
          <circle cx="14" cy="12.5" r="5" fill="#F1C3A1" />
          <path
            d="M8.8 11.8C9 8.2 11.4 6.5 14.2 6.5C17.2 6.5 19.1 8.4 19.2 11.6C17.8 9.8 15.8 9.4 13.8 9.6C11.7 9.8 10 10.6 8.8 11.8Z"
            fill="#9C6B43"
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-stone-200"
    >
      <svg viewBox="0 0 28 28" className="h-7 w-7" fill="none">
        <rect width="28" height="28" fill="#E6E4E8" />
        <path
          d="M4.5 28C5 22.4 9 19 14 19C19 19 23 22.4 23.5 28"
          fill="#27272E"
        />
        <path
          d="M8.5 11.5C8.5 7.5 11 5.8 14 5.8C17 5.8 19.5 7.5 19.5 11.5V17.5H8.5V11.5Z"
          fill="#342628"
        />
        <circle cx="14" cy="12.5" r="4.6" fill="#F0C0A4" />
        <path
          d="M9.4 11.5C10.5 9.6 12.2 8.8 14.4 8.8C16.2 8.8 17.6 9.5 18.6 11.1C17.2 10.3 15.7 10 14 10C12.2 10 10.6 10.5 9.4 11.5Z"
          fill="#2B1E20"
        />
      </svg>
    </span>
  );
}

export const GrowthAnalyticsBento = React.forwardRef<
  HTMLElement,
  GrowthAnalyticsBentoProps
>(
  (
    {
      className,
      theme = 'auto',
      accent = 'violet',
      interactive = true,
      showShadow = true,
      defaultChannelIndex = 0,
      defaultForecastMode = 'likely',
      defaultEmailActive = true,
      defaultInstagramActive = false,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const prefersReducedMotion = useReducedMotion();

    const palette = ACCENT_PALETTES[accent] ?? ACCENT_PALETTES.violet;

    const safeInitialChannel =
      defaultChannelIndex >= 0 && defaultChannelIndex < CONVERSION_CHANNELS.length
        ? defaultChannelIndex
        : 0;

    const [channelIndex, setChannelIndex] = useState<number>(safeInitialChannel);
    const [forecastMode, setForecastMode] = useState<'likely' | 'risk'>(
      defaultForecastMode
    );
    const [emailActive, setEmailActive] = useState<boolean>(defaultEmailActive);
    const [instagramActive, setInstagramActive] = useState<boolean>(
      defaultInstagramActive
    );
    const [hasAdjustedCampaign, setHasAdjustedCampaign] =
      useState<boolean>(false);
    const [activeSignalId, setActiveSignalId] = useState<string | null>(null);

    const activeChannel =
      CONVERSION_CHANNELS[channelIndex] ?? CONVERSION_CHANNELS[0];

    const upliftLevel =
      emailActive && instagramActive
        ? 0.9
        : emailActive
          ? 0.72
          : instagramActive
            ? 0.52
            : 0.22;

    const activeSegmentCount =
      emailActive && instagramActive
        ? 5
        : emailActive
          ? 4
          : instagramActive
            ? 3
            : 1;

    const needleRotation = -84 + upliftLevel * 168;

    const forecastTrackPath = describeClockwiseArc(120, 114, 86, -104, 104);
    const forecastProgress = forecastMode === 'likely' ? 0.73 : 0.31;

    const gaugeSegments = [
      { start: -88, end: -55 },
      { start: -52, end: -19 },
      { start: -16, end: 16 },
      { start: 19, end: 52 },
      { start: 55, end: 88 },
    ];

    const springTransition = prefersReducedMotion
      ? { duration: 0.01 }
      : { type: 'spring' as const, stiffness: 240, damping: 26, mass: 0.9 };

    const handleCycleChannel = () => {
      if (!interactive) return;
      setChannelIndex((prev) => (prev + 1) % CONVERSION_CHANNELS.length);
    };

    const handleToggleEmail = () => {
      if (!interactive) return;
      setEmailActive((prev) => !prev);
      setHasAdjustedCampaign(true);
    };

    const handleToggleInstagram = () => {
      if (!interactive) return;
      setInstagramActive((prev) => !prev);
      setHasAdjustedCampaign(true);
    };

    const cardShadowClass = showShadow ? 'gab-card-shadow' : '';

    return (
      <section
        ref={ref}
        data-theme={theme}
        aria-label="Growth analytics feature overview"
        className={cn('gab-root w-full font-sans antialiased', className)}
        style={
          {
            '--gab-accent': palette.primary,
            '--gab-accent-secondary': palette.secondary,
            '--gab-accent-light': palette.light,
            '--gab-accent-soft': palette.soft,
            '--gab-accent-glow': palette.glow,
            '--gab-accent-deep': palette.deep,
          } as React.CSSProperties
        }
        {...rest}
      >
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
          {/* CARD 1: Track What Converts. */}
          <article
            className={cn(
              'gab-card flex flex-col overflow-hidden rounded-2xl border p-2.5',
              cardShadowClass
            )}
          >
            <div className="gab-stage relative flex h-56 w-full flex-col items-center justify-between overflow-hidden rounded-xl px-4 pb-3.5 pt-4 sm:h-60">
              {/* Floating Conversion Metric Pill */}
              <div className="relative z-10 flex w-full justify-end pr-1 sm:pr-4">
                <motion.button
                  type="button"
                  onClick={handleCycleChannel}
                  disabled={!interactive}
                  whileHover={
                    interactive && !prefersReducedMotion
                      ? { y: -1 }
                      : undefined
                  }
                  whileTap={
                    interactive && !prefersReducedMotion
                      ? { scale: 0.98 }
                      : undefined
                  }
                  aria-label={`Active metric: ${activeChannel.metric}. Click to inspect next attribution path`}
                  className={cn(
                    'gab-pill inline-flex items-center gap-2.5 rounded-full border py-1.5 pl-3.5 pr-1.5 text-xs font-medium tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    interactive ? 'cursor-pointer' : 'cursor-default'
                  )}
                >
                  <motion.span
                    key={activeChannel.metric}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 3 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {activeChannel.metric}
                  </motion.span>
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: palette.soft,
                      color: palette.primary,
                    }}
                  >
                    <Plus className="h-3 w-3 stroke-[2.2]" />
                  </span>
                </motion.button>
              </div>

              {/* Attribution Network Graph SVG */}
              <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
                <svg
                  viewBox="0 0 320 170"
                  className="h-44 w-full max-w-[320px]"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id={`gab-path-${uid}`}
                      x1="0%"
                      y1="100%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor={palette.light} />
                      <stop offset="55%" stopColor={palette.primary} />
                      <stop offset="100%" stopColor={palette.secondary} />
                    </linearGradient>
                  </defs>

                  {/* Base Grid Lines */}
                  <g
                    className="gab-wire"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M 90 32 L 246 32" />
                    <path d="M 90 32 L 122 72 L 278 72" />
                    <path d="M 52 102 L 278 102" />
                    <path d="M 180 32 L 180 102 L 138 144" />
                    <path d="M 246 32 L 246 138 Q 246 146 238 146 L 194 146" />
                    <path d="M 122 72 L 122 96 L 86 130 L 86 154" />
                  </g>

                  {/* Active Highlighted Attribution Path */}
                  <motion.path
                    key={activeChannel.id}
                    d={activeChannel.activePath}
                    stroke={`url(#gab-path-${uid})`}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={
                      prefersReducedMotion
                        ? { pathLength: 1, opacity: 1 }
                        : { pathLength: 0.25, opacity: 0.5 }
                    }
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
                    }
                  />

                  {/* Subtle Static Nodes */}
                  {[
                    { x: 90, y: 32 },
                    { x: 180, y: 32 },
                    { x: 52, y: 102 },
                    { x: 122, y: 72 },
                    { x: 180, y: 102 },
                    { x: 246, y: 72 },
                    { x: 246, y: 102 },
                    { x: 246, y: 32 },
                  ].map((node, idx) => (
                    <circle
                      key={`base-${idx}`}
                      cx={node.x}
                      cy={node.y}
                      r="2.4"
                      className="gab-node-idle"
                    />
                  ))}

                  {/* Active Illuminated Nodes */}
                  {activeChannel.activeNodes.map((node, idx) => (
                    <g key={`${activeChannel.id}-node-${idx}`}>
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.x === 246 && node.y === 32 ? 8 : 5.5}
                        fill={palette.glow}
                      />
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.x === 246 && node.y === 32 ? 3.8 : 2.5}
                        fill={palette.primary}
                      />
                    </g>
                  ))}
                </svg>

                {/* Central Lightning Bolt Anchor */}
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 top-[60px] -translate-x-1/2"
                >
                  <Zap
                    className="h-5 w-5"
                    style={{
                      color: palette.primary,
                      fill: palette.primary,
                    }}
                  />
                </div>
              </div>

              {/* Bottom 3 Channel Pill Selectors */}
              <div
                role="tablist"
                aria-label="Attribution channel presets"
                className="relative z-10 flex items-center gap-2.5"
              >
                {CONVERSION_CHANNELS.map((channel, idx) => {
                  const isActive = idx === channelIndex;
                  return (
                    <button
                      key={channel.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={channel.label}
                      disabled={!interactive}
                      onClick={() => setChannelIndex(idx)}
                      className={cn(
                        'gab-tab-pill flex h-6 w-14 items-center justify-center rounded-full border transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        interactive
                          ? 'cursor-pointer hover:-translate-y-0.5'
                          : 'cursor-default'
                      )}
                      style={
                        isActive
                          ? {
                              boxShadow: `0 6px 14px -4px ${palette.glow}, 0 1px 2px rgba(15,15,30,0.06)`,
                            }
                          : undefined
                      }
                    >
                      <span
                        className={cn(
                          'h-0.5 w-6 rounded-full',
                          isActive ? 'gab-tab-bar-active' : 'gab-tab-bar-idle'
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-3.5 pb-3.5 pt-4">
              <h3 className="gab-title text-lg font-medium tracking-tight">
                Track What Converts.
              </h3>
              <p className="gab-desc mt-1.5 text-sm leading-relaxed">
                Connect marketing activities to actual business results. Track
                lift, optimize fast, and double down on what drives growth.
              </p>
            </div>
          </article>

          {/* CARD 2: Know Who Buys Before They Do. */}
          <article
            className={cn(
              'gab-card flex flex-col overflow-hidden rounded-2xl border p-2.5',
              cardShadowClass
            )}
          >
            <div className="gab-stage relative flex h-56 w-full flex-col items-center justify-between overflow-hidden rounded-xl px-4 pb-3.5 pt-3 sm:h-60">
              {/* Concentric Radar & Progress Arc */}
              <div className="relative flex h-44 w-full items-center justify-center">
                <svg
                  viewBox="0 0 240 190"
                  className="h-44 w-60 overflow-visible"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id={`gab-arc-${uid}`}
                      x1="0%"
                      y1="100%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor={palette.primary} />
                      <stop offset="60%" stopColor={palette.secondary} />
                      <stop offset="100%" stopColor={palette.light} />
                    </linearGradient>
                  </defs>

                  {/* Outer Track Arc */}
                  <path
                    d={forecastTrackPath}
                    className="gab-arc-track"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />

                  {/* Active Sweeping Forecast Arc */}
                  <motion.path
                    d={forecastTrackPath}
                    stroke={`url(#gab-arc-${uid})`}
                    strokeWidth="5"
                    strokeLinecap="round"
                    initial={false}
                    animate={{ pathLength: forecastProgress }}
                    transition={springTransition}
                  />
                </svg>

                {/* 3 Stepped Ceramic Concentric Discs */}
                <div
                  aria-hidden="true"
                  className="gab-disc-outer pointer-events-none absolute top-[38px] flex h-[138px] w-[138px] items-center justify-center rounded-full"
                >
                  <div className="gab-disc-mid flex h-[100px] w-[100px] items-center justify-center rounded-full">
                    <div className="gab-disc-inner flex h-[66px] w-[66px] items-center justify-center rounded-full">
                      <motion.div
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { scale: forecastMode === 'likely' ? 1 : 0.92 }
                        }
                        transition={springTransition}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-white"
                        style={{
                          background: `radial-gradient(circle at 32% 28%, ${palette.light}, ${palette.primary} 72%, ${palette.deep})`,
                          boxShadow: `0 6px 16px -2px ${palette.glow}, inset 0 1px 2px rgba(255,255,255,0.45)`,
                        }}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M12 4.5C8.9 4.5 6.8 6.8 6.8 9.6C6.8 11.4 7.7 12.8 8.7 14C9.3 14.7 9.6 15.4 9.7 16.3H14.3C14.4 15.4 14.7 14.7 15.3 14C16.3 12.8 17.2 11.4 17.2 9.6C17.2 6.8 15.1 4.5 12 4.5Z"
                            fill="rgba(255,255,255,0.28)"
                            stroke="white"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M10 19H14"
                            stroke="white"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                        </svg>
                      </motion.div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Forecast Mode Controls */}
              <div
                role="group"
                aria-label="Buyer intent forecast mode"
                className="relative z-10 flex items-center gap-4 text-xs"
              >
                <button
                  type="button"
                  disabled={!interactive}
                  aria-pressed={forecastMode === 'risk'}
                  onClick={() => setForecastMode('risk')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    interactive ? 'cursor-pointer' : 'cursor-default',
                    forecastMode === 'risk'
                      ? 'gab-title'
                      : 'gab-desc hover:opacity-80'
                  )}
                >
                  <ArrowDown
                    className="h-3.5 w-3.5"
                    style={
                      forecastMode === 'risk'
                        ? { color: palette.primary }
                        : undefined
                    }
                  />
                  <span>At Risk</span>
                </button>

                <button
                  type="button"
                  disabled={!interactive}
                  aria-pressed={forecastMode === 'likely'}
                  onClick={() => setForecastMode('likely')}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    interactive ? 'cursor-pointer' : 'cursor-default',
                    forecastMode === 'likely'
                      ? 'gab-title'
                      : 'gab-desc hover:opacity-80'
                  )}
                >
                  <ArrowUp
                    className="h-3.5 w-3.5"
                    style={{ color: palette.primary }}
                  />
                  <span>Likely to Convert</span>
                </button>
              </div>
            </div>

            <div className="px-3.5 pb-3.5 pt-4">
              <h3 className="gab-title text-lg font-medium tracking-tight">
                Know Who Buys Before They Do.
              </h3>
              <p className="gab-desc mt-1.5 text-sm leading-relaxed">
                Anticipate churn, forecast conversions, and understand where to
                invest next — before the data even says so.
              </p>
            </div>
          </article>

          {/* CARD 3: Launch Smarter. Adjust Instantly. */}
          <article
            className={cn(
              'gab-card flex flex-col overflow-hidden rounded-2xl border p-2.5',
              cardShadowClass
            )}
          >
            <div className="gab-stage gab-stage-tinted relative h-56 w-full overflow-hidden rounded-xl p-4 sm:h-60">
              {/* Orthogonal Connector Wires */}
              <svg
                viewBox="0 0 380 220"
                className="pointer-events-none absolute inset-0 h-full w-full"
                fill="none"
                aria-hidden="true"
              >
                <g className="gab-wire" strokeWidth="1.1">
                  <path d="M 154 44 L 222 44 Q 230 44 230 52 L 230 112" />
                  <path d="M 164 114 L 208 114" />
                  <path d="M 122 184 L 166 184" />
                </g>
              </svg>

              {/* Left Column Floating Status & Toggles */}
              <div className="relative z-10 flex h-full max-w-[192px] flex-col justify-between py-0.5">
                {/* Top Pill */}
                <div className="gab-pill inline-flex w-fit items-center gap-2 rounded-xl border px-3 py-1.5 text-xs">
                  <span className="gab-title font-medium">Last evaluated</span>
                  <span className="gab-desc tabular-nums">
                    {hasAdjustedCampaign ? 'Just now' : '4 days ago'}
                  </span>
                </div>

                {/* Middle Interactive Campaign Card */}
                <div className="gab-pill flex flex-col gap-2 rounded-xl border px-3 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="gab-title font-medium">
                      Email Campaign
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={emailActive}
                      aria-label="Toggle Email Campaign"
                      disabled={!interactive}
                      onClick={handleToggleEmail}
                      className={cn(
                        'gab-switch inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs font-semibold leading-none tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        interactive ? 'cursor-pointer' : 'cursor-default'
                      )}
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          emailActive ? 'bg-emerald-400' : 'bg-zinc-300'
                        )}
                      />
                      <span className={emailActive ? 'gab-title' : 'gab-desc'}>
                        {emailActive ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="gab-title font-medium">Instagram Ad</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={instagramActive}
                      aria-label="Toggle Instagram Ad"
                      disabled={!interactive}
                      onClick={handleToggleInstagram}
                      className={cn(
                        'gab-switch inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs font-semibold leading-none tracking-wide focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        interactive ? 'cursor-pointer' : 'cursor-default'
                      )}
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          instagramActive ? 'bg-emerald-400' : 'bg-zinc-300'
                        )}
                      />
                      <span
                        className={instagramActive ? 'gab-title' : 'gab-desc'}
                      >
                        {instagramActive ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Bottom Pill */}
                <div className="gab-pill gab-title inline-flex w-fit items-center rounded-xl border px-3 py-1.5 text-xs font-medium">
                  Engagement Uplift
                </div>
              </div>

              {/* Right Side Sculptural Semicircular Speedometer Gauge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2 right-1 w-[212px] sm:right-3 sm:w-[228px]"
              >
                <svg
                  viewBox="0 0 220 124"
                  className="h-auto w-full overflow-visible"
                  fill="none"
                >
                  <defs>
                    <linearGradient
                      id={`gab-gauge-${uid}`}
                      x1="0%"
                      y1="100%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor={palette.deep} />
                      <stop offset="45%" stopColor={palette.primary} />
                      <stop offset="85%" stopColor={palette.light} />
                      <stop offset="100%" stopColor={palette.soft} />
                    </linearGradient>
                    <linearGradient
                      id={`gab-halo-${uid}`}
                      x1="50%"
                      y1="0%"
                      x2="50%"
                      y2="100%"
                    >
                      <stop
                        offset="0%"
                        stopColor={palette.light}
                        stopOpacity="0.28"
                      />
                      <stop
                        offset="100%"
                        stopColor={palette.light}
                        stopOpacity="0.04"
                      />
                    </linearGradient>
                  </defs>

                  {/* Outer Frosted Lavender Cushion */}
                  <path
                    d="M 10 112 A 100 100 0 0 1 210 112 Z"
                    fill={`url(#gab-halo-${uid})`}
                  />

                  {/* White Outer Rim Base */}
                  <path
                    d="M 20 112 A 90 90 0 0 1 200 112 Z"
                    className="gab-gauge-base"
                  />

                  {/* 5 Segmented Arch Wedges */}
                  {gaugeSegments.map((seg, idx) => {
                    const isFilled = idx < activeSegmentCount;
                    return (
                      <path
                        key={`seg-${idx}`}
                        d={describeSegmentPath(
                          110,
                          110,
                          52,
                          84,
                          seg.start,
                          seg.end
                        )}
                        fill={isFilled ? `url(#gab-gauge-${uid})` : undefined}
                        fillOpacity={isFilled ? 0.55 + idx * 0.1 : undefined}
                        className={isFilled ? undefined : 'gab-gauge-empty'}
                      />
                    );
                  })}

                  {/* Inner Clean Hub Face */}
                  <path
                    d="M 60 112 A 50 50 0 0 1 160 112 Z"
                    className="gab-gauge-base"
                  />

                  {/* Animated Tapered Needle anchored at (110, 106) */}
                  <g transform="translate(110 106)">
                    <motion.g
                      style={{ transformOrigin: '0px 0px' }}
                      initial={false}
                      animate={{ rotate: needleRotation }}
                      transition={springTransition}
                    >
                      <path
                        d="M -6 0 L -0.8 -62 Q 0 -66 0.8 -62 L 6 0 Z"
                        className="gab-needle-body"
                        stroke={palette.light}
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="7.5"
                        className="gab-needle-body"
                        stroke={palette.light}
                        strokeWidth="1.4"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="3"
                        fill={palette.primary}
                        fillOpacity="0.65"
                      />
                    </motion.g>
                  </g>
                </svg>
              </div>
            </div>

            <div className="px-3.5 pb-3.5 pt-4">
              <h3 className="gab-title text-lg font-medium tracking-tight">
                Launch Smarter. Adjust Instantly.
              </h3>
              <p className="gab-desc mt-1.5 text-sm leading-relaxed">
                Switch creatives, offers, or targeting dynamically by region,
                cohort, or behavior — without lifting a finger.
              </p>
            </div>
          </article>

          {/* CARD 4: Let Customers Drive the Next Move. */}
          <article
            className={cn(
              'gab-card flex flex-col overflow-hidden rounded-2xl border p-2.5',
              cardShadowClass
            )}
          >
            <div className="gab-stage relative h-56 w-full overflow-hidden rounded-xl sm:h-60">
              {/* Open Paper Envelope Background */}
              <svg
                viewBox="0 0 360 220"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-full w-full"
                fill="none"
                preserveAspectRatio="xMidYMax meet"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={`gab-env-flap-${uid}`}
                    x1="50%"
                    y1="0%"
                    x2="50%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="var(--gab-env-top)" />
                    <stop offset="100%" stopColor="var(--gab-env-inner)" />
                  </linearGradient>
                  <linearGradient
                    id={`gab-env-front-${uid}`}
                    x1="50%"
                    y1="0%"
                    x2="50%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="var(--gab-env-front-top)" />
                    <stop offset="100%" stopColor="var(--gab-env-front-bot)" />
                  </linearGradient>
                </defs>

                {/* Open Triangular Top Flap */}
                <path
                  d="M 42 114 L 180 34 L 318 114 Z"
                  fill={`url(#gab-env-flap-${uid})`}
                />
                {/* Envelope Inner Pocket */}
                <rect
                  x="42"
                  y="114"
                  width="276"
                  height="106"
                  rx="8"
                  fill="var(--gab-env-inner)"
                />
                {/* Left & Right Side Folds */}
                <path
                  d="M 42 114 L 146 176 L 42 220 Z"
                  fill="var(--gab-env-side)"
                />
                <path
                  d="M 318 114 L 214 176 L 318 220 Z"
                  fill="var(--gab-env-side)"
                />
                {/* Front Bottom Pocket Fold */}
                <path
                  d="M 42 220 L 160 156 Q 180 146 200 156 L 318 220 Z"
                  fill={`url(#gab-env-front-${uid})`}
                />
              </svg>

              {/* 3 Floating Tilted Customer Signal Pills */}
              {CUSTOMER_SIGNALS.map((signal) => {
                const isFocused = activeSignalId === signal.id;
                return (
                  <motion.button
                    key={signal.id}
                    type="button"
                    disabled={!interactive}
                    onClick={() =>
                      setActiveSignalId((prev) =>
                        prev === signal.id ? null : signal.id
                      )
                    }
                    initial={false}
                    animate={{
                      rotate: isFocused ? 0 : signal.rotate,
                      y: isFocused ? -3 : 0,
                      scale: isFocused ? 1.02 : 1,
                    }}
                    whileHover={
                      interactive && !prefersReducedMotion
                        ? { rotate: 0, y: -2 }
                        : undefined
                    }
                    transition={springTransition}
                    className={cn(
                      'gab-signal-pill absolute flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs font-medium leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      signal.positionClass,
                      isFocused ? 'z-20' : 'z-10',
                      interactive ? 'cursor-pointer' : 'cursor-default'
                    )}
                    style={
                      isFocused
                        ? {
                            borderColor: palette.light,
                            boxShadow: `0 12px 28px -8px ${palette.glow}, 0 2px 6px rgba(15,15,30,0.06)`,
                          }
                        : undefined
                    }
                  >
                    <SignalAvatar type={signal.avatarType} />
                    <span className="gab-title">{signal.text}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="px-3.5 pb-3.5 pt-4">
              <h3 className="gab-title text-lg font-medium tracking-tight">
                Let Customers Drive the Next Move.
              </h3>
              <p className="gab-desc mt-1.5 text-sm leading-relaxed">
                Bring product, growth, and brand together by surfacing campaign
                insights straight from the customer voice.
              </p>
            </div>
          </article>
        </div>
      </section>
    );
  }
);

GrowthAnalyticsBento.displayName = 'GrowthAnalyticsBento';

export const component = GrowthAnalyticsBento;
export const Component = GrowthAnalyticsBento;
export default GrowthAnalyticsBento;