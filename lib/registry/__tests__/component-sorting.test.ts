import { describe, expect, it } from "bun:test";
import {
  formatCompactRelativeDate,
  formatDateRangeLabel,
  groupComponentsByDate,
  matchesDateRange,
  resolveDateRangeBounds,
  sortComponents,
  type SortableComponent,
} from "../component-sorting";

const NOW = new Date(2026, 11, 23, 14, 0, 0).getTime(); // Dec 23, 2026 14:00 local
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const SAMPLE: SortableComponent[] = [
  { id: "a", name: "Alpha Card", createdAt: NOW - 40 * DAY, updatedAt: NOW - 2 * HOUR },
  { id: "b", name: "Beta Button", createdAt: NOW - 1 * DAY, updatedAt: NOW - 1 * DAY },
  { id: "c", name: "Gamma Hero", createdAt: NOW - 5 * DAY, updatedAt: NOW - 5 * DAY },
  { id: "d", name: "Delta Badge", createdAt: NOW - 15 * DAY, updatedAt: NOW - 15 * DAY },
];

describe("component-sorting", () => {
  it("sorts by recent, newest, oldest, name-asc, and name-desc", () => {
    expect(sortComponents(SAMPLE, "recent").map((c) => c.id)).toEqual(["a", "b", "c", "d"]);
    expect(sortComponents(SAMPLE, "newest").map((c) => c.id)).toEqual(["b", "c", "d", "a"]);
    expect(sortComponents(SAMPLE, "oldest").map((c) => c.id)).toEqual(["a", "d", "c", "b"]);
    expect(sortComponents(SAMPLE, "name-asc").map((c) => c.id)).toEqual(["a", "b", "d", "c"]);
    expect(sortComponents(SAMPLE, "name-desc").map((c) => c.id)).toEqual(["c", "d", "b", "a"]);
  });

  it("resolves preset and custom date range bounds accurately", () => {
    const today = resolveDateRangeBounds("today", "", "", NOW);
    expect(today.valid).toBe(true);
    expect(SAMPLE.filter((c) => matchesDateRange(c, today, "updated")).map((c) => c.id)).toEqual(["a"]);

    const week = resolveDateRangeBounds("7d", "", "", NOW);
    expect(SAMPLE.filter((c) => matchesDateRange(c, week, "updated")).map((c) => c.id)).toEqual(["a", "b", "c"]);

    const custom = resolveDateRangeBounds("custom", "2026-12-18", "2026-12-23", NOW);
    expect(custom.valid).toBe(true);
    expect(SAMPLE.filter((c) => matchesDateRange(c, custom, "created")).map((c) => c.id)).toEqual(["b", "c"]);

    const inverted = resolveDateRangeBounds("custom", "2026-12-23", "2026-12-10", NOW);
    expect(inverted.valid).toBe(false);
  });

  it("groups components chronologically by local day buckets", () => {
    const sorted = sortComponents(SAMPLE, "recent");
    const groups = groupComponentsByDate(sorted, "recent", NOW);
    expect(groups.map((g) => g.label)).toEqual([
      "Today",
      "Yesterday",
      "Last 7 days",
      "Last 30 days",
    ]);
    expect(groups[0].items.map((c) => c.id)).toEqual(["a"]);
  });

  it("formats readable date range and compact relative date labels", () => {
    expect(formatDateRangeLabel("all")).toBe("All time");
    expect(formatDateRangeLabel("7d")).toBe("Last 7d");
    expect(formatDateRangeLabel("custom", "2026-12-01", "2026-12-23")).toBe("Dec 1 – Dec 23");
    expect(formatCompactRelativeDate(NOW - 2 * HOUR, NOW)).toBe("2h");
    expect(formatCompactRelativeDate(NOW - 5 * DAY, NOW)).toBe("5d");
  });
});
