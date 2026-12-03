"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type OrbitalDateDialSize = "sm" | "md" | "lg";
export type OrbitalDateDialTheme = "auto" | "light" | "dark";

export interface OrbitalDateDialProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /** Controlled numeric value */
  value?: number;
  /** Initial uncontrolled numeric value */
  defaultValue?: number;
  /** Callback fired whenever the value changes */
  onValueChange?: (value: number) => void;
  /** Minimum allowed value */
  min?: number;
  /** Maximum allowed value */
  max?: number;
  /** Wrap around from max to min and min to max */
  loop?: boolean;
  /** Pad single-digit numbers with a leading zero (e.g. "05") */
  padZero?: boolean;
  /** Automatically step through the reference ping-pong sequence when idle */
  autoPlay?: boolean;
  /** Interval in milliseconds between automatic steps */
  stepIntervalMs?: number;
  /** Enable click, wheel, vertical drag, and keyboard interaction */
  interactive?: boolean;
  /** Visual size preset preserving the 1.263:1 recessed capsule geometry */
  size?: OrbitalDateDialSize;
  /** Explicit theme isolation: auto follows Tailwind dark mode */
  theme?: OrbitalDateDialTheme;
  /** Render the optional matte square housing bezel around the recessed aperture */
  showHousing?: boolean;
  /** Accessible label for the spinbutton control */
  ariaLabel?: string;
}

interface SizeMetrics {
  width: number;
  height: number;
  fontSize: number;
  wheelRadius: number;
  housingSize: number;
  housingRadius: number;
}

const SIZE_MAP: Record<OrbitalDateDialSize, SizeMetrics> = {
  sm: {
    width: 120,
    height: 95,
    fontSize: 53,
    wheelRadius: 176,
    housingSize: 204,
    housingRadius: 28,
  },
  md: {
    width: 168,
    height: 133,
    fontSize: 75,
    wheelRadius: 246,
    housingSize: 276,
    housingRadius: 36,
  },
  lg: {
    width: 216,
    height: 171,
    fontSize: 96,
    wheelRadius: 316,
    housingSize: 348,
    housingRadius: 44,
  },
};

const STEP_ANGLE_DEG = 38;
const WHEEL_SPRING = {
  type: "spring" as const,
  stiffness: 215,
  damping: 18,
  mass: 1.05,
};

function clampNumber(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export const OrbitalDateDial = React.forwardRef<HTMLDivElement, OrbitalDateDialProps>(
  function OrbitalDateDial(
    {
      value: controlledValue,
      defaultValue = 25,
      onValueChange,
      min = 1,
      max = 31,
      loop = false,
      padZero = false,
      autoPlay = false,
      stepIntervalMs = 1000,
      interactive = true,
      size = "lg",
      theme = "auto",
      showHousing = false,
      ariaLabel = "Orbital date dial",
      className,
      style,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = useReducedMotion();
    const rawId = React.useId();
    const scopeId = `odd-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    const safeMin = Math.min(min, max);
    const safeMax = Math.max(min, max);
    const rangeSpan = Math.max(1, safeMax - safeMin + 1);

    const isControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = React.useState<number>(() =>
      clampNumber(defaultValue, safeMin, safeMax)
    );

    // Keep uncontrolled defaultValue reactive for live Controls adjustments
    const lastDefaultRef = React.useRef<number>(defaultValue);
    React.useEffect(() => {
      if (isControlled || lastDefaultRef.current === defaultValue) return;
      lastDefaultRef.current = defaultValue;
      setInternalValue(clampNumber(defaultValue, safeMin, safeMax));
    }, [defaultValue, isControlled, safeMax, safeMin]);

    const currentValue = isControlled
      ? clampNumber(controlledValue, safeMin, safeMax)
      : clampNumber(internalValue, safeMin, safeMax);

    // Track continuous cumulative step index so wrap-around loops spin smoothly in-direction
    const [wheelIndex, setWheelIndex] = React.useState<number>(() => currentValue);
    const prevValueRef = React.useRef<number>(currentValue);

    React.useEffect(() => {
      const prev = prevValueRef.current;
      if (prev === currentValue) return;
      let delta = currentValue - prev;
      if (loop && rangeSpan > 2) {
        if (delta > rangeSpan / 2) delta -= rangeSpan;
        else if (delta < -rangeSpan / 2) delta += rangeSpan;
      }
      setWheelIndex((idx) => idx + delta);
      prevValueRef.current = currentValue;
    }, [currentValue, loop, rangeSpan]);

    const commitDelta = React.useCallback(
      (delta: number) => {
        if (delta === 0) return;
        const base = prevValueRef.current;
        let next = base + delta;
        if (loop) {
          next = safeMin + ((((next - safeMin) % rangeSpan) + rangeSpan) % rangeSpan);
        } else {
          next = clampNumber(next, safeMin, safeMax);
        }
        if (next === base) return;
        prevValueRef.current = next;
        setWheelIndex((idx) => idx + (loop ? delta : next - base));
        if (!isControlled) {
          setInternalValue(next);
        }
        onValueChange?.(next);
      },
      [isControlled, loop, onValueChange, rangeSpan, safeMax, safeMin]
    );

    // Pause autoplay while hovered, focused, or actively dragging so controls never fight the user
    const [isPaused, setIsPaused] = React.useState(false);
    const autoDirRef = React.useRef<1 | -1>(1);
    const holdTicksRef = React.useRef<number>(0);

    React.useEffect(() => {
      if (!autoPlay || isPaused || isControlled) return;
      const clampedInterval = Math.max(350, stepIntervalMs);
      const useReferenceWindow =
        defaultValue === 25 && safeMin <= 24 && safeMax >= 31;
      const pingMax = useReferenceWindow ? 31 : safeMax;
      const pingMin = useReferenceWindow ? 24 : safeMin;

      const timer = window.setInterval(() => {
        if (holdTicksRef.current > 0) {
          holdTicksRef.current -= 1;
          return;
        }
        const cur = prevValueRef.current;
        let dir = autoDirRef.current;
        if (dir === 1 && cur >= pingMax) {
          dir = -1;
          autoDirRef.current = -1;
          holdTicksRef.current = 1;
          return;
        }
        if (dir === -1 && cur <= pingMin) {
          dir = 1;
          autoDirRef.current = 1;
          holdTicksRef.current = 1;
          return;
        }
        commitDelta(dir);
      }, clampedInterval);

      return () => window.clearInterval(timer);
    }, [
      autoPlay,
      commitDelta,
      defaultValue,
      isControlled,
      isPaused,
      safeMax,
      safeMin,
      stepIntervalMs,
    ]);

    // Pointer vertical drag + click upper/lower half
    const dragStartYRef = React.useRef<number | null>(null);
    const dragAccumRef = React.useRef<number>(0);
    const didDragRef = React.useRef<boolean>(false);
    const wheelCooldownRef = React.useRef<number>(0);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      dragStartYRef.current = e.clientY;
      dragAccumRef.current = 0;
      didDragRef.current = false;
      setIsPaused(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || dragStartYRef.current === null) return;
      const dy = e.clientY - dragStartYRef.current;
      dragStartYRef.current = e.clientY;
      dragAccumRef.current += dy;
      const threshold = 32;
      if (Math.abs(dragAccumRef.current) >= threshold) {
        const steps = Math.trunc(dragAccumRef.current / threshold);
        dragAccumRef.current -= steps * threshold;
        didDragRef.current = true;
        // Dragging up (negative dy) advances the wheel upward (+1), matching physical dial motion
        commitDelta(-steps);
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      const wasDrag = didDragRef.current;
      dragStartYRef.current = null;
      dragAccumRef.current = 0;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (!wasDrag) {
        const rect = e.currentTarget.getBoundingClientRect();
        const relY = e.clientY - rect.top;
        commitDelta(relY < rect.height / 2 ? 1 : -1);
      }
    };

    const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
      if (!interactive) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelCooldownRef.current < 160) return;
      wheelCooldownRef.current = now;
      if (Math.abs(e.deltaY) < 4) return;
      commitDelta(e.deltaY > 0 ? 1 : -1);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") {
        e.preventDefault();
        commitDelta(1);
      } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
        e.preventDefault();
        commitDelta(-1);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        commitDelta(5);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        commitDelta(-5);
      } else if (e.key === "Home") {
        e.preventDefault();
        commitDelta(safeMin - prevValueRef.current);
      } else if (e.key === "End") {
        e.preventDefault();
        commitDelta(safeMax - prevValueRef.current);
      }
    };

    const metrics = SIZE_MAP[size] ?? SIZE_MAP.lg;
    const pivotX = metrics.width / 2 + metrics.wheelRadius;
    const pivotY = metrics.height / 2;

    // Render a small sliding window of orbital slots around the active wheelIndex
    const visibleSlots = React.useMemo(() => {
      const slots: Array<{ idx: number; label: string }> = [];
      for (let offset = -2; offset <= 2; offset++) {
        const idx = wheelIndex + offset;
        let displayNum: number;
        if (loop) {
          displayNum =
            safeMin + ((((idx - safeMin) % rangeSpan) + rangeSpan) % rangeSpan);
        } else {
          if (idx < safeMin || idx > safeMax) continue;
          displayNum = idx;
        }
        const label =
          padZero && displayNum >= 0 && displayNum < 10
            ? `0${displayNum}`
            : String(displayNum);
        slots.push({ idx, label });
      }
      return slots;
    }, [loop, padZero, rangeSpan, safeMax, safeMin, wheelIndex]);

    const formatCurrentLabel =
      padZero && currentValue >= 0 && currentValue < 10
        ? `0${currentValue}`
        : String(currentValue);

    const scopedCss = `
      .${scopeId} {
        --odd-housing: #e1e1e1;
        --odd-housing-border: rgba(0, 0, 0, 0.05);
        --odd-dial-bg: #d9d9d9;
        --odd-ink: #3d3d3d;
        --odd-outer-rim: rgba(0, 0, 0, 0.14);
        --odd-top-lip: rgba(98, 98, 98, 0.56);
        --odd-inner-shadow: inset 0 5px 7px -2px rgba(72, 72, 72, 0.44), inset 0 18px 24px -10px rgba(115, 115, 115, 0.34), inset 0 -2px 3px 0 rgba(255, 255, 255, 0.72), 0 1px 1.5px 0 rgba(255, 255, 255, 0.65);
        --odd-focus-ring: rgba(61, 61, 61, 0.35);
      }
      .${scopeId}[data-theme="dark"] {
        --odd-housing: #1c1c1f;
        --odd-housing-border: rgba(255, 255, 255, 0.07);
        --odd-dial-bg: #141416;
        --odd-ink: #e4e4e7;
        --odd-outer-rim: rgba(255, 255, 255, 0.09);
        --odd-top-lip: rgba(0, 0, 0, 0.85);
        --odd-inner-shadow: inset 0 6px 10px -2px rgba(0, 0, 0, 0.88), inset 0 20px 26px -10px rgba(0, 0, 0, 0.68), inset 0 -1.5px 2.5px 0 rgba(255, 255, 255, 0.14), 0 1px 1.5px 0 rgba(255, 255, 255, 0.08);
        --odd-focus-ring: rgba(228, 228, 231, 0.38);
      }
      .dark .${scopeId}[data-theme="auto"] {
        --odd-housing: #1c1c1f;
        --odd-housing-border: rgba(255, 255, 255, 0.07);
        --odd-dial-bg: #141416;
        --odd-ink: #e4e4e7;
        --odd-outer-rim: rgba(255, 255, 255, 0.09);
        --odd-top-lip: rgba(0, 0, 0, 0.85);
        --odd-inner-shadow: inset 0 6px 10px -2px rgba(0, 0, 0, 0.88), inset 0 20px 26px -10px rgba(0, 0, 0, 0.68), inset 0 -1.5px 2.5px 0 rgba(255, 255, 255, 0.14), 0 1px 1.5px 0 rgba(255, 255, 255, 0.08);
        --odd-focus-ring: rgba(228, 228, 231, 0.38);
      }
      .${scopeId} .odd-aperture:focus-visible {
        outline: 2px solid var(--odd-focus-ring);
        outline-offset: 4px;
      }
    `;

    const apertureNode = (
      <div
        role="spinbutton"
        tabIndex={interactive ? 0 : -1}
        aria-label={ariaLabel}
        aria-valuemin={safeMin}
        aria-valuemax={safeMax}
        aria-valuenow={currentValue}
        aria-valuetext={formatCurrentLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartYRef.current = null;
          dragAccumRef.current = 0;
        }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        className={cn(
          "odd-aperture relative select-none overflow-hidden rounded-full touch-none",
          interactive ? "cursor-ns-resize" : "cursor-default"
        )}
        style={{
          width: metrics.width,
          height: metrics.height,
          backgroundColor: "var(--odd-dial-bg)",
          border: "1px solid var(--odd-outer-rim)",
        }}
      >
        {/* Rotating orbital dial plate centered +R to the right of the aperture */}
        {prefersReducedMotion ? (
          <div
            className="absolute inset-0 flex items-center justify-center font-sans font-normal tabular-nums tracking-[-0.025em]"
            style={{
              fontSize: metrics.fontSize,
              lineHeight: 1,
              color: "var(--odd-ink)",
            }}
          >
            {formatCurrentLabel}
          </div>
        ) : (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              transformOrigin: `${pivotX}px ${pivotY}px`,
              willChange: "transform",
            }}
            animate={{ rotate: wheelIndex * STEP_ANGLE_DEG }}
            transition={WHEEL_SPRING}
          >
            {visibleSlots.map((slot) => (
              <div
                key={slot.idx}
                className="absolute inset-0 flex items-center justify-center font-sans font-normal tabular-nums tracking-[-0.025em]"
                style={{
                  fontSize: metrics.fontSize,
                  lineHeight: 1,
                  color: "var(--odd-ink)",
                  transformOrigin: `${pivotX}px ${pivotY}px`,
                  transform: `rotate(${-slot.idx * STEP_ANGLE_DEG}deg)`,
                }}
              >
                {slot.label}
              </div>
            ))}
          </motion.div>
        )}

        {/* Recessed bevel & overhead cast-shadow overlay rendered above the moving dial plate */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            boxShadow: "var(--odd-inner-shadow)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            borderTop: "1.5px solid var(--odd-top-lip)",
          }}
        />
      </div>
    );

    return (
      <div
        ref={ref}
        data-theme={theme}
        className={cn(scopeId, "inline-flex items-center justify-center", className)}
        style={style}
        {...rest}
      >
        <style>{scopedCss}</style>
        {showHousing ? (
          <div
            className="flex items-center justify-center"
            style={{
              width: metrics.housingSize,
              height: metrics.housingSize,
              borderRadius: metrics.housingRadius,
              backgroundColor: "var(--odd-housing)",
              border: "1px solid var(--odd-housing-border)",
            }}
          >
            {apertureNode}
          </div>
        ) : (
          apertureNode
        )}
      </div>
    );
  }
);

OrbitalDateDial.displayName = "OrbitalDateDial";

export const component = OrbitalDateDial;
export const Component = OrbitalDateDial;
export default OrbitalDateDial;