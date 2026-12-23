"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { toast } from "sonner";
import { ToastCode } from "@/lib/toast-format";
import {
  useStudioStore,
  DEFAULT_TEMPLATE_PREVIEWS,
  type PreviewTheme,
  type UserComponent,
} from "@/lib/store/studio-store";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import {
  bakeSettingsIntoDemoCode,
  parseDemoControls,
  type DemoControlValue,
} from "@/lib/sandbox/demo-controls";
import {
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import { useSandboxPreview } from "@/hooks/use-sandbox-preview";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { QuickPreviewHeader } from "./quick-preview/quick-preview-header";
import { QuickPreviewStage } from "./quick-preview/quick-preview-stage";
import { QuickPreviewBottomBar } from "./quick-preview/quick-preview-bottom-bar";
import { QuickPreviewSimilarGrid } from "./quick-preview/quick-preview-similar-grid";
import { copyTextToClipboard } from "./quick-preview/quick-preview-shared";

function resolveAutoPreviewTheme(fallback?: PreviewTheme): PreviewTheme {
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    if (root.classList.contains("dark")) return "dark";
    if (root.classList.contains("light")) return "light";
  }
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
  ) {
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }
  return fallback || "dark";
}

export interface QuickPreviewModalProps {
  onOpenStudio?: (componentId: string) => void;
  onSelectTag?: (tag: string) => void;
  orderedComponentIds?: string[];
}

/**
 * Full-viewport preview-only Quick Preview modal for browsing components,
 * testing interactive demo controls, copying snippets/CLI, and opening Studio.
 */
export function QuickPreviewModal({
  onOpenStudio,
  onSelectTag,
  orderedComponentIds,
}: QuickPreviewModalProps) {
  const {
    quickPreviewComponentId,
    setQuickPreviewComponentId,
    userComponents,
    variantsByTemplate,
    recentComponentIds,
    loadComponent,
    ensureComponentFilesLoaded,
    previewTheme: globalPreviewTheme,
  } = useStudioStore(
    useShallow((s) => ({
      quickPreviewComponentId: s.quickPreviewComponentId,
      setQuickPreviewComponentId: s.setQuickPreviewComponentId,
      userComponents: s.userComponents,
      variantsByTemplate: s.variantsByTemplate,
      recentComponentIds: s.recentComponentIds,
      loadComponent: s.loadComponent,
      ensureComponentFilesLoaded: s.ensureComponentFilesLoaded,
      previewTheme: s.previewTheme,
    }))
  );

  const [previewTheme, setPreviewTheme] = useState<PreviewTheme>(
    globalPreviewTheme || "dark"
  );
  const [stageThemeSelect, setStageThemeSelect] = useState<
    "auto" | "dark" | "light"
  >("auto");
  const [showControls, setShowControls] = useState(false);
  const [controlOverrides, setControlOverrides] = useState<
    Record<string, DemoControlValue>
  >({});
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);
  const [shouldRenderSimilarGrid, setShouldRenderSimilarGrid] = useState(false);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const similarSectionRef = useRef<HTMLDivElement | null>(null);
  const controlOverridesRef = useRef<Record<string, DemoControlValue>>({});
  controlOverridesRef.current = controlOverrides;

  const component = useMemo(() => {
    if (!quickPreviewComponentId) return null;
    return (
      userComponents?.[quickPreviewComponentId] ||
      DEFAULT_TEMPLATES.find((t) => t.id === quickPreviewComponentId) ||
      null
    );
  }, [quickPreviewComponentId, userComponents]);

  const isWaitingForFiles = Boolean(
    component &&
      component.filesLoaded === false &&
      !component.files?.["component.tsx"]?.trim()
  );

  // Lazily hydrate full source files when opening Quick Preview on a summary-only repo component
  useEffect(() => {
    if (!quickPreviewComponentId || !isWaitingForFiles) return;
    void ensureComponentFilesLoaded(quickPreviewComponentId);
  }, [quickPreviewComponentId, isWaitingForFiles, ensureComponentFilesLoaded]);

  const allBrowsableComponents = useMemo((): UserComponent[] => {
    const existingList = Object.values(userComponents || {});
    if (existingList.length > 0) {
      if (orderedComponentIds && orderedComponentIds.length > 0) {
        const byId = new Map(existingList.map((item) => [item.id, item]));
        const ordered: UserComponent[] = [];
        for (const id of orderedComponentIds) {
          const found = byId.get(id);
          if (found) {
            ordered.push(found);
            byId.delete(id);
          }
        }
        for (const remaining of byId.values()) {
          ordered.push(remaining);
        }
        return ordered;
      }
      return [...existingList].sort(
        (a, b) =>
          (b.updatedAt || b.createdAt || 0) -
          (a.updatedAt || a.createdAt || 0)
      );
    }
    return DEFAULT_TEMPLATES.map((t) => ({
      ...t,
      isBuiltIn: true,
      createdAt: 1700000000000,
      updatedAt: 1700000000000,
      previewImage: DEFAULT_TEMPLATE_PREVIEWS[t.id],
    }));
  }, [userComponents, orderedComponentIds]);

  const { prevComponent, nextComponent } = useMemo(() => {
    if (!component || allBrowsableComponents.length <= 1) {
      return {
        prevComponent: null as UserComponent | null,
        nextComponent: null as UserComponent | null,
      };
    }
    const idx = allBrowsableComponents.findIndex(
      (item) => item.id === component.id
    );
    if (idx === -1) {
      return {
        prevComponent: null as UserComponent | null,
        nextComponent: allBrowsableComponents[0] || null,
      };
    }
    return {
      prevComponent: idx > 0 ? allBrowsableComponents[idx - 1] : null,
      nextComponent:
        idx < allBrowsableComponents.length - 1
          ? allBrowsableComponents[idx + 1]
          : null,
    };
  }, [component, allBrowsableComponents]);

  const resolvedType = useMemo(() => {
    if (!component) return "UI" as const;
    return component.componentType
      ? normalizeComponentType(component.componentType)
      : inferComponentType({
          name: component.name,
          description: component.description,
          category: component.category,
          code: component.files?.["component.tsx"],
          tags: component.tags,
        });
  }, [component]);

  const resolvedTags = useMemo(() => {
    if (!component) return [];
    return component.tags && component.tags.length > 0
      ? normalizeTags(component.tags, MAX_TAGS_PER_COMPONENT)
      : generateComponentTags({
          name: component.name,
          description: component.description,
          category: component.category,
          componentType: resolvedType,
          dependencies: component.dependencies,
          code: component.files?.["component.tsx"],
        });
  }, [component, resolvedType]);

  const similarComponents = useMemo((): UserComponent[] => {
    if (!component) return [];
    const allItems = allBrowsableComponents.filter(
      (item) => item.id !== component.id
    );
    if (allItems.length === 0) return [];

    const activeTagSet = new Set(resolvedTags);
    const scored = allItems.map((item) => {
      const itemType = item.componentType
        ? normalizeComponentType(item.componentType)
        : inferComponentType({
            name: item.name,
            description: item.description,
            category: item.category,
            code: item.files?.["component.tsx"],
            tags: item.tags,
          });
      const itemTags =
        item.tags && item.tags.length > 0
          ? normalizeTags(item.tags, MAX_TAGS_PER_COMPONENT)
          : [];
      let score = 0;
      if (itemType === resolvedType) score += 2;
      for (const tag of itemTags) {
        if (activeTagSet.has(tag)) score += 1;
      }
      if (
        (item.category || "").toLowerCase() ===
        (component.category || "").toLowerCase()
      ) {
        score += 1;
      }
      return { item, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.map((entry) => entry.item).slice(0, 16);
  }, [component, allBrowsableComponents, resolvedType, resolvedTags]);

  const handleNavigateComponent = useCallback(
    (nextId: string, directionHint?: 1 | -1) => {
      const dir: 1 | -1 =
        directionHint ?? (nextId === prevComponent?.id ? -1 : 1);
      setNavDirection(dir);
      setQuickPreviewComponentId(nextId);
      setIsHeaderScrolled(false);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [prevComponent?.id, setQuickPreviewComponentId]
  );

  // Idle prefetch adjacent prev/next component source files
  useEffect(() => {
    if (!quickPreviewComponentId || isWaitingForFiles) return;
    const targets: string[] = [];
    if (
      nextComponent &&
      (nextComponent.filesLoaded === false ||
        !nextComponent.files?.["component.tsx"]?.trim())
    ) {
      targets.push(nextComponent.id);
    }
    if (
      prevComponent &&
      (prevComponent.filesLoaded === false ||
        !prevComponent.files?.["component.tsx"]?.trim())
    ) {
      targets.push(prevComponent.id);
    }
    if (targets.length === 0) return;

    const timer = setTimeout(() => {
      for (const id of targets) {
        void ensureComponentFilesLoaded(id);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [
    quickPreviewComponentId,
    isWaitingForFiles,
    prevComponent,
    nextComponent,
    ensureComponentFilesLoaded,
  ]);

  // Keyboard carousel navigation (ArrowLeft / ArrowRight) when not typing in inputs
  useEffect(() => {
    if (!quickPreviewComponentId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft" && prevComponent) {
        e.preventDefault();
        handleNavigateComponent(prevComponent.id, -1);
      } else if (e.key === "ArrowRight" && nextComponent) {
        e.preventDefault();
        handleNavigateComponent(nextComponent.id, 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    quickPreviewComponentId,
    prevComponent,
    nextComponent,
    handleNavigateComponent,
  ]);

  const handleOpenStudio = useCallback(() => {
    if (!component) return;
    loadComponent(component.id);
    setQuickPreviewComponentId(null);
    onOpenStudio?.(component.id);
  }, [component, loadComponent, setQuickPreviewComponentId, onOpenStudio]);

  const handleOpenSimilarInStudio = useCallback(
    (targetId: string) => {
      loadComponent(targetId);
      setQuickPreviewComponentId(null);
      onOpenStudio?.(targetId);
    },
    [loadComponent, setQuickPreviewComponentId, onOpenStudio]
  );

  const handleScrollToSimilar = useCallback(() => {
    setShouldRenderSimilarGrid(true);
    similarSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  const demoSourceForControls = useMemo(() => {
    if (!component?.files) return "";
    return component.files["default.tsx"] || component.files["demo.tsx"] || "";
  }, [component]);

  const parsedDemoControls = useMemo(() => {
    if (!component?.files) {
      return parseDemoControls("");
    }
    return parseDemoControls(
      demoSourceForControls,
      component.files["component.tsx"]
    );
  }, [component, demoSourceForControls]);

  const hasNativeThemeControl = useMemo(() => {
    return parsedDemoControls.controls.some(
      (c) => c.key.toLowerCase() === "theme"
    );
  }, [parsedDemoControls.controls]);

  useEffect(() => {
    controlOverridesRef.current = {};
    setControlOverrides({});
    setStageThemeSelect("auto");
    setShowControls(false);
    setIsHeaderScrolled(false);
    setShouldRenderSimilarGrid(false);
  }, [component?.id]);

  const effectiveControlValues = useMemo(
    () => ({
      ...parsedDemoControls.defaultValues,
      ...controlOverrides,
    }),
    [parsedDemoControls.defaultValues, controlOverrides]
  );

  const modifiedControlKeys = useMemo(
    () => Object.keys(controlOverrides),
    [controlOverrides]
  );

  const isOpen = Boolean(quickPreviewComponentId && component);

  const {
    iframeRef,
    compiledHtml,
    compileError,
    reloadKey,
    reloadPreview,
    isIframeLoading,
    isPreviewSlow,
    hydrationStage,
    handleIframeLoad,
    pushDemoProps,
    resetDemoProps,
  } = useSandboxPreview({
    component,
    demoSource: demoSourceForControls,
    isActive: isOpen,
    isWaitingForFiles,
    theme: previewTheme,
    controlOverrides,
  });

  // Defer mounting the below-the-fold Similar Components grid until scrolled near it
  useEffect(() => {
    if (!isOpen || shouldRenderSimilarGrid || similarComponents.length === 0) {
      return;
    }
    const target = similarSectionRef.current;
    const root = scrollContainerRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setShouldRenderSimilarGrid(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRenderSimilarGrid(true);
          observer.disconnect();
        }
      },
      { root, rootMargin: "280px 0px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [isOpen, shouldRenderSimilarGrid, similarComponents.length, component?.id]);

  const handleQuickControlChange = useCallback(
    (key: string, value: DemoControlValue) => {
      if (key.toLowerCase() === "theme" && typeof value === "string") {
        if (value === "light" || value === "dark") {
          setPreviewTheme(value);
        } else if (value === "auto") {
          setPreviewTheme(resolveAutoPreviewTheme(globalPreviewTheme));
        }
      }
      const next = { ...controlOverridesRef.current };
      if (
        JSON.stringify(parsedDemoControls.defaultValues[key]) ===
        JSON.stringify(value)
      ) {
        delete next[key];
      } else {
        next[key] = value;
      }
      controlOverridesRef.current = next;
      setControlOverrides(next);
      pushDemoProps(next);
    },
    [globalPreviewTheme, parsedDemoControls.defaultValues, pushDemoProps]
  );

  const handleResetControlKey = useCallback(
    (key: string) => {
      const next = { ...controlOverridesRef.current };
      delete next[key];
      controlOverridesRef.current = next;
      setControlOverrides(next);
      pushDemoProps(next);
    },
    [pushDemoProps]
  );

  const handleQuickResetAll = useCallback(() => {
    controlOverridesRef.current = {};
    setControlOverrides({});
    setStageThemeSelect("auto");
    setPreviewTheme(globalPreviewTheme || resolveAutoPreviewTheme());
    resetDemoProps();
  }, [globalPreviewTheme, resetDemoProps]);

  const handleCopyBakedDemo = useCallback(async () => {
    const baked = bakeSettingsIntoDemoCode(
      demoSourceForControls,
      controlOverrides
    );
    try {
      const copied = await copyTextToClipboard(baked);
      if (!copied) {
        toast.error("Failed to copy default.tsx to clipboard.");
        return;
      }
      toast.success(
        <>
          Copied <ToastCode>default.tsx</ToastCode> with settings controls.
        </>
      );
    } catch {
      toast.error("Failed to copy default.tsx to clipboard.");
    }
  }, [demoSourceForControls, controlOverrides]);

  const handleToggleTheme = useCallback(() => {
    const nextTheme: PreviewTheme = previewTheme === "dark" ? "light" : "dark";
    setPreviewTheme(nextTheme);
    setStageThemeSelect(nextTheme);
    if (hasNativeThemeControl) {
      const nativeThemeCtrl = parsedDemoControls.controls.find(
        (c) => c.key.toLowerCase() === "theme"
      );
      if (nativeThemeCtrl) {
        handleQuickControlChange(nativeThemeCtrl.key, nextTheme);
      }
    }
  }, [
    previewTheme,
    hasNativeThemeControl,
    parsedDemoControls.controls,
    handleQuickControlChange,
  ]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setQuickPreviewComponentId(null);
    }
  };

  if (!isOpen || !component) {
    return null;
  }

  const cliSlug =
    "repoSlug" in component && component.repoSlug
      ? component.repoSlug
      : component.id;

  const hasInteractiveControls =
    parsedDemoControls.status === "active" &&
    parsedDemoControls.controls.length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        hideCloseButton
        tabIndex={-1}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (event.currentTarget instanceof HTMLElement) {
            event.currentTarget.focus();
          }
        }}
        overlayClassName="bg-background/90 data-[state=open]:duration-[var(--duration-fast)] data-[state=closed]:duration-[var(--duration-quick)] data-[state=open]:ease-[var(--ease-smooth-out)] data-[state=closed]:ease-[var(--ease-smooth-out)]"
        className="w-screen h-dvh max-w-none max-h-none rounded-none border-0 bg-background p-0 gap-0 shadow-none overflow-hidden flex flex-col font-sans focus:outline-none data-[state=open]:zoom-in-100 data-[state=closed]:zoom-out-100 data-[state=open]:slide-in-from-top-1/2 data-[state=closed]:slide-out-to-top-1/2 data-[state=open]:duration-[var(--duration-fast)] data-[state=closed]:duration-[var(--duration-quick)] data-[state=open]:ease-[var(--ease-smooth-out)] data-[state=closed]:ease-[var(--ease-smooth-out)]"
      >
        <div
          ref={scrollContainerRef}
          onScroll={(e) => {
            const nextScrolled = e.currentTarget.scrollTop > 12;
            setIsHeaderScrolled((prev) =>
              prev === nextScrolled ? prev : nextScrolled
            );
          }}
          className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden relative overscroll-contain"
        >
            <QuickPreviewHeader
              component={component}
              resolvedType={resolvedType}
              cliSlug={cliSlug}
              previewTheme={previewTheme}
              isHeaderScrolled={isHeaderScrolled}
              showControls={showControls}
              hasInteractiveControls={hasInteractiveControls}
              controlsCount={parsedDemoControls.controls.length}
              onToggleTheme={handleToggleTheme}
              onResetPreview={reloadPreview}
              onToggleControls={() => setShowControls((v) => !v)}
              onOpenStudio={handleOpenStudio}
              onClose={() => setQuickPreviewComponentId(null)}
            />

            {/* FIRST FOLD: Centered Hero Preview Stage + Flanking Peeks + Bottom Action Bar */}
            <div className="min-h-[calc(100dvh-3.5rem)] w-full flex flex-col items-center justify-between pt-1 pb-3.5 relative">
              <QuickPreviewStage
                component={component}
                prevComponent={prevComponent}
                nextComponent={nextComponent}
                navDirection={navDirection}
                iframeRef={iframeRef}
                compiledHtml={compiledHtml}
                compileError={compileError}
                reloadKey={reloadKey}
                isWaitingForFiles={isWaitingForFiles}
                isIframeLoading={isIframeLoading}
                isPreviewSlow={isPreviewSlow}
                hydrationStage={hydrationStage}
                showControls={showControls}
                parsedDemoControls={parsedDemoControls}
                effectiveControlValues={effectiveControlValues}
                modifiedControlKeys={modifiedControlKeys}
                hasNativeThemeControl={hasNativeThemeControl}
                stageThemeSelect={stageThemeSelect}
                onNavigateComponent={handleNavigateComponent}
                onRetryPreview={reloadPreview}
                onIframeLoad={handleIframeLoad}
                onControlChange={handleQuickControlChange}
                onResetControlKey={handleResetControlKey}
                onResetAllControls={handleQuickResetAll}
                onCopyBakedDemo={handleCopyBakedDemo}
                onCloseControls={() => setShowControls(false)}
                onSelectStageTheme={setStageThemeSelect}
                onChangePreviewTheme={setPreviewTheme}
              />

              <QuickPreviewBottomBar
                component={component}
                demoSource={demoSourceForControls}
                controlOverrides={controlOverrides}
                cliSlug={cliSlug}
                resolvedTags={resolvedTags}
                hasSimilarComponents={similarComponents.length > 0}
                onOpenStudio={handleOpenStudio}
                onCopyBakedDemo={handleCopyBakedDemo}
                onScrollToSimilar={handleScrollToSimilar}
                onSelectTag={onSelectTag}
              />
            </div>

            {/* SECOND FOLD: Below-the-fold Similar Components Grid */}
            <QuickPreviewSimilarGrid
              sectionRef={similarSectionRef}
              shouldRenderGrid={shouldRenderSimilarGrid}
              similarComponents={similarComponents}
              variantsByTemplate={variantsByTemplate}
              recentComponentIds={recentComponentIds}
              onSelectTag={onSelectTag}
              onPreview={handleNavigateComponent}
              onOpenStudio={handleOpenSimilarInStudio}
            />
        </div>
      </DialogContent>
    </Dialog>
  );
}
