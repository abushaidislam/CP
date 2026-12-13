"use client";

import * as React from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";

export interface RulerScrubSliderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  /** Controlled numeric value */
  value?: number;
  /** Uncontrolled initial numeric value */
  defaultValue?: number;
  /** Minimum allowed value */
  min?: number;
  /** Maximum allowed value */
  max?: number;
  /** Step increment between ticks */
  step?: number;
  /** Minimum integer digits for zero-padding (e.g. 2 renders "01") */
  padDigits?: number;
  /** Optional suffix displayed next to the value inside the pill */
  unit?: string;
  /** Disables pointer, wheel, and keyboard interaction */
  disabled?: boolean;
  /** Called continuously when the snapped value changes */
  onChange?: (value: number) => void;
  /** Called when a drag or glide settles on a final value */
  onChangeEnd?: (value: number) => void;
  /** Accessible label for the slider */
  ariaLabel?: string;
}

const TICK_PITCH = 14;
const TICK_WIDTH = 5;
const MAX_TICK_HEIGHT = 44;
const MIN_TICK_HEIGHT = 10;
const HEIGHT_SLOPE_PER_STEP = 2.6;
const VISIBLE_RADIUS_STEPS = 14;
const FADE_START_STEPS = 9.5;
const BASE_TICK_OPACITY = 0.28;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function snapToStep(val: number, min: number, max: number, step: number): number {
  const safeStep = step > 0 ? step : 1;
  const snapped = Math.round((val - min) / safeStep) * safeStep + min;
  const decimals = (safeStep.toString().split(".")[1] || "").length;
  const rounded = Number(snapped.toFixed(decimals));
  return clamp(rounded, min, max);
}

function formatNumericValue(val: number, step: number, padDigits: number): string {
  const decimals = (step.toString().split(".")[1] || "").length;
  const isNegative = val < 0;
  const absVal = Math.abs(val);
  const fixed = decimals > 0 ? absVal.toFixed(decimals) : Math.round(absVal).toString();
  const [intPart, fracPart] = fixed.split(".");
  const paddedInt = intPart.padStart(Math.max(1, padDigits), "0");
  const joined = fracPart !== undefined ? `${paddedInt}.${fracPart}` : paddedInt;
  return isNegative ? `-${joined}` : joined;
}

interface OdometerDigitProps {
  digit: number;
  reducedMotion: boolean;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

function OdometerDigit({ digit, reducedMotion }: OdometerDigitProps) {
  return (
    <span
      className="relative inline-block h-[1.18em] w-[0.64em] overflow-hidden align-middle"
      style={{
        maskImage:
          "linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)",
      }}
      aria-hidden="true"
    >
      <motion.span
        className="flex flex-col items-center will-change-transform"
        initial={false}
        animate={{ y: `${-digit * 10}%` }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 360, damping: 32, mass: 0.72 }
        }
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="flex h-[1.18em] items-center justify-center leading-none"
          >
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

interface RulerTickProps {
  tickValue: number;
  step: number;
  position: MotionValue<number>;
}

const RulerTick = React.memo(function RulerTick({
  tickValue,
  step,
  position,
}: RulerTickProps) {
  const x = useTransform(position, (pos) => ((tickValue - pos) / step) * TICK_PITCH);

  const height = useTransform(position, (pos) => {
    const dist = Math.abs(tickValue - pos) / step;
    return clamp(
      MAX_TICK_HEIGHT - dist * HEIGHT_SLOPE_PER_STEP,
      MIN_TICK_HEIGHT,
      MAX_TICK_HEIGHT
    );
  });

  const opacity = useTransform(position, (pos) => {
    const dist = Math.abs(tickValue - pos) / step;
    if (dist < 0.35) return 0;
    if (dist <= FADE_START_STEPS) return BASE_TICK_OPACITY;
    const t = clamp(
      (dist - FADE_START_STEPS) / (VISIBLE_RADIUS_STEPS - FADE_START_STEPS),
      0,
      1
    );
    return BASE_TICK_OPACITY * (1 - t);
  });

  return (
    <motion.span
      aria-hidden="true"
      style={{ x, height, opacity, width: TICK_WIDTH }}
      className="pointer-events-none absolute bottom-0 left-1/2 -ml-[2.5px] block rounded-full bg-muted-foreground dark:bg-muted-foreground will-change-transform"
    />
  );
});

export const RulerScrubSlider = React.forwardRef<HTMLDivElement, RulerScrubSliderProps>(
  function RulerScrubSlider(
    {
      value,
      defaultValue = 1,
      min = 1,
      max = 30,
      step = 1,
      padDigits = 2,
      unit = "",
      disabled = false,
      onChange,
      onChangeEnd,
      ariaLabel = "Ruler value slider",
      className,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = Boolean(useReducedMotion());
    const rawId = React.useId();
    const filterId = `pin-shadow-${rawId.replace(/:/g, "")}`;

    const safeMin = Number.isFinite(min) ? min : 1;
    const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 10;
    const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
    const safePad = Number.isFinite(padDigits) ? clamp(Math.floor(padDigits), 1, 6) : 2;

    const isControlled = value !== undefined;
    const initialVal = snapToStep(
      isControlled ? value : defaultValue,
      safeMin,
      safeMax,
      safeStep
    );

    const [internalValue, setInternalValue] = React.useState<number>(initialVal);
    const [isDragging, setIsDragging] = React.useState<boolean>(false);

    const currentValue = isControlled
      ? snapToStep(value, safeMin, safeMax, safeStep)
      : internalValue;

    const position = useMotionValue<number>(currentValue);
    const activeAnimationRef = React.useRef<ReturnType<typeof animate> | null>(null);
    const lastCommittedRef = React.useRef<number>(currentValue);
    const dragStateRef = React.useRef({
      active: false,
      pointerId: -1,
      startX: 0,
      startPos: currentValue,
      lastX: 0,
      lastTime: 0,
      velocityPxPerSec: 0,
      moved: false,
    });

    React.useEffect(() => {
      if (!dragStateRef.current.active) {
        const clamped = snapToStep(currentValue, safeMin, safeMax, safeStep);
        lastCommittedRef.current = clamped;
        activeAnimationRef.current?.stop();
        if (prefersReducedMotion) {
          position.set(clamped);
        } else {
          activeAnimationRef.current = animate(position, clamped, {
            type: "spring",
            stiffness: 380,
            damping: 36,
            mass: 0.75,
          });
        }
      }
    }, [currentValue, safeMin, safeMax, safeStep, prefersReducedMotion, position]);

    React.useEffect(() => {
      return () => {
        activeAnimationRef.current?.stop();
      };
    }, []);

    const commitValue = React.useCallback(
      (nextVal: number, notifyEnd = false) => {
        const snapped = snapToStep(nextVal, safeMin, safeMax, safeStep);
        if (snapped !== lastCommittedRef.current) {
          lastCommittedRef.current = snapped;
          if (!isControlled) {
            setInternalValue(snapped);
          }
          onChange?.(snapped);
        }
        if (notifyEnd) {
          onChangeEnd?.(snapped);
        }
      },
      [isControlled, onChange, onChangeEnd, safeMin, safeMax, safeStep]
    );

    const glideToValue = React.useCallback(
      (targetVal: number, initialVelocitySteps = 0) => {
        const snapped = snapToStep(targetVal, safeMin, safeMax, safeStep);
        commitValue(snapped, true);
        activeAnimationRef.current?.stop();
        if (prefersReducedMotion) {
          position.set(snapped);
          return;
        }
        activeAnimationRef.current = animate(position, snapped, {
          type: "spring",
          stiffness: 360,
          damping: 36,
          mass: 0.8,
          velocity: initialVelocitySteps,
        });
      },
      [commitValue, position, prefersReducedMotion, safeMin, safeMax, safeStep]
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || e.button !== 0) return;
      activeAnimationRef.current?.stop();
      e.currentTarget.setPointerCapture(e.pointerId);
      const now = performance.now();
      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startPos: position.get(),
        lastX: e.clientX,
        lastTime: now,
        velocityPxPerSec: 0,
        moved: false,
      };
      setIsDragging(true);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId || disabled) return;

      const deltaX = e.clientX - drag.startX;
      if (Math.abs(deltaX) > 3) {
        drag.moved = true;
      }

      const now = performance.now();
      const dt = Math.max(now - drag.lastTime, 1);
      const instantVel = ((e.clientX - drag.lastX) / dt) * 1000;
      drag.velocityPxPerSec = drag.velocityPxPerSec * 0.65 + instantVel * 0.35;
      drag.lastX = e.clientX;
      drag.lastTime = now;

      const rawTarget = drag.startPos - (deltaX / TICK_PITCH) * safeStep;

      let dampedPos = rawTarget;
      if (rawTarget < safeMin) {
        dampedPos = safeMin - (safeMin - rawTarget) * 0.18;
      } else if (rawTarget > safeMax) {
        dampedPos = safeMax + (rawTarget - safeMax) * 0.18;
      }

      position.set(dampedPos);
      commitValue(dampedPos, false);
    };

    const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      drag.active = false;
      setIsDragging(false);

      if (!drag.moved) {
        const rect = e.currentTarget.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const offsetSteps = Math.round((e.clientX - centerX) / TICK_PITCH);
        if (Math.abs(offsetSteps) >= 1) {
          glideToValue(lastCommittedRef.current + offsetSteps * safeStep);
          return;
        }
      }

      const velocityStepsPerSec = -(drag.velocityPxPerSec / TICK_PITCH) * safeStep;
      const projected =
        position.get() +
        (drag.moved
          ? clamp(velocityStepsPerSec * 0.11, -safeStep * 6, safeStep * 6)
          : 0);
      glideToValue(projected, velocityStepsPerSec * 0.25);
    };

    const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
      if (disabled) return;
      const dominantDelta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominantDelta) < 2) return;
      e.preventDefault();
      const direction = dominantDelta > 0 ? 1 : -1;
      glideToValue(lastCommittedRef.current + direction * safeStep);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const pageStep = safeStep * 5;
      let nextVal: number | null = null;

      switch (e.key) {
        case "ArrowRight":
        case "ArrowUp":
          nextVal = currentValue + safeStep;
          break;
        case "ArrowLeft":
        case "ArrowDown":
          nextVal = currentValue - safeStep;
          break;
        case "PageUp":
          nextVal = currentValue + pageStep;
          break;
        case "PageDown":
          nextVal = currentValue - pageStep;
          break;
        case "Home":
          nextVal = safeMin;
          break;
        case "End":
          nextVal = safeMax;
          break;
        default:
          return;
      }

      e.preventDefault();
      glideToValue(nextVal);
    };

    const visibleTicks = React.useMemo(() => {
      const centerIndex = Math.round((currentValue - safeMin) / safeStep);
      const totalSteps = Math.floor((safeMax - safeMin) / safeStep);
      const startIndex = Math.max(0, centerIndex - VISIBLE_RADIUS_STEPS - 2);
      const endIndex = Math.min(totalSteps, centerIndex + VISIBLE_RADIUS_STEPS + 2);
      const ticks: number[] = [];
      for (let i = startIndex; i <= endIndex; i++) {
        ticks.push(snapToStep(safeMin + i * safeStep, safeMin, safeMax, safeStep));
      }
      return ticks;
    }, [currentValue, safeMin, safeMax, safeStep]);

    const formatted = formatNumericValue(currentValue, safeStep, safePad);
    const chars = formatted.split("");

    return (
      <div
        ref={ref}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel}
        aria-valuemin={safeMin}
        aria-valuemax={safeMax}
        aria-valuenow={currentValue}
        aria-valuetext={unit ? `${formatted}${unit}` : formatted}
        aria-disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative flex h-[210px] w-full max-w-[420px] select-none items-center justify-center overflow-hidden rounded-2xl touch-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          disabled
            ? "cursor-not-allowed opacity-50"
            : isDragging
              ? "cursor-grabbing"
              : "cursor-grab",
          className
        )}
        {...rest}
      >
        <span className="sr-only">
          {formatted}
          {unit}
        </span>

        {/* Horizontal Ruler Ticks Layer (bottom-aligned to baseline) */}
        <div
          className="pointer-events-none absolute inset-x-0 top-[96px] h-[48px]"
          aria-hidden="true"
        >
          {visibleTicks.map((tickVal) => (
            <RulerTick
              key={tickVal}
              tickValue={tickVal}
              step={safeStep}
              position={position}
            />
          ))}
        </div>

        {/* Fixed Center Indicator Pin (Pill + Concave Fillet + Rounded Stem) */}
        <div
          className="pointer-events-none relative z-10 flex h-[176px] w-[80px] items-start justify-center"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 80 176"
            className="h-[176px] w-[80px] overflow-visible text-foreground dark:text-foreground"
            fill="none"
          >
            <defs>
              <filter
                id={filterId}
                x="-30%"
                y="-12%"
                width="165%"
                height="132%"
                colorInterpolationFilters="sRGB"
              >
                <feDropShadow
                  dx="2.5"
                  dy="5"
                  stdDeviation="4.5"
                  floodColor="#000000"
                  floodOpacity="0.18"
                />
              </filter>
            </defs>
            <path
              d="M 26 2 L 54 2 A 24 24 0 0 1 54 50 L 49 50 C 45.2 50 43 52.6 43 57 L 43 171 A 3 3 0 0 1 37 171 L 37 57 C 37 52.6 34.8 50 31 50 L 26 50 A 24 24 0 0 1 26 2 Z"
              fill="currentColor"
              filter={`url(#${filterId})`}
            />
          </svg>

          {/* Rolling Odometer Readout Centered Inside Pill */}
          <div className="absolute left-0 top-[2px] flex h-[48px] w-[80px] items-center justify-center text-[18px] font-semibold tracking-[-0.02em] text-background dark:text-background tabular-nums">
            <span className="inline-flex items-center justify-center">
              {chars.map((char, idx) => {
                const digitNum = Number(char);
                if (char >= "0" && char <= "9" && !Number.isNaN(digitNum)) {
                  return (
                    <OdometerDigit
                      key={`pos-${chars.length - idx}`}
                      digit={digitNum}
                      reducedMotion={prefersReducedMotion}
                    />
                  );
                }
                return (
                  <span key={`char-${idx}`} className="inline-block leading-none">
                    {char}
                  </span>
                );
              })}
              {unit ? (
                <span className="ml-0.5 text-[13px] font-medium opacity-85">
                  {unit}
                </span>
              ) : null}
            </span>
          </div>
        </div>
      </div>
    );
  }
);

RulerScrubSlider.displayName = "RulerScrubSlider";

export { RulerScrubSlider as component, RulerScrubSlider as Component };
export default RulerScrubSlider;