"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type NumberWheelSwitchTheme = "auto" | "light" | "dark";
export type NumberWheelSwitchSize = "sm" | "md" | "lg";

export interface NumberWheelSwitchProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  /** Controlled numeric value */
  value?: number;
  /** Initial value when uncontrolled */
  defaultValue?: number;
  /** Callback fired whenever the value changes */
  onChange?: (value: number) => void;
  /** Minimum allowed value */
  min?: number;
  /** Maximum allowed value */
  max?: number;
  /** Increment/decrement step size */
  step?: number;
  /** Wrap around from max to min and vice versa */
  loop?: boolean;
  /** Number of visible rows in the 3D wheel drum (3 or 5) */
  visibleItems?: 3 | 5;
  /** Optional subtle top/bottom ghost chevrons (hidden by default for pure wheel look) */
  showArrows?: boolean;
  /** Optional unit or suffix rendered subtly beside the active number */
  suffix?: string;
  /** Optional prefix rendered before each number */
  prefix?: string;
  /** Minimum integer digits for zero-padding (0 = no padding) */
  padDigits?: number;
  /** Visual size preset */
  size?: NumberWheelSwitchSize;
  /** Color theme override ("auto" follows Tailwind dark mode) */
  theme?: NumberWheelSwitchTheme;
  /** Disable all interactions */
  disabled?: boolean;
  /** Accessible label for the spinbutton */
  ariaLabel?: string;
}

const SIZE_CONFIG: Record<
  NumberWheelSwitchSize,
  {
    containerRadius: string;
    pillRadius: string;
    itemHeight: number;
    wheelWidth: string;
    fontSize: string;
    pillInset: string;
    paddingY: string;
  }
> = {
  sm: {
    containerRadius: "rounded-xl",
    pillRadius: "rounded-md",
    itemHeight: 32,
    wheelWidth: "min-w-[112px]",
    fontSize: "text-[20px]",
    pillInset: "inset-x-1.5",
    paddingY: "py-1",
  },
  md: {
    containerRadius: "rounded-2xl",
    pillRadius: "rounded-lg",
    itemHeight: 38,
    wheelWidth: "min-w-[144px]",
    fontSize: "text-[24px]",
    pillInset: "inset-x-2",
    paddingY: "py-1.5",
  },
  lg: {
    containerRadius: "rounded-2xl",
    pillRadius: "rounded-xl",
    itemHeight: 46,
    wheelWidth: "min-w-[172px]",
    fontSize: "text-[30px]",
    pillInset: "inset-x-2.5",
    paddingY: "py-2",
  },
};

function clampNumber(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function wrapIndex(index: number, minIndex: number, maxIndex: number): number {
  const span = maxIndex - minIndex + 1;
  if (span <= 0) return minIndex;
  return ((((index - minIndex) % span) + span) % span) + minIndex;
}

function ChevronIcon({ direction }: { direction: "up" | "down" }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn(direction === "down" && "rotate-180")}
    >
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

const NumberWheelSwitch = React.forwardRef<HTMLDivElement, NumberWheelSwitchProps>(
  (
    {
      value: controlledValue,
      defaultValue = 360,
      onChange,
      min = 0,
      max = 999,
      step = 1,
      loop = false,
      visibleItems = 5,
      showArrows = false,
      prefix = "",
      suffix = "",
      padDigits = 0,
      size = "md",
      theme = "auto",
      disabled = false,
      ariaLabel = "Number wheel picker",
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const rawId = React.useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

    const safeStep = step > 0 ? step : 1;
    const safeMin = Math.min(min, max);
    const safeMax = Math.max(min, max);
    const minIndex = 0;
    const maxIndex = Math.max(0, Math.floor((safeMax - safeMin) / safeStep));

    const valueToIndex = React.useCallback(
      (v: number) => {
        const clamped = clampNumber(v, safeMin, safeMax);
        return clampNumber(Math.round((clamped - safeMin) / safeStep), minIndex, maxIndex);
      },
      [safeMin, safeMax, safeStep, minIndex, maxIndex]
    );

    const indexToValue = React.useCallback(
      (idx: number) => {
        const resolvedIdx = loop
          ? wrapIndex(idx, minIndex, maxIndex)
          : clampNumber(idx, minIndex, maxIndex);
        const raw = safeMin + resolvedIdx * safeStep;
        return Number(raw.toFixed(6));
      },
      [loop, minIndex, maxIndex, safeMin, safeStep]
    );

    const isControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = React.useState<number>(() =>
      indexToValue(valueToIndex(defaultValue))
    );

    const currentValue = isControlled
      ? indexToValue(valueToIndex(controlledValue))
      : internalValue;
    const currentIndex = valueToIndex(currentValue);

    const [displayPosition, setDisplayPosition] = React.useState<number>(currentIndex);
    const positionRef = React.useRef<number>(currentIndex);
    const targetRef = React.useRef<number>(currentIndex);
    const velocityRef = React.useRef<number>(0);
    const rafRef = React.useRef<number | null>(null);
    const isDraggingRef = React.useRef<boolean>(false);
    const didDragRef = React.useRef<boolean>(false);
    const dragStartYRef = React.useRef<number>(0);
    const dragStartPosRef = React.useRef<number>(currentIndex);
    const lastDragYRef = React.useRef<number>(0);
    const lastDragTimeRef = React.useRef<number>(0);
    const dragVelocityRef = React.useRef<number>(0);
    const wheelAccumRef = React.useRef<number>(0);
    const wheelContainerRef = React.useRef<HTMLDivElement | null>(null);
    const holdTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const holdIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
    const currentIndexRef = React.useRef<number>(currentIndex);

    React.useEffect(() => {
      currentIndexRef.current = currentIndex;
    }, [currentIndex]);

    const config = SIZE_CONFIG[size] ?? SIZE_CONFIG.md;
    const itemHeight = config.itemHeight;
    const rows: 3 | 5 = visibleItems === 3 ? 3 : 5;
    const halfRows = Math.floor(rows / 2);
    const viewportHeight = itemHeight * rows;

    const commitIndex = React.useCallback(
      (nextIdx: number) => {
        const resolvedIdx = loop
          ? wrapIndex(nextIdx, minIndex, maxIndex)
          : clampNumber(nextIdx, minIndex, maxIndex);
        const nextVal = indexToValue(resolvedIdx);
        if (!isControlled) {
          setInternalValue(nextVal);
        }
        onChange?.(nextVal);
      },
      [loop, minIndex, maxIndex, indexToValue, isControlled, onChange]
    );

    const startSpringLoop = React.useCallback(() => {
      if (rafRef.current !== null) return;

      let lastTime = performance.now();
      const stiffness = 340;
      const damping = 32;

      const tick = (now: number) => {
        const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (isDraggingRef.current) {
          rafRef.current = null;
          return;
        }

        if (prefersReducedMotion) {
          positionRef.current = targetRef.current;
          velocityRef.current = 0;
          setDisplayPosition(targetRef.current);
          rafRef.current = null;
          return;
        }

        const displacement = targetRef.current - positionRef.current;
        const accel = displacement * stiffness - velocityRef.current * damping;
        velocityRef.current += accel * dt;
        positionRef.current += velocityRef.current * dt;

        if (
          Math.abs(displacement) < 0.0015 &&
          Math.abs(velocityRef.current) < 0.005
        ) {
          positionRef.current = targetRef.current;
          velocityRef.current = 0;
          setDisplayPosition(targetRef.current);
          rafRef.current = null;
          return;
        }

        setDisplayPosition(positionRef.current);
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    }, [prefersReducedMotion]);

    React.useEffect(() => {
      if (isDraggingRef.current) return;

      let nextTarget = currentIndex;
      if (loop && maxIndex > minIndex) {
        const span = maxIndex - minIndex + 1;
        const currentWrapped = wrapIndex(Math.round(positionRef.current), minIndex, maxIndex);
        let diff = currentIndex - currentWrapped;
        if (diff > span / 2) diff -= span;
        if (diff < -span / 2) diff += span;
        nextTarget = Math.round(positionRef.current) + diff;
      }

      targetRef.current = nextTarget;
      startSpringLoop();
    }, [currentIndex, loop, minIndex, maxIndex, startSpringLoop]);

    React.useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
        }
        if (holdTimeoutRef.current !== null) {
          clearTimeout(holdTimeoutRef.current);
        }
        if (holdIntervalRef.current !== null) {
          clearInterval(holdIntervalRef.current);
        }
      };
    }, []);

    const stepBy = React.useCallback(
      (delta: number) => {
        if (disabled) return;
        const nextIdx = currentIndexRef.current + delta;
        if (!loop && (nextIdx < minIndex || nextIdx > maxIndex)) {
          const clamped = clampNumber(nextIdx, minIndex, maxIndex);
          if (clamped === currentIndexRef.current) return;
          commitIndex(clamped);
          return;
        }
        commitIndex(nextIdx);
      },
      [disabled, loop, minIndex, maxIndex, commitIndex]
    );

    const stopHold = React.useCallback(() => {
      if (holdTimeoutRef.current !== null) {
        clearTimeout(holdTimeoutRef.current);
        holdTimeoutRef.current = null;
      }
      if (holdIntervalRef.current !== null) {
        clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
      }
    }, []);

    const startHold = React.useCallback(
      (delta: number) => {
        if (disabled) return;
        stopHold();
        stepBy(delta);
        holdTimeoutRef.current = setTimeout(() => {
          holdIntervalRef.current = setInterval(() => {
            stepBy(delta);
          }, 85);
        }, 320);
      },
      [disabled, stopHold, stepBy]
    );

    React.useEffect(() => {
      const el = wheelContainerRef.current;
      if (!el || disabled) return;

      const handleWheel = (e: WheelEvent) => {
        e.preventDefault();
        wheelAccumRef.current += e.deltaY;
        const threshold = 26;
        if (Math.abs(wheelAccumRef.current) >= threshold) {
          const steps = Math.trunc(wheelAccumRef.current / threshold);
          wheelAccumRef.current -= steps * threshold;
          stepBy(steps);
        }
      };

      el.addEventListener("wheel", handleWheel, { passive: false });
      return () => {
        el.removeEventListener("wheel", handleWheel);
      };
    }, [disabled, stepBy]);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || e.button !== 0) return;
      isDraggingRef.current = true;
      didDragRef.current = false;
      dragStartYRef.current = e.clientY;
      dragStartPosRef.current = positionRef.current;
      lastDragYRef.current = e.clientY;
      lastDragTimeRef.current = performance.now();
      dragVelocityRef.current = 0;

      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current || disabled) return;
      if (Math.abs(e.clientY - dragStartYRef.current) >= 4) {
        didDragRef.current = true;
      }

      const now = performance.now();
      const dt = Math.max(1, now - lastDragTimeRef.current);
      const dy = e.clientY - lastDragYRef.current;
      dragVelocityRef.current = (-dy / itemHeight) / (dt / 1000);
      lastDragYRef.current = e.clientY;
      lastDragTimeRef.current = now;

      const totalDeltaIndex = (dragStartYRef.current - e.clientY) / itemHeight;
      let nextPos = dragStartPosRef.current + totalDeltaIndex;

      if (!loop) {
        if (nextPos < minIndex) {
          nextPos = minIndex - (minIndex - nextPos) * 0.22;
        } else if (nextPos > maxIndex) {
          nextPos = maxIndex + (nextPos - maxIndex) * 0.22;
        }
      }

      positionRef.current = nextPos;
      setDisplayPosition(nextPos);
    };

    const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      if (!didDragRef.current) {
        targetRef.current = currentIndex;
        startSpringLoop();
        return;
      }

      const throwItems = prefersReducedMotion
        ? 0
        : clampNumber(dragVelocityRef.current * 0.14, -6, 6);
      const projected = Math.round(positionRef.current + throwItems);
      const resolved = loop ? projected : clampNumber(projected, minIndex, maxIndex);

      targetRef.current = resolved;
      velocityRef.current = clampNumber(dragVelocityRef.current * 0.38, -20, 20);
      commitIndex(resolved);
      startSpringLoop();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        stepBy(-10);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        stepBy(10);
      } else if (e.key === "Home") {
        e.preventDefault();
        commitIndex(minIndex);
      } else if (e.key === "End") {
        e.preventDefault();
        commitIndex(maxIndex);
      }
    };

    const formatNumber = (val: number): string => {
      const isNegative = val < 0;
      const absVal = Math.abs(val);
      const str =
        padDigits > 0 && Number.isInteger(absVal)
          ? String(absVal).padStart(padDigits, "0")
          : String(absVal);
      return `${prefix}${isNegative ? "-" : ""}${str}${suffix}`;
    };

    const centerSlot = Math.round(displayPosition);
    const renderRadius = halfRows + 1;
    const slots: number[] = [];
    for (let i = centerSlot - renderRadius; i <= centerSlot + renderRadius; i += 1) {
      slots.push(i);
    }

    const canDecrement = loop || currentIndex > minIndex;
    const canIncrement = loop || currentIndex < maxIndex;

    // Isolated shadcn/ui zinc tokens (no unguarded dark: classes in forced light/dark modes)
    const themeVarsClass =
      theme === "light"
        ? "[--nws-bg:#ffffff] [--nws-border:#e4e4e7] [--nws-pill-bg:#f4f4f5] [--nws-pill-border:#e4e4e7] [--nws-text:#09090b] [--nws-text-muted:#71717a] [--nws-ghost-hover:#f4f4f5] [--nws-ring:#18181b] [--nws-shadow:0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-14px_rgba(0,0,0,0.12)]"
        : theme === "dark"
          ? "[--nws-bg:#09090b] [--nws-border:#27272a] [--nws-pill-bg:#18181b] [--nws-pill-border:#27272a] [--nws-text:#fafafa] [--nws-text-muted:#a1a1aa] [--nws-ghost-hover:#18181b] [--nws-ring:#d4d4d8] [--nws-shadow:0_16px_36px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)]"
          : "[--nws-bg:#ffffff] [--nws-border:#e4e4e7] [--nws-pill-bg:#f4f4f5] [--nws-pill-border:#e4e4e7] [--nws-text:#09090b] [--nws-text-muted:#71717a] [--nws-ghost-hover:#f4f4f5] [--nws-ring:#18181b] [--nws-shadow:0_1px_2px_rgba(0,0,0,0.04),0_10px_28px_-14px_rgba(0,0,0,0.12)] dark:[--nws-bg:#09090b] dark:[--nws-border:#27272a] dark:[--nws-pill-bg:#18181b] dark:[--nws-pill-border:#27272a] dark:[--nws-text:#fafafa] dark:[--nws-text-muted:#a1a1aa] dark:[--nws-ghost-hover:#18181b] dark:[--nws-ring:#d4d4d8] dark:[--nws-shadow:0_16px_36px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)]";

    return (
      <div
        ref={ref}
        id={`nws-${safeId}`}
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel}
        aria-valuemin={safeMin}
        aria-valuemax={safeMax}
        aria-valuenow={currentValue}
        aria-disabled={disabled}
        onKeyDown={handleKeyDown}
        style={{
          boxShadow: "var(--nws-shadow)",
          ...style,
        }}
        className={cn(
          "relative inline-flex flex-col items-stretch select-none font-sans outline-none",
          "border border-[var(--nws-border)] bg-[var(--nws-bg)]",
          "focus-visible:ring-2 focus-visible:ring-[var(--nws-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
          config.containerRadius,
          config.paddingY,
          themeVarsClass,
          disabled && "pointer-events-none opacity-50",
          className
        )}
        {...rest}
      >
        {showArrows && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Previous value"
            disabled={disabled || !canDecrement}
            onPointerDown={(e) => {
              e.preventDefault();
              startHold(-1);
            }}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            className="mx-2 mb-0.5 flex h-6 items-center justify-center rounded-md text-[var(--nws-text-muted)] hover:bg-[var(--nws-ghost-hover)] hover:text-[var(--nws-text)] disabled:opacity-25 disabled:hover:bg-transparent"
          >
            <ChevronIcon direction="up" />
          </button>
        )}

        {/* 3D Cylindrical Wheel Drum */}
        <div
          ref={wheelContainerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          style={{
            height: viewportHeight,
            perspective: "520px",
          }}
          className={cn(
            "relative overflow-hidden cursor-ns-resize touch-none",
            config.wheelWidth
          )}
        >
          {/* Shadcn-style Center Selection Pill */}
          <div
            aria-hidden="true"
            style={{
              top: `calc(50% - ${itemHeight / 2}px)`,
              height: itemHeight,
            }}
            className={cn(
              "pointer-events-none absolute border border-[var(--nws-pill-border)] bg-[var(--nws-pill-bg)]",
              config.pillInset,
              config.pillRadius
            )}
          />

          {/* Masked 3D Wheel Track */}
          <div
            className="relative h-full w-full"
            style={{
              transformStyle: "preserve-3d",
              maskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 16%, black 36%, black 64%, rgba(0,0,0,0.45) 84%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 16%, black 36%, black 64%, rgba(0,0,0,0.45) 84%, transparent 100%)",
            }}
          >
            {slots.map((slotIdx) => {
              const isOutOfBounds = !loop && (slotIdx < minIndex || slotIdx > maxIndex);
              if (isOutOfBounds) return null;

              const offset = slotIdx - displayPosition;
              const absOffset = Math.abs(offset);
              if (absOffset > halfRows + 1.15) return null;

              const angleDeg = prefersReducedMotion
                ? 0
                : clampNumber(-offset * (rows === 5 ? 21 : 34), -72, 72);
              const translateY = prefersReducedMotion
                ? offset * itemHeight
                : Math.sin((offset * Math.PI) / (rows + 1.4)) * (itemHeight * (rows * 0.46));
              const scale = prefersReducedMotion
                ? 1
                : Math.max(0.76, 1 - absOffset * 0.11);
              const opacity = Math.max(0, 1 - absOffset * (rows === 5 ? 0.32 : 0.52));
              const isActive = absOffset < 0.35;
              const slotValue = indexToValue(slotIdx);

              return (
                <button
                  key={slotIdx}
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    if (!disabled && !didDragRef.current && slotIdx !== currentIndex) {
                      commitIndex(slotIdx);
                    }
                  }}
                  style={{
                    height: itemHeight,
                    top: `calc(50% - ${itemHeight / 2}px)`,
                    transform: `translate3d(0, ${translateY.toFixed(2)}px, 0) rotateX(${angleDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                    opacity: Number(opacity.toFixed(3)),
                  }}
                  className={cn(
                    "absolute inset-x-0 flex items-center justify-center px-5 tabular-nums leading-none tracking-[-0.025em] outline-none",
                    config.fontSize,
                    isActive
                      ? "font-semibold text-[var(--nws-text)]"
                      : "font-normal text-[var(--nws-text-muted)]"
                  )}
                >
                  {formatNumber(slotValue)}
                </button>
              );
            })}
          </div>
        </div>

        {showArrows && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Next value"
            disabled={disabled || !canIncrement}
            onPointerDown={(e) => {
              e.preventDefault();
              startHold(1);
            }}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onPointerCancel={stopHold}
            className="mx-2 mt-0.5 flex h-6 items-center justify-center rounded-md text-[var(--nws-text-muted)] hover:bg-[var(--nws-ghost-hover)] hover:text-[var(--nws-text)] disabled:opacity-25 disabled:hover:bg-transparent"
          >
            <ChevronIcon direction="down" />
          </button>
        )}
      </div>
    );
  }
);

NumberWheelSwitch.displayName = "NumberWheelSwitch";

export { NumberWheelSwitch, NumberWheelSwitch as component, NumberWheelSwitch as Component };
export default NumberWheelSwitch;
