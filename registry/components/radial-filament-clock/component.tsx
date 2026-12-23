"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type RadialFilamentClockTheme = "auto" | "light" | "dark";
export type RadialFilamentClockFormat = "24h" | "12h";

export interface RadialFilamentClockProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** 24-hour or 12-hour digital readout format. */
  timeFormat?: RadialFilamentClockFormat;
  /** Enables subtle organic breathing/sway motion on the filaments. */
  organicSway?: boolean;
  /** Base ink opacity for the radial Bezier filaments (0.15 - 0.85). */
  filamentOpacity?: number;
  /** Displays slashed-zero monospace second labels around the 360-degree dial. */
  showSecondsLabels?: boolean;
  /** Theme surface behavior: follows system/app theme ("auto") or locks to light/dark. */
  theme?: RadialFilamentClockTheme;
  /** Optional fixed Date or timestamp for deterministic previews/testing. */
  fixedDate?: Date | number;
  /** Optional callback fired when a second ticks. */
  onSecondTick?: (seconds: number) => void;
}

interface FilamentSeed {
  bendDir: number;
  bendMag: number;
  midShift: number;
  swayPhase: number;
  swayFreq: number;
  strokeWidth: number;
  opacityWeight: number;
  staggerDelay: number;
}

interface FilamentPhysicsState {
  angle: number;
  angleVel: number;
  growth: number;
  growthVel: number;
  active: boolean;
  bornAt: number;
}

const VIEWBOX_SIZE = 460;
const CENTER = VIEWBOX_SIZE / 2;
const FILAMENT_RADIUS = 166;
const LABEL_RADIUS = 188;
const MAX_SECONDS = 60;

function createFilamentSeeds(): FilamentSeed[] {
  return Array.from({ length: MAX_SECONDS }, (_, i) => {
    const waveA = Math.sin(i * 2.37 + 0.8);
    const waveB = Math.cos(i * 1.73 + 0.4);
    const waveC = Math.sin(i * 3.11 + 1.2);
    return {
      bendDir: waveA >= 0 ? 1 : -1,
      bendMag: 11 + Math.abs(waveB) * 18,
      midShift: 0.46 + waveC * 0.09,
      swayPhase: i * 0.87,
      swayFreq: 0.55 + (i % 5) * 0.08,
      strokeWidth: 0.65 + (i % 3) * 0.16,
      opacityWeight: 0.58 + Math.abs(Math.cos(i * 1.29)) * 0.42,
      staggerDelay: i * 0.014,
    };
  });
}

/**
 * Full 360-degree clockwise dial angle in SVG screen radians:
 * 00 = 12 o'clock (-PI/2), 15 = 3 o'clock (0), 30 = 6 o'clock (+PI/2), 45 = 9 o'clock (+PI).
 */
function getClockwiseAngle(index: number): number {
  return -Math.PI / 2 + (index * 6 * Math.PI) / 180;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export const RadialFilamentClock = React.forwardRef<
  HTMLDivElement,
  RadialFilamentClockProps
>(
  (
    {
      timeFormat = "24h",
      organicSway = true,
      filamentOpacity = 0.38,
      showSecondsLabels = true,
      theme = "auto",
      fixedDate,
      onSecondTick,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();

    const clampedOpacity = Math.min(
      0.85,
      Math.max(0.15, Number.isFinite(filamentOpacity) ? filamentOpacity : 0.38)
    );

    const [now, setNow] = useState<Date>(() =>
      fixedDate !== undefined ? new Date(fixedDate) : new Date()
    );
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const [localFormat, setLocalFormat] =
      useState<RadialFilamentClockFormat>(timeFormat);

    useEffect(() => {
      setLocalFormat(timeFormat);
    }, [timeFormat]);

    useEffect(() => {
      if (fixedDate !== undefined) {
        setNow(new Date(fixedDate));
        return;
      }

      let timeoutId: ReturnType<typeof setTimeout> | null = null;
      const scheduleNext = () => {
        const current = new Date();
        setNow(current);
        onSecondTick?.(current.getSeconds());
        const msToNextSecond = 1000 - current.getMilliseconds() + 12;
        timeoutId = setTimeout(scheduleNext, msToNextSecond);
      };

      const initial = new Date();
      setNow(initial);
      const msToNext = 1000 - initial.getMilliseconds() + 12;
      timeoutId = setTimeout(scheduleNext, msToNext);

      return () => {
        if (timeoutId !== null) clearTimeout(timeoutId);
      };
    }, [fixedDate, onSecondTick]);

    const currentSeconds = now.getSeconds();
    const rawHours = now.getHours();
    const displayHours =
      localFormat === "12h" ? rawHours % 12 || 12 : rawHours;
    const hoursStr = pad2(displayHours);
    const minutesStr = pad2(now.getMinutes());
    const meridiem = rawHours >= 12 ? "PM" : "AM";

    const seeds = useMemo(() => createFilamentSeeds(), []);

    const pathRefs = useRef<(SVGPathElement | null)[]>([]);
    const labelRefs = useRef<(SVGTextElement | null)[]>([]);
    const physicsRef = useRef<FilamentPhysicsState[]>([]);
    const targetSecRef = useRef<number>(currentSeconds);
    const hoveredRef = useRef<number | null>(hoveredIndex);
    const swayEnabledRef = useRef<boolean>(organicSway);
    const baseOpacityRef = useRef<number>(clampedOpacity);
    const showLabelsRef = useRef<boolean>(showSecondsLabels);
    const reducedMotionRef = useRef<boolean>(Boolean(prefersReducedMotion));

    hoveredRef.current = hoveredIndex;
    swayEnabledRef.current = organicSway;
    baseOpacityRef.current = clampedOpacity;
    showLabelsRef.current = showSecondsLabels;
    reducedMotionRef.current = Boolean(prefersReducedMotion);

    // Initialize full-circle clockwise physics states once
    if (physicsRef.current.length === 0) {
      const mountTime =
        typeof performance !== "undefined" ? performance.now() : 0;
      physicsRef.current = Array.from({ length: MAX_SECONDS }, (_, i) => {
        const isActive = i <= currentSeconds;
        const target = getClockwiseAngle(i);
        return {
          angle: target - 0.08,
          angleVel: 0,
          growth: prefersReducedMotion ? (isActive ? 1 : 0) : 0,
          growthVel: 0,
          active: isActive,
          bornAt: mountTime + seeds[i].staggerDelay * 1000,
        };
      });
    }

    // Sync clockwise sprouting and minute rollover
    useEffect(() => {
      const prevSec = targetSecRef.current;
      targetSecRef.current = currentSeconds;
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;

      for (let i = 0; i < MAX_SECONDS; i++) {
        const st = physicsRef.current[i];
        const shouldBeActive = i <= currentSeconds;
        const targetAngle = getClockwiseAngle(i);

        if (shouldBeActive && !st.active) {
          st.active = true;
          // Start slightly counter-clockwise so the new strand sweeps clockwise as it sprouts
          st.angle = prefersReducedMotion ? targetAngle : targetAngle - 0.1;
          st.angleVel = 0;
          st.growth = prefersReducedMotion ? 1 : 0.02;
          st.growthVel = 0;
          st.bornAt = nowMs;
        } else if (!shouldBeActive && st.active) {
          st.active = false;
          st.growth = 0;
          st.growthVel = 0;
          st.angleVel = 0;
        } else if (shouldBeActive && currentSeconds < prevSec) {
          st.angle = prefersReducedMotion ? targetAngle : targetAngle - 0.1;
          st.angleVel = 0;
          st.growth = prefersReducedMotion ? 1 : 0.02;
          st.bornAt = nowMs + seeds[i].staggerDelay * 600;
        }
      }
    }, [currentSeconds, prefersReducedMotion, seeds]);

    // 60fps SVG Bezier & label animation loop (zero React re-renders per frame)
    useEffect(() => {
      let rafId = 0;
      let lastTime = performance.now();

      const tick = (nowMs: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
        lastTime = nowMs;
        const tSec = nowMs / 1000;

        const sec = targetSecRef.current;
        const isReduced = reducedMotionRef.current;
        const swayOn = swayEnabledRef.current && !isReduced;
        const baseOp = baseOpacityRef.current;
        const showLbl = showLabelsRef.current;
        const hovered = hoveredRef.current;

        for (let i = 0; i < MAX_SECONDS; i++) {
          const pathEl = pathRefs.current[i];
          const labelEl = labelRefs.current[i];
          const st = physicsRef.current[i];
          const seed = seeds[i];

          if (!st.active) {
            if (pathEl && pathEl.style.opacity !== "0") {
              pathEl.style.opacity = "0";
              pathEl.setAttribute("d", "");
            }
            if (labelEl && labelEl.style.opacity !== "0") {
              labelEl.style.opacity = "0";
            }
            continue;
          }

          const targetAngle = getClockwiseAngle(i);

          if (isReduced) {
            st.angle = targetAngle;
            st.growth = 1;
            st.angleVel = 0;
            st.growthVel = 0;
          } else {
            // Critically damped spring settling clockwise into exact 6-degree dial slot
            const angStiffness = 96;
            const angDamping = 16.5;
            const angForce = (targetAngle - st.angle) * angStiffness;
            st.angleVel =
              (st.angleVel + angForce * dt) * Math.exp(-angDamping * dt);
            st.angle += st.angleVel * dt;

            // Sprouting growth spring (after clockwise stagger delay)
            if (nowMs >= st.bornAt) {
              const growStiffness = 82;
              const growDamping = 14;
              const growForce = (1 - st.growth) * growStiffness;
              st.growthVel =
                (st.growthVel + growForce * dt) * Math.exp(-growDamping * dt);
              st.growth = Math.max(
                0,
                Math.min(1.03, st.growth + st.growthVel * dt)
              );
            }
          }

          const g = Math.max(0, Math.min(1.03, st.growth));
          const cosA = Math.cos(st.angle);
          const sinA = Math.sin(st.angle);
          const perpX = -sinA;
          const perpY = cosA;

          // Subtle organic living sway perpendicular to the radial strand
          const sway = swayOn
            ? Math.sin(tSec * seed.swayFreq + seed.swayPhase) * 4.2 +
              Math.cos(tSec * seed.swayFreq * 0.63 + seed.swayPhase * 1.4) * 2.0
            : 0;

          // Clockwise angular sweep flex
          const flexLag = isReduced
            ? 0
            : Math.max(-16, Math.min(16, -st.angleVel * 14));

          const tipDist = FILAMENT_RADIUS * g;
          const tipX = CENTER + cosA * tipDist;
          const tipY = CENTER + sinA * tipDist;

          const c1Dist = tipDist * 0.38;
          const c2Dist = tipDist * (0.68 + (seed.midShift - 0.46));
          const bend1 =
            (seed.bendDir * seed.bendMag * 0.62 +
              sway * 0.55 +
              flexLag * 0.5) *
            g;
          const bend2 =
            (seed.bendDir * seed.bendMag * 1.02 + sway + flexLag) * g;

          const c1x = CENTER + cosA * c1Dist + perpX * bend1;
          const c1y = CENTER + sinA * c1Dist + perpY * bend1;
          const c2x = CENTER + cosA * c2Dist + perpX * bend2;
          const c2y = CENTER + sinA * c2Dist + perpY * bend2;

          if (pathEl) {
            pathEl.setAttribute(
              "d",
              `M ${CENTER.toFixed(1)} ${CENTER.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${tipX.toFixed(1)} ${tipY.toFixed(1)}`
            );

            const isHovered = hovered === i;
            const isNewest = i === sec;
            const hoverBoost = isHovered ? 0.44 : hovered !== null ? -0.1 : 0;
            const newestBoost = isNewest ? 0.16 : 0;
            const computedOpacity = Math.max(
              0.08,
              Math.min(
                0.95,
                (baseOp * seed.opacityWeight + hoverBoost + newestBoost) *
                  Math.min(1, g * 1.35)
              )
            );
            pathEl.style.opacity = computedOpacity.toFixed(3);
            pathEl.setAttribute(
              "stroke-width",
              (
                isHovered
                  ? seed.strokeWidth + 0.65
                  : isNewest
                    ? seed.strokeWidth + 0.25
                    : seed.strokeWidth
              ).toFixed(2)
            );
          }

          if (labelEl) {
            if (!showLbl) {
              labelEl.style.opacity = "0";
            } else {
              const lblDist = LABEL_RADIUS * (0.38 + 0.62 * g);
              const lx = CENTER + cosA * lblDist + perpX * (sway * 0.22);
              const ly = CENTER + sinA * lblDist + perpY * (sway * 0.22);
              labelEl.setAttribute("x", lx.toFixed(1));
              labelEl.setAttribute("y", ly.toFixed(1));

              const isHovered = hovered === i;
              const isNewest = i === sec;
              const lblOpacity =
                g < 0.15
                  ? 0
                  : Math.min(
                      1,
                      (g - 0.15) *
                        1.35 *
                        (isHovered ? 1 : isNewest ? 0.96 : 0.72)
                    );
              labelEl.style.opacity = lblOpacity.toFixed(3);
            }
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [seeds]);

    const handleToggleFormat = () => {
      setLocalFormat((prev) => (prev === "24h" ? "12h" : "24h"));
    };

    const surfaceThemeClass =
      theme === "light"
        ? "bg-white text-zinc-950"
        : theme === "dark"
          ? "bg-zinc-950 text-zinc-50"
          : "bg-transparent text-foreground dark:text-foreground";

    const ariaTimeLabel = `${hoursStr}:${minutesStr}:${pad2(currentSeconds)}${
      localFormat === "12h" ? ` ${meridiem}` : ""
    }`;

    return (
      <div
        ref={ref}
        role="timer"
        aria-live="off"
        aria-label={`Current time ${ariaTimeLabel}`}
        className={cn(
          "relative inline-flex w-full max-w-md select-none flex-col items-center justify-center rounded-full p-2",
          surfaceThemeClass,
          className
        )}
        {...rest}
      >
        <div className="relative aspect-square w-full">
          <svg
            viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
            className="block h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient
                id={`filament-fade-${uid}`}
                cx={CENTER}
                cy={CENTER}
                r={FILAMENT_RADIUS}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.12" />
                <stop
                  offset="26%"
                  stopColor="currentColor"
                  stopOpacity="0.92"
                />
                <stop
                  offset="72%"
                  stopColor="currentColor"
                  stopOpacity="0.68"
                />
                <stop
                  offset="100%"
                  stopColor="currentColor"
                  stopOpacity="0.22"
                />
              </radialGradient>
            </defs>

            {/* Full 360-degree clockwise organic Bezier filaments */}
            <g fill="none" strokeLinecap="round">
              {seeds.map((seed, idx) => (
                <path
                  key={`strand-${idx}`}
                  ref={(el) => {
                    pathRefs.current[idx] = el;
                  }}
                  stroke={`url(#filament-fade-${uid})`}
                  strokeWidth={seed.strokeWidth}
                  style={{ opacity: 0 }}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
              ))}
            </g>

            {/* Upright slashed-zero monospace second labels around full circle */}
            <g
              className="font-mono"
              style={{
                fontVariantNumeric: "slashed-zero tabular-nums",
              }}
            >
              {seeds.map((_, idx) => (
                <text
                  key={`label-${idx}`}
                  ref={(el) => {
                    labelRefs.current[idx] = el;
                  }}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="currentColor"
                  fontSize="9"
                  fontWeight={
                    hoveredIndex === idx || idx === currentSeconds ? 600 : 500
                  }
                  letterSpacing="-0.02em"
                  style={{ opacity: 0 }}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {pad2(idx)}
                </text>
              ))}
            </g>
          </svg>

          {/* Static centering wrapper separated from Framer Motion transform */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <motion.button
              type="button"
              onClick={handleToggleFormat}
              title={`Switch to ${localFormat === "24h" ? "12-hour" : "24-hour"} format`}
              aria-label={`Time ${ariaTimeLabel}. Click to toggle 12-hour and 24-hour format`}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "inline-flex items-baseline gap-1.5 rounded-full px-3 py-1.5",
                "font-sans text-3xl font-bold leading-none tracking-tight tabular-nums sm:text-4xl",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              )}
            >
              <span>{hoursStr}</span>
              <span
                aria-hidden="true"
                className="inline-flex flex-col items-center justify-center gap-1.5 self-center px-0.5"
              >
                <span className="block h-1.5 w-1.5 bg-current" />
                <span className="block h-1.5 w-1.5 bg-current" />
              </span>
              <span>{minutesStr}</span>
              {localFormat === "12h" && (
                <span className="ml-0.5 font-mono text-xs font-medium tracking-normal opacity-60">
                  {meridiem}
                </span>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    );
  }
);

RadialFilamentClock.displayName = "RadialFilamentClock";

export { RadialFilamentClock as component, RadialFilamentClock as Component };
export default RadialFilamentClock;
