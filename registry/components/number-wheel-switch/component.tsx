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
  /** Show the right-side up/down triangle stepper controls */
  showArrows?: boolean;
  /** Optional prefix rendered before each number */
  prefix?: string;
  /** Optional suffix rendered after each number */
  suffix?: string;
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
    capsulePadding: string;
    outerRadius: string;
    rimRadius: string;
    itemHeight: number;
    wheelWidth: string;
    fontSize: string;
    stepperWidth: string;
    stepperHeight: string;
    triangleSize: number;
    gap: string;
  }
> = {
  sm: {
    capsulePadding: "px-4 py-1.5",
    outerRadius: "rounded-[22px]",
    rimRadius: "rounded-[19px]",
    itemHeight: 32,
    wheelWidth: "min-w-[82px]",
    fontSize: "text-[26px]",
    stepperWidth: "w-[40px]",
    stepperHeight: "h-[58px]",
    triangleSize: 18,
    gap: "gap-2.5",
  },
  md: {
    capsulePadding: "px-5 py-2",
    outerRadius: "rounded-[28px]",
    rimRadius: "rounded-[25px]",
    itemHeight: 40,
    wheelWidth: "min-w-[108px]",
    fontSize: "text-[34px]",
    stepperWidth: "w-[50px]",
    stepperHeight: "h-[72px]",
    triangleSize: 22,
    gap: "gap-3.5",
  },
  lg: {
    capsulePadding: "px-6 py-2.5",
    outerRadius: "rounded-[34px]",
    rimRadius: "rounded-[31px]",
    itemHeight: 48,
    wheelWidth: "min-w-[132px]",
    fontSize: "text-[42px]",
    stepperWidth: "w-[58px]",
    stepperHeight: "h-[84px]",
    triangleSize: 26,
    gap: "gap-4",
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

function RoundedTriangle({
  direction,
  size,
}: {
  direction: "up" | "down";
  size: number;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.72)}
      viewBox="0 0 24 18"
      fill="none"
      aria-hidden="true"
      className={cn(
        "block transition-transform duration-100",
        direction === "down" && "rotate-180"
      )}
    >
      <path
        d="M9.69 2.38C10.72 0.79 13.28 0.79 14.31 2.38L22.14 14.43C23.22 16.09 22.03 18 19.83 18H4.17C1.97 18 0.78 16.09 1.86 14.43L9.69 2.38Z"
        fill="currentColor"
      />
    </svg>
  );
}

const NumberWheelSwitch = React.forwardRef<HTMLDivElement, NumberWheelSwitchProps>(
  (
    {
      value: controlledValue,
      defaultValue = 393,
      onChange,
      min = 0,
      max = 999,
      step = 1,
      loop = false,
      visibleItems = 3,
      showArrows = true,
      prefix = "",
      suffix = "",
      padDigits = 0,
      size = "md",
      theme = "auto",
      disabled = false,
      ariaLabel = "Number wheel switch",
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
    const rows: 3 | 5 = visibleItems === 5 ? 5 : 3;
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
      const stiffness = 320;
      const damping = 30;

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
        }, 340);
      },
      [disabled, stopHold, stepBy]
    );

    React.useEffect(() => {
      const el = wheelContainerRef.current;
      if (!el || disabled) return;

      const handleWheel = (e: WheelEvent) => {
        e.preventDefault();
        wheelAccumRef.current += e.deltaY;
        const threshold = 28;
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
          nextPos = minIndex - (minIndex - nextPos) * 0.25;
        } else if (nextPos > maxIndex) {
          nextPos = maxIndex + (nextPos - maxIndex) * 0.25;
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
        : clampNumber(dragVelocityRef.current * 0.12, -4, 4);
      const projected = Math.round(positionRef.current + throwItems);
      const resolved = loop ? projected : clampNumber(projected, minIndex, maxIndex);

      targetRef.current = resolved;
      velocityRef.current = clampNumber(dragVelocityRef.current * 0.35, -18, 18);
      commitIndex(resolved);
      startSpringLoop();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        stepBy(10);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        stepBy(-10);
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

    const themeVarsClass =
      theme === "light"
        ? "[--nws-shell-bg:#e4e4e7] [--nws-shell-border:#d4d4d8] [--nws-rim-border:#71717a] [--nws-cavity-bg:#ffffff] [--nws-text:#09090b] [--nws-text-muted:#71717a] [--nws-pad-bg:#f4f4f5] [--nws-pad-hover:#e4e4e7] [--nws-arrow:#71717a] [--nws-arrow-hover:#09090b] [--nws-guide:rgba(9,9,11,0.08)]"
        : theme === "dark"
          ? "[--nws-shell-bg:#1c1c1e] [--nws-shell-border:#2e2e32] [--nws-rim-border:#7a7a80] [--nws-cavity-bg:#09090b] [--nws-text:#fafafa] [--nws-text-muted:#a1a1aa] [--nws-pad-bg:#2a2a2d] [--nws-pad-hover:#38383d] [--nws-arrow:#a1a1aa] [--nws-arrow-hover:#ffffff] [--nws-guide:rgba(255,255,255,0.08)]"
          : "[--nws-shell-bg:#e4e4e7] [--nws-shell-border:#d4d4d8] [--nws-rim-border:#71717a] [--nws-cavity-bg:#ffffff] [--nws-text:#09090b] [--nws-text-muted:#71717a] [--nws-pad-bg:#f4f4f5] [--nws-pad-hover:#e4e4e7] [--nws-arrow:#71717a] [--nws-arrow-hover:#09090b] [--nws-guide:rgba(9,9,11,0.08)] dark:[--nws-shell-bg:#1c1c1e] dark:[--nws-shell-border:#2e2e32] dark:[--nws-rim-border:#7a7a80] dark:[--nws-cavity-bg:#09090b] dark:[--nws-text:#fafafa] dark:[--nws-text-muted:#a1a1aa] dark:[--nws-pad-bg:#2a2a2d] dark:[--nws-pad-hover:#38383d] dark:[--nws-arrow:#a1a1aa] dark:[--nws-arrow-hover:#ffffff] dark:[--nws-guide:rgba(255,255,255,0.08)]";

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
        style={style}
        className={cn(
          "inline-flex select-none items-center p-[3px] font-sans outline-none",
          "border border-[var(--nws-shell-border)] bg-[var(--nws-shell-bg)]",
          "shadow-[0_12px_28px_-12px_rgba(0,0,0,0.45)]",
          "focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
          config.outerRadius,
          themeVarsClass,
          disabled && "pointer-events-none opacity-50",
          className
        )}
        {...rest}
      >
        {/* Inner metallic rim bezel */}
        <div
          className={cn(
            "flex items-center border-[2px] border-[var(--nws-rim-border)] bg-[var(--nws-cavity-bg)]",
            config.rimRadius,
            config.capsulePadding,
            config.gap
          )}
        >
          {/* 3D Vertical Wheel Drum */}
          <div
            ref={wheelContainerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            style={{
              height: viewportHeight,
              perspective: "420px",
              maskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.6) 18%, black 38%, black 62%, rgba(0,0,0,0.6) 82%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.6) 18%, black 38%, black 62%, rgba(0,0,0,0.6) 82%, transparent 100%)",
            }}
            className={cn(
              "relative overflow-hidden cursor-ns-resize touch-none",
              config.wheelWidth
            )}
          >
            {/* Subtle center detent hairline guides */}
            <div
              aria-hidden="true"
              style={{
                top: `calc(50% - ${itemHeight / 2}px)`,
                height: itemHeight,
              }}
              className="pointer-events-none absolute inset-x-0 border-y border-[var(--nws-guide)]"
            />

            {/* Wheel items */}
            <div
              className="relative h-full w-full"
              style={{ transformStyle: "preserve-3d" }}
            >
              {slots.map((slotIdx) => {
                const isOutOfBounds = !loop && (slotIdx < minIndex || slotIdx > maxIndex);
                if (isOutOfBounds) return null;

                const offset = slotIdx - displayPosition;
                const absOffset = Math.abs(offset);
                if (absOffset > halfRows + 1.15) return null;

                const angleDeg = prefersReducedMotion
                  ? 0
                  : clampNumber(-offset * (rows === 5 ? 24 : 36), -78, 78);
                const translateY = prefersReducedMotion
                  ? offset * itemHeight
                  : Math.sin((offset * Math.PI) / (rows + 1.2)) * (itemHeight * (rows * 0.44));
                const scale = prefersReducedMotion
                  ? 1
                  : Math.max(0.72, 1 - absOffset * 0.14);
                const opacity = Math.max(0, 1 - absOffset * (rows === 5 ? 0.34 : 0.56));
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
                      "absolute inset-x-0 flex items-center justify-center tabular-nums leading-none tracking-[-0.025em] outline-none",
                      config.fontSize,
                      isActive
                        ? "font-medium text-[var(--nws-text)]"
                        : "font-normal text-[var(--nws-text-muted)]"
                    )}
                  >
                    {formatNumber(slotValue)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right-side Dual Triangle Stepper */}
          {showArrows && (
            <div
              className={cn(
                "flex flex-col overflow-hidden rounded-[8px] bg-[var(--nws-pad-bg)]",
                config.stepperWidth,
                config.stepperHeight
              )}
            >
              <button
                type="button"
                tabIndex={-1}
                aria-label="Increment value"
                disabled={disabled || !canIncrement}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold(1);
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                className={cn(
                  "flex flex-1 items-center justify-center text-[var(--nws-arrow)]",
                  "hover:bg-[var(--nws-pad-hover)] hover:text-[var(--nws-arrow-hover)]",
                  "active:[&>svg]:scale-90 disabled:opacity-30 disabled:hover:bg-transparent"
                )}
              >
                <RoundedTriangle direction="up" size={config.triangleSize} />
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="Decrement value"
                disabled={disabled || !canDecrement}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold(-1);
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                className={cn(
                  "flex flex-1 items-center justify-center text-[var(--nws-arrow)]",
                  "hover:bg-[var(--nws-pad-hover)] hover:text-[var(--nws-arrow-hover)]",
                  "active:[&>svg]:scale-90 disabled:opacity-30 disabled:hover:bg-transparent"
                )}
              >
                <RoundedTriangle direction="down" size={config.triangleSize} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);

NumberWheelSwitch.displayName = "NumberWheelSwitch";

export { NumberWheelSwitch, NumberWheelSwitch as component, NumberWheelSwitch as Component };
export default NumberWheelSwitch;