"use client";

import * as React from "react";
import {
  SortableLeaderboardTable,
  type LeaderboardSortDirection,
  type LeaderboardSortKey,
} from "@/components/ui/component";

const settings = {
  title: "Q3 leaderboard",
  defaultSortKey: "revenue",
  defaultSortDirection: "desc",
  multiSort: true,
  showSummary: true,
  enableSearch: true,
  enableRegionFilter: true,
  showAvatars: true,
  showRank: false,
};

const VALID_SORT_KEYS: Array<LeaderboardSortKey | "none"> = [
  "none",
  "rep",
  "region",
  "deals",
  "revenue",
  "winRate",
];

const VALID_DIRECTIONS: LeaderboardSortDirection[] = ["asc", "desc"];

export function Demo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const defaultSortKey: LeaderboardSortKey | "none" = VALID_SORT_KEYS.includes(
    config.defaultSortKey as LeaderboardSortKey | "none"
  )
    ? (config.defaultSortKey as LeaderboardSortKey | "none")
    : "revenue";

  const defaultSortDirection: LeaderboardSortDirection =
    VALID_DIRECTIONS.includes(
      config.defaultSortDirection as LeaderboardSortDirection
    )
      ? (config.defaultSortDirection as LeaderboardSortDirection)
      : "desc";

  return (
    <div className="flex w-full items-center justify-center p-4 sm:p-6">
      <SortableLeaderboardTable
        title={config.title}
        defaultSortKey={defaultSortKey}
        defaultSortDirection={defaultSortDirection}
        multiSort={Boolean(config.multiSort)}
        showSummary={Boolean(config.showSummary)}
        enableSearch={Boolean(config.enableSearch)}
        enableRegionFilter={Boolean(config.enableRegionFilter)}
        showAvatars={Boolean(config.showAvatars)}
        showRank={Boolean(config.showRank)}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;
