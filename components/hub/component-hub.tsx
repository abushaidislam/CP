"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  createInitialUserComponents,
  useStudioStore,
  type ComponentVariant,
  type RepoSummaryInput,
  type UserComponent,
} from "@/lib/store/studio-store";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import { useSyncSecuritySession } from "@/lib/hooks/use-sync-security-session";
import { ComponentCard } from "./component-card";
import { CreateComponentDialog } from "./create-component-dialog";
import { EditComponentDialog } from "./edit-component-dialog";
import { QuickPreviewModal } from "./quick-preview-modal";
import { HubSidebar } from "./hub-sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Plus,
  Search,
  FolderSearch,
  RotateCcw,
  ArrowLeft,
  X,
} from "lucide-react";
import { KeyboardShortcutsDialog } from "@/components/studio/keyboard-shortcuts-dialog";
import { SecurityShieldModal } from "@/components/studio/security-shield-modal";
import { RepoSyncModal } from "@/components/studio/repo-sync-modal";
import { McpConnectDialog } from "@/components/mcp/mcp-connect-dialog";
import { CommandPaletteDialog } from "./command-palette-dialog";
import { useMcpLiveSync } from "@/lib/hooks/use-mcp-live-sync";

export interface ComponentHubProps {
  onNavigateStudio?: (componentId: string) => void;
  initialSearchQuery?: string;
  initialCategory?: CategoryType;
  initialSummaries?: RepoSummaryInput[];
}

const CATEGORIES = [
  "All",
  "Newest",
  "Recent Work",
  "Heroes",
  "Cards",
  "Buttons",
  "Badges",
  "Custom",
] as const;

const COMPONENTS_PER_BATCH = 24;

export type CategoryType = (typeof CATEGORIES)[number];

export function ComponentHub({
  onNavigateStudio,
  initialSearchQuery = "",
  initialCategory = "All",
  initialSummaries,
}: ComponentHubProps) {
  const {
    userComponents,
    recentComponentIds,
    variantsByTemplate,
    quickPreviewComponentId,
    isCreateComponentDialogOpen,
    isEditComponentDialogOpen,
    isSecurityModalOpen,
    isRepoSyncModalOpen,
    isPublishModalOpen,
    setQuickPreviewComponentId,
    setCreateComponentDialogOpen,
    duplicateUserComponent,
    deleteUserComponent,
    loadComponent,
    isOwnerAuthenticated,
    setSecurityModalOpen,
    setRepoSyncModalOpen,
    hydrateFromProjectRepo,
    seedRepoSummaries,
  } = useStudioStore(
    useShallow((state) => ({
      userComponents: state.userComponents,
      recentComponentIds: state.recentComponentIds,
      variantsByTemplate: state.variantsByTemplate,
      quickPreviewComponentId: state.quickPreviewComponentId,
      isCreateComponentDialogOpen: state.isCreateComponentDialogOpen,
      isEditComponentDialogOpen: state.isEditComponentDialogOpen,
      isSecurityModalOpen: state.isSecurityModalOpen,
      isRepoSyncModalOpen: state.isRepoSyncModalOpen,
      isPublishModalOpen: state.isPublishModalOpen,
      setQuickPreviewComponentId: state.setQuickPreviewComponentId,
      setCreateComponentDialogOpen: state.setCreateComponentDialogOpen,
      duplicateUserComponent: state.duplicateUserComponent,
      deleteUserComponent: state.deleteUserComponent,
      loadComponent: state.loadComponent,
      isOwnerAuthenticated: state.isOwnerAuthenticated,
      setSecurityModalOpen: state.setSecurityModalOpen,
      setRepoSyncModalOpen: state.setRepoSyncModalOpen,
      hydrateFromProjectRepo: state.hydrateFromProjectRepo,
      seedRepoSummaries: state.seedRepoSummaries,
    }))
  );

  const hasSeededSummariesRef = useRef(false);
  const [hasHydratedSummaries, setHasHydratedSummaries] = useState(false);

  useSyncSecuritySession();

  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>(initialCategory);
  const [visibleComponentCount, setVisibleComponentCount] = useState(COMPONENTS_PER_BATCH);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMcpConnectOpen, setIsMcpConnectOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  useMcpLiveSync();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Seed/hydrate saved repo components post-render and always refresh in background
  // so client Router Cache navigation back from Studio never leaves stale thumbnails.
  useEffect(() => {
    if (initialSummaries && initialSummaries.length > 0) {
      if (!hasSeededSummariesRef.current) {
        hasSeededSummariesRef.current = true;
        seedRepoSummaries(initialSummaries);
        void hydrateFromProjectRepo?.();
      }
    } else {
      hydrateFromProjectRepo?.();
    }
    setHasHydratedSummaries(true);
  }, [hydrateFromProjectRepo, initialSummaries, seedRepoSummaries]);

  // When initialSummaries is passed from SSR (app/page.tsx), use deterministic initial store state
  // on both server and initial client hydration pass so persisted localStorage state never causes a hydration mismatch.
  const isServerSeededInitialPass =
    initialSummaries !== undefined && !hasHydratedSummaries;

  const effectiveRecentComponentIds = useMemo<string[]>(() => {
    if (isServerSeededInitialPass) {
      return [DEFAULT_TEMPLATES[0].id];
    }
    return recentComponentIds || [];
  }, [isServerSeededInitialPass, recentComponentIds]);

  const effectiveVariantsByTemplate = useMemo<
    Record<string, ComponentVariant[]>
  >(() => {
    if (isServerSeededInitialPass) {
      return {};
    }
    return variantsByTemplate || {};
  }, [isServerSeededInitialPass, variantsByTemplate]);

  const effectiveUserComponents = useMemo<Record<string, UserComponent>>(() => {
    if (!isServerSeededInitialPass) {
      return userComponents || {};
    }
    const hasInitialSummaries = Boolean(initialSummaries && initialSummaries.length > 0);
    const merged: Record<string, UserComponent> = hasInitialSummaries
      ? {}
      : createInitialUserComponents();
    for (const s of initialSummaries || []) {
      const existing = merged[s.id];
      if (!existing) {
        merged[s.id] = {
          id: s.id,
          name: s.name,
          description: s.description,
          category: s.category,
          isBuiltIn: s.isBuiltIn,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
          files: {
            "component.tsx": "",
            "default.tsx": "",
            "demo.tsx": "",
            "index.css": "",
          },
          dependencies: s.dependencies || [],
          previewImage: s.previewImage,
          repoSlug: s.repoSlug,
          repoPath: s.repoPath,
          savedInRepo: true,
          lastRepoSyncAt: s.lastRepoSyncAt,
          filesLoaded: false,
        };
      }
    }
    return merged;
  }, [userComponents, initialSummaries, isServerSeededInitialPass]);

  const allComponents = useMemo(
    () => Object.values(effectiveUserComponents),
    [effectiveUserComponents]
  );

  const recentCount = useMemo(() => {
    const existingIds = new Set(allComponents.map((c) => c.id));
    return effectiveRecentComponentIds.filter((id) => existingIds.has(id)).length;
  }, [allComponents, effectiveRecentComponentIds]);

  // Keep the root library ordered by most recently updated component.
  const newestComponents = useMemo(
    () =>
      [...allComponents].sort(
        (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
      ),
    [allComponents]
  );

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryType, number> = {
      All: allComponents.length,
      Newest: allComponents.length,
      "Recent Work": recentCount,
      Heroes: 0,
      Cards: 0,
      Buttons: 0,
      Badges: 0,
      Custom: 0,
    };

    allComponents.forEach((c) => {
      const cat = c.category?.toLowerCase();
      if (cat === "heroes") counts.Heroes++;
      else if (cat === "cards") counts.Cards++;
      else if (cat === "buttons") counts.Buttons++;
      else if (cat === "badges") counts.Badges++;
      else counts.Custom++;
    });

    return counts;
  }, [allComponents, recentCount]);

  // Components grouped per category for sidebar submenus
  const categoryComponents = useMemo(() => {
    const toEntry = (c: UserComponent) => ({ id: c.id, name: c.name });
    const grouped: Record<CategoryType, Array<{ id: string; name: string }>> = {
      All: newestComponents.map(toEntry),
      Newest: newestComponents.map(toEntry),
      "Recent Work": effectiveRecentComponentIds
        .map((id) => effectiveUserComponents[id])
        .filter((c): c is UserComponent => Boolean(c))
        .map(toEntry),
      Heroes: [],
      Cards: [],
      Buttons: [],
      Badges: [],
      Custom: [],
    };

    newestComponents.forEach((c) => {
      const cat = c.category?.toLowerCase();
      const entry = toEntry(c);
      if (cat === "heroes") grouped.Heroes.push(entry);
      else if (cat === "cards") grouped.Cards.push(entry);
      else if (cat === "buttons") grouped.Buttons.push(entry);
      else if (cat === "badges") grouped.Badges.push(entry);
      else grouped.Custom.push(entry);
    });

    return grouped;
  }, [newestComponents, effectiveRecentComponentIds, effectiveUserComponents]);

  // Filtered and sorted components list
  const filteredComponents = useMemo(() => {
    let list: UserComponent[] = [];

    if (selectedCategory === "Recent Work") {
      const compMap = effectiveUserComponents;
      list = effectiveRecentComponentIds
        .map((id) => compMap[id])
        .filter((c): c is UserComponent => Boolean(c));
    } else if (selectedCategory === "All" || selectedCategory === "Newest") {
      list = newestComponents;
    } else if (selectedCategory === "Custom") {
      list = allComponents
        .filter(
          (c) =>
            c.category?.toLowerCase() === "custom" ||
            !["heroes", "cards", "buttons", "badges"].includes(
              c.category?.toLowerCase()
            )
        )
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } else {
      list = allComponents
        .filter(
          (c) => c.category?.toLowerCase() === selectedCategory.toLowerCase()
        )
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q)) ||
          (c.category && c.category.toLowerCase().includes(q)) ||
          (c.repoSlug && c.repoSlug.toLowerCase().includes(q)) ||
          c.id.toLowerCase().includes(q)
      );
    }

    return list;
  }, [
    effectiveUserComponents,
    allComponents,
    newestComponents,
    effectiveRecentComponentIds,
    selectedCategory,
    searchQuery,
  ]);

  useEffect(() => {
    setVisibleComponentCount(COMPONENTS_PER_BATCH);
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || visibleComponentCount >= filteredComponents.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleComponentCount((count) =>
            Math.min(count + COMPONENTS_PER_BATCH, filteredComponents.length)
          );
        }
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [filteredComponents.length, visibleComponentCount]);

  const handleOpenStudio = useCallback(
    (id: string) => {
      loadComponent(id);
      onNavigateStudio?.(id);
    },
    [loadComponent, onNavigateStudio]
  );

  const handleCreated = useCallback(
    (newId: string) => {
      loadComponent(newId);
      onNavigateStudio?.(newId);
    },
    [loadComponent, onNavigateStudio]
  );

  const handlePreview = useCallback(
    (id: string) => {
      setQuickPreviewComponentId(id);
    },
    [setQuickPreviewComponentId]
  );

  const handleDuplicate = useCallback(
    (id: string) => {
      duplicateUserComponent(id);
    },
    [duplicateUserComponent]
  );

  const handleDelete = useCallback(
    (id: string) => {
      return deleteUserComponent(id, { awaitServer: true });
    },
    [deleteUserComponent]
  );

  const renderCardGrid = (items: UserComponent[], prioritizeFirstRow = false) => (
    <div className="overflow-hidden bg-transparent">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((component, idx) => {
          const variants = effectiveVariantsByTemplate[component.id] || [];
          const variantsCount = variants.length || 1;
          const checkpointsCount = variants.reduce(
            (acc, v) => acc + (v.checkpoints?.length || 0),
            0
          );
          const isRecent = effectiveRecentComponentIds.includes(component.id);

          return (
            <ComponentCard
              key={component.id}
              component={component}
              variantsCount={variantsCount}
              checkpointsCount={checkpointsCount}
              isRecent={isRecent}
              priority={prioritizeFirstRow && idx < 4}
              onPreview={handlePreview}
              onOpenStudio={handleOpenStudio}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <SidebarProvider className="bg-background text-foreground font-sans selection:bg-primary/20 selection:text-foreground">
      <HubSidebar
        categories={CATEGORIES}
        selectedCategory={selectedCategory}
        categoryCounts={categoryCounts}
        categoryComponents={categoryComponents}
        onSelectCategory={setSelectedCategory}
        onSelectComponent={handleOpenStudio}
        isOwnerAuthenticated={isOwnerAuthenticated}
        onOpenRepoSync={() => setRepoSyncModalOpen?.(true)}
        onOpenMcpConnect={() => setIsMcpConnectOpen(true)}
        onOpenSecurity={() => setSecurityModalOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      <SidebarInset id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* Single clean sticky top bar */}
        <header className="studio-glass-header sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 sm:px-6 select-none">
          <div className="flex min-w-0 items-center gap-2.5">
            <SidebarTrigger className="-ml-1 shrink-0" />
            <h1 className="truncate font-sans text-sm sm:text-base font-semibold tracking-tight text-foreground m-0">
              {searchQuery.trim()
                ? "Search results"
                : selectedCategory === "All"
                  ? "All Components"
                  : selectedCategory}
            </h1>
            <Badge
              variant="secondary"
              suppressHydrationWarning
              className="shrink-0 rounded-md px-1.5 py-0 text-[10px] font-sans tabular-nums"
            >
              {filteredComponents.length}
            </Badge>
            {(selectedCategory !== "All" || searchQuery.trim()) && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedCategory("All");
                      setSearchQuery("");
                    }}
                    aria-label="Back to all components"
                    className="h-7 shrink-0 rounded-md px-2 text-xs font-sans text-muted-foreground hover:text-foreground gap-1"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Back to all</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="font-sans text-xs">
                  Back to all components
                </TooltipContent>
              </Tooltip>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative w-40 sm:w-64 lg:w-72">
              <Search
                aria-hidden="true"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search components by name or description"
                placeholder="Search components by name or description..."
                className="pl-8 pr-8 rounded-md font-sans text-xs h-8 bg-background border-border"
              />
              {searchQuery.trim().length > 0 && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                  className="absolute right-1 top-1/2 -translate-y-1/2 size-6 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCommandPaletteOpen(true)}
                  className="h-8 rounded-md border-border/80 bg-card/70 text-muted-foreground hover:text-foreground font-sans text-xs gap-1.5 px-2.5 shrink-0"
                  aria-label="Open Command Palette (Ctrl+K)"
                >
                  <Search className="size-3.5 md:hidden" aria-hidden="true" />
                  <span className="hidden md:inline">Quick Jump</span>
                  <kbd className="font-mono text-[10px] bg-muted px-1 py-0.5 rounded border border-border/60">
                    ⌘K
                  </kbd>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                Command Palette &amp; shadcn CLI Search (⌘K / Ctrl+K)
              </TooltipContent>
            </Tooltip>

            <Button
              variant="default"
              size="sm"
              onClick={() => setCreateComponentDialogOpen(true)}
              aria-label="Create new component"
              className="h-8 rounded-md shadow-none font-sans text-xs gap-1.5 px-3 shrink-0"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New Component</span>
            </Button>
          </div>
        </header>

        {/* Main Component Cards Grid */}
        <div className="flex-1 p-4 sm:p-6">
          {/* Screen-reader live region announcing filter/search result count */}
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {`Showing ${filteredComponents.length} ${
              filteredComponents.length === 1 ? "component" : "components"
            } in ${selectedCategory}${searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ""}`}
          </div>

          <section aria-label="Component cards grid">
            {filteredComponents.length > 0 ? (
              <div>
                {renderCardGrid(filteredComponents.slice(0, visibleComponentCount), true)}
                {visibleComponentCount < filteredComponents.length && (
                  <div
                    ref={loadMoreRef}
                    aria-label="Loading more components as you scroll"
                    className="h-8"
                  />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border p-12 text-center my-6 bg-card/60">
                <FolderSearch className="size-10 text-muted-foreground/60 mb-3" />
                <h2 className="font-sans font-medium text-base text-foreground">
                  No components found
                </h2>
                <p className="font-sans text-xs text-muted-foreground max-w-sm mt-1 mb-4">
                  No components match your search query or category filter. Try resetting your search or create a new component.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("All");
                    }}
                    aria-label="Reset filters"
                    className="h-8 rounded-md font-sans text-xs gap-1.5"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>Reset filters</span>
                  </Button>

                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => setCreateComponentDialogOpen(true)}
                    aria-label="Create new component"
                    className="h-8 rounded-md shadow-none font-sans text-xs gap-1.5"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>New Component</span>
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </SidebarInset>

      {/* Modal Integration (Conditionally mounted when active to avoid idle hook/render overhead) */}
      {isCreateComponentDialogOpen && <CreateComponentDialog onCreated={handleCreated} />}
      {isEditComponentDialogOpen && <EditComponentDialog />}
      {Boolean(quickPreviewComponentId) && <QuickPreviewModal onOpenStudio={handleOpenStudio} />}
      <KeyboardShortcutsDialog open={isShortcutsOpen} onOpenChange={setIsShortcutsOpen} />
      {isSecurityModalOpen && <SecurityShieldModal />}
      {(isRepoSyncModalOpen || isPublishModalOpen) && <RepoSyncModal />}
      <McpConnectDialog open={isMcpConnectOpen} onOpenChange={setIsMcpConnectOpen} />
      {isCommandPaletteOpen && (
        <CommandPaletteDialog
          open={isCommandPaletteOpen}
          onOpenChange={setIsCommandPaletteOpen}
          onOpenMcpConnect={() => setIsMcpConnectOpen(true)}
          onOpenCreateComponent={() => setCreateComponentDialogOpen(true)}
        />
      )}
    </SidebarProvider>
  );
}
