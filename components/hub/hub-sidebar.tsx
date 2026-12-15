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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { APP_VERSION_LABEL } from "@/lib/app-version";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Layers,
  LayoutGrid,
  Palette,
  Plus,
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
  onOpenCommandPalette?: () => void;
  onOpenCreateComponent?: () => void;
  isOwnerAuthenticated?: boolean;
  onOpenRepoSync?: () => void;
  onOpenMcpConnect?: () => void;
  onOpenSecurity?: () => void;
  onOpenShortcuts?: () => void;
  workspaceSwitcher?: React.ReactNode;
}

const DEFAULT_VISIBLE_TAGS = 10;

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
  onOpenCommandPalette,
  onOpenCreateComponent,
  workspaceSwitcher,
}: HubSidebarProps) {
  const [tagFilter, setTagFilter] = useState("");
  const [showAllTags, setShowAllTags] = useState(false);
  const [isTagsOpen, setIsTagsOpen] = useState(true);

  // `Component Library` in Navigation already represents `All`; keep Views
  // strictly for curated smart views so `All` is never duplicated.
  const secondaryViews = useMemo(
    () => quickViews.filter((view) => view !== "All"),
    [quickViews]
  );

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
  const totalCount = quickViewCounts.All ?? 0;
  const isLibraryActive = selectedQuickView === "All" && selectedTag === null;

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
        {/* Quick Command / Search Trigger (⌘K) */}
        {onOpenCommandPalette && (
          <div className="px-2 pt-2.5 pb-0.5 group-data-[collapsible=icon]:px-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenCommandPalette}
                  aria-label="Open command search"
                  className="h-8 w-full justify-between rounded-md border-sidebar-border bg-background/60 px-2.5 font-sans text-xs text-muted-foreground shadow-none hover:bg-background hover:text-foreground group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                >
                  <span className="flex items-center gap-2">
                    <Search className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    <span className="group-data-[collapsible=icon]:hidden">
                      Search...
                    </span>
                  </span>
                  <kbd className="rounded border border-border bg-muted/80 px-1 py-0 font-mono text-[10px] text-muted-foreground group-data-[collapsible=icon]:hidden">
                    ⌘K
                  </kbd>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="font-sans text-xs">
                Search components &amp; actions (⌘K)
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Primary Navigation */}
        <SidebarGroup>
          <div className="flex items-center justify-between pr-2">
            <SidebarGroupLabel className="font-sans">Navigation</SidebarGroupLabel>
            {onOpenCreateComponent && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={onOpenCreateComponent}
                    aria-label="Create new component"
                    className="size-5 rounded-md text-muted-foreground hover:text-foreground group-data-[collapsible=icon]:hidden"
                  >
                    <Plus className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" className="font-sans text-xs">
                  Create component
                </TooltipContent>
              </Tooltip>
            )}
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isLibraryActive}
                  tooltip={`Component Library (${totalCount})`}
                  onClick={() => {
                    onSelectTag(null);
                    onSelectQuickView("All");
                  }}
                  className="font-sans"
                >
                  <Layers className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">Component Library</span>
                  <span
                    suppressHydrationWarning
                    className={cn(
                      "ml-auto text-[11px] font-sans tabular-nums group-data-[collapsible=icon]:hidden",
                      isLibraryActive
                        ? "font-medium text-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    {totalCount}
                  </span>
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
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Studio Editor" className="font-sans">
                  <Link href="/studio">
                    <Code2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Studio Editor</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Smart Views (Newest, Recent Work) */}
        {secondaryViews.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="font-sans">Views</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {secondaryViews.map((view) => {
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
                        <span
                          suppressHydrationWarning
                          className={cn(
                            "ml-auto text-[11px] font-sans tabular-nums group-data-[collapsible=icon]:hidden",
                            isActive
                              ? "font-medium text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          {count}
                        </span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Collapsible Tags */}
        <SidebarGroup>
          <div className="flex items-center justify-between pr-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsTagsOpen((prev) => !prev)}
              aria-expanded={isTagsOpen}
              className="h-7 gap-1 px-2 font-sans text-xs font-medium text-sidebar-foreground/70 hover:bg-transparent hover:text-sidebar-foreground group-data-[collapsible=icon]:hidden"
            >
              {isTagsOpen ? (
                <ChevronDown className="size-3" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3" aria-hidden="true" />
              )}
              <span>Tags</span>
              <span className="text-[11px] font-normal text-muted-foreground tabular-nums">
                {tags.length}
              </span>
            </Button>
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

          {isTagsOpen && (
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
                        <span
                          suppressHydrationWarning
                          className={cn(
                            "ml-auto rounded-sm px-1 text-[11px] font-sans tabular-nums group-data-[collapsible=icon]:hidden",
                            isActive
                              ? "bg-primary/15 font-medium text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          {item.count}
                        </span>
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
          )}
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
