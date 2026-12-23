export type ComponentSortOption =
  | "recent"
  | "newest"
  | "oldest"
  | "name-asc"
  | "name-desc";

export type DateRangePreset =
  | "all"
  | "today"
  | "7d"
  | "30d"
  | "90d"
  | "custom";

export interface SortableComponent {
  id: string;
  name: string;
  createdAt?: number;
  updatedAt?: number;
}

export interface SortOptionMeta {
  id: ComponentSortOption;
  label: string;
  shortLabel: string;
}

export interface DateRangePresetMeta {
  id: Exclude<DateRangePreset, "custom">;
  label: string;
  shortLabel: string;
}

export interface DateRangeBounds {
  start: number | null;
  end: number | null;
  valid: boolean;
}

export interface DateComponentGroup<T extends SortableComponent> {
  key: string;
  label: string;
  items: T[];
}

export const SORT_OPTIONS: readonly SortOptionMeta[] = [
  { id: "recent", label: "Recently updated", shortLabel: "Recent" },
  { id: "newest", label: "Newest created", shortLabel: "Newest" },
  { id: "oldest", label: "Oldest first", shortLabel: "Oldest" },
  { id: "name-asc", label: "Name (A to Z)", shortLabel: "A–Z" },
  { id: "name-desc", label: "Name (Z to A)", shortLabel: "Z–A" },
];

export const DATE_RANGE_PRESETS: readonly DateRangePresetMeta[] = [
  { id: "all", label: "All time", shortLabel: "All time" },
  { id: "today", label: "Today", shortLabel: "Today" },
  { id: "7d", label: "Last 7 days", shortLabel: "Last 7d" },
  { id: "30d", label: "Last 30 days", shortLabel: "Last 30d" },
  { id: "90d", label: "Last 90 days", shortLabel: "Last 90d" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfLocalDay(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function parseDateInputStart(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 0, 0, 0, 0);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d.getTime();
}

function parseDateInputEnd(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 23, 59, 59, 999);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d.getTime();
}

export function isValidSortOption(value: unknown): value is ComponentSortOption {
  return (
    value === "recent" ||
    value === "newest" ||
    value === "oldest" ||
    value === "name-asc" ||
    value === "name-desc"
  );
}

export function getDateFieldForSort(
  sortBy: ComponentSortOption
): "updated" | "created" {
  return sortBy === "newest" || sortBy === "oldest" ? "created" : "updated";
}

export function resolveComponentTimestamp(
  component: SortableComponent,
  field: "updated" | "created"
): number {
  if (field === "created") {
    return component.createdAt || component.updatedAt || 0;
  }
  return component.updatedAt || component.createdAt || 0;
}

export function resolveDateRangeBounds(
  preset: DateRangePreset,
  customFrom = "",
  customTo = "",
  now = Date.now()
): DateRangeBounds {
  if (preset === "all") {
    return { start: null, end: null, valid: true };
  }

  const todayStart = startOfLocalDay(now);

  if (preset === "today") {
    return { start: todayStart, end: todayStart + DAY_MS - 1, valid: true };
  }
  if (preset === "7d") {
    return { start: todayStart - 6 * DAY_MS, end: todayStart + DAY_MS - 1, valid: true };
  }
  if (preset === "30d") {
    return { start: todayStart - 29 * DAY_MS, end: todayStart + DAY_MS - 1, valid: true };
  }
  if (preset === "90d") {
    return { start: todayStart - 89 * DAY_MS, end: todayStart + DAY_MS - 1, valid: true };
  }

  const hasFrom = customFrom.trim().length > 0;
  const hasTo = customTo.trim().length > 0;
  const start = hasFrom ? parseDateInputStart(customFrom) : null;
  const end = hasTo ? parseDateInputEnd(customTo) : null;

  if ((hasFrom && start === null) || (hasTo && end === null)) {
    return { start: null, end: null, valid: false };
  }
  if (start !== null && end !== null && start > end) {
    return { start, end, valid: false };
  }

  return { start, end, valid: true };
}

export function matchesDateRange(
  component: SortableComponent,
  bounds: DateRangeBounds,
  field: "updated" | "created" = "updated"
): boolean {
  if (!bounds.valid) return true;
  if (bounds.start === null && bounds.end === null) return true;
  const ts = resolveComponentTimestamp(component, field);
  if (ts <= 0) return false;
  if (bounds.start !== null && ts < bounds.start) return false;
  if (bounds.end !== null && ts > bounds.end) return false;
  return true;
}

export function sortComponents<T extends SortableComponent>(
  components: readonly T[],
  sortBy: ComponentSortOption
): T[] {
  const list = [...components];
  list.sort((a, b) => {
    if (sortBy === "name-asc") {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === "name-desc") {
      return b.name.localeCompare(a.name);
    }
    if (sortBy === "oldest") {
      const diff =
        resolveComponentTimestamp(a, "created") -
        resolveComponentTimestamp(b, "created");
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    }
    if (sortBy === "newest") {
      const diff =
        resolveComponentTimestamp(b, "created") -
        resolveComponentTimestamp(a, "created");
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    }
    const diff =
      resolveComponentTimestamp(b, "updated") -
      resolveComponentTimestamp(a, "updated");
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });
  return list;
}

export function groupComponentsByDate<T extends SortableComponent>(
  components: readonly T[],
  sortBy: ComponentSortOption,
  now = Date.now()
): DateComponentGroup<T>[] {
  const field = getDateFieldForSort(sortBy);
  const todayStart = startOfLocalDay(now);
  const yesterdayStart = todayStart - DAY_MS;
  const weekStart = todayStart - 6 * DAY_MS;
  const monthStart = todayStart - 29 * DAY_MS;

  const groups = new Map<string, DateComponentGroup<T>>();

  for (const item of components) {
    const ts = resolveComponentTimestamp(item, field);
    let key: string;
    let label: string;

    if (!ts || ts <= 0) {
      key = "undated";
      label = "Earlier";
    } else if (ts >= todayStart) {
      key = "today";
      label = "Today";
    } else if (ts >= yesterdayStart) {
      key = "yesterday";
      label = "Yesterday";
    } else if (ts >= weekStart) {
      key = "this-week";
      label = "Last 7 days";
    } else if (ts >= monthStart) {
      key = "this-month";
      label = "Last 30 days";
    } else {
      const d = new Date(ts);
      key = `month-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      label = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }

    const existing = groups.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.set(key, { key, label, items: [item] });
    }
  }

  return Array.from(groups.values());
}

function formatIsoDateShort(value: string): string {
  const ms = parseDateInputStart(value);
  if (ms === null) return value;
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatDateRangeLabel(
  preset: DateRangePreset,
  customFrom = "",
  customTo = ""
): string {
  if (preset !== "custom") {
    return (
      DATE_RANGE_PRESETS.find((item) => item.id === preset)?.shortLabel ||
      "All time"
    );
  }
  const hasFrom = customFrom.trim().length > 0;
  const hasTo = customTo.trim().length > 0;
  if (hasFrom && hasTo) {
    return `${formatIsoDateShort(customFrom)} – ${formatIsoDateShort(customTo)}`;
  }
  if (hasFrom) {
    return `From ${formatIsoDateShort(customFrom)}`;
  }
  if (hasTo) {
    return `Until ${formatIsoDateShort(customTo)}`;
  }
  return "Custom range";
}

export function formatCompactRelativeDate(
  timestamp: number,
  now = Date.now()
): string {
  if (!timestamp || timestamp <= 0) return "";
  const diffMs = now - timestamp;
  if (diffMs < 60_000) return "now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d`;
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
