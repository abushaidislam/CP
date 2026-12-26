'use client';

import * as React from 'react';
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

const RADIUS_MAP: Record<WorkflowCardRadius, string> = {
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  xl: 'rounded-3xl',
};

const MOTION_KEYFRAMES = `
@keyframes wfc-pulse-down {
  0% { transform: translateY(0px); opacity: 0; }
  20% { opacity: 0.9; }
  100% { transform: translateY(36px); opacity: 0; }
}
@keyframes wfc-pulse-up {
  0% { transform: translateY(0px); opacity: 0; }
  20% { opacity: 0.9; }
  100% { transform: translateY(-36px); opacity: 0; }
}
@keyframes wfc-pulse-right {
  0% { transform: translateX(0px); opacity: 0; }
  20% { opacity: 0.9; }
  100% { transform: translateX(36px); opacity: 0; }
}
@keyframes wfc-pulse-left {
  0% { transform: translateX(0px); opacity: 0; }
  20% { opacity: 0.9; }
  100% { transform: translateX(-36px); opacity: 0; }
}
@keyframes wfc-export-short {
  0% { transform: translateY(0px); opacity: 0; }
  20% { opacity: 0.9; }
  100% { transform: translateY(140px); opacity: 0; }
}
@keyframes wfc-export-long {
  0% { transform: translateY(0px); opacity: 0; }
  20% { opacity: 0.9; }
  100% { transform: translateY(176px); opacity: 0; }
}
@keyframes wfc-hub-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(90deg); }
}
@keyframes wfc-pop-in {
  0% { transform: scale(0.92); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .wfc-anim-pulse-down,
  .wfc-anim-pulse-up,
  .wfc-anim-pulse-right,
  .wfc-anim-pulse-left,
  .wfc-anim-export-short,
  .wfc-anim-export-long,
  .wfc-anim-hub-spin,
  .wfc-anim-pop-in {
    animation: none !important;
  }
}
`;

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

/** Copyright-safe original geometric tool marks */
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
            fill="#F24E1E" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <path
            d="M14 3H16.5C17.88 3 19 4.12 19 5.5C19 6.88 17.88 8 16.5 8H14V3Z"
            fill="#FF7262" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <path
            d="M9 10.5C9 9.12 10.12 8 11.5 8H14V13H11.5C10.12 13 9 11.88 9 10.5Z"
            fill="#A259FF" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <circle
            cx="16.5"
            cy="10.5"
            r="2.5"
            fill="#1ABCFE" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <path
            d="M9 15.5C9 14.12 10.12 13 11.5 13H14V15.5C14 16.88 12.88 18 11.5 18C10.12 18 9 16.88 9 15.5Z"
            fill="#0ACF83" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <path
            d="M11.5 18H14V21.5C14 23.16 12.66 24.5 11 24.5C9.9 24.5 9 23.6 9 22.5V20.5C9 19.12 10.12 18 11.5 18Z"
            fill="#0ACF83" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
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
          <rect x="6" y="11.2" width="5.5" height="2.6" rx="1.3" fill="#36C5F0" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <circle cx="10.2" cy="8.5" r="1.4" fill="#36C5F0" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <rect x="14.2" y="6" width="2.6" height="5.5" rx="1.3" fill="#2EB67D" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <circle cx="19.5" cy="10.2" r="1.4" fill="#2EB67D" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <rect x="16.5" y="14.2" width="5.5" height="2.6" rx="1.3" fill="#ECB22E" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <circle cx="17.8" cy="19.5" r="1.4" fill="#ECB22E" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <rect x="11.2" y="16.5" width="2.6" height="5.5" rx="1.3" fill="#E01E5A" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <circle cx="8.5" cy="17.8" r="1.4" fill="#E01E5A" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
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
          <rect x="2" y="2" width="24" height="24" rx="6" fill="#171147" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <path
            d="M7.8 19L10.6 9.5H12.3L15.1 19H13.3L12.7 16.8H10.1L9.5 19H7.8ZM10.5 15.3H12.3L11.4 11.9L10.5 15.3Z"
            fill="#A5A2FF" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <path
            d="M16.2 15.4C16.2 13.4 17.5 12.1 19.3 12.1C21.1 12.1 22.1 13.3 22.1 15.2V15.9H17.8C17.9 17 18.6 17.7 19.7 17.7C20.5 17.7 21.1 17.4 21.5 16.9L22.2 18C21.5 18.7 20.6 19.1 19.5 19.1C17.4 19.1 16.2 17.6 16.2 15.4ZM17.8 14.7H20.6C20.5 13.8 20 13.3 19.2 13.3C18.4 13.3 17.9 13.9 17.8 14.7Z"
            fill="#A5A2FF" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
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
          <rect x="5" y="5" width="8" height="8" rx="2.2" fill="#2563EB" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <rect x="15" y="5" width="8" height="8" rx="4" fill="#10B981" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <rect x="5" y="15" width="8" height="8" rx="4" fill="#F59E0B" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <rect x="15" y="15" width="8" height="8" rx="2.2" fill="#8B5CF6" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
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
          <path d="M5.2 14.5L7.4 3.8L10.8 10.2L5.2 14.5Z" fill="#FFA000" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <path d="M5.2 14.5L13.5 6.8L15 14.8L10 17.4L5.2 14.5Z" fill="#FFCA28" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <path
            d="M5.2 14.5L10.8 10.2L15 14.8L10 17.4L5.2 14.5Z"
            fill="#F57C00" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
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
            fill="#EA4335" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <path
            d="M16.9 7.1C17.3 8 17.5 9 17.5 10C17.5 13.7 14.8 16.8 11.3 17.4L12.9 10C12.9 8.4 11.6 7.1 10 7.1H16.9Z"
            fill="#FBBC05" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <path
            d="M4.1 4.9L7.1 10C7.1 11.6 8.4 12.9 10 12.9C11.1 12.9 12 12.3 12.5 11.4L11.3 17.4C10.9 17.5 10.4 17.5 10 17.5C5.9 17.5 2.5 14.1 2.5 10C2.5 8 3.1 6.2 4.1 4.9Z"
            fill="#34A853" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
          />
          <circle
            cx="10"
            cy="10"
            r="2.6"
            fill="#4285F4" // 21st-review-disable-next-line design-hardcoded-color -- brand mark palette
            stroke="#FFFFFF" // 21st-review-disable-next-line design-hardcoded-color -- brand mark contrast ring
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
          <path d="M9.6 3.6L16.5 6.5L10 9.4L3.5 6.5L9.6 3.6Z" fill="#FCB400" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <path d="M10.5 10.3L16.8 7.5V13.8L10.5 16.6V10.3Z" fill="#18BFFF" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
          <path d="M9.5 10.3L3.2 7.5V13.8L9.5 16.6V10.3Z" fill="#F82B60" /> {/* 21st-review-disable-next-line design-hardcoded-color -- brand mark palette */}
        </svg>
      );
  }
}

/** Shared double-bezel circular hub medallion used in both cards */
function HubMedallion({
  patternId,
  active,
  pulseTick,
  label,
  onClick,
  isDarkForced,
  isLightForced,
}: {
  patternId: string;
  active: boolean;
  pulseTick: number;
  label: string;
  onClick: () => void;
  isDarkForced: boolean;
  isLightForced: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'group relative z-20 flex h-20 w-20 items-center justify-center rounded-full border p-1.5 shadow-md transition-transform duration-200 ease-out hover:scale-[1.04] active:scale-[0.96] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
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
          <span
            key={pulseTick}
            style={
              pulseTick > 0
                ? { animation: 'wfc-hub-spin 550ms cubic-bezier(0.22, 1, 0.36, 1)' }
                : undefined
            }
            className="wfc-anim-hub-spin flex items-center justify-center"
          >
            <HubKnotMark />
          </span>
        </span>
      </span>

      {/* Crisp selection ring */}
      {active && (
        <span
          aria-hidden="true"
          style={{ animation: 'wfc-pop-in 240ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          className={cn(
            'wfc-anim-pop-in pointer-events-none absolute -inset-1 scale-[1.08] rounded-full border',
            isLightForced
              ? 'border-zinc-400'
              : isDarkForced
                ? 'border-zinc-500'
                : 'border-foreground opacity-30 dark:border-zinc-400'
          )}
        />
      )}
    </button>
  );
}

export const WorkflowFrameworkCards = React.forwardRef<
  HTMLElement,
  WorkflowFrameworkCardsProps
>(function WorkflowFrameworkCards(
  {
    frameworkTitle = 'Designer Framework',
    frameworkDescription = 'Optimize your work with all the best resources available to assist designers on the go.',
    exportTitle = 'Easy export',
    exportDescription = 'Easily streamline all your existing and new data from popular applications instantly without any added hidden fee.',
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

  // Token-based connector color class (replaces hardcoded hex strings)
  const connectorTextClass = isLightForced
    ? 'text-zinc-300'
    : isDarkForced
      ? 'text-zinc-700'
      : 'text-border dark:text-zinc-700';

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
      <button
        type="button"
        onClick={() => handleToolClick(tool)}
        aria-pressed={isSelected}
        aria-label={`${tool.name} — ${tool.role}`}
        className={cn(
          'group relative z-10 flex aspect-square items-center justify-center rounded-2xl border p-3 transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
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
      </button>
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
      <style>{MOTION_KEYFRAMES}</style>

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

          <div className="relative mt-8 flex flex-1 items-center justify-center">
            <div className="relative mx-auto w-full max-w-sm">
              {/* Hairline Cardinal Connectors */}
              <svg
                viewBox="0 0 300 300"
                fill="none"
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 h-full w-full',
                  connectorTextClass
                )}
              >
                <line
                  x1="150"
                  y1="72"
                  x2="150"
                  y2="228"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <line
                  x1="72"
                  y1="150"
                  x2="228"
                  y2="150"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />

                {/* CSS animated pulse dots on interaction */}
                {animatePulses && (
                  <>
                    {(activeTool?.slot === 'top' || hubPulseTick > 0) && (
                      <circle
                        key={`v-top-${hubPulseTick}-${activeToolId ?? 'all'}`}
                        cx="150"
                        cy="94"
                        r="2.6"
                        fill="currentColor"
                        className="wfc-anim-pulse-down"
                        style={{
                          animation:
                            'wfc-pulse-down 700ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        }}
                      />
                    )}
                    {(activeTool?.slot === 'bottom' || hubPulseTick > 0) && (
                      <circle
                        key={`v-bot-${hubPulseTick}-${activeToolId ?? 'all'}`}
                        cx="150"
                        cy="206"
                        r="2.6"
                        fill="currentColor"
                        className="wfc-anim-pulse-up"
                        style={{
                          animation:
                            'wfc-pulse-up 700ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        }}
                      />
                    )}
                    {(activeTool?.slot === 'left' || hubPulseTick > 0) && (
                      <circle
                        key={`h-left-${hubPulseTick}-${activeToolId ?? 'all'}`}
                        cx="94"
                        cy="150"
                        r="2.6"
                        fill="currentColor"
                        className="wfc-anim-pulse-right"
                        style={{
                          animation:
                            'wfc-pulse-right 700ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        }}
                      />
                    )}
                    {(activeTool?.slot === 'right' || hubPulseTick > 0) && (
                      <circle
                        key={`h-right-${hubPulseTick}-${activeToolId ?? 'all'}`}
                        cx="206"
                        cy="150"
                        r="2.6"
                        fill="currentColor"
                        className="wfc-anim-pulse-left"
                        style={{
                          animation:
                            'wfc-pulse-left 700ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        }}
                      />
                    )}
                  </>
                )}
              </svg>

              {/* 3x3 Grid Cells */}
              <div className="relative z-10 grid grid-cols-3 gap-3.5 sm:gap-4">
                {renderRecessedTile(
                  <button
                    type="button"
                    onClick={handleAddNewToggle}
                    aria-pressed={extraSlotAdded}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium shadow-sm transition-transform duration-150 ease-out hover:scale-[1.04] active:scale-[0.96] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isLightForced
                        ? 'border-zinc-200 bg-white text-zinc-600'
                        : isDarkForced
                          ? 'border-zinc-700 bg-zinc-900 text-zinc-200'
                          : 'border-border bg-card text-muted-foreground dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                    )}
                  >
                    {extraSlotAdded ? 'Added' : 'Add New'}
                  </button>,
                  'tl'
                )}

                {renderCardinalTile('top')}

                {extraSlotAdded ? (
                  <button
                    type="button"
                    onClick={() => handleToolClick(EXTRA_TOOL)}
                    aria-pressed={activeToolId === EXTRA_TOOL.id}
                    aria-label={`${EXTRA_TOOL.name} — ${EXTRA_TOOL.role}`}
                    style={{
                      animation: 'wfc-pop-in 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className={cn(
                      'wfc-anim-pop-in relative z-10 flex aspect-square items-center justify-center rounded-2xl border p-3 transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
                  </button>
                ) : (
                  renderRecessedTile(
                    <button
                      type="button"
                      onClick={handleAddNewToggle}
                      aria-label="Activate extra integration slot"
                      className={cn(
                        'h-3.5 w-3.5 rounded-full border shadow-sm transition-transform duration-150 hover:scale-110 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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

                {renderCardinalTile('left')}

                <div className="flex aspect-square items-center justify-center">
                  <HubMedallion
                    patternId={`${uid}-hub-left`}
                    active={activeToolId !== null}
                    pulseTick={hubPulseTick}
                    label="Sync designer framework hub"
                    onClick={handleFrameworkHubClick}
                    isDarkForced={isDarkForced}
                    isLightForced={isLightForced}
                  />
                </div>

                {renderCardinalTile('right')}

                {renderRecessedTile(undefined, 'bl')}

                {renderCardinalTile('bottom')}

                {renderRecessedTile(undefined, 'br')}
              </div>
            </div>
          </div>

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

          <div className="relative mt-6 flex flex-1 items-center justify-center">
            <div className="relative aspect-[400/355] w-full max-w-md">
              <svg
                viewBox="0 0 400 355"
                fill="none"
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 h-full w-full',
                  connectorTextClass
                )}
              >
                <defs>
                  <radialGradient
                    id={`${uid}-ring-fade`}
                    cx="200"
                    cy="270"
                    r="235"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="white" stopOpacity="1" />
                    <stop offset="72%" stopColor="white" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="white" stopOpacity="0" />
                  </radialGradient>
                  <mask id={`${uid}-ring-mask`}>
                    <rect
                      x="0"
                      y="0"
                      width="400"
                      height="355"
                      fill={`url(#${uid}-ring-fade)`}
                    />
                  </mask>
                </defs>

                {/* Concentric radar rings */}
                <g mask={`url(#${uid}-ring-mask)`}>
                  <circle
                    cx="200"
                    cy="290"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeOpacity="0.65"
                  />
                  <circle
                    cx="200"
                    cy="290"
                    r="94"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeOpacity="0.55"
                  />
                  <circle
                    cx="200"
                    cy="290"
                    r="130"
                    stroke="currentColor"
                    strokeWidth="1.1"
                    strokeOpacity="0.7"
                  />
                  <circle
                    cx="200"
                    cy="290"
                    r="182"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeOpacity="0.55"
                  />
                  <circle
                    cx="200"
                    cy="290"
                    r="236"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeOpacity="0.35"
                  />
                </g>

                {/* Vertical pipeline tracks */}
                <line
                  x1="88"
                  y1="66"
                  x2="88"
                  y2="212"
                  stroke="currentColor"
                  strokeWidth={isLeftActive ? '1.6' : '1.05'}
                  strokeOpacity={isLeftActive ? '1' : '0.78'}
                />
                <line
                  x1="200"
                  y1="66"
                  x2="200"
                  y2="248"
                  stroke="currentColor"
                  strokeWidth={isCenterActive ? '1.6' : '1.05'}
                  strokeOpacity={isCenterActive ? '1' : '0.78'}
                />
                <line
                  x1="312"
                  y1="66"
                  x2="312"
                  y2="212"
                  stroke="currentColor"
                  strokeWidth={isRightActive ? '1.6' : '1.05'}
                  strokeOpacity={isRightActive ? '1' : '0.78'}
                />

                {/* Subtle decorative micro-grid squares */}
                {showConnectorGrid && (
                  <g
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeOpacity="0.65"
                  >
                    <rect x="2" y="44.5" width="6.5" height="6.5" rx="1.5" />
                    <rect x="12" y="44.5" width="6.5" height="6.5" rx="1.5" />
                    <rect x="22" y="44.5" width="6.5" height="6.5" rx="1.5" />

                    <rect x="371.5" y="44.5" width="6.5" height="6.5" rx="1.5" />
                    <rect x="381.5" y="44.5" width="6.5" height="6.5" rx="1.5" />
                    <rect x="391.5" y="44.5" width="6.5" height="6.5" rx="1.5" />

                    <rect x="148" y="224" width="6.5" height="6.5" rx="1.5" />
                    <rect x="158" y="224" width="6.5" height="6.5" rx="1.5" />
                    <rect x="148" y="234" width="6.5" height="6.5" rx="1.5" />
                    <rect x="158" y="234" width="6.5" height="6.5" rx="1.5" />

                    <rect x="235.5" y="224" width="6.5" height="6.5" rx="1.5" />
                    <rect x="245.5" y="224" width="6.5" height="6.5" rx="1.5" />
                    <rect x="235.5" y="234" width="6.5" height="6.5" rx="1.5" />
                    <rect x="245.5" y="234" width="6.5" height="6.5" rx="1.5" />
                  </g>
                )}

                {/* CSS animated data export pulses */}
                {animatePulses && (
                  <>
                    {(isLeftActive || exportPulseTick > 0) && (
                      <circle
                        key={`exp-left-${exportPulseTick}-${activeSourceId ?? 'all'}`}
                        cx="88"
                        cy="70"
                        r="2.6"
                        fill="currentColor"
                        className="wfc-anim-export-short"
                        style={{
                          animation:
                            'wfc-export-short 750ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                        }}
                      />
                    )}
                    {(isCenterActive || exportPulseTick > 0) && (
                      <circle
                        key={`exp-center-${exportPulseTick}-${activeSourceId ?? 'all'}`}
                        cx="200"
                        cy="70"
                        r="2.6"
                        fill="currentColor"
                        className="wfc-anim-export-long"
                        style={{
                          animation:
                            'wfc-export-long 800ms cubic-bezier(0.22, 1, 0.36, 1) 50ms forwards',
                        }}
                      />
                    )}
                    {(isRightActive || exportPulseTick > 0) && (
                      <circle
                        key={`exp-right-${exportPulseTick}-${activeSourceId ?? 'all'}`}
                        cx="312"
                        cy="70"
                        r="2.6"
                        fill="currentColor"
                        className="wfc-anim-export-short"
                        style={{
                          animation:
                            'wfc-export-short 750ms cubic-bezier(0.22, 1, 0.36, 1) 100ms forwards',
                        }}
                      />
                    )}
                  </>
                )}
              </svg>

              {/* Top Source Pill: Left */}
              {leftSource && (
                <div className="absolute left-[22%] top-[13.52%] z-10 -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => handleSourceClick(leftSource)}
                    aria-pressed={isLeftActive}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-medium shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-3',
                      elevatedTileClass,
                      isLeftActive &&
                        (isLightForced
                          ? 'border-zinc-400 shadow-lg'
                          : isDarkForced
                            ? 'border-zinc-500 shadow-lg'
                            : 'border-foreground shadow-lg dark:border-zinc-400')
                    )}
                  >
                    <ExportSourceIcon brandKey={leftSource.brandKey} />
                    <span>{leftSource.name}</span>
                  </button>
                </div>
              )}

              {/* Top Source Pill: Center */}
              {centerSource && (
                <div className="absolute left-1/2 top-[13.52%] z-10 -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => handleSourceClick(centerSource)}
                    aria-pressed={isCenterActive}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-medium shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-3',
                      elevatedTileClass,
                      isCenterActive &&
                        (isLightForced
                          ? 'border-zinc-400 shadow-lg'
                          : isDarkForced
                            ? 'border-zinc-500 shadow-lg'
                            : 'border-foreground shadow-lg dark:border-zinc-400')
                    )}
                  >
                    <ExportSourceIcon brandKey={centerSource.brandKey} />
                    <span>{centerSource.name}</span>
                  </button>
                </div>
              )}

              {/* Top Source Pill: Right */}
              {rightSource && (
                <div className="absolute left-[78%] top-[13.52%] z-10 -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => handleSourceClick(rightSource)}
                    aria-pressed={isRightActive}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-medium shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-3',
                      elevatedTileClass,
                      isRightActive &&
                        (isLightForced
                          ? 'border-zinc-400 shadow-lg'
                          : isDarkForced
                            ? 'border-zinc-500 shadow-lg'
                            : 'border-foreground shadow-lg dark:border-zinc-400')
                    )}
                  >
                    <ExportSourceIcon brandKey={rightSource.brandKey} />
                    <span>{rightSource.name}</span>
                  </button>
                </div>
              )}

              {/* Arc Status Pill: New Data */}
              {centerSource && (
                <div className="absolute left-1/2 top-[45.07%] z-10 -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => handleSourceClick(centerSource)}
                    aria-pressed={isCenterActive}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border py-1 pl-1 pr-2.5 text-xs font-medium shadow-sm transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
                  </button>
                </div>
              )}

              {/* Arc Status Pill: Updated Data */}
              {leftSource && (
                <div className="absolute left-[22%] top-[63.10%] z-10 -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => handleSourceClick(leftSource)}
                    aria-pressed={isLeftActive}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border py-1 pl-1 pr-2.5 text-xs font-medium shadow-sm transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
                  </button>
                </div>
              )}

              {/* Arc Status Pill: Old Data */}
              {rightSource && (
                <div className="absolute left-[78%] top-[63.10%] z-10 -translate-x-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => handleSourceClick(rightSource)}
                    aria-pressed={isRightActive}
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border py-1 pl-1 pr-2.5 text-xs font-medium shadow-sm transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
                  </button>
                </div>
              )}

              {/* Bottom Center Hub Medallion */}
              <div className="absolute left-1/2 top-[81.69%] z-20 -translate-x-1/2 -translate-y-1/2">
                <HubMedallion
                  patternId={`${uid}-hub-right`}
                  active={activeSourceId !== null}
                  pulseTick={exportPulseTick}
                  label="Stream export data to hub"
                  onClick={handleExportHubClick}
                  isDarkForced={isDarkForced}
                  isLightForced={isLightForced}
                />
              </div>
            </div>
          </div>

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