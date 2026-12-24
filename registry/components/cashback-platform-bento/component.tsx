'use client';

import * as React from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { ListFilter, Check, ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CashbackThemeMode = 'auto' | 'light' | 'dark';
export type CashbackAccentPreset = 'cobalt' | 'indigo' | 'emerald';

export interface ActivitySessionItem {
  id: string;
  platform: string;
  action: string;
  lastSynced: string;
  amount: string;
  mark: 'vexor' | 'kova' | 'aether';
}

export interface GrowthPoint {
  label: string;
  amount: number;
  deltaPercent: number;
  x: number;
  y: number;
}

export interface RevenuePeriod {
  id: string;
  label: string;
  amount: string;
  delta: string;
}

export interface CashbackPlatformBentoProps
  extends React.HTMLAttributes<HTMLElement> {
  eyebrow?: string;
  headingLead?: string;
  headingAccent?: string;
  subtitle?: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
  onWithdraw?: (amount: number) => void;
  theme?: CashbackThemeMode;
  accentPreset?: CashbackAccentPreset;
  showIndices?: boolean;
  interactive?: boolean;
  initialCashback?: number;
  activities?: ActivitySessionItem[];
  growthPoints?: GrowthPoint[];
  revenuePeriods?: RevenuePeriod[];
}

const DEFAULT_ACTIVITIES: ActivitySessionItem[] = [
  {
    id: 'act-1',
    platform: 'Vexor',
    action: 'Trade',
    lastSynced: 'Last synced: 2 mins ago',
    amount: '+$4.20',
    mark: 'vexor',
  },
  {
    id: 'act-2',
    platform: 'Kova',
    action: 'Session',
    lastSynced: 'Last synced: 1 hour ago',
    amount: '+$11.80',
    mark: 'kova',
  },
  {
    id: 'act-3',
    platform: 'Aether',
    action: 'Session',
    lastSynced: 'Last synced: 3 hours ago',
    amount: '+$3.10',
    mark: 'aether',
  },
];

const DEFAULT_GROWTH_POINTS: GrowthPoint[] = [
  { label: 'vs Jan', amount: 640, deltaPercent: 9, x: 42, y: 174 },
  { label: 'vs Feb', amount: 980, deltaPercent: 14, x: 102, y: 158 },
  { label: 'vs Mar', amount: 1320, deltaPercent: 18, x: 162, y: 120 },
  { label: 'vs last period', amount: 1840, deltaPercent: 23, x: 224, y: 72 },
  { label: 'projected', amount: 2290, deltaPercent: 29, x: 282, y: 56 },
];

const DEFAULT_REVENUE_PERIODS: RevenuePeriod[] = [
  {
    id: 'monthly',
    label: 'Monthly revenue',
    amount: '$28,601',
    delta: '2% vs last month',
  },
  {
    id: 'quarterly',
    label: 'Quarterly revenue',
    amount: '$84,120',
    delta: '14% vs last quarter',
  },
  {
    id: 'yearly',
    label: 'Annual revenue',
    amount: '$312,450',
    delta: '38% vs last year',
  },
];

const DOT_COLUMNS = [
  { left: '7%', rows: 9, cols: 4, opacity: 0.45 },
  { left: '21%', rows: 6, cols: 4, opacity: 0.35 },
  { left: '74%', rows: 8, cols: 4, opacity: 0.38 },
  { left: '86%', rows: 12, cols: 4, opacity: 0.5 },
];

function BrandMonogram({
  className,
  strokeWidth = 2.1,
}: {
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M5.5 17.5V6.5H10.8C12.9 6.5 14.3 7.7 14.3 9.4C14.3 10.6 13.6 11.5 12.4 11.9C13.9 12.2 14.9 13.3 14.9 14.7C14.9 16.5 13.4 17.5 11.1 17.5H5.5Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 12L19 6.5M14.5 12L19.2 17.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlatformAvatar({ mark }: { mark: ActivitySessionItem['mark'] }) {
  if (mark === 'vexor') {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white shadow-sm">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
          <path
            d="M4.5 6.5L8.2 13.5L11.8 6.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.2 6.5V13.5"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }
  if (mark === 'kova') {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-white shadow-sm">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
          <path
            d="M6.5 13.5C6.5 11 8.4 9.8 10.2 9.4C12 9 13.5 8 13.5 6.5C13.5 5.4 12.4 4.8 10.8 4.8C9.2 4.8 7.8 5.5 7 6.6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M6.5 13.5C7.6 14.5 9.2 15.2 10.8 15.2C12.5 15.2 13.8 14.3 13.8 13"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-900 text-teal-200 shadow-sm">
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path
          d="M6.5 10C6.5 8.1 7.9 6.5 9.6 6.5C11.3 6.5 11.7 8.4 12.8 8.4C13.9 8.4 14.5 7.5 14.5 10C14.5 11.9 13.1 13.5 11.4 13.5C9.7 13.5 9.3 11.6 8.2 11.6C7.1 11.6 6.5 12.5 6.5 10Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

const CashbackPlatformBento = React.forwardRef<
  HTMLElement,
  CashbackPlatformBentoProps
>(function CashbackPlatformBento(
  {
    eyebrow = 'Platform',
    headingLead = 'Everything in',
    headingAccent = 'one place',
    subtitle = 'Track cashback, monitor activity across every platform, and withdraw — all from a single dashboard.',
    ctaLabel = 'Earn Cashback',
    onCtaClick,
    onWithdraw,
    theme = 'auto',
    accentPreset = 'cobalt',
    showIndices = true,
    interactive = true,
    initialCashback = 284.6,
    activities = DEFAULT_ACTIVITIES,
    growthPoints = DEFAULT_GROWTH_POINTS,
    revenuePeriods = DEFAULT_REVENUE_PERIODS,
    className,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const uid = React.useId().replace(/:/g, '');
  const scopeClass = `cpb-${uid}`;

  // Card 01: Interactive withdraw pill state
  const [withdrawn, setWithdrawn] = React.useState(false);

  // Card 02: Interactive growth curve point index (default index 3 => $1,840, +23%)
  const [activePointIdx, setActivePointIdx] = React.useState(
    Math.min(3, Math.max(0, growthPoints.length - 1))
  );

  // Card 03: Live cashback ticker state
  const [liveCashback, setLiveCashback] = React.useState(initialCashback);
  const [liveUpdatedText, setLiveUpdatedText] = React.useState('Updated just now');
  const [liveProgress, setLiveProgress] = React.useState(44);
  const [tickPulse, setTickPulse] = React.useState(false);

  // Card 04 (bottom-left): Activity expand/sort state
  const [showAllActivities, setShowAllActivities] = React.useState(false);
  const [sortByAmount, setSortByAmount] = React.useState(false);

  // Card 05 (bottom-right): Revenue period switcher
  const [periodIdx, setPeriodIdx] = React.useState(0);

  const pulseTimeoutRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    setLiveCashback(initialCashback);
  }, [initialCashback]);

  React.useEffect(() => {
    return () => {
      if (pulseTimeoutRef.current !== null) {
        window.clearTimeout(pulseTimeoutRef.current);
      }
    };
  }, []);

  const activePoint =
    growthPoints[activePointIdx] ?? growthPoints[growthPoints.length - 1];
  const activeRevenue = revenuePeriods[periodIdx] ?? revenuePeriods[0];

  const displayedActivities = React.useMemo(() => {
    if (!sortByAmount) return activities;
    return [...activities].sort((a, b) => {
      const numA = parseFloat(a.amount.replace(/[^0-9.-]/g, '')) || 0;
      const numB = parseFloat(b.amount.replace(/[^0-9.-]/g, '')) || 0;
      return numB - numA;
    });
  }, [activities, sortByAmount]);

  const handleWithdrawToggle = React.useCallback(() => {
    if (!interactive) return;
    setWithdrawn((prev) => {
      const next = !prev;
      if (next && onWithdraw) {
        onWithdraw(liveCashback);
      }
      return next;
    });
  }, [interactive, liveCashback, onWithdraw]);

  const handleLiveTick = React.useCallback(() => {
    if (!interactive) return;
    const increments = [1.4, 2.85, 0.95, 4.15, 1.75];
    const step = increments[Math.floor(liveCashback * 10) % increments.length];
    setLiveCashback((prev) => Number((prev + step).toFixed(2)));
    setLiveProgress((prev) => (prev >= 88 ? 36 : prev + 14));
    setLiveUpdatedText('Synced 1s ago');
    setTickPulse(true);
    if (pulseTimeoutRef.current !== null) {
      window.clearTimeout(pulseTimeoutRef.current);
    }
    pulseTimeoutRef.current = window.setTimeout(() => setTickPulse(false), 420);
  }, [interactive, liveCashback]);

  const handleCurvePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!interactive || growthPoints.length === 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(
        0,
        Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
      );
      const idx = Math.round(ratio * (growthPoints.length - 1));
      setActivePointIdx(idx);
    },
    [interactive, growthPoints.length]
  );

  const handleCurvePointerLeave = React.useCallback(() => {
    if (!interactive) return;
    setActivePointIdx(Math.min(3, Math.max(0, growthPoints.length - 1)));
  }, [interactive, growthPoints.length]);

  const handleCurveKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (!interactive || growthPoints.length === 0) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActivePointIdx((prev) => Math.min(growthPoints.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActivePointIdx((prev) => Math.max(0, prev - 1));
      }
    },
    [interactive, growthPoints.length]
  );

  const handleRevenueCycle = React.useCallback(() => {
    if (!interactive || revenuePeriods.length <= 1) return;
    setPeriodIdx((prev) => (prev + 1) % revenuePeriods.length);
  }, [interactive, revenuePeriods.length]);

  const accentVars = React.useMemo(() => {
    if (accentPreset === 'indigo') {
      return {
        accent: '#3730A3',
        accentLight: '#4F46E5',
        accentSoftBg: '#EEF2FF',
        accentSoftText: '#4338CA',
        accentMutedText: '#6366F1',
        card2Top: '#5664F5',
        card2Mid: '#7D89FA',
        card2Low: '#D6DCFE',
        card2Bottom: '#F5F6FE',
        darkAccent: '#818CF8',
        darkCard2Top: '#312E81',
        darkCard2Mid: '#3730A3',
        darkCard2Bottom: '#171923',
      };
    }
    if (accentPreset === 'emerald') {
      return {
        accent: '#047857',
        accentLight: '#059669',
        accentSoftBg: '#ECFDF5',
        accentSoftText: '#047857',
        accentMutedText: '#34D399',
        card2Top: '#10B981',
        card2Mid: '#34D399',
        card2Low: '#C7F5E5',
        card2Bottom: '#F2FBF8',
        darkAccent: '#34D399',
        darkCard2Top: '#065F46',
        darkCard2Mid: '#047857',
        darkCard2Bottom: '#11181C',
      };
    }
    return {
      accent: '#1D4ED8',
      accentLight: '#2563EB',
      accentSoftBg: '#ECF3FF',
      accentSoftText: '#1D4ED8',
      accentMutedText: '#6C91CC',
      card2Top: '#4A9DF8',
      card2Mid: '#6BB0FA',
      card2Low: '#CFE4FE',
      card2Bottom: '#F3F7FD',
      darkAccent: '#60A5FA',
      darkCard2Top: '#1D4ED8',
      darkCard2Mid: '#1E40AF',
      darkCard2Bottom: '#131824',
    };
  }, [accentPreset]);

  const scopedCss = `
    .${scopeClass} {
      --cpb-ink: #141720;
      --cpb-muted: #667085;
      --cpb-positive: #059669;
      --cpb-accent: ${accentVars.accent};
      --cpb-accent-bright: ${accentVars.accentLight};
      --cpb-accent-soft-bg: ${accentVars.accentSoftBg};
      --cpb-accent-soft-text: ${accentVars.accentSoftText};
      --cpb-accent-muted: ${accentVars.accentMutedText};
      --cpb-cta-bg: #23252A;
      --cpb-cta-fg: #FFFFFF;
      --cpb-cta-badge-bg: #FFFFFF;
      --cpb-cta-badge-fg: #181A20;
      --cpb-card-border: rgba(148, 163, 184, 0.22);
      --cpb-index: rgba(255, 255, 255, 0.78);
      --cpb-card1-bg: linear-gradient(180deg, #E2EBF8 0%, #EDF2FA 56%, #F6F8FC 100%);
      --cpb-card2-bg: linear-gradient(180deg, ${accentVars.card2Top} 0%, ${accentVars.card2Mid} 42%, ${accentVars.card2Low} 76%, ${accentVars.card2Bottom} 100%);
      --cpb-card3-bg: linear-gradient(125deg, #D8E2F4 0%, #E9EFFA 42%, #FAFBFD 86%, #FFFFFF 100%);
      --cpb-card4-bg: linear-gradient(160deg, #DDE7F7 0%, #ECEFF8 48%, #F6F8FC 100%);
      --cpb-card5-bg: linear-gradient(180deg, #BCC8DA 0%, #D4DDEA 46%, #EDF1F7 80%, #F7F9FC 100%);
      --cpb-surface: #FFFFFF;
      --cpb-surface-soft: rgba(255, 255, 255, 0.62);
      --cpb-surface-border: rgba(226, 232, 240, 0.85);
      --cpb-pill-shadow: 0 18px 36px -14px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04);
      --cpb-knob-shadow: 0 8px 18px -6px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      --cpb-track-bg: #E5EAF3;
      --cpb-beam: linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.45) 60%, rgba(255,255,255,0) 100%);
      --cpb-dot: rgba(255, 255, 255, 0.72);
    }
    ${
      theme === 'dark'
        ? `
    .${scopeClass} {
      --cpb-ink: #F8FAFC;
      --cpb-muted: #94A3B8;
      --cpb-positive: #34D399;
      --cpb-accent: ${accentVars.darkAccent};
      --cpb-accent-bright: ${accentVars.darkAccent};
      --cpb-accent-soft-bg: rgba(59, 130, 246, 0.16);
      --cpb-accent-soft-text: #93C5FD;
      --cpb-accent-muted: #94A3B8;
      --cpb-cta-bg: #F8FAFC;
      --cpb-cta-fg: #0F172A;
      --cpb-cta-badge-bg: #0F172A;
      --cpb-cta-badge-fg: #F8FAFC;
      --cpb-card-border: rgba(148, 163, 184, 0.16);
      --cpb-index: rgba(255, 255, 255, 0.55);
      --cpb-card1-bg: linear-gradient(180deg, #172033 0%, #131A29 58%, #101521 100%);
      --cpb-card2-bg: linear-gradient(180deg, ${accentVars.darkCard2Top} 0%, ${accentVars.darkCard2Mid} 48%, ${accentVars.darkCard2Bottom} 100%);
      --cpb-card3-bg: linear-gradient(125deg, #18233A 0%, #131B2C 52%, #0F1523 100%);
      --cpb-card4-bg: linear-gradient(160deg, #172136 0%, #121A2B 52%, #0F1522 100%);
      --cpb-card5-bg: linear-gradient(180deg, #1E293B 0%, #161F30 56%, #101624 100%);
      --cpb-surface: #151C2C;
      --cpb-surface-soft: rgba(21, 28, 44, 0.72);
      --cpb-surface-border: rgba(148, 163, 184, 0.18);
      --cpb-pill-shadow: 0 18px 36px -14px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.35);
      --cpb-knob-shadow: 0 8px 18px -6px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14);
      --cpb-track-bg: #263248;
      --cpb-beam: linear-gradient(180deg, rgba(147,197,253,0.45) 0%, rgba(147,197,253,0.16) 60%, rgba(147,197,253,0) 100%);
      --cpb-dot: rgba(148, 163, 184, 0.34);
    }`
        : theme === 'auto'
          ? `
    .dark .${scopeClass},
    [data-theme="dark"] .${scopeClass} {
      --cpb-ink: #F8FAFC;
      --cpb-muted: #94A3B8;
      --cpb-positive: #34D399;
      --cpb-accent: ${accentVars.darkAccent};
      --cpb-accent-bright: ${accentVars.darkAccent};
      --cpb-accent-soft-bg: rgba(59, 130, 246, 0.16);
      --cpb-accent-soft-text: #93C5FD;
      --cpb-accent-muted: #94A3B8;
      --cpb-cta-bg: #F8FAFC;
      --cpb-cta-fg: #0F172A;
      --cpb-cta-badge-bg: #0F172A;
      --cpb-cta-badge-fg: #F8FAFC;
      --cpb-card-border: rgba(148, 163, 184, 0.16);
      --cpb-index: rgba(255, 255, 255, 0.55);
      --cpb-card1-bg: linear-gradient(180deg, #172033 0%, #131A29 58%, #101521 100%);
      --cpb-card2-bg: linear-gradient(180deg, ${accentVars.darkCard2Top} 0%, ${accentVars.darkCard2Mid} 48%, ${accentVars.darkCard2Bottom} 100%);
      --cpb-card3-bg: linear-gradient(125deg, #18233A 0%, #131B2C 52%, #0F1523 100%);
      --cpb-card4-bg: linear-gradient(160deg, #172136 0%, #121A2B 52%, #0F1522 100%);
      --cpb-card5-bg: linear-gradient(180deg, #1E293B 0%, #161F30 56%, #101624 100%);
      --cpb-surface: #151C2C;
      --cpb-surface-soft: rgba(21, 28, 44, 0.72);
      --cpb-surface-border: rgba(148, 163, 184, 0.18);
      --cpb-pill-shadow: 0 18px 36px -14px rgba(0, 0, 0, 0.55), 0 2px 6px rgba(0, 0, 0, 0.35);
      --cpb-knob-shadow: 0 8px 18px -6px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14);
      --cpb-track-bg: #263248;
      --cpb-beam: linear-gradient(180deg, rgba(147,197,253,0.45) 0%, rgba(147,197,253,0.16) 60%, rgba(147,197,253,0) 100%);
      --cpb-dot: rgba(148, 163, 184, 0.34);
    }`
          : ''
    }
  `;

  const springTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 360, damping: 30, mass: 0.9 };

  return (
    <section
      ref={ref}
      aria-label={`${eyebrow}: ${headingLead} ${headingAccent}`}
      className={cn(
        scopeClass,
        'w-full font-sans antialiased selection:bg-primary selection:text-primary-foreground',
        className
      )}
      {...rest}
    >
      <style>{scopedCss}</style>

      <div className="w-full">
        {/* Header Row */}
        <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-md space-y-2">
            <p
              className="text-xs font-semibold tracking-tight"
              style={{ color: 'var(--cpb-accent)' }}
            >
              {eyebrow}
            </p>
            <h2
              className="text-3xl font-medium tracking-tight sm:text-4xl"
              style={{ color: 'var(--cpb-ink)' }}
            >
              {headingLead}{' '}
              <span style={{ color: 'var(--cpb-accent)' }}>{headingAccent}</span>
            </h2>
            <p
              className="max-w-sm text-sm leading-relaxed"
              style={{ color: 'var(--cpb-muted)' }}
            >
              {subtitle}
            </p>
          </div>

          <div className="shrink-0">
            <motion.button
              type="button"
              onClick={onCtaClick ?? handleLiveTick}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              transition={springTransition}
              className="inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              style={{
                backgroundColor: 'var(--cpb-cta-bg)',
                color: 'var(--cpb-cta-fg)',
              }}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--cpb-cta-badge-bg)',
                  color: 'var(--cpb-cta-badge-fg)',
                }}
              >
                <BrandMonogram className="h-3.5 w-3.5" strokeWidth={2.4} />
              </span>
              <span>{ctaLabel}</span>
            </motion.button>
          </div>
        </header>

        {/* Bento Grid: 3-over-2 asymmetric 6-column grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
          {/* CARD 01: Instant Withdraw Pill */}
          <article
            className="relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-2xl border p-5 sm:col-span-2"
            style={{
              background: 'var(--cpb-card1-bg)',
              borderColor: 'var(--cpb-card-border)',
            }}
          >
            {showIndices ? (
              <span
                className="text-xs font-medium tracking-wider tabular-nums"
                style={{ color: 'var(--cpb-index)' }}
              >
                [ 01 ]
              </span>
            ) : (
              <span className="h-4" aria-hidden="true" />
            )}

            {/* Center Tactile Withdraw Pill */}
            <div className="my-6 flex items-center justify-center">
              <button
                type="button"
                onClick={handleWithdrawToggle}
                disabled={!interactive}
                aria-pressed={withdrawn}
                aria-label={
                  withdrawn
                    ? 'Cashback withdrawn. Activate to reset.'
                    : 'Withdraw available cashback'
                }
                className="group relative flex h-16 w-full max-w-[232px] items-center justify-between rounded-full border p-1.5 transition-shadow duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
                style={{
                  backgroundColor: 'var(--cpb-surface)',
                  borderColor: 'var(--cpb-surface-border)',
                  boxShadow: 'var(--cpb-pill-shadow)',
                }}
              >
                <span
                  className={cn(
                    'pl-6 text-lg font-medium tracking-tight transition-opacity duration-150',
                    withdrawn ? 'opacity-100' : 'opacity-65 group-hover:opacity-90'
                  )}
                  style={{
                    color: withdrawn ? 'var(--cpb-accent)' : 'var(--cpb-muted)',
                  }}
                >
                  {withdrawn ? 'Withdrawn' : 'Withdraw'}
                </span>

                <motion.span
                  layout={!prefersReducedMotion}
                  transition={springTransition}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border"
                  style={{
                    backgroundColor: withdrawn
                      ? 'var(--cpb-accent-soft-bg)'
                      : 'var(--cpb-surface)',
                    borderColor: 'var(--cpb-surface-border)',
                    boxShadow: 'var(--cpb-knob-shadow)',
                    color: withdrawn ? 'var(--cpb-accent)' : 'var(--cpb-muted)',
                  }}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {withdrawn ? (
                      <motion.span
                        key="done"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { scale: 0.7, opacity: 0 }
                        }
                        animate={{ scale: 1, opacity: 1 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { scale: 0.7, opacity: 0 }
                        }
                        transition={{ duration: 0.18 }}
                      >
                        <Check className="h-5 w-5" strokeWidth={2.2} />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="mark"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { scale: 0.8, opacity: 0 }
                        }
                        animate={{ scale: 1, opacity: 0.45 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { scale: 0.8, opacity: 0 }
                        }
                        transition={{ duration: 0.18 }}
                      >
                        <BrandMonogram className="h-6 w-6" strokeWidth={1.6} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.span>
              </button>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--cpb-muted)' }}>
              <strong className="font-semibold" style={{ color: 'var(--cpb-ink)' }}>
                It&apos;s your money.
              </strong>{' '}
              No minimum. Withdraw whenever you want.
            </p>
          </article>

          {/* CARD 02: Monthly Growth Curve */}
          <article
            tabIndex={interactive ? 0 : undefined}
            role={interactive ? 'slider' : undefined}
            aria-label={interactive ? 'Monthly cashback growth timeline' : undefined}
            aria-valuemin={interactive ? 0 : undefined}
            aria-valuemax={interactive ? growthPoints.length - 1 : undefined}
            aria-valuenow={interactive ? activePointIdx : undefined}
            aria-valuetext={
              interactive
                ? `$${activePoint.amount.toLocaleString('en-US')}, up ${activePoint.deltaPercent}% ${activePoint.label}`
                : undefined
            }
            onPointerMove={handleCurvePointerMove}
            onPointerLeave={handleCurvePointerLeave}
            onKeyDown={handleCurveKeyDown}
            className="relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-2xl border p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:col-span-2"
            style={{
              background: 'var(--cpb-card2-bg)',
              borderColor: 'var(--cpb-card-border)',
            }}
          >
            {/* Subtle horizontal atmospheric grid lines */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-10 bottom-20 flex flex-col justify-between opacity-20"
            >
              <span className="block h-px w-full bg-white" />
              <span className="block h-px w-full bg-white" />
              <span className="block h-px w-full bg-white" />
              <span className="block h-px w-full bg-white" />
            </div>

            <div className="relative z-10 space-y-3">
              {showIndices ? (
                <span className="block text-xs font-medium tracking-wider text-white opacity-75 tabular-nums">
                  [ 02 ]
                </span>
              ) : (
                <span className="block h-4" aria-hidden="true" />
              )}

              <div>
                <div className="text-4xl font-normal tracking-tight text-white tabular-nums">
                  ${activePoint.amount.toLocaleString('en-US')}
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-white opacity-85 tabular-nums">
                  <ArrowUp className="h-3 w-3" strokeWidth={2.4} />
                  <span>
                    {activePoint.deltaPercent}% {activePoint.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Growth Spline SVG */}
            <div className="pointer-events-none absolute inset-x-0 top-16 bottom-12">
              <svg
                viewBox="0 0 320 200"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="h-full w-full overflow-visible"
              >
                <defs>
                  <linearGradient
                    id={`area-${uid}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </linearGradient>
                  <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                    <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <path
                  d="M -6 176 C 58 176, 106 164, 152 124 C 194 86, 224 66, 326 50 L 326 210 L -6 210 Z"
                  fill={`url(#area-${uid})`}
                />
                <path
                  d="M -6 176 C 58 176, 106 164, 152 124 C 194 86, 224 66, 326 50"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.75"
                  strokeOpacity="0.92"
                />

                <motion.g
                  animate={{ x: activePoint.x, y: activePoint.y }}
                  transition={springTransition}
                >
                  <circle r="15" fill={`url(#glow-${uid})`} />
                  <circle r="4.2" fill="#FFFFFF" />
                </motion.g>
              </svg>
            </div>

            <p
              className="relative z-10 text-xs leading-relaxed"
              style={{ color: 'var(--cpb-muted)' }}
            >
              <strong className="font-semibold" style={{ color: 'var(--cpb-ink)' }}>
                Growing every month.
              </strong>{' '}
              The more you trade or stake, the more accrues.
            </p>
          </article>

          {/* CARD 03: Live Cashback Readout */}
          <article
            className="relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-2xl border p-5 sm:col-span-2"
            style={{
              background: 'var(--cpb-card3-bg)',
              borderColor: 'var(--cpb-card-border)',
            }}
          >
            {showIndices ? (
              <span
                className="text-xs font-medium tracking-wider tabular-nums"
                style={{ color: 'var(--cpb-index)' }}
              >
                [ 03 ]
              </span>
            ) : (
              <span className="h-4" aria-hidden="true" />
            )}

            {/* Floating Live Cashback Card */}
            <div className="relative -mr-9 my-4">
              <button
                type="button"
                onClick={handleLiveTick}
                disabled={!interactive}
                aria-label="Simulate live cashback update"
                className="w-full rounded-2xl border p-5 text-left transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
                style={{
                  backgroundColor: 'var(--cpb-surface)',
                  borderColor: 'var(--cpb-surface-border)',
                  boxShadow: 'var(--cpb-pill-shadow)',
                }}
              >
                <div
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--cpb-accent-soft-bg)',
                  }}
                >
                  <span
                    className={cn(
                      'flex h-3 w-3 items-center justify-center rounded-full border transition-transform duration-150',
                      tickPulse && !prefersReducedMotion ? 'scale-110' : 'scale-100'
                    )}
                    style={{ borderColor: 'var(--cpb-accent-bright)' }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--cpb-accent-bright)' }}
                    />
                  </span>
                  <span style={{ color: 'var(--cpb-accent-soft-text)' }}>Live</span>
                  <span style={{ color: 'var(--cpb-accent-muted)' }}>Cashback</span>
                </div>

                <div
                  className="mt-3 text-3xl font-medium tracking-tight tabular-nums sm:text-4xl"
                  style={{ color: 'var(--cpb-ink)' }}
                >
                  ${liveCashback.toFixed(2)}
                </div>

                <p className="mt-1 text-xs" style={{ color: 'var(--cpb-muted)' }}>
                  {liveUpdatedText}
                </p>

                <div
                  className="mt-5 h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--cpb-track-bg)' }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    animate={{ width: `${liveProgress}%` }}
                    transition={springTransition}
                    style={{
                      background:
                        'linear-gradient(90deg, var(--cpb-accent-bright) 0%, var(--cpb-accent-muted) 100%)',
                    }}
                  />
                </div>
              </button>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--cpb-muted)' }}>
              <strong className="font-semibold" style={{ color: 'var(--cpb-ink)' }}>
                Your cashback, live.
              </strong>{' '}
              Every platform. One number. Updated in real time.
            </p>
          </article>

          {/* CARD 04 (Bottom-Left): Recent Activity Feed */}
          <article
            className="relative flex min-h-[352px] flex-col justify-between overflow-hidden rounded-2xl border p-5 sm:col-span-3"
            style={{
              background: 'var(--cpb-card4-bg)',
              borderColor: 'var(--cpb-card-border)',
            }}
          >
            {showIndices ? (
              <span
                className="text-xs font-medium tracking-wider tabular-nums"
                style={{ color: 'var(--cpb-index)' }}
              >
                [ 04 ]
              </span>
            ) : (
              <span className="h-4" aria-hidden="true" />
            )}

            {/* Frosted Activity Container */}
            <div className="mx-auto my-5 w-full max-w-sm">
              <div
                className="rounded-2xl border p-2.5"
                style={{
                  backgroundColor: 'var(--cpb-surface-soft)',
                  borderColor: 'var(--cpb-surface-border)',
                  boxShadow: 'var(--cpb-pill-shadow)',
                }}
              >
                <div
                  className="overflow-hidden rounded-xl border"
                  style={{
                    backgroundColor: 'var(--cpb-surface)',
                    borderColor: 'var(--cpb-surface-border)',
                  }}
                >
                  {/* Activity Header */}
                  <div
                    className="flex items-center justify-between border-b px-4 py-2.5"
                    style={{ borderColor: 'var(--cpb-surface-border)' }}
                  >
                    <span
                      className="text-xs font-medium"
                      style={{ color: 'var(--cpb-muted)' }}
                    >
                      Recent activity
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          interactive && setShowAllActivities((prev) => !prev)
                        }
                        disabled={!interactive}
                        className="text-xs font-medium transition-opacity duration-150 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
                        style={{ color: 'var(--cpb-muted)' }}
                      >
                        {showAllActivities ? 'Compact' : 'View all'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          interactive && setSortByAmount((prev) => !prev)
                        }
                        disabled={!interactive}
                        aria-label="Sort activity by cashback amount"
                        aria-pressed={sortByAmount}
                        className="rounded p-0.5 transition-opacity duration-150 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
                        style={{
                          color: sortByAmount
                            ? 'var(--cpb-accent)'
                            : 'var(--cpb-muted)',
                        }}
                      >
                        <ListFilter className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Activity Rows */}
                  <ul
                    className="divide-y"
                    style={{ borderColor: 'var(--cpb-surface-border)' }}
                  >
                    {displayedActivities.map((item, idx) => {
                      const isSoftened = idx === 2 && !showAllActivities;
                      return (
                        <motion.li
                          key={item.id}
                          layout={!prefersReducedMotion}
                          transition={springTransition}
                          className={cn(
                            'flex items-center justify-between gap-3 px-4 py-3 transition-opacity duration-200',
                            isSoftened ? 'opacity-40 blur-[1.5px]' : 'opacity-100 blur-0'
                          )}
                          style={{ borderColor: 'var(--cpb-surface-border)' }}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <PlatformAvatar mark={item.mark} />
                            <div className="min-w-0">
                              <p
                                className="truncate text-xs font-semibold"
                                style={{ color: 'var(--cpb-ink)' }}
                              >
                                {item.platform} · {item.action}
                              </p>
                              <p
                                className="truncate text-xs"
                                style={{ color: 'var(--cpb-muted)' }}
                              >
                                {item.lastSynced}
                              </p>
                            </div>
                          </div>

                          <span
                            className="shrink-0 text-xs font-semibold tabular-nums"
                            style={{ color: 'var(--cpb-positive)' }}
                          >
                            {item.amount}
                          </span>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--cpb-muted)' }}>
              <strong className="font-semibold" style={{ color: 'var(--cpb-ink)' }}>
                Every session tracked.
              </strong>{' '}
              Each trade and session logged automatically. Nothing manual.
            </p>
          </article>

          {/* CARD 05 (Bottom-Right): Referral Monthly Revenue */}
          <article
            className="relative flex min-h-[352px] flex-col justify-between overflow-hidden rounded-2xl border p-5 sm:col-span-3"
            style={{
              background: 'var(--cpb-card5-bg)',
              borderColor: 'var(--cpb-card-border)',
            }}
          >
            {/* Background Dot-Matrix Columns */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-14 top-16 overflow-hidden"
            >
              {DOT_COLUMNS.map((col, colIndex) => (
                <div
                  key={colIndex}
                  className="absolute bottom-0 grid gap-1.5"
                  style={{
                    left: col.left,
                    gridTemplateColumns: `repeat(${col.cols}, 4px)`,
                    opacity: col.opacity,
                  }}
                >
                  {Array.from({ length: col.rows * col.cols }).map((_, dotIdx) => (
                    <span
                      key={dotIdx}
                      className="h-1 w-1 rounded-full"
                      style={{ backgroundColor: 'var(--cpb-dot)' }}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Vertical Luminous Beacon Pillar */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-14 bottom-10 w-9 -translate-x-1/2"
              style={{ background: 'var(--cpb-beam)' }}
            />

            {/* Beacon Halo Node */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-11 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.88) 0%, rgba(191,219,254,0.38) 55%, rgba(255,255,255,0) 75%)',
              }}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-sky-100 opacity-90 shadow-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-white shadow-sm" />
              </span>
            </div>

            {showIndices ? (
              <span
                className="relative z-10 text-xs font-medium tracking-wider tabular-nums"
                style={{ color: 'var(--cpb-index)' }}
              >
                [ 05 ]
              </span>
            ) : (
              <span className="relative z-10 h-4" aria-hidden="true" />
            )}

            {/* Center Revenue Card */}
            <div className="relative z-10 my-6 flex items-center justify-center pt-4">
              <motion.button
                type="button"
                onClick={handleRevenueCycle}
                disabled={!interactive}
                whileHover={prefersReducedMotion || !interactive ? undefined : { y: -2 }}
                whileTap={
                  prefersReducedMotion || !interactive ? undefined : { scale: 0.99 }
                }
                transition={springTransition}
                aria-label={`${activeRevenue.label}: ${activeRevenue.amount}. Click to cycle reporting period.`}
                className="w-full max-w-[240px] rounded-2xl border px-6 py-5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
                style={{
                  backgroundColor: 'var(--cpb-surface)',
                  borderColor: 'var(--cpb-surface-border)',
                  boxShadow: 'var(--cpb-pill-shadow)',
                }}
              >
                <p className="text-xs font-medium" style={{ color: 'var(--cpb-muted)' }}>
                  {activeRevenue.label}
                </p>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeRevenue.id}
                    initial={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                    }
                    transition={{ duration: 0.18 }}
                    className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl"
                    style={{ color: 'var(--cpb-ink)' }}
                  >
                    {activeRevenue.amount}
                  </motion.div>
                </AnimatePresence>

                <div className="mt-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium tabular-nums">
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: 'var(--cpb-accent-bright)' }}
                  >
                    <BrandMonogram className="h-2.5 w-2.5" strokeWidth={2.5} />
                  </span>
                  <span
                    className="inline-flex items-center gap-0.5"
                    style={{ color: 'var(--cpb-accent-bright)' }}
                  >
                    <ArrowUp className="h-3 w-3" strokeWidth={2.5} />
                    <span>{activeRevenue.delta}</span>
                  </span>
                </div>
              </motion.button>
            </div>

            <p
              className="relative z-10 text-xs leading-relaxed"
              style={{ color: 'var(--cpb-muted)' }}
            >
              <strong className="font-semibold" style={{ color: 'var(--cpb-ink)' }}>
                Earn while others trade.
              </strong>{' '}
              A cut of your referrals&apos; cashback — on top of your own.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
});

CashbackPlatformBento.displayName = 'CashbackPlatformBento';

export {
  CashbackPlatformBento,
  CashbackPlatformBento as component,
  CashbackPlatformBento as Component,
};
export default CashbackPlatformBento;