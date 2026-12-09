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
  /** Render 24-hour time instead of 12-hour with AM/PM badge (countdown mode always uses 24h-style hours). Defaults to false. */
  use24Hour?: boolean;
  /** Display the compact bottom-aligned seconds split-flap tile. Defaults to true. */
  showSeconds?: boolean;
  /** Responsive size preset controlling tile geometry. Defaults to "md". */
  size?: FlipClockSize;
  /** Visual surface theme. "dark" matches the classic obsidian flip clock; "auto" follows system/class dark mode. */
  theme?: FlipClockTheme;
  /** Duration of the 3D mechanical flip transition in milliseconds (clamped 180-860ms). Defaults to 540. */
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

interface HMS {
  h: number;
  m: number;
  s: number;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function parseTimeString(raw: string): HMS {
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

function extractDateHMS(date: Date, timezone?: string): HMS {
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
      // Fallback to local time if timezone identifier is invalid
    }
  }
  return {
    h: date.getHours(),
    m: date.getMinutes(),
    s: date.getSeconds(),
  };
}

function isSameHMS(a: HMS, b: HMS): boolean {
  return a.h === b.h && a.m === b.m && a.s === b.s;
}

function formatHMS(hms: HMS, use24Hour: boolean, isCountdown: boolean): FlipClockTime {
  if (isCountdown || use24Hour) {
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

interface FlipUnitState {
  current: string;
  previous: string;
  currentPeriod?: 'AM' | 'PM';
  previousPeriod?: 'AM' | 'PM';
  flipId: number;
  isFlipping: boolean;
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
  const safeDuration = Math.max(180, Math.min(860, Math.round(flipDurationMs)));
  const halfDur = Math.round(safeDuration / 2);

  const [flipState, setFlipState] = useState<FlipUnitState>(() => ({
    current: value,
    previous: value,
    currentPeriod: period,
    previousPeriod: period,
    flipId: 0,
    isFlipping: false,
  }));

  const settleFlip = useCallback((expectedFlipId: number) => {
    setFlipState((prev) =>
      prev.flipId === expectedFlipId && prev.isFlipping
        ? {
            ...prev,
            previous: prev.current,
            previousPeriod: prev.currentPeriod,
            isFlipping: false,
          }
        : prev
    );
  }, []);

  // Sync incoming value/period into a StrictMode-safe state transition
  useEffect(() => {
    setFlipState((prev) => {
      if (prev.current === value && prev.currentPeriod === period) {
        return prev;
      }
      if (!animateChanges || reducedMotion) {
        return {
          current: value,
          previous: value,
          currentPeriod: period,
          previousPeriod: period,
          flipId: prev.flipId,
          isFlipping: false,
        };
      }
      return {
        current: value,
        previous: prev.current,
        currentPeriod: period,
        previousPeriod: prev.currentPeriod,
        flipId: prev.flipId + 1,
        isFlipping: true,
      };
    });
  }, [value, period, animateChanges, reducedMotion]);

  // Safety fallback timer in case onAnimationEnd is skipped (e.g. background tab)
  useEffect(() => {
    if (!flipState.isFlipping) return;
    const fallbackDelay = Math.min(950, safeDuration + 160);
    const timer = setTimeout(() => {
      settleFlip(flipState.flipId);
    }, fallbackDelay);
    return () => clearTimeout(timer);
  }, [flipState.flipId, flipState.isFlipping, safeDuration, settleFlip]);

  const handleActivate = useCallback(() => {
    if (!interactive) return;
    if (onManualTrigger) {
      onManualTrigger();
      return;
    }
    if (reducedMotion) return;
    setFlipState((prev) => ({
      current: prev.current,
      previous: prev.current,
      currentPeriod: prev.currentPeriod,
      previousPeriod: prev.currentPeriod,
      flipId: prev.flipId + 1,
      isFlipping: true,
    }));
  }, [interactive, onManualTrigger, reducedMotion]);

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

  const staticLowerValue = flipState.isFlipping ? flipState.previous : flipState.current;
  const staticLowerPeriod = flipState.isFlipping
    ? flipState.previousPeriod
    : flipState.currentPeriod;

  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={`${label}: ${flipState.current}${
        flipState.currentPeriod ? ` ${flipState.currentPeriod}` : ''
      }${interactive ? '. Activate to flip.' : ''}`}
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
      {/* Ambient card shadow base behind halves so 3D flaps can flare outside cleanly */}
      <div
        aria-hidden="true"
        className={`${scopeClass}-shadow-base pointer-events-none absolute inset-0`}
        style={{ zIndex: 0 }}
      />

      {/* Static Upper Half (shows upcoming/current value) */}
      <div
        className={`${scopeClass}-half-top absolute inset-x-0 top-0 h-1/2 overflow-hidden`}
        style={{ zIndex: 1 }}
      >
        <span
          className={`${scopeClass}-digit ${scopeClass}-digit-top font-bold tabular-nums`}
        >
          {flipState.current}
        </span>
        {flipState.isFlipping && (
          <span
            key={`reveal-${flipState.flipId}`}
            aria-hidden="true"
            className={`${scopeClass}-reveal-top pointer-events-none absolute inset-0`}
          />
        )}
      </div>

      {/* Static Lower Half (holds previous value while unfolding flap lands) */}
      <div
        className={`${scopeClass}-half-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden`}
        style={{ zIndex: 1 }}
      >
        <span
          className={`${scopeClass}-digit ${scopeClass}-digit-bottom font-bold tabular-nums`}
        >
          {staticLowerValue}
        </span>

        {staticLowerPeriod && (
          <span
            aria-hidden="true"
            className={`${scopeClass}-period pointer-events-none absolute font-bold uppercase tracking-tight`}
          >
            {staticLowerPeriod}
          </span>
        )}

        {flipState.isFlipping && (
          <span
            key={`cast-${flipState.flipId}`}
            aria-hidden="true"
            className={`${scopeClass}-cast pointer-events-none absolute inset-0`}
          />
        )}
      </div>

      {/* Center horizontal split seam sits above static halves, below 3D flaps to avoid Z-fighting */}
      <div
        aria-hidden="true"
        className={`${scopeClass}-seam pointer-events-none absolute inset-x-0`}
        style={{ zIndex: 2 }}
      />

      {/* Animated Upper Falling Flap (previous value folds down 0deg -> -90deg) */}
      {flipState.isFlipping && (
        <div
          key={`flap-top-${flipState.flipId}`}
          aria-hidden="true"
          className={`${scopeClass}-half-top ${scopeClass}-flap-top pointer-events-none absolute inset-x-0 top-0 h-1/2 overflow-hidden`}
          style={{ zIndex: 3 }}
        >
          <span
            className={`${scopeClass}-digit ${scopeClass}-digit-top font-bold tabular-nums`}
          >
            {flipState.previous}
          </span>
          <span className={`${scopeClass}-shade-top pointer-events-none absolute inset-0`} />
        </div>
      )}

      {/* Animated Lower Unfolding Flap (current value unfolds 90deg -> 0deg) */}
      {flipState.isFlipping && (
        <div
          key={`flap-bottom-${flipState.flipId}`}
          aria-hidden="true"
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) {
              settleFlip(flipState.flipId);
            }
          }}
          className={`${scopeClass}-half-bottom ${scopeClass}-flap-bottom pointer-events-none absolute inset-x-0 bottom-0 h-1/2 overflow-hidden`}
          style={{ zIndex: 4 }}
        >
          <span
            className={`${scopeClass}-digit ${scopeClass}-digit-bottom font-bold tabular-nums`}
          >
            {flipState.current}
          </span>

          {flipState.currentPeriod && (
            <span
              className={`${scopeClass}-period pointer-events-none absolute font-bold uppercase tracking-tight`}
            >
              {flipState.currentPeriod}
            </span>
          )}

          <span className={`${scopeClass}-shade-bottom pointer-events-none absolute inset-0`} />
        </div>
      )}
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
      flipDurationMs = 540,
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

    const [hms, setHms] = useState<HMS>(() => parseTimeString(defaultTime));
    const [animateChanges, setAnimateChanges] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);
    const hasClockSyncedRef = useRef(false);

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

    // Reset time when switching defaultTime or entering static/countdown mode
    useEffect(() => {
      if (isControlled || mode === 'clock') return;
      hasClockSyncedRef.current = false;
      setHms(parseTimeString(defaultTime));
      setAnimateChanges(true);
    }, [defaultTime, isControlled, mode]);

    // Reset clock sync flag when timezone changes so it snaps cleanly to the new zone
    useEffect(() => {
      if (mode !== 'clock') return;
      hasClockSyncedRef.current = false;
    }, [timezone, mode]);

    // Exact-second boundary aligned clock + countdown scheduler
    useEffect(() => {
      if (isControlled || mode === 'static') {
        setAnimateChanges(true);
        return;
      }

      if (mode === 'clock') {
        let timerId: ReturnType<typeof setTimeout> | null = null;
        let raf1 = 0;
        let raf2 = 0;
        let cancelled = false;

        const syncNow = () => {
          const next = extractDateHMS(new Date(), timezone);
          setHms((prev) => (isSameHMS(prev, next) ? prev : next));
        };

        // Snap immediately on first mount / timezone change without jump-flipping
        if (!hasClockSyncedRef.current) {
          hasClockSyncedRef.current = true;
          setAnimateChanges(false);
          syncNow();
          if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            raf1 = window.requestAnimationFrame(() => {
              raf2 = window.requestAnimationFrame(() => {
                if (!cancelled) setAnimateChanges(true);
              });
            });
          } else {
            setAnimateChanges(true);
          }
        } else {
          setAnimateChanges(true);
        }

        if (paused) {
          return () => {
            cancelled = true;
            if (raf1) window.cancelAnimationFrame(raf1);
            if (raf2) window.cancelAnimationFrame(raf2);
          };
        }

        // Schedule next tick precisely on the next whole-second boundary
        const scheduleNextTick = () => {
          const msIntoSecond = Date.now() % 1000;
          const delay = Math.max(20, 1000 - msIntoSecond + 12);
          timerId = setTimeout(() => {
            if (cancelled) return;
            syncNow();
            scheduleNextTick();
          }, delay);
        };

        scheduleNextTick();

        const handleVisibility = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
            if (timerId) clearTimeout(timerId);
            syncNow();
            scheduleNextTick();
          }
        };

        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', handleVisibility);
        }

        return () => {
          cancelled = true;
          if (timerId) clearTimeout(timerId);
          if (raf1) window.cancelAnimationFrame(raf1);
          if (raf2) window.cancelAnimationFrame(raf2);
          if (typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', handleVisibility);
          }
        };
      }

      if (mode === 'countdown') {
        setAnimateChanges(true);
        if (paused) return;

        let cancelled = false;
        let timerId: ReturnType<typeof setTimeout> | null = null;

        const scheduleCountdownTick = () => {
          timerId = setTimeout(() => {
            if (cancelled) return;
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
            scheduleCountdownTick();
          }, 1000);
        };

        scheduleCountdownTick();

        return () => {
          cancelled = true;
          if (timerId) clearTimeout(timerId);
        };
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
      () => formatHMS(resolvedHMS, use24Hour, mode === 'countdown'),
      [resolvedHMS, use24Hour, mode]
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
        --fc-main-persp: 632px;
        --fc-main-font: 154px;
        --fc-main-radius: 13px;
        --fc-period-font: 21px;
        --fc-sec-size: 76px;
        --fc-sec-persp: 236px;
        --fc-sec-font: 56px;
        --fc-sec-radius: 8px;
        --fc-seam-h: 2px;
        --fc-sec-seam-h: 1px;
        gap: var(--fc-gap);
      }
      .${scopeClass}[data-size="sm"] {
        --fc-gap: 10px;
        --fc-main-size: 136px;
        --fc-main-persp: 420px;
        --fc-main-font: 102px;
        --fc-main-radius: 10px;
        --fc-period-font: 15px;
        --fc-sec-size: 52px;
        --fc-sec-persp: 162px;
        --fc-sec-font: 38px;
        --fc-sec-radius: 6px;
        --fc-seam-h: 2px;
        --fc-sec-seam-h: 1px;
      }
      .${scopeClass}[data-size="lg"] {
        --fc-gap: 18px;
        --fc-main-size: 252px;
        --fc-main-persp: 780px;
        --fc-main-font: 190px;
        --fc-main-radius: 16px;
        --fc-period-font: 26px;
        --fc-sec-size: 94px;
        --fc-sec-persp: 292px;
        --fc-sec-font: 70px;
        --fc-sec-radius: 10px;
        --fc-seam-h: 3px;
        --fc-sec-seam-h: 2px;
      }
      @media (max-width: 640px) {
        .${scopeClass}[data-size="md"],
        .${scopeClass}[data-size="lg"] {
          --fc-gap: 8px;
          --fc-main-size: 124px;
          --fc-main-persp: 384px;
          --fc-main-font: 94px;
          --fc-main-radius: 9px;
          --fc-period-font: 13px;
          --fc-sec-size: 48px;
          --fc-sec-persp: 148px;
          --fc-sec-font: 35px;
          --fc-sec-radius: 6px;
          --fc-seam-h: 2px;
          --fc-sec-seam-h: 1px;
        }
        .${scopeClass}[data-size="sm"] {
          --fc-gap: 7px;
          --fc-main-size: 108px;
          --fc-main-persp: 334px;
          --fc-main-font: 82px;
          --fc-main-radius: 8px;
          --fc-period-font: 12px;
          --fc-sec-size: 42px;
          --fc-sec-persp: 130px;
          --fc-sec-font: 30px;
          --fc-sec-radius: 5px;
          --fc-seam-h: 1px;
          --fc-sec-seam-h: 1px;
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
        --fc-u-size: var(--fc-main-size);
        --fc-u-persp: var(--fc-main-persp);
        --fc-u-font: var(--fc-main-font);
        --fc-u-radius: var(--fc-main-radius);
        --fc-u-seam: var(--fc-seam-h);
      }
      .${scopeClass}-unit[data-unit="sec"] {
        width: var(--fc-sec-size);
        height: var(--fc-sec-size);
        border-radius: var(--fc-sec-radius);
        --fc-u-size: var(--fc-sec-size);
        --fc-u-persp: var(--fc-sec-persp);
        --fc-u-font: var(--fc-sec-font);
        --fc-u-radius: var(--fc-sec-radius);
        --fc-u-seam: var(--fc-sec-seam-h);
      }
      .${scopeClass}-shadow-base {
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
        position: absolute;
        left: 0;
        right: 0;
        height: var(--fc-u-size);
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: "Helvetica Neue", "Arial Narrow", "Oswald", "Inter", system-ui, sans-serif;
        font-stretch: condensed;
        letter-spacing: -0.045em;
        font-size: var(--fc-u-font);
        line-height: 1;
        transform: scaleX(0.84);
        -webkit-font-smoothing: antialiased;
      }
      .${scopeClass}-digit-top {
        top: 0;
        color: var(--fc-digit-top);
      }
      .${scopeClass}-digit-bottom {
        bottom: 0;
        color: var(--fc-digit-bottom);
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
        0% {
          transform: perspective(var(--fc-u-persp)) rotateX(0deg);
          opacity: 1;
        }
        99% {
          transform: perspective(var(--fc-u-persp)) rotateX(-90deg);
          opacity: 1;
        }
        100% {
          transform: perspective(var(--fc-u-persp)) rotateX(-90deg);
          opacity: 0;
        }
      }
      @keyframes ${scopeClass}-unfold-bottom {
        0% {
          transform: perspective(var(--fc-u-persp)) rotateX(90deg);
          opacity: 0;
        }
        1% {
          transform: perspective(var(--fc-u-persp)) rotateX(90deg);
          opacity: 1;
        }
        100% {
          transform: perspective(var(--fc-u-persp)) rotateX(0deg);
          opacity: 1;
        }
      }
      @keyframes ${scopeClass}-shade-top-anim {
        0% {
          background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%);
        }
        100% {
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.2) 0%, var(--fc-shade-max) 100%);
        }
      }
      @keyframes ${scopeClass}-shade-bottom-anim {
        0% {
          background: linear-gradient(180deg, var(--fc-shade-max) 0%, rgba(0, 0, 0, 0.14) 100%);
        }
        100% {
          background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%);
        }
      }
      @keyframes ${scopeClass}-reveal-top-anim {
        0% {
          background-color: rgba(0, 0, 0, 0.24);
        }
        55% {
          background-color: rgba(0, 0, 0, 0);
        }
        100% {
          background-color: rgba(0, 0, 0, 0);
        }
      }
      @keyframes ${scopeClass}-cast-anim {
        0% {
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.08) 0%, rgba(0, 0, 0, 0) 35%);
        }
        50% {
          background: linear-gradient(180deg, var(--fc-cast-max) 0%, rgba(0, 0, 0, 0.28) 55%, rgba(0, 0, 0, 0) 100%);
        }
        100% {
          background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%);
        }
      }
      .${scopeClass}-flap-top {
        transform-origin: 50% 100%;
        backface-visibility: hidden;
        will-change: transform;
        box-shadow: var(--fc-top-rim), inset 0 -1px 0 var(--fc-seam);
        animation: ${scopeClass}-fold-top var(--fc-half-dur, 270ms) cubic-bezier(0.37, 0.01, 0.94, 0.35) both;
      }
      .${scopeClass}-flap-bottom {
        transform-origin: 50% 0%;
        backface-visibility: hidden;
        will-change: transform;
        box-shadow: var(--fc-bottom-rim), inset 0 1px 0 var(--fc-seam);
        animation: ${scopeClass}-unfold-bottom var(--fc-half-dur, 270ms) cubic-bezier(0.15, 0.85, 0.45, 1) var(--fc-half-dur, 270ms) both;
      }
      .${scopeClass}-shade-top {
        animation: ${scopeClass}-shade-top-anim var(--fc-half-dur, 270ms) ease-in both;
      }
      .${scopeClass}-shade-bottom {
        animation: ${scopeClass}-shade-bottom-anim var(--fc-half-dur, 270ms) ease-out var(--fc-half-dur, 270ms) both;
      }
      .${scopeClass}-reveal-top {
        animation: ${scopeClass}-reveal-top-anim var(--fc-half-dur, 270ms) ease-out both;
      }
      .${scopeClass}-cast {
        animation: ${scopeClass}-cast-anim calc(var(--fc-half-dur, 270ms) * 2) linear both;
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
