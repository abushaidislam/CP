'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useAnimate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export type DockIconName =
  | 'inbox'
  | 'calendar'
  | 'notes'
  | 'music'
  | 'terminal'
  | 'settings';

export interface DockAppItem {
  id: string;
  label: string;
  icon: DockIconName | React.ReactNode;
  statusTitle?: string;
  statusDescription: string;
  badgeCount?: number;
  running?: boolean;
  dividerBefore?: boolean;
}

export interface MacosMagnificationDockProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  items?: DockAppItem[];
  activeId?: string;
  defaultActiveId?: string;
  onSelect?: (id: string, item: DockAppItem) => void;
  showPreviewWindow?: boolean;
  magnification?: number;
  magnificationDistance?: number;
  baseItemSize?: number;
  showTooltips?: boolean;
  showRunningIndicators?: boolean;
  bounceOnClick?: boolean;
  theme?: 'auto' | 'light' | 'dark';
}

export const DEFAULT_DOCK_ITEMS: DockAppItem[] = [
  {
    id: 'inbox',
    label: 'Inbox',
    icon: 'inbox',
    statusDescription: '3 unread from the design review',
    badgeCount: 3,
    running: true,
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: 'calendar',
    statusDescription: 'Standup in 20 minutes',
    running: true,
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: 'notes',
    statusDescription: 'Launch checklist, edited 2h ago',
    running: true,
  },
  {
    id: 'music',
    label: 'Music',
    icon: 'music',
    statusDescription: 'Paused: Nils Frahm, Says',
    running: true,
  },
  {
    id: 'terminal',
    label: 'Terminal',
    icon: 'terminal',
    statusDescription: 'pnpm dev running on :3457',
    running: true,
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'settings',
    statusDescription: 'Everything up to date',
    running: true,
    dividerBefore: true,
  },
];

const MAGNIFICATION_SPRING = {
  mass: 0.12,
  stiffness: 260,
  damping: 19,
};

const SCOPED_THEME_CSS = `
[data-macos-dock-root] {
  --dock-card: #ffffff;
  --dock-card-border: #e5e2dc;
  --dock-card-shadow: 0 12px 32px -12px rgba(18, 16, 12, 0.12);
  --dock-chrome-dot: #d6d3cd;
  --dock-title: #181614;
  --dock-subtitle: #6f6c66;
  --dock-rail: #f3f1ec;
  --dock-rail-border: #dfdcd5;
  --dock-rail-rim: inset 0 1px 0 rgba(255, 255, 255, 0.85);
  --dock-rail-shadow: 0 14px 36px -10px rgba(18, 16, 12, 0.16);
  --dock-tile: #ffffff;
  --dock-tile-hover: #faf9f6;
  --dock-tile-border: #dad6ce;
  --dock-tile-border-hover: #bfb9ae;
  --dock-tile-rim: inset 0 1px 0 rgba(255, 255, 255, 0.9);
  --dock-icon: #5e5b55;
  --dock-icon-active: #14120f;
  --dock-indicator: #8d8a84;
  --dock-divider: #d6d2ca;
  --dock-tooltip-bg: #1f1d1a;
  --dock-tooltip-border: #35332f;
  --dock-tooltip-text: #f0eeec;
  --dock-badge-bg: #fdecec;
  --dock-badge-border: #f3c1bf;
  --dock-badge-text: #c83e3b;
}

.dark [data-macos-dock-root][data-theme="auto"],
[data-macos-dock-root][data-theme="dark"] {
  --dock-card: #1a1814;
  --dock-card-border: #2c2a26;
  --dock-card-shadow: 0 18px 42px -16px rgba(0, 0, 0, 0.65);
  --dock-chrome-dot: #373531;
  --dock-title: #f0eeec;
  --dock-subtitle: #8a8884;
  --dock-rail: #201e1c;
  --dock-rail-border: #35332f;
  --dock-rail-rim: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  --dock-rail-shadow: 0 20px 44px -12px rgba(0, 0, 0, 0.75);
  --dock-tile: #1a1814;
  --dock-tile-hover: #1d1b18;
  --dock-tile-border: #383632;
  --dock-tile-border-hover: #4c4944;
  --dock-tile-rim: inset 0 1px 0 rgba(255, 255, 255, 0.05);
  --dock-icon: #b8b6b2;
  --dock-icon-active: #ffffff;
  --dock-indicator: #838182;
  --dock-divider: #35332f;
  --dock-tooltip-bg: #23211f;
  --dock-tooltip-border: #363430;
  --dock-tooltip-text: #f0eeec;
  --dock-badge-bg: #3b1514;
  --dock-badge-border: #5a2220;
  --dock-badge-text: #fb8e8a;
}
`;

function renderDockIcon(icon: DockIconName | React.ReactNode) {
  if (typeof icon !== 'string') {
    return icon;
  }

  const svgProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: 'h-full w-full',
    'aria-hidden': true as const,
  };

  switch (icon) {
    case 'inbox':
      return (
        <svg {...svgProps}>
          <path d="M22 13h-5.2a2 2 0 0 0-1.79 1.11l-.52 1.04a2 2 0 0 1-1.79 1.11h-1.4a2 2 0 0 1-1.79-1.11l-.52-1.04A2 2 0 0 0 7.2 13H2" />
          <path d="M5.45 5.11 2 13v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5l-3.45-7.89A2 2 0 0 0 16.72 4H7.28a2 2 0 0 0-1.83 1.11Z" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...svgProps}>
          <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" />
          <path d="M8 2.5v3.5" />
          <path d="M16 2.5v3.5" />
          <path d="M3 9.5h18" />
        </svg>
      );
    case 'notes':
      return (
        <svg {...svgProps}>
          <path d="M14.5 3H6.5A2 2 0 0 0 4.5 5v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.5L14.5 3Z" />
          <path d="M14 3.5V9h5.5" />
          <path d="M8.5 13h7" />
          <path d="M8.5 16.5h4.5" />
        </svg>
      );
    case 'music':
      return (
        <svg {...svgProps}>
          <path d="M9 17.5V6.2l10.5-1.7v11" />
          <circle cx="6.5" cy="17.5" r="2.5" />
          <circle cx="17" cy="15.5" r="2.5" />
        </svg>
      );
    case 'terminal':
      return (
        <svg {...svgProps}>
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="m7.5 9.5 3 2.5-3 2.5" />
          <path d="M12.5 14.5h4" />
        </svg>
      );
    case 'settings':
    default:
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 3.2v2.2" />
          <path d="M12 18.6v2.2" />
          <path d="m5.78 5.78 1.56 1.56" />
          <path d="m16.66 16.66 1.56 1.56" />
          <path d="M3.2 12h2.2" />
          <path d="M18.6 12h2.2" />
          <path d="m5.78 18.22 1.56-1.56" />
          <path d="m16.66 7.34 1.56-1.56" />
        </svg>
      );
  }
}

interface DockIconTileProps {
  item: DockAppItem;
  index: number;
  mouseX: MotionValue<number>;
  baseSize: number;
  magnifiedSize: number;
  distance: number;
  isActive: boolean;
  isRunning: boolean;
  isHovered: boolean;
  showTooltip: boolean;
  showRunningIndicator: boolean;
  bounceTick: number;
  bounceOnClick: boolean;
  reducedMotion: boolean;
  tooltipId: string;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onHoverChange: (id: string | null) => void;
  onActivate: (item: DockAppItem) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => void;
}

function DockIconTile({
  item,
  index,
  mouseX,
  baseSize,
  magnifiedSize,
  distance,
  isActive,
  isRunning,
  isHovered,
  showTooltip,
  showRunningIndicator,
  bounceTick,
  bounceOnClick,
  reducedMotion,
  tooltipId,
  buttonRef,
  onHoverChange,
  onActivate,
  onKeyDown,
}: DockIconTileProps) {
  const slotRef = React.useRef<HTMLDivElement>(null);
  const [bounceScope, animateBounce] = useAnimate();

  React.useEffect(() => {
    if (!bounceOnClick || reducedMotion || bounceTick === 0 || !bounceScope.current) {
      return;
    }
    const controls = animateBounce(
      bounceScope.current,
      { y: [0, -17, 2, 0] },
      {
        duration: 0.44,
        times: [0, 0.36, 0.78, 1],
        ease: [0.22, 1, 0.36, 1],
      }
    );
    return () => {
      controls.stop();
    };
  }, [animateBounce, bounceOnClick, bounceScope, bounceTick, reducedMotion]);

  const distanceFromMouse = useTransform(mouseX, (val: number) => {
    if (reducedMotion || !Number.isFinite(val)) {
      return distance + 1;
    }
    const bounds = slotRef.current?.getBoundingClientRect();
    if (!bounds) {
      return distance + 1;
    }
    return val - (bounds.left + bounds.width / 2);
  });

  const targetSize = useTransform(distanceFromMouse, (dist: number) => {
    if (reducedMotion || Math.abs(dist) >= distance) {
      return baseSize;
    }
    const ratio = Math.cos((dist / distance) * (Math.PI / 2));
    const curve = Math.pow(ratio, 1.35);
    return baseSize + (magnifiedSize - baseSize) * curve;
  });

  const size = useSpring(targetSize, MAGNIFICATION_SPRING);
  const tileRadius = useTransform(size, [baseSize, magnifiedSize], [14, 18]);
  const iconSize = useTransform(size, [baseSize, magnifiedSize], [
    Math.round(baseSize * 0.41),
    Math.round(magnifiedSize * 0.41),
  ]);

  return (
    <div
      ref={slotRef}
      className="relative flex flex-col items-center justify-end"
      style={{ height: baseSize }}
    >
      <div
        ref={bounceScope}
        className="relative flex items-end justify-center will-change-transform"
      >
        {/* Static centered tooltip anchor wrapper (separated from Framer Motion y) */}
        {showTooltip && (
          <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2.5 -translate-x-1/2">
            <AnimatePresence>
              {isHovered && (
                <motion.div
                  id={tooltipId}
                  role="tooltip"
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 4, scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 3, scale: 0.96 }
                  }
                  transition={{ duration: 0.13, ease: [0.2, 0, 0, 1] }}
                  style={{
                    backgroundColor: 'var(--dock-tooltip-bg)',
                    borderColor: 'var(--dock-tooltip-border)',
                    color: 'var(--dock-tooltip-text)',
                  }}
                  className="whitespace-nowrap rounded-[10px] border px-2.5 py-1 text-[13px] font-medium leading-tight tracking-tight shadow-md"
                >
                  {item.label}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <motion.button
          ref={buttonRef}
          type="button"
          style={{
            width: reducedMotion ? baseSize : size,
            height: reducedMotion ? baseSize : size,
            borderRadius: reducedMotion ? 14 : tileRadius,
            backgroundColor: isHovered
              ? 'var(--dock-tile-hover)'
              : 'var(--dock-tile)',
            borderColor: isHovered
              ? 'var(--dock-tile-border-hover)'
              : 'var(--dock-tile-border)',
            color:
              isHovered || isActive
                ? 'var(--dock-icon-active)'
                : 'var(--dock-icon)',
            boxShadow: 'var(--dock-tile-rim)',
          }}
          aria-label={
            item.badgeCount && item.badgeCount > 0
              ? `${item.label}, ${item.badgeCount} unread`
              : item.label
          }
          aria-pressed={isActive}
          aria-describedby={showTooltip && isHovered ? tooltipId : undefined}
          onMouseEnter={() => onHoverChange(item.id)}
          onMouseLeave={() => onHoverChange(null)}
          onFocus={() => onHoverChange(item.id)}
          onBlur={() => onHoverChange(null)}
          onClick={() => onActivate(item)}
          onKeyDown={(e) => onKeyDown(e, index)}
          className="group relative flex shrink-0 cursor-pointer items-center justify-center border outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <motion.span
            className="flex items-center justify-center"
            style={{
              width: reducedMotion ? Math.round(baseSize * 0.41) : iconSize,
              height: reducedMotion ? Math.round(baseSize * 0.41) : iconSize,
            }}
          >
            {renderDockIcon(item.icon)}
          </motion.span>

          {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
            <span
              aria-hidden="true"
              style={{
                backgroundColor: 'var(--dock-badge-bg)',
                borderColor: 'var(--dock-badge-border)',
                color: 'var(--dock-badge-text)',
              }}
              className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-[22px] min-w-[22px] items-center justify-center rounded-full border px-1 text-[11px] font-semibold leading-none tabular-nums shadow-sm"
            >
              {item.badgeCount > 99 ? '99+' : item.badgeCount}
            </span>
          )}
        </motion.button>
      </div>

      {/* Running app indicator dot */}
      {showRunningIndicator && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[7px] left-1/2 -translate-x-1/2"
        >
          <motion.span
            initial={false}
            animate={{
              scale: isRunning ? 1 : 0,
              opacity: isRunning ? 1 : 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.16,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ backgroundColor: 'var(--dock-indicator)' }}
            className="block h-[4px] w-[4px] rounded-full"
          />
        </div>
      )}
    </div>
  );
}

const MacosMagnificationDock = React.forwardRef<
  HTMLDivElement,
  MacosMagnificationDockProps
>(
  (
    {
      items = DEFAULT_DOCK_ITEMS,
      activeId,
      defaultActiveId,
      onSelect,
      showPreviewWindow = true,
      magnification = 1.56,
      magnificationDistance = 145,
      baseItemSize = 54,
      showTooltips = true,
      showRunningIndicators = true,
      bounceOnClick = true,
      theme = 'auto',
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const rawId = React.useId();
    const instanceId = rawId.replace(/:/g, '');
    const prefersReducedMotion = Boolean(useReducedMotion());

    const safeItems = items.length > 0 ? items : DEFAULT_DOCK_ITEMS;
    const fallbackActiveId =
      defaultActiveId && safeItems.some((item) => item.id === defaultActiveId)
        ? defaultActiveId
        : safeItems[safeItems.length - 1]?.id ?? safeItems[0].id;

    const [internalActiveId, setInternalActiveId] =
      React.useState<string>(fallbackActiveId);
    const currentActiveId = activeId ?? internalActiveId;

    const [runningIds, setRunningIds] = React.useState<string[]>(() => {
      const initial = safeItems
        .filter((item) => item.running !== false)
        .map((item) => item.id);
      if (fallbackActiveId && !initial.includes(fallbackActiveId)) {
        initial.push(fallbackActiveId);
      }
      return initial;
    });

    const [hoveredId, setHoveredId] = React.useState<string | null>(null);
    const [bounceCounts, setBounceCounts] = React.useState<
      Record<string, number>
    >({});

    const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const mouseX = useMotionValue<number>(Infinity);

    const clampedBaseSize = Math.max(40, Math.min(72, baseItemSize));
    const clampedMagnification = Math.max(1, Math.min(2, magnification));
    const magnifiedSize = Math.round(clampedBaseSize * clampedMagnification);
    const clampedDistance = Math.max(80, Math.min(240, magnificationDistance));

    const activeItem =
      safeItems.find((item) => item.id === currentActiveId) ?? safeItems[0];

    const handleActivate = React.useCallback(
      (item: DockAppItem) => {
        if (activeId === undefined) {
          setInternalActiveId(item.id);
        }
        setRunningIds((prev) =>
          prev.includes(item.id) ? prev : [...prev, item.id]
        );
        if (bounceOnClick) {
          setBounceCounts((prev) => ({
            ...prev,
            [item.id]: (prev[item.id] ?? 0) + 1,
          }));
        }
        onSelect?.(item.id, item);
      },
      [activeId, bounceOnClick, onSelect]
    );

    const handleKeyDown = React.useCallback(
      (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        const count = safeItems.length;
        let nextIndex: number | null = null;

        if (e.key === 'ArrowRight') {
          nextIndex = (index + 1) % count;
        } else if (e.key === 'ArrowLeft') {
          nextIndex = (index - 1 + count) % count;
        } else if (e.key === 'Home') {
          nextIndex = 0;
        } else if (e.key === 'End') {
          nextIndex = count - 1;
        }

        if (nextIndex !== null) {
          e.preventDefault();
          buttonRefs.current[nextIndex]?.focus();
        }
      },
      [safeItems.length]
    );

    return (
      <div
        ref={ref}
        data-macos-dock-root=""
        data-theme={theme}
        style={style}
        className={cn(
          'flex w-full flex-col items-center justify-between gap-24 px-4 py-6 text-foreground select-none sm:gap-32',
          theme === 'auto' && 'dark:text-foreground',
          className
        )}
        {...rest}
      >
        <style>{SCOPED_THEME_CSS}</style>

        {/* Floating macOS-style Window Status Preview Card */}
        {showPreviewWindow && activeItem && (
          <section
            aria-label="Active application status"
            aria-live="polite"
            style={{
              backgroundColor: 'var(--dock-card)',
              borderColor: 'var(--dock-card-border)',
              boxShadow: 'var(--dock-card-shadow)',
            }}
            className="w-full max-w-[358px] rounded-[18px] border px-6 pb-6 pt-5"
          >
            {/* Monochrome window chrome dots */}
            <div className="mb-5 flex items-center gap-[7px]" aria-hidden="true">
              <span
                style={{ backgroundColor: 'var(--dock-chrome-dot)' }}
                className="h-[10px] w-[10px] rounded-full"
              />
              <span
                style={{ backgroundColor: 'var(--dock-chrome-dot)' }}
                className="h-[10px] w-[10px] rounded-full"
              />
              <span
                style={{ backgroundColor: 'var(--dock-chrome-dot)' }}
                className="h-[10px] w-[10px] rounded-full"
              />
            </div>

            {/* Overlapping blur + vertical cross-fade app status */}
            <div className="relative min-h-[50px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={activeItem.id}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 5, filter: 'blur(4px)' }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 1, y: 0, filter: 'blur(0px)' }
                  }
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -4, filter: 'blur(4px)' }
                  }
                  transition={{
                    duration: prefersReducedMotion ? 0.1 : 0.17,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <h2
                    style={{ color: 'var(--dock-title)' }}
                    className="text-[15px] font-semibold leading-snug tracking-tight"
                  >
                    {activeItem.statusTitle ?? activeItem.label}
                  </h2>
                  <p
                    style={{ color: 'var(--dock-subtitle)' }}
                    className="mt-1 text-[14px] leading-normal"
                  >
                    {activeItem.statusDescription}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>
        )}

        {/* Interactive Magnification Dock Rail */}
        <div className="flex max-w-full justify-center pt-12">
          <div
            role="toolbar"
            aria-label="Application dock"
            onMouseMove={(e) => {
              if (!prefersReducedMotion) {
                mouseX.set(e.clientX);
              }
            }}
            onMouseLeave={() => {
              mouseX.set(Infinity);
              setHoveredId(null);
            }}
            style={{
              backgroundColor: 'var(--dock-rail)',
              borderColor: 'var(--dock-rail-border)',
              boxShadow: 'var(--dock-rail-rim), var(--dock-rail-shadow)',
            }}
            className="inline-flex items-end gap-[9px] rounded-[22px] border px-2.5 pb-[11px] pt-2"
          >
            {safeItems.map((item, index) => {
              const isRunning =
                runningIds.includes(item.id) || item.id === currentActiveId;
              return (
                <React.Fragment key={item.id}>
                  {item.dividerBefore && index > 0 && (
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      style={{
                        height: Math.round(clampedBaseSize * 0.56),
                        backgroundColor: 'var(--dock-divider)',
                      }}
                      className="mx-1 w-px shrink-0 self-center"
                    />
                  )}
                  <DockIconTile
                    item={item}
                    index={index}
                    mouseX={mouseX}
                    baseSize={clampedBaseSize}
                    magnifiedSize={magnifiedSize}
                    distance={clampedDistance}
                    isActive={item.id === currentActiveId}
                    isRunning={isRunning}
                    isHovered={hoveredId === item.id}
                    showTooltip={showTooltips}
                    showRunningIndicator={showRunningIndicators}
                    bounceTick={bounceCounts[item.id] ?? 0}
                    bounceOnClick={bounceOnClick}
                    reducedMotion={prefersReducedMotion}
                    tooltipId={`${instanceId}-tooltip-${item.id}`}
                    buttonRef={(el) => {
                      buttonRefs.current[index] = el;
                    }}
                    onHoverChange={setHoveredId}
                    onActivate={handleActivate}
                    onKeyDown={handleKeyDown}
                  />
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);

MacosMagnificationDock.displayName = 'MacosMagnificationDock';

export {
  MacosMagnificationDock,
  MacosMagnificationDock as component,
  MacosMagnificationDock as Component,
};
export default MacosMagnificationDock;
