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
import {
  Calendar,
  FileText,
  Inbox,
  Music,
  SquareTerminal,
  Sun,
} from 'lucide-react';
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
    running: false,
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
    running: false,
  },
  {
    id: 'terminal',
    label: 'Terminal',
    icon: 'terminal',
    statusDescription: 'pnpm dev running on :3457',
    running: false,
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

const SPRING_CONFIG = {
  mass: 0.14,
  stiffness: 240,
  damping: 18,
};

const LIGHT_THEME_VARS: React.CSSProperties = {
  ['--background' as string]: '40 20% 98%',
  ['--foreground' as string]: '28 14% 10%',
  ['--card' as string]: '0 0% 100%',
  ['--card-foreground' as string]: '28 14% 10%',
  ['--popover' as string]: '0 0% 100%',
  ['--popover-foreground' as string]: '28 14% 10%',
  ['--muted' as string]: '36 12% 93%',
  ['--muted-foreground' as string]: '30 8% 44%',
  ['--secondary' as string]: '36 12% 94%',
  ['--secondary-foreground' as string]: '28 14% 14%',
  ['--accent' as string]: '36 10% 90%',
  ['--accent-foreground' as string]: '28 14% 10%',
  ['--border' as string]: '34 10% 84%',
  ['--ring' as string]: '28 14% 20%',
  ['--destructive' as string]: '2 54% 46%',
  ['--destructive-foreground' as string]: '0 0% 98%',
};

const DARK_THEME_VARS: React.CSSProperties = {
  ['--background' as string]: '36 20% 6%',
  ['--foreground' as string]: '36 16% 94%',
  ['--card' as string]: '36 15% 10%',
  ['--card-foreground' as string]: '36 16% 94%',
  ['--popover' as string]: '34 12% 13%',
  ['--popover-foreground' as string]: '36 16% 94%',
  ['--muted' as string]: '34 10% 15%',
  ['--muted-foreground' as string]: '34 7% 54%',
  ['--secondary' as string]: '34 10% 14%',
  ['--secondary-foreground' as string]: '36 16% 94%',
  ['--accent' as string]: '34 10% 18%',
  ['--accent-foreground' as string]: '36 16% 96%',
  ['--border' as string]: '34 9% 21%',
  ['--ring' as string]: '36 16% 78%',
  ['--destructive' as string]: '2 48% 39%',
  ['--destructive-foreground' as string]: '0 0% 98%',
};

function renderDockIcon(icon: DockIconName | React.ReactNode) {
  if (typeof icon !== 'string') {
    return icon;
  }

  const iconProps = {
    className: 'h-full w-full',
    strokeWidth: 1.75,
    'aria-hidden': true as const,
  };

  switch (icon) {
    case 'inbox':
      return <Inbox {...iconProps} />;
    case 'calendar':
      return <Calendar {...iconProps} />;
    case 'notes':
      return <FileText {...iconProps} />;
    case 'music':
      return <Music {...iconProps} />;
    case 'terminal':
      return <SquareTerminal {...iconProps} />;
    case 'settings':
      return <Sun {...iconProps} />;
    default:
      return <Sun {...iconProps} />;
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
      { y: [0, -16, 0] },
      {
        duration: 0.34,
        times: [0, 0.42, 1],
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
    const normalized = Math.cos((dist / distance) * (Math.PI / 2));
    return baseSize + (magnifiedSize - baseSize) * normalized;
  });

  const size = useSpring(targetSize, SPRING_CONFIG);
  const iconSize = useTransform(size, [baseSize, magnifiedSize], [
    Math.round(baseSize * 0.42),
    Math.round(magnifiedSize * 0.42),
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
        {/* Static centered tooltip anchor wrapper (separated from Framer y animation) */}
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
                  transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
                  className="whitespace-nowrap rounded-lg border border-border bg-popover px-2.5 py-1 text-xs font-medium tracking-tight text-popover-foreground shadow-md"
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
          className={cn(
            'group relative flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            (isHovered || isActive) && 'bg-accent text-foreground'
          )}
        >
          <motion.span
            className="flex items-center justify-center"
            style={{
              width: reducedMotion ? Math.round(baseSize * 0.42) : iconSize,
              height: reducedMotion ? Math.round(baseSize * 0.42) : iconSize,
            }}
          >
            {renderDockIcon(item.icon)}
          </motion.span>

          {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-background bg-destructive px-1 text-[11px] font-semibold leading-none tabular-nums text-destructive-foreground shadow-sm"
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
          className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2"
        >
          <motion.span
            initial={false}
            animate={{
              scale: isRunning ? 1 : 0,
              opacity: isRunning ? (isActive ? 1 : 0.72) : 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="block h-1 w-1 rounded-full bg-muted-foreground"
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
      magnification = 1.52,
      magnificationDistance = 140,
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
        .filter((item) => item.running)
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

    const themeStyle: React.CSSProperties | undefined =
      theme === 'light'
        ? LIGHT_THEME_VARS
        : theme === 'dark'
          ? DARK_THEME_VARS
          : undefined;

    return (
      <div
        ref={ref}
        data-theme={theme}
        style={{ ...themeStyle, ...style }}
        className={cn(
          'flex w-full flex-col items-center justify-between gap-20 px-4 py-6 text-foreground select-none sm:gap-28',
          theme === 'auto' && 'dark:text-foreground',
          className
        )}
        {...rest}
      >
        {/* Floating macOS-style Window Status Preview Card */}
        {showPreviewWindow && activeItem && (
          <section
            aria-label="Active application status"
            aria-live="polite"
            className={cn(
              'w-full max-w-[358px] rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-lg',
              theme === 'auto' && 'dark:shadow-2xl'
            )}
          >
            {/* Monochrome window chrome dots */}
            <div className="mb-5 flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-muted" />
              <span className="h-2.5 w-2.5 rounded-full bg-muted" />
              <span className="h-2.5 w-2.5 rounded-full bg-muted" />
            </div>

            {/* Cross-fading app title & status description */}
            <div className="relative min-h-[52px]">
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
                    duration: prefersReducedMotion ? 0.1 : 0.18,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <h2 className="text-[15px] font-semibold leading-snug tracking-tight text-card-foreground">
                    {activeItem.statusTitle ?? activeItem.label}
                  </h2>
                  <p className="mt-1.5 text-sm leading-normal text-muted-foreground">
                    {activeItem.statusDescription}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>
        )}

        {/* Interactive Magnification Dock Bar */}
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
            className={cn(
              'inline-flex items-end gap-2 rounded-[20px] border border-border bg-secondary px-2.5 pb-3 pt-2 shadow-xl',
              theme === 'auto' && 'dark:shadow-2xl'
            )}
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
                      className="mx-1 w-px shrink-0 self-center bg-border"
                      style={{ height: Math.round(clampedBaseSize * 0.62) }}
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