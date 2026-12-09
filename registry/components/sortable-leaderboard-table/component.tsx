"use client";

import * as React from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type LeaderboardSortKey =
  | "rep"
  | "region"
  | "deals"
  | "revenue"
  | "winRate";

export type LeaderboardSortDirection = "asc" | "desc";

export interface LeaderboardSortCriterion {
  key: LeaderboardSortKey;
  direction: LeaderboardSortDirection;
}

export interface LeaderboardEntry {
  id: string;
  initials: string;
  name: string;
  region: string;
  deals: number;
  revenue: number;
  winRate: number;
}

export interface SortableLeaderboardTableProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Header title displayed at the top-left of the card. */
  title?: string;
  /** Helper hint displayed at the top-right when multi-sort is enabled. */
  hint?: string;
  /** Rows to display and sort. */
  data?: LeaderboardEntry[];
  /** Initial or reactive sort column key ("none" for unsorted). */
  defaultSortKey?: LeaderboardSortKey | "none";
  /** Initial or reactive sort direction. */
  defaultSortDirection?: LeaderboardSortDirection;
  /** Enable Shift-click multi-column sorting. */
  multiSort?: boolean;
  /** Display circular initials avatars next to each rep name. */
  showAvatars?: boolean;
  /** Maximum scrollable height of the table body in pixels. */
  maxBodyHeight?: number;
  /** Callback fired whenever the active sort stack changes. */
  onSortChange?: (criteria: LeaderboardSortCriterion[]) => void;
  /** Callback fired when a row is clicked or activated via keyboard. */
  onRowSelect?: (entry: LeaderboardEntry) => void;
}

export const DEFAULT_LEADERBOARD_DATA: LeaderboardEntry[] = [
  {
    id: "maya-okafor",
    initials: "MO",
    name: "Maya Okafor",
    region: "EMEA",
    deals: 42,
    revenue: 318.4,
    winRate: 38,
  },
  {
    id: "jonas-weber",
    initials: "JW",
    name: "Jonas Weber",
    region: "EMEA",
    deals: 57,
    revenue: 274.9,
    winRate: 31,
  },
  {
    id: "priya-raman",
    initials: "PR",
    name: "Priya Raman",
    region: "APAC",
    deals: 33,
    revenue: 402.2,
    winRate: 44,
  },
  {
    id: "leo-martin",
    initials: "LM",
    name: "Leo Martín",
    region: "LATAM",
    deals: 61,
    revenue: 188.3,
    winRate: 27,
  },
  {
    id: "amara-diallo",
    initials: "AD",
    name: "Amara Diallo",
    region: "EMEA",
    deals: 28,
    revenue: 241.7,
    winRate: 41,
  },
  {
    id: "hana-sato",
    initials: "HS",
    name: "Hana Sato",
    region: "APAC",
    deals: 49,
    revenue: 296.1,
    winRate: 35,
  },
  {
    id: "tomas-herrera",
    initials: "TH",
    name: "Tomás Herrera",
    region: "LATAM",
    deals: 38,
    revenue: 152.6,
    winRate: 22,
  },
  {
    id: "ingrid-larsen",
    initials: "IL",
    name: "Ingrid Larsen",
    region: "NA",
    deals: 66,
    revenue: 359.8,
    winRate: 33,
  },
  {
    id: "kwame-mensah",
    initials: "KM",
    name: "Kwame Mensah",
    region: "NA",
    deals: 24,
    revenue: 207.5,
    winRate: 47,
  },
  {
    id: "sofia-rossi",
    initials: "SR",
    name: "Sofia Rossi",
    region: "EMEA",
    deals: 45,
    revenue: 263.2,
    winRate: 29,
  },
];

interface ColumnDefinition {
  key: LeaderboardSortKey;
  label: string;
  align: "left" | "right";
  defaultDirection: LeaderboardSortDirection;
}

const COLUMNS: ColumnDefinition[] = [
  { key: "rep", label: "Rep", align: "left", defaultDirection: "asc" },
  { key: "region", label: "Region", align: "left", defaultDirection: "asc" },
  { key: "deals", label: "Deals", align: "right", defaultDirection: "desc" },
  { key: "revenue", label: "Revenue", align: "right", defaultDirection: "desc" },
  { key: "winRate", label: "Win rate", align: "right", defaultDirection: "desc" },
];

const ROW_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 36,
  mass: 0.85,
};

const ARROW_SPRING = {
  type: "spring" as const,
  stiffness: 500,
  damping: 34,
};

function formatRevenue(revenueInThousands: number): string {
  return `$${revenueInThousands.toFixed(1)}K`;
}

function compareEntries(
  a: LeaderboardEntry,
  b: LeaderboardEntry,
  criterion: LeaderboardSortCriterion
): number {
  const multiplier = criterion.direction === "asc" ? 1 : -1;
  switch (criterion.key) {
    case "rep":
      return a.name.localeCompare(b.name) * multiplier;
    case "region":
      return a.region.localeCompare(b.region) * multiplier;
    case "deals":
      return (a.deals - b.deals) * multiplier;
    case "revenue":
      return (a.revenue - b.revenue) * multiplier;
    case "winRate":
      return (a.winRate - b.winRate) * multiplier;
    default:
      return 0;
  }
}

function buildInitialCriteria(
  defaultSortKey: LeaderboardSortKey | "none",
  defaultSortDirection: LeaderboardSortDirection
): LeaderboardSortCriterion[] {
  if (defaultSortKey === "none") {
    return [];
  }
  return [{ key: defaultSortKey, direction: defaultSortDirection }];
}

export const SortableLeaderboardTable = React.forwardRef<
  HTMLDivElement,
  SortableLeaderboardTableProps
>(function SortableLeaderboardTable(
  {
    title = "Q3 leaderboard",
    hint = "Shift-click to add a sort",
    data = DEFAULT_LEADERBOARD_DATA,
    defaultSortKey = "revenue",
    defaultSortDirection = "desc",
    multiSort = true,
    showAvatars = true,
    maxBodyHeight = 450,
    onSortChange,
    onRowSelect,
    className,
    ...rest
  },
  ref
) {
  const rawId = React.useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const titleId = `leaderboard-title-${safeId}`;
  const layoutGroupId = `leaderboard-rows-${safeId}`;
  const prefersReducedMotion = useReducedMotion();

  const [sortCriteria, setSortCriteria] = React.useState<
    LeaderboardSortCriterion[]
  >(() => buildInitialCriteria(defaultSortKey, defaultSortDirection));

  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setSortCriteria(buildInitialCriteria(defaultSortKey, defaultSortDirection));
  }, [defaultSortKey, defaultSortDirection]);

  const handleHeaderClick = React.useCallback(
    (column: ColumnDefinition, isShiftPressed: boolean) => {
      setSortCriteria((prev) => {
        const existingIndex = prev.findIndex((c) => c.key === column.key);
        let next: LeaderboardSortCriterion[];

        if (multiSort && isShiftPressed) {
          if (existingIndex === -1) {
            next = [
              ...prev,
              { key: column.key, direction: column.defaultDirection },
            ];
          } else {
            const current = prev[existingIndex];
            const toggledDirection: LeaderboardSortDirection =
              current.direction === "asc" ? "desc" : "asc";
            if (current.direction === column.defaultDirection) {
              next = prev.map((item, idx) =>
                idx === existingIndex
                  ? { ...item, direction: toggledDirection }
                  : item
              );
            } else {
              next = prev.filter((_, idx) => idx !== existingIndex);
            }
          }
        } else {
          if (existingIndex === 0 && prev.length === 1) {
            const current = prev[0];
            if (current.direction === column.defaultDirection) {
              next = [
                {
                  key: column.key,
                  direction: current.direction === "asc" ? "desc" : "asc",
                },
              ];
            } else {
              next = [];
            }
          } else {
            next = [{ key: column.key, direction: column.defaultDirection }];
          }
        }

        onSortChange?.(next);
        return next;
      });
    },
    [multiSort, onSortChange]
  );

  const sortedData = React.useMemo(() => {
    if (sortCriteria.length === 0) {
      return data;
    }
    return [...data].sort((a, b) => {
      for (const criterion of sortCriteria) {
        const delta = compareEntries(a, b, criterion);
        if (delta !== 0) {
          return delta;
        }
      }
      return 0;
    });
  }, [data, sortCriteria]);

  const liveAnnouncement = React.useMemo(() => {
    if (sortCriteria.length === 0) {
      return "Leaderboard sorted in default order.";
    }
    const parts = sortCriteria.map((c) => {
      const col = COLUMNS.find((item) => item.key === c.key);
      const label = col ? col.label : c.key;
      return `${label} ${c.direction === "asc" ? "ascending" : "descending"}`;
    });
    return `Leaderboard sorted by ${parts.join(", then ")}.`;
  }, [sortCriteria]);

  const activeHintText = React.useMemo(() => {
    if (!multiSort) {
      return "";
    }
    if (sortCriteria.length > 1) {
      return `${sortCriteria.length} sorts active`;
    }
    return hint;
  }, [multiSort, sortCriteria.length, hint]);

  return (
    <div
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      className={cn(
        "w-full max-w-[880px] overflow-hidden rounded-xl border border-border bg-card text-card-foreground font-sans dark:bg-card dark:text-card-foreground",
        className
      )}
      {...rest}
    >
      {/* Top Card Header */}
      <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4 sm:py-5">
        <h2
          id={titleId}
          className="text-base font-semibold tracking-[-0.015em] text-foreground sm:text-[17px]"
        >
          {title}
        </h2>
        {multiSort && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground sm:text-[13px]">
              {activeHintText}
            </span>
            {sortCriteria.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setSortCriteria([]);
                  onSortChange?.([]);
                }}
                className="rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {/* Screen-reader live sort announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Horizontal scroll wrapper for narrow viewports */}
      <div className="w-full overflow-x-auto">
        <div className="min-w-[560px]" role="table" aria-labelledby={titleId}>
          {/* Column Header Row */}
          <div role="rowgroup" className="border-b border-border bg-card">
            <div
              role="row"
              className="grid grid-cols-[minmax(190px,2.25fr)_minmax(84px,0.85fr)_minmax(76px,0.72fr)_minmax(96px,0.88fr)_minmax(90px,0.82fr)] items-center px-6"
            >
              {COLUMNS.map((column) => {
                const sortIndex = sortCriteria.findIndex(
                  (c) => c.key === column.key
                );
                const activeCriterion =
                  sortIndex !== -1 ? sortCriteria[sortIndex] : null;
                const isActive = activeCriterion !== null;
                const isRight = column.align === "right";
                const ariaSort: "ascending" | "descending" | "none" =
                  activeCriterion
                    ? activeCriterion.direction === "asc"
                      ? "ascending"
                      : "descending"
                    : "none";

                const arrowNode = isActive ? (
                  <motion.span
                    aria-hidden="true"
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, scale: 0.75 }
                    }
                    animate={{
                      opacity: 1,
                      scale: 1,
                      rotate: activeCriterion.direction === "asc" ? 0 : 180,
                    }}
                    transition={
                      prefersReducedMotion ? { duration: 0 } : ARROW_SPRING
                    }
                    className="inline-flex shrink-0 items-center justify-center text-foreground"
                  >
                    <ArrowUp className="h-3.5 w-3.5 stroke-[2.25]" />
                  </motion.span>
                ) : null;

                const priorityBadge =
                  isActive && sortCriteria.length > 1 ? (
                    <span
                      aria-label={`Sort priority ${sortIndex + 1}`}
                      className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-semibold tabular-nums text-foreground"
                    >
                      {sortIndex + 1}
                    </span>
                  ) : null;

                return (
                  <div
                    key={column.key}
                    role="columnheader"
                    aria-sort={ariaSort}
                    className={cn(
                      "flex py-3",
                      isRight ? "justify-end" : "justify-start"
                    )}
                  >
                    <button
                      type="button"
                      onClick={(event) =>
                        handleHeaderClick(column, event.shiftKey)
                      }
                      className={cn(
                        "group inline-flex cursor-pointer select-none items-center gap-1.5 rounded-sm py-0.5 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {isRight && priorityBadge}
                      {isRight && arrowNode}
                      <span>{column.label}</span>
                      {!isRight && arrowNode}
                      {!isRight && priorityBadge}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scrollable Animated Rows Body */}
          <div
            role="rowgroup"
            style={{ maxHeight: `${maxBodyHeight}px` }}
            className="overflow-y-auto overscroll-contain [scrollbar-width:thin]"
          >
            <LayoutGroup id={layoutGroupId}>
              {sortedData.map((entry) => {
                const isSelected = selectedId === entry.id;
                return (
                  <motion.div
                    key={entry.id}
                    layout={prefersReducedMotion ? false : "position"}
                    transition={
                      prefersReducedMotion ? { duration: 0 } : ROW_SPRING
                    }
                    role="row"
                    tabIndex={0}
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedId((prev) =>
                        prev === entry.id ? null : entry.id
                      );
                      onRowSelect?.(entry);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedId((prev) =>
                          prev === entry.id ? null : entry.id
                        );
                        onRowSelect?.(entry);
                      }
                    }}
                    className={cn(
                      "grid h-[50px] cursor-default grid-cols-[minmax(190px,2.25fr)_minmax(84px,0.85fr)_minmax(76px,0.72fr)_minmax(96px,0.88fr)_minmax(90px,0.82fr)] items-center border-b border-border bg-card px-6 last:border-b-0 hover:bg-muted dark:hover:bg-muted focus-visible:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      isSelected && "bg-muted"
                    )}
                  >
                    {/* Rep */}
                    <div
                      role="cell"
                      className="flex min-w-0 items-center gap-3 pr-3"
                    >
                      {showAvatars && (
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-[11px] font-medium tracking-wide text-muted-foreground"
                        >
                          {entry.initials}
                        </span>
                      )}
                      <span className="truncate text-sm font-medium text-foreground">
                        {entry.name}
                      </span>
                    </div>

                    {/* Region */}
                    <div
                      role="cell"
                      className="text-left text-sm text-muted-foreground"
                    >
                      {entry.region}
                    </div>

                    {/* Deals */}
                    <div
                      role="cell"
                      className="text-right text-sm tabular-nums text-muted-foreground"
                    >
                      {entry.deals}
                    </div>

                    {/* Revenue */}
                    <div
                      role="cell"
                      className="text-right text-sm tabular-nums text-muted-foreground"
                    >
                      {formatRevenue(entry.revenue)}
                    </div>

                    {/* Win rate */}
                    <div
                      role="cell"
                      className="text-right text-sm tabular-nums text-muted-foreground"
                    >
                      {entry.winRate}%
                    </div>
                  </motion.div>
                );
              })}
            </LayoutGroup>
          </div>
        </div>
      </div>
    </div>
  );
});

SortableLeaderboardTable.displayName = "SortableLeaderboardTable";

export {
  SortableLeaderboardTable as component,
  SortableLeaderboardTable as Component,
};
export default SortableLeaderboardTable;