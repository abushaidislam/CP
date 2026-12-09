"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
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
  /** Display a numeric rank column (#1, #2, #3...) on the left. */
  showRank?: boolean;
  /** Text displayed when data is empty. */
  emptyMessage?: string;
  /** Callback fired whenever the active sort stack changes. */
  onSortChange?: (criteria: LeaderboardSortCriterion[]) => void;
  /** Callback fired when a row is selected or deselected (null when deselected). */
  onRowSelect?: (entry: LeaderboardEntry | null) => void;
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

interface ColumnMeta {
  align: "left" | "right";
  widthClass: string;
  defaultDirection: LeaderboardSortDirection;
  label: string;
}

const COLUMN_META: Record<LeaderboardSortKey, ColumnMeta> = {
  rep: {
    label: "Rep",
    align: "left",
    widthClass: "w-[40%]",
    defaultDirection: "asc",
  },
  region: {
    label: "Region",
    align: "left",
    widthClass: "w-[15%]",
    defaultDirection: "asc",
  },
  deals: {
    label: "Deals",
    align: "right",
    widthClass: "w-[13%]",
    defaultDirection: "desc",
  },
  revenue: {
    label: "Revenue",
    align: "right",
    widthClass: "w-[17%]",
    defaultDirection: "desc",
  },
  winRate: {
    label: "Win rate",
    align: "right",
    widthClass: "w-[15%]",
    defaultDirection: "desc",
  },
};

const ROW_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

const ARROW_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 28,
};

const BADGE_SPRING = {
  type: "spring" as const,
  stiffness: 440,
  damping: 28,
};

function formatRevenue(revenueInThousands: number): string {
  return `$${revenueInThousands.toFixed(1)}K`;
}

function toSortingState(
  defaultSortKey: LeaderboardSortKey | "none",
  defaultSortDirection: LeaderboardSortDirection
): SortingState {
  if (defaultSortKey === "none") {
    return [];
  }
  return [{ id: defaultSortKey, desc: defaultSortDirection === "desc" }];
}

function toCriteria(sorting: SortingState): LeaderboardSortCriterion[] {
  return sorting.map((s) => ({
    key: s.id as LeaderboardSortKey,
    direction: s.desc ? "desc" : "asc",
  }));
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
    showRank = false,
    emptyMessage = "No leaderboard entries to display.",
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

  const [sorting, setSorting] = React.useState<SortingState>(() =>
    toSortingState(defaultSortKey, defaultSortDirection)
  );
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const rowRefs = React.useRef(new Map<string, HTMLTableRowElement>());
  const onSortChangeRef = React.useRef(onSortChange);
  onSortChangeRef.current = onSortChange;

  React.useEffect(() => {
    setSorting(toSortingState(defaultSortKey, defaultSortDirection));
  }, [defaultSortKey, defaultSortDirection]);

  // Trim multi-sort stack to primary sort if multiSort is disabled
  React.useEffect(() => {
    if (!multiSort && sorting.length > 1) {
      const trimmed = [sorting[0]];
      setSorting(trimmed);
      onSortChangeRef.current?.(toCriteria(trimmed));
    }
  }, [multiSort, sorting]);

  const activeKeys = React.useMemo(
    () => new Set(sorting.map((s) => s.id as LeaderboardSortKey)),
    [sorting]
  );

  const columns = React.useMemo<ColumnDef<LeaderboardEntry>[]>(
    () => [
      {
        id: "rep",
        accessorKey: "name",
        sortingFn: "alphanumeric",
        cell: ({ row }) => {
          const entry = row.original;
          return (
            <div className="flex min-w-0 items-center gap-3">
              {showAvatars && (
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-[11px] font-semibold uppercase leading-none tracking-[0.04em] text-muted-foreground"
                >
                  {entry.initials}
                </span>
              )}
              <span className="truncate text-[14px] font-semibold leading-5 tracking-[-0.01em] text-foreground">
                {entry.name}
              </span>
            </div>
          );
        },
      },
      {
        id: "region",
        accessorKey: "region",
        sortingFn: "alphanumeric",
        cell: ({ row }) => (
          <span
            className={cn(
              "text-[13.5px] leading-5 tracking-[0.02em] text-foreground transition-opacity duration-150",
              activeKeys.has("region")
                ? "font-medium opacity-100"
                : "font-normal opacity-75"
            )}
          >
            {row.original.region}
          </span>
        ),
      },
      {
        id: "deals",
        accessorKey: "deals",
        sortingFn: "basic",
        cell: ({ row }) => (
          <span
            className={cn(
              "text-[14px] leading-5 tabular-nums tracking-[-0.01em] text-foreground transition-opacity duration-150",
              activeKeys.has("deals")
                ? "font-medium opacity-100"
                : "font-normal opacity-80"
            )}
          >
            {row.original.deals}
          </span>
        ),
      },
      {
        id: "revenue",
        accessorKey: "revenue",
        sortingFn: "basic",
        cell: ({ row }) => (
          <span
            className={cn(
              "text-[14px] leading-5 tabular-nums tracking-[-0.01em] text-foreground transition-opacity duration-150",
              activeKeys.has("revenue")
                ? "font-medium opacity-100"
                : "font-normal opacity-80"
            )}
          >
            {formatRevenue(row.original.revenue)}
          </span>
        ),
      },
      {
        id: "winRate",
        accessorKey: "winRate",
        sortingFn: "basic",
        cell: ({ row }) => (
          <div className="flex flex-col items-end gap-1">
            <span
              className={cn(
                "text-[14px] leading-4 tabular-nums tracking-[-0.01em] text-foreground transition-opacity duration-150",
                activeKeys.has("winRate")
                  ? "font-medium opacity-100"
                  : "font-normal opacity-80"
              )}
            >
              {row.original.winRate}%
            </span>
            <span
              aria-hidden="true"
              className="h-[2px] w-11 overflow-hidden rounded-full bg-secondary"
            >
              <span
                className="block h-full rounded-full bg-foreground opacity-60 transition-[width] duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, row.original.winRate))}%`,
                }}
              />
            </span>
          </div>
        ),
      },
    ],
    [showAvatars, activeKeys]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableMultiSort: multiSort,
  });

  const sortedRows = table.getRowModel().rows;

  const handleHeaderClick = React.useCallback(
    (columnKey: LeaderboardSortKey, isShiftPressed: boolean) => {
      const meta = COLUMN_META[columnKey];
      const effectiveDefaultDirection =
        defaultSortKey === columnKey
          ? defaultSortDirection
          : meta.defaultDirection;
      const effectiveDefaultDesc = effectiveDefaultDirection === "desc";

      const existingIndex = sorting.findIndex((s) => s.id === columnKey);
      let next: SortingState;

      if (multiSort && isShiftPressed) {
        if (existingIndex === -1) {
          next = [...sorting, { id: columnKey, desc: effectiveDefaultDesc }];
        } else {
          const current = sorting[existingIndex];
          if (current.desc === effectiveDefaultDesc) {
            next = sorting.map((item, idx) =>
              idx === existingIndex ? { ...item, desc: !current.desc } : item
            );
          } else {
            next = sorting.filter((_, idx) => idx !== existingIndex);
          }
        }
      } else {
        if (existingIndex === 0 && sorting.length === 1) {
          const current = sorting[0];
          if (current.desc === effectiveDefaultDesc) {
            next = [{ id: columnKey, desc: !current.desc }];
          } else {
            next = [];
          }
        } else {
          next = [{ id: columnKey, desc: effectiveDefaultDesc }];
        }
      }

      setSorting(next);
      onSortChangeRef.current?.(toCriteria(next));
    },
    [sorting, multiSort, defaultSortKey, defaultSortDirection]
  );

  const liveAnnouncement = React.useMemo(() => {
    if (sorting.length === 0) {
      return "Leaderboard sorted in default order.";
    }
    const parts = sorting.map((s) => {
      const meta = COLUMN_META[s.id as LeaderboardSortKey];
      const label = meta ? meta.label : s.id;
      return `${label} ${s.desc ? "descending" : "ascending"}`;
    });
    return `Leaderboard sorted by ${parts.join(", then ")}.`;
  }, [sorting]);

  const activeHintText = React.useMemo(() => {
    if (!multiSort) {
      return "";
    }
    if (sorting.length > 1) {
      return `${sorting.length} sorts active`;
    }
    return hint;
  }, [multiSort, sorting.length, hint]);

  const handleRowActivate = React.useCallback(
    (entry: LeaderboardEntry) => {
      const isDeselecting = selectedId === entry.id;
      setSelectedId(isDeselecting ? null : entry.id);
      onRowSelect?.(isDeselecting ? null : entry);
    },
    [selectedId, onRowSelect]
  );

  const handleRowKeyDown = React.useCallback(
    (
      event: React.KeyboardEvent<HTMLTableRowElement>,
      entry: LeaderboardEntry,
      rowIndex: number
    ) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleRowActivate(entry);
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        const nextRow = sortedRows[rowIndex + 1];
        if (nextRow) {
          rowRefs.current.get(nextRow.original.id)?.focus();
        }
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        const prevRow = sortedRows[rowIndex - 1];
        if (prevRow) {
          rowRefs.current.get(prevRow.original.id)?.focus();
        }
        return;
      }

      if (event.key === "Home") {
        event.preventDefault();
        const firstRow = sortedRows[0];
        if (firstRow) {
          rowRefs.current.get(firstRow.original.id)?.focus();
        }
        return;
      }

      if (event.key === "End") {
        event.preventDefault();
        const lastRow = sortedRows[sortedRows.length - 1];
        if (lastRow) {
          rowRefs.current.get(lastRow.original.id)?.focus();
        }
      }
    },
    [handleRowActivate, sortedRows]
  );

  const colCount = table.getAllColumns().length + (showRank ? 1 : 0);

  return (
    <div
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      className={cn(
        "w-full max-w-[880px] overflow-hidden rounded-xl border border-border bg-card font-sans text-card-foreground antialiased dark:bg-card dark:text-card-foreground",
        className
      )}
      {...rest}
    >
      {/* Top Card Header */}
      <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4 sm:py-5">
        <h2
          id={titleId}
          className="text-base font-semibold leading-6 tracking-[-0.02em] text-foreground sm:text-[17px]"
        >
          {title}
        </h2>
        {multiSort && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-normal leading-5 tracking-[-0.005em] text-muted-foreground sm:text-[13px]">
              {activeHintText}
            </span>
            <AnimatePresence initial={false}>
              {sorting.length > 1 && (
                <motion.button
                  key="clear-sorts"
                  type="button"
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 0, scale: 0.9 }
                  }
                  transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}
                  onClick={() => {
                    setSorting([]);
                    onSortChangeRef.current?.([]);
                  }}
                  className="rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Clear
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Screen-reader live sort announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Native Semantic HTML Table powered by @tanstack/react-table */}
      <div className="w-full overflow-x-auto">
        <table
          aria-labelledby={titleId}
          className="w-full min-w-[560px] table-fixed border-separate border-spacing-0 text-left"
        >
          <colgroup>
            {showRank && <col className="w-[52px]" />}
            {table.getAllColumns().map((col) => {
              const meta = COLUMN_META[col.id as LeaderboardSortKey];
              return <col key={col.id} className={meta.widthClass} />;
            })}
          </colgroup>

          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="bg-card">
                {showRank && (
                  <th
                    scope="col"
                    className="border-b border-border py-3 pl-6 pr-2 text-left text-[13px] font-medium leading-5 text-muted-foreground"
                  >
                    #
                  </th>
                )}
                {headerGroup.headers.map((header, colIdx) => {
                  const colKey = header.column.id as LeaderboardSortKey;
                  const meta = COLUMN_META[colKey];
                  const sortIndex = sorting.findIndex((s) => s.id === colKey);
                  const activeCriterion =
                    sortIndex !== -1 ? sorting[sortIndex] : null;
                  const isActive = activeCriterion !== null;
                  const isRight = meta.align === "right";
                  const isFirst = colIdx === 0 && !showRank;
                  const isLast = colIdx === headerGroup.headers.length - 1;
                  const ariaSort: "ascending" | "descending" | "none" =
                    activeCriterion
                      ? activeCriterion.desc
                        ? "descending"
                        : "ascending"
                      : "none";

                  const arrowNode = (
                    <AnimatePresence initial={false} mode="popLayout">
                      {isActive && activeCriterion && (
                        <motion.span
                          key={`arrow-${colKey}`}
                          aria-hidden="true"
                          initial={
                            prefersReducedMotion
                              ? false
                              : { opacity: 0, y: 3, scale: 0.65 }
                          }
                          animate={{
                            opacity: 1,
                            y: 0,
                            scale: 1,
                            rotate: activeCriterion.desc ? 180 : 0,
                          }}
                          exit={
                            prefersReducedMotion
                              ? undefined
                              : { opacity: 0, y: -3, scale: 0.65 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : ARROW_SPRING
                          }
                          className="inline-flex shrink-0 items-center justify-center text-foreground"
                        >
                          <ArrowUp className="h-3.5 w-3.5 stroke-[2.25]" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  );

                  const priorityBadge = (
                    <AnimatePresence initial={false}>
                      {isActive && sorting.length > 1 && (
                        <motion.span
                          key={`badge-${colKey}`}
                          initial={
                            prefersReducedMotion
                              ? false
                              : { opacity: 0, scale: 0.6 }
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          exit={
                            prefersReducedMotion
                              ? undefined
                              : { opacity: 0, scale: 0.6 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : BADGE_SPRING
                          }
                          aria-label={`Sort priority ${sortIndex + 1}`}
                          className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-semibold tabular-nums text-foreground"
                        >
                          {sortIndex + 1}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  );

                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={ariaSort}
                      className={cn(
                        "border-b border-border py-3 font-medium",
                        isFirst ? "pl-6 pr-3" : isLast ? "pl-3 pr-6" : "px-3",
                        isRight ? "text-right" : "text-left"
                      )}
                    >
                      <button
                        type="button"
                        onClick={(event) =>
                          handleHeaderClick(colKey, event.shiftKey)
                        }
                        className={cn(
                          "relative inline-flex cursor-pointer select-none items-center gap-1.5 rounded-sm py-0.5 text-[13px] font-medium leading-5 tracking-[-0.005em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isRight && "justify-end",
                          isActive
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {isRight && priorityBadge}
                        {isRight && arrowNode}
                        <span>{meta.label}</span>
                        {!isRight && arrowNode}
                        {!isRight && priorityBadge}
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <LayoutGroup id={layoutGroupId}>
            <tbody>
              {sortedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={colCount}
                    className="px-6 py-12 text-center text-sm text-muted-foreground"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                sortedRows.map((row, rowIndex) => {
                  const entry = row.original;
                  const isSelected = selectedId === entry.id;
                  const cellBorderClass =
                    "border-b border-border group-last/row:border-b-0";
                  return (
                    <motion.tr
                      key={row.id}
                      ref={(el) => {
                        if (el) {
                          rowRefs.current.set(entry.id, el);
                        } else {
                          rowRefs.current.delete(entry.id);
                        }
                      }}
                      layout={prefersReducedMotion ? false : "position"}
                      transition={
                        prefersReducedMotion ? { duration: 0 } : ROW_SPRING
                      }
                      tabIndex={0}
                      data-selected={isSelected ? "true" : undefined}
                      onClick={() => handleRowActivate(entry)}
                      onKeyDown={(event) =>
                        handleRowKeyDown(event, entry, rowIndex)
                      }
                      className={cn(
                        "group/row h-[52px] cursor-default bg-card transition-colors duration-150 hover:bg-muted dark:hover:bg-muted focus-visible:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        isSelected && "bg-muted"
                      )}
                    >
                      {showRank && (
                        <td
                          className={cn(
                            cellBorderClass,
                            "py-2.5 pl-6 pr-2 text-left align-middle text-xs font-medium tabular-nums text-muted-foreground"
                          )}
                        >
                          {rowIndex + 1}
                        </td>
                      )}

                      {row.getVisibleCells().map((cell, cellIdx) => {
                        const colKey = cell.column.id as LeaderboardSortKey;
                        const meta = COLUMN_META[colKey];
                        const isFirst = cellIdx === 0 && !showRank;
                        const isLast =
                          cellIdx === row.getVisibleCells().length - 1;

                        return (
                          <td
                            key={cell.id}
                            className={cn(
                              cellBorderClass,
                              "py-2.5 align-middle",
                              isFirst
                                ? "pl-6 pr-3"
                                : isLast
                                  ? "pl-3 pr-6"
                                  : "px-3",
                              meta.align === "right"
                                ? "text-right"
                                : "text-left"
                            )}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        );
                      })}
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </LayoutGroup>
        </table>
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
