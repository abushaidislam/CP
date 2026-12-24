'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type WorkflowThemeMode = 'auto' | 'light' | 'dark';
export type WorkflowCardRadius = 'md' | 'lg' | 'xl';

export interface FrameworkToolItem {
  id: string;
  name: string;
  role: string;
  slot: 'top' | 'left' | 'right' | 'bottom' | 'extra';
  brandKey: 'vector' | 'kinetic' | 'collab' | 'motion' | 'tokens';
}

export interface ExportSourceItem {
  id: string;
  name: string;
  statusLabel: string;
  streamKey: 'left' | 'center' | 'right';
  brandKey: 'flare' | 'prism' | 'grid';
}

export interface WorkflowFrameworkCardsProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Heading for the left card */
  frameworkTitle?: string;
  /** Description for the left card */
  frameworkDescription?: string;
  /** Heading for the right card */
  exportTitle?: string;
  /** Description for the right card */
  exportDescription?: string;
  /** Color theme mode */
  theme?: WorkflowThemeMode;
  /** Corner radius preset for the outer cards */
  cardRadius?: WorkflowCardRadius;
  /** Show subtle animated signal pulses along active connectors */
  animatePulses?: boolean;
  /** Show subtle decorative micro-grid squares in the export diagram */
  showConnectorGrid?: boolean;
  /** Optional custom framework tools */
  tools?: FrameworkToolItem[];
  /** Optional custom export sources */
  sources?: ExportSourceItem[];
  /** Callback when a framework tool is selected */
  onSelectTool?: (toolId: string) => void;
  /** Callback when an export source or stream is selected */
  onSelectSource?: (sourceId: string) => void;
}

const DEFAULT_TOOLS: FrameworkToolItem[] = [
  {
    id: 'vector-kit',
    name: 'Vectra Studio',
    role: 'UI Design & Tokens',
    slot: 'top',
    brandKey: 'vector',
  },
  {
    id: 'kinetic-proto',
    name: 'Formera',
    role: 'Interactive Prototyping',
    slot: 'left',
    brandKey: 'kinetic',
  },
  {
    id: 'team-sync',
    name: 'ChromaChat',
    role: 'Design Critiques',
    slot: 'right',
    brandKey: 'collab',
  },
  {
    id: 'motion-lab',
    name: 'MotiFX',
    role: 'Motion Sequences',
    slot: 'bottom',
    brandKey: 'motion',
  },
];

const EXTRA_TOOL: FrameworkToolItem = {
  id: 'token-sync',
  name: 'Nuvora Sync',
  role: 'Live Token Bridge',
  slot: 'extra',
  brandKey: 'tokens',
};

const DEFAULT_SOURCES: ExportSourceItem[] = [
  {
    id: 'flarebase',
    name: 'Flarebase',
    statusLabel: 'Updated Data',
    streamKey: 'left',
    brandKey: 'flare',
  },
  {
    id: 'chromia',
    name: 'Chromia',
    statusLabel: 'New Data',
    streamKey: 'center',
    brandKey: 'prism',
  },
  {
    id: 'gridbase',
    name: 'Gridbase',
    statusLabel: 'Old Data',
    streamKey: 'right',
    brandKey: 'grid',
  },
];

const SPRING_TACTILE = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
  mass: 0.9,
};

const RADIUS_MAP: Record<WorkflowCardRadius, string> = {
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  xl: 'rounded-3xl',
};

/** Symmetric 4-loop geometric knot emblem (copyright-safe original mark) */
function HubKnotMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={cn('h-5 w-5', className)}
    >
      <circle cx="14" cy="9.2" r="4.2" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="14" cy="18.8" r="4.2" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="9.2" cy="14" r="4.2" stroke="currentColor" strokeWidth="1.65" />
      <circle cx="18.8" cy="14" r="4.2" stroke="currentColor" strokeWidth="1.65" />
    </svg>
  );
}

/** Header icon for Card 1: architectural frame grid mark */
function FrameworkHeaderIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn('h-5 w-5', className)}
    >
      <path
        d="M6.5 3V17M13.5 3V17M3 6.5H17M3 13.5H17"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Header icon for Card 2: tilted stacked export sheet mark */
function ExportHeaderIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={cn('h-5 w-5', className)}
    >
      <path
        d="M6.2 4.4L13.2 2.8L16.4 13.6L9.4 15.2L6.2 4.4Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M6.6 6.2L3.8 14.8L12.6 16.4"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Compact document glyph used inside the data-status pills */
function MiniDocIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={cn('h-3 w-3', className)}
    >
      <path
        d="M3.5 2H7L9 4V10H3.5V2Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M5 6H7.5M5 8H7"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Copyright-safe original geometric tool marks echoing the reference color rhythm */
function ToolBrandMark({
  brandKey,
  className,
}: {
  brandKey: FrameworkToolItem['brandKey'];
  className?: string;
}) {
  switch (brandKey) {
    case 'vector':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={cn('h-6 w-6', className)}
        >
          <path
            d="M9 5.5C9 4.12 10.12 3 11.5 3H14V8H11.5C10.12 8 9 6.88 9 5.5Z"
            fill="#F24E1E"
          />
          <path
            d="M14 3H16.5C17.88 3 19 4.12 19 5.5C19 6.88 17.88 8 16.5 8H14V3Z"
            fill="#FF7262"
          />
          <path
            d="M9 10.5C9 9.12 10.12 8 11.5 8H14V13H11.5C10.12 13 9 11.88 9 10.5Z"
            fill="#A259FF"
          />
          <circle cx="16.5" cy="10.5" r="2.5" fill="#1ABCFE" />
          <path
            d="M9 15.5C9 14.12 10.12 13 11.5 13H14V15.5C14 16.88 12.88 18 11.5 18C10.12 18 9 16.88 9 15.5Z"
            fill="#0ACF83"
          />
          <path
            d="M11.5 18H14V21.5C14 23.16 12.66 24.5 11 24.5C9.9 24.5 9 23.6 9 22.5V20.5C9 19.12 10.12 18 11.5 18Z"
            fill="#0ACF83"
            fillOpacity="0.85"
          />
        </svg>
      );
    case 'kinetic':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={cn('h-6 w-6', className)}
        >
          <path
            d="M7 5H21L15.5 11.5H21L13.5 18.5V23L7 16.5V11.5H12.5L7 5Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'collab':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={cn('h-6 w-6', className)}
        >
          <rect x="6" y="11.2" width="5.5" height="2.6" rx="1.3" fill="#36C5F0" />
          <circle cx="10.2" cy="8.5" r="1.4" fill="#36C5F0" />
          <rect x="14.2" y="6" width="2.6" height="5.5" rx="1.3" fill="#2EB67D" />
          <circle cx="19.5" cy="10.2" r="1.4" fill="#2EB67D" />
          <rect x="16.5" y="14.2" width="5.5" height="2.6" rx="1.3" fill="#ECB22E" />
          <circle cx="17.8" cy="19.5" r="1.4" fill="#ECB22E" />
          <rect x="11.2" y="16.5" width="2.6" height="5.5" rx="1.3" fill="#E01E5A" />
          <circle cx="8.5" cy="17.8" r="1.4" fill="#E01E5A" />
        </svg>
      );
    case 'motion':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={cn('h-7 w-7', className)}
        >
          <rect x="2" y="2" width="24" height="24" rx="6" fill="#171147" />
          <path
            d="M7.8 19L10.6 9.5H12.3L15.1 19H13.3L12.7 16.8H10.1L9.5 19H7.8ZM10.5 15.3H12.3L11.4 11.9L10.5 15.3Z"
            fill="#A5A2FF"
          />
          <path
            d="M16.2 15.4C16.2 13.4 17.5 12.1 19.3 12.1C21.1 12.1 22.1 13.3 22.1 15.2V15.9H17.8C17.9 17 18.6 17.7 19.7 17.7C20.5 17.7 21.1 17.4 21.5 16.9L22.2 18C21.5 18.7 20.6 19.1 19.5 19.1C17.4 19.1 16.2 17.6 16.2 15.4ZM17.8 14.7H20.6C20.5 13.8 20 13.3 19.2 13.3C18.4 13.3 17.9 13.9 17.8 14.7Z"
            fill="#A5A2FF"
          />
        </svg>
      );
    case 'tokens':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={cn('h-6 w-6', className)}
        >
          <rect x="5" y="5" width="8" height="8" rx="2.2" fill="#2563EB" />
          <rect x="15" y="5" width="8" height="8" rx="4" fill="#10B981" />
          <rect x="5" y="15" width="8" height="8" rx="4" fill="#F59E0B" />
          <rect x="15" y="15" width="8" height="8" rx="2.2" fill="#8B5CF6" />
        </svg>
      );
  }
}

/** Copyright-safe original source icons for the Easy Export pills */
function ExportSourceIcon({
  brandKey,
  className,
}: {
  brandKey: ExportSourceItem['brandKey'];
  className?: string;
}) {
  switch (brandKey) {
    case 'flare':
      return (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className={cn('h-4 w-4 shrink-0', className)}
        >
          <path d="M5.2 14.5L7.4 3.8L10.8 10.2L5.2 14.5Z" fill="#FFA000" />
          <path d="M5.2 14.5L13.5 6.8L15 14.8L10 17.4L5.2 14.5Z" fill="#FFCA28" />
          <path
            d="M5.2 14.5L10.8 10.2L15 14.8L10 17.4L5.2 14.5Z"
            fill="#F57C00"
            fillOpacity="0.65"
          />
        </svg>
      );
    case 'prism':
      return (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className={cn('h-4 w-4 shrink-0', className)}
        >
          <path
            d="M10 2.5C13.1 2.5 15.8 4.4 16.9 7.1H10C8.4 7.1 7.1 8.4 7.1 10L4.1 4.9C5.5 3.4 7.6 2.5 10 2.5Z"
            fill="#EA4335"
          />
          <path
            d="M16.9 7.1C17.3 8 17.5 9 17.5 10C17.5 13.7 14.8 16.8 11.3 17.4L12.9 10C12.9 8.4 11.6 7.1 10 7.1H16.9Z"
            fill="#FBBC05"
          />
          <path
            d="M4.1 4.9L7.1 10C7.1 11.6 8.4 12.9 10 12.9C11.1 12.9 12 12.3 12.5 11.4L11.3 17.4C10.9 17.5 10.4 17.5 10 17.5C5.9 17.5 2.5 14.1 2.5 10C2.5 8 3.1 6.2 4.1 4.9Z"
            fill="#34A853"
          />
          <circle
            cx="10"
            cy="10"
            r="2.6"
            fill="#4285F4"
            stroke="#FFFFFF"
            strokeWidth="0.9"
          />
        </svg>
      );
    case 'grid':
      return (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className={cn('h-4 w-4 shrink-0', className)}
        >
          <path d="M9.6 3.6L16.5 6.5L10 9.4L3.5 6.5L9.6 3.6Z" fill="#FCB400" />
          <path d="M10.5 10.3L16.8 7.5V13.8L10.5 16.6V10.3Z" fill="#18BFFF" />
          <path d="M9.5 10.3L3.2 7.5V13.8L9.5 16.6V10.3Z" fill="#F82B60" />
        </svg>
      );
  }
}

/** Shared double-bezel circular hub medallion used in both cards */
function HubMedallion({
  patternId,
  active,
  pulsing,
  label,
  onClick,
  prefersReducedMotion,
  isDarkForced,
  isLightForced,
}: {
  patternId: string;
  active: boolean;
  pulsing: boolean;
  label: string;
  onClick: () => void;
  prefersReducedMotion: boolean | null;
  isDarkForced: boolean;
  isLightForced: boolean;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
      transition={SPRING_TACTILE}
      className={cn(
        'group relative z-20 flex h-20 w-20 items-center justify-center rounded-full border p-1.5 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        isLightForced
          ? 'border-zinc-200 bg-white text-zinc-900'
          : isDarkForced
            ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
            : 'border-border bg-card text-foreground dark:border-zinc-700 dark:bg-zinc-900'
      )}
    >
      {/* Recessed textured inner bezel ring */}
      <span
        aria-hidden="true"
        className={cn(
          'relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border',
          isLightForced
            ? 'border-zinc-200 bg-zinc-100'
            : isDarkForced
              ? 'border-zinc-800 bg-zinc-800'
              : 'border-border bg-muted dark:border-zinc-800 dark:bg-zinc-800'
        )}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={patternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 6 0 L 0 0 0 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.6"
                strokeOpacity="0.35"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>

        {/* Inner elevated cap */}
        <span
          className={cn(
            'relative z-10 flex h-11 w-11 items-center justify-center rounded-full border shadow-sm',
            isLightForced
              ? 'border-zinc-200 bg-white text-zinc-800'
              : isDarkForced
                ? 'border-zinc-700 bg-zinc-950 text-zinc-100'
                : 'border-border bg-card text-foreground dark:border-zinc-700 dark:bg-zinc-950'
          )}
        >
          <motion.span
            animate={
              pulsing && !prefersReducedMotion
                ? { rotate: [0, 90] }
                : { rotate: 0 }
            }
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center"
          >
            <HubKnotMark />
          </motion.span>
        </span>
      </span>

      {/* Crisp selection ring without artificial glow */}
      {active && (
        <motion.span
          aria-hidden="true"
          initial={prefersReducedMotion ? false : { scale: 0.92, opacity: 0 }}
          animate={{ scale: 1.08, opacity: 1 }}
          transition={SPRING_TACTILE}
          className={cn(
            'pointer-events-none absolute -inset-1 rounded-full border',
            isLightForced
              ? 'border-zinc-400'
              : isDarkForced
                ? 'border-zinc-500'
                : 'border-foreground opacity-30 dark:border-zinc-400'
          )}
        />
      )}
    </motion.button>
  );
}

export const WorkflowFrameworkCards = React.forwardRef<
  HTMLElement,
  WorkflowFrameworkCardsProps
>(function WorkflowFrameworkCards(
  {
    frameworkTitle = 'Designer Framework',
    frameworkDescription = 'Optimize your work with all the best resources available to assist designers on the go with the best resources',
    exportTitle = 'Easy export',
    exportDescription = 'Easily streamline all your existing and new data from popular applications instantly without any added hidden fee',
    theme = 'auto',
    cardRadius = 'lg',
    animatePulses = true,
    showConnectorGrid = true,
    tools = DEFAULT_TOOLS,
    sources = DEFAULT_SOURCES,
    onSelectTool,
    onSelectSource,
    className,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = React.useId();
  const uid = React.useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);

  const [activeToolId, setActiveToolId] = React.useState<string | null>(null);
  const [extraSlotAdded, setExtraSlotAdded] = React.useState(false);
  const [hubPulseTick, setHubPulseTick] = React.useState(0);

  const [activeSourceId, setActiveSourceId] = React.useState<string | null>(
    null
  );
  const [exportPulseTick, setExportPulseTick] = React.useState(0);

  const isLightForced = theme === 'light';
  const isDarkForced = theme === 'dark';

  const cardSurfaceClass = isLightForced
    ? 'border-zinc-200 bg-white text-zinc-900 shadow-sm'
    : isDarkForced
      ? 'border-zinc-800 bg-zinc-950 text-zinc-50 shadow-md'
      : 'border-border bg-card text-card-foreground shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50';

  const mutedTextClass = isLightForced
    ? 'text-zinc-500'
    : isDarkForced
      ? 'text-zinc-400'
      : 'text-muted-foreground dark:text-zinc-400';

  const recessedOuterClass = isLightForced
    ? 'border-zinc-200 bg-white text-zinc-600 shadow-xs'
    : isDarkForced
      ? 'border-zinc-800 bg-zinc-900 text-zinc-400'
      : 'border-border bg-card text-muted-foreground dark:border-zinc-800 dark:bg-zinc-900';

  const recessedInnerClass = isLightForced
    ? 'border-zinc-200 bg-zinc-100'
    : isDarkForced
      ? 'border-zinc-800 bg-zinc-950'
      : 'border-border bg-muted dark:border-zinc-800 dark:bg-zinc-950';

  const elevatedTileClass = isLightForced
    ? 'border-zinc-200 bg-white text-zinc-900 shadow-sm'
    : isDarkForced
      ? 'border-zinc-800 bg-zinc-900 text-zinc-100 shadow-sm'
      : 'border-border bg-card text-foreground shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100';

  const dashedBoxClass = isLightForced
    ? 'border-zinc-300'
    : isDarkForced
      ? 'border-zinc-700'
      : 'border-border dark:border-zinc-700';

  const connectorLineColor = isLightForced
    ? '#D4D4D8'
    : isDarkForced
      ? '#3F3F46'
      : 'currentColor';

  const toolBySlot = React.useMemo(() => {
    const map: Partial<Record<FrameworkToolItem['slot'], FrameworkToolItem>> =
      {};
    for (const item of tools) {
      map[item.slot] = item;
    }
    return map;
  }, [tools]);

  const sourceByStream = React.useMemo(() => {
    const map: Partial<
      Record<ExportSourceItem['streamKey'], ExportSourceItem>
    > = {};
    for (const item of sources) {
      map[item.streamKey] = item;
    }
    return map;
  }, [sources]);

  const handleToolClick = (tool: FrameworkToolItem) => {
    const next = activeToolId === tool.id ? null : tool.id;
    setActiveToolId(next);
    if (next) {
      setHubPulseTick((t) => t + 1);
      onSelectTool?.(next);
    }
  };

  const handleAddNewToggle = () => {
    setExtraSlotAdded((prev) => {
      const next = !prev;
      if (next) {
        setActiveToolId(EXTRA_TOOL.id);
        setHubPulseTick((t) => t + 1);
        onSelectTool?.(EXTRA_TOOL.id);
      } else if (activeToolId === EXTRA_TOOL.id) {
        setActiveToolId(null);
      }
      return next;
    });
  };

  const handleFrameworkHubClick = () => {
    setActiveToolId(null);
    setHubPulseTick((t) => t + 1);
  };

  const handleSourceClick = (source: ExportSourceItem) => {
    const next = activeSourceId === source.id ? null : source.id;
    setActiveSourceId(next);
    if (next) {
      setExportPulseTick((t) => t + 1);
      onSelectSource?.(next);
    }
  };

  const handleExportHubClick = () => {
    setActiveSourceId(null);
    setExportPulseTick((t) => t + 1);
  };

  const activeTool =
    activeToolId === EXTRA_TOOL.id
      ? EXTRA_TOOL
      : tools.find((t) => t.id === activeToolId) ?? null;

  const activeSource =
    sources.find((s) => s.id === activeSourceId) ?? null;

  const renderCardinalTile = (slot: 'top' | 'left' | 'right' | 'bottom') => {
    const tool = toolBySlot[slot];
    if (!tool) {
      return (
        <div
          className={cn(
            'aspect-square rounded-2xl border p-1.5',
            recessedOuterClass
          )}
        >
          <div
            className={cn(
              'h-full w-full rounded-xl border',
              recessedInnerClass
            )}
          />
        </div>
      );
    }

    const isSelected = activeToolId === tool.id;

    return (
      <motion.button
        type="button"
        onClick={() => handleToolClick(tool)}
        aria-pressed={isSelected}
        aria-label={`${tool.name} — ${tool.role}`}
        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
        transition={SPRING_TACTILE}
        className={cn(
          'group relative z-10 flex aspect-square items-center justify-center rounded-2xl border p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          elevatedTileClass,
          isSelected &&
            (isLightForced
              ? 'border-zinc-400 shadow-md'
              : isDarkForced
                ? 'border-zinc-500 shadow-md'
                : 'border-foreground shadow-md dark:border-zinc-400')
        )}
      >
        <span
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-xl border border-dashed',
            dashedBoxClass
          )}
        >
          <ToolBrandMark brandKey={tool.brandKey} />
        </span>
      </motion.button>
    );
  };

  const renderRecessedTile = (
    content?: React.ReactNode,
    keySuffix?: string
  ) => (
    <div
      className={cn(
        'relative flex aspect-square items-center justify-center rounded-2xl border p-1.5',
        recessedOuterClass
      )}
    >
      {/* Inner recessed textured dish matching the reference corner tiles */}
      <div
        className={cn(
          'relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl border',
          recessedInnerClass
        )}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={`${uid}-linen-${keySuffix ?? 'a'}`}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 5 0 L 0 0 0 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.5"
                strokeOpacity="0.45"
              />
            </pattern>
          </defs>
          <rect
            width="100%"
            height="100%"
            fill={`url(#${uid}-linen-${keySuffix ?? 'a'})`}
          />
        </svg>
        <div className="relative z-10 flex items-center justify-center">
          {content}
        </div>
      </div>
    </div>
  );

  const leftSource = sourceByStream.left;
  const centerSource = sourceByStream.center;
  const rightSource = sourceByStream.right;

  const isLeftActive = activeSourceId === leftSource?.id;
  const isCenterActive = activeSourceId === centerSource?.id;
  const isRightActive = activeSourceId === rightSource?.id;

  return (
    <section
      ref={ref}
      aria-label="Workflow framework and data export capabilities"
      className={cn('w-full tabular-nums', className)}
      {...rest}
    >
      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
        {/* ============================================================
            CARD 1: DESIGNER FRAMEWORK
        ============================================================ */}
        <article
          className={cn(
            'relative flex flex-col justify-between overflow-hidden border p-6 sm:p-7',
            RADIUS_MAP[cardRadius],
            cardSurfaceClass
          )}
        >
          {/* Header */}
          <header className="relative z-10 max-w-md space-y-2.5">
            <div className={cn('inline-flex items-center', mutedTextClass)}>
              <FrameworkHeaderIcon />
            </div>
            <h3 className="font-serif text-xl font-normal tracking-tight sm:text-2xl">
              {frameworkTitle}
            </h3>
            <p className={cn('text-sm leading-relaxed', mutedTextClass)}>
              {frameworkDescription}
            </p>
          </header>

          {/* 3x3 Interactive Hub Grid */}
          <div className="relative mt-8 flex flex-1 items-center justify-center">
            <div className="relative mx-auto w-full max-w-sm">
              {/* Hairline Cardinal Connectors */}
              <svg
                viewBox="0 0 300 300"
                fill="none"
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 h-full w-full',
                  !isLightForced &&
                    !isDarkForced &&
                    'text-border dark:text-zinc-700'
                )}
              >
                <line
                  x1="150"
                  y1="72"
                  x2="150"
                  y2="228"
                  stroke={connectorLineColor}
                  strokeWidth="1.2"
                />
                <line
                  x1="72"
                  y1="150"
                  x2="228"
                  y2="150"
                  stroke={connectorLineColor}
                  strokeWidth="1.2"
                />

                {/* Animated pulse dots on interaction */}
                {animatePulses && !prefersReducedMotion && (
                  <>
                    <motion.circle
                      key={`v-top-${hubPulseTick}-${activeToolId ?? 'all'}`}
                      cx="150"
                      r="2.6"
                      fill="currentColor"
                      initial={{ cy: 94, opacity: 0 }}
                      animate={
                        activeTool?.slot === 'top' || hubPulseTick > 0
                          ? { cy: [94, 130], opacity: [0, 0.9, 0] }
                          : { cy: 94, opacity: 0 }
                      }
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.circle
                      key={`v-bot-${hubPulseTick}-${activeToolId ?? 'all'}`}
                      cx="150"
                      r="2.6"
                      fill="currentColor"
                      initial={{ cy: 206, opacity: 0 }}
                      animate={
                        activeTool?.slot === 'bottom' || hubPulseTick > 0
                          ? { cy: [206, 170], opacity: [0, 0.9, 0] }
                          : { cy: 206, opacity: 0 }
                      }
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.circle
                      key={`h-left-${hubPulseTick}-${activeToolId ?? 'all'}`}
                      cy="150"
                      r="2.6"
                      fill="currentColor"
                      initial={{ cx: 94, opacity: 0 }}
                      animate={
                        activeTool?.slot === 'left' || hubPulseTick > 0
                          ? { cx: [94, 130], opacity: [0, 0.9, 0] }
                          : { cx: 94, opacity: 0 }
                      }
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.circle
                      key={`h-right-${hubPulseTick}-${activeToolId ?? 'all'}`}
                      cy="150"
                      r="2.6"
                      fill="currentColor"
                      initial={{ cx: 206, opacity: 0 }}
                      animate={
                        activeTool?.slot === 'right' || hubPulseTick > 0
                          ? { cx: [206, 170], opacity: [0, 0.9, 0] }
                          : { cx: 206, opacity: 0 }
                      }
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </>
                )}
              </svg>

              {/* 3x3 Grid Cells */}
              <div className="relative z-10 grid grid-cols-3 gap-3.5 sm:gap-4">
                {/* Row 1, Col 1: Add New recessed tile */}
                {renderRecessedTile(
                  <motion.button
                    type="button"
                    onClick={handleAddNewToggle}
                    aria-pressed={extraSlotAdded}
                    whileHover={
                      prefersReducedMotion ? undefined : { scale: 1.04 }
                    }
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 0.96 }
                    }
                    transition={SPRING_TACTILE}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isLightForced
                        ? 'border-zinc-200 bg-white text-zinc-600'
                        : isDarkForced
                          ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                          : 'border-border bg-card text-muted-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                    )}
                  >
                    {extraSlotAdded ? 'Added' : 'Add New'}
                  </motion.button>,
                  'tl'
                )}

                {/* Row 1, Col 2: Top cardinal tool */}
                {renderCardinalTile('top')}

                {/* Row 1, Col 3: Top-right slot (dot or newly added tool) */}
                {extraSlotAdded ? (
                  <motion.button
                    type="button"
                    onClick={() => handleToolClick(EXTRA_TOOL)}
                    aria-pressed={activeToolId === EXTRA_TOOL.id}
                    aria-label={`${EXTRA_TOOL.name} — ${EXTRA_TOOL.role}`}
                    initial={
                      prefersReducedMotion
                        ? false
                        : { scale: 0.92, opacity: 0 }
                    }
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 0.97 }
                    }
                    transition={SPRING_TACTILE}
                    className={cn(
                      'relative z-10 flex aspect-square items-center justify-center rounded-2xl border p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      elevatedTileClass,
                      activeToolId === EXTRA_TOOL.id &&
                        (isLightForced
                          ? 'border-zinc-400 shadow-md'
                          : isDarkForced
                            ? 'border-zinc-500 shadow-md'
                            : 'border-foreground shadow-md dark:border-zinc-400')
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-12 w-12 items-center justify-center rounded-xl border border-dashed',
                        dashedBoxClass
                      )}
                    >
                      <ToolBrandMark brandKey={EXTRA_TOOL.brandKey} />
                    </span>
                  </motion.button>
                ) : (
                  renderRecessedTile(
                    <button
                      type="button"
                      onClick={handleAddNewToggle}
                      aria-label="Activate extra integration slot"
                      className={cn(
                        'h-3.5 w-3.5 rounded-full border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isLightForced
                          ? 'border-zinc-200 bg-white'
                          : isDarkForced
                            ? 'border-zinc-600 bg-zinc-200'
                            : 'border-border bg-card dark:border-zinc-600 dark:bg-zinc-200'
                      )}
                    />,
                    'tr'
                  )
                )}

                {/* Row 2, Col 1: Left cardinal tool */}
                {renderCardinalTile('left')}

                {/* Row 2, Col 2: Central Hub Medallion */}
                <div className="flex aspect-square items-center justify-center">
                  <HubMedallion
                    patternId={`${uid}-hub-left`}
                    active={activeToolId !== null}
                    pulsing={hubPulseTick > 0}
                    label="Sync designer framework hub"
                    onClick={handleFrameworkHubClick}
                    prefersReducedMotion={prefersReducedMotion}
                    isDarkForced={isDarkForced}
                    isLightForced={isLightForced}
                  />
                </div>

                {/* Row 2, Col 3: Right cardinal tool */}
                {renderCardinalTile('right')}

                {/* Row 3, Col 1: Empty recessed tile */}
                {renderRecessedTile(undefined, 'bl')}

                {/* Row 3, Col 2: Bottom cardinal tool */}
                {renderCardinalTile('bottom')}

                {/* Row 3, Col 3: Empty recessed tile */}
                {renderRecessedTile(undefined, 'br')}
              </div>
            </div>
          </div>

          {/* Screen-reader live status announcement */}
          <span className="sr-only" aria-live="polite">
            {activeTool
              ? `Selected ${activeTool.name}: ${activeTool.role}`
              : 'All framework tools connected to hub'}
          </span>
        </article>

        {/* ============================================================
            CARD 2: EASY EXPORT
        ============================================================ */}
        <article
          className={cn(
            'relative flex flex-col justify-between overflow-hidden border p-6 sm:p-7',
            RADIUS_MAP[cardRadius],
            cardSurfaceClass
          )}
        >
          {/* Header */}
          <header className="relative z-10 max-w-md space-y-2.5">
            <div className={cn('inline-flex items-center', mutedTextClass)}>
              <ExportHeaderIcon />
            </div>
            <h3 className="font-serif text-xl font-normal tracking-tight sm:text-2xl">
              {exportTitle}
            </h3>
            <p className={cn('text-sm leading-relaxed', mutedTextClass)}>
              {exportDescription}
            </p>
          </header>

          {/* Radial Data Export Diagram */}
          <div className="relative mt-8 flex min-h-72 flex-1 flex-col justify-between">
            {/* Background Concentric Rings, Vertical Pipelines & Micro-Grid Squares */}
            <svg
              viewBox="0 0 400 310"
              fill="none"
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-0 h-full w-full',
                !isLightForced &&
                  !isDarkForced &&
                  'text-border dark:text-zinc-700'
              )}
            >
              {/* Concentric radar rings centered at hub (200, 245) */}
              <circle
                cx="200"
                cy="245"
                r="62"
                stroke={connectorLineColor}
                strokeWidth="1"
                strokeOpacity="0.6"
              />
              <circle
                cx="200"
                cy="245"
                r="108"
                stroke={connectorLineColor}
                strokeWidth="1"
                strokeOpacity="0.55"
              />
              <circle
                cx="200"
                cy="245"
                r="156"
                stroke={connectorLineColor}
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              <circle
                cx="200"
                cy="245"
                r="204"
                stroke={connectorLineColor}
                strokeWidth="1"
                strokeOpacity="0.3"
              />

              {/* Vertical pipeline tracks aligned to the 3 source columns (86, 200, 314) */}
              <line
                x1="86"
                y1="44"
                x2="86"
                y2="178"
                stroke={connectorLineColor}
                strokeWidth={isLeftActive ? '1.6' : '1'}
                strokeOpacity={isLeftActive ? '1' : '0.75'}
              />
              <line
                x1="200"
                y1="44"
                x2="200"
                y2="206"
                stroke={connectorLineColor}
                strokeWidth={isCenterActive ? '1.6' : '1'}
                strokeOpacity={isCenterActive ? '1' : '0.75'}
              />
              <line
                x1="314"
                y1="44"
                x2="314"
                y2="178"
                stroke={connectorLineColor}
                strokeWidth={isRightActive ? '1.6' : '1'}
                strokeOpacity={isRightActive ? '1' : '0.75'}
              />

              {/* Subtle decorative micro-grid squares */}
              {showConnectorGrid && (
                <g
                  stroke={connectorLineColor}
                  strokeWidth="1"
                  strokeOpacity="0.65"
                >
                  {/* Far left row */}
                  <rect x="4" y="23" width="6.5" height="6.5" rx="1.5" />
                  <rect x="14" y="23" width="6.5" height="6.5" rx="1.5" />
                  <rect x="24" y="23" width="6.5" height="6.5" rx="1.5" />

                  {/* Far right row */}
                  <rect x="369.5" y="23" width="6.5" height="6.5" rx="1.5" />
                  <rect x="379.5" y="23" width="6.5" height="6.5" rx="1.5" />
                  <rect x="389.5" y="23" width="6.5" height="6.5" rx="1.5" />

                  {/* Hub shoulder 2x2 left */}
                  <rect x="148" y="190" width="6.5" height="6.5" rx="1.5" />
                  <rect x="158" y="190" width="6.5" height="6.5" rx="1.5" />
                  <rect x="148" y="200" width="6.5" height="6.5" rx="1.5" />
                  <rect x="158" y="200" width="6.5" height="6.5" rx="1.5" />

                  {/* Hub shoulder 2x2 right */}
                  <rect x="235.5" y="190" width="6.5" height="6.5" rx="1.5" />
                  <rect x="245.5" y="190" width="6.5" height="6.5" rx="1.5" />
                  <rect x="235.5" y="200" width="6.5" height="6.5" rx="1.5" />
                  <rect x="245.5" y="200" width="6.5" height="6.5" rx="1.5" />
                </g>
              )}

              {/* Animated data export pulses on click/selection */}
              {animatePulses && !prefersReducedMotion && (
                <>
                  <motion.circle
                    key={`exp-left-${exportPulseTick}-${activeSourceId ?? 'all'}`}
                    cx="86"
                    r="2.6"
                    fill="currentColor"
                    initial={{ cy: 48, opacity: 0 }}
                    animate={
                      isLeftActive || exportPulseTick > 0
                        ? { cy: [48, 174], opacity: [0, 0.9, 0] }
                        : { cy: 48, opacity: 0 }
                    }
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <motion.circle
                    key={`exp-center-${exportPulseTick}-${activeSourceId ?? 'all'}`}
                    cx="200"
                    r="2.6"
                    fill="currentColor"
                    initial={{ cy: 48, opacity: 0 }}
                    animate={
                      isCenterActive || exportPulseTick > 0
                        ? { cy: [48, 204], opacity: [0, 0.9, 0] }
                        : { cy: 48, opacity: 0 }
                    }
                    transition={{
                      duration: 0.8,
                      delay: 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                  <motion.circle
                    key={`exp-right-${exportPulseTick}-${activeSourceId ?? 'all'}`}
                    cx="314"
                    r="2.6"
                    fill="currentColor"
                    initial={{ cy: 48, opacity: 0 }}
                    animate={
                      isRightActive || exportPulseTick > 0
                        ? { cy: [48, 174], opacity: [0, 0.9, 0] }
                        : { cy: 48, opacity: 0 }
                    }
                    transition={{
                      duration: 0.75,
                      delay: 0.1,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                </>
              )}
            </svg>

            {/* Top Row: 3 Source App Pills (inset horizontally so flanking micro-squares show cleanly) */}
            <div className="relative z-10 grid grid-cols-3 gap-2 px-6 pt-2 sm:gap-2.5 sm:px-8">
              {sources.slice(0, 3).map((source) => {
                const isSelected = activeSourceId === source.id;
                return (
                  <motion.button
                    key={source.id}
                    type="button"
                    onClick={() => handleSourceClick(source)}
                    aria-pressed={isSelected}
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 0.97 }
                    }
                    transition={SPRING_TACTILE}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-3',
                      elevatedTileClass,
                      isSelected &&
                        (isLightForced
                          ? 'border-zinc-400 shadow-md'
                          : isDarkForced
                            ? 'border-zinc-500 shadow-md'
                            : 'border-foreground shadow-md dark:border-zinc-400')
                    )}
                  >
                    <ExportSourceIcon brandKey={source.brandKey} />
                    <span className="truncate">{source.name}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Middle Arc: New Data / Updated Data / Old Data Pills */}
            <div className="relative z-10 my-4 flex flex-col items-center gap-3">
              {/* Center upper pill: New Data */}
              {centerSource && (
                <motion.button
                  type="button"
                  onClick={() => handleSourceClick(centerSource)}
                  aria-pressed={isCenterActive}
                  whileHover={
                    prefersReducedMotion ? undefined : { scale: 1.03 }
                  }
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={SPRING_TACTILE}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border py-1 pl-1.5 pr-3 text-xs font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    elevatedTileClass,
                    isCenterActive &&
                      (isLightForced
                        ? 'border-zinc-400 shadow-md'
                        : isDarkForced
                          ? 'border-zinc-500 shadow-md'
                          : 'border-foreground shadow-md dark:border-zinc-400')
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 items-center justify-center rounded-full',
                      isLightForced
                        ? 'bg-zinc-800 text-white'
                        : isDarkForced
                          ? 'bg-zinc-100 text-zinc-900'
                          : 'bg-foreground text-background dark:bg-zinc-100 dark:text-zinc-900'
                    )}
                  >
                    <MiniDocIcon />
                  </span>
                  <span>{centerSource.statusLabel}</span>
                </motion.button>
              )}

              {/* Left & Right lower arc pills: Updated Data & Old Data */}
              <div className="flex w-full items-center justify-between px-2 sm:px-6">
                {leftSource && (
                  <motion.button
                    type="button"
                    onClick={() => handleSourceClick(leftSource)}
                    aria-pressed={isLeftActive}
                    whileHover={
                      prefersReducedMotion ? undefined : { scale: 1.03 }
                    }
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 0.97 }
                    }
                    transition={SPRING_TACTILE}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border py-1 pl-1.5 pr-3 text-xs font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      elevatedTileClass,
                      isLeftActive &&
                        (isLightForced
                          ? 'border-zinc-400 shadow-md'
                          : isDarkForced
                            ? 'border-zinc-500 shadow-md'
                            : 'border-foreground shadow-md dark:border-zinc-400')
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full',
                        isLightForced
                          ? 'bg-zinc-800 text-white'
                          : isDarkForced
                            ? 'bg-zinc-100 text-zinc-900'
                            : 'bg-foreground text-background dark:bg-zinc-100 dark:text-zinc-900'
                      )}
                    >
                      <MiniDocIcon />
                    </span>
                    <span>{leftSource.statusLabel}</span>
                  </motion.button>
                )}

                {rightSource && (
                  <motion.button
                    type="button"
                    onClick={() => handleSourceClick(rightSource)}
                    aria-pressed={isRightActive}
                    whileHover={
                      prefersReducedMotion ? undefined : { scale: 1.03 }
                    }
                    whileTap={
                      prefersReducedMotion ? undefined : { scale: 0.97 }
                    }
                    transition={SPRING_TACTILE}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border py-1 pl-1.5 pr-3 text-xs font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      elevatedTileClass,
                      isRightActive &&
                        (isLightForced
                          ? 'border-zinc-400 shadow-md'
                          : isDarkForced
                            ? 'border-zinc-500 shadow-md'
                            : 'border-foreground shadow-md dark:border-zinc-400')
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full',
                        isLightForced
                          ? 'bg-zinc-800 text-white'
                          : isDarkForced
                            ? 'bg-zinc-100 text-zinc-900'
                            : 'bg-foreground text-background dark:bg-zinc-100 dark:text-zinc-900'
                      )}
                    >
                      <MiniDocIcon />
                    </span>
                    <span>{rightSource.statusLabel}</span>
                  </motion.button>
                )}
              </div>
            </div>

            {/* Bottom Center Hub Medallion */}
            <div className="relative z-10 flex justify-center pb-2">
              <HubMedallion
                patternId={`${uid}-hub-right`}
                active={activeSourceId !== null}
                pulsing={exportPulseTick > 0}
                label="Stream export data to hub"
                onClick={handleExportHubClick}
                prefersReducedMotion={prefersReducedMotion}
                isDarkForced={isDarkForced}
                isLightForced={isLightForced}
              />
            </div>
          </div>

          {/* Screen-reader live status announcement */}
          <span className="sr-only" aria-live="polite">
            {activeSource
              ? `Streaming ${activeSource.statusLabel} from ${activeSource.name}`
              : 'All export streams ready'}
          </span>
        </article>
      </div>
    </section>
  );
});

WorkflowFrameworkCards.displayName = 'WorkflowFrameworkCards';

export const component = WorkflowFrameworkCards;
export const Component = WorkflowFrameworkCards;
export default WorkflowFrameworkCards;