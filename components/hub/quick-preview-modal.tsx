"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import { toast } from "sonner";
import { ToastCode, ToastDashed } from "@/lib/toast-format";
import {
  useStudioStore,
  PreviewTheme,
  StudioFileName,
  type StudioFiles,
  UserComponent,
  DEFAULT_TEMPLATE_PREVIEWS,
} from "@/lib/store/studio-store";
import { computeLineDiff } from "@/components/studio/version-diff-viewer";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import { compileSandboxHtml } from "@/lib/sandbox/sandbox-compiler";
import {
  parseDemoControls,
  bakeSettingsIntoDemoCode,
  MAX_COLOR_ARRAY_ITEMS,
  type DemoControlDefinition,
  type DemoControlValue,
} from "@/lib/sandbox/demo-controls";
import { ComponentCard } from "@/components/hub/component-card";
import {
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import { cn, formatRelativeTime } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { SandboxStepLoader } from "@/components/ui/sandbox-step-loader";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  ExternalLink,
  Copy,
  Check,
  RotateCcw,
  Sun,
  Moon,
  Eye,
  Code2,
  History,
  SlidersHorizontal,
  ChevronsRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Bookmark,
  Link2,
  MoreVertical,
  Plus,
  Trash2,
  X,
  Pencil,
  Package,
} from "lucide-react";

export interface QuickPreviewModalProps {
  onOpenStudio?: (componentId: string) => void;
  onSelectTag?: (tag: string) => void;
  orderedComponentIds?: string[];
  defaultTab?: "preview" | "code" | "history";
  defaultCodeFile?: StudioFileName;
}

const formatDate = (t?: number | string) => formatRelativeTime(t);

/**
 * Shared shadcn-styled tooltip wrapper so interactive controls never fall back
 * to unstyled native browser `title` popups.
 */
function StudioTooltip({
  label,
  shortcut,
  side = "bottom",
  children,
}: {
  label: React.ReactNode;
  shortcut?: string;
  side?: "top" | "right" | "bottom" | "left";
  children: React.ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        className="flex items-center gap-1.5 font-sans text-xs"
      >
        <span>{label}</span>
        {shortcut && (
          <kbd className="rounded border border-border/80 bg-muted/80 px-1 py-0.5 text-[10px] font-mono leading-none text-muted-foreground">
            {shortcut}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

const stageSlideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 56 : -56,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -56 : 56,
    opacity: 0,
    scale: 0.985,
  }),
};

/**
 * Normalizes checkpoint title/description for minimal timeline display by
 * extracting the version badge and removing duplicate prefixes or summaries.
 */
function formatCheckpointDisplay(
  rawName: string,
  rawDescription: string | undefined,
  fallbackIndex: number
): { versionTag: string; title: string; subtitle: string | null } {
  const trimmedName = (rawName || "").trim();
  const versionMatch = trimmedName.match(/^(v\d+)\s*:\s*/i);
  const versionTag = versionMatch ? versionMatch[1].toLowerCase() : `v${fallbackIndex}`;
  const cleanedTitle = trimmedName.replace(/^(?:v\d+\s*:\s*)+/i, "").trim() || trimmedName;

  const trimmedDesc = (rawDescription || "").trim();
  const isDuplicateDesc =
    !trimmedDesc ||
    trimmedDesc === cleanedTitle ||
    cleanedTitle.startsWith(trimmedDesc) ||
    trimmedDesc.startsWith(cleanedTitle);

  return {
    versionTag,
    title: cleanedTitle,
    subtitle: isDuplicateDesc ? null : trimmedDesc,
  };
}

const HISTORY_DIFF_FILES: readonly StudioFileName[] = [
  "component.tsx",
  "default.tsx",
  "index.css",
];

function getSnapshotFileContent(
  files: Partial<StudioFiles> | undefined,
  fileName: StudioFileName
): string {
  if (!files) return "";
  if (fileName === "default.tsx") {
    return files["default.tsx"] || files["demo.tsx"] || "";
  }
  return files[fileName] || "";
}

/**
 * Computes total and per-file line additions/deletions between a checkpoint
 * and its preceding checkpoint snapshot.
 */
function computeCheckpointDiffStats(
  currFiles: Partial<StudioFiles> | undefined,
  prevFiles: Partial<StudioFiles> | undefined
): {
  totalAdded: number;
  totalRemoved: number;
  fileStats: Array<{ fileName: StudioFileName; added: number; removed: number }>;
} {
  let totalAdded = 0;
  let totalRemoved = 0;
  const fileStats: Array<{ fileName: StudioFileName; added: number; removed: number }> = [];

  for (const fileName of HISTORY_DIFF_FILES) {
    const oldCode = getSnapshotFileContent(prevFiles, fileName);
    const newCode = getSnapshotFileContent(currFiles, fileName);
    if (!oldCode && !newCode) continue;

    const { addedCount, removedCount } = computeLineDiff(oldCode, newCode);
    totalAdded += addedCount;
    totalRemoved += removedCount;
    if (addedCount > 0 || removedCount > 0 || newCode.length > 0) {
      fileStats.push({ fileName, added: addedCount, removed: removedCount });
    }
  }

  return { totalAdded, totalRemoved, fileStats };
}

/**
 * Computes added and removed npm dependencies between a checkpoint and its predecessor.
 */
function computeCheckpointDepChanges(
  currDeps: string[] | undefined,
  prevDeps: string[] | undefined
): { addedDeps: string[]; removedDeps: string[] } {
  const currSet = new Set((currDeps ?? []).filter(Boolean));
  const prevSet = new Set((prevDeps ?? []).filter(Boolean));

  const addedDeps = Array.from(currSet).filter((dep) => !prevSet.has(dep));
  const removedDeps = prevDeps ? Array.from(prevSet).filter((dep) => !currSet.has(dep)) : [];

  return { addedDeps, removedDeps };
}

function normalizeHexForColorInput(value: string): string {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  if (/^#[0-9a-fA-F]{8}$/.test(trimmed)) {
    return trimmed.slice(0, 7);
  }
  return "#6366f1";
}

function formatNumberDisplay(val: number, step?: number): string {
  if (!Number.isFinite(val)) return "0";
  if (Number.isInteger(val) && (!step || Number.isInteger(step))) {
    return String(val);
  }
  const decimals =
    step && !Number.isInteger(step)
      ? Math.min(4, (String(step).split(".")[1] || "").length)
      : 2;
  return Number(val.toFixed(decimals)).toString();
}

function formatOptionLabel(opt: string): string {
  if (!opt) return opt;
  if (opt.toLowerCase() === "auto") return "Auto";
  if (opt.toLowerCase() === "light") return "Light";
  if (opt.toLowerCase() === "dark") return "Dark";
  return opt.charAt(0).toUpperCase() + opt.slice(1);
}

function getUsablePreviewSrc(item?: UserComponent | null): string | undefined {
  if (!item) return undefined;
  const candidate = item.previewImage;
  if (
    candidate &&
    candidate !== "./preview.png" &&
    !candidate.startsWith("./") &&
    candidate !== DEFAULT_TEMPLATE_PREVIEWS["blank"]
  ) {
    return candidate;
  }
  const fallback = DEFAULT_TEMPLATE_PREVIEWS[item.id];
  if (fallback && fallback !== DEFAULT_TEMPLATE_PREVIEWS["blank"]) {
    return fallback;
  }
  return undefined;
}

function getComponentMonogram(name: string): string {
  const parts = name
    .trim()
    .split(/[\s-_]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "UI";
}

// Lightweight module-level LRU cache for compiled sandbox HTML so revisiting
// components via prev/next carousel skips synchronous Sucrase transpilation.
const MAX_COMPILED_HTML_CACHE = 24;
const compiledHtmlCache = new Map<
  string,
  { compiledHtml: string; compileError: string | null }
>();

function getCachedSandboxCompile(
  cacheKey: string,
  componentCode: string,
  demoCode: string,
  cssCode: string,
  dependencies: string[],
  theme: PreviewTheme
): { compiledHtml: string; compileError: string | null } {
  const cached = compiledHtmlCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order
    compiledHtmlCache.delete(cacheKey);
    compiledHtmlCache.set(cacheKey, cached);
    return cached;
  }

  let result: { compiledHtml: string; compileError: string | null };
  try {
    const res = compileSandboxHtml(
      componentCode,
      demoCode,
      cssCode,
      dependencies,
      theme === "dark" ? "dark" : "light",
      theme
    );
    result = { compiledHtml: res.html, compileError: res.error };
  } catch (err) {
    result = {
      compiledHtml: "",
      compileError: err instanceof Error ? err.message : String(err),
    };
  }

  compiledHtmlCache.set(cacheKey, result);
  if (compiledHtmlCache.size > MAX_COMPILED_HTML_CACHE) {
    const oldestKey = compiledHtmlCache.keys().next().value;
    if (oldestKey !== undefined) {
      compiledHtmlCache.delete(oldestKey);
    }
  }
  return result;
}

export function QuickPreviewModal({
  onOpenStudio,
  onSelectTag,
  orderedComponentIds,
  defaultTab = "preview",
  defaultCodeFile = "component.tsx",
}: QuickPreviewModalProps) {
  const {
    quickPreviewComponentId,
    setQuickPreviewComponentId,
    userComponents,
    variantsByTemplate,
    activeVariantByTemplate,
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
      activeVariantByTemplate: s.activeVariantByTemplate,
      recentComponentIds: s.recentComponentIds,
      loadComponent: s.loadComponent,
      ensureComponentFilesLoaded: s.ensureComponentFilesLoaded,
      previewTheme: s.previewTheme,
    }))
  );

  const [activeTab, setActiveTab] = useState<"preview" | "code" | "history">(defaultTab);
  const [selectedCodeFile, setSelectedCodeFile] = useState<StudioFileName>(defaultCodeFile);
  const [previewTheme, setPreviewTheme] = useState<PreviewTheme>(globalPreviewTheme || "dark");
  const [stageThemeSelect, setStageThemeSelect] = useState<"auto" | "dark" | "light">("auto");
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [copiedCli, setCopiedCli] = useState<boolean>(false);
  const [copiedFloatingCode, setCopiedFloatingCode] = useState<boolean>(false);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const [isPreviewSlow, setIsPreviewSlow] = useState<boolean>(false);
  const [previewHydrationStage, setPreviewHydrationStage] = useState<
    "compiling" | "hydrating-deps" | "mounting"
  >("compiling");
  const [showControls, setShowControls] = useState<boolean>(false);
  const [controlOverrides, setControlOverrides] = useState<Record<string, DemoControlValue>>({});
  const [isHeaderScrolled, setIsHeaderScrolled] = useState<boolean>(false);
  const [hasVisitedPreview, setHasVisitedPreview] = useState<boolean>(
    defaultTab === "preview"
  );
  const [shouldRenderSimilarGrid, setShouldRenderSimilarGrid] = useState<boolean>(false);
  const [selectedHistoryVariantId, setSelectedHistoryVariantId] = useState<string>("all");
  const [expandedCheckpointId, setExpandedCheckpointId] = useState<string | null>(null);
  const [copiedCheckpointId, setCopiedCheckpointId] = useState<string | null>(null);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const prefersReducedMotion = useReducedMotion();

  const quickIframeRef = useRef<HTMLIFrameElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const similarSectionRef = useRef<HTMLDivElement | null>(null);
  const controlOverridesRef = useRef<Record<string, DemoControlValue>>({});
  controlOverridesRef.current = controlOverrides;
  const previewThemeRef = useRef<PreviewTheme>(previewTheme);
  previewThemeRef.current = previewTheme;
  const copyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const cliTimerRef = useRef<NodeJS.Timeout | null>(null);
  const floatingCopyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const checkpointCopyTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (cliTimerRef.current) clearTimeout(cliTimerRef.current);
      if (floatingCopyTimerRef.current) clearTimeout(floatingCopyTimerRef.current);
      if (checkpointCopyTimerRef.current) clearTimeout(checkpointCopyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setActiveTab(defaultTab);
    if (defaultTab === "preview") {
      setHasVisitedPreview(true);
    }
  }, [defaultTab]);

  useEffect(() => {
    if (activeTab === "preview") {
      setHasVisitedPreview(true);
    }
  }, [activeTab]);

  useEffect(() => {
    setSelectedCodeFile(defaultCodeFile);
  }, [defaultCodeFile]);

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
        (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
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
      return { prevComponent: null as UserComponent | null, nextComponent: null as UserComponent | null };
    }
    const idx = allBrowsableComponents.findIndex((item) => item.id === component.id);
    if (idx === -1) {
      return {
        prevComponent: null as UserComponent | null,
        nextComponent: allBrowsableComponents[0] || null,
      };
    }
    return {
      prevComponent: idx > 0 ? allBrowsableComponents[idx - 1] : null,
      nextComponent:
        idx < allBrowsableComponents.length - 1 ? allBrowsableComponents[idx + 1] : null,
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
    const allItems = allBrowsableComponents.filter((item) => item.id !== component.id);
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
      const dir: 1 | -1 = directionHint ?? (nextId === prevComponent?.id ? -1 : 1);
      setNavDirection(dir);
      setExpandedCheckpointId(null);
      setSelectedHistoryVariantId("all");
      setQuickPreviewComponentId(nextId);
      setIsHeaderScrolled(false);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [prevComponent?.id, setQuickPreviewComponentId]
  );

  // Idle prefetch adjacent prev/next component source files so carousel switching has zero network wait
  useEffect(() => {
    if (!quickPreviewComponentId || isWaitingForFiles) return;
    const targets: string[] = [];
    if (
      nextComponent &&
      (nextComponent.filesLoaded === false || !nextComponent.files?.["component.tsx"]?.trim())
    ) {
      targets.push(nextComponent.id);
    }
    if (
      prevComponent &&
      (prevComponent.filesLoaded === false || !prevComponent.files?.["component.tsx"]?.trim())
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

  // Keyboard carousel navigation (ArrowLeft / ArrowRight) when not typing inside inputs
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
  }, [quickPreviewComponentId, prevComponent, nextComponent, handleNavigateComponent]);

  const handleOpenStudio = useCallback(() => {
    if (!component) return;
    loadComponent(component.id);
    setQuickPreviewComponentId(null);
    if (onOpenStudio) {
      onOpenStudio(component.id);
    }
  }, [component, loadComponent, setQuickPreviewComponentId, onOpenStudio]);

  const handleOpenSimilarInStudio = useCallback(
    (targetId: string) => {
      loadComponent(targetId);
      setQuickPreviewComponentId(null);
      if (onOpenStudio) {
        onOpenStudio(targetId);
      }
    },
    [loadComponent, setQuickPreviewComponentId, onOpenStudio]
  );

  const handleScrollToSimilar = useCallback(() => {
    setShouldRenderSimilarGrid(true);
    if (similarSectionRef.current) {
      similarSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, []);

  const copyText = async (text: string): Promise<boolean> => {
    try {
      if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback or ignore
    }
    return false;
  };

  const resolveComponentFile = (fileKey: StudioFileName): string => {
    if (!component?.files) return "";
    if (fileKey === "default.tsx" || fileKey === "demo.tsx") {
      return (
        component.files["default.tsx"] ?? component.files["demo.tsx"] ?? ""
      );
    }
    return component.files[fileKey] || "";
  };

  const handleCopyCode = async () => {
    if (!component) return;
    const code = resolveComponentFile(selectedCodeFile);
    await copyText(code);
    setCopiedCode(true);
    toast.success(
      <>
        Copied <ToastCode>{selectedCodeFile}</ToastCode> to clipboard.
      </>
    );
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedCode(false), 2000);
  };

  const cliSlug =
    component && "repoSlug" in component && component.repoSlug
      ? component.repoSlug
      : component?.id || "";

  const handleCopyCli = async () => {
    if (!component) return;
    const cli = `npx shadcn@latest add ${cliSlug}`;
    await copyText(cli);
    setCopiedCli(true);
    toast.success(
      <>
        Copied <ToastCode>shadcn CLI</ToastCode> command.
      </>
    );
    if (cliTimerRef.current) clearTimeout(cliTimerRef.current);
    cliTimerRef.current = setTimeout(() => setCopiedCli(false), 2000);
  };

  const demoSourceForControls = useMemo(() => {
    if (!component?.files) return "";
    return component.files["default.tsx"] || component.files["demo.tsx"] || "";
  }, [component]);

  const parsedDemoControls = useMemo(() => {
    if (!component?.files) {
      return parseDemoControls("");
    }
    return parseDemoControls(demoSourceForControls, component.files["component.tsx"]);
  }, [component, demoSourceForControls]);

  const hasNativeThemeControl = useMemo(() => {
    return parsedDemoControls.controls.some(
      (c) => c.key.toLowerCase() === "theme"
    );
  }, [parsedDemoControls.controls]);

  useEffect(() => {
    setControlOverrides({});
    controlOverridesRef.current = {};
    setStageThemeSelect("auto");
    setShowControls(false);
    setIsHeaderScrolled(false);
    setShouldRenderSimilarGrid(false);
  }, [component?.id]);

  const effectiveControlValues = useMemo(() => {
    return {
      ...parsedDemoControls.defaultValues,
      ...controlOverrides,
    };
  }, [parsedDemoControls.defaultValues, controlOverrides]);

  const pushQuickDemoProps = (nextOverrides: Record<string, DemoControlValue>) => {
    if (quickIframeRef.current?.contentWindow) {
      quickIframeRef.current.contentWindow.postMessage(
        { type: "SET_DEMO_PROPS", props: nextOverrides },
        "*"
      );
    }
  };

  const handleQuickControlChange = (key: string, value: DemoControlValue) => {
    if (key.toLowerCase() === "theme" && typeof value === "string") {
      if (value === "light" || value === "dark") {
        setPreviewTheme(value);
      } else if (value === "auto") {
        setPreviewTheme("dark");
      }
    }
    setControlOverrides((prev) => {
      const next = { ...prev };
      if (JSON.stringify(parsedDemoControls.defaultValues[key]) === JSON.stringify(value)) {
        delete next[key];
      } else {
        next[key] = value;
      }
      controlOverridesRef.current = next;
      pushQuickDemoProps(next);
      return next;
    });
  };

  const handleQuickResetAll = () => {
    setControlOverrides({});
    controlOverridesRef.current = {};
    setStageThemeSelect("auto");
    setPreviewTheme("dark");
    if (quickIframeRef.current?.contentWindow) {
      quickIframeRef.current.contentWindow.postMessage({ type: "RESET_DEMO_PROPS" }, "*");
    }
  };

  const handleFloatingCopyPrimary = async () => {
    if (!component) return;
    const compCode = resolveComponentFile("component.tsx");
    const hasTuned = Object.keys(controlOverrides).length > 0;
    const payload =
      hasTuned && demoSourceForControls
        ? bakeSettingsIntoDemoCode(demoSourceForControls, controlOverrides)
        : compCode || demoSourceForControls;
    await copyText(payload);
    setCopiedFloatingCode(true);
    toast.success(
      hasTuned ? (
        <>
          Copied tuned component code with <ToastDashed>active props</ToastDashed>.
        </>
      ) : (
        <>Copied component code to clipboard.</>
      )
    );
    if (floatingCopyTimerRef.current) clearTimeout(floatingCopyTimerRef.current);
    floatingCopyTimerRef.current = setTimeout(() => setCopiedFloatingCode(false), 2000);
  };

  const handleCopyBakedDemo = async () => {
    const baked = bakeSettingsIntoDemoCode(demoSourceForControls, controlOverrides);
    await copyText(baked);
    setCopiedFloatingCode(true);
    toast.success(
      <>
        Copied <ToastCode>default.tsx</ToastCode> with settings controls.
      </>
    );
    if (floatingCopyTimerRef.current) clearTimeout(floatingCopyTimerRef.current);
    floatingCopyTimerRef.current = setTimeout(() => setCopiedFloatingCode(false), 2000);
  };

  const { compiledHtml, compileError } = useMemo(() => {
    if (!component || isWaitingForFiles) {
      return { compiledHtml: "", compileError: null };
    }
    const compCode = component.files?.["component.tsx"] || "";
    const cssCode = component.files?.["index.css"] || "";
    const deps = component.dependencies || [];
    const theme = previewThemeRef.current;
    const cacheKey = `${component.id}|${component.updatedAt || 0}|${theme}|${deps.join(",")}|${compCode.length}:${demoSourceForControls.length}:${cssCode.length}|${compCode}\0${demoSourceForControls}\0${cssCode}`;

    return getCachedSandboxCompile(
      cacheKey,
      compCode,
      demoSourceForControls,
      cssCode,
      deps,
      theme
    );
  }, [component, demoSourceForControls, isWaitingForFiles]);

  useEffect(() => {
    if (!quickIframeRef.current?.contentWindow) return;
    quickIframeRef.current.contentWindow.postMessage(
      { type: "SET_PREVIEW_THEME", theme: previewTheme },
      "*"
    );
    quickIframeRef.current.contentWindow.postMessage(
      { type: "SET_CANVAS_BG", canvasBg: previewTheme === "dark" ? "dark" : "light" },
      "*"
    );
  }, [previewTheme]);

  const activeCodeContent = resolveComponentFile(selectedCodeFile);
  const codeLines = useMemo(() => {
    return activeCodeContent.split("\n");
  }, [activeCodeContent]);

  const componentVariants = useMemo(() => {
    if (!component) return [];
    return variantsByTemplate?.[component.id] || [];
  }, [component, variantsByTemplate]);

  const totalCheckpoints = useMemo(() => {
    return componentVariants.reduce(
      (acc, v) => acc + (v.checkpoints?.length || 0),
      0
    );
  }, [componentVariants]);

  const isOpen = Boolean(quickPreviewComponentId && component);

  // Defer mounting the below-the-fold Similar Components grid until the user scrolls near it,
  // avoiding 16 concurrent IndexedDB cache lookups + image decodes during iframe boot.
  useEffect(() => {
    if (!isOpen || shouldRenderSimilarGrid || similarComponents.length === 0) return;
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

  useEffect(() => {
    if (!isOpen) return;
    setIsIframeLoading(true);
    setIsPreviewSlow(false);
    setPreviewHydrationStage("compiling");
    if (isWaitingForFiles) return;
    const slowTimer = setTimeout(() => {
      setIsPreviewSlow(true);
    }, 4500);
    const handleMsg = (e: MessageEvent) => {
      if (quickIframeRef.current && e.source !== quickIframeRef.current.contentWindow) {
        return;
      }
      if (
        e.data?.type === "SANDBOX_STAGE" &&
        (e.data.stage === "hydrating-deps" || e.data.stage === "mounting")
      ) {
        setPreviewHydrationStage(e.data.stage);
      }
      if (e.data?.type === "RENDER_SUCCESS" || e.data?.type === "RUNTIME_ERROR") {
        clearTimeout(slowTimer);
        setIsIframeLoading(false);
        setIsPreviewSlow(false);
        if (e.data?.type === "RENDER_SUCCESS") {
          if (quickIframeRef.current?.contentWindow) {
            quickIframeRef.current.contentWindow.postMessage(
              { type: "SET_PREVIEW_THEME", theme: previewThemeRef.current },
              "*"
            );
            quickIframeRef.current.contentWindow.postMessage(
              {
                type: "SET_CANVAS_BG",
                canvasBg: previewThemeRef.current === "dark" ? "dark" : "light",
              },
              "*"
            );
          }
          if (Object.keys(controlOverridesRef.current).length > 0) {
            pushQuickDemoProps(controlOverridesRef.current);
          }
        }
      }
    };
    window.addEventListener("message", handleMsg);
    return () => {
      window.removeEventListener("message", handleMsg);
      clearTimeout(slowTimer);
    };
  }, [isOpen, component?.id, reloadKey, isWaitingForFiles]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setQuickPreviewComponentId(null);
    }
  };

  if (!isOpen || !component) {
    return null;
  }

  const isSaved = Boolean(savedIds[component.id]);
  const hasInteractiveControls =
    parsedDemoControls.status === "active" && parsedDemoControls.controls.length > 0;
  const prevPreviewSrc = getUsablePreviewSrc(prevComponent);
  const nextPreviewSrc = getUsablePreviewSrc(nextComponent);

  const handleToggleSave = () => {
    const nextSaved = !isSaved;
    setSavedIds((prev) => ({ ...prev, [component.id]: nextSaved }));
    toast.success(
      nextSaved ? (
        <>
          Saved <ToastCode>{component.name}</ToastCode> to bookmarks.
        </>
      ) : (
        <>
          Removed <ToastCode>{component.name}</ToastCode> from saved.
        </>
      )
    );
  };

  const handleToggleTheme = () => {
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
  };

  const renderFloatingControlRow = (ctrl: DemoControlDefinition) => {
    const currentValue =
      ctrl.key in effectiveControlValues
        ? effectiveControlValues[ctrl.key]
        : ctrl.defaultValue;

    if (ctrl.type === "boolean") {
      return (
        <div
          key={ctrl.key}
          className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/35 px-3 py-2.5 transition-colors hover:bg-muted/55"
        >
          <span className="text-xs font-medium text-foreground truncate">
            {ctrl.label}
          </span>
          <Switch
            checked={Boolean(currentValue)}
            onCheckedChange={(checked) =>
              handleQuickControlChange(ctrl.key, checked)
            }
            aria-label={ctrl.label}
          />
        </div>
      );
    }

    if (ctrl.type === "number") {
      const numVal =
        typeof currentValue === "number"
          ? currentValue
          : Number(ctrl.defaultValue) || 0;
      const min = Math.min(ctrl.min ?? 0, numVal);
      const max = Math.max(ctrl.max ?? 100, numVal);
      const step = ctrl.step ?? 1;
      const ratio =
        max > min
          ? Math.max(0, Math.min(100, ((numVal - min) / (max - min)) * 100))
          : 0;

      return (
        <div
          key={ctrl.key}
          className="relative h-9 rounded-md border border-border bg-muted/35 overflow-hidden flex items-center justify-between gap-2 px-3 select-none transition-colors hover:bg-muted/55"
        >
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-foreground/[0.08] border-r border-border/60 pointer-events-none transition-[width] duration-75"
            style={{ width: `${ratio}%` }}
          />
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={numVal}
            aria-label={`${ctrl.label} slider`}
            onChange={(e) => {
              const nextNum = Number(e.target.value);
              if (Number.isFinite(nextNum)) {
                handleQuickControlChange(ctrl.key, nextNum);
              }
            }}
            className="absolute inset-y-0 left-0 w-[65%] opacity-0 cursor-ew-resize z-10"
          />
          <span className="relative z-0 text-xs font-medium text-foreground truncate pointer-events-none">
            {ctrl.label}
          </span>
          <input
            type="number"
            value={formatNumberDisplay(numVal, step)}
            step={step}
            aria-label={ctrl.label}
            onChange={(e) => {
              const parsedNum = Number(e.target.value);
              if (Number.isFinite(parsedNum)) {
                handleQuickControlChange(ctrl.key, parsedNum);
              }
            }}
            className="relative z-20 w-20 bg-transparent text-right font-sans text-xs font-medium text-foreground tabular-nums focus:outline-none focus:ring-1 focus:ring-ring rounded-md px-1"
          />
        </div>
      );
    }

    if (ctrl.type === "select" && ctrl.options) {
      const selected =
        typeof currentValue === "string"
          ? currentValue
          : String(ctrl.defaultValue || ctrl.options[0] || "");
      return (
        <div
          key={ctrl.key}
          className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/35 px-3 py-1.5 transition-colors hover:bg-muted/55"
        >
          <span className="text-xs font-medium text-foreground truncate">
            {ctrl.label}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 rounded-md text-xs font-semibold text-foreground hover:bg-muted gap-1"
              >
                <span>{formatOptionLabel(selected)}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-36 rounded-md border-border bg-popover text-popover-foreground font-sans"
            >
              {ctrl.options.map((opt) => (
                <DropdownMenuItem
                  key={opt}
                  onClick={() => handleQuickControlChange(ctrl.key, opt)}
                  className="flex items-center justify-between rounded-md text-xs cursor-pointer"
                >
                  <span>{formatOptionLabel(opt)}</span>
                  {selected === opt && (
                    <Check className="size-3.5 text-primary" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    }

    if (ctrl.type === "color") {
      const colorStr =
        typeof currentValue === "string"
          ? currentValue
          : String(ctrl.defaultValue || "#6366f1");
      return (
        <div
          key={ctrl.key}
          className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/35 px-3 py-2 transition-colors hover:bg-muted/55"
        >
          <span className="text-xs font-medium text-foreground truncate">
            {ctrl.label}
          </span>
          <div className="flex items-center gap-1.5">
            <label
              className="relative flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border overflow-hidden"
              style={{ backgroundColor: colorStr }}
              title={`Pick color for ${ctrl.label}`}
            >
              <input
                type="color"
                value={normalizeHexForColorInput(colorStr)}
                onChange={(e) =>
                  handleQuickControlChange(ctrl.key, e.target.value)
                }
                aria-label={`${ctrl.label} color picker`}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
            </label>
            <input
              type="text"
              value={colorStr}
              onChange={(e) =>
                handleQuickControlChange(ctrl.key, e.target.value)
              }
              aria-label={`${ctrl.label} color value`}
              className="w-20 bg-transparent text-right font-mono text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring rounded-md px-1"
            />
          </div>
        </div>
      );
    }

    if (ctrl.type === "color-array") {
      const palette = Array.isArray(currentValue)
        ? currentValue
        : Array.isArray(ctrl.defaultValue)
        ? ctrl.defaultValue
        : [];
      return (
        <div
          key={ctrl.key}
          className="rounded-md border border-border bg-muted/35 px-3 py-2 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground truncate">
              {ctrl.label}
            </span>
            {palette.length < MAX_COLOR_ARRAY_ITEMS && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleQuickControlChange(ctrl.key, [...palette, "#38bdf8"])
                }
                className="h-5 px-1.5 rounded-md text-[10px] gap-0.5"
              >
                <Plus className="size-2.5" />
                <span>Add</span>
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {palette.map((swatch, idx) => (
              <div
                key={`${ctrl.key}-${idx}`}
                className="flex items-center gap-1 rounded-md bg-background border border-border pl-1 pr-1 py-0.5"
              >
                <label
                  className="relative block size-4 rounded-md cursor-pointer"
                  style={{ backgroundColor: swatch }}
                >
                  <input
                    type="color"
                    value={normalizeHexForColorInput(swatch)}
                    onChange={(e) => {
                      const next = [...palette];
                      next[idx] = e.target.value;
                      handleQuickControlChange(ctrl.key, next);
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </label>
                {palette.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      const next = palette.filter((_, i) => i !== idx);
                      handleQuickControlChange(ctrl.key, next);
                    }}
                    className="size-4 rounded-md text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-2.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (ctrl.type === "textarea") {
      return (
        <div
          key={ctrl.key}
          className="rounded-md border border-border bg-muted/35 px-3 py-2 space-y-1.5"
        >
          <span className="block text-xs font-medium text-foreground truncate">
            {ctrl.label}
          </span>
          <Textarea
            value={
              typeof currentValue === "string"
                ? currentValue
                : String(ctrl.defaultValue ?? "")
            }
            onChange={(e) => handleQuickControlChange(ctrl.key, e.target.value)}
            aria-label={ctrl.label}
            rows={2}
            className="min-h-[48px] bg-background border-border text-xs text-foreground rounded-md font-sans resize-y"
          />
        </div>
      );
    }

    if (ctrl.type === "string-array") {
      const list = Array.isArray(currentValue)
        ? currentValue
        : Array.isArray(ctrl.defaultValue)
        ? ctrl.defaultValue
        : [];
      return (
        <div
          key={ctrl.key}
          className="rounded-md border border-border bg-muted/35 px-3 py-2 space-y-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground truncate">
              {ctrl.label}
            </span>
            {list.length < 10 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleQuickControlChange(ctrl.key, [...list, "Item"])
                }
                className="h-5 px-1.5 rounded-md text-[10px] gap-0.5"
              >
                <Plus className="size-2.5" />
                <span>Add</span>
              </Button>
            )}
          </div>
          <div className="space-y-1">
            {list.map((item, idx) => (
              <div key={`${ctrl.key}-${idx}`} className="flex items-center gap-1">
                <Input
                  type="text"
                  value={item}
                  onChange={(e) => {
                    const next = [...list];
                    next[idx] = e.target.value;
                    handleQuickControlChange(ctrl.key, next);
                  }}
                  className="h-6 flex-1 px-2 text-xs bg-background border-border text-foreground rounded-md font-sans"
                />
                {list.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      const next = list.filter((_, i) => i !== idx);
                      handleQuickControlChange(ctrl.key, next);
                    }}
                    className="size-6 rounded-md text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div
        key={ctrl.key}
        className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/35 px-3 py-2 transition-colors hover:bg-muted/55"
      >
        <span className="text-xs font-medium text-foreground truncate shrink-0">
          {ctrl.label}
        </span>
        <input
          type="text"
          value={
            typeof currentValue === "string"
              ? currentValue
              : String(ctrl.defaultValue ?? "")
          }
          onChange={(e) => handleQuickControlChange(ctrl.key, e.target.value)}
          aria-label={ctrl.label}
          className="w-32 bg-transparent text-right text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-ring rounded-md px-1.5 py-0.5"
        />
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        hideCloseButton
        overlayClassName="bg-background/90 data-[state=open]:duration-[var(--duration-fast)] data-[state=closed]:duration-[var(--duration-quick)] data-[state=open]:ease-[var(--ease-smooth-out)] data-[state=closed]:ease-[var(--ease-smooth-out)]"
        className="w-screen h-dvh max-w-none max-h-none rounded-none border-0 bg-background p-0 gap-0 shadow-none overflow-hidden flex flex-col font-sans data-[state=open]:zoom-in-100 data-[state=closed]:zoom-out-100 data-[state=open]:slide-in-from-top-1/2 data-[state=closed]:slide-out-to-top-1/2 data-[state=open]:duration-[var(--duration-fast)] data-[state=closed]:duration-[var(--duration-quick)] data-[state=open]:ease-[var(--ease-smooth-out)] data-[state=closed]:ease-[var(--ease-smooth-out)]"
      >
        <TooltipProvider delayDuration={250}>
          <Tabs
          value={activeTab}
          onValueChange={(val) =>
            setActiveTab(val as "preview" | "code" | "history")
          }
          className="flex-1 min-h-0 flex flex-col w-full"
        >
          {/* Single Scrollable Full-Viewport Lightbox Container */}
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
            {/* 1. STICKY TOP BAR (Matches StudioHeader h-12 & shadcn token rhythm; opaque surface avoids GPU blur over iframe) */}
            <DialogHeader
              className={cn(
                "sticky top-0 z-40 h-12 w-full px-3 sm:px-4 pr-3 sm:pr-4 flex flex-row items-center justify-between gap-3 shrink-0 transition-[background-color,border-color] duration-150",
                isHeaderScrolled
                  ? "bg-background/98 border-b border-border"
                  : "bg-background border-b border-transparent"
              )}
            >
              <div className="sr-only">
                <Badge variant="eyebrow" className="rounded-sm">
                  21ST QUICK PREVIEW
                </Badge>
                <DialogDescription>
                  {`Updated ${formatRelativeTime(component.updatedAt)}`}
                </DialogDescription>
              </div>

              {/* Top-Left: Subtle Monogram + Component Title + Type Badge */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="size-7 rounded-md border border-border bg-card text-foreground flex items-center justify-center text-[11px] font-semibold tracking-tight shrink-0 select-none">
                  {getComponentMonogram(component.name)}
                </div>
                <DialogTitle className="font-sans font-semibold text-sm tracking-tight text-foreground truncate min-w-0">
                  {component.name}
                </DialogTitle>
                <Badge
                  variant="secondary"
                  className="hidden sm:inline-flex rounded-md font-sans text-[10px] h-5 px-1.5 shrink-0"
                >
                  {resolvedType}
                </Badge>
              </div>

              {/* Top-Center: Official shadcn TabsList Switcher */}
              <div className="hidden md:flex items-center justify-center shrink-0">
                <TabsList className="h-8 rounded-md border border-border bg-muted/60 p-0.5">
                  <TabsTrigger
                    value="preview"
                    className="h-7 px-2.5 text-xs gap-1.5"
                  >
                    <Eye className="size-3.5" />
                    <span>Preview</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="code"
                    className="h-7 px-2.5 text-xs gap-1.5"
                  >
                    <Code2 className="size-3.5" />
                    <span>Code</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="history"
                    className="h-7 px-2.5 text-xs gap-1.5"
                  >
                    <History className="size-3.5" />
                    <span>History</span>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Top-Right: Official Studio Icon Strip with Separator */}
              <div className="flex items-center justify-end gap-1 shrink-0 flex-1">
                <StudioTooltip label="Open in new tab">
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  >
                    <a
                      href={`/preview/${encodeURIComponent(component.id)}?theme=${previewTheme}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open preview in new tab"
                    >
                      <ExternalLink className="size-3.5" />
                      <span className="sr-only">Open in new tab</span>
                    </a>
                  </Button>
                </StudioTooltip>

                <StudioTooltip label="Copy npx shadcn CLI command">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    onClick={handleCopyCli}
                    aria-label="Copy CLI link"
                  >
                    {copiedCli ? (
                      <Check className="size-3.5 text-emerald-500" />
                    ) : (
                      <Link2 className="size-3.5" />
                    )}
                    <span className="sr-only">Copy CLI link</span>
                  </Button>
                </StudioTooltip>

                <StudioTooltip
                  label={
                    previewTheme === "dark"
                      ? "Switch preview to Light Mode"
                      : "Switch preview to Dark Mode"
                  }
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    onClick={handleToggleTheme}
                    aria-label={previewTheme === "dark" ? "Light Mode" : "Dark Mode"}
                  >
                    {previewTheme === "dark" ? (
                      <Sun className="size-3.5" />
                    ) : (
                      <Moon className="size-3.5" />
                    )}
                    <span className="sr-only">
                      {previewTheme === "dark" ? "Light Mode" : "Dark Mode"}
                    </span>
                  </Button>
                </StudioTooltip>

                <StudioTooltip label="Reset Preview">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    onClick={() => {
                      setReloadKey((k) => k + 1);
                      setIsIframeLoading(true);
                    }}
                    aria-label="Reset Preview"
                  >
                    <RotateCcw className="size-3.5" />
                    <span className="sr-only">Reset Preview</span>
                  </Button>
                </StudioTooltip>

                {activeTab === "preview" && (
                  <StudioTooltip label={showControls ? "Hide Controls" : "Show Controls"}>
                    <Button
                      variant={showControls ? "secondary" : "ghost"}
                      size="icon"
                      className={cn(
                        "studio-icon-btn relative size-8 rounded-md",
                        showControls
                          ? "border border-border text-foreground"
                          : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                      )}
                      onClick={() => setShowControls((v) => !v)}
                      aria-label={showControls ? "Hide Controls" : "Show Controls"}
                      aria-pressed={showControls}
                    >
                      <SlidersHorizontal className="size-3.5" />
                      {hasInteractiveControls && !showControls && (
                        <Badge
                          variant="secondary"
                          className="pointer-events-none absolute -top-1 -right-1 h-3.5 min-w-3.5 rounded-sm px-1 py-0 text-[9px] font-sans font-semibold tabular-nums bg-primary text-primary-foreground"
                        >
                          {parsedDemoControls.controls.length}
                        </Badge>
                      )}
                    </Button>
                  </StudioTooltip>
                )}

                <Separator orientation="vertical" className="h-4 mx-0.5" />

                <DropdownMenu>
                  <StudioTooltip label="More options">
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                        aria-label="More options"
                      >
                        <MoreVertical className="size-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                  </StudioTooltip>
                  <DropdownMenuContent
                    align="end"
                    className="w-52 rounded-md border-border bg-popover text-popover-foreground font-sans"
                  >
                    <DropdownMenuItem
                      onClick={() => {
                        useStudioStore
                          .getState()
                          .setEditComponentDialogOpen(true, component.id);
                      }}
                      className="rounded-md text-xs cursor-pointer gap-2"
                    >
                      <Pencil className="size-3.5 text-muted-foreground" />
                      <span>Edit component details</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={handleOpenStudio}
                      className="rounded-md text-xs cursor-pointer gap-2"
                    >
                      <ExternalLink className="size-3.5 text-muted-foreground" />
                      <span>Open in Studio</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setActiveTab("preview")}
                      className="rounded-md text-xs cursor-pointer gap-2"
                    >
                      <Eye className="size-3.5 text-muted-foreground" />
                      <span>Preview</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setActiveTab("code")}
                      className="rounded-md text-xs cursor-pointer gap-2"
                    >
                      <Code2 className="size-3.5 text-muted-foreground" />
                      <span>Inspect source code</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setActiveTab("history")}
                      className="rounded-md text-xs cursor-pointer gap-2"
                    >
                      <History className="size-3.5 text-muted-foreground" />
                      <span>Version history</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <StudioTooltip label="Close" shortcut="Esc">
                  <DialogClose asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setQuickPreviewComponentId(null)}
                      className="studio-icon-btn size-8 rounded-md border-border/80 bg-card/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label="Close preview"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </DialogClose>
                </StudioTooltip>
              </div>
            </DialogHeader>

            {/* 2. FIRST FOLD: Centered Hero Preview Stage + Flanking Carousel Peeks + Bottom Action Bar */}
            <div className="min-h-[calc(100dvh-3rem)] w-full flex flex-col items-center justify-between pt-1 pb-3.5 relative">
              {/* Center Stage Row with Flanking Carousel Navigation & Adjacent Peeking Cards */}
              <div className="relative w-full flex-1 min-h-0 flex items-center justify-center overflow-x-hidden px-3 sm:px-5 lg:px-14 xl:px-20 2xl:px-24 py-1">
                {/* Left Peeking Adjacent Component Card (lg+ screens, matching ComponentCard rounded-xl inset framing) */}
                {prevComponent && (
                  <StudioTooltip label={`Previous: ${prevComponent.name}`} shortcut="←" side="right">
                    <Button
                      variant="ghost"
                      onClick={() => handleNavigateComponent(prevComponent.id, -1)}
                      aria-label={`Preview previous component: ${prevComponent.name}`}
                      className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 h-[clamp(420px,calc(100dvh-12.5rem),800px)] w-[48px] xl:w-[64px] 2xl:w-[80px] p-1.5 pl-0 rounded-none rounded-r-xl border border-l-0 border-border bg-card hover:bg-card overflow-hidden opacity-75 hover:opacity-100 hover:translate-x-1 transition-[transform,opacity] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] items-stretch justify-stretch"
                    >
                    <div className="w-full h-full rounded-r-lg border border-l-0 border-border/60 bg-background overflow-hidden flex items-center justify-center">
                      {prevPreviewSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prevPreviewSrc}
                          alt={prevComponent.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-right outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 pointer-events-none select-none"
                        />
                      ) : (
                        <span className="text-[11px] font-medium text-muted-foreground truncate px-1">
                          {getComponentMonogram(prevComponent.name)}
                        </span>
                      )}
                    </div>
                    </Button>
                  </StudioTooltip>
                )}

                {/* Left Carousel Chevron */}
                <div className="hidden md:flex items-center justify-center w-8 lg:w-10 shrink-0 mr-1.5 lg:mr-2.5">
                  {prevComponent && (
                    <StudioTooltip label={`Previous: ${prevComponent.name}`} shortcut="←" side="right">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleNavigateComponent(prevComponent.id, -1)}
                        aria-label={`Previous component: ${prevComponent.name}`}
                        className="studio-icon-btn size-8 rounded-md border-border/80 bg-card/80 text-muted-foreground hover:text-foreground hover:bg-muted"
                      >
                        <ChevronLeft className="size-4" />
                      </Button>
                    </StudioTooltip>
                  )}
                </div>

                {/* Dominant Center Stage Frame (Expansive viewport-adaptive footprint matching ComponentCard rounded-xl) */}
                <div className="relative w-full max-w-[1280px] h-[clamp(460px,calc(100dvh-9.75rem),860px)] min-w-0">
                  <AnimatePresence mode="popLayout" initial={false} custom={navDirection}>
                    <motion.div
                      key={component.id}
                      custom={navDirection}
                      variants={prefersReducedMotion ? undefined : stageSlideVariants}
                      initial={prefersReducedMotion ? false : "enter"}
                      animate="center"
                      exit={prefersReducedMotion ? undefined : "exit"}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              x: { type: "spring", stiffness: 360, damping: 32, mass: 0.8 },
                              opacity: { duration: 0.18 },
                              scale: { duration: 0.22 },
                            }
                      }
                      className="w-full h-full flex flex-col min-w-0 [contain:layout_style]"
                    >
                  {/* PREVIEW STAGE (forceMount keeps live iframe warm when toggling Preview <-> Code <-> History) */}
                  <TabsContent
                    value="preview"
                    forceMount
                    className="w-full h-full flex flex-col gap-2 m-0 min-h-0 data-[state=inactive]:hidden"
                  >
                    {compileError && (
                      <div
                        role="alert"
                        className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive font-sans flex items-center justify-between gap-2 shrink-0"
                      >
                        <span className="truncate">
                          Preview compilation error: {compileError}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-md gap-1.5 font-sans h-7 text-xs shrink-0"
                          onClick={() => {
                            setReloadKey((k) => k + 1);
                            setIsIframeLoading(true);
                          }}
                        >
                          <RotateCcw className="size-3.5" />
                          <span>Retry Preview</span>
                        </Button>
                      </div>
                    )}

                    <div className="w-full flex-1 min-h-0 flex flex-col lg:flex-row items-stretch rounded-xl border border-border bg-card overflow-hidden">
                      {/* Live Interactive Sandbox Iframe */}
                      <div className="relative flex-1 min-w-0 h-full overflow-hidden bg-background">
                        {isIframeLoading && !compileError && (
                          <div
                            aria-busy="true"
                            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/90 backdrop-blur-xs select-none pointer-events-none p-6"
                          >
                            <SandboxStepLoader
                              activeStep={
                                previewHydrationStage === "compiling"
                                  ? 0
                                  : previewHydrationStage === "hydrating-deps"
                                    ? 1
                                    : 2
                              }
                              variant="minimal"
                              size="md"
                            />
                            {isPreviewSlow && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="pointer-events-auto h-7 rounded-md font-sans text-xs gap-1.5"
                                onClick={() => {
                                  setReloadKey((k) => k + 1);
                                  setIsIframeLoading(true);
                                  setIsPreviewSlow(false);
                                }}
                              >
                                <RotateCcw className="size-3" />
                                <span>Retry Preview</span>
                              </Button>
                            )}
                          </div>
                        )}

                        {hasVisitedPreview && !isWaitingForFiles && (
                          <iframe
                            ref={quickIframeRef}
                            key={`${component.id}-${reloadKey}`}
                            title={`${component.name} Preview`}
                            srcDoc={compiledHtml}
                            onLoad={() => {
                              setPreviewHydrationStage((prev) =>
                                prev === "compiling" ? "hydrating-deps" : prev
                              );
                            }}
                            sandbox="allow-scripts allow-modals allow-popups"
                            className="w-full h-full border-0"
                          />
                        )}
                      </div>

                      {/* Optional Side-by-Side Controls Drawer inside the Stage Frame */}
                      {showControls && (
                        <aside
                          aria-label="Component Controls"
                          className="w-full lg:w-72 shrink-0 h-56 lg:h-full border-t lg:border-t-0 lg:border-l border-border bg-card flex flex-col overflow-hidden select-none"
                        >
                          <div className="studio-toolbar-surface flex h-10 shrink-0 items-center justify-between border-b border-border px-3.5">
                            <span className="text-xs font-semibold tracking-tight text-foreground">
                              Controls
                            </span>
                            <StudioTooltip label="Collapse controls" side="left">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setShowControls(false)}
                                aria-label="Collapse controls"
                                className="size-7 rounded-md text-muted-foreground hover:text-foreground"
                              >
                                <ChevronsRight className="size-4" />
                              </Button>
                            </StudioTooltip>
                          </div>

                          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                            {parsedDemoControls.controls.map((ctrl) =>
                              renderFloatingControlRow(ctrl)
                            )}

                            {!hasNativeThemeControl && (
                              <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/35 px-3 py-1.5 transition-colors hover:bg-muted/55">
                                <span className="text-xs font-medium text-foreground truncate">
                                  Theme
                                </span>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 px-2 rounded-md text-xs font-semibold text-foreground hover:bg-muted gap-1"
                                    >
                                      <span>{formatOptionLabel(stageThemeSelect)}</span>
                                      <ChevronDown className="size-3.5 text-muted-foreground" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent
                                    align="end"
                                    className="w-36 rounded-md border-border bg-popover text-popover-foreground font-sans"
                                  >
                                    {(["auto", "dark", "light"] as const).map((opt) => (
                                      <DropdownMenuItem
                                        key={opt}
                                        onClick={() => {
                                          setStageThemeSelect(opt);
                                          setPreviewTheme(opt === "light" ? "light" : "dark");
                                        }}
                                        className="flex items-center justify-between rounded-md text-xs cursor-pointer"
                                      >
                                        <span>{formatOptionLabel(opt)}</span>
                                        {stageThemeSelect === opt && (
                                          <Check className="size-3.5 text-primary" />
                                        )}
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            )}
                          </div>

                          <div className="p-2.5 pt-2 border-t border-border bg-muted/20 mt-auto shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleQuickResetAll}
                              className="w-full h-8 rounded-md text-muted-foreground hover:text-foreground text-xs font-medium gap-1.5"
                            >
                              <RotateCcw className="size-3.5" />
                              <span>Reset all</span>
                            </Button>
                          </div>
                        </aside>
                      )}
                    </div>
                  </TabsContent>

                  {/* CODE STAGE (Identical Centered Stage Frame) */}
                  <TabsContent
                    value="code"
                    className="w-full h-full flex flex-col gap-3 m-0 rounded-xl border border-border bg-card p-4 sm:p-5 overflow-hidden"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                      <Tabs
                        value={selectedCodeFile}
                        onValueChange={(val) =>
                          setSelectedCodeFile(val as StudioFileName)
                        }
                        className="w-auto"
                      >
                        <TabsList className="font-sans h-8 rounded-md border border-border bg-muted/50 p-0.5">
                          <TabsTrigger
                            value="component.tsx"
                            className="rounded-md font-sans text-xs"
                          >
                            component.tsx
                          </TabsTrigger>
                          <TabsTrigger
                            value="default.tsx"
                            className="rounded-md font-sans text-xs"
                          >
                            default.tsx
                          </TabsTrigger>
                          <TabsTrigger
                            value="index.css"
                            className="rounded-md font-sans text-xs"
                          >
                            index.css
                          </TabsTrigger>
                        </TabsList>
                      </Tabs>

                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-md gap-1.5 font-sans text-xs h-8"
                        onClick={handleCopyCode}
                      >
                        {copiedCode ? (
                          <Check className="size-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                        <span>{copiedCode ? "Copied" : "Copy Code"}</span>
                      </Button>
                    </div>

                    <div className="flex items-center justify-between bg-muted/60 px-3 py-2 rounded-md font-mono text-xs border border-border shrink-0">
                      <span className="truncate select-all">{`npx shadcn@latest add ${cliSlug}`}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-md shrink-0 text-muted-foreground hover:text-foreground"
                        aria-label="Copy CLI command"
                        onClick={handleCopyCli}
                      >
                        {copiedCli ? (
                          <Check className="size-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </Button>
                      <span className="sr-only" role="status" aria-live="polite">
                        {copiedCode
                          ? `${selectedCodeFile} copied to clipboard`
                          : copiedCli
                          ? "CLI command copied to clipboard"
                          : ""}
                      </span>
                    </div>

                    <div className="relative flex-1 min-h-0 rounded-lg border border-border bg-muted/30 overflow-hidden">
                      <div className="h-full overflow-auto p-4">
                        <pre className="font-mono text-xs leading-relaxed">
                          <code>
                            {codeLines.map((line: string, idx: number) => (
                              <div key={idx} className="flex">
                                <span className="w-8 shrink-0 select-none pr-3 text-right text-muted-foreground/40 text-[11px] font-mono tabular-nums">
                                  {idx + 1}
                                </span>
                                <span className="font-mono whitespace-pre text-foreground flex-1">
                                  {line || " "}
                                </span>
                              </div>
                            ))}
                          </code>
                        </pre>
                      </div>
                    </div>
                  </TabsContent>

                  {/* HISTORY STAGE (Identical Centered Stage Frame with breathable inner column) */}
                  <TabsContent
                    value="history"
                    className="w-full h-full flex flex-col m-0 rounded-xl border border-border bg-card overflow-y-auto"
                  >
                    {componentVariants.length === 0 ? (
                      <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
                        <div className="w-full rounded-xl border border-dashed border-border bg-muted/20 p-10 flex flex-col items-center justify-center">
                          <History className="size-8 text-muted-foreground/60 mb-2.5" />
                          <h4 className="font-sans font-medium text-sm text-foreground">
                            No History Recorded
                          </h4>
                          <p className="font-sans text-xs text-muted-foreground mt-1 max-w-sm">
                            No checkpoints or variants have been saved for this component yet. Open it in
                            Studio to save version snapshots.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full max-w-3xl mx-auto px-5 py-6 sm:px-9 sm:py-8 flex flex-col gap-6">
                        {/* Clean Stage Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/70">
                          <div className="flex flex-col gap-0.5">
                            <h3 className="font-sans font-semibold text-sm text-foreground">
                              Version History
                            </h3>
                            <span className="font-sans text-xs text-muted-foreground">
                              {`${componentVariants.length} ${componentVariants.length === 1 ? "Variant" : "Variants"} · ${totalCheckpoints} ${totalCheckpoints === 1 ? "Checkpoint" : "Checkpoints"} saved`}
                            </span>
                          </div>
                          {onOpenStudio && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                loadComponent(component.id);
                                setQuickPreviewComponentId(null);
                                onOpenStudio(component.id);
                              }}
                              className="rounded-md gap-1.5 font-sans text-xs h-7"
                            >
                              <ExternalLink className="size-3" />
                              <span>Open in Studio</span>
                            </Button>
                          )}
                        </div>

                        {/* Variant Filter Pills (shown when multiple variants exist) */}
                        {componentVariants.length > 1 && (
                          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter variants">
                            <Button
                              variant={selectedHistoryVariantId === "all" ? "secondary" : "ghost"}
                              size="sm"
                              onClick={() => setSelectedHistoryVariantId("all")}
                              className="rounded-md font-sans text-xs h-7 px-2.5"
                            >
                              All Variants
                            </Button>
                            {componentVariants.map((variant) => (
                              <Button
                                key={variant.id}
                                variant={selectedHistoryVariantId === variant.id ? "secondary" : "ghost"}
                                size="sm"
                                onClick={() => setSelectedHistoryVariantId(variant.id)}
                                className="rounded-md font-sans text-xs h-7 px-2.5 gap-1.5"
                              >
                                <span className="truncate max-w-[140px]">{variant.name}</span>
                                <span className="text-[10px] text-muted-foreground tabular-nums">
                                  {variant.checkpoints?.length || 0}
                                </span>
                              </Button>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-col gap-5">
                          {componentVariants
                            .filter(
                              (variant) =>
                                selectedHistoryVariantId === "all" ||
                                variant.id === selectedHistoryVariantId
                            )
                            .map((variant, idx) => {
                              const isActive = activeVariantByTemplate?.[component.id]
                                ? variant.id === activeVariantByTemplate[component.id]
                                : idx === 0;
                              // Sort newest-first so latest checkpoint (e.g. v10) appears at top as Current
                              const checkpoints = [...(variant.checkpoints ?? [])]
                                .map((cp, originalIdx) => ({ cp, originalIdx }))
                                .sort((a, b) => {
                                  const timeDiff = (b.cp.createdAt || 0) - (a.cp.createdAt || 0);
                                  if (timeDiff !== 0) return timeDiff;
                                  return b.originalIdx - a.originalIdx;
                                })
                                .map((entry) => entry.cp);

                              return (
                                <div
                                  key={variant.id}
                                  className="rounded-xl border border-border/80 bg-background/70 p-5 sm:p-6 flex flex-col gap-5"
                                >
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex flex-col gap-1 min-w-0">
                                      <div className="flex items-center gap-2">
                                        <h4 className="font-sans font-semibold text-sm text-foreground truncate">
                                          {variant.name}
                                        </h4>
                                        {isActive && (
                                          <Badge variant="secondary" className="rounded-md font-sans text-[10px] gap-1.5">
                                            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                                            Active
                                          </Badge>
                                        )}
                                      </div>
                                      <span className="font-sans text-xs text-muted-foreground">
                                        {`Created ${formatDate(variant.createdAt)}`}
                                      </span>
                                    </div>
                                    <Badge variant="outline" className="rounded-md font-sans text-xs tabular-nums shrink-0">
                                      {`${checkpoints.length} ${checkpoints.length === 1 ? "checkpoint" : "checkpoints"}`}
                                    </Badge>
                                  </div>

                                  {checkpoints.length > 0 && (
                                    <div className="flex flex-col gap-3 border-t border-border/50 pt-4">
                                      <div className="text-[10px] font-mono font-medium uppercase tracking-wider text-muted-foreground">
                                        Checkpoints
                                      </div>
                                      <div className="relative flex flex-col gap-1 pl-5">
                                        {/* Subtle vertical timeline track */}
                                        <div
                                          aria-hidden="true"
                                          className="absolute left-[7px] top-4 bottom-4 w-px bg-border/60"
                                        />
                                        {checkpoints.map((cp, cpIdx) => {
                                          const isCurrent = isActive && cpIdx === 0;
                                          const isExpanded = expandedCheckpointId === cp.id;
                                          const prevCp = checkpoints[cpIdx + 1];
                                          const { versionTag, title, subtitle } = formatCheckpointDisplay(
                                            cp.name,
                                            cp.description,
                                            checkpoints.length - cpIdx
                                          );
                                          const { totalAdded, totalRemoved, fileStats } =
                                            computeCheckpointDiffStats(cp.files, prevCp?.files);
                                          const { addedDeps, removedDeps } =
                                            computeCheckpointDepChanges(cp.dependencies, prevCp?.dependencies);
                                          const hasDiffStats = totalAdded > 0 || totalRemoved > 0;
                                          const hasDepChanges = addedDeps.length > 0 || removedDeps.length > 0;
                                          const snapshotCode =
                                            getSnapshotFileContent(cp.files, "component.tsx") ||
                                            getSnapshotFileContent(cp.files, "default.tsx") ||
                                            getSnapshotFileContent(cp.files, "index.css");

                                          return (
                                            <div
                                              key={cp.id}
                                              className={`relative rounded-lg transition-colors ${
                                                isCurrent || isExpanded
                                                  ? "bg-muted/45 border border-border/80"
                                                  : "border border-transparent hover:bg-muted/25"
                                              }`}
                                            >
                                              {/* Timeline node dot anchored to top row */}
                                              <span
                                                aria-hidden="true"
                                                className={`absolute -left-[16px] top-[17px] size-2 rounded-full ring-4 ring-background ${
                                                  isCurrent
                                                    ? "bg-foreground"
                                                    : isExpanded
                                                      ? "bg-muted-foreground"
                                                      : "bg-muted-foreground/40"
                                                }`}
                                              />
                                              <Button
                                                variant="ghost"
                                                type="button"
                                                aria-expanded={isExpanded}
                                                onClick={() =>
                                                  setExpandedCheckpointId(isExpanded ? null : cp.id)
                                                }
                                                className="w-full h-auto justify-between gap-3 px-3 py-2.5 text-xs font-normal hover:bg-transparent rounded-lg"
                                              >
                                                <div className="flex items-center gap-2.5 min-w-0 flex-1 text-left">
                                                  <Badge
                                                    variant="outline"
                                                    className="rounded-md font-mono text-[11px] px-1.5 py-0 h-5 shrink-0 text-muted-foreground"
                                                  >
                                                    {versionTag}
                                                  </Badge>
                                                  <span className="font-sans font-medium text-foreground truncate">
                                                    {title}
                                                  </span>
                                                  {isCurrent && (
                                                    <Badge
                                                      variant="secondary"
                                                      className="rounded-md font-sans text-[10px] shrink-0"
                                                    >
                                                      Current
                                                    </Badge>
                                                  )}
                                                  {subtitle && (
                                                    <span className="hidden sm:inline font-sans text-muted-foreground text-[11px] truncate max-w-[240px]">
                                                      {`— ${subtitle}`}
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="flex items-center gap-2.5 shrink-0">
                                                  {hasDiffStats && (
                                                    <span
                                                      className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums whitespace-nowrap"
                                                      title={`+${totalAdded} lines added, -${totalRemoved} lines removed`}
                                                    >
                                                      {totalAdded > 0 && (
                                                        <span className="text-emerald-500 dark:text-emerald-400">
                                                          {`+${totalAdded}`}
                                                        </span>
                                                      )}
                                                      {totalRemoved > 0 && (
                                                        <span className="text-rose-500 dark:text-rose-400">
                                                          {`-${totalRemoved}`}
                                                        </span>
                                                      )}
                                                    </span>
                                                  )}
                                                  <span className="font-sans text-muted-foreground text-[11px] whitespace-nowrap tabular-nums">
                                                    {formatDate(cp.createdAt || cp.timestamp)}
                                                  </span>
                                                  <ChevronDown
                                                    className={`size-3.5 text-muted-foreground/70 transition-transform duration-[var(--acc-chevron)] ease-[var(--acc-ease)] ${
                                                      isExpanded ? "rotate-180" : ""
                                                    }`}
                                                  />
                                                </div>
                                              </Button>

                                              {isExpanded && (
                                                <div className="px-3 pb-3 pt-0.5 pl-[3.25rem] flex flex-col gap-2.5 border-t border-border/40">
                                                  <p className="font-sans text-xs text-muted-foreground leading-relaxed pt-2">
                                                    {subtitle ? `${title} — ${subtitle}` : title}
                                                  </p>
                                                  {hasDepChanges && (
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground mr-0.5">
                                                        <Package className="size-3" />
                                                        Deps
                                                      </span>
                                                      {addedDeps.map((dep) => (
                                                        <Badge
                                                          key={`add-${dep}`}
                                                          variant="outline"
                                                          className="rounded-md font-mono text-[10px] px-1.5 py-0 h-5 border-emerald-500/30 text-emerald-500 dark:text-emerald-400"
                                                        >
                                                          {`+${dep}`}
                                                        </Badge>
                                                      ))}
                                                      {removedDeps.map((dep) => (
                                                        <Badge
                                                          key={`rem-${dep}`}
                                                          variant="outline"
                                                          className="rounded-md font-mono text-[10px] px-1.5 py-0 h-5 border-rose-500/30 text-rose-500 dark:text-rose-400"
                                                        >
                                                          {`-${dep}`}
                                                        </Badge>
                                                      ))}
                                                    </div>
                                                  )}
                                                  {(fileStats.length > 0 || snapshotCode) && (
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                      <div className="flex flex-wrap items-center gap-1.5">
                                                        {fileStats.map(({ fileName, added, removed }) => (
                                                          <Badge
                                                            key={fileName}
                                                            variant="outline"
                                                            className="rounded-md font-mono text-[10px] px-1.5 py-0 h-5 text-muted-foreground gap-1.5"
                                                          >
                                                            <span>{fileName}</span>
                                                            {added > 0 && (
                                                              <span className="text-emerald-500 dark:text-emerald-400 tabular-nums">
                                                                {`+${added}`}
                                                              </span>
                                                            )}
                                                            {removed > 0 && (
                                                              <span className="text-rose-500 dark:text-rose-400 tabular-nums">
                                                                {`-${removed}`}
                                                              </span>
                                                            )}
                                                          </Badge>
                                                        ))}
                                                      </div>
                                                      {snapshotCode && (
                                                        <Button
                                                          variant="outline"
                                                          size="sm"
                                                          type="button"
                                                          onClick={async () => {
                                                            const ok = await copyText(snapshotCode);
                                                            if (ok) {
                                                              setCopiedCheckpointId(cp.id);
                                                              toast.success(
                                                                <ToastDashed>
                                                                  <span>{`Copied ${versionTag} code to clipboard`}</span>
                                                                </ToastDashed>
                                                              );
                                                              if (checkpointCopyTimerRef.current) {
                                                                clearTimeout(checkpointCopyTimerRef.current);
                                                              }
                                                              checkpointCopyTimerRef.current = setTimeout(() => {
                                                                setCopiedCheckpointId((prev) =>
                                                                  prev === cp.id ? null : prev
                                                                );
                                                              }, 2000);
                                                            }
                                                          }}
                                                          className="rounded-md gap-1.5 font-sans text-[11px] h-6 px-2 shrink-0"
                                                        >
                                                          {copiedCheckpointId === cp.id ? (
                                                            <>
                                                              <Check className="size-3 text-emerald-500" />
                                                              <span>Copied</span>
                                                            </>
                                                          ) : (
                                                            <>
                                                              <Copy className="size-3" />
                                                              <span>{`Copy ${versionTag}`}</span>
                                                            </>
                                                          )}
                                                        </Button>
                                                      )}
                                                    </div>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </TabsContent>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Right Carousel Chevron */}
                <div className="hidden md:flex items-center justify-center w-8 lg:w-10 shrink-0 ml-1.5 lg:ml-2.5">
                  {nextComponent && (
                    <StudioTooltip label={`Next: ${nextComponent.name}`} shortcut="→" side="left">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleNavigateComponent(nextComponent.id, 1)}
                        aria-label={`Next component: ${nextComponent.name}`}
                        className="studio-icon-btn size-8 rounded-md border-border/80 bg-card/80 text-muted-foreground hover:text-foreground hover:bg-muted"
                      >
                        <ChevronRight className="size-4" />
                      </Button>
                    </StudioTooltip>
                  )}
                </div>

                {/* Right Peeking Adjacent Component Card (lg+ screens, matching ComponentCard rounded-xl inset framing) */}
                {nextComponent && (
                  <StudioTooltip label={`Next: ${nextComponent.name}`} shortcut="→" side="left">
                    <Button
                      variant="ghost"
                      onClick={() => handleNavigateComponent(nextComponent.id, 1)}
                      aria-label={`Preview next component: ${nextComponent.name}`}
                      className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 h-[clamp(420px,calc(100dvh-12.5rem),800px)] w-[48px] xl:w-[64px] 2xl:w-[80px] p-1.5 pr-0 rounded-none rounded-l-xl border border-r-0 border-border bg-card hover:bg-card overflow-hidden opacity-80 hover:opacity-100 hover:-translate-x-1 transition-[transform,opacity] duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] items-stretch justify-stretch"
                    >
                    <div className="w-full h-full rounded-l-lg border border-r-0 border-border/60 bg-background overflow-hidden flex items-center justify-center">
                      {nextPreviewSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={nextPreviewSrc}
                          alt={nextComponent.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-left outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 pointer-events-none select-none"
                        />
                      ) : (
                        <span className="text-[11px] font-medium text-muted-foreground truncate px-1">
                          {getComponentMonogram(nextComponent.name)}
                        </span>
                      )}
                    </div>
                    </Button>
                  </StudioTooltip>
                )}
              </div>

              {/* 3. CENTERED BOTTOM ACTION BAR (Official shadcn Button + rounded-md rhythm) */}
              <div className="w-full max-w-3xl px-4 flex flex-col items-center gap-1.5 pt-2 shrink-0 z-20">
                {/* Mobile-only mode switcher */}
                <div className="flex md:hidden items-center justify-center">
                  <TabsList className="h-8 rounded-md border border-border bg-muted/60 p-0.5">
                    <TabsTrigger
                      value="preview"
                      className="h-7 px-2.5 text-xs gap-1.5"
                    >
                      <Eye className="size-3.5" />
                      <span>Preview</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="code"
                      className="h-7 px-2.5 text-xs gap-1.5"
                    >
                      <Code2 className="size-3.5" />
                      <span>Code</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="history"
                      className="h-7 px-2.5 text-xs gap-1.5"
                    >
                      <History className="size-3.5" />
                      <span>History</span>
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* Primary Centered Action Cluster: Remix · Save · Copy code | v */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="default"
                    onClick={handleOpenStudio}
                    className="h-8 px-3 rounded-md border-border bg-card/80 hover:bg-muted text-xs font-medium gap-1.5"
                  >
                    <Sparkles className="size-3.5" />
                    <span>Remix</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="default"
                    onClick={handleToggleSave}
                    className="h-8 px-3 rounded-md border-border bg-card/80 hover:bg-muted text-xs font-medium gap-1.5"
                  >
                    <Bookmark
                      className={cn(
                        "size-3.5",
                        isSaved && "fill-current text-foreground"
                      )}
                    />
                    <span>{isSaved ? "Saved" : "Save"}</span>
                  </Button>

                  {/* Split Primary "Copy code | v" Button (Official shadcn h-8 rounded-md) */}
                  <div className="inline-flex items-center rounded-md overflow-hidden">
                    <Button
                      variant="default"
                      size="default"
                      onClick={handleFloatingCopyPrimary}
                      className="h-8 pl-3.5 pr-3 rounded-none rounded-l-md text-xs font-medium gap-1.5"
                    >
                      {copiedFloatingCode ? (
                        <Check className="size-3.5" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                      <span>{copiedFloatingCode ? "Copied" : "Copy code"}</span>
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="default"
                          size="default"
                          aria-label="More copy options"
                          className="h-8 px-2 rounded-none rounded-r-md border-l border-primary-foreground/20"
                        >
                          <ChevronDown className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-56 rounded-md border-border bg-popover text-popover-foreground font-sans"
                      >
                        <DropdownMenuItem
                          onClick={async () => {
                            await copyText(resolveComponentFile("component.tsx"));
                            setCopiedFloatingCode(true);
                            toast.success(
                              <>
                                Copied <ToastCode>component.tsx</ToastCode> to clipboard.
                              </>
                            );
                          }}
                          className="rounded-md text-xs cursor-pointer gap-2"
                        >
                          <Copy className="size-3.5 text-muted-foreground" />
                          <span>Copy component.tsx</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={handleCopyBakedDemo}
                          className="rounded-md text-xs cursor-pointer gap-2"
                        >
                          <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                          <span>Copy default.tsx (baked controls)</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={handleCopyCli}
                          className="rounded-md text-xs cursor-pointer gap-2"
                        >
                          <Link2 className="size-3.5 text-muted-foreground" />
                          <span>Copy npx shadcn CLI</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setActiveTab("code")}
                          className="rounded-md text-xs cursor-pointer gap-2"
                        >
                          <Code2 className="size-3.5 text-muted-foreground" />
                          <span>Inspect source files</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Centered "See similar v" Scroll Trigger (Clean shadcn ghost button) */}
                {similarComponents.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleScrollToSimilar}
                    className="h-7 px-3 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/70 gap-1"
                  >
                    <span>See similar</span>
                    <ChevronDown className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {/* Screen-reader accessible tag filters (kept visually clean to match 21st.dev) */}
            {resolvedTags.length > 0 && (
              <div className="sr-only" aria-label="Component tags">
                {resolvedTags.slice(0, MAX_TAGS_PER_COMPONENT).map((tag) =>
                  onSelectTag ? (
                    <Button
                      key={tag}
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onSelectTag(tag)}
                      aria-label={`Filter by tag ${tag}`}
                    >
                      {tag}
                    </Button>
                  ) : (
                    <span key={tag}>{tag}</span>
                  )
                )}
              </div>
            )}

            {/* 4. SECOND FOLD (BELOW THE FOLD): Edge-to-Edge 4-Column Similar Components Grid (lazily mounted on scroll) */}
            {similarComponents.length > 0 && (
              <section
                ref={similarSectionRef}
                aria-label="Similar components"
                className="relative z-30 w-full border-t border-border bg-background [contain:layout_style]"
              >
                <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 pb-14 min-h-[320px]">
                  {shouldRenderSimilarGrid && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {similarComponents.map((sim) => {
                        const variants = variantsByTemplate?.[sim.id] || [];
                        const variantsCount = variants.length || 1;
                        const checkpointsCount = variants.reduce(
                          (acc, v) => acc + (v.checkpoints?.length || 0),
                          0
                        );
                        const isRecent = (recentComponentIds || []).includes(sim.id);

                        return (
                          <ComponentCard
                            key={sim.id}
                            component={sim}
                            variantsCount={variantsCount}
                            checkpointsCount={checkpointsCount}
                            isRecent={isRecent}
                            priority={false}
                            onTagClick={onSelectTag}
                            onPreview={handleNavigateComponent}
                            onOpenStudio={handleOpenSimilarInStudio}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </Tabs>
        </TooltipProvider>
      </DialogContent>
    </Dialog>
  );
}
