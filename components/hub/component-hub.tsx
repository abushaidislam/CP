"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { useShallow } from "zustand/react/shallow";
import {
  createInitialUserComponents,
  useStudioStore,
  type ComponentVariant,
  type RepoSummaryInput,
  type UserComponent,
} from "@/lib/store/studio-store";
import { toast } from "sonner";
import { ToastCode } from "@/lib/toast-format";
import { useSyncSecuritySession } from "@/lib/hooks/use-sync-security-session";
import { ComponentCard } from "./component-card";
import { CreateComponentDialog } from "./create-component-dialog";
import { EditComponentDialog } from "./edit-component-dialog";
import { QuickPreviewModal } from "./quick-preview-modal";
import { HubSidebar } from "./hub-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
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
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowsClockwise,
  ArrowsDownUp,
  CalendarBlank,
  CalendarDots,
  Check,
  Cloud,
  FolderOpen,
  Plus,
  X,
} from "@phosphor-icons/react";
import { KeyboardShortcutsDialog } from "@/components/studio/keyboard-shortcuts-dialog";
import { SecurityShieldModal } from "@/components/studio/security-shield-modal";
import { RepoSyncModal } from "@/components/studio/repo-sync-modal";
import { McpConnectDialog } from "@/components/mcp/mcp-connect-dialog";
import { CommandPaletteDialog } from "./command-palette-dialog";
import { WorkspaceSwitcher } from "@/components/account/workspace-switcher";
import { useTenantSession } from "@/lib/hooks/use-tenant-session";
import type { CloudComponentSummary } from "@/lib/registry/cloud-registry";
import { useMcpLiveSync } from "@/lib/hooks/use-mcp-live-sync";

const AuthDialog = dynamic(
  () => import("@/components/auth/auth-dialog").then((m) => m.AuthDialog),
  { ssr: false }
);
import { SoundToggle } from "@/components/ui/sound-toggle";
import { playStudioSound } from "@/lib/sound/studio-sounds";
import {
  COMPONENT_TYPES,
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTag,
  normalizeTags,
  type ComponentType,
} from "@/lib/registry/taxonomy";
import { getTagIcon } from "@/lib/registry/tag-icons";
import {
  DATE_RANGE_PRESETS,
  SORT_OPTIONS,
  formatDateRangeLabel,
  getDateFieldForSort,
  groupComponentsByDate,
  isValidSortOption,
  matchesDateRange,
  resolveDateRangeBounds,
  sortComponents,
  type ComponentSortOption,
  type DateRangePreset,
} from "@/lib/registry/component-sorting";

const SORT_PREFS_STORAGE_KEY = "cp-hub-sort-prefs";

export type QuickViewType = "All" | "Newest" | "Recent Work";
export type CategoryType =
  | QuickViewType
  | "Heroes"
  | "Cards"
  | "Buttons"
  | "Badges"
  | "Custom";

export interface ComponentHubProps {
  onNavigateStudio?: (componentId: string) => void;
  initialSearchQuery?: string;
  initialCategory?: CategoryType | string;
  initialTag?: string | null;
  initialType?: ComponentType | "All";
  initialSummaries?: RepoSummaryInput[];
}

const QUICK_VIEWS: readonly QuickViewType[] = ["All", "Newest", "Recent Work"];

const COMPONENTS_PER_BATCH = 24;

function resolveInitialQuickView(initialCategory?: string): QuickViewType {
  if (initialCategory === "Newest" || initialCategory === "Recent Work") {
    return initialCategory;
  }
  return "All";
}

function resolveInitialLegacyCategory(initialCategory?: string): string | null {
  if (
    !initialCategory ||
    initialCategory === "All" ||
    initialCategory === "Newest" ||
    initialCategory === "Recent Work"
  ) {
    return null;
  }
  return initialCategory;
}

export function ComponentHub({
  onNavigateStudio,
  initialSearchQuery = "",
  initialCategory = "All",
  initialTag = null,
  initialType = "All",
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
  const [selectedQuickView, setSelectedQuickView] = useState<QuickViewType>(() =>
    resolveInitialQuickView(initialCategory)
  );
  const [selectedTag, setSelectedTag] = useState<string | null>(() => {
    const normalized = initialTag ? normalizeTag(initialTag) : "";
    return normalized || null;
  });
  const [selectedType, setSelectedType] = useState<ComponentType | "All">(() =>
    initialType && initialType !== "All"
      ? normalizeComponentType(initialType)
      : "All"
  );
  const [selectedLegacyCategory, setSelectedLegacyCategory] = useState<string | null>(() =>
    resolveInitialLegacyCategory(initialCategory)
  );
  const [sortBy, setSortBy] = useState<ComponentSortOption>(() => {
    if (initialCategory === "Recent Work") return "recent";
    if (initialCategory === "Newest") return "newest";
    return "recent";
  });
  const [groupByDate, setGroupByDate] = useState(false);
  const [dateRangePreset, setDateRangePreset] = useState<DateRangePreset>("all");
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [dateRangeError, setDateRangeError] = useState<string | null>(null);
  const [isDateMenuOpen, setIsDateMenuOpen] = useState(false);
  const [visibleComponentCount, setVisibleComponentCount] = useState(COMPONENTS_PER_BATCH);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMcpConnectOpen, setIsMcpConnectOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [cloudComponents, setCloudComponents] = useState<CloudComponentSummary[]>([]);
  const [isLoadingCloudComponents, setIsLoadingCloudComponents] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [showCloudOnly, setShowCloudOnly] = useState(false);
  const cloudFetchAbortRef = useRef<AbortController | null>(null);
  const {
    snapshot: tenantSnapshot,
    isLoading: isTenantLoading,
    refresh: refreshTenantSession,
    switchOrganization,
    switchWorkspace,
    acceptInvite,
    signOut,
  } = useTenantSession();
  useMcpLiveSync();

  const loadCloudComponents = useCallback(async (workspaceId: string) => {
    cloudFetchAbortRef.current?.abort();
    const controller = new AbortController();
    cloudFetchAbortRef.current = controller;

    setIsLoadingCloudComponents(true);
    setCloudError(null);
    try {
      const res = await fetch(`/api/v1/workspaces/${workspaceId}/registries`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });
      if (!res.ok) {
        const message = `Failed to load Cloud Workspace components (HTTP ${res.status}).`;
        if (!controller.signal.aborted) {
          setCloudError(message);
          toast.error(message);
        }
        return;
      }
      const data = await res.json();
      if (!controller.signal.aborted && data.success && Array.isArray(data.components)) {
        setCloudComponents(data.components);
      } else if (!controller.signal.aborted && data.success === false) {
        const message = data.error || "Failed to load Cloud Workspace components.";
        setCloudError(message);
        toast.error(message);
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      const message = "Unable to reach Cloud Workspace. Please try again.";
      setCloudError(message);
      toast.error(message);
    } finally {
      if (cloudFetchAbortRef.current === controller) {
        setIsLoadingCloudComponents(false);
      }
    }
  }, []);

  useEffect(() => {
    const wsId = tenantSnapshot.activeWorkspace?.id;
    if (tenantSnapshot.authenticated && wsId) {
      loadCloudComponents(wsId);
    } else {
      cloudFetchAbortRef.current?.abort();
      setCloudComponents([]);
      setCloudError(null);
      setShowCloudOnly(false);
    }
    return () => {
      cloudFetchAbortRef.current?.abort();
    };
  }, [
    tenantSnapshot.authenticated,
    tenantSnapshot.activeWorkspace?.id,
    loadCloudComponents,
  ]);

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

  // Restore saved sorting & grouping preference post-mount to keep SSR deterministic.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SORT_PREFS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        sortBy?: unknown;
        groupByDate?: unknown;
      };
      if (isValidSortOption(parsed.sortBy)) {
        setSortBy(parsed.sortBy);
      }
      if (typeof parsed.groupByDate === "boolean") {
        setGroupByDate(parsed.groupByDate);
      }
    } catch {
      // Ignore storage access errors in private/restricted browsers
    }
  }, []);

  const persistSortPrefs = useCallback(
    (nextSort: ComponentSortOption, nextGroupByDate: boolean) => {
      try {
        window.localStorage.setItem(
          SORT_PREFS_STORAGE_KEY,
          JSON.stringify({ sortBy: nextSort, groupByDate: nextGroupByDate })
        );
      } catch {
        // Ignore storage write errors
      }
    },
    []
  );

  // When initialSummaries is passed from SSR (app/page.tsx), use deterministic initial store state
  // on both server and initial client hydration pass so persisted localStorage state never causes a hydration mismatch.
  const isServerSeededInitialPass =
    initialSummaries !== undefined && !hasHydratedSummaries;

  const effectiveRecentComponentIds = useMemo<string[]>(() => {
    if (isServerSeededInitialPass) {
      return [];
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
    const hasInitialSummaries = initialSummaries !== undefined;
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
          componentType: s.componentType,
          tags: s.tags,
          version: s.version,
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

  const resolvedTaxonomyById = useMemo(() => {
    const map = new Map<string, { type: ComponentType; tags: string[] }>();
    for (const c of allComponents) {
      const type = c.componentType
        ? normalizeComponentType(c.componentType)
        : inferComponentType({
            name: c.name,
            description: c.description,
            category: c.category,
            code: c.files?.["component.tsx"],
            tags: c.tags,
          });
      const tags =
        c.tags && c.tags.length > 0
          ? normalizeTags(c.tags, MAX_TAGS_PER_COMPONENT)
          : generateComponentTags({
              name: c.name,
              description: c.description,
              category: c.category,
              componentType: type,
              dependencies: c.dependencies,
              code: c.files?.["component.tsx"],
            });
      map.set(c.id, { type, tags });
    }
    return map;
  }, [allComponents]);

  const aggregatedTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of allComponents) {
      const tags = resolvedTaxonomyById.get(c.id)?.tags || [];
      for (const tag of tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [allComponents, resolvedTaxonomyById]);

  const quickViewCounts = useMemo<Record<QuickViewType, number>>(
    () => ({
      All: allComponents.length,
      Newest: allComponents.length,
      "Recent Work": recentCount,
    }),
    [allComponents.length, recentCount]
  );

  const dateRangeBounds = useMemo(
    () => resolveDateRangeBounds(dateRangePreset, customDateFrom, customDateTo),
    [dateRangePreset, customDateFrom, customDateTo]
  );

  const activeDateField = useMemo<"updated" | "created">(
    () =>
      selectedQuickView === "Recent Work"
        ? "updated"
        : getDateFieldForSort(sortBy),
    [selectedQuickView, sortBy]
  );

  // Base filtered list before applying the structural Type filter bar
  const componentsBeforeTypeFilter = useMemo(() => {
    let list: UserComponent[] = [];

    if (selectedQuickView === "Recent Work") {
      const compMap = effectiveUserComponents;
      list = effectiveRecentComponentIds
        .map((id) => compMap[id])
        .filter((c): c is UserComponent => Boolean(c));
    } else {
      list = allComponents;
    }

    if (selectedLegacyCategory) {
      const legacyLower = selectedLegacyCategory.toLowerCase();
      if (legacyLower === "custom") {
        list = list.filter(
          (c) =>
            c.category?.toLowerCase() === "custom" ||
            !["heroes", "cards", "buttons", "badges"].includes(
              c.category?.toLowerCase()
            )
        );
      } else {
        list = list.filter(
          (c) => c.category?.toLowerCase() === legacyLower
        );
      }
    }

    if (selectedTag) {
      list = list.filter((c) =>
        (resolvedTaxonomyById.get(c.id)?.tags || []).includes(selectedTag)
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((c) => {
        const taxonomy = resolvedTaxonomyById.get(c.id);
        const typeLabel = taxonomy?.type || "UI";
        const tags = taxonomy?.tags || [];
        return (
          c.name.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q)) ||
          (c.category && c.category.toLowerCase().includes(q)) ||
          typeLabel.toLowerCase().includes(q) ||
          tags.some((t) => t.toLowerCase().includes(q)) ||
          (c.repoSlug && c.repoSlug.toLowerCase().includes(q)) ||
          c.id.toLowerCase().includes(q)
        );
      });
    }

    if (dateRangePreset !== "all") {
      list = list.filter((c) =>
        matchesDateRange(c, dateRangeBounds, activeDateField)
      );
    }

    return sortComponents(list, sortBy);
  }, [
    effectiveUserComponents,
    allComponents,
    effectiveRecentComponentIds,
    selectedQuickView,
    selectedLegacyCategory,
    selectedTag,
    searchQuery,
    dateRangePreset,
    dateRangeBounds,
    activeDateField,
    sortBy,
    resolvedTaxonomyById,
  ]);

  const cloudUserComponents = useMemo<UserComponent[]>(() => {
    return cloudComponents.map((c) => ({
      id: `cloud:${c.slug}`,
      name: c.title,
      description: c.description,
      category: c.category || "Custom",
      componentType: normalizeComponentType(c.componentType),
      tags: c.tags || [],
      version: c.latestVersion.startsWith("v")
        ? c.latestVersion
        : `v${c.latestVersion}`,
      isBuiltIn: false,
      createdAt: new Date(c.updatedAt).getTime() || Date.now(),
      updatedAt: new Date(c.updatedAt).getTime() || Date.now(),
      files: {
        "component.tsx": "",
        "default.tsx": "",
        "demo.tsx": "",
        "index.css": "",
      },
      dependencies: c.dependencies || [],
      previewImage: c.thumbnailUrl ?? undefined,
      repoSlug: c.slug,
      savedInRepo: false,
      filesLoaded: false,
    }));
  }, [cloudComponents]);

  const cloudBaseComponents = useMemo(() => {
    let list = cloudUserComponents;
    if (selectedTag) {
      list = list.filter((c) =>
        normalizeTags(c.tags || [], MAX_TAGS_PER_COMPONENT).includes(selectedTag)
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          (c.repoSlug && c.repoSlug.toLowerCase().includes(q)) ||
          (c.componentType && c.componentType.toLowerCase().includes(q)) ||
          (c.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    if (dateRangePreset !== "all") {
      list = list.filter((c) =>
        matchesDateRange(c, dateRangeBounds, activeDateField)
      );
    }
    return sortComponents(list, sortBy);
  }, [
    cloudUserComponents,
    selectedTag,
    searchQuery,
    dateRangePreset,
    dateRangeBounds,
    activeDateField,
    sortBy,
  ]);

  const typeCounts = useMemo<Record<ComponentType | "All", number>>(() => {
    const source = showCloudOnly ? cloudBaseComponents : componentsBeforeTypeFilter;
    const counts: Record<ComponentType | "All", number> = {
      All: source.length,
      UI: 0,
      Block: 0,
      Button: 0,
      Hook: 0,
      Icon: 0,
      Effect: 0,
    };
    for (const c of source) {
      const type = showCloudOnly
        ? normalizeComponentType(c.componentType)
        : resolvedTaxonomyById.get(c.id)?.type || "UI";
      counts[type] = (counts[type] || 0) + 1;
    }
    return counts;
  }, [showCloudOnly, cloudBaseComponents, componentsBeforeTypeFilter, resolvedTaxonomyById]);

  // Final filtered components list after applying structural Type filter
  const filteredComponents = useMemo(() => {
    if (showCloudOnly) {
      if (selectedType === "All") {
        return cloudBaseComponents;
      }
      return cloudBaseComponents.filter(
        (c) => normalizeComponentType(c.componentType) === selectedType
      );
    }
    if (selectedType === "All") {
      return componentsBeforeTypeFilter;
    }
    return componentsBeforeTypeFilter.filter(
      (c) => (resolvedTaxonomyById.get(c.id)?.type || "UI") === selectedType
    );
  }, [
    showCloudOnly,
    cloudBaseComponents,
    componentsBeforeTypeFilter,
    selectedType,
    resolvedTaxonomyById,
  ]);

  const orderedComponentIds = useMemo(
    () => filteredComponents.map((c) => c.id),
    [filteredComponents]
  );

  useEffect(() => {
    setVisibleComponentCount(COMPONENTS_PER_BATCH);
  }, [
    selectedQuickView,
    selectedTag,
    selectedType,
    selectedLegacyCategory,
    searchQuery,
    sortBy,
    dateRangePreset,
    customDateFrom,
    customDateTo,
  ]);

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

  const hydrateCloudComponentIntoStore = useCallback(
    async (cloudId: string): Promise<string | null> => {
      const slug = cloudId.replace(/^cloud:/, "");
      const wsId = tenantSnapshot.activeWorkspace?.id;
      if (!wsId) return null;

      try {
        const res = await fetch(
          `/api/v1/workspaces/${wsId}/registries/${encodeURIComponent(slug)}`,
          { method: "GET", cache: "no-store", credentials: "same-origin" }
        );
        if (!res.ok) {
          toast.error("Failed to fetch component source from Cloud Workspace.");
          return null;
        }
        const data = await res.json();
        const comp = data.component as CloudComponentSummary | undefined;
        if (!comp) return null;

        const localId = `cloud-${comp.slug}`;
        const now = new Date(comp.updatedAt).getTime() || Date.now();
        const nextComp: UserComponent = {
          id: localId,
          name: comp.title,
          description: comp.description || "",
          category: comp.category || "Custom",
          componentType: normalizeComponentType(comp.componentType),
          tags: comp.tags || [],
          version: `v${data.version || comp.latestVersion}`,
          isBuiltIn: false,
          createdAt: now,
          updatedAt: now,
          files: {
            "component.tsx": data.source || "",
            "default.tsx": data.demoSource || "",
            "demo.tsx": data.demoSource || "",
            "index.css": data.cssSource || "",
          },
          dependencies: comp.dependencies || [],
          previewImage: comp.thumbnailUrl ?? undefined,
          repoSlug: comp.slug,
          savedInRepo: false,
          filesLoaded: true,
        };

        useStudioStore.setState((state) => ({
          userComponents: {
            ...state.userComponents,
            [localId]: nextComp,
          },
        }));

        return localId;
      } catch {
        toast.error("Failed to load component source from Cloud Workspace.");
        return null;
      }
    },
    [tenantSnapshot.activeWorkspace?.id]
  );

  const handleOpenStudio = useCallback(
    async (id: string) => {
      if (id.startsWith("cloud:")) {
        const localId = await hydrateCloudComponentIntoStore(id);
        if (!localId) return;
        loadComponent(localId);
        onNavigateStudio?.(localId);
        return;
      }
      loadComponent(id);
      onNavigateStudio?.(id);
    },
    [hydrateCloudComponentIntoStore, loadComponent, onNavigateStudio]
  );

  const handleCreated = useCallback(
    (newId: string) => {
      loadComponent(newId);
      onNavigateStudio?.(newId);
    },
    [loadComponent, onNavigateStudio]
  );

  const handlePreview = useCallback(
    async (id: string) => {
      if (id.startsWith("cloud:")) {
        const localId = await hydrateCloudComponentIntoStore(id);
        if (localId) {
          setQuickPreviewComponentId(localId);
        }
        return;
      }
      setQuickPreviewComponentId(id);
    },
    [hydrateCloudComponentIntoStore, setQuickPreviewComponentId]
  );

  const handleDuplicate = useCallback(
    (id: string) => {
      duplicateUserComponent(id);
    },
    [duplicateUserComponent]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const compName =
        useStudioStore.getState().userComponents?.[id]?.name || "Component";
      try {
        const result = await deleteUserComponent(id, { awaitServer: true });
        if (result && result.success === false) {
          playStudioSound("error");
          toast.error(
            <>
              Failed to delete <ToastCode>{compName}</ToastCode>.
            </>,
            result.error ? { description: result.error } : undefined
          );
        } else {
          playStudioSound("delete");
          toast.success(
            <>
              Deleted <ToastCode>{compName}</ToastCode> from Component Hub.
            </>
          );
        }
        return result;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : `Failed to delete "${compName}".`;
        playStudioSound("error");
        toast.error(
          <>
            Failed to delete <ToastCode>{compName}</ToastCode>.
          </>,
          err instanceof Error && err.message ? { description: err.message } : undefined
        );
        return { success: false, error: message };
      }
    },
    [deleteUserComponent]
  );

  const handleSelectQuickView = useCallback(
    (view: QuickViewType) => {
      setSelectedQuickView(view);
      setSelectedTag(null);
      setSelectedLegacyCategory(null);
      if (view === "Recent Work") {
        setSortBy("recent");
        persistSortPrefs("recent", groupByDate);
      } else if (view === "Newest") {
        setSortBy("newest");
        persistSortPrefs("newest", groupByDate);
      }
    },
    [groupByDate, persistSortPrefs]
  );

  const handleSelectSort = useCallback(
    (nextSort: ComponentSortOption) => {
      setSortBy(nextSort);
      persistSortPrefs(nextSort, groupByDate);
    },
    [groupByDate, persistSortPrefs]
  );

  const handleToggleGroupByDate = useCallback(() => {
    setGroupByDate((prev) => {
      const next = !prev;
      persistSortPrefs(sortBy, next);
      return next;
    });
  }, [sortBy, persistSortPrefs]);

  const handleSelectDatePreset = useCallback((preset: DateRangePreset) => {
    setDateRangePreset(preset);
    setDateRangeError(null);
    if (preset !== "custom") {
      setCustomDateFrom("");
      setCustomDateTo("");
      setDraftDateFrom("");
      setDraftDateTo("");
      setIsDateMenuOpen(false);
    }
  }, []);

  const handleApplyCustomDateRange = useCallback(() => {
    const trimmedFrom = draftDateFrom.trim();
    const trimmedTo = draftDateTo.trim();
    if (!trimmedFrom && !trimmedTo) {
      handleSelectDatePreset("all");
      return;
    }
    const bounds = resolveDateRangeBounds("custom", trimmedFrom, trimmedTo);
    if (!bounds.valid) {
      setDateRangeError("Start date must be on or before end date.");
      return;
    }
    setDateRangeError(null);
    setCustomDateFrom(trimmedFrom);
    setCustomDateTo(trimmedTo);
    setDateRangePreset("custom");
    setIsDateMenuOpen(false);
  }, [draftDateFrom, draftDateTo, handleSelectDatePreset]);

  const handleClearDateRange = useCallback(() => {
    setDateRangePreset("all");
    setCustomDateFrom("");
    setCustomDateTo("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setDateRangeError(null);
  }, []);

  const handleSelectTag = useCallback((tag: string | null) => {
    if (!tag) {
      setSelectedTag(null);
      setSelectedLegacyCategory(null);
      return;
    }
    const normalized = normalizeTag(tag);
    if (!normalized) {
      setSelectedTag(null);
      return;
    }
    setSelectedTag((prev) => (prev === normalized ? null : normalized));
    setSelectedLegacyCategory(null);
  }, []);

  const handleQuickPreviewSelectTag = useCallback(
    (tag: string) => {
      handleSelectTag(tag);
      setQuickPreviewComponentId(null);
    },
    [handleSelectTag, setQuickPreviewComponentId]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedQuickView("All");
    setSelectedTag(null);
    setSelectedType("All");
    setSelectedLegacyCategory(null);
    setShowCloudOnly(false);
    handleClearDateRange();
  }, [handleClearDateRange]);

  const hasActiveFilter =
    showCloudOnly ||
    selectedQuickView !== "All" ||
    selectedTag !== null ||
    selectedType !== "All" ||
    selectedLegacyCategory !== null ||
    dateRangePreset !== "all" ||
    searchQuery.trim().length > 0;

  const activeSortMeta =
    SORT_OPTIONS.find((item) => item.id === sortBy) || SORT_OPTIONS[0];
  const activeDateRangeLabel = formatDateRangeLabel(
    dateRangePreset,
    customDateFrom,
    customDateTo
  );

  const headerTitle = showCloudOnly
    ? tenantSnapshot.activeWorkspace?.name || "Cloud Workspace"
    : searchQuery.trim()
      ? "Search results"
      : selectedTag
        ? `#${selectedTag}`
        : selectedLegacyCategory
          ? selectedLegacyCategory
          : selectedQuickView === "All"
            ? "All Components"
            : selectedQuickView;

  const renderCardGrid = (items: UserComponent[], prioritizeFirstRow = false) => (
    <div className="overflow-hidden bg-transparent">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
              activeTag={selectedTag}
              onTagClick={handleSelectTag}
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

  const visibleComponents = useMemo(
    () => filteredComponents.slice(0, visibleComponentCount),
    [filteredComponents, visibleComponentCount]
  );

  const groupedVisibleComponents = useMemo(() => {
    if (!groupByDate) return null;
    return groupComponentsByDate(visibleComponents, sortBy);
  }, [groupByDate, visibleComponents, sortBy]);

  return (
    <SidebarProvider className="bg-background text-foreground font-sans selection:bg-primary/20 selection:text-foreground">
      <HubSidebar
        quickViews={QUICK_VIEWS}
        selectedQuickView={selectedQuickView}
        quickViewCounts={quickViewCounts}
        onSelectQuickView={handleSelectQuickView}
        tags={aggregatedTags}
        selectedTag={selectedTag}
        onSelectTag={handleSelectTag}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        workspaceSwitcher={
          <WorkspaceSwitcher
            snapshot={tenantSnapshot}
            isLoading={isTenantLoading}
            isOwnerAuthenticated={isOwnerAuthenticated}
            onOpenAuth={() => setIsAuthDialogOpen(true)}
            onSwitchOrganization={switchOrganization}
            onSwitchWorkspace={switchWorkspace}
            onAcceptInvite={acceptInvite}
            onSignOut={signOut}
            onOpenRepoSync={() => setRepoSyncModalOpen?.(true)}
            onOpenMcpConnect={() => setIsMcpConnectOpen(true)}
            onOpenSecurity={() => setSecurityModalOpen(true)}
            onOpenShortcuts={() => setIsShortcutsOpen(true)}
          />
        }
      />

      <SidebarInset id="main-content" tabIndex={-1} className="min-w-0 focus:outline-none">
        {/* Single clean sticky top bar */}
        <header className="studio-glass-header sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 lg:px-8 select-none overflow-hidden">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <SidebarTrigger className="-ml-1 shrink-0" />
            <h1 className="truncate font-sans text-lg font-semibold tracking-tight text-foreground text-balance m-0">
              {headerTitle}
            </h1>
            <span
              suppressHydrationWarning
              className="shrink-0 font-sans text-xs font-medium text-muted-foreground tabular-nums"
            >
              {filteredComponents.length}
            </span>
            {hasActiveFilter && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                    aria-label="Back to all components"
                    className="h-8 shrink-0 rounded-md px-2 text-xs font-sans text-muted-foreground hover:text-foreground gap-1"
                  >
                    <ArrowLeft className="size-3.5 icon-motion icon-nudge-left" weight="regular" aria-hidden="true" />
                    <span className="hidden sm:inline">Back to all</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="font-sans text-xs">
                  Back to all components
                </TooltipContent>
              </Tooltip>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
            <SoundToggle className="inline-flex" iconClassName="size-3.5" />

            <Button
              variant="default"
              size="sm"
              onClick={() => setCreateComponentDialogOpen(true)}
              aria-label="Create new component"
              className="gap-1.5 shrink-0"
            >
              <Plus className="size-3.5 icon-motion icon-rotate-90" weight="regular" aria-hidden="true" />
              <span className="hidden sm:inline">New Component</span>
            </Button>
          </div>
        </header>

        {/* Main Component Cards Grid */}
        <div className="@container flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Minimal Responsive Filter Bar (@container-aware: 1 row wide, 2 intentional rows medium/mobile) */}
          <div className="mb-6">
            <div
              role="toolbar"
              aria-label="Filter components by type"
              className="flex flex-col @[900px]:flex-row @[900px]:items-center @[900px]:justify-between @[900px]:gap-4 @[900px]:border-b @[900px]:border-border"
            >
              {/* Tabs track: hairline always sits flush under the tabs on stacked widths */}
              <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none border-b border-border @[900px]:border-b-0 -mb-px min-w-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedType("All")}
                  aria-label="All Types"
                  aria-pressed={selectedType === "All"}
                  className={cn(
                    "h-9 rounded-none border-b-2 px-2.5 font-sans text-[13px] font-medium gap-1.5 whitespace-nowrap shrink-0 transition-colors hover:bg-transparent",
                    selectedType === "All"
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>All</span>
                  <span
                    suppressHydrationWarning
                    className="text-xs font-normal text-muted-foreground tabular-nums"
                  >
                    {typeCounts.All}
                  </span>
                </Button>

                {COMPONENT_TYPES.map((type) => {
                  const isActive = selectedType === type;
                  const count = typeCounts[type];
                  return (
                    <Button
                      key={type}
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedType(isActive ? "All" : type)}
                      aria-pressed={isActive}
                      className={cn(
                        "h-9 rounded-none border-b-2 px-2.5 font-sans text-[13px] font-medium gap-1.5 whitespace-nowrap shrink-0 transition-colors hover:bg-transparent",
                        isActive
                          ? "border-foreground text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground",
                        count === 0 && !isActive && "opacity-45 hover:opacity-80"
                      )}
                    >
                      <span>{type}</span>
                      <span
                        suppressHydrationWarning
                        className="text-xs font-normal text-muted-foreground tabular-nums"
                      >
                        {count}
                      </span>
                    </Button>
                  );
                })}
              </div>

              {/* Right-aligned compact controls cluster (Date, Sort, Cloud) */}
              <div className="flex items-center justify-end gap-1 pt-2 @[900px]:pt-0 @[900px]:pb-1 shrink-0">
                {/* Date Range Filter Dropdown */}
                <DropdownMenu
                  open={isDateMenuOpen}
                  onOpenChange={(open) => {
                    setIsDateMenuOpen(open);
                    if (open) {
                      setDraftDateFrom(customDateFrom);
                      setDraftDateTo(customDateTo);
                      setDateRangeError(null);
                    }
                  }}
                >
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant={dateRangePreset !== "all" ? "secondary" : "ghost"}
                      size="sm"
                      aria-label={`Filter by date range: ${activeDateRangeLabel}`}
                      className="h-8 rounded-md px-2 @[520px]:px-2.5 font-sans text-xs gap-1.5 whitespace-nowrap shrink-0 text-muted-foreground hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground"
                    >
                      <CalendarBlank className="size-4 shrink-0" weight={dateRangePreset !== "all" ? "fill" : "regular"} aria-hidden="true" />
                      <span className="hidden @[520px]:inline tabular-nums">{activeDateRangeLabel}</span>
                    </Button>
                  </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-64 rounded-lg border border-border bg-popover p-1.5 font-sans shadow-lg"
                >
                  <DropdownMenuLabel className="px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Date range
                  </DropdownMenuLabel>
                  {DATE_RANGE_PRESETS.map((preset) => {
                    const isActive = dateRangePreset === preset.id;
                    return (
                      <DropdownMenuItem
                        key={preset.id}
                        onClick={() => handleSelectDatePreset(preset.id)}
                        className="flex items-center justify-between gap-2 rounded-md text-[13px] cursor-pointer"
                      >
                        <span>{preset.label}</span>
                        {isActive && (
                          <Check className="size-3.5 shrink-0 text-foreground" weight="bold" aria-hidden="true" />
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                  <DropdownMenuSeparator className="my-1.5" />
                  <div
                    className="space-y-2 px-1.5 py-1"
                    onKeyDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Custom range
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="hub-date-from" className="text-xs text-muted-foreground">
                          From
                        </Label>
                        <Input
                          id="hub-date-from"
                          type="date"
                          value={draftDateFrom}
                          onChange={(e) => {
                            setDraftDateFrom(e.target.value);
                            if (dateRangeError) setDateRangeError(null);
                          }}
                          className="h-8 text-xs tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="hub-date-to" className="text-xs text-muted-foreground">
                          To
                        </Label>
                        <Input
                          id="hub-date-to"
                          type="date"
                          value={draftDateTo}
                          onChange={(e) => {
                            setDraftDateTo(e.target.value);
                            if (dateRangeError) setDateRangeError(null);
                          }}
                          className="h-8 text-xs tabular-nums"
                        />
                      </div>
                    </div>
                    {dateRangeError && (
                      <p role="alert" className="text-xs text-destructive">
                        {dateRangeError}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-1.5 pt-0.5">
                      {(dateRangePreset !== "all" || draftDateFrom || draftDateTo) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            handleClearDateRange();
                            setIsDateMenuOpen(false);
                          }}
                          className="h-7 px-2 text-xs"
                        >
                          Clear
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={handleApplyCustomDateRange}
                        className="h-7 px-2.5 text-xs"
                      >
                        Apply
                      </Button>
                    </div>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Sort & Date Grouping Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Sort components: ${activeSortMeta.label}`}
                    className="h-8 rounded-md px-2 @[520px]:px-2.5 font-sans text-xs gap-1.5 whitespace-nowrap shrink-0 text-muted-foreground hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground"
                  >
                    <ArrowsDownUp className="size-4 shrink-0" weight="regular" aria-hidden="true" />
                    <span className="hidden @[520px]:inline">{activeSortMeta.shortLabel}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-52 rounded-lg border border-border bg-popover p-1 font-sans shadow-lg"
                >
                  <DropdownMenuLabel className="px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Sort by
                  </DropdownMenuLabel>
                  {SORT_OPTIONS.map((option) => {
                    const isActive = sortBy === option.id;
                    return (
                      <DropdownMenuItem
                        key={option.id}
                        onClick={() => handleSelectSort(option.id)}
                        className="flex items-center justify-between gap-2 rounded-md text-[13px] cursor-pointer"
                      >
                        <span>{option.label}</span>
                        {isActive && (
                          <Check className="size-3.5 shrink-0 text-foreground" weight="bold" aria-hidden="true" />
                        )}
                      </DropdownMenuItem>
                    );
                  })}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleToggleGroupByDate}
                    className="flex items-center justify-between gap-2 rounded-md text-[13px] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <CalendarDots className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
                      <span>Group by date</span>
                    </span>
                    {groupByDate && (
                      <Check className="size-3.5 shrink-0 text-foreground" weight="bold" aria-hidden="true" />
                    )}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {tenantSnapshot.authenticated && tenantSnapshot.activeWorkspace && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <Button
                    type="button"
                    variant={showCloudOnly ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setShowCloudOnly((prev) => !prev)}
                    aria-label="Cloud Workspace"
                    aria-pressed={showCloudOnly}
                    className="h-8 rounded-md px-2 @[520px]:px-2.5 font-sans text-xs gap-1.5 whitespace-nowrap shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <Cloud className="size-4 shrink-0" weight={showCloudOnly ? "fill" : "regular"} aria-hidden="true" />
                    <span className="hidden @[520px]:inline">Cloud</span>
                    <span className="text-xs font-normal text-muted-foreground tabular-nums">
                      {cloudComponents.length}
                    </span>
                  </Button>
                  {showCloudOnly && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={isLoadingCloudComponents}
                      onClick={() =>
                        tenantSnapshot.activeWorkspace?.id &&
                        loadCloudComponents(tenantSnapshot.activeWorkspace.id)
                      }
                      aria-label="Refresh Cloud Workspace components"
                      className="text-muted-foreground hover:text-foreground shrink-0"
                    >
                      <ArrowsClockwise
                        weight="regular"
                        className={
                          isLoadingCloudComponents
                            ? "size-4 animate-spin"
                            : "size-4 icon-motion icon-spin-ccw"
                        }
                        aria-hidden="true"
                      />
                    </Button>
                  )}
                </div>
              )}
              </div>
            </div>

            {/* Conditional Active Filter Chips Strip (0px idle clutter) */}
            {(searchQuery.trim().length > 0 || dateRangePreset !== "all" || selectedTag) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-3">
                {searchQuery.trim().length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-sans text-xs text-muted-foreground">
                      Search:
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setSearchQuery("")}
                      aria-label={`Clear search filter ${searchQuery.trim()}`}
                      className="h-7 rounded-md px-2 font-sans text-xs gap-1.5 max-w-[200px]"
                    >
                      <span className="truncate">{searchQuery.trim()}</span>
                      <X className="size-3 shrink-0" weight="regular" aria-hidden="true" />
                    </Button>
                  </div>
                )}

                {dateRangePreset !== "all" && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-sans text-xs text-muted-foreground">
                      Date:
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleClearDateRange}
                      aria-label={`Clear date filter ${activeDateRangeLabel}`}
                      className="h-7 rounded-md px-2 font-sans text-xs gap-1.5"
                    >
                      <span className="tabular-nums">{activeDateRangeLabel}</span>
                      <X className="size-3" weight="regular" aria-hidden="true" />
                    </Button>
                  </div>
                )}

                {selectedTag && (() => {
                  const SelectedTagIcon = getTagIcon(selectedTag);
                  return (
                    <div className="flex items-center gap-1.5">
                      <span className="font-sans text-xs text-muted-foreground">
                        Tag:
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedTag(null)}
                        aria-label={`Remove tag filter ${selectedTag}`}
                        className="h-7 rounded-md px-2 font-sans text-xs gap-1.5"
                      >
                        <SelectedTagIcon className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                        <span>{selectedTag}</span>
                        <X className="size-3" weight="regular" aria-hidden="true" />
                      </Button>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Screen-reader live region announcing filter/search result count */}
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {`Showing ${filteredComponents.length} ${
              filteredComponents.length === 1 ? "component" : "components"
            } in ${headerTitle}${selectedType !== "All" ? ` (${selectedType})` : ""}${
              searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ""
            }`}
          </div>

          <section aria-label="Component cards grid">
            {showCloudOnly && cloudError && (
              <div
                role="alert"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                <span className="font-sans">{cloudError}</span>
                {tenantSnapshot.activeWorkspace?.id && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      tenantSnapshot.activeWorkspace?.id &&
                      loadCloudComponents(tenantSnapshot.activeWorkspace.id)
                    }
                    className="gap-1.5 text-foreground"
                  >
                    <ArrowsClockwise className="size-3.5" weight="regular" aria-hidden="true" />
                    <span>Retry</span>
                  </Button>
                )}
              </div>
            )}

            {showCloudOnly && isLoadingCloudComponents && filteredComponents.length === 0 ? (
              <div
                role="status"
                aria-label="Loading Cloud Workspace components"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
              >
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-xl border border-border bg-card"
                  >
                    <div className="aspect-[16/10] w-full animate-pulse bg-muted" />
                    <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                      <div className="h-3.5 w-8 animate-pulse rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredComponents.length > 0 ? (
              <div>
                {groupedVisibleComponents && hasHydratedSummaries ? (
                  <div className="space-y-8">
                    {groupedVisibleComponents.map((group, groupIdx) => (
                      <div key={group.key} className="space-y-3">
                        <div className="flex items-center gap-2 border-b border-border pb-2">
                          <h2 className="font-sans text-sm font-medium text-foreground tracking-tight">
                            {group.label}
                          </h2>
                          <span className="font-sans text-xs text-muted-foreground tabular-nums">
                            {group.items.length}
                          </span>
                        </div>
                        {renderCardGrid(group.items, groupIdx === 0)}
                      </div>
                    ))}
                  </div>
                ) : (
                  renderCardGrid(visibleComponents, true)
                )}
                {visibleComponentCount < filteredComponents.length && (
                  <div
                    ref={loadMoreRef}
                    aria-label="Loading more components as you scroll"
                    className="h-8"
                  />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border p-12 text-center my-6 bg-card">
                <FolderOpen className="size-10 text-muted-foreground/60 mb-3" weight="duotone" aria-hidden="true" />
                <h2 className="font-sans font-medium text-base text-foreground text-balance">
                  No components found
                </h2>
                <p className="font-sans text-sm text-muted-foreground max-w-sm mt-1 mb-5 text-pretty">
                  No components match your search query, type, or tag filter. Try resetting your filters or create a new component.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    aria-label="Reset filters"
                    className="gap-1.5"
                  >
                    <ArrowCounterClockwise className="size-3.5 icon-motion icon-spin-ccw" weight="regular" aria-hidden="true" />
                    <span>Reset filters</span>
                  </Button>

                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => setCreateComponentDialogOpen(true)}
                    aria-label="Create new component"
                    className="gap-1.5"
                  >
                    <Plus className="size-3.5 icon-motion icon-rotate-90" weight="regular" aria-hidden="true" />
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
      {Boolean(quickPreviewComponentId) && (
        <QuickPreviewModal
          orderedComponentIds={orderedComponentIds}
          onOpenStudio={handleOpenStudio}
          onSelectTag={handleQuickPreviewSelectTag}
        />
      )}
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
          tags={aggregatedTags}
          onSelectTag={handleSelectTag}
        />
      )}
      {isAuthDialogOpen && (
        <AuthDialog
          open={isAuthDialogOpen}
          onOpenChange={setIsAuthDialogOpen}
          onAuthenticated={refreshTenantSession}
        />
      )}
    </SidebarProvider>
  );
}
