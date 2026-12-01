"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Copy,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type SegmentedProgressTheme = "auto" | "dark" | "light";

export interface SegmentedProgressMenuAction {
  id: string;
  label: string;
  onSelect: () => void;
}

export interface SegmentedProgressCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onChange"> {
  /** Card heading text. */
  title?: string;
  /** Contextual status description below the heading. */
  subtitle?: string;
  /** Controlled progress percentage (0 to 100). */
  value?: number;
  /** Initial uncontrolled progress percentage (0 to 100). */
  defaultValue?: number;
  /** Callback fired when the user scrubs or adjusts the progress value. */
  onValueChange?: (value: number) => void;
  /** Period-over-period delta percentage shown inside the outlined trend pill. */
  trend?: number;
  /** Comparison label displayed next to the trend pill. */
  comparisonLabel?: string;
  /** Total number of vertical bar segments. */
  segments?: number;
  /** Enables pointer scrubbing and keyboard adjustment on the segmented bar. */
  interactive?: boolean;
  /** Color theme mode: follows Tailwind dark mode on "auto", or forces "dark" / "light". */
  theme?: SegmentedProgressTheme;
  /** Optional custom actions for the header overflow menu. */
  menuActions?: SegmentedProgressMenuAction[];
  /** Optional callback when the header overflow button is clicked. */
  onMenuClick?: () => void;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

const SegmentedProgressCard = React.forwardRef<
  HTMLDivElement,
  SegmentedProgressCardProps
>(function SegmentedProgressCard(
  {
    title = "Progress Indicator",
    subtitle = "You are on track to finish the goal three days early",
    value: controlledValue,
    defaultValue = 66,
    onValueChange,
    trend = 30,
    comparisonLabel = "vs. the last period",
    segments = 33,
    interactive = true,
    theme = "auto",
    menuActions,
    onMenuClick,
    className,
    ...rest
  },
  ref
) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const prefersReducedMotion = useReducedMotion();

  const isControlled = controlledValue !== undefined;
  const initialClamped = clamp(Math.round(defaultValue), 0, 100);
  const [internalValue, setInternalValue] = useState<number>(initialClamped);

  useEffect(() => {
    if (!isControlled) {
      setInternalValue(clamp(Math.round(defaultValue), 0, 100));
    }
  }, [defaultValue, isControlled]);

  const currentValue = clamp(
    Math.round(isControlled ? controlledValue : internalValue),
    0,
    100
  );

  const segmentCount = clamp(Math.round(segments), 5, 60);
  const filledSegments = Math.round((currentValue / 100) * segmentCount);
  const normalizedTrend = Number.isFinite(trend) ? Math.round(trend) : 0;
  const isNegativeTrend = normalizedTrend < 0;

  const [hoveredSegment, setHoveredSegment] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const baselineRef = useRef<number>(
    clamp(Math.round(isControlled ? controlledValue : defaultValue), 0, 100)
  );

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const commitValue = useCallback(
    (next: number) => {
      const clamped = clamp(Math.round(next), 0, 100);
      if (!isControlled) {
        setInternalValue(clamped);
      }
      onValueChange?.(clamped);
    },
    [isControlled, onValueChange]
  );

  const getValueFromClientX = useCallback(
    (clientX: number): number => {
      const track = trackRef.current;
      if (!track) return currentValue;
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return currentValue;
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      const snappedSegments = Math.round(ratio * segmentCount);
      return Math.round((snappedSegments / segmentCount) * 100);
    },
    [currentValue, segmentCount]
  );

  const handleTrackPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      commitValue(getValueFromClientX(e.clientX));
    },
    [interactive, commitValue, getValueFromClientX]
  );

  const handleTrackPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || !isDragging) return;
      commitValue(getValueFromClientX(e.clientX));
    },
    [interactive, isDragging, commitValue, getValueFromClientX]
  );

  const handleTrackPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setIsDragging(false);
    },
    [isDragging]
  );

  const handleTrackKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive) return;
      const step = Math.max(1, Math.round(100 / segmentCount));
      let next: number | null = null;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        next = currentValue + step;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        next = currentValue - step;
      } else if (e.key === "PageUp") {
        next = currentValue + 10;
      } else if (e.key === "PageDown") {
        next = currentValue - 10;
      } else if (e.key === "Home") {
        next = 0;
      } else if (e.key === "End") {
        next = 100;
      }
      if (next !== null) {
        e.preventDefault();
        commitValue(next);
      }
    },
    [interactive, segmentCount, currentValue, commitValue]
  );

  const handleCopySummary = useCallback(async () => {
    const sign = normalizedTrend >= 0 ? "+" : "";
    const summary = `${title}: ${currentValue}% (${sign}${normalizedTrend}% ${comparisonLabel})`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
    setMenuOpen(false);
  }, [title, currentValue, normalizedTrend, comparisonLabel]);

  const handleReset = useCallback(() => {
    commitValue(baselineRef.current);
    setMenuOpen(false);
  }, [commitValue]);

  const styles = useMemo(() => {
    if (theme === "dark") {
      return {
        card: "bg-[#0a0a0a] border-zinc-800/80 text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.75)]",
        title: "text-white",
        subtitle: "text-[#b8b8b8]",
        divider: "border-[#262626]",
        metric: "text-white",
        pill: "border-white/75 text-white",
        comparison: "text-[#b8b8b8]",
        menuBtn: "text-zinc-300 hover:text-white hover:bg-zinc-900",
        menuPanel: "bg-[#141414] border-zinc-800 text-zinc-200",
        menuItem: "hover:bg-zinc-800/80 text-zinc-200",
        segFilled: "bg-[#f2f2f2]",
        segFilledHover: "bg-white",
        segEmpty: "bg-[#424242]",
        segEmptyHover: "bg-[#666666]",
        focusRing: "focus-visible:ring-white/60 focus-visible:ring-offset-[#0a0a0a]",
      };
    }
    if (theme === "light") {
      return {
        card: "bg-white border-zinc-200 text-zinc-950 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.12)]",
        title: "text-zinc-950",
        subtitle: "text-zinc-500",
        divider: "border-zinc-200",
        metric: "text-zinc-950",
        pill: "border-zinc-900/70 text-zinc-900",
        comparison: "text-zinc-500",
        menuBtn: "text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100",
        menuPanel: "bg-white border-zinc-200 text-zinc-800",
        menuItem: "hover:bg-zinc-100 text-zinc-800",
        segFilled: "bg-zinc-950",
        segFilledHover: "bg-zinc-800",
        segEmpty: "bg-zinc-200",
        segEmptyHover: "bg-zinc-300",
        focusRing: "focus-visible:ring-zinc-900/50 focus-visible:ring-offset-white",
      };
    }
    return {
      card: "bg-white dark:bg-[#0a0a0a] border-zinc-200 dark:border-zinc-800/80 text-zinc-950 dark:text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.12)] dark:shadow-[0_18px_40px_-24px_rgba(0,0,0,0.75)]",
      title: "text-zinc-950 dark:text-white",
      subtitle: "text-zinc-500 dark:text-[#b8b8b8]",
      divider: "border-zinc-200 dark:border-[#262626]",
      metric: "text-zinc-950 dark:text-white",
      pill: "border-zinc-900/70 dark:border-white/75 text-zinc-900 dark:text-white",
      comparison: "text-zinc-500 dark:text-[#b8b8b8]",
      menuBtn:
        "text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-900",
      menuPanel:
        "bg-white dark:bg-[#141414] border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200",
      menuItem:
        "hover:bg-zinc-100 dark:hover:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200",
      segFilled: "bg-zinc-950 dark:bg-[#f2f2f2]",
      segFilledHover: "bg-zinc-800 dark:bg-white",
      segEmpty: "bg-zinc-200 dark:bg-[#424242]",
      segEmptyHover: "bg-zinc-300 dark:bg-[#666666]",
      focusRing:
        "focus-visible:ring-zinc-900/50 dark:focus-visible:ring-white/60 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0a0a0a]",
    };
  }, [theme]);

  const segmentIndices = useMemo(
    () => Array.from({ length: segmentCount }, (_, i) => i),
    [segmentCount]
  );

  const titleId = `${uid}-title`;
  const subtitleId = `${uid}-subtitle`;
  const menuId = `${uid}-menu`;

  return (
    <div
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      className={cn(
        "relative w-full max-w-[540px] rounded-[14px] border px-5 py-5 sm:px-6 sm:py-[22px] select-none transition-colors duration-200",
        styles.card,
        className
      )}
      {...rest}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3
            id={titleId}
            className={cn(
              "text-[16px] sm:text-[17px] font-medium leading-[1.3] tracking-[-0.015em]",
              styles.title
            )}
          >
            {title}
          </h3>
          {subtitle ? (
            <p
              id={subtitleId}
              className={cn(
                "mt-2.5 text-[13.5px] sm:text-[14.5px] font-normal leading-[1.4] tracking-[-0.005em]",
                styles.subtitle
              )}
            >
              {subtitle}
            </p>
          ) : null}
        </div>

        {/* Overflow Menu Trigger */}
        <div ref={menuContainerRef} className="relative shrink-0 -mr-1.5 -mt-1">
          <button
            type="button"
            aria-label="Progress card options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => {
              onMenuClick?.();
              setMenuOpen((prev) => !prev);
            }}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              styles.menuBtn,
              styles.focusRing
            )}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          <AnimatePresence>
            {menuOpen ? (
              <motion.div
                id={menuId}
                role="menu"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: -4, scale: 0.97 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -4, scale: 0.97 }
                }
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "absolute right-0 top-9 z-20 min-w-[172px] rounded-xl border p-1 shadow-lg",
                  styles.menuPanel
                )}
              >
                {menuActions && menuActions.length > 0 ? (
                  menuActions.map((action) => (
                    <button
                      key={action.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        action.onSelect();
                        setMenuOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors",
                        styles.menuItem
                      )}
                    >
                      {action.label}
                    </button>
                  ))
                ) : (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCopySummary}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors",
                        styles.menuItem
                      )}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{copied ? "Copied summary" : "Copy summary"}</span>
                    </button>
                    {interactive ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleReset}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors",
                          styles.menuItem
                        )}
                      >
                        <RotateCcw
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Reset to {baselineRef.current}%</span>
                      </button>
                    ) : null}
                  </>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* Hairline Divider */}
      <div
        aria-hidden="true"
        className={cn("mt-4 sm:mt-[18px] border-t", styles.divider)}
      />

      {/* Metric & Trend Row */}
      <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3 sm:gap-3.5">
        <span
          className={cn(
            "text-[32px] sm:text-[36px] font-normal leading-none tracking-[-0.03em] tabular-nums",
            styles.metric
          )}
        >
          {currentValue}%
        </span>

        <span
          aria-label={`${isNegativeTrend ? "Down" : "Up"} ${Math.abs(normalizedTrend)} percent`}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-[4px] text-[12.5px] sm:text-[13px] font-normal leading-none tabular-nums",
            styles.pill
          )}
        >
          {isNegativeTrend ? (
            <ArrowDownRight
              className="h-3.5 w-3.5 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span>{Math.abs(normalizedTrend)}%</span>
        </span>

        {comparisonLabel ? (
          <span
            className={cn(
              "text-[13.5px] sm:text-[14.5px] font-normal leading-none tracking-[-0.005em]",
              styles.comparison
            )}
          >
            {comparisonLabel}
          </span>
        ) : null}
      </div>

      {/* Segmented Progress Bar */}
      <div
        ref={trackRef}
        role={interactive ? "slider" : "progressbar"}
        tabIndex={interactive ? 0 : undefined}
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={currentValue}
        aria-valuetext={`${currentValue}% complete`}
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        onPointerUp={handleTrackPointerUp}
        onPointerCancel={handleTrackPointerUp}
        onPointerLeave={() => {
          if (!isDragging) setHoveredSegment(null);
        }}
        onKeyDown={handleTrackKeyDown}
        className={cn(
          "mt-5 sm:mt-6 flex h-[76px] sm:h-[88px] w-full items-stretch gap-[2px] sm:gap-[2.5px] rounded-[5px] touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-4",
          interactive ? "cursor-ew-resize" : "cursor-default",
          styles.focusRing
        )}
      >
        {segmentIndices.map((index) => {
          const isFilled = index < filledSegments;
          const isInHoverRange =
            interactive &&
            hoveredSegment !== null &&
            index <= hoveredSegment &&
            !isDragging;

          return (
            <motion.span
              key={index}
              onPointerEnter={() => {
                if (interactive) setHoveredSegment(index);
              }}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0.35, scaleY: 0.9 }
              }
              animate={{
                opacity: isFilled ? 1 : isInHoverRange ? 0.85 : 1,
                scaleY: 1,
              }}
              style={{ transformOrigin: "50% 100%" }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 0.24,
                      delay: isDragging ? 0 : Math.min(index * 0.01, 0.28),
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
              className={cn(
                "flex-1 rounded-[2.5px] sm:rounded-[3px] transition-colors duration-150",
                isFilled
                  ? isInHoverRange
                    ? styles.segFilledHover
                    : styles.segFilled
                  : isInHoverRange
                    ? styles.segEmptyHover
                    : styles.segEmpty
              )}
            />
          );
        })}
      </div>
    </div>
  );
});

SegmentedProgressCard.displayName = "SegmentedProgressCard";

export {
  SegmentedProgressCard,
  SegmentedProgressCard as component,
  SegmentedProgressCard as Component,
};
export default SegmentedProgressCard;