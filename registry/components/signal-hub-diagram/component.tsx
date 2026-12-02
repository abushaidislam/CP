"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  FileSpreadsheet,
  Cloud,
  Contact,
  Presentation,
  Radar,
  Newspaper,
  AudioLines,
  Network,
  BarChart3,
  Briefcase,
} from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type SignalHubTheme = "auto" | "light" | "dark";

export interface SignalSourceItem {
  id: string;
  label: string;
  badgeColor: string;
  badgeTextColor?: string;
  icon: React.ReactNode;
}

export interface SignalHubDiagramProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Left column source nodes (defaults to 5 internal intelligence sources) */
  leftSources?: SignalSourceItem[];
  /** Right column source nodes (defaults to 5 external market intelligence sources) */
  rightSources?: SignalSourceItem[];
  /** Custom emblem rendered inside the central hub tile */
  centerEmblem?: React.ReactNode;
  /** Accessible label for the central hub */
  hubLabel?: string;
  /** Controlled active row index (0-based) */
  activeIndex?: number;
  /** Uncontrolled initial active row index (defaults to center row 2) */
  defaultActiveIndex?: number;
  /** Callback fired when active row index changes */
  onActiveIndexChange?: (index: number) => void;
  /** Color theme mode: "auto" follows Tailwind dark mode; "light" or "dark" forces surface tokens */
  theme?: SignalHubTheme;
  /** Automatically cycle active focus across rows when idle */
  autoCycle?: boolean;
  /** Interval in ms between auto-cycle transitions */
  cycleInterval?: number;
  /** Animate directional signal pulses along the curved connectors */
  animateFlow?: boolean;
  /** Enable hover, click, and keyboard selection on source cards */
  interactive?: boolean;
}

const DEFAULT_LEFT_SOURCES: SignalSourceItem[] = [
  {
    id: "value-framework",
    label: "Value Framework",
    badgeColor: "#c49f35",
    badgeTextColor: "#1c1917",
    icon: <FileSpreadsheet className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
  {
    id: "crm",
    label: "CRM",
    badgeColor: "#38a9e0",
    badgeTextColor: "#ffffff",
    icon: <Cloud className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
  {
    id: "contact-data",
    label: "Contact Data",
    badgeColor: "#de5347",
    badgeTextColor: "#ffffff",
    icon: <Contact className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
  {
    id: "sales-collateral",
    label: "Sales Collateral",
    badgeColor: "#d96a26",
    badgeTextColor: "#ffffff",
    icon: <Presentation className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
  {
    id: "intent-signals",
    label: "Intent Signals",
    badgeColor: "#7c8b8e",
    badgeTextColor: "#18181b",
    icon: <Radar className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
];

const DEFAULT_RIGHT_SOURCES: SignalSourceItem[] = [
  {
    id: "company-news",
    label: "Company News",
    badgeColor: "#27272a",
    badgeTextColor: "#e4e4e7",
    icon: <Newspaper className="h-3.5 w-3.5" strokeWidth={2} />,
  },
  {
    id: "podcasts-video",
    label: "Podcasts & Video",
    badgeColor: "#22b858",
    badgeTextColor: "#052e16",
    icon: <AudioLines className="h-3.5 w-3.5" strokeWidth={2.2} />,
  },
  {
    id: "org-charts",
    label: "Org Charts",
    badgeColor: "#2b73b8",
    badgeTextColor: "#ffffff",
    icon: <Network className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
  {
    id: "financial-reports",
    label: "Financial Reports",
    badgeColor: "#27272a",
    badgeTextColor: "#e4e4e7",
    icon: <BarChart3 className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
  {
    id: "job-boards",
    label: "Job Boards",
    badgeColor: "#a1a1aa",
    badgeTextColor: "#18181b",
    icon: <Briefcase className="h-3.5 w-3.5" strokeWidth={2.1} />,
  },
];

const ROW_HEIGHT = 44;
const ROW_GAP = 10;
const SVG_WIDTH = 152;
const HUB_ENTRY_GAP = 8;

function getRowCenterY(index: number): number {
  return index * (ROW_HEIGHT + ROW_GAP) + ROW_HEIGHT / 2;
}

function getTotalHeight(count: number): number {
  if (count <= 0) return ROW_HEIGHT;
  return count * ROW_HEIGHT + (count - 1) * ROW_GAP;
}

function getHubEntryY(index: number, count: number, totalHeight: number): number {
  const centerY = totalHeight / 2;
  const mid = (count - 1) / 2;
  return centerY + (index - mid) * HUB_ENTRY_GAP;
}

function buildConnectorPath(
  side: "left" | "right",
  startY: number,
  endY: number,
  width: number
): string {
  const padStart = 4;
  const padEnd = 10;
  if (side === "left") {
    const x0 = padStart;
    const x3 = width - padEnd;
    const span = x3 - x0;
    const cx1 = x0 + span * 0.48;
    const cx2 = x0 + span * 0.44;
    return `M ${x0} ${startY} C ${cx1} ${startY}, ${cx2} ${endY}, ${x3} ${endY}`;
  }
  const x0 = width - padStart;
  const x3 = padEnd;
  const span = x0 - x3;
  const cx1 = x0 - span * 0.48;
  const cx2 = x0 - span * 0.44;
  return `M ${x0} ${startY} C ${cx1} ${startY}, ${cx2} ${endY}, ${x3} ${endY}`;
}

function DefaultHubEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-8", className)}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M18 3.5C10 3.5 3.5 10 3.5 18C3.5 26 10 32.5 18 32.5C26 32.5 32.5 26 32.5 18C32.5 10 26 3.5 18 3.5ZM18 7.6L28.4 18L18 28.4L7.6 18L18 7.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface ConnectorTrackProps {
  side: "left" | "right";
  count: number;
  activeIndex: number;
  animateFlow: boolean;
  reducedMotion: boolean;
  uid: string;
}

function ConnectorTrack({
  side,
  count,
  activeIndex,
  animateFlow,
  reducedMotion,
  uid,
}: ConnectorTrackProps) {
  const totalHeight = getTotalHeight(count);

  const paths = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => {
      const startY = getRowCenterY(idx);
      const endY = getHubEntryY(idx, count, totalHeight);
      const d = buildConnectorPath(side, startY, endY, SVG_WIDTH);
      const tipX = side === "left" ? SVG_WIDTH - 9 : 9;
      const arrowPath =
        side === "left"
          ? `M ${tipX - 3.5} ${endY - 2.6} L ${tipX + 0.5} ${endY} L ${tipX - 3.5} ${endY + 2.6}`
          : `M ${tipX + 3.5} ${endY - 2.6} L ${tipX - 0.5} ${endY} L ${tipX + 3.5} ${endY + 2.6}`;
      return { idx, d, arrowPath };
    });
  }, [count, side, totalHeight]);

  return (
    <svg
      viewBox={`0 0 ${SVG_WIDTH} ${totalHeight}`}
      width={SVG_WIDTH}
      height={totalHeight}
      fill="none"
      aria-hidden="true"
      className="hidden md:block w-[112px] lg:w-[152px] shrink-0 overflow-visible select-none pointer-events-none"
      style={{ height: totalHeight }}
    >
      <defs>
        <linearGradient
          id={`${uid}-pulse-${side}`}
          x1={side === "left" ? "0%" : "100%"}
          y1="0%"
          x2={side === "left" ? "100%" : "0%"}
          y2="0%"
        >
          <stop offset="0%" stopColor="var(--hub-line-active)" stopOpacity="0.15" />
          <stop offset="55%" stopColor="var(--hub-line-active)" stopOpacity="0.95" />
          <stop offset="100%" stopColor="var(--hub-line-active)" stopOpacity="1" />
        </linearGradient>
      </defs>

      {paths.map(({ idx, d, arrowPath }) => {
        const distance = Math.abs(idx - activeIndex);
        const isActive = distance === 0;
        const baseOpacity = isActive ? 0.92 : distance === 1 ? 0.48 : 0.28;

        return (
          <g key={`${side}-${idx}`}>
            <path
              d={d}
              stroke={isActive ? "var(--hub-line-active)" : "var(--hub-line-muted)"}
              strokeWidth={isActive ? 1.25 : 1}
              strokeDasharray="2.2 3.2"
              strokeLinecap="round"
              opacity={baseOpacity}
            />

            {isActive && animateFlow && !reducedMotion && (
              <motion.path
                d={d}
                stroke={`url(#${uid}-pulse-${side})`}
                strokeWidth={1.6}
                strokeDasharray="22 200"
                strokeLinecap="round"
                initial={{ strokeDashoffset: 222 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{
                  duration: 1.55,
                  ease: [0.32, 0.72, 0, 1],
                  repeat: Infinity,
                  repeatDelay: 0.35,
                }}
              />
            )}

            <path
              d={arrowPath}
              stroke={isActive ? "var(--hub-line-active)" : "var(--hub-line-muted)"}
              strokeWidth={isActive ? 1.25 : 1}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={isActive ? 0.95 : distance === 1 ? 0.55 : 0.35}
            />
          </g>
        );
      })}
    </svg>
  );
}

interface SourceCardProps {
  item: SignalSourceItem;
  index: number;
  activeIndex: number;
  interactive: boolean;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
  onKeyNavigate: (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => void;
}

function SourceCard({
  item,
  index,
  activeIndex,
  interactive,
  reducedMotion,
  onSelect,
  onKeyNavigate,
}: SourceCardProps) {
  const distance = Math.abs(index - activeIndex);
  const isActive = distance === 0;
  const isAdjacent = distance === 1;

  const surfaceBg = isActive
    ? "var(--hub-card-active)"
    : isAdjacent
      ? "var(--hub-card-mid)"
      : "var(--hub-card-dim)";

  const borderColor = isActive
    ? "var(--hub-border-active)"
    : isAdjacent
      ? "var(--hub-border-mid)"
      : "var(--hub-border-dim)";

  const textColor = isActive
    ? "var(--hub-text-active)"
    : isAdjacent
      ? "var(--hub-text-mid)"
      : "var(--hub-text-dim)";

  const badgeOpacity = isActive ? 1 : isAdjacent ? 0.72 : 0.42;

  return (
    <motion.button
      type="button"
      role="option"
      aria-selected={isActive}
      disabled={!interactive}
      onClick={() => interactive && onSelect(index)}
      onMouseEnter={() => interactive && onSelect(index)}
      onFocus={() => interactive && onSelect(index)}
      onKeyDown={(e) => interactive && onKeyNavigate(e, index)}
      animate={
        reducedMotion
          ? undefined
          : {
              scale: isActive ? 1.015 : 1,
            }
      }
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      style={{
        height: ROW_HEIGHT,
        backgroundColor: surfaceBg,
        borderColor,
        color: textColor,
      }}
      className={cn(
        "group relative flex w-full items-center justify-between gap-3 rounded-[9px] border px-3.5 text-left outline-none",
        isActive && "shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
        "focus-visible:ring-2 focus-visible:ring-zinc-400/70 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent",
        interactive ? "cursor-pointer" : "cursor-default"
      )}
    >
      <span className="truncate text-[12.5px] font-medium tracking-[-0.01em] leading-none">
        {item.label}
      </span>

      <span
        aria-hidden="true"
        style={{
          backgroundColor: item.badgeColor,
          color: item.badgeTextColor ?? "#ffffff",
          opacity: badgeOpacity,
        }}
        className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-[5px] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
      >
        {item.icon}
      </span>
    </motion.button>
  );
}

const THEME_CLASS_MAP: Record<SignalHubTheme, string> = {
  auto: [
    "[--hub-surface:#fafafa] dark:[--hub-surface:#000000]",
    "[--hub-card-active:#ffffff] dark:[--hub-card-active:#3a3a3a]",
    "[--hub-card-mid:#f4f4f5] dark:[--hub-card-mid:#242424]",
    "[--hub-card-dim:#f7f7f8] dark:[--hub-card-dim:#141414]",
    "[--hub-border-active:#d4d4d8] dark:[--hub-border-active:#52525b]",
    "[--hub-border-mid:#e4e4e7] dark:[--hub-border-mid:#2e2e32]",
    "[--hub-border-dim:#ededf0] dark:[--hub-border-dim:#1f1f22]",
    "[--hub-text-active:#09090b] dark:[--hub-text-active:#f4f4f5]",
    "[--hub-text-mid:#52525b] dark:[--hub-text-mid:#8c8c94]",
    "[--hub-text-dim:#a1a1aa] dark:[--hub-text-dim:#525258]",
    "[--hub-center-bg:#18181b] dark:[--hub-center-bg:#262626]",
    "[--hub-center-border:#27272a] dark:[--hub-center-border:#38383c]",
    "[--hub-center-fg:#ffffff] dark:[--hub-center-fg:#fafafa]",
    "[--hub-line-active:#18181b] dark:[--hub-line-active:#d4d4d8]",
    "[--hub-line-muted:#a1a1aa] dark:[--hub-line-muted:#636369]",
  ].join(" "),
  light: [
    "[--hub-surface:#fafafa]",
    "[--hub-card-active:#ffffff]",
    "[--hub-card-mid:#f4f4f5]",
    "[--hub-card-dim:#f7f7f8]",
    "[--hub-border-active:#d4d4d8]",
    "[--hub-border-mid:#e4e4e7]",
    "[--hub-border-dim:#ededf0]",
    "[--hub-text-active:#09090b]",
    "[--hub-text-mid:#52525b]",
    "[--hub-text-dim:#a1a1aa]",
    "[--hub-center-bg:#18181b]",
    "[--hub-center-border:#27272a]",
    "[--hub-center-fg:#ffffff]",
    "[--hub-line-active:#18181b]",
    "[--hub-line-muted:#a1a1aa]",
  ].join(" "),
  dark: [
    "[--hub-surface:#000000]",
    "[--hub-card-active:#3a3a3a]",
    "[--hub-card-mid:#242424]",
    "[--hub-card-dim:#141414]",
    "[--hub-border-active:#52525b]",
    "[--hub-border-mid:#2e2e32]",
    "[--hub-border-dim:#1f1f22]",
    "[--hub-text-active:#f4f4f5]",
    "[--hub-text-mid:#8c8c94]",
    "[--hub-text-dim:#525258]",
    "[--hub-center-bg:#262626]",
    "[--hub-center-border:#38383c]",
    "[--hub-center-fg:#fafafa]",
    "[--hub-line-active:#d4d4d8]",
    "[--hub-line-muted:#636369]",
  ].join(" "),
};

export const SignalHubDiagram = React.forwardRef<
  HTMLDivElement,
  SignalHubDiagramProps
>(function SignalHubDiagram(
  {
    leftSources = DEFAULT_LEFT_SOURCES,
    rightSources = DEFAULT_RIGHT_SOURCES,
    centerEmblem,
    hubLabel = "Unified Intelligence Hub",
    activeIndex: controlledActiveIndex,
    defaultActiveIndex = 2,
    onActiveIndexChange,
    theme = "auto",
    autoCycle = true,
    cycleInterval = 2800,
    animateFlow = true,
    interactive = true,
    className,
    ...rest
  },
  ref
) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const prefersReducedMotion = Boolean(useReducedMotion());

  const rowCount = Math.max(leftSources.length, rightSources.length, 1);
  const clampedDefault = Math.min(Math.max(0, defaultActiveIndex), rowCount - 1);

  const [internalActive, setInternalActive] = useState<number>(clampedDefault);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isControlled = typeof controlledActiveIndex === "number";
  const currentActive = isControlled
    ? Math.min(Math.max(0, controlledActiveIndex), rowCount - 1)
    : internalActive;

  const setActive = useCallback(
    (nextIndex: number) => {
      const clamped = ((nextIndex % rowCount) + rowCount) % rowCount;
      if (!isControlled) {
        setInternalActive(clamped);
      }
      onActiveIndexChange?.(clamped);
    },
    [isControlled, onActiveIndexChange, rowCount]
  );

  useEffect(() => {
    if (!autoCycle || isPaused || prefersReducedMotion || rowCount <= 1) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const safeInterval = Math.max(1000, cycleInterval);
    timerRef.current = setInterval(() => {
      setActive(currentActive + 1);
    }, safeInterval);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [autoCycle, cycleInterval, currentActive, isPaused, prefersReducedMotion, rowCount, setActive]);

  const handleKeyNavigate = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive(index + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive(index - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        setActive(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setActive(rowCount - 1);
      }
    },
    [rowCount, setActive]
  );

  const activeLeftLabel = leftSources[currentActive]?.label ?? "";
  const activeRightLabel = rightSources[currentActive]?.label ?? "";

  return (
    <div
      ref={ref}
      role="region"
      aria-label={hubLabel}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      style={{ backgroundColor: "var(--hub-surface)" }}
      className={cn(
        "relative w-full max-w-[820px] rounded-2xl px-5 py-8 sm:px-8 sm:py-10 font-sans antialiased",
        THEME_CLASS_MAP[theme],
        className
      )}
      {...rest}
    >
      <div className="sr-only" aria-live="polite">
        Active signal pair: {activeLeftLabel} and {activeRightLabel} flowing into {hubLabel}.
      </div>

      <div className="flex flex-col items-center justify-center gap-6 md:flex-row md:gap-0">
        {/* Left source stack */}
        <div
          role="listbox"
          aria-label="Internal data sources"
          className="flex w-full max-w-[230px] md:w-[196px] lg:w-[214px] shrink-0 flex-col"
          style={{ gap: ROW_GAP }}
        >
          {leftSources.map((item, idx) => (
            <SourceCard
              key={item.id}
              item={item}
              index={idx}
              activeIndex={currentActive}
              interactive={interactive}
              reducedMotion={prefersReducedMotion}
              onSelect={setActive}
              onKeyNavigate={handleKeyNavigate}
            />
          ))}
        </div>

        {/* Left-to-hub curved dashed connectors */}
        <ConnectorTrack
          side="left"
          count={leftSources.length}
          activeIndex={currentActive}
          animateFlow={animateFlow}
          reducedMotion={prefersReducedMotion}
          uid={uid}
        />

        {/* Central Hub Tile */}
        <motion.div
          aria-label={hubLabel}
          animate={
            prefersReducedMotion || !animateFlow
              ? undefined
              : {
                  scale: [1, 1.025, 1],
                }
          }
          transition={{
            duration: 1.9,
            ease: [0.32, 0.72, 0, 1],
            repeat: Infinity,
          }}
          style={{
            backgroundColor: "var(--hub-center-bg)",
            borderColor: "var(--hub-center-border)",
            color: "var(--hub-center-fg)",
          }}
          className="relative z-10 flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[14px] border shadow-[0_12px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          {centerEmblem ?? <DefaultHubEmblem />}
        </motion.div>

        {/* Right-to-hub curved dashed connectors */}
        <ConnectorTrack
          side="right"
          count={rightSources.length}
          activeIndex={currentActive}
          animateFlow={animateFlow}
          reducedMotion={prefersReducedMotion}
          uid={uid}
        />

        {/* Right source stack */}
        <div
          role="listbox"
          aria-label="External market sources"
          className="flex w-full max-w-[230px] md:w-[196px] lg:w-[214px] shrink-0 flex-col"
          style={{ gap: ROW_GAP }}
        >
          {rightSources.map((item, idx) => (
            <SourceCard
              key={item.id}
              item={item}
              index={idx}
              activeIndex={currentActive}
              interactive={interactive}
              reducedMotion={prefersReducedMotion}
              onSelect={setActive}
              onKeyNavigate={handleKeyNavigate}
            />
          ))}
        </div>
      </div>
    </div>
  );
});

SignalHubDiagram.displayName = "SignalHubDiagram";

export { SignalHubDiagram as component, SignalHubDiagram as Component };
export default SignalHubDiagram;