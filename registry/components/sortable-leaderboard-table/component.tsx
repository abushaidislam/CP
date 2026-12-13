"use client";

import * as React from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import {
  ArrowUp,
  Briefcase,
  DollarSign,
  Search,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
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

export interface LeaderboardFilterState {
  search: string;
  region: string;
}

export interface SortableLeaderboardTableProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Header title displayed at the top-left of the card. */
  title?: string;
  /** Helper hint displayed at the top-right when multi-sort is enabled. */
  hint?: string;
  /** Rows to display, filter, and sort. */
  data?: LeaderboardEntry[];
  /** Initial or reactive sort column key ("none" for unsorted). */
  defaultSortKey?: LeaderboardSortKey | "none";
  /** Initial or reactive sort direction. */
  defaultSortDirection?: LeaderboardSortDirection;
  /** Enable Shift-click multi-column sorting. */
  multiSort?: boolean;
  /** Display the animated KPI summary bar below the header. */
  showSummary?: boolean;
  /** Display the live search input in the filter toolbar. */
  enableSearch?: boolean;
  /** Display gliding region filter pills in the filter toolbar. */
  enableRegionFilter?: boolean;
  /** Placeholder text for the live search input. */
  searchPlaceholder?: string;
  /** Display circular initials avatars next to each rep name. */
  showAvatars?: boolean;
  /** Display a numeric rank column (#1, #2, #3...) on the left. */
  showRank?: boolean;
  /** Text displayed when data is empty. */
  emptyMessage?: string;
  /** Callback fired whenever the active sort stack changes. */
  onSortChange?: (criteria: LeaderboardSortCriterion[]) => void;
  /** Callback fired whenever the search query or selected region changes. */
  onFilterChange?: (filters: LeaderboardFilterState) => void;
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

interface ColumnDefinition {
  key: LeaderboardSortKey;
  label: string;
  align: "left" | "right";
  widthClass: string;
  widthWithRankClass: string;
  defaultDirection: LeaderboardSortDirection;
}

const COLUMNS: ColumnDefinition[] = [
  {
    key: "rep",
    label: "Rep",
    align: "left",
    widthClass: "w-[40%]",
    widthWithRankClass: "w-[32%]",
    defaultDirection: "asc",
  },
  {
    key: "region",
    label: "Region",
    align: "left",
    widthClass: "w-[15%]",
    widthWithRankClass: "w-[14%]",
    defaultDirection: "asc",
  },
  {
    key: "deals",
    label: "Deals",
    align: "right",
    widthClass: "w-[13%]",
    widthWithRankClass: "w-[13%]",
    defaultDirection: "desc",
  },
  {
    key: "revenue",
    label: "Revenue",
    align: "right",
    widthClass: "w-[17%]",
    widthWithRankClass: "w-[17%]",
    defaultDirection: "desc",
  },
  {
    key: "winRate",
    label: "Win rate",
    align: "right",
    widthClass: "w-[15%]",
    widthWithRankClass: "w-[15%]",
    defaultDirection: "desc",
  },
];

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

const PILL_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
};

const ALL_REGIONS_KEY = "All";

function formatRevenue(revenueInThousands: number): string {
  if (!Number.isFinite(revenueInThousands) || revenueInThousands === 0) {
    return "$0";
  }

  const sign = revenueInThousands < 0 ? "-" : "";
  const abs = Math.abs(revenueInThousands);

  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2).replace(/\.00$/, ".0")}B`;
  }
  if (abs >= 1_000) {
    const millions = abs / 1_000;
    const formatted =
      millions >= 100
        ? millions.toFixed(1)
        : millions.toFixed(2).replace(/\.00$/, ".0");
    return `${sign}$${formatted}M`;
  }
  if (abs < 1) {
    return `${sign}$${Math.round(abs * 1_000)}`;
  }
  return `${sign}$${abs.toFixed(1)}K`;
}

function formatInteger(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

interface AnimatedMetricValueProps {
  value: number;
  format: (n: number) => string;
  prefersReducedMotion: boolean;
}

function AnimatedMetricValue({
  value,
  format,
  prefersReducedMotion,
}: AnimatedMetricValueProps) {
  const spanRef = React.useRef<HTMLSpanElement>(null);
  const spring = useSpring(value, {
    stiffness: 180,
    damping: 26,
    mass: 0.8,
  });

  React.useEffect(() => {
    const unsubscribe = spring.on("change", (latest) => {
      if (spanRef.current) {
        spanRef.current.textContent = format(latest);
      }
    });
    return unsubscribe;
  }, [spring, format]);

  React.useEffect(() => {
    if (prefersReducedMotion) {
      spring.jump(value);
      if (spanRef.current) {
        spanRef.current.textContent = format(value);
      }
      return;
    }
    spring.set(value);
  }, [value, prefersReducedMotion, spring, format]);

  return (
    <span ref={spanRef} className="tabular-nums">
      {format(value)}
    </span>
  );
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
    showSummary = true,
    enableSearch = true,
    enableRegionFilter = true,
    searchPlaceholder = "Search rep or region...",
    showAvatars = true,
    showRank = false,
    emptyMessage = "No leaderboard entries to display.",
    onSortChange,
    onFilterChange,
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
  const regionPillLayoutId = `leaderboard-region-pill-${safeId}`;
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [sortCriteria, setSortCriteria] = React.useState<
    LeaderboardSortCriterion[]
  >(() => buildInitialCriteria(defaultSortKey, defaultSortDirection));

  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [selectedRegion, setSelectedRegion] =
    React.useState<string>(ALL_REGIONS_KEY);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);

  const rowRefs = React.useRef(new Map<string, HTMLTableRowElement>());
  const onSortChangeRef = React.useRef(onSortChange);
  onSortChangeRef.current = onSortChange;
  const onFilterChangeRef = React.useRef(onFilterChange);
  onFilterChangeRef.current = onFilterChange;
  const onRowSelectRef = React.useRef(onRowSelect);
  onRowSelectRef.current = onRowSelect;

  React.useEffect(() => {
    setSortCriteria(buildInitialCriteria(defaultSortKey, defaultSortDirection));
  }, [defaultSortKey, defaultSortDirection]);

  React.useEffect(() => {
    if (!multiSort && sortCriteria.length > 1) {
      const trimmed = [sortCriteria[0]];
      setSortCriteria(trimmed);
      onSortChangeRef.current?.(trimmed);
    }
  }, [multiSort, sortCriteria]);

  React.useEffect(() => {
    if (!enableSearch && searchQuery !== "") {
      setSearchQuery("");
      onFilterChangeRef.current?.({ search: "", region: selectedRegion });
    }
  }, [enableSearch, searchQuery, selectedRegion]);

  React.useEffect(() => {
    if (!enableRegionFilter && selectedRegion !== ALL_REGIONS_KEY) {
      setSelectedRegion(ALL_REGIONS_KEY);
      onFilterChangeRef.current?.({
        search: searchQuery,
        region: ALL_REGIONS_KEY,
      });
    }
  }, [enableRegionFilter, selectedRegion, searchQuery]);

  const regions = React.useMemo(() => {
    const unique = new Set<string>();
    for (const entry of data) {
      const trimmed = entry.region.trim();
      if (trimmed) {
        unique.add(trimmed);
      }
    }
    return [ALL_REGIONS_KEY, ...Array.from(unique)];
  }, [data]);

  React.useEffect(() => {
    if (
      selectedRegion !== ALL_REGIONS_KEY &&
      !regions.includes(selectedRegion)
    ) {
      setSelectedRegion(ALL_REGIONS_KEY);
      onFilterChangeRef.current?.({
        search: searchQuery,
        region: ALL_REGIONS_KEY,
      });
    }
  }, [regions, selectedRegion, searchQuery]);

  const handleSearchChange = React.useCallback(
    (nextSearch: string) => {
      setSearchQuery(nextSearch);
      onFilterChangeRef.current?.({
        search: nextSearch,
        region: selectedRegion,
      });
    },
    [selectedRegion]
  );

  const handleRegionChange = React.useCallback(
    (nextRegion: string) => {
      setSelectedRegion(nextRegion);
      onFilterChangeRef.current?.({
        search: searchQuery,
        region: nextRegion,
      });
    },
    [searchQuery]
  );

  const handleResetFilters = React.useCallback(() => {
    setSearchQuery("");
    setSelectedRegion(ALL_REGIONS_KEY);
    onFilterChangeRef.current?.({
      search: "",
      region: ALL_REGIONS_KEY,
    });
  }, []);

  const filteredData = React.useMemo(() => {
    const normalizedQuery = enableSearch
      ? searchQuery.trim().toLowerCase()
      : "";
    const activeRegion = enableRegionFilter ? selectedRegion : ALL_REGIONS_KEY;

    if (!normalizedQuery && activeRegion === ALL_REGIONS_KEY) {
      return data;
    }

    return data.filter((entry) => {
      if (
        activeRegion !== ALL_REGIONS_KEY &&
        entry.region.trim() !== activeRegion
      ) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        entry.name.toLowerCase().includes(normalizedQuery) ||
        entry.region.toLowerCase().includes(normalizedQuery) ||
        entry.initials.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [data, searchQuery, selectedRegion, enableSearch, enableRegionFilter]);

  const summaryMetrics = React.useMemo(() => {
    const count = filteredData.length;
    if (count === 0) {
      return {
        totalRevenue: 0,
        totalDeals: 0,
        avgWinRate: 0,
        activeReps: 0,
      };
    }

    let totalRevenue = 0;
    let totalDeals = 0;
    let totalWinRate = 0;

    for (const entry of filteredData) {
      totalRevenue += entry.revenue;
      totalDeals += entry.deals;
      totalWinRate += entry.winRate;
    }

    return {
      totalRevenue,
      totalDeals,
      avgWinRate: totalWinRate / count,
      activeReps: count,
    };
  }, [filteredData]);

  const handleHeaderClick = React.useCallback(
    (column: ColumnDefinition, isShiftPressed: boolean) => {
      const effectiveDefaultDirection =
        defaultSortKey === column.key
          ? defaultSortDirection
          : column.defaultDirection;

      const existingIndex = sortCriteria.findIndex((c) => c.key === column.key);
      let next: LeaderboardSortCriterion[];

      if (multiSort && isShiftPressed) {
        if (existingIndex === -1) {
          next = [
            ...sortCriteria,
            { key: column.key, direction: effectiveDefaultDirection },
          ];
        } else {
          const current = sortCriteria[existingIndex];
          const toggledDirection: LeaderboardSortDirection =
            current.direction === "asc" ? "desc" : "asc";
          if (current.direction === effectiveDefaultDirection) {
            next = sortCriteria.map((item, idx) =>
              idx === existingIndex
                ? { ...item, direction: toggledDirection }
                : item
            );
          } else {
            next = sortCriteria.filter((_, idx) => idx !== existingIndex);
          }
        }
      } else {
        if (existingIndex === 0 && sortCriteria.length === 1) {
          const current = sortCriteria[0];
          if (current.direction === effectiveDefaultDirection) {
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
          next = [{ key: column.key, direction: effectiveDefaultDirection }];
        }
      }

      setSortCriteria(next);
      onSortChangeRef.current?.(next);
    },
    [sortCriteria, multiSort, defaultSortKey, defaultSortDirection]
  );

  const sortedData = React.useMemo(() => {
    if (sortCriteria.length === 0) {
      return filteredData;
    }
    return [...filteredData].sort((a, b) => {
      for (const criterion of sortCriteria) {
        const delta = compareEntries(a, b, criterion);
        if (delta !== 0) {
          return delta;
        }
      }
      return 0;
    });
  }, [filteredData, sortCriteria]);

  React.useEffect(() => {
    if (
      selectedId !== null &&
      !sortedData.some((entry) => entry.id === selectedId)
    ) {
      setSelectedId(null);
      onRowSelectRef.current?.(null);
    }
    if (
      focusedId !== null &&
      !sortedData.some((entry) => entry.id === focusedId)
    ) {
      setFocusedId(null);
    }
  }, [sortedData, selectedId, focusedId]);

  const activeKeys = React.useMemo(
    () => new Set(sortCriteria.map((c) => c.key)),
    [sortCriteria]
  );

  const liveAnnouncement = React.useMemo(() => {
    const scopeLabel =
      selectedRegion !== ALL_REGIONS_KEY ? ` in ${selectedRegion}` : "";
    const countLabel = `${sortedData.length} ${sortedData.length === 1 ? "rep" : "reps"} shown${scopeLabel}.`;
    if (sortCriteria.length === 0) {
      return `${countLabel} Leaderboard sorted in default order.`;
    }
    const parts = sortCriteria.map((c) => {
      const col = COLUMNS.find((item) => item.key === c.key);
      const label = col ? col.label : c.key;
      return `${label} ${c.direction === "asc" ? "ascending" : "descending"}`;
    });
    return `${countLabel} Sorted by ${parts.join(", then ")}.`;
  }, [sortCriteria, sortedData.length, selectedRegion]);

  const activeHintText = React.useMemo(() => {
    if (!multiSort) {
      return "";
    }
    if (sortCriteria.length > 1) {
      return `${sortCriteria.length} sorts active`;
    }
    return hint;
  }, [multiSort, sortCriteria.length, hint]);

  const activeTabRowId = React.useMemo(() => {
    if (focusedId && sortedData.some((entry) => entry.id === focusedId)) {
      return focusedId;
    }
    if (selectedId && sortedData.some((entry) => entry.id === selectedId)) {
      return selectedId;
    }
    return sortedData[0]?.id ?? null;
  }, [focusedId, selectedId, sortedData]);

  const handleRowActivate = React.useCallback(
    (entry: LeaderboardEntry) => {
      const isDeselecting = selectedId === entry.id;
      setFocusedId(entry.id);
      setSelectedId(isDeselecting ? null : entry.id);
      onRowSelectRef.current?.(isDeselecting ? null : entry);
    },
    [selectedId]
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

      let targetEntry: LeaderboardEntry | undefined;

      if (event.key === "ArrowDown") {
        targetEntry = sortedData[rowIndex + 1];
      } else if (event.key === "ArrowUp") {
        targetEntry = sortedData[rowIndex - 1];
      } else if (event.key === "Home") {
        targetEntry = sortedData[0];
      } else if (event.key === "End") {
        targetEntry = sortedData[sortedData.length - 1];
      } else {
        return;
      }

      event.preventDefault();
      if (targetEntry) {
        setFocusedId(targetEntry.id);
        rowRefs.current.get(targetEntry.id)?.focus();
      }
    },
    [handleRowActivate, sortedData]
  );

  const hasActiveFilters =
    (enableSearch && searchQuery.trim().length > 0) ||
    (enableRegionFilter && selectedRegion !== ALL_REGIONS_KEY);

  const showToolbar = enableSearch || enableRegionFilter;
  const colCount = COLUMNS.length + (showRank ? 1 : 0);

  return (
    <div
      ref={ref}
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
              {sortCriteria.length > 1 && (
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
                    setSortCriteria([]);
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

      {/* Animated KPI Summary Bar */}
      {showSummary && (
        <div className="grid grid-cols-2 divide-y divide-border border-b border-border bg-muted/30 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="flex flex-col gap-1 px-6 py-3.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-medium tracking-[-0.005em] text-muted-foreground">
              <span>Total revenue</span>
              <DollarSign
                aria-hidden="true"
                className="h-3.5 w-3.5 text-muted-foreground/70"
              />
            </div>
            <div className="text-[18px] font-semibold leading-6 tracking-[-0.02em] text-foreground sm:text-[19px]">
              <AnimatedMetricValue
                value={summaryMetrics.totalRevenue}
                format={formatRevenue}
                prefersReducedMotion={prefersReducedMotion}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 px-6 py-3.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-medium tracking-[-0.005em] text-muted-foreground">
              <span>Closed deals</span>
              <Briefcase
                aria-hidden="true"
                className="h-3.5 w-3.5 text-muted-foreground/70"
              />
            </div>
            <div className="text-[18px] font-semibold leading-6 tracking-[-0.02em] text-foreground sm:text-[19px]">
              <AnimatedMetricValue
                value={summaryMetrics.totalDeals}
                format={formatInteger}
                prefersReducedMotion={prefersReducedMotion}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 px-6 py-3.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-medium tracking-[-0.005em] text-muted-foreground">
              <span>Avg win rate</span>
              <TrendingUp
                aria-hidden="true"
                className="h-3.5 w-3.5 text-muted-foreground/70"
              />
            </div>
            <div className="text-[18px] font-semibold leading-6 tracking-[-0.02em] text-foreground sm:text-[19px]">
              <AnimatedMetricValue
                value={summaryMetrics.avgWinRate}
                format={formatPercent}
                prefersReducedMotion={prefersReducedMotion}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 px-6 py-3.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px] font-medium tracking-[-0.005em] text-muted-foreground">
              <span>Active reps</span>
              <Users
                aria-hidden="true"
                className="h-3.5 w-3.5 text-muted-foreground/70"
              />
            </div>
            <div className="flex items-baseline gap-1.5 text-[18px] font-semibold leading-6 tracking-[-0.02em] text-foreground sm:text-[19px]">
              <AnimatedMetricValue
                value={summaryMetrics.activeReps}
                format={formatInteger}
                prefersReducedMotion={prefersReducedMotion}
              />
              {data.length > 0 && summaryMetrics.activeReps !== data.length && (
                <span className="text-xs font-normal tabular-nums text-muted-foreground">
                  / {data.length}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter & Live Search Toolbar */}
      {showToolbar && (
        <div className="flex flex-col gap-3 border-b border-border bg-card px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
          {enableRegionFilter ? (
            <div
              role="tablist"
              aria-label="Filter leaderboard by region"
              className="inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-border bg-secondary/60 p-0.5"
            >
              {regions.map((region) => {
                const isRegionActive = selectedRegion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    role="tab"
                    aria-selected={isRegionActive}
                    onClick={() => handleRegionChange(region)}
                    className={cn(
                      "relative cursor-pointer select-none rounded-md px-2.5 py-1 text-xs font-medium leading-4 tracking-[-0.005em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isRegionActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isRegionActive && (
                      <motion.span
                        layoutId={regionPillLayoutId}
                        transition={
                          prefersReducedMotion ? { duration: 0 } : PILL_SPRING
                        }
                        className="absolute inset-0 rounded-md border border-border bg-background shadow-2xs dark:bg-card"
                      />
                    )}
                    <span className="relative z-10">{region}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          {enableSearch && (
            <div className="relative w-full sm:w-[224px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && searchQuery) {
                    event.preventDefault();
                    handleSearchChange("");
                  }
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 w-full rounded-lg border border-border bg-background pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-secondary/40"
              />
              <AnimatePresence initial={false}>
                {searchQuery.length > 0 && (
                  <motion.button
                    key="clear-search"
                    type="button"
                    aria-label="Clear search"
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, scale: 0.8 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      prefersReducedMotion
                        ? undefined
                        : { opacity: 0, scale: 0.8 }
                    }
                    transition={{ duration: prefersReducedMotion ? 0 : 0.12 }}
                    onClick={() => handleSearchChange("")}
                    className="absolute right-1.5 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3 w-3" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* Screen-reader live sort & filter announcement */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Native Semantic HTML Table */}
      <div className="w-full overflow-x-auto">
        <table
          aria-labelledby={titleId}
          className="w-full min-w-[560px] table-fixed border-separate border-spacing-0 text-left"
        >
          <colgroup>
            {showRank && <col className="w-[9%]" />}
            {COLUMNS.map((column) => (
              <col
                key={column.key}
                className={
                  showRank ? column.widthWithRankClass : column.widthClass
                }
              />
            ))}
          </colgroup>

          <thead>
            <tr className="bg-card">
              {showRank && (
                <th
                  scope="col"
                  className="border-b border-border py-3 pl-6 pr-2 text-left text-[13px] font-medium leading-5 text-muted-foreground"
                >
                  #
                </th>
              )}
              {COLUMNS.map((column, colIdx) => {
                const sortIndex = sortCriteria.findIndex(
                  (c) => c.key === column.key
                );
                const activeCriterion =
                  sortIndex !== -1 ? sortCriteria[sortIndex] : null;
                const isActive = activeCriterion !== null;
                const isRight = column.align === "right";
                const isFirst = colIdx === 0 && !showRank;
                const isLast = colIdx === COLUMNS.length - 1;
                const ariaSort: "ascending" | "descending" | "none" =
                  activeCriterion
                    ? activeCriterion.direction === "asc"
                      ? "ascending"
                      : "descending"
                    : "none";

                const arrowNode = (
                  <AnimatePresence initial={false}>
                    {isActive && activeCriterion && (
                      <motion.span
                        key={`arrow-${column.key}`}
                        aria-hidden="true"
                        initial={
                          prefersReducedMotion
                            ? false
                            : {
                                opacity: 0,
                                width: 0,
                                marginLeft: 0,
                                marginRight: 0,
                              }
                        }
                        animate={{
                          opacity: 1,
                          width: 14,
                          marginLeft: isRight ? 0 : 6,
                          marginRight: isRight ? 6 : 0,
                        }}
                        exit={
                          prefersReducedMotion
                            ? undefined
                            : {
                                opacity: 0,
                                width: 0,
                                marginLeft: 0,
                                marginRight: 0,
                              }
                        }
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : ARROW_SPRING
                        }
                        className="inline-flex shrink-0 items-center justify-center overflow-hidden text-foreground"
                      >
                        <motion.span
                          initial={prefersReducedMotion ? false : { scale: 0.7 }}
                          animate={{
                            scale: 1,
                            rotate:
                              activeCriterion.direction === "asc" ? 0 : 180,
                          }}
                          exit={
                            prefersReducedMotion ? undefined : { scale: 0.7 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : ARROW_SPRING
                          }
                          className="inline-flex h-3.5 w-3.5 items-center justify-center"
                        >
                          <ArrowUp className="h-3.5 w-3.5 stroke-[2.25]" />
                        </motion.span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                );

                const priorityBadge = (
                  <AnimatePresence initial={false}>
                    {isActive && sortCriteria.length > 1 && (
                      <motion.span
                        key={`badge-${column.key}`}
                        initial={
                          prefersReducedMotion
                            ? false
                            : {
                                opacity: 0,
                                width: 0,
                                scale: 0.6,
                                marginLeft: 0,
                                marginRight: 0,
                              }
                        }
                        animate={{
                          opacity: 1,
                          width: 16,
                          scale: 1,
                          marginLeft: isRight ? 0 : 4,
                          marginRight: isRight ? 4 : 0,
                        }}
                        exit={
                          prefersReducedMotion
                            ? undefined
                            : {
                                opacity: 0,
                                width: 0,
                                scale: 0.6,
                                marginLeft: 0,
                                marginRight: 0,
                              }
                        }
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : BADGE_SPRING
                        }
                        aria-label={`Sort priority ${sortIndex + 1}`}
                        className="inline-flex h-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-[10px] font-semibold tabular-nums text-foreground"
                      >
                        {sortIndex + 1}
                      </motion.span>
                    )}
                  </AnimatePresence>
                );

                return (
                  <th
                    key={column.key}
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
                        handleHeaderClick(column, event.shiftKey)
                      }
                      className={cn(
                        "relative inline-flex cursor-pointer select-none items-center rounded-sm py-0.5 text-[13px] font-medium leading-5 tracking-[-0.005em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isRight && "justify-end",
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
                  </th>
                );
              })}
            </tr>
          </thead>

          <LayoutGroup id={layoutGroupId}>
            <tbody>
              {sortedData.length === 0 ? (
                <tr>
                  <td
                    colSpan={colCount}
                    className="px-6 py-12 text-center text-sm text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <span>
                        {hasActiveFilters
                          ? "No matching reps found for the active filters."
                          : emptyMessage}
                      </span>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="cursor-pointer rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Reset filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                sortedData.map((entry, rowIndex) => {
                  const isSelected = selectedId === entry.id;
                  const isTabStop = entry.id === activeTabRowId;
                  const cellBorderClass =
                    "border-b border-border bg-inherit group-last/row:border-b-0";
                  return (
                    <motion.tr
                      key={entry.id}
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
                      tabIndex={isTabStop ? 0 : -1}
                      aria-selected={isSelected}
                      data-selected={isSelected ? "true" : undefined}
                      onFocus={() => setFocusedId(entry.id)}
                      onClick={() => handleRowActivate(entry)}
                      onKeyDown={(event) =>
                        handleRowKeyDown(event, entry, rowIndex)
                      }
                      className={cn(
                        "group/row h-[52px] cursor-pointer bg-card transition-colors duration-150 hover:bg-muted dark:hover:bg-muted focus-visible:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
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

                      {/* Rep */}
                      <td
                        className={cn(
                          cellBorderClass,
                          "py-2.5 pr-3 align-middle",
                          showRank ? "pl-3" : "pl-6"
                        )}
                      >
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
                      </td>

                      {/* Region */}
                      <td
                        className={cn(
                          cellBorderClass,
                          "px-3 py-2.5 text-left align-middle"
                        )}
                      >
                        <span
                          className={cn(
                            "text-[13.5px] leading-5 tracking-[0.02em] text-foreground transition-opacity duration-150",
                            activeKeys.has("region")
                              ? "font-medium opacity-100"
                              : "font-normal opacity-75"
                          )}
                        >
                          {entry.region}
                        </span>
                      </td>

                      {/* Deals */}
                      <td
                        className={cn(
                          cellBorderClass,
                          "px-3 py-2.5 text-right align-middle"
                        )}
                      >
                        <span
                          className={cn(
                            "text-[14px] leading-5 tabular-nums tracking-[-0.01em] text-foreground transition-opacity duration-150",
                            activeKeys.has("deals")
                              ? "font-medium opacity-100"
                              : "font-normal opacity-80"
                          )}
                        >
                          {entry.deals}
                        </span>
                      </td>

                      {/* Revenue */}
                      <td
                        className={cn(
                          cellBorderClass,
                          "px-3 py-2.5 text-right align-middle"
                        )}
                      >
                        <span
                          className={cn(
                            "text-[14px] leading-5 tabular-nums tracking-[-0.01em] text-foreground transition-opacity duration-150",
                            activeKeys.has("revenue")
                              ? "font-medium opacity-100"
                              : "font-normal opacity-80"
                          )}
                        >
                          {formatRevenue(entry.revenue)}
                        </span>
                      </td>

                      {/* Win rate */}
                      <td
                        className={cn(
                          cellBorderClass,
                          "py-2.5 pl-3 pr-6 text-right align-middle"
                        )}
                      >
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              "text-[14px] leading-4 tabular-nums tracking-[-0.01em] text-foreground transition-opacity duration-150",
                              activeKeys.has("winRate")
                                ? "font-medium opacity-100"
                                : "font-normal opacity-80"
                            )}
                          >
                            {entry.winRate}%
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-[2px] w-11 overflow-hidden rounded-full bg-secondary"
                          >
                            <span
                              className="block h-full rounded-full bg-foreground opacity-60 transition-[width] duration-300"
                              style={{
                                width: `${Math.min(100, Math.max(0, entry.winRate))}%`,
                              }}
                            />
                          </span>
                        </div>
                      </td>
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
