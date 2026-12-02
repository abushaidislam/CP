"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type NumberWheelSwitchTheme = "auto" | "light" | "dark";
export type NumberWheelSwitchSize = "sm" | "md" | "lg";
export type NumberWheelSwitchMode = "compact" | "expanded";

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
  /** Seamless infinite wrap-around between max and min */
  infinite?: boolean;
  /** Number of visible rows when the 3D wheel drum is open (3 or 5) */
  visibleItems?: 3 | 5;
  /** Compact inspector-slot pill (expands floating drum on click/drag) or always-expanded drum */
  mode?: NumberWheelSwitchMode;
  /** Allow double-click or digit keys to type an exact number */
  allowDirectInput?: boolean;
  /** Optional prefix rendered before the number */
  prefix?: string;
  /** Optional suffix/unit rendered after the number */
  suffix?: string;
  /** Minimum integer digits for zero-padding (0 = no padding) */
  padDigits?: number;
  /** Visual size preset (matches shadcn h-8 / h-9 / h-10 inputs) */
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
    itemHeight: number;
    minWidth: string;
    fontSize: string;
    radius: string;
    drumRadius: string;
    pillRadius: string;
  }
> = {
  sm: {
    itemHeight: 32,
    minWidth: "min-w-[72px]",
    fontSize: "text-[13px]",
    radius: "rounded-md",
    drumRadius: "rounded-xl",
    pillRadius: "rounded-md",
  },
  md: {
    itemHeight: 36,
    minWidth: "min-w-[84px]",
    fontSize: "text-[14px]",
    radius: "rounded-lg",
    drumRadius: "rounded-xl",
    pillRadius: "rounded-md",
  },
  lg: {
    itemHeight: 42,
    minWidth: "min-w-[98px]",
    fontSize: "text-[16px]",
    radius: "rounded-lg",
    drumRadius: "rounded-2xl",
    pillRadius: "rounded-lg",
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

const NumberWheelSwitch = React.forwardRef<HTMLDivElement, NumberWheelSwitchProps>(
  (
    {
      value: controlledValue,
      defaultValue = 2500,
      onChange,
      min = 0,
      max = 2500,
      step = 1,
      infinite = false,
      visibleItems = 5,
      mode = "compact",
      allowDirectInput = true,
      prefix = "",
      suffix = "",
      padDigits = 0,
      size = "md",
      theme = "auto",
      disabled = false,
      ariaLabel = "Number wheel input",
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
        const resolvedIdx = infinite
          ? wrapIndex(idx, minIndex, maxIndex)
          : clampNumber(idx, minIndex, maxIndex);
        const raw = safeMin + resolvedIdx * safeStep;
        return Number(raw.toFixed(6));
      },
      [infinite, minIndex, maxIndex, safeMin, safeStep]
    );

    const isControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = React.useState<number>(() =>
      indexToValue(valueToIndex(defaultValue))
    );

    const currentValue = isControlled
      ? indexToValue(valueToIndex(controlledValue))
      : internalValue;
    const currentIndex = valueToIndex(currentValue);

    const [isOpen, setIsOpen] = React.useState<boolean>(false);
    const [isEditing, setIsEditing] = React.useState<boolean>(false);
    const [draftText, setDraftText] = React.useState<string>("");
    const [displayPosition, setDisplayPosition] = React.useState<number>(currentIndex);

    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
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
    const currentIndexRef = React.useRef<number>(currentIndex);

    React.useEffect(() => {
      currentIndexRef.current = currentIndex;
    }, [currentIndex]);

    const setMergedRef = React.useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
        }
      },
      [ref]
    );

    const config = SIZE_CONFIG[size] ?? SIZE_CONFIG.md;
    const itemHeight = config.itemHeight;
    const rows: 3 | 5 = visibleItems === 3 ? 3 : 5;
    const halfRows = Math.floor(rows / 2);
    const drumHeight = itemHeight * rows;
    const cylinderRadius = itemHeight * (rows === 5 ? 2.55 : 1.75);
    const angleStep = rows === 5 ? 22 : 34;

    const commitIndex = React.useCallback(
      (nextIdx: number) => {
        const resolvedIdx = infinite
          ? wrapIndex(nextIdx, minIndex, maxIndex)
          : clampNumber(nextIdx, minIndex, maxIndex);
        const nextVal = indexToValue(resolvedIdx);
        if (!isControlled) {
          setInternalValue(nextVal);
        }
        onChange?.(nextVal);
      },
      [infinite, minIndex, maxIndex, indexToValue, isControlled, onChange]
    );

    const startSpringLoop = React.useCallback(() => {
      if (rafRef.current !== null) return;

      let lastTime = performance.now();
      const stiffness = 360;
      const damping = 33;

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
      if (infinite && maxIndex > minIndex) {
        const span = maxIndex - minIndex + 1;
        const currentWrapped = wrapIndex(Math.round(positionRef.current), minIndex, maxIndex);
        let diff = currentIndex - currentWrapped;
        if (diff > span / 2) diff -= span;
        if (diff < -span / 2) diff += span;
        nextTarget = Math.round(positionRef.current) + diff;
      }

      targetRef.current = nextTarget;
      startSpringLoop();
    }, [currentIndex, infinite, minIndex, maxIndex, startSpringLoop]);

    React.useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
        }
      };
    }, []);

    // Close floating drum when clicking outside
    React.useEffect(() => {
      if (!isOpen || mode !== "compact") return;

      const handleOutsidePointerDown = (e: PointerEvent) => {
        if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
          setIsOpen(false);
        }
      };

      document.addEventListener("pointerdown", handleOutsidePointerDown);
      return () => {
        document.removeEventListener("pointerdown", handleOutsidePointerDown);
      };
    }, [isOpen, mode]);

    // Focus input when entering direct edit mode
    React.useEffect(() => {
      if (isEditing && inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }, [isEditing]);

    const stepBy = React.useCallback(
      (delta: number) => {
        if (disabled) return;
        const nextIdx = currentIndexRef.current + delta;
        if (!infinite && (nextIdx < minIndex || nextIdx > maxIndex)) {
          const clamped = clampNumber(nextIdx, minIndex, maxIndex);
          if (clamped === currentIndexRef.current) return;
          commitIndex(clamped);
          return;
        }
        commitIndex(nextIdx);
      },
      [disabled, infinite, minIndex, maxIndex, commitIndex]
    );

    // Non-passive wheel listener on root so hovering the compact slot OR open drum spins smoothly
    React.useEffect(() => {
      const el = rootRef.current;
      if (!el || disabled || isEditing) return;

      const handleWheel = (e: WheelEvent) => {
        e.preventDefault();
        wheelAccumRef.current += e.deltaY;
        const threshold = 24;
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
    }, [disabled, isEditing, stepBy]);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || isEditing || e.button !== 0) return;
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
      const movedPx = Math.abs(e.clientY - dragStartYRef.current);
      if (movedPx >= 4) {
        didDragRef.current = true;
        if (mode === "compact" && !isOpen) {
          setIsOpen(true);
        }
      }

      const now = performance.now();
      const dt = Math.max(1, now - lastDragTimeRef.current);
      const dy = e.clientY - lastDragYRef.current;
      dragVelocityRef.current = (-dy / itemHeight) / (dt / 1000);
      lastDragYRef.current = e.clientY;
      lastDragTimeRef.current = now;

      const totalDeltaIndex = (dragStartYRef.current - e.clientY) / itemHeight;
      let nextPos = dragStartPosRef.current + totalDeltaIndex;

      if (!infinite) {
        if (nextPos < minIndex) {
          nextPos = minIndex - (minIndex - nextPos) * 0.2;
        } else if (nextPos > maxIndex) {
          nextPos = maxIndex + (nextPos - maxIndex) * 0.2;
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
        : clampNumber(dragVelocityRef.current * 0.14, -8, 8);
      const projected = Math.round(positionRef.current + throwItems);
      const resolved = infinite ? projected : clampNumber(projected, minIndex, maxIndex);

      targetRef.current = resolved;
      velocityRef.current = clampNumber(dragVelocityRef.current * 0.36, -22, 22);
      commitIndex(resolved);
      startSpringLoop();

      if (mode === "compact") {
        setIsOpen(false);
      }
    };

    const commitDraftInput = () => {
      const parsed = Number(draftText.trim());
      if (!Number.isNaN(parsed) && draftText.trim() !== "") {
        commitIndex(valueToIndex(parsed));
      }
      setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled || isEditing) return;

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
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        setIsOpen(false);
      } else if (e.key === "Enter" || e.key === " ") {
        if (mode === "compact") {
          e.preventDefault();
          setIsOpen((prev) => !prev);
        }
      } else if (
        allowDirectInput &&
        e.key.length === 1 &&
        /[0-9.-]/.test(e.key) &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        e.preventDefault();
        setIsOpen(false);
        setDraftText(e.key);
        setIsEditing(true);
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
    const drumSlots: number[] = [];
    for (let i = centerSlot - renderRadius; i <= centerSlot + renderRadius; i += 1) {
      drumSlots.push(i);
    }

    const compactSlots: number[] = [centerSlot - 1, centerSlot, centerSlot + 1];

    // Isolated shadcn/ui zinc tokens (no unguarded dark: classes in forced light/dark modes)
    const themeVarsClass =
      theme === "light"
        ? "[--nws-bg:#ffffff] [--nws-border:#e4e4e7] [--nws-border-hover:#d4d4d8] [--nws-pill-bg:#f4f4f5] [--nws-pill-border:#e4e4e7] [--nws-text:#09090b] [--nws-text-muted:#71717a] [--nws-ring:#18181b] [--nws-drum-shadow:0_12px_32px_-8px_rgba(0,0,0,0.14),0_2px_6px_rgba(0,0,0,0.06)]"
        : theme === "dark"
          ? "[--nws-bg:#09090b] [--nws-border:#27272a] [--nws-border-hover:#3f3f46] [--nws-pill-bg:#18181b] [--nws-pill-border:#27272a] [--nws-text:#fafafa] [--nws-text-muted:#a1a1aa] [--nws-ring:#d4d4d8] [--nws-drum-shadow:0_18px_40px_-10px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]"
          : "[--nws-bg:#ffffff] [--nws-border:#e4e4e7] [--nws-border-hover:#d4d4d8] [--nws-pill-bg:#f4f4f5] [--nws-pill-border:#e4e4e7] [--nws-text:#09090b] [--nws-text-muted:#71717a] [--nws-ring:#18181b] [--nws-drum-shadow:0_12px_32px_-8px_rgba(0,0,0,0.14),0_2px_6px_rgba(0,0,0,0.06)] dark:[--nws-bg:#09090b] dark:[--nws-border:#27272a] dark:[--nws-border-hover:#3f3f46] dark:[--nws-pill-bg:#18181b] dark:[--nws-pill-border:#27272a] dark:[--nws-text:#fafafa] dark:[--nws-text-muted:#a1a1aa] dark:[--nws-ring:#d4d4d8] dark:[--nws-drum-shadow:0_18px_40px_-10px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]";

    const renderDualLayerDrum = (heightPx: number, isFloating: boolean) => (
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        style={{
          height: heightPx,
          perspective: "600px",
        }}
        className="relative w-full overflow-hidden cursor-ns-resize touch-none"
      >
        {/* Layer 1: 3D Cylindrical Muted Wheel Track */}
        <div
          className="relative h-full w-full"
          style={{
            transformStyle: "preserve-3d",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.5) 16%, black 38%, black 62%, rgba(0,0,0,0.5) 84%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.5) 16%, black 38%, black 62%, rgba(0,0,0,0.5) 84%, transparent 100%)",
          }}
        >
          {drumSlots.map((slotIdx) => {
            const isOutOfBounds = !infinite && (slotIdx < minIndex || slotIdx > maxIndex);
            if (isOutOfBounds) return null;

            const offset = slotIdx - displayPosition;
            const absOffset = Math.abs(offset);
            if (absOffset > halfRows + 1.1) return null;

            const angleDeg = prefersReducedMotion
              ? 0
              : clampNumber(-offset * angleStep, -80, 80);
            const angleRad = (angleDeg * Math.PI) / 180;
            const translateY = prefersReducedMotion
              ? offset * itemHeight
              : -Math.sin(angleRad) * cylinderRadius;
            const translateZ = prefersReducedMotion
              ? 0
              : (Math.cos(angleRad) - 1) * cylinderRadius;
            const opacity = Math.max(0, 1 - absOffset * (rows === 5 ? 0.28 : 0.48));
            const slotValue = indexToValue(slotIdx);

            return (
              <button
                key={slotIdx}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!disabled && !didDragRef.current) {
                    if (slotIdx !== currentIndex) {
                      commitIndex(slotIdx);
                    }
                    if (isFloating) {
                      setIsOpen(false);
                    }
                  }
                }}
                style={{
                  height: itemHeight,
                  top: `calc(50% - ${itemHeight / 2}px)`,
                  transform: `translate3d(0, ${translateY.toFixed(2)}px, ${translateZ.toFixed(2)}px) rotateX(${angleDeg.toFixed(2)}deg)`,
                  backfaceVisibility: "hidden",
                  opacity: Number(opacity.toFixed(3)),
                }}
                className={cn(
                  "absolute inset-x-0 flex items-center justify-center px-3 tabular-nums leading-none tracking-[-0.02em] font-normal text-[var(--nws-text-muted)] outline-none",
                  config.fontSize
                )}
              >
                {formatNumber(slotValue)}
              </button>
            );
          })}
        </div>

        {/* Layer 2: Crisp Center Highlight Window (iOS / shadcn dual-layer clip) */}
        <div
          aria-hidden="true"
          style={{
            top: `calc(50% - ${itemHeight / 2}px)`,
            height: itemHeight,
          }}
          className={cn(
            "pointer-events-none absolute inset-x-1.5 overflow-hidden border border-[var(--nws-pill-border)] bg-[var(--nws-pill-bg)]",
            config.pillRadius
          )}
        >
          {drumSlots.map((slotIdx) => {
            const isOutOfBounds = !infinite && (slotIdx < minIndex || slotIdx > maxIndex);
            if (isOutOfBounds) return null;

            const offset = slotIdx - displayPosition;
            if (Math.abs(offset) > 1.35) return null;

            const slotValue = indexToValue(slotIdx);

            return (
              <div
                key={`hi-${slotIdx}`}
                style={{
                  height: itemHeight,
                  transform: `translate3d(0, ${(offset * itemHeight).toFixed(2)}px, 0)`,
                }}
                className={cn(
                  "absolute inset-x-0 top-0 flex items-center justify-center px-1.5 tabular-nums leading-none tracking-[-0.02em] font-medium text-[var(--nws-text)]",
                  config.fontSize
                )}
              >
                {formatNumber(slotValue)}
              </div>
            );
          })}
        </div>
      </div>
    );

    if (mode === "expanded") {
      return (
        <div
          ref={setMergedRef}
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
            boxShadow: "var(--nws-drum-shadow)",
            ...style,
          }}
          className={cn(
            "relative inline-flex select-none flex-col font-sans outline-none",
            "border border-[var(--nws-border)] bg-[var(--nws-bg)] py-1",
            "focus-visible:ring-2 focus-visible:ring-[var(--nws-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
            config.minWidth,
            config.drumRadius,
            themeVarsClass,
            disabled && "pointer-events-none opacity-50",
            className
          )}
          {...rest}
        >
          {renderDualLayerDrum(drumHeight, false)}
        </div>
      );
    }

    return (
      <div
        ref={setMergedRef}
        id={`nws-${safeId}`}
        role="spinbutton"
        tabIndex={disabled || isEditing ? -1 : 0}
        aria-label={ariaLabel}
        aria-valuemin={safeMin}
        aria-valuemax={safeMax}
        aria-valuenow={currentValue}
        aria-expanded={isOpen}
        aria-disabled={disabled}
        onKeyDown={handleKeyDown}
        style={{
          height: itemHeight,
          ...style,
        }}
        className={cn(
          "relative inline-flex select-none items-center justify-center font-sans outline-none",
          "border border-[var(--nws-border)] bg-[var(--nws-bg)] hover:border-[var(--nws-border-hover)]",
          "focus-visible:ring-2 focus-visible:ring-[var(--nws-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
          config.minWidth,
          config.radius,
          themeVarsClass,
          disabled && "pointer-events-none opacity-50",
          className
        )}
        {...rest}
      >
        {/* Compact Inline 3D Rolling Viewport (exact Controls-slot footprint) */}
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            onBlur={commitDraftInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitDraftInput();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setIsEditing(false);
              }
            }}
            className={cn(
              "h-full w-full bg-transparent px-3 text-center tabular-nums font-medium text-[var(--nws-text)] outline-none",
              config.fontSize
            )}
          />
        ) : (
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onClick={() => {
              if (!disabled && !didDragRef.current) {
                setIsOpen((prev) => !prev);
              }
            }}
            onDoubleClick={(e) => {
              if (!allowDirectInput || disabled) return;
              e.stopPropagation();
              setIsOpen(false);
              setDraftText(String(currentValue));
              setIsEditing(true);
            }}
            style={{
              height: itemHeight,
              perspective: "320px",
              maskImage:
                "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)",
            }}
            className="relative flex w-full items-center justify-center overflow-hidden px-3 cursor-ns-resize touch-none"
          >
            {compactSlots.map((slotIdx) => {
              const isOutOfBounds = !infinite && (slotIdx < minIndex || slotIdx > maxIndex);
              if (isOutOfBounds) return null;

              const offset = slotIdx - displayPosition;
              const absOffset = Math.abs(offset);
              if (absOffset > 1.15) return null;

              const angleDeg = prefersReducedMotion
                ? 0
                : clampNumber(-offset * 52, -75, 75);
              const translateY = offset * (itemHeight * 0.78);
              const opacity = Math.max(0, 1 - absOffset * 0.92);
              const slotValue = indexToValue(slotIdx);

              return (
                <span
                  key={`c-${slotIdx}`}
                  style={{
                    height: itemHeight,
                    transform: `translate3d(0, ${translateY.toFixed(2)}px, 0) rotateX(${angleDeg.toFixed(2)}deg)`,
                    opacity: Number(opacity.toFixed(3)),
                  }}
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center tabular-nums leading-none tracking-[-0.02em] font-medium text-[var(--nws-text)]",
                    config.fontSize
                  )}
                >
                  {formatNumber(slotValue)}
                </span>
              );
            })}
          </div>
        )}

        {/* Zero-Layout-Shift Floating 3D WheelPicker Drum Overlay */}
        <AnimatePresence>
          {isOpen && !isEditing && (
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scaleY: 0.72, scaleX: 0.96 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scaleY: 1, scaleX: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scaleY: 0.76, scaleX: 0.97 }}
              transition={{ type: "spring", stiffness: 480, damping: 34, mass: 0.65 }}
              style={{
                boxShadow: "var(--nws-drum-shadow)",
                top: `calc(50% - ${(drumHeight + 8) / 2}px)`,
              }}
              className={cn(
                "absolute inset-x-[-4px] z-50 border border-[var(--nws-border)] bg-[var(--nws-bg)] py-1",
                config.drumRadius
              )}
            >
              {renderDualLayerDrum(drumHeight, true)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

NumberWheelSwitch.displayName = "NumberWheelSwitch";

export { NumberWheelSwitch, NumberWheelSwitch as component, NumberWheelSwitch as Component };
export default NumberWheelSwitch;
