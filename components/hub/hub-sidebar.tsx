"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { AppLogo } from "@/components/ui/app-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { APP_VERSION_LABEL } from "@/lib/app-version";
import {
  Clock,
  Layers,
  LayoutGrid,
  Palette,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { getTagIcon } from "@/lib/registry/tag-icons";
import type { QuickViewType } from "./component-hub";

export interface TagCountItem {
  tag: string;
  count: number;
}

export interface HubSidebarProps {
  quickViews: readonly QuickViewType[];
  selectedQuickView: QuickViewType;
  quickViewCounts: Record<QuickViewType, number>;
  onSelectQuickView: (view: QuickViewType) => void;
  tags: TagCountItem[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  isOwnerAuthenticated?: boolean;
  onOpenRepoSync?: () => void;
  onOpenMcpConnect?: () => void;
  onOpenSecurity?: () => void;
  onOpenShortcuts?: () => void;
  workspaceSwitcher?: React.ReactNode;
}

const DEFAULT_VISIBLE_TAGS = 12;

const QUICK_VIEW_ICONS: Record<
  QuickViewType,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  All: LayoutGrid,
  Newest: Sparkles,
  "Recent Work": Clock,
};

export function HubSidebar({
  quickViews,
  selectedQuickView,
  quickViewCounts,
  onSelectQuickView,
  tags,
  selectedTag,
  onSelectTag,
  workspaceSwitcher,
}: HubSidebarProps) {
  const [tagFilter, setTagFilter] = useState("");
  const [showAllTags, setShowAllTags] = useState(false);

  const visibleTags = useMemo(() => {
    const query = tagFilter.trim().toLowerCase();
    if (query) {
      return tags.filter((item) => item.tag.toLowerCase().includes(query));
    }
    if (showAllTags || tags.length <= DEFAULT_VISIBLE_TAGS) {
      return tags;
    }
    const baseSlice = tags.slice(0, DEFAULT_VISIBLE_TAGS);
    if (
      selectedTag &&
      !baseSlice.some((item) => item.tag === selectedTag)
    ) {
      const selectedItem = tags.find((item) => item.tag === selectedTag);
      if (selectedItem) {
        return [...baseSlice, selectedItem];
      }
    }
    return baseSlice;
  }, [tags, tagFilter, showAllTags, selectedTag]);

  const hasHiddenTags = !tagFilter.trim() && tags.length > DEFAULT_VISIBLE_TAGS;

  return (
    <Sidebar collapsible="icon" className="font-sans">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-2">
        <div className="flex items-center gap-1.5 overflow-hidden group-data-[collapsible=icon]:justify-center">
          <AppLogo size="md" priority className="size-8 shrink-0" />
          <div className="flex min-w-0 items-center gap-2 group-data-[collapsible=icon]:hidden">
            <span className="truncate font-sans text-sm font-semibold tracking-tight text-sidebar-foreground">
              Comp
            </span>
            <Badge
              variant="eyebrow"
              className="rounded-md font-sans tabular-nums"
              title={`App version ${APP_VERSION_LABEL}`}
            >
              {APP_VERSION_LABEL}
            </Badge>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="font-sans">Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={selectedQuickView === "All" && selectedTag === null}
                  tooltip="Component Library"
                  onClick={() => {
                    onSelectTag(null);
                    onSelectQuickView("All");
                  }}
                  className="font-sans"
                >
                  <Layers className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>Component Library</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Design System" className="font-sans">
                  <Link href="/design-system">
                    <Palette className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Design System</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="font-sans">Views</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {quickViews.map((view) => {
                const isActive =
                  selectedQuickView === view && selectedTag === null;
                const count = quickViewCounts[view];
                const Icon = QUICK_VIEW_ICONS[view];

                return (
                  <SidebarMenuItem key={view}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={view}
                      onClick={() => onSelectQuickView(view)}
                      aria-pressed={isActive}
                      className="font-sans"
                    >
                      <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="truncate font-sans">{view}</span>
                      <Badge
                        variant={isActive ? "default" : "secondary"}
                        suppressHydrationWarning
                        className="ml-auto rounded-sm px-1.5 py-0 text-[11px] font-sans tabular-nums group-data-[collapsible=icon]:hidden"
                      >
                        {count}
                      </Badge>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <div className="flex items-center justify-between pr-2">
            <SidebarGroupLabel className="font-sans">Tags</SidebarGroupLabel>
            {selectedTag && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onSelectTag(null)}
                aria-label="Clear tag filter"
                className="h-5 px-1.5 rounded-md font-sans text-[10px] text-muted-foreground hover:text-foreground group-data-[collapsible=icon]:hidden"
              >
                Clear
              </Button>
            )}
          </div>
          <SidebarGroupContent>
            {tags.length > 0 && (
              <div className="px-2 pb-2 group-data-[collapsible=icon]:hidden">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    strokeWidth={1.5}
                    className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 size-3 text-muted-foreground"
                  />
                  <Input
                    value={tagFilter}
                    onChange={(e) => setTagFilter(e.target.value)}
                    placeholder="Filter tags..."
                    aria-label="Filter tags"
                    className="h-7 pl-7 pr-7 rounded-md font-sans text-xs bg-background/70 border-sidebar-border"
                  />
                  {tagFilter.trim().length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setTagFilter("")}
                      aria-label="Clear tag search"
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 size-6 rounded-md text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            )}

            <SidebarMenu>
              {visibleTags.map((item) => {
                const isActive = selectedTag === item.tag;
                const TagIcon = getTagIcon(item.tag);

                return (
                  <SidebarMenuItem key={item.tag}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={`${item.tag} (${item.count})`}
                      onClick={() => onSelectTag(isActive ? null : item.tag)}
                      aria-pressed={isActive}
                      className="font-sans"
                    >
                      <TagIcon className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="truncate font-sans">{item.tag}</span>
                      <Badge
                        variant={isActive ? "default" : "secondary"}
                        suppressHydrationWarning
                        className="ml-auto rounded-sm px-1.5 py-0 text-[11px] font-sans tabular-nums group-data-[collapsible=icon]:hidden"
                      >
                        {item.count}
                      </Badge>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>

            {visibleTags.length === 0 && (
              <p className="px-2.5 py-2 font-sans text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden">
                {tagFilter.trim() ? "No matching tags" : "No tags yet"}
              </p>
            )}

            {hasHiddenTags && (
              <div className="px-2 pt-1.5 group-data-[collapsible=icon]:hidden">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAllTags((prev) => !prev)}
                  className="w-full h-7 justify-start px-2 rounded-md font-sans text-[11px] text-muted-foreground hover:text-foreground"
                >
                  <span>
                    {showAllTags ? "Show less" : `Show all (${tags.length})`}
                  </span>
                </Button>
              </div>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {workspaceSwitcher ? (
        <SidebarFooter className="border-t border-sidebar-border p-2 group-data-[collapsible=icon]:p-1.5">
          {workspaceSwitcher}
        </SidebarFooter>
      ) : null}

      <SidebarRail />
    </Sidebar>
  );
}
