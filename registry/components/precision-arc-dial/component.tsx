"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export interface PrecisionArcDialProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  /** Controlled numeric value */
  value?: number;
  /** Initial value for uncontrolled usage */
  defaultValue?: number;
  /** Callback fired whenever the dial value changes */
  onChange?: (value: number) => void;
  /** Minimum dial value */
  min?: number;
  /** Maximum dial value */
  max?: number;
  /** Step increment per detent */
  step?: number;
  /** Optional unit suffix displayed next to the readout (e.g. "%", "°", "dB") */
  unit?: string;
  /** Horizontal drag pixels required per step (lower = faster scrub) */
  sensitivity?: number;
  /** Enable subtle synthesized mechanical detent click on user interaction */
  soundEnabled?: boolean;
  /** Disable pointer, wheel, and keyboard interaction */
  disabled?: boolean;
  /** Accessible label for screen readers */
  ariaLabel?: string;
}

const VIEWBOX_WIDTH = 576;
const VIEWBOX_HEIGHT = 214;
const ARC_CX = 288;
const ARC_CY = 302;
const R_OUTER = 193;
const R_INNER = 148;
const TOTAL_TICKS = 80;
const DEG_PER_TICK = 360 / TOTAL_TICKS; // 4.5 deg per detent

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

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

interface OdometerDigitProps {
  digit: number;
  reducedMotion: boolean;
}

function OdometerDigit({ digit, reducedMotion }: OdometerDigitProps) {
  const springY = useSpring(-digit, {
    stiffness: 320,
    damping: 32,
    mass: 0.7,
  });

  useEffect(() => {
    if (reducedMotion) {
      springY.jump(-digit);
    } else {
      springY.set(-digit);
    }
  }, [digit, reducedMotion, springY]);

  const [offsetEm, setOffsetEm] = useState(-digit);

  useEffect(() => {
    const unsubscribe = springY.on("change", (latest) => {
      setOffsetEm(latest);
    });
    return unsubscribe;
  }, [springY]);

  return (
    <span
      className="relative inline-block h-[1.15em] w-[0.62em] overflow-hidden align-top"
      aria-hidden="true"
    >
      <span
        className="flex flex-col items-center will-change-transform"
        style={{
          transform: `translate3d(0, ${offsetEm * 1.15}em, 0)`,
        }}
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="flex h-[1.15em] w-full items-center justify-center leading-none"
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

interface OdometerReadoutProps {
  value: number;
  step: number;
  unit?: string;
  reducedMotion: boolean;
}

function OdometerReadout({
  value,
  step,
  unit,
  reducedMotion,
}: OdometerReadoutProps) {
  const decimals = (step.toString().split(".")[1] || "").length;
  const formatted =
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString();
  const chars = formatted.split("");

  return (
    <div
      className="pointer-events-none select-none flex items-baseline justify-center font-sans font-normal tracking-[-0.02em] text-white tabular-nums"
      style={{
        fontSize: "clamp(1.35rem, 6.7cqw, 2.45rem)",
        lineHeight: 1,
        maskImage:
          "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.92) 20%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.92) 80%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.92) 20%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.92) 80%, transparent 100%)",
      }}
      aria-live="off"
    >
      {chars.map((char, idx) => {
        const parsed = Number(char);
        const isDigit = char >= "0" && char <= "9" && !Number.isNaN(parsed);
        const placeKey = `place-${chars.length - idx}`;
        if (!isDigit) {
          return (
            <span
              key={placeKey}
              className="inline-flex h-[1.15em] items-center justify-center px-[0.04em] leading-none"
              aria-hidden="true"
            >
              {char}
            </span>
          );
        }
        return (
          <OdometerDigit
            key={placeKey}
            digit={parsed}
            reducedMotion={reducedMotion}
          />
        );
      })}
      {unit ? (
        <span
          className="ml-[0.12em] inline-flex h-[1.15em] items-center justify-center text-[0.58em] font-normal text-zinc-400 leading-none"
          aria-hidden="true"
        >
          {unit}
        </span>
      ) : null}
    </div>
  );
}

export const PrecisionArcDial = React.forwardRef<
  HTMLDivElement,
  PrecisionArcDialProps
>(function PrecisionArcDial(
  {
    value: controlledValue,
    defaultValue = 49,
    onChange,
    min = 0,
    max = 100,
    step = 1,
    unit = "",
    sensitivity = 8,
    soundEnabled = true,
    disabled = false,
    ariaLabel = "Precision arc dial",
    className,
    style,
    ...rest
  },
  forwardedRef
) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");

  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const safeSensitivity = Number.isFinite(sensitivity)
    ? clamp(sensitivity, 3, 24)
    : 8;

  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = useState<number>(() =>
    snapToStep(defaultValue, safeMin, safeMax, safeStep)
  );

  const currentValue = isControlled
    ? snapToStep(controlledValue, safeMin, safeMax, safeStep)
    : snapToStep(internalValue, safeMin, safeMax, safeStep);

  useEffect(() => {
    if (!isControlled) {
      setInternalValue((prev) => snapToStep(prev, safeMin, safeMax, safeStep));
    }
  }, [isControlled, safeMin, safeMax, safeStep]);

  const targetAngle = ((currentValue - safeMin) / safeStep) * DEG_PER_TICK;
  const springAngle = useSpring(targetAngle, {
    stiffness: 280,
    damping: 30,
    mass: 0.75,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const ticksGroupRef = useRef<SVGGElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startValue: currentValue,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
  });
  const inertiaRafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastSoundValueRef = useRef<number>(currentValue);
  const currentValueRef = useRef<number>(currentValue);
  currentValueRef.current = currentValue;

  const ticks = useMemo(() => {
    const list: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      idx: number;
    }> = [];
    for (let i = 0; i < TOTAL_TICKS; i++) {
      const deg = i * DEG_PER_TICK;
      const rad = (deg * Math.PI) / 180;
      const sin = Math.sin(rad);
      const cos = Math.cos(rad);
      list.push({
        idx: i,
        x1: Number((ARC_CX + R_INNER * sin).toFixed(2)),
        y1: Number((ARC_CY - R_INNER * cos).toFixed(2)),
        x2: Number((ARC_CX + R_OUTER * sin).toFixed(2)),
        y2: Number((ARC_CY - R_OUTER * cos).toFixed(2)),
      });
    }
    return list;
  }, []);

  const playDetentClick = useCallback(() => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.016);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.02);
    } catch {
      // Ignore audio restrictions silently
    }
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (inertiaRafRef.current !== null) {
        cancelAnimationFrame(inertiaRafRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!dragStateRef.current.active) {
      if (prefersReducedMotion) {
        springAngle.jump(targetAngle);
      } else {
        springAngle.set(targetAngle);
      }
    }
  }, [targetAngle, prefersReducedMotion, springAngle]);

  useEffect(() => {
    const applyTransform = (deg: number) => {
      if (ticksGroupRef.current) {
        ticksGroupRef.current.setAttribute(
          "transform",
          `rotate(${deg.toFixed(3)} ${ARC_CX} ${ARC_CY})`
        );
      }
    };
    applyTransform(springAngle.get());
    return springAngle.on("change", applyTransform);
  }, [springAngle]);

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current !== null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  }, []);

  const commitValue = useCallback(
    (nextRaw: number, triggerSound: boolean) => {
      const snapped = snapToStep(nextRaw, safeMin, safeMax, safeStep);
      if (triggerSound && snapped !== lastSoundValueRef.current) {
        lastSoundValueRef.current = snapped;
        playDetentClick();
      }
      if (!isControlled) {
        setInternalValue(snapped);
      }
      if (snapped !== currentValueRef.current) {
        currentValueRef.current = snapped;
        onChange?.(snapped);
      }
      return snapped;
    },
    [safeMin, safeMax, safeStep, isControlled, onChange, playDetentClick]
  );

  // Native non-passive wheel listener for smooth scrubbing without page scroll
  useEffect(() => {
    const el = containerRef.current;
    if (!el || disabled) return;

    const onWheelNative = (e: WheelEvent) => {
      const primaryDelta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : -e.deltaY;
      if (Math.abs(primaryDelta) < 1) return;
      e.preventDefault();
      stopInertia();
      const direction = primaryDelta > 0 ? 1 : -1;
      const steps = Math.max(
        1,
        Math.min(4, Math.round(Math.abs(primaryDelta) / 40))
      );
      commitValue(currentValueRef.current + direction * steps * safeStep, true);
    };

    el.addEventListener("wheel", onWheelNative, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheelNative);
    };
  }, [disabled, safeStep, stopInertia, commitValue]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      stopInertia();
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startX: e.clientX,
        startValue: currentValueRef.current,
        lastX: e.clientX,
        lastTime: performance.now(),
        velocity: 0,
      };
    },
    [disabled, stopInertia]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId || disabled) return;

      const now = performance.now();
      const dt = Math.max(now - drag.lastTime, 1);
      const dxFrame = e.clientX - drag.lastX;
      const instantVel = dxFrame / safeSensitivity / dt;
      drag.velocity = drag.velocity * 0.65 + instantVel * 0.35;
      drag.lastX = e.clientX;
      drag.lastTime = now;

      const totalDx = e.clientX - drag.startX;
      const rawSteps = totalDx / safeSensitivity;
      const rawValue = drag.startValue + rawSteps * safeStep;

      let visualValue = rawValue;
      if (rawValue < safeMin) {
        visualValue =
          safeMin -
          Math.tanh((safeMin - rawValue) / (safeStep * 12)) * safeStep * 2.2;
      } else if (rawValue > safeMax) {
        visualValue =
          safeMax +
          Math.tanh((rawValue - safeMax) / (safeStep * 12)) * safeStep * 2.2;
      }

      const visualAngle = ((visualValue - safeMin) / safeStep) * DEG_PER_TICK;
      if (prefersReducedMotion) {
        springAngle.jump(visualAngle);
      } else {
        springAngle.set(visualAngle);
      }

      commitValue(rawValue, true);
    },
    [
      disabled,
      safeSensitivity,
      safeStep,
      safeMin,
      safeMax,
      prefersReducedMotion,
      springAngle,
      commitValue,
    ]
  );

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      drag.active = false;
      setIsDragging(false);
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }

      const initialVel = drag.velocity;
      const totalDx = e.clientX - drag.startX;
      let floatVal = clamp(
        drag.startValue + (totalDx / safeSensitivity) * safeStep,
        safeMin,
        safeMax
      );

      if (!prefersReducedMotion && Math.abs(initialVel) > 0.015) {
        let vel = clamp(initialVel, -0.35, 0.35);
        let prevTime = performance.now();

        const tickInertia = (now: number) => {
          const dt = Math.min(now - prevTime, 32);
          prevTime = now;

          floatVal += vel * dt * safeStep;
          vel *= Math.pow(0.92, dt / 16.67);

          if (floatVal <= safeMin || floatVal >= safeMax) {
            floatVal = clamp(floatVal, safeMin, safeMax);
            vel = 0;
          }

          const snapped = commitValue(floatVal, true);
          const nextAngle = ((floatVal - safeMin) / safeStep) * DEG_PER_TICK;
          springAngle.set(nextAngle);

          if (Math.abs(vel) > 0.0025) {
            inertiaRafRef.current = requestAnimationFrame(tickInertia);
          } else {
            inertiaRafRef.current = null;
            const settledAngle =
              ((snapped - safeMin) / safeStep) * DEG_PER_TICK;
            springAngle.set(settledAngle);
          }
        };

        inertiaRafRef.current = requestAnimationFrame(tickInertia);
      } else {
        const snapped = commitValue(floatVal, false);
        const settledAngle = ((snapped - safeMin) / safeStep) * DEG_PER_TICK;
        if (prefersReducedMotion) {
          springAngle.jump(settledAngle);
        } else {
          springAngle.set(settledAngle);
        }
      }
    },
    [
      safeSensitivity,
      safeStep,
      safeMin,
      safeMax,
      prefersReducedMotion,
      commitValue,
      springAngle,
    ]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const multiplier = e.shiftKey ? 10 : 1;
      let nextVal: number | null = null;

      switch (e.key) {
        case "ArrowRight":
        case "ArrowUp":
          nextVal = currentValueRef.current + safeStep * multiplier;
          break;
        case "ArrowLeft":
        case "ArrowDown":
          nextVal = currentValueRef.current - safeStep * multiplier;
          break;
        case "PageUp":
          nextVal = currentValueRef.current + safeStep * 10;
          break;
        case "PageDown":
          nextVal = currentValueRef.current - safeStep * 10;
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
      stopInertia();
      commitValue(nextVal, true);
    },
    [disabled, safeStep, safeMin, safeMax, stopInertia, commitValue]
  );

  const ticksMaskId = `dial-ticks-mask-${uid}`;
  const spectrumGradId = `dial-spectrum-grad-${uid}`;
  const bottomFadeId = `dial-bottom-fade-${uid}`;
  const innerShadeId = `dial-inner-shade-${uid}`;
  const needleGradId = `dial-needle-grad-${uid}`;

  return (
    <motion.div
      ref={setMergedRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={safeMin}
      aria-valuemax={safeMax}
      aria-valuenow={currentValue}
      aria-valuetext={unit ? `${currentValue}${unit}` : `${currentValue}`}
      aria-disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full max-w-[576px] aspect-[576/214] overflow-hidden rounded-[36px] bg-black select-none touch-none outline-none",
        "shadow-[0_26px_52px_-14px_rgba(0,0,0,0.34),0_10px_22px_-8px_rgba(0,0,0,0.22)]",
        "dark:ring-1 dark:ring-white/[0.1] dark:shadow-[0_24px_48px_-12px_rgba(0,0,0,0.75)]",
        "focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950",
        disabled
          ? "opacity-50 cursor-not-allowed"
          : isDragging
          ? "cursor-grabbing"
          : "cursor-grab",
        className
      )}
      style={{
        containerType: "inline-size",
        ...style,
      }}
      {...rest}
    >
      {/* Top Centered Odometer Readout */}
      <div className="pointer-events-none absolute inset-x-0 top-[10.5%] z-20 flex justify-center">
        <OdometerReadout
          value={currentValue}
          step={safeStep}
          unit={unit}
          reducedMotion={prefersReducedMotion}
        />
      </div>

      {/* Rotary Arc Tick Ring + Center Needle */}
      <svg
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        className="pointer-events-none block h-full w-full"
        aria-hidden="true"
      >
        <defs>
          {/* Stationary cool-indigo -> neutral-silver -> warm-gold spectrum */}
          <linearGradient
            id={spectrumGradId}
            x1="82"
            y1="0"
            x2="494"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#5869C0" stopOpacity="0.65" />
            <stop offset="16%" stopColor="#7280B5" stopOpacity="0.92" />
            <stop offset="34%" stopColor="#8F96AD" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#D6D8DE" stopOpacity="1" />
            <stop offset="66%" stopColor="#BEB69B" stopOpacity="0.95" />
            <stop offset="84%" stopColor="#B8A36E" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#9C844B" stopOpacity="0.65" />
          </linearGradient>

          {/* Rotating 80-tick radial mask */}
          <mask id={ticksMaskId}>
            <rect width={VIEWBOX_WIDTH} height={VIEWBOX_HEIGHT} fill="#000000" />
            <g ref={ticksGroupRef}>
              {ticks.map((t) => (
                <line
                  key={t.idx}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke="#ffffff"
                  strokeWidth="2.35"
                  strokeLinecap="round"
                />
              ))}
            </g>
          </mask>

          {/* Subtle radial inner-arc softening */}
          <radialGradient
            id={innerShadeId}
            cx={ARC_CX}
            cy={ARC_CY}
            r={R_OUTER}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#000000" stopOpacity="1" />
            <stop offset="72%" stopColor="#000000" stopOpacity="0.85" />
            <stop offset="82%" stopColor="#000000" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          {/* Smooth bottom bezel vignette fade */}
          <linearGradient
            id={bottomFadeId}
            x1="0"
            y1="146"
            x2="0"
            y2={VIEWBOX_HEIGHT}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#000000" stopOpacity="0" />
            <stop offset="52%" stopColor="#000000" stopOpacity="0.34" />
            <stop offset="84%" stopColor="#000000" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#000000" stopOpacity="1" />
          </linearGradient>

          {/* Center white indicator needle vertical fade */}
          <linearGradient
            id={needleGradId}
            x1="0"
            y1="86"
            x2="0"
            y2={VIEWBOX_HEIGHT}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="62%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="84%" stopColor="#E4E4E7" stopOpacity="0.52" />
            <stop offset="96%" stopColor="#A1A1AA" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Spectrum-colored rotating ticks */}
        <rect
          x="0"
          y="0"
          width={VIEWBOX_WIDTH}
          height={VIEWBOX_HEIGHT}
          fill={`url(#${spectrumGradId})`}
          mask={`url(#${ticksMaskId})`}
        />

        {/* Inner arc depth softening */}
        <circle
          cx={ARC_CX}
          cy={ARC_CY}
          r={R_OUTER}
          fill={`url(#${innerShadeId})`}
        />

        {/* Bottom bezel fade over the lower arc flanks */}
        <rect
          x="0"
          y="146"
          width={VIEWBOX_WIDTH}
          height={VIEWBOX_HEIGHT - 146}
          fill={`url(#${bottomFadeId})`}
        />

        {/* Stationary Center Indicator Needle */}
        <rect
          x={ARC_CX - 3}
          y="86"
          width="6"
          height={VIEWBOX_HEIGHT - 86}
          rx="3"
          fill={`url(#${needleGradId})`}
        />
      </svg>
    </motion.div>
  );
});

PrecisionArcDial.displayName = "PrecisionArcDial";

export { PrecisionArcDial as component, PrecisionArcDial as Component };
export default PrecisionArcDial;