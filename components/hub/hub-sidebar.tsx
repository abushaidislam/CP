"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { AppLogo } from "@/components/ui/app-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppTooltip } from "@/components/ui/tooltip";
import { useAppVersionLabel } from "@/components/app-version-provider";
import { cn } from "@/lib/utils";
import {
  CaretDown,
  Code,
  MagnifyingGlass,
  Palette,
  Stack,
  X,
} from "@phosphor-icons/react";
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
  isOwnerAuthenticated?: boolean;
  onOpenRepoSync?: () => void;
  onOpenMcpConnect?: () => void;
  onOpenSecurity?: () => void;
  onOpenShortcuts?: () => void;
  workspaceSwitcher?: React.ReactNode;
}

const DEFAULT_VISIBLE_TAGS = 10;

export function HubSidebar({
  quickViews: _quickViews,
  selectedQuickView,
  quickViewCounts,
  onSelectQuickView,
  tags,
  selectedTag,
  onSelectTag,
  onOpenCommandPalette,
  workspaceSwitcher,
}: HubSidebarProps) {
  void _quickViews;
  const appVersionLabel = useAppVersionLabel();
  const [tagFilter, setTagFilter] = useState("");
  const [isTagSearchOpen, setIsTagSearchOpen] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const [isTagsOpen, setIsTagsOpen] = useState(true);
  const tagSearchInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleToggleTagSearch = () => {
    setIsTagsOpen(true);
    setIsTagSearchOpen((prev) => {
      const next = !prev;
      if (!next) {
        setTagFilter("");
      } else {
        setTimeout(() => tagSearchInputRef.current?.focus(), 0);
      }
      return next;
    });
  };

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
            <AppTooltip label={`App version ${appVersionLabel}`} side="bottom">
              <span className="font-sans text-[11px] font-normal text-muted-foreground/70 tabular-nums cursor-default">
                {appVersionLabel}
              </span>
            </AppTooltip>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Quick Command / Search Trigger (⌘K) */}
        {onOpenCommandPalette && (
          <div className="px-2 pt-2.5 pb-0.5 group-data-[collapsible=icon]:px-1.5">
            <AppTooltip
              label="Search components & actions"
              shortcut="⌘K"
              side="right"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenCommandPalette}
                aria-label="Open command search"
                className="h-8 w-full justify-between rounded-md border-border bg-background px-2.5 font-sans text-[13px] text-muted-foreground shadow-none hover:bg-accent hover:text-foreground group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
              >
                <span className="flex items-center gap-2">
                  <MagnifyingGlass className="size-3.5 shrink-0" weight="regular" aria-hidden="true" />
                  <span className="group-data-[collapsible=icon]:hidden">
                    Search...
                  </span>
                </span>
                <kbd className="inline-flex h-5 items-center justify-center rounded-[5px] border border-border bg-card px-1.5 font-sans text-[11px] font-medium leading-none tracking-[0.08em] text-muted-foreground shadow-[0_1px_0_0_var(--border)] group-data-[collapsible=icon]:hidden">
                  ⌘K
                </kbd>
              </Button>
            </AppTooltip>
          </div>
        )}

        {/* Primary Navigation */}
        <SidebarGroup className="pt-1">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isLibraryActive}
                  aria-current={isLibraryActive ? "page" : undefined}
                  tooltip={`Component Library (${totalCount})`}
                  onClick={() => {
                    onSelectTag(null);
                    onSelectQuickView("All");
                  }}
                  className="font-sans text-[13px]"
                >
                  <Stack
                    className="size-4"
                    weight={isLibraryActive ? "fill" : "regular"}
                    aria-hidden="true"
                  />
                  <span className="truncate">Component Library</span>
                  <span
                    suppressHydrationWarning
                    className={cn(
                      "ml-auto text-xs font-sans tabular-nums group-data-[collapsible=icon]:hidden",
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
                <SidebarMenuButton asChild tooltip="Design System" className="font-sans text-[13px]">
                  <Link href="/design-system">
                    <Palette className="size-4" weight="duotone" aria-hidden="true" />
                    <span>Design System</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Studio Editor" className="font-sans text-[13px]">
                  <Link href="/studio">
                    <Code className="size-4" weight="regular" aria-hidden="true" />
                    <span>Studio Editor</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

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
              <CaretDown
                weight="regular"
                className={cn(
                  "size-3 icon-motion",
                  !isTagsOpen && "-rotate-90"
                )}
                aria-hidden="true"
              />
              <span>Tags</span>
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {tags.length}
              </span>
            </Button>
            <div className="flex items-center gap-0.5 group-data-[collapsible=icon]:hidden">
              {selectedTag && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onSelectTag(null)}
                  aria-label="Clear tag filter"
                  className="h-6 px-1.5 rounded-md font-sans text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear
                </Button>
              )}
              {tags.length > 0 && (
                <AppTooltip
                  label={isTagSearchOpen ? "Hide tag filter" : "Filter tags"}
                  side="top"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleToggleTagSearch}
                    aria-label={isTagSearchOpen ? "Hide tag filter" : "Filter tags"}
                    aria-pressed={isTagSearchOpen}
                    className={cn(
                      "size-6 rounded-md text-muted-foreground hover:text-foreground",
                      isTagSearchOpen && "bg-accent text-foreground"
                    )}
                  >
                    <span
                      className="t-icon-swap size-3.5"
                      data-state={isTagSearchOpen ? "b" : "a"}
                      aria-hidden="true"
                    >
                      <span className="t-icon" data-icon="a">
                        <MagnifyingGlass className="size-3.5" weight="regular" aria-hidden="true" />
                      </span>
                      <span className="t-icon" data-icon="b">
                        <X className="size-3.5" weight="regular" aria-hidden="true" />
                      </span>
                    </span>
                  </Button>
                </AppTooltip>
              )}
            </div>
          </div>

          {isTagsOpen && (
            <SidebarGroupContent>
              {tags.length > 0 && isTagSearchOpen && (
                <div className="px-2 pb-2 group-data-[collapsible=icon]:hidden">
                  <div className="relative">
                    <MagnifyingGlass
                      aria-hidden="true"
                      weight="regular"
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground"
                    />
                    <Input
                      ref={tagSearchInputRef}
                      value={tagFilter}
                      onChange={(e) => setTagFilter(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setTagFilter("");
                          setIsTagSearchOpen(false);
                        }
                      }}
                      placeholder="Filter tags..."
                      aria-label="Filter tags"
                      className="h-8 pl-8 pr-7 rounded-md font-sans text-[13px] bg-background border-border"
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
                        <X className="size-3" weight="regular" aria-hidden="true" />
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
                        className="font-sans text-[13px]"
                      >
                        <TagIcon className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                        <span className="truncate font-sans">{item.tag}</span>
                        <span
                          suppressHydrationWarning
                          className={cn(
                            "ml-auto text-xs font-sans tabular-nums group-data-[collapsible=icon]:hidden",
                            isActive
                              ? "font-medium text-foreground"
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
                <p className="px-2.5 py-2 font-sans text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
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
                    className="w-full h-7 justify-start px-2 rounded-md font-sans text-xs text-muted-foreground hover:text-foreground"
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
