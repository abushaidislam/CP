"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type WeatherMode = "sun" | "snow" | "rain" | "night";

export type WeatherModeToggleSize = "sm" | "md" | "lg";

export interface WeatherModeToggleProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /** Controlled active weather mode. */
  value?: WeatherMode;
  /** Initial weather mode for uncontrolled usage. Defaults to "snow". */
  defaultValue?: WeatherMode;
  /** Callback fired when the active weather mode changes. */
  onValueChange?: (mode: WeatherMode) => void;
  /** Proportional scale preset preserving exact 1:1 pill-to-lens geometry. */
  size?: WeatherModeToggleSize;
  /** Disables user interaction. */
  disabled?: boolean;
  /** Accessible label for the weather mode radio group. */
  ariaLabel?: string;
}

interface WeatherOption {
  id: WeatherMode;
  label: string;
}

const WEATHER_OPTIONS: readonly WeatherOption[] = [
  { id: "sun", label: "Sunny" },
  { id: "snow", label: "Snowy" },
  { id: "rain", label: "Rainy" },
  { id: "night", label: "Clear Night" },
] as const;

const SIZE_CONFIG: Record<
  WeatherModeToggleSize,
  {
    track: string;
    slot: string;
    lensInset: string;
    icon: string;
  }
> = {
  sm: {
    track: "h-[60px] p-[6px] gap-[2px]",
    slot: "w-[50px] h-[48px]",
    lensInset: "inset-[0px]",
    icon: "w-[18px] h-[18px]",
  },
  md: {
    track: "h-[80px] p-[8px] gap-[2px]",
    slot: "w-[66px] h-[64px]",
    lensInset: "inset-y-[0px] inset-x-[1px]",
    icon: "w-[24px] h-[24px]",
  },
  lg: {
    track: "h-[100px] p-[10px] gap-[3px]",
    slot: "w-[82px] h-[80px]",
    lensInset: "inset-y-[0px] inset-x-[1px]",
    icon: "w-[30px] h-[30px]",
  },
};

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.05}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="3.6" />
      <line x1="12" y1="2.75" x2="12" y2="5.1" />
      <line x1="12" y1="18.9" x2="12" y2="21.25" />
      <line x1="2.75" y1="12" x2="5.1" y2="12" />
      <line x1="18.9" y1="12" x2="21.25" y2="12" />
      <line x1="5.46" y1="5.46" x2="7.12" y2="7.12" />
      <line x1="16.88" y1="16.88" x2="18.54" y2="18.54" />
      <line x1="18.54" y1="5.46" x2="16.88" y2="7.12" />
      <line x1="7.12" y1="16.88" x2="5.46" y2="18.54" />
    </svg>
  );
}

function SnowflakeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Vertical axis */}
      <line x1="12" y1="2.5" x2="12" y2="21.5" />
      <polyline points="9.6 5.1 12 7.3 14.4 5.1" />
      <polyline points="9.6 18.9 12 16.7 14.4 18.9" />
      {/* Upper-left to lower-right axis (60 deg) */}
      <line x1="3.77" y1="7.25" x2="20.23" y2="16.75" />
      <polyline points="4.85 10.65 7.95 9.65 7.25 6.45" />
      <polyline points="19.15 13.35 16.05 14.35 16.75 17.55" />
      {/* Lower-left to upper-right axis (120 deg) */}
      <line x1="3.77" y1="16.75" x2="20.23" y2="7.25" />
      <polyline points="7.25 17.55 7.95 14.35 4.85 13.35" />
      <polyline points="16.75 6.45 16.05 9.65 19.15 10.65" />
    </svg>
  );
}

function RainCloudIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.4 14.6H17.8a3.35 3.35 0 0 0 .55-6.65A4.9 4.9 0 0 0 8.9 6.6a3.9 3.9 0 0 0-2.5 8Z" />
      {/* Top row of 3 slanted droplets */}
      <line x1="8.1" y1="17.2" x2="7.2" y2="18.7" />
      <line x1="12.2" y1="17.2" x2="11.3" y2="18.7" />
      <line x1="16.3" y1="17.2" x2="15.4" y2="18.7" />
      {/* Bottom row of 2 staggered droplets */}
      <line x1="9.9" y1="19.8" x2="9.0" y2="21.3" />
      <line x1="14.0" y1="19.8" x2="13.1" y2="21.3" />
    </svg>
  );
}

function NightMoonIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.8 14.7A7.35 7.35 0 1 1 9.5 4.4a5.75 5.75 0 0 0 10.3 10.3Z" />
      <path
        d="M16.4 4.5l.65 1.85 1.85.65-1.85.65-.65 1.85-.65-1.85-1.85-.65 1.85-.65.65-1.85Z"
        strokeWidth={1.6}
      />
    </svg>
  );
}

function renderWeatherIcon(mode: WeatherMode, className: string) {
  switch (mode) {
    case "sun":
      return <SunIcon className={className} />;
    case "snow":
      return <SnowflakeIcon className={className} />;
    case "rain":
      return <RainCloudIcon className={className} />;
    case "night":
      return <NightMoonIcon className={className} />;
  }
}

export const WeatherModeToggle = React.forwardRef<
  HTMLDivElement,
  WeatherModeToggleProps
>(function WeatherModeToggle(
  {
    value,
    defaultValue = "snow",
    onValueChange,
    size = "md",
    disabled = false,
    ariaLabel = "Weather mode selector",
    className,
    ...props
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = React.useId();
  const instanceId = rawId.replace(/:/g, "");
  const isControlled = value !== undefined;

  const [internalValue, setInternalValue] = React.useState<WeatherMode>(defaultValue);

  React.useEffect(() => {
    if (!isControlled) {
      setInternalValue(defaultValue);
    }
  }, [defaultValue, isControlled]);

  const activeMode = isControlled ? value : internalValue;
  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const sizing = SIZE_CONFIG[size];

  const selectMode = React.useCallback(
    (nextMode: WeatherMode) => {
      if (disabled) return;
      if (!isControlled) {
        setInternalValue(nextMode);
      }
      onValueChange?.(nextMode);
    },
    [disabled, isControlled, onValueChange]
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const currentIndex = WEATHER_OPTIONS.findIndex((opt) => opt.id === activeMode);
    if (currentIndex === -1) return;

    let nextIndex: number | null = null;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % WEATHER_OPTIONS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + WEATHER_OPTIONS.length) % WEATHER_OPTIONS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = WEATHER_OPTIONS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetOption = WEATHER_OPTIONS[nextIndex];
      selectMode(targetOption.id);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative inline-flex items-center rounded-full select-none",
        "bg-[linear-gradient(180deg,#F5F5F6_0%,#ECECED_52%,#F2F2F3_100%)]",
        "border border-[#FFFFFF]/95",
        "shadow-[0_14px_30px_-8px_rgba(0,0,0,0.11),0_4px_10px_-2px_rgba(0,0,0,0.06),inset_0_1.5px_1px_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(0,0,0,0.03)]",
        sizing.track,
        disabled && "opacity-60 cursor-not-allowed",
        className
      )}
      {...props}
    >
      {WEATHER_OPTIONS.map((option, index) => {
        const isSelected = activeMode === option.id;

        return (
          <button
            key={option.id}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={option.label}
            tabIndex={isSelected ? 0 : -1}
            disabled={disabled}
            onClick={() => selectMode(option.id)}
            className={cn(
              "group relative flex items-center justify-center rounded-full outline-none",
              "focus-visible:ring-2 focus-visible:ring-[#8D96A5] focus-visible:ring-offset-1 focus-visible:ring-offset-[#ECECED]",
              sizing.slot,
              disabled ? "cursor-not-allowed" : "cursor-pointer"
            )}
          >
            {isSelected && (
              <motion.span
                layoutId={`weather-lens-${instanceId}`}
                aria-hidden="true"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                        mass: 0.85,
                      }
                }
                className={cn(
                  "pointer-events-none absolute rounded-full",
                  sizing.lensInset,
                  // Outer machined frosted glass bevel ring with cool ice-tinted top highlight
                  "bg-[linear-gradient(180deg,#C5CCD6_0%,#DFE3E8_42%,#E8EAEF_76%,#DADCE0_100%)]",
                  "border border-[#B0B7C0]/70",
                  "shadow-[0_8px_18px_-4px_rgba(0,0,0,0.18),0_3px_6px_-1px_rgba(0,0,0,0.10),0_-1px_2px_rgba(250,251,255,0.9),inset_0_1.5px_2px_rgba(248,250,255,0.85),inset_0_-1.5px_2px_rgba(145,152,162,0.35)]"
                )}
              >
                {/* Inner recessed optical lens disc */}
                <span
                  className={cn(
                    "absolute inset-[4px] rounded-full",
                    "bg-[radial-gradient(circle_at_50%_24%,#DBDCE0_0%,#D2D3D7_64%,#D8D9DD_100%)]",
                    "border border-[#FFFFFF]/75",
                    "shadow-[inset_0_2px_5px_rgba(120,126,138,0.16),inset_0_-1px_2px_rgba(255,255,255,0.75)]"
                  )}
                />
              </motion.span>
            )}

            <motion.span
              whileTap={disabled || prefersReducedMotion ? undefined : { scale: 0.94 }}
              transition={{ duration: 0.12 }}
              className={cn(
                "relative z-10 flex items-center justify-center text-[#09090B] transition-transform duration-150",
                !disabled && !isSelected && "group-hover:scale-[1.06]"
              )}
            >
              {renderWeatherIcon(option.id, sizing.icon)}
            </motion.span>
          </button>
        );
      })}
    </div>
  );
});

WeatherModeToggle.displayName = "WeatherModeToggle";

export { WeatherModeToggle as component, WeatherModeToggle as Component };
export default WeatherModeToggle;