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
  Cloud,
  RefreshCw,
} from "lucide-react";
import { KeyboardShortcutsDialog } from "@/components/studio/keyboard-shortcuts-dialog";
import { SecurityShieldModal } from "@/components/studio/security-shield-modal";
import { RepoSyncModal } from "@/components/studio/repo-sync-modal";
import { McpConnectDialog } from "@/components/mcp/mcp-connect-dialog";
import { CommandPaletteDialog } from "./command-palette-dialog";
import { WorkspaceSwitcher } from "@/components/account/workspace-switcher";
import type { WorkspaceSettingsTab } from "@/components/account/workspace-settings-panel";
import { useTenantSession } from "@/lib/hooks/use-tenant-session";
import type { CloudComponentSummary } from "@/lib/registry/cloud-registry";
import { useMcpLiveSync } from "@/lib/hooks/use-mcp-live-sync";

const AuthDialog = dynamic(
  () => import("@/components/auth/auth-dialog").then((m) => m.AuthDialog),
  { ssr: false }
);
const WorkspaceSettingsDialog = dynamic(
  () =>
    import("@/components/account/workspace-settings-dialog").then(
      (m) => m.WorkspaceSettingsDialog
    ),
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
  const [visibleComponentCount, setVisibleComponentCount] = useState(COMPONENTS_PER_BATCH);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMcpConnectOpen, setIsMcpConnectOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [isWorkspaceSettingsOpen, setIsWorkspaceSettingsOpen] = useState(false);
  const [workspaceSettingsTab, setWorkspaceSettingsTab] =
    useState<WorkspaceSettingsTab>("general");
  const [cloudComponents, setCloudComponents] = useState<CloudComponentSummary[]>([]);
  const [isLoadingCloudComponents, setIsLoadingCloudComponents] = useState(false);
  const [showCloudOnly, setShowCloudOnly] = useState(false);
  const {
    snapshot: tenantSnapshot,
    isLoading: isTenantLoading,
    isMutating: isTenantMutating,
    refresh: refreshTenantSession,
    switchOrganization,
    switchWorkspace,
    updateProfile,
    acceptInvite,
    createOrganization,
    createWorkspace,
    signOut,
  } = useTenantSession();
  useMcpLiveSync();

  const loadCloudComponents = useCallback(async (workspaceId: string) => {
    setIsLoadingCloudComponents(true);
    try {
      const res = await fetch(`/api/v1/workspaces/${workspaceId}/registries`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.components)) {
        setCloudComponents(data.components);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setIsLoadingCloudComponents(false);
    }
  }, []);

  useEffect(() => {
    const wsId = tenantSnapshot.activeWorkspace?.id;
    if (tenantSnapshot.authenticated && wsId) {
      loadCloudComponents(wsId);
    } else {
      setCloudComponents([]);
      setShowCloudOnly(false);
    }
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

  // Keep the root library ordered by most recently updated component.
  const newestComponents = useMemo(
    () =>
      [...allComponents].sort(
        (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
      ),
    [allComponents]
  );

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

  // Base filtered list before applying the structural Type filter bar
  const componentsBeforeTypeFilter = useMemo(() => {
    let list: UserComponent[] = [];

    if (selectedQuickView === "Recent Work") {
      const compMap = effectiveUserComponents;
      list = effectiveRecentComponentIds
        .map((id) => compMap[id])
        .filter((c): c is UserComponent => Boolean(c));
    } else {
      list = newestComponents;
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

    return list;
  }, [
    effectiveUserComponents,
    newestComponents,
    effectiveRecentComponentIds,
    selectedQuickView,
    selectedLegacyCategory,
    selectedTag,
    searchQuery,
    resolvedTaxonomyById,
  ]);

  const typeCounts = useMemo<Record<ComponentType | "All", number>>(() => {
    const counts: Record<ComponentType | "All", number> = {
      All: componentsBeforeTypeFilter.length,
      UI: 0,
      Block: 0,
      Button: 0,
      Hook: 0,
      Icon: 0,
      Effect: 0,
    };
    for (const c of componentsBeforeTypeFilter) {
      const type = resolvedTaxonomyById.get(c.id)?.type || "UI";
      counts[type] = (counts[type] || 0) + 1;
    }
    return counts;
  }, [componentsBeforeTypeFilter, resolvedTaxonomyById]);

  // Final filtered components list after applying structural Type filter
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

  const filteredComponents = useMemo(() => {
    if (showCloudOnly) {
      let list = cloudUserComponents;
      if (selectedType !== "All") {
        list = list.filter((c) => c.componentType === selectedType);
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        list = list.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q) ||
            (c.repoSlug && c.repoSlug.toLowerCase().includes(q)) ||
            (c.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      }
      return list;
    }
    if (selectedType === "All") {
      return componentsBeforeTypeFilter;
    }
    return componentsBeforeTypeFilter.filter(
      (c) => (resolvedTaxonomyById.get(c.id)?.type || "UI") === selectedType
    );
  }, [
    showCloudOnly,
    cloudUserComponents,
    searchQuery,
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

  const handleSelectQuickView = useCallback((view: QuickViewType) => {
    setSelectedQuickView(view);
    setSelectedTag(null);
    setSelectedLegacyCategory(null);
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
  }, []);

  const hasActiveFilter =
    showCloudOnly ||
    selectedQuickView !== "All" ||
    selectedTag !== null ||
    selectedType !== "All" ||
    selectedLegacyCategory !== null ||
    searchQuery.trim().length > 0;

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
        isOwnerAuthenticated={isOwnerAuthenticated}
        onOpenRepoSync={() => setRepoSyncModalOpen?.(true)}
        onOpenMcpConnect={() => setIsMcpConnectOpen(true)}
        onOpenSecurity={() => setSecurityModalOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        workspaceSwitcher={
          <WorkspaceSwitcher
            snapshot={tenantSnapshot}
            isLoading={isTenantLoading}
            onOpenAuth={() => setIsAuthDialogOpen(true)}
            onOpenSettings={(tab = "general") => {
              setWorkspaceSettingsTab(tab);
              setIsWorkspaceSettingsOpen(true);
            }}
            onSwitchOrganization={switchOrganization}
            onSwitchWorkspace={switchWorkspace}
            onAcceptInvite={acceptInvite}
            onSignOut={signOut}
          />
        }
      />

      <SidebarInset id="main-content" tabIndex={-1} className="min-w-0 focus:outline-none">
        {/* Single clean sticky top bar */}
        <header className="studio-glass-header sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 select-none overflow-hidden">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <SidebarTrigger className="-ml-1 shrink-0" />
            <h1 className="truncate font-sans text-sm sm:text-base font-semibold tracking-tight text-foreground text-balance m-0">
              {headerTitle}
            </h1>
            <Badge
              variant="secondary"
              suppressHydrationWarning
              className="shrink-0 rounded-sm px-1.5 py-0 text-[11px] font-sans tabular-nums"
            >
              {filteredComponents.length}
            </Badge>
            {hasActiveFilter && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                    aria-label="Back to all components"
                    className="h-7 shrink-0 rounded-md px-1.5 sm:px-2 text-xs font-sans text-muted-foreground hover:text-foreground gap-1"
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

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
            <div className="relative w-40 xs:w-48 sm:w-64 lg:w-72">
              <Search
                aria-hidden="true"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search components by name, type, or tags"
                placeholder="Search components..."
                className="pl-8 pr-11 rounded-md font-sans text-xs h-8 bg-background border-border"
              />
              {searchQuery.trim().length > 0 ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                  className="absolute right-1 top-1/2 -translate-y-1/2 size-6 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </Button>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsCommandPaletteOpen(true)}
                      aria-label="Open Command Palette (Ctrl+K)"
                      className="absolute right-1 top-1/2 -translate-y-1/2 h-6 px-1.5 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted/80"
                    >
                      <kbd className="font-mono text-[10px] leading-none">⌘K</kbd>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="font-sans text-xs">
                    Command Palette &amp; shadcn CLI Search (⌘K / Ctrl+K)
                  </TooltipContent>
                </Tooltip>
              )}
            </div>

            <SoundToggle className="hidden sm:inline-flex bg-card/70" iconClassName="size-3.5" />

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
          {/* Type Filter Bar */}
          <div
            role="toolbar"
            aria-label="Filter components by type"
            className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-border/60"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant={selectedType === "All" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedType("All")}
                aria-pressed={selectedType === "All"}
                className="h-7 rounded-md px-2.5 font-sans text-xs gap-1.5"
              >
                <span>All Types</span>
                <Badge
                  variant={selectedType === "All" ? "secondary" : "outline"}
                  suppressHydrationWarning
                  className="rounded-sm px-1.5 py-0 text-[11px] font-sans tabular-nums"
                >
                  {typeCounts.All}
                </Badge>
              </Button>

              {COMPONENT_TYPES.map((type) => {
                const isActive = selectedType === type;
                return (
                  <Button
                    key={type}
                    type="button"
                    variant={isActive ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedType(isActive ? "All" : type)}
                    aria-pressed={isActive}
                    className="h-7 rounded-md px-2.5 font-sans text-xs gap-1.5"
                  >
                    <span>{type}</span>
                    <Badge
                      variant={isActive ? "secondary" : "outline"}
                      suppressHydrationWarning
                      className="rounded-sm px-1.5 py-0 text-[11px] font-sans tabular-nums"
                    >
                      {typeCounts[type]}
                    </Badge>
                  </Button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {tenantSnapshot.authenticated && tenantSnapshot.activeWorkspace && (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant={showCloudOnly ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowCloudOnly((prev) => !prev)}
                    aria-pressed={showCloudOnly}
                    className="h-7 rounded-md px-2.5 font-sans text-xs gap-1.5 shadow-none"
                  >
                    <Cloud className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                    <span>Cloud Workspace</span>
                    <Badge
                      variant={showCloudOnly ? "secondary" : "outline"}
                      className="rounded-sm px-1.5 py-0 text-[11px] font-sans tabular-nums"
                    >
                      {cloudComponents.length}
                    </Badge>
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
                      className="size-7 rounded-md text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCw
                        className={
                          isLoadingCloudComponents
                            ? "size-3.5 animate-spin"
                            : "size-3.5"
                        }
                        aria-hidden="true"
                      />
                    </Button>
                  )}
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
                      <SelectedTagIcon className="size-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span>{selectedTag}</span>
                      <X className="size-3" aria-hidden="true" />
                    </Button>
                  </div>
                );
              })()}
            </div>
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
                <h2 className="font-sans font-medium text-base text-foreground text-balance">
                  No components found
                </h2>
                <p className="font-sans text-xs text-muted-foreground max-w-sm mt-1 mb-4 text-pretty">
                  No components match your search query, type, or tag filter. Try resetting your filters or create a new component.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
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
        />
      )}
      {isAuthDialogOpen && (
        <AuthDialog
          open={isAuthDialogOpen}
          onOpenChange={setIsAuthDialogOpen}
          onAuthenticated={refreshTenantSession}
        />
      )}
      {isWorkspaceSettingsOpen && (
        <WorkspaceSettingsDialog
          open={isWorkspaceSettingsOpen}
          onOpenChange={setIsWorkspaceSettingsOpen}
          defaultTab={workspaceSettingsTab}
          snapshot={tenantSnapshot}
          isMutating={isTenantMutating}
          onUpdateProfile={updateProfile}
          onCreateOrganization={createOrganization}
          onCreateWorkspace={createWorkspace}
          onSwitchWorkspace={switchWorkspace}
          onAcceptInvite={acceptInvite}
        />
      )}
    </SidebarProvider>
  );
}
