"use client";

import React, { useCallback, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type WeatherModeId = "sun" | "snow" | "rain" | "night";
export type WeatherModePillSize = "sm" | "md" | "lg";
export type WeatherModePillTheme = "auto" | "light" | "dark";

export interface WeatherModeItem {
  id: string;
  label: string;
  /** Subtle atmospheric top-rim specular tint in light mode */
  lightTint?: string;
  /** Subtle atmospheric top-rim specular tint in dark mode */
  darkTint?: string;
  /** Optional custom icon renderer for reusing the pill with any icon set */
  icon?: (props: { isActive: boolean; className?: string }) => React.ReactNode;
}

export interface WeatherModePillProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /** Controlled active mode ID */
  value?: string;
  /** Initial active mode ID when uncontrolled */
  defaultValue?: string;
  /** Callback fired when the active mode changes */
  onValueChange?: (value: string) => void;
  /** Custom mode items (defaults to Sun, Snow, Rain, Night) */
  items?: WeatherModeItem[];
  /** Visual size preset */
  size?: WeatherModePillSize;
  /** Color theme mode ("auto" follows system/app dark class) */
  theme?: WeatherModePillTheme;
  /** Enables the subtle atmospheric top-rim specular tint on the active puck */
  tintedRim?: boolean;
  /** Disables all interactions */
  disabled?: boolean;
  /** Accessible radiogroup label */
  ariaLabel?: string;
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 2.8v2.2" />
      <path d="M12 19v2.2" />
      <path d="M2.8 12H5" />
      <path d="M19 12h2.2" />
      <path d="M5.5 5.5l1.55 1.55" />
      <path d="M16.95 16.95l1.55 1.55" />
      <path d="M5.5 18.5l1.55-1.55" />
      <path d="M16.95 7.05l1.55-1.55" />
    </svg>
  );
}

function SnowflakeIcon({ className }: { className?: string }) {
  const arm = (
    <>
      <path d="M12 3v18" />
      <path d="M9.7 5.2 12 7.45 14.3 5.2" />
      <path d="M9.7 18.8 12 16.55 14.3 18.8" />
    </>
  );

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <g>{arm}</g>
      <g transform="rotate(60 12 12)">{arm}</g>
      <g transform="rotate(120 12 12)">{arm}</g>
    </svg>
  );
}

function RainCloudIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6.4 14.7h11.3a3.3 3.3 0 0 0 .35-6.58 5.15 5.15 0 0 0-9.95-1.45 3.65 3.65 0 0 0-1.7 8.03Z" />
      <path d="M7.8 17.5 7 19" />
      <path d="M12.1 17.5 11.3 19" />
      <path d="M16.4 17.5 15.6 19" />
      <path d="M9.7 19.8 8.9 21.3" />
      <path d="M14.1 19.8 13.3 21.3" />
    </svg>
  );
}

function NightMoonIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.1 14.85A7.2 7.2 0 0 1 9.15 4.9a7.35 7.35 0 1 0 9.95 9.95Z" />
      <path d="M16.3 4.3v3.3" />
      <path d="M14.65 5.95h3.3" />
    </svg>
  );
}

export const DEFAULT_WEATHER_ITEMS: WeatherModeItem[] = [
  {
    id: "sun",
    label: "Clear & Sunny",
    lightTint: "rgba(251, 191, 36, 0.22)",
    darkTint: "rgba(251, 191, 36, 0.24)",
  },
  {
    id: "snow",
    label: "Snow & Frost",
    lightTint: "rgba(148, 184, 224, 0.32)",
    darkTint: "rgba(147, 197, 253, 0.26)",
  },
  {
    id: "rain",
    label: "Rain & Showers",
    lightTint: "rgba(125, 168, 212, 0.26)",
    darkTint: "rgba(96, 165, 250, 0.24)",
  },
  {
    id: "night",
    label: "Clear Night",
    lightTint: "rgba(155, 148, 218, 0.25)",
    darkTint: "rgba(167, 139, 250, 0.26)",
  },
];

const SIZE_METRICS: Record<
  WeatherModePillSize,
  {
    trackPadding: string;
    slotSize: string;
    iconSize: string;
    innerRingInset: string;
  }
> = {
  sm: {
    trackPadding: "p-1.5",
    slotSize: "h-12 w-12",
    iconSize: "h-[19px] w-[19px]",
    innerRingInset: "inset-[4px]",
  },
  md: {
    trackPadding: "p-2",
    slotSize: "h-16 w-16",
    iconSize: "h-[24px] w-[24px]",
    innerRingInset: "inset-[5px]",
  },
  lg: {
    trackPadding: "p-2.5",
    slotSize: "h-20 w-20",
    iconSize: "h-[30px] w-[30px]",
    innerRingInset: "inset-[6px]",
  },
};

function renderBuiltInIcon(id: string, className?: string): React.ReactNode {
  switch (id) {
    case "sun":
      return <SunIcon className={className} />;
    case "snow":
      return <SnowflakeIcon className={className} />;
    case "rain":
      return <RainCloudIcon className={className} />;
    case "night":
      return <NightMoonIcon className={className} />;
    default:
      return <SunIcon className={className} />;
  }
}

function getIconActiveMotion(id: string, isActive: boolean, reduced: boolean) {
  if (reduced || !isActive) {
    return { rotate: 0, scale: 1, y: 0 };
  }
  switch (id) {
    case "sun":
      return { rotate: 45, scale: 1.03, y: 0 };
    case "snow":
      return { rotate: 30, scale: 1.03, y: 0 };
    case "rain":
      return { rotate: 0, scale: 1.03, y: [0, -1.5, 0] };
    case "night":
      return { rotate: -10, scale: 1.03, y: 0 };
    default:
      return { rotate: 0, scale: 1.03, y: 0 };
  }
}

export const WeatherModePill = React.forwardRef<HTMLDivElement, WeatherModePillProps>(
  (
    {
      value,
      defaultValue = "snow",
      onValueChange,
      items = DEFAULT_WEATHER_ITEMS,
      size = "md",
      theme = "auto",
      tintedRim = true,
      disabled = false,
      ariaLabel = "Weather mode selector",
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const prefersReducedMotion = Boolean(useReducedMotion());

    const safeItems = items.length > 0 ? items : DEFAULT_WEATHER_ITEMS;
    const isControlled = value !== undefined;

    const resolveValidId = useCallback(
      (candidate: string | undefined) => {
        if (candidate && safeItems.some((item) => item.id === candidate)) {
          return candidate;
        }
        return safeItems[0].id;
      },
      [safeItems]
    );

    const [internalValue, setInternalValue] = useState<string>(() =>
      resolveValidId(defaultValue)
    );

    const activeId = isControlled
      ? resolveValidId(value)
      : resolveValidId(internalValue);

    const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const selectMode = useCallback(
      (nextId: string) => {
        if (disabled || nextId === activeId) return;
        if (!isControlled) {
          setInternalValue(nextId);
        }
        onValueChange?.(nextId);
      },
      [disabled, activeId, isControlled, onValueChange]
    );

    const handleKeyDown = (
      event: React.KeyboardEvent<HTMLButtonElement>,
      index: number
    ) => {
      if (disabled) return;
      const count = safeItems.length;
      let nextIndex: number | null = null;

      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIndex = (index + 1) % count;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIndex = (index - 1 + count) % count;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = count - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        const nextItem = safeItems[nextIndex];
        selectMode(nextItem.id);
        buttonRefs.current[nextIndex]?.focus();
      }
    };

    const metrics = SIZE_METRICS[size] ?? SIZE_METRICS.md;
    const themeAttr = theme === "light" ? "light" : theme === "dark" ? "dark" : "auto";
    const scopeClass = `wmp-${uid}`;

    return (
      <>
        <style>{`
          .${scopeClass} {
            --wmp-track-bg: linear-gradient(180deg, #f3f3f3 0%, #ebebeb 100%);
            --wmp-track-border: rgba(255, 255, 255, 0.92);
            --wmp-track-shadow:
              0 14px 32px -10px rgba(0, 0, 0, 0.10),
              0 4px 12px -2px rgba(0, 0, 0, 0.05),
              inset 0 1px 0 rgba(255, 255, 255, 0.96),
              inset 0 -1px 1px rgba(0, 0, 0, 0.03);
            --wmp-puck-outer: linear-gradient(180deg, #d7dce2 0%, #dedede 48%, #d1d1d1 100%);
            --wmp-puck-shadow:
              0 7px 16px -3px rgba(0, 0, 0, 0.18),
              0 2px 5px -1px rgba(0, 0, 0, 0.11),
              inset 0 1.5px 1.5px rgba(255, 255, 255, 0.85),
              inset 0 -1.5px 2px rgba(0, 0, 0, 0.10);
            --wmp-puck-inner-ring: rgba(255, 255, 255, 0.72);
            --wmp-puck-face: radial-gradient(circle at 50% 30%, #dadada 0%, #d2d2d2 70%, #cdcdcd 100%);
            --wmp-puck-face-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05);
            --wmp-icon-active: #040406;
            --wmp-icon-idle: #111114;
          }

          .${scopeClass}[data-theme="dark"] {
            --wmp-track-bg: linear-gradient(180deg, #222226 0%, #18181b 100%);
            --wmp-track-border: rgba(255, 255, 255, 0.09);
            --wmp-track-shadow:
              0 16px 36px -10px rgba(0, 0, 0, 0.55),
              0 4px 12px -2px rgba(0, 0, 0, 0.35),
              inset 0 1px 0 rgba(255, 255, 255, 0.10),
              inset 0 -1px 1px rgba(0, 0, 0, 0.45);
            --wmp-puck-outer: linear-gradient(180deg, #3c3e46 0%, #2d2e33 50%, #242529 100%);
            --wmp-puck-shadow:
              0 8px 18px -3px rgba(0, 0, 0, 0.60),
              0 2px 6px -1px rgba(0, 0, 0, 0.42),
              inset 0 1.5px 1.5px rgba(255, 255, 255, 0.18),
              inset 0 -1.5px 2px rgba(0, 0, 0, 0.45);
            --wmp-puck-inner-ring: rgba(255, 255, 255, 0.16);
            --wmp-puck-face: radial-gradient(circle at 50% 30%, #313238 0%, #27282d 72%, #222328 100%);
            --wmp-puck-face-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.30);
            --wmp-icon-active: #fafafa;
            --wmp-icon-idle: #a1a1aa;
          }

          .dark .${scopeClass}[data-theme="auto"] {
            --wmp-track-bg: linear-gradient(180deg, #222226 0%, #18181b 100%);
            --wmp-track-border: rgba(255, 255, 255, 0.09);
            --wmp-track-shadow:
              0 16px 36px -10px rgba(0, 0, 0, 0.55),
              0 4px 12px -2px rgba(0, 0, 0, 0.35),
              inset 0 1px 0 rgba(255, 255, 255, 0.10),
              inset 0 -1px 1px rgba(0, 0, 0, 0.45);
            --wmp-puck-outer: linear-gradient(180deg, #3c3e46 0%, #2d2e33 50%, #242529 100%);
            --wmp-puck-shadow:
              0 8px 18px -3px rgba(0, 0, 0, 0.60),
              0 2px 6px -1px rgba(0, 0, 0, 0.42),
              inset 0 1.5px 1.5px rgba(255, 255, 255, 0.18),
              inset 0 -1.5px 2px rgba(0, 0, 0, 0.45);
            --wmp-puck-inner-ring: rgba(255, 255, 255, 0.16);
            --wmp-puck-face: radial-gradient(circle at 50% 30%, #313238 0%, #27282d 72%, #222328 100%);
            --wmp-puck-face-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.30);
            --wmp-icon-active: #fafafa;
            --wmp-icon-idle: #a1a1aa;
          }

          .${scopeClass} .wmp-tint-light {
            opacity: 1;
          }
          .${scopeClass}[data-theme="dark"] .wmp-tint-light,
          .dark .${scopeClass}[data-theme="auto"] .wmp-tint-light {
            opacity: 0;
          }
          .${scopeClass} .wmp-tint-dark {
            opacity: 0;
          }
          .${scopeClass}[data-theme="dark"] .wmp-tint-dark,
          .dark .${scopeClass}[data-theme="auto"] .wmp-tint-dark {
            opacity: 1;
          }
        `}</style>

        <div
          ref={ref}
          role="radiogroup"
          aria-label={ariaLabel}
          aria-disabled={disabled || undefined}
          data-theme={themeAttr}
          className={cn(
            scopeClass,
            "relative inline-flex items-center rounded-full select-none",
            metrics.trackPadding,
            disabled && "opacity-55 cursor-not-allowed",
            className
          )}
          style={{
            background: "var(--wmp-track-bg)",
            border: "1px solid var(--wmp-track-border)",
            boxShadow: "var(--wmp-track-shadow)",
          }}
          {...rest}
        >
          {safeItems.map((item, index) => {
            const isActive = item.id === activeId;
            const lightTint = item.lightTint ?? "rgba(148, 184, 224, 0.28)";
            const darkTint = item.darkTint ?? "rgba(147, 197, 253, 0.24)";

            return (
              <button
                key={item.id}
                ref={(el) => {
                  buttonRefs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isActive}
                aria-label={item.label}
                title={item.label}
                disabled={disabled}
                tabIndex={isActive ? 0 : -1}
                onClick={() => selectMode(item.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={cn(
                  "relative inline-flex items-center justify-center rounded-full outline-none",
                  metrics.slotSize,
                  disabled ? "cursor-not-allowed" : "cursor-pointer",
                  "focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-zinc-500/50"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId={`wmp-puck-${uid}`}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : {
                            type: "spring",
                            stiffness: 420,
                            damping: 34,
                            mass: 0.85,
                          }
                    }
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      background: "var(--wmp-puck-outer)",
                      boxShadow: "var(--wmp-puck-shadow)",
                    }}
                    aria-hidden="true"
                  >
                    {tintedRim && (
                      <>
                        <span
                          className="wmp-tint-light pointer-events-none absolute inset-0 rounded-full"
                          style={{
                            background: `radial-gradient(85% 55% at 50% 0%, ${lightTint} 0%, transparent 72%)`,
                          }}
                        />
                        <span
                          className="wmp-tint-dark pointer-events-none absolute inset-0 rounded-full"
                          style={{
                            background: `radial-gradient(85% 55% at 50% 0%, ${darkTint} 0%, transparent 72%)`,
                          }}
                        />
                      </>
                    )}

                    <span
                      className={cn(
                        "pointer-events-none absolute rounded-full",
                        metrics.innerRingInset
                      )}
                      style={{
                        background: "var(--wmp-puck-face)",
                        border: "1.25px solid var(--wmp-puck-inner-ring)",
                        boxShadow: "var(--wmp-puck-face-shadow)",
                      }}
                    />
                  </motion.span>
                )}

                <motion.span
                  className={cn(
                    "relative z-10 flex items-center justify-center",
                    !isActive && !disabled && "opacity-80 hover:opacity-100"
                  )}
                  style={{
                    color: isActive
                      ? "var(--wmp-icon-active)"
                      : "var(--wmp-icon-idle)",
                  }}
                  animate={getIconActiveMotion(
                    item.id,
                    isActive,
                    prefersReducedMotion
                  )}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.01 }
                      : {
                          type: "spring",
                          stiffness: 360,
                          damping: 26,
                        }
                  }
                >
                  {item.icon
                    ? item.icon({ isActive, className: metrics.iconSize })
                    : renderBuiltInIcon(item.id, metrics.iconSize)}
                </motion.span>
              </button>
            );
          })}
        </div>
      </>
    );
  }
);

WeatherModePill.displayName = "WeatherModePill";

export { WeatherModePill as component, WeatherModePill as Component };
export default WeatherModePill;