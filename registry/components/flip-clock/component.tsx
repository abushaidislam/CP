'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type FlipClockMode = 'clock' | 'countdown' | 'static';
export type FlipClockSize = 'sm' | 'md' | 'lg';
export type FlipClockTheme = 'dark' | 'light' | 'auto';

export interface FlipClockTime {
  hours: string;
  minutes: string;
  seconds: string;
  period?: 'AM' | 'PM';
}

export interface FlipClockProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  /** Operating mode: live system clock, countdown timer, or static display. */
  mode?: FlipClockMode;
  /** Controlled time as a Date instance or "HH:MM:SS" / "HH:MM" string. */
  value?: Date | string;
  /** Initial time string ("HH:MM:SS") for static or countdown mode. Defaults to "23:28:59" (11:28:59 PM). */
  defaultTime?: string;
  /** Render 24-hour time instead of 12-hour with AM/PM badge. Defaults to false. */
  use24Hour?: boolean;
  /** Display the compact bottom-aligned seconds split-flap tile. Defaults to true. */
  showSeconds?: boolean;
  /** Responsive size preset controlling tile geometry. Defaults to "md". */
  size?: FlipClockSize;
  /** Visual surface theme. "dark" matches the classic obsidian flip clock; "auto" follows system/class dark mode. */
  theme?: FlipClockTheme;
  /** Duration of the 3D mechanical flip transition in milliseconds. Defaults to 600. */
  flipDurationMs?: number;
  /** Allow clicking or pressing Enter/Space on any tile to trigger a tactile flip. Defaults to true. */
  interactive?: boolean;
  /** Pause live clock or countdown ticking. Defaults to false. */
  paused?: boolean;
  /** Optional IANA timezone identifier (e.g. "America/New_York", "UTC") for clock mode. */
  timezone?: string;
  /** Invoked whenever the displayed time updates. */
  onTick?: (time: FlipClockTime) => void;
  /** Accessible label for the clock group. */
  ariaLabel?: string;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function parseTimeString(raw: string): { h: number; m: number; s: number } {
  const cleaned = raw.trim().toUpperCase();
  const isPM = cleaned.includes('PM');
  const isAM = cleaned.includes('AM');
  const parts = cleaned
    .replace(/[^0-9:]/g, '')
    .split(':')
    .map((p) => parseInt(p, 10));

  let h = Number.isFinite(parts[0]) ? parts[0] : 23;
  const m = Number.isFinite(parts[1]) ? Math.min(59, Math.max(0, parts[1])) : 28;
  const s = Number.isFinite(parts[2]) ? Math.min(59, Math.max(0, parts[2])) : 59;

  if (isPM && h < 12) h += 12;
  if (isAM && h === 12) h = 0;
  h = ((h % 24) + 24) % 24;

  return { h, m, s };
}

function extractDateHMS(date: Date, timezone?: string): { h: number; m: number; s: number } {
  if (timezone) {
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      const parts = formatter.formatToParts(date);
      const getPart = (type: string) => {
        const found = parts.find((p) => p.type === type)?.value ?? '0';
        const parsed = parseInt(found, 10);
        return Number.isFinite(parsed) ? parsed : 0;
      };
      return {
        h: getPart('hour') % 24,
        m: getPart('minute') % 60,
        s: getPart('second') % 60,
      };
    } catch {
      // Fallback to local time if timezone string is invalid
    }
  }
  return {
    h: date.getHours(),
    m: date.getMinutes(),
    s: date.getSeconds(),
  };
}

function formatHMS(
  hms: { h: number; m: number; s: number },
  use24Hour: boolean
): FlipClockTime {
  if (use24Hour) {
    return {
      hours: pad2(hms.h),
      minutes: pad2(hms.m),
      seconds: pad2(hms.s),
    };
  }
  const period: 'AM' | 'PM' = hms.h >= 12 ? 'PM' : 'AM';
  const h12 = hms.h % 12 === 0 ? 12 : hms.h % 12;
  return {
    hours: pad2(h12),
    minutes: pad2(hms.m),
    seconds: pad2(hms.s),
    period,
  };
}

interface FlipUnitProps {
  value: string;
  label: string;
  variant: 'main' | 'sec';
  period?: 'AM' | 'PM';
  flipDurationMs: number;
  reducedMotion: boolean;
  animateChanges: boolean;
  interactive: boolean;
  scopeClass: string;
  onManualTrigger?: () => void;
}

function FlipUnit({
  value,
  label,
  variant,
  period,
  flipDurationMs,
  reducedMotion,
  animateChanges,
  interactive,
  scopeClass,
  onManualTrigger,
}: FlipUnitProps) {
  const [currentVal, setCurrentVal] = useState(value);
  const [prevVal, setPrevVal] = useState(value);
  const [flipKey, setFlipKey] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerFlip = useCallback(
    (fromValue: string, toValue: string) => {
      if (reducedMotion) {
        setPrevVal(toValue);
        setCurrentVal(toValue);
        setIsFlipping(false);
        return;
      }
      setPrevVal(fromValue);
      setCurrentVal(toValue);
      setFlipKey((k) => k + 1);
      setIsFlipping(true);

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setIsFlipping(false);
        setPrevVal(toValue);
      }, flipDurationMs + 32);
    },
    [flipDurationMs, reducedMotion]
  );

  useEffect(() => {
    if (value === currentVal) return;
    if (!animateChanges || reducedMotion) {
      setPrevVal(value);
      setCurrentVal(value);
      setIsFlipping(false);
      return;
    }
    triggerFlip(currentVal, value);
  }, [value, currentVal, animateChanges, reducedMotion, triggerFlip]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleActivate = useCallback(() => {
    if (!interactive) return;
    if (onManualTrigger) {
      onManualTrigger();
    } else {
      triggerFlip(currentVal, currentVal);
    }
  }, [interactive, onManualTrigger, triggerFlip, currentVal]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleActivate();
      }
    },
    [interactive, handleActivate]
  );

  const halfDur = Math.max(90, Math.round(flipDurationMs / 2));

  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={`${label}: ${currentVal}${period ? ` ${period}` : ''}${
        interactive ? '. Activate to flip.' : ''
      }`}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      data-unit={variant}
      className={cn(
        `${scopeClass}-unit relative shrink-0 select-none`,
        interactive &&
          'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
      )}
      style={{
        ['--fc-half-dur' as string]: `${halfDur}ms`,
      }}
    >
      {/* 3D stage with overflow-visible so the folding flap projects naturally in perspective */}
      <div
        className={`${scopeClass}-shell relative h-full w-full`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Static Upper Half (upcoming/current value) */}
        <div
          className={`${scopeClass}-half-top absolute inset-x-0 top-0 h-1/2 overflow-hidden`}
          style={{ zIndex: 1 }}
        >
          <span
            className={`${scopeClass}-digit ${scopeClass}-digit-top block w-full text-center font-bold tabular-nums`}
          >
            {currentVal}
          </span>
          {isFlipping && (
            <span
              key={`reveal-${flipKey}`}
              aria-hidden="true"
              className={`${scopeClass}-reveal-top pointer-events-none absolute inset-0`}
            />
          )}
        </div>

        {/* Static Lower Half (holds previous value until unfolding bottom flap lands) */}
        <div
          className={`${scopeClass}-half-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden`}
          style={{ zIndex: 1 }}
        >
          <span
            className={`${scopeClass}-digit ${scopeClass}-digit-bottom block w-full text-center font-bold tabular-nums`}
          >
            {isFlipping ? prevVal : currentVal}
          </span>

          {period && (
            <span
              aria-hidden="true"
              className={`${scopeClass}-period pointer-events-none absolute font-bold uppercase tracking-tight`}
            >
              {period}
            </span>
          )}

          {isFlipping && (
            <span
              key={`cast-${flipKey}`}
              aria-hidden="true"
              className={`${scopeClass}-cast pointer-events-none absolute inset-0`}
            />
          )}
        </div>

        {/* Animated Upper Falling Flap (previous value folds down 0deg -> -90deg) */}
        {isFlipping && (
          <div
            key={`flap-top-${flipKey}`}
            aria-hidden="true"
            className={`${scopeClass}-half-top ${scopeClass}-flap-top absolute inset-x-0 top-0 h-1/2 overflow-hidden`}
            style={{
              transformOrigin: '50% 100%',
              backfaceVisibility: 'hidden',
              zIndex: 6,
            }}
          >
            <span
              className={`${scopeClass}-digit ${scopeClass}-digit-top block w-full text-center font-bold tabular-nums`}
            >
              {prevVal}
            </span>
            <span
              className={`${scopeClass}-shade-top pointer-events-none absolute inset-0`}
            />
          </div>
        )}

        {/* Animated Lower Unfolding Flap (current value unfolds 90deg -> 0deg) */}
        {isFlipping && (
          <div
            key={`flap-bottom-${flipKey}`}
            aria-hidden="true"
            className={`${scopeClass}-half-bottom ${scopeClass}-flap-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden`}
            style={{
              transformOrigin: '50% 0%',
              backfaceVisibility: 'hidden',
              zIndex: 7,
            }}
          >
            <span
              className={`${scopeClass}-digit ${scopeClass}-digit-bottom block w-full text-center font-bold tabular-nums`}
            >
              {currentVal}
            </span>

            {period && (
              <span
                className={`${scopeClass}-period pointer-events-none absolute font-bold uppercase tracking-tight`}
              >
                {period}
              </span>
            )}

            <span
              className={`${scopeClass}-shade-bottom pointer-events-none absolute inset-0`}
            />
          </div>
        )}

        {/* Center horizontal split seam */}
        <div
          aria-hidden="true"
          className={`${scopeClass}-seam pointer-events-none absolute inset-x-0`}
          style={{ zIndex: 10 }}
        />
      </div>
    </div>
  );
}

export const FlipClock = React.forwardRef<HTMLDivElement, FlipClockProps>(
  function FlipClock(
    {
      mode = 'clock',
      value,
      defaultTime = '23:28:59',
      use24Hour = false,
      showSeconds = true,
      size = 'md',
      theme = 'dark',
      flipDurationMs = 600,
      interactive = true,
      paused = false,
      timezone,
      onTick,
      ariaLabel = 'Mechanical flip clock',
      className,
      style,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const scopeClass = `fc-${safeId}`;

    const isControlled = value !== undefined;

    const [hms, setHms] = useState<{ h: number; m: number; s: number }>(() =>
      parseTimeString(defaultTime)
    );
    const [animateChanges, setAnimateChanges] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return;
      }
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setReducedMotion(mq.matches);
      update();
      mq.addEventListener?.('change', update);
      return () => mq.removeEventListener?.('change', update);
    }, []);

    // Sync defaultTime changes in static or countdown mode
    useEffect(() => {
      if (isControlled || mode === 'clock') return;
      setHms(parseTimeString(defaultTime));
    }, [defaultTime, isControlled, mode]);

    // Sync live clock on mount cleanly (without initial jump-flip), then animate subsequent ticks
    useEffect(() => {
      if (isControlled || mode === 'static') {
        setAnimateChanges(true);
        return;
      }

      if (mode === 'clock') {
        setHms(extractDateHMS(new Date(), timezone));
        const enableTimer = setTimeout(() => setAnimateChanges(true), 50);

        if (paused) {
          return () => clearTimeout(enableTimer);
        }

        const intervalId = setInterval(() => {
          setHms(extractDateHMS(new Date(), timezone));
        }, 1000);
        return () => {
          clearTimeout(enableTimer);
          clearInterval(intervalId);
        };
      }

      if (mode === 'countdown') {
        setAnimateChanges(true);
        if (paused) return;
        const intervalId = setInterval(() => {
          setHms((prev) => {
            const total = prev.h * 3600 + prev.m * 60 + prev.s;
            if (total <= 0) return prev;
            const next = total - 1;
            return {
              h: Math.floor(next / 3600) % 24,
              m: Math.floor((next % 3600) / 60),
              s: next % 60,
            };
          });
        }, 1000);
        return () => clearInterval(intervalId);
      }
    }, [isControlled, mode, paused, timezone]);

    const resolvedHMS = useMemo(() => {
      if (!isControlled) return hms;
      if (value instanceof Date) {
        return extractDateHMS(value, timezone);
      }
      return parseTimeString(String(value));
    }, [isControlled, value, hms, timezone]);

    const formatted = useMemo(
      () => formatHMS(resolvedHMS, use24Hour),
      [resolvedHMS, use24Hour]
    );

    const onTickRef = useRef(onTick);
    onTickRef.current = onTick;
    useEffect(() => {
      onTickRef.current?.(formatted);
    }, [formatted]);

    const handleStepUnit = useCallback(
      (unit: 'h' | 'm' | 's') => {
        if (isControlled || mode === 'clock') return;
        setAnimateChanges(true);
        setHms((prev) => {
          if (unit === 'h') return { ...prev, h: (prev.h + 1) % 24 };
          if (unit === 'm') return { ...prev, m: (prev.m + 1) % 60 };
          return { ...prev, s: (prev.s + 1) % 60 };
        });
      },
      [isControlled, mode]
    );

    const scopedCss = `
      .${scopeClass} {
        --fc-top-bg: linear-gradient(180deg, #242424 0%, #1d1d1d 55%, #151515 100%);
        --fc-bottom-bg: linear-gradient(180deg, #161616 0%, #131313 50%, #0e0e0e 100%);
        --fc-digit-top: #c4c4c4;
        --fc-digit-bottom: #b4b4b4;
        --fc-period: #b6b6b6;
        --fc-seam: #040404;
        --fc-top-rim: inset 0 1px 0 rgba(255, 255, 255, 0.06);
        --fc-bottom-rim: inset 0 -1px 0 rgba(255, 255, 255, 0.03);
        --fc-shadow: 0 14px 32px rgba(0, 0, 0, 0.48), 0 2px 6px rgba(0, 0, 0, 0.36);
        --fc-shade-max: rgba(0, 0, 0, 0.72);
        --fc-cast-max: rgba(0, 0, 0, 0.68);
        --fc-gap: 14px;
        --fc-main-size: 204px;
        --fc-main-font: 154px;
        --fc-main-radius: 13px;
        --fc-period-font: 21px;
        --fc-sec-size: 76px;
        --fc-sec-font: 56px;
        --fc-sec-radius: 8px;
        --fc-seam-h: 2px;
        gap: var(--fc-gap);
      }
      .${scopeClass}[data-size="sm"] {
        --fc-gap: 10px;
        --fc-main-size: 136px;
        --fc-main-font: 102px;
        --fc-main-radius: 10px;
        --fc-period-font: 15px;
        --fc-sec-size: 52px;
        --fc-sec-font: 38px;
        --fc-sec-radius: 6px;
        --fc-seam-h: 2px;
      }
      .${scopeClass}[data-size="lg"] {
        --fc-gap: 18px;
        --fc-main-size: 252px;
        --fc-main-font: 190px;
        --fc-main-radius: 16px;
        --fc-period-font: 26px;
        --fc-sec-size: 94px;
        --fc-sec-font: 70px;
        --fc-sec-radius: 10px;
        --fc-seam-h: 3px;
      }
      @media (max-width: 640px) {
        .${scopeClass}[data-size="md"],
        .${scopeClass}[data-size="lg"] {
          --fc-gap: 8px;
          --fc-main-size: 124px;
          --fc-main-font: 94px;
          --fc-main-radius: 9px;
          --fc-period-font: 13px;
          --fc-sec-size: 48px;
          --fc-sec-font: 35px;
          --fc-sec-radius: 6px;
          --fc-seam-h: 2px;
        }
        .${scopeClass}[data-size="sm"] {
          --fc-gap: 7px;
          --fc-main-size: 108px;
          --fc-main-font: 82px;
          --fc-main-radius: 8px;
          --fc-period-font: 12px;
          --fc-sec-size: 42px;
          --fc-sec-font: 30px;
          --fc-sec-radius: 5px;
          --fc-seam-h: 1px;
        }
      }
      .${scopeClass}[data-theme="light"],
      .${scopeClass}[data-theme="auto"] {
        --fc-top-bg: linear-gradient(180deg, #ffffff 0%, #f5f5f5 60%, #ebebeb 100%);
        --fc-bottom-bg: linear-gradient(180deg, #ededed 0%, #f3f3f3 50%, #e6e6e6 100%);
        --fc-digit-top: #1c1c1e;
        --fc-digit-bottom: #262629;
        --fc-period: #3a3a3d;
        --fc-seam: #d4d4d8;
        --fc-top-rim: inset 0 1px 0 rgba(255, 255, 255, 0.9);
        --fc-bottom-rim: inset 0 -1px 0 rgba(0, 0, 0, 0.06);
        --fc-shadow: 0 12px 28px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.08);
        --fc-shade-max: rgba(0, 0, 0, 0.28);
        --fc-cast-max: rgba(0, 0, 0, 0.22);
      }
      .dark .${scopeClass}[data-theme="auto"] {
        --fc-top-bg: linear-gradient(180deg, #242424 0%, #1d1d1d 55%, #151515 100%);
        --fc-bottom-bg: linear-gradient(180deg, #161616 0%, #131313 50%, #0e0e0e 100%);
        --fc-digit-top: #c4c4c4;
        --fc-digit-bottom: #b4b4b4;
        --fc-period: #b6b6b6;
        --fc-seam: #040404;
        --fc-top-rim: inset 0 1px 0 rgba(255, 255, 255, 0.06);
        --fc-bottom-rim: inset 0 -1px 0 rgba(255, 255, 255, 0.03);
        --fc-shadow: 0 14px 32px rgba(0, 0, 0, 0.48), 0 2px 6px rgba(0, 0, 0, 0.36);
        --fc-shade-max: rgba(0, 0, 0, 0.72);
        --fc-cast-max: rgba(0, 0, 0, 0.68);
      }
      .${scopeClass}-unit[data-unit="main"] {
        width: var(--fc-main-size);
        height: var(--fc-main-size);
        border-radius: var(--fc-main-radius);
        perspective: calc(var(--fc-main-size) * 3.1);
        --fc-u-size: var(--fc-main-size);
        --fc-u-font: var(--fc-main-font);
        --fc-u-radius: var(--fc-main-radius);
        --fc-u-seam: var(--fc-seam-h);
      }
      .${scopeClass}-unit[data-unit="sec"] {
        width: var(--fc-sec-size);
        height: var(--fc-sec-size);
        border-radius: var(--fc-sec-radius);
        perspective: calc(var(--fc-sec-size) * 3.1);
        --fc-u-size: var(--fc-sec-size);
        --fc-u-font: var(--fc-sec-font);
        --fc-u-radius: var(--fc-sec-radius);
        --fc-u-seam: max(1px, calc(var(--fc-seam-h) - 1px));
      }
      .${scopeClass}-shell {
        border-radius: var(--fc-u-radius);
        box-shadow: var(--fc-shadow);
      }
      .${scopeClass}-half-top {
        border-top-left-radius: var(--fc-u-radius);
        border-top-right-radius: var(--fc-u-radius);
        background: var(--fc-top-bg);
        box-shadow: var(--fc-top-rim);
      }
      .${scopeClass}-half-bottom {
        border-bottom-left-radius: var(--fc-u-radius);
        border-bottom-right-radius: var(--fc-u-radius);
        background: var(--fc-bottom-bg);
        box-shadow: var(--fc-bottom-rim);
      }
      .${scopeClass}-digit {
        font-family: "Helvetica Neue", "Arial Narrow", "Oswald", "Inter", system-ui, sans-serif;
        font-stretch: condensed;
        letter-spacing: -0.045em;
        font-size: var(--fc-u-font);
        line-height: var(--fc-u-size);
        height: var(--fc-u-size);
        -webkit-font-smoothing: antialiased;
      }
      .${scopeClass}-digit-top {
        color: var(--fc-digit-top);
        transform: scaleX(0.84);
      }
      .${scopeClass}-digit-bottom {
        color: var(--fc-digit-bottom);
        transform: translateY(-50%) scaleX(0.84);
      }
      .${scopeClass}-period {
        font-family: "Helvetica Neue", "Arial Narrow", "Oswald", "Inter", system-ui, sans-serif;
        font-stretch: condensed;
        color: var(--fc-period);
        left: 6.8%;
        bottom: 10.4%;
        font-size: var(--fc-period-font);
        line-height: 1;
        transform: scaleX(0.88);
        transform-origin: left bottom;
      }
      .${scopeClass}-seam {
        top: 50%;
        height: var(--fc-u-seam);
        transform: translateY(-50%);
        background-color: var(--fc-seam);
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
      }
      @keyframes ${scopeClass}-fold-top {
        0% { transform: rotateX(0deg); }
        100% { transform: rotateX(-90deg); }
      }
      @keyframes ${scopeClass}-unfold-bottom {
        0% { transform: rotateX(90deg); }
        100% { transform: rotateX(0deg); }
      }
      @keyframes ${scopeClass}-shade-top-anim {
        0% { background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%); }
        100% { background: linear-gradient(180deg, rgba(0, 0, 0, 0.18) 0%, var(--fc-shade-max) 100%); }
      }
      @keyframes ${scopeClass}-shade-bottom-anim {
        0% { background: linear-gradient(180deg, var(--fc-shade-max) 0%, rgba(0, 0, 0, 0.12) 100%); }
        100% { background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%); }
      }
      @keyframes ${scopeClass}-reveal-top-anim {
        0% { background-color: rgba(0, 0, 0, 0.22); }
        55% { background-color: rgba(0, 0, 0, 0); }
        100% { background-color: rgba(0, 0, 0, 0); }
      }
      @keyframes ${scopeClass}-cast-anim {
        0% { background: linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0) 35%); }
        48% { background: linear-gradient(180deg, var(--fc-cast-max) 0%, rgba(0, 0, 0, 0.28) 55%, rgba(0, 0, 0, 0) 100%); }
        100% { background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%); }
      }
      .${scopeClass}-flap-top {
        animation: ${scopeClass}-fold-top var(--fc-half-dur, 300ms) cubic-bezier(0.37, 0.01, 0.94, 0.35) forwards;
      }
      .${scopeClass}-flap-bottom {
        transform: rotateX(90deg);
        animation: ${scopeClass}-unfold-bottom var(--fc-half-dur, 300ms) cubic-bezier(0.15, 0.85, 0.45, 1) var(--fc-half-dur, 300ms) forwards;
      }
      .${scopeClass}-shade-top {
        animation: ${scopeClass}-shade-top-anim var(--fc-half-dur, 300ms) ease-in forwards;
      }
      .${scopeClass}-shade-bottom {
        animation: ${scopeClass}-shade-bottom-anim var(--fc-half-dur, 300ms) ease-out var(--fc-half-dur, 300ms) forwards;
      }
      .${scopeClass}-reveal-top {
        animation: ${scopeClass}-reveal-top-anim var(--fc-half-dur, 300ms) ease-out forwards;
      }
      .${scopeClass}-cast {
        animation: ${scopeClass}-cast-anim calc(var(--fc-half-dur, 300ms) * 2) linear forwards;
      }
      @media (prefers-reduced-motion: reduce) {
        .${scopeClass}-flap-top,
        .${scopeClass}-flap-bottom,
        .${scopeClass}-shade-top,
        .${scopeClass}-shade-bottom,
        .${scopeClass}-reveal-top,
        .${scopeClass}-cast {
          animation: none !important;
        }
      }
    `;

    return (
      <div
        ref={ref}
        role="group"
        aria-label={ariaLabel}
        data-theme={theme}
        data-size={size}
        className={cn(
          scopeClass,
          'relative inline-flex max-w-full flex-nowrap items-end justify-center',
          className
        )}
        style={style}
        {...rest}
      >
        <style>{scopedCss}</style>

        <span className="sr-only" aria-live="off">
          {formatted.hours}:{formatted.minutes}
          {showSeconds ? `:${formatted.seconds}` : ''}
          {formatted.period ? ` ${formatted.period}` : ''}
        </span>

        <FlipUnit
          value={formatted.hours}
          label="Hours"
          variant="main"
          period={formatted.period}
          flipDurationMs={flipDurationMs}
          reducedMotion={reducedMotion}
          animateChanges={animateChanges}
          interactive={interactive}
          scopeClass={scopeClass}
          onManualTrigger={!isControlled && mode !== 'clock' ? () => handleStepUnit('h') : undefined}
        />

        <FlipUnit
          value={formatted.minutes}
          label="Minutes"
          variant="main"
          flipDurationMs={flipDurationMs}
          reducedMotion={reducedMotion}
          animateChanges={animateChanges}
          interactive={interactive}
          scopeClass={scopeClass}
          onManualTrigger={!isControlled && mode !== 'clock' ? () => handleStepUnit('m') : undefined}
        />

        {showSeconds && (
          <FlipUnit
            value={formatted.seconds}
            label="Seconds"
            variant="sec"
            flipDurationMs={flipDurationMs}
            reducedMotion={reducedMotion}
            animateChanges={animateChanges}
            interactive={interactive}
            scopeClass={scopeClass}
            onManualTrigger={!isControlled && mode !== 'clock' ? () => handleStepUnit('s') : undefined}
          />
        )}
      </div>
    );
  }
);

FlipClock.displayName = 'FlipClock';

export const component = FlipClock;
export const Component = FlipClock;
export default FlipClock;