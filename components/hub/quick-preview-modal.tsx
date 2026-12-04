"use client";

import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { toast } from "sonner";
import {
  useStudioStore,
  PreviewTheme,
  StudioFileName,
  UserComponent,
  DEFAULT_TEMPLATE_PREVIEWS,
} from "@/lib/store/studio-store";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  Loader2,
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
} from "lucide-react";

export interface QuickPreviewModalProps {
  onOpenStudio?: (componentId: string) => void;
  onSelectTag?: (tag: string) => void;
  orderedComponentIds?: string[];
  defaultTab?: "preview" | "code" | "history";
  defaultCodeFile?: StudioFileName;
}

const formatDate = (t?: number | string) => formatRelativeTime(t);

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
  const [previewHydrationStage, setPreviewHydrationStage] = useState<
    "compiling" | "hydrating-deps" | "mounting"
  >("compiling");
  const [showControls, setShowControls] = useState<boolean>(false);
  const [controlOverrides, setControlOverrides] = useState<Record<string, DemoControlValue>>({});
  const [scrollOffset, setScrollOffset] = useState<number>(0);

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

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (cliTimerRef.current) clearTimeout(cliTimerRef.current);
      if (floatingCopyTimerRef.current) clearTimeout(floatingCopyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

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

  // Lazily hydrate full source files when opening Quick Preview on a summary-only repo component
  useEffect(() => {
    if (!quickPreviewComponentId) return;
    const target = userComponents?.[quickPreviewComponentId];
    if (target && (target.filesLoaded === false || !target.files?.["component.tsx"])) {
      void ensureComponentFilesLoaded(quickPreviewComponentId);
    }
  }, [quickPreviewComponentId, userComponents, ensureComponentFilesLoaded]);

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
    (nextId: string) => {
      setQuickPreviewComponentId(nextId);
      setScrollOffset(0);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [setQuickPreviewComponentId]
  );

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
        handleNavigateComponent(prevComponent.id);
      } else if (e.key === "ArrowRight" && nextComponent) {
        e.preventDefault();
        handleNavigateComponent(nextComponent.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickPreviewComponentId, prevComponent, nextComponent, handleNavigateComponent]);

  const handleOpenStudio = () => {
    if (!component) return;
    loadComponent(component.id);
    setQuickPreviewComponentId(null);
    if (onOpenStudio) {
      onOpenStudio(component.id);
    }
  };

  const handleOpenSimilarInStudio = (targetId: string) => {
    loadComponent(targetId);
    setQuickPreviewComponentId(null);
    if (onOpenStudio) {
      onOpenStudio(targetId);
    }
  };

  const handleScrollToSimilar = () => {
    if (similarSectionRef.current) {
      similarSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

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
    toast.success(`Copied ${selectedCodeFile}`);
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
    toast.success("Copied shadcn CLI command");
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
    setScrollOffset(0);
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
    toast.success(hasTuned ? "Copied tuned component code" : "Copied component code");
    if (floatingCopyTimerRef.current) clearTimeout(floatingCopyTimerRef.current);
    floatingCopyTimerRef.current = setTimeout(() => setCopiedFloatingCode(false), 2000);
  };

  const handleCopyBakedDemo = async () => {
    const baked = bakeSettingsIntoDemoCode(demoSourceForControls, controlOverrides);
    await copyText(baked);
    setCopiedFloatingCode(true);
    toast.success("Copied default.tsx with controls");
    if (floatingCopyTimerRef.current) clearTimeout(floatingCopyTimerRef.current);
    floatingCopyTimerRef.current = setTimeout(() => setCopiedFloatingCode(false), 2000);
  };

  const { compiledHtml, compileError } = useMemo(() => {
    if (!component) return { compiledHtml: "", compileError: null };
    try {
      const res = compileSandboxHtml(
        component.files["component.tsx"] || "",
        demoSourceForControls,
        component.files["index.css"] || "",
        component.dependencies || [],
        previewThemeRef.current === "dark" ? "dark" : "light",
        previewThemeRef.current
      );
      return { compiledHtml: res.html, compileError: res.error };
    } catch (err) {
      return {
        compiledHtml: "",
        compileError: err instanceof Error ? err.message : String(err),
      };
    }
  }, [component, demoSourceForControls]);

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

  useEffect(() => {
    if (!isOpen) return;
    setIsIframeLoading(true);
    setPreviewHydrationStage("compiling");
    const advanceTimer = setTimeout(() => {
      setPreviewHydrationStage((prev) =>
        prev === "compiling" ? "hydrating-deps" : prev
      );
    }, 90);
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
        setIsIframeLoading(false);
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
    const timer = setTimeout(() => setIsIframeLoading(false), 2500);
    return () => {
      window.removeEventListener("message", handleMsg);
      clearTimeout(advanceTimer);
      clearTimeout(timer);
    };
  }, [isOpen, component?.id, reloadKey]);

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
  const isHeaderScrolled = scrollOffset > 20;
  // Softly dim the preview stage as user scrolls down toward Similar components (compositor opacity only)
  const stageScrollOpacity = Math.max(0.45, 1 - scrollOffset / 650);
  const prevPreviewSrc = getUsablePreviewSrc(prevComponent);
  const nextPreviewSrc = getUsablePreviewSrc(nextComponent);

  const handleToggleSave = () => {
    const nextSaved = !isSaved;
    setSavedIds((prev) => ({ ...prev, [component.id]: nextSaved }));
    toast.success(nextSaved ? `Saved "${component.name}"` : `Removed "${component.name}" from saved`);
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
            className="absolute inset-y-0 left-0 bg-foreground/[0.08] border-r border-border/60 pointer-events-none transition-all duration-75"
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
        overlayClassName="bg-black/60 dark:bg-black/75 backdrop-blur-md"
        className="w-screen h-dvh max-w-none max-h-none rounded-none border-0 bg-background/90 dark:bg-black/84 backdrop-blur-md p-0 gap-0 shadow-none overflow-hidden flex flex-col font-sans"
      >
        <Tabs
          value={activeTab}
          onValueChange={(val) =>
            setActiveTab(val as "preview" | "code" | "history")
          }
          className="flex-1 min-h-0 flex flex-col w-full"
        >
          {/* Single Scrollable Full-Viewport Lightbox Container (Sticky Top Bar + Centered Stage + Below-the-Fold Similar Grid) */}
          <div
            ref={scrollContainerRef}
            onScroll={(e) => {
              const nextTop = e.currentTarget.scrollTop;
              setScrollOffset(nextTop);
            }}
            className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden scroll-smooth relative"
          >
            {/* 1. STICKY FLOATING TOP BAR (21st.dev Edge-to-Edge Positioning) */}
            <DialogHeader
              className={cn(
                "sticky top-0 z-40 h-14 w-full px-4 sm:px-5 pr-4 sm:pr-5 flex flex-row items-center justify-between gap-3 shrink-0 transition-[background-color,border-color,backdrop-filter] duration-200",
                isHeaderScrolled
                  ? "bg-background/88 dark:bg-background/82 backdrop-blur-md border-b border-border/70"
                  : "bg-transparent border-b border-transparent"
              )}
            >
              <div className="sr-only">
                <Badge variant="eyebrow" className="rounded-md">
                  21ST QUICK PREVIEW
                </Badge>
                <DialogDescription>
                  {`Updated ${formatRelativeTime(component.updatedAt)}`}
                </DialogDescription>
              </div>

              {/* Top-Left: Monogram Avatar + Component Title + Subtle Type Badge */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="size-7 rounded-md bg-foreground text-background flex items-center justify-center text-[11px] font-semibold tracking-tight shrink-0 select-none">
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

              {/* Top-Center: Quiet Mode Switcher (Preview | Code | History) so bottom action bar stays clean */}
              <div className="hidden md:flex items-center justify-center shrink-0">
                <TabsList className="font-sans h-8 w-fit rounded-lg border border-border/70 bg-card/80 backdrop-blur-xs p-0.5">
                  <TabsTrigger
                    value="preview"
                    className="rounded-md gap-1.5 font-sans text-xs h-7 px-2.5"
                  >
                    <Eye className="size-3.5" />
                    <span>Preview</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="code"
                    className="rounded-md gap-1.5 font-sans text-xs h-7 px-2.5"
                  >
                    <Code2 className="size-3.5" />
                    <span>Code</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="history"
                    className="rounded-md gap-1.5 font-sans text-xs h-7 px-2.5"
                  >
                    <History className="size-3.5" />
                    <span>History</span>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Top-Right: Minimal Icon-Only Utility Bar matching 21st.dev rhythm */}
              <div className="flex items-center justify-end gap-1 shrink-0 flex-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  onClick={handleOpenStudio}
                  title="Open in Studio"
                  aria-label="Open in Studio"
                >
                  <ExternalLink className="size-4" />
                  <span className="sr-only">Open in Studio</span>
                </Button>

                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  onClick={handleCopyCli}
                  title="Copy npx shadcn CLI command"
                  aria-label="Copy CLI link"
                >
                  {copiedCli ? (
                    <Check className="size-4 text-emerald-500" />
                  ) : (
                    <Link2 className="size-4" />
                  )}
                  <span className="sr-only">Copy CLI link</span>
                </Button>

                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  onClick={handleToggleTheme}
                  title={
                    previewTheme === "dark"
                      ? "Switch component preview to Light Mode"
                      : "Switch component preview to Dark Mode"
                  }
                  aria-label={previewTheme === "dark" ? "Light Mode" : "Dark Mode"}
                >
                  {previewTheme === "dark" ? (
                    <Sun className="size-4" />
                  ) : (
                    <Moon className="size-4" />
                  )}
                  <span className="sr-only">
                    {previewTheme === "dark" ? "Light Mode" : "Dark Mode"}
                  </span>
                </Button>

                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  onClick={() => {
                    setReloadKey((k) => k + 1);
                    setIsIframeLoading(true);
                  }}
                  title="Reset Preview"
                  aria-label="Reset Preview"
                >
                  <RotateCcw className="size-4" />
                  <span className="sr-only">Reset Preview</span>
                </Button>

                {activeTab === "preview" && (
                  <Button
                    variant={showControls ? "secondary" : "ghost"}
                    size="icon-sm"
                    className={cn(
                      "size-8 rounded-md",
                      showControls
                        ? "text-foreground"
                        : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    )}
                    onClick={() => setShowControls((v) => !v)}
                    title={showControls ? "Hide Controls" : "Show Controls"}
                    aria-label={showControls ? "Hide Controls" : "Show Controls"}
                    aria-pressed={showControls}
                  >
                    <SlidersHorizontal className="size-4" />
                  </Button>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                      title="More options"
                      aria-label="More options"
                    >
                      <MoreVertical className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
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

                <DialogClose asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                    title="Close"
                    aria-label="Close preview"
                  >
                    <X className="size-4" />
                  </Button>
                </DialogClose>
              </div>
            </DialogHeader>

            {/* 2. FIRST FOLD: Centered Hero Preview Stage + Carousel Flanking Peeks + Floating Bottom Action Bar */}
            <div className="min-h-[calc(100dvh-3.5rem)] w-full flex flex-col items-center justify-between pt-1 pb-5 relative">
              {/* Center Stage Row with Flanking Carousel Navigation & Adjacent Peeking Cards */}
              <div
                className="relative w-full flex-1 min-h-0 flex items-center justify-center px-3 sm:px-6 lg:px-10 xl:px-24 2xl:px-32 py-1 transition-opacity duration-200"
                style={{ opacity: stageScrollOpacity }}
              >
                {/* Left Peeking Adjacent Component Sliver (xl+ screens) */}
                {prevComponent && (
                  <Button
                    variant="ghost"
                    onClick={() => handleNavigateComponent(prevComponent.id)}
                    aria-label={`Preview previous component: ${prevComponent.name}`}
                    title={`Previous: ${prevComponent.name}`}
                    className="hidden xl:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 h-[clamp(390px,64dvh,640px)] w-[72px] 2xl:w-[96px] p-0 rounded-none rounded-r-2xl border border-l-0 border-border/70 bg-card/85 hover:bg-card overflow-hidden opacity-75 hover:opacity-100 hover:translate-x-1.5 transition-[transform,opacity,background-color] duration-200 shadow-vercel-floating items-center justify-center"
                  >
                    {prevPreviewSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={prevPreviewSrc}
                        alt={prevComponent.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-right pointer-events-none select-none"
                      />
                    ) : (
                      <div className="w-full h-full bg-muted/60 flex items-center justify-center px-2">
                        <span className="text-[11px] font-medium text-muted-foreground truncate">
                          {getComponentMonogram(prevComponent.name)}
                        </span>
                      </div>
                    )}
                  </Button>
                )}

                {/* Left Carousel Chevron */}
                <div className="hidden md:flex items-center justify-center w-10 lg:w-12 shrink-0 mr-1 lg:mr-3">
                  {prevComponent && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleNavigateComponent(prevComponent.id)}
                      aria-label={`Previous component: ${prevComponent.name}`}
                      title={`Previous: ${prevComponent.name}`}
                      className="size-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70"
                    >
                      <ChevronLeft className="size-5" />
                    </Button>
                  )}
                </div>

                {/* Dominant Center Stage Frame (~74-78% Viewport Width, ~69% Viewport Height) */}
                <div className="w-full max-w-[1120px] h-[clamp(420px,68dvh,680px)] flex flex-col min-w-0">
                  {/* PREVIEW STAGE */}
                  <TabsContent
                    value="preview"
                    className="w-full h-full flex flex-col gap-2 m-0 min-h-0"
                  >
                    {compileError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive font-sans flex items-center justify-between gap-2 shrink-0"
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

                    <div className="w-full flex-1 min-h-0 flex flex-col lg:flex-row items-stretch rounded-2xl border border-border/80 bg-card shadow-vercel-floating overflow-hidden">
                      {/* Live Interactive Sandbox Iframe */}
                      <div className="relative flex-1 min-w-0 h-full overflow-hidden bg-background">
                        {isIframeLoading && !compileError && (
                          <div
                            role="status"
                            aria-live="polite"
                            aria-busy="true"
                            className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/90 gap-3 font-sans select-none pointer-events-none p-6"
                          >
                            <div className="w-full max-w-sm rounded-lg border border-border bg-card p-4 shadow-sm flex flex-col gap-3">
                              <div className="flex items-center justify-between gap-2">
                                <Badge variant="eyebrow" className="rounded-sm">
                                  SANDBOX HYDRATION
                                </Badge>
                                <span className="font-sans text-[11px] text-muted-foreground tabular-nums">
                                  {previewHydrationStage === "compiling"
                                    ? "35%"
                                    : previewHydrationStage === "hydrating-deps"
                                    ? "68%"
                                    : "92%"}
                                </span>
                              </div>
                              <div className="flex items-center gap-2.5">
                                <Loader2 className="size-4 animate-spin text-primary shrink-0" />
                                <span className="font-sans text-xs font-medium text-foreground">
                                  {previewHydrationStage === "compiling"
                                    ? "Initializing sandbox environment..."
                                    : previewHydrationStage === "hydrating-deps"
                                    ? "Hydrating sandbox ESM dependencies..."
                                    : "Rendering live component preview..."}
                                </span>
                              </div>
                              <div
                                aria-hidden="true"
                                className="grid grid-cols-3 gap-1 h-1 w-full"
                              >
                                <div className="h-full bg-primary animate-shimmer" />
                                <div
                                  className={
                                    previewHydrationStage === "compiling"
                                      ? "h-full bg-muted"
                                      : "h-full bg-primary animate-shimmer"
                                  }
                                />
                                <div
                                  className={
                                    previewHydrationStage === "mounting"
                                      ? "h-full bg-primary animate-shimmer"
                                      : "h-full bg-muted"
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <iframe
                          ref={quickIframeRef}
                          key={`${component.id}-${reloadKey}`}
                          title={`${component.name} Preview`}
                          srcDoc={compiledHtml}
                          sandbox="allow-scripts allow-modals allow-popups"
                          className="w-full h-full border-0"
                        />

                        {/* Subtle floating Controls pill when component exposes interactive controls */}
                        {!showControls && hasInteractiveControls && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowControls(true)}
                            aria-label="Open controls"
                            title="Show interactive controls"
                            className="absolute top-3 right-3 z-20 h-8 px-2.5 rounded-lg border-border/80 bg-card/90 text-muted-foreground hover:bg-muted hover:text-foreground backdrop-blur-xs shadow-sm gap-1.5 text-xs"
                          >
                            <SlidersHorizontal className="size-3.5" />
                            <span>Controls</span>
                          </Button>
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
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setShowControls(false)}
                              aria-label="Collapse controls"
                              title="Collapse controls"
                              className="size-7 rounded-md text-muted-foreground hover:text-foreground"
                            >
                              <ChevronsRight className="size-4" />
                            </Button>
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
                    className="w-full h-full flex flex-col gap-3 m-0 rounded-2xl border border-border/80 bg-card p-5 shadow-vercel-floating overflow-hidden"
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

                  {/* HISTORY STAGE (Identical Centered Stage Frame) */}
                  <TabsContent
                    value="history"
                    className="w-full h-full flex flex-col gap-3 m-0 rounded-2xl border border-border/80 bg-card p-5 shadow-vercel-floating overflow-y-auto"
                  >
                    {componentVariants.length === 0 ? (
                      <div className="flex flex-1 flex-col items-center justify-center p-8 text-center border border-dashed border-border rounded-lg bg-muted/20">
                        <History className="size-8 text-muted-foreground/60 mb-2" />
                        <h4 className="font-sans font-medium text-sm text-foreground">
                          No History Recorded
                        </h4>
                        <p className="font-sans text-xs text-muted-foreground mt-1 max-w-sm">
                          No checkpoints or variants have been saved for this component yet. Open it in
                          Studio to save version snapshots.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between pb-2 border-b border-border text-xs text-muted-foreground font-sans">
                          <span>
                            {`${componentVariants.length} ${componentVariants.length === 1 ? "Variant" : "Variants"} · ${totalCheckpoints} ${totalCheckpoints === 1 ? "Checkpoint" : "Checkpoints"} saved`}
                          </span>
                        </div>
                        <div className="flex flex-col gap-3">
                          {componentVariants.map((variant, idx) => {
                            const isActive = activeVariantByTemplate?.[component.id]
                              ? variant.id === activeVariantByTemplate[component.id]
                              : idx === 0;
                            return (
                              <div
                                key={variant.id}
                                className="rounded-lg border border-border bg-background p-4 flex flex-col gap-3"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-sans font-semibold text-sm text-foreground">
                                      {variant.name}
                                    </h4>
                                    {isActive && (
                                      <Badge variant="secondary" className="rounded-md font-sans text-[10px]">
                                        Active
                                      </Badge>
                                    )}
                                  </div>
                                  <Badge variant="outline" className="rounded-md font-sans text-xs tabular-nums">
                                    {`${variant.checkpoints?.length || 0} ${variant.checkpoints?.length === 1 ? "checkpoint" : "checkpoints"}`}
                                  </Badge>
                                </div>
                                <span className="font-sans text-xs text-muted-foreground">
                                  {`Created ${formatDate(variant.createdAt)}`}
                                </span>
                                {variant.checkpoints && variant.checkpoints.length > 0 && (
                                  <div className="flex flex-col gap-2 mt-1 border-t border-border/50 pt-3">
                                    <div className="text-[11px] font-sans font-medium uppercase tracking-wider text-muted-foreground">
                                      Checkpoints
                                    </div>
                                    <div className="flex flex-col gap-2">
                                      {variant.checkpoints.map((cp) => (
                                        <div
                                          key={cp.id}
                                          className="flex flex-col sm:flex-row sm:items-center justify-between rounded-md bg-muted/40 px-3 py-2 text-xs gap-1 border border-border/60"
                                        >
                                          <div className="flex items-center gap-2">
                                            <span className="font-sans font-medium text-foreground">
                                              {cp.name}
                                            </span>
                                            {cp.description && (
                                              <span className="font-sans text-muted-foreground text-[11px] truncate max-w-xs">
                                                {`— ${cp.description}`}
                                              </span>
                                            )}
                                          </div>
                                          <span className="font-sans text-muted-foreground text-[11px]">
                                            {formatDate(cp.createdAt || cp.timestamp)}
                                          </span>
                                        </div>
                                      ))}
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
                </div>

                {/* Right Carousel Chevron */}
                <div className="hidden md:flex items-center justify-center w-10 lg:w-12 shrink-0 ml-1 lg:ml-3">
                  {nextComponent && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleNavigateComponent(nextComponent.id)}
                      aria-label={`Next component: ${nextComponent.name}`}
                      title={`Next: ${nextComponent.name}`}
                      className="size-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/70"
                    >
                      <ChevronRight className="size-5" />
                    </Button>
                  )}
                </div>

                {/* Right Peeking Adjacent Component Sliver (xl+ screens, matching 21st.dev right-edge card peek) */}
                {nextComponent && (
                  <Button
                    variant="ghost"
                    onClick={() => handleNavigateComponent(nextComponent.id)}
                    aria-label={`Preview next component: ${nextComponent.name}`}
                    title={`Next: ${nextComponent.name}`}
                    className="hidden xl:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 h-[clamp(390px,64dvh,640px)] w-[72px] 2xl:w-[96px] p-0 rounded-none rounded-l-2xl border border-r-0 border-border/70 bg-card/90 hover:bg-card overflow-hidden opacity-85 hover:opacity-100 hover:-translate-x-1.5 transition-[transform,opacity,background-color] duration-200 shadow-vercel-floating items-center justify-center"
                  >
                    {nextPreviewSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={nextPreviewSrc}
                        alt={nextComponent.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-left pointer-events-none select-none"
                      />
                    ) : (
                      <div className="w-full h-full bg-muted/60 flex items-center justify-center px-2">
                        <span className="text-[11px] font-medium text-muted-foreground truncate">
                          {getComponentMonogram(nextComponent.name)}
                        </span>
                      </div>
                    )}
                  </Button>
                )}
              </div>

              {/* 3. CENTERED FLOATING BOTTOM ACTION BAR (Exact 21st.dev Silhouette) */}
              <div className="w-full max-w-3xl px-4 flex flex-col items-center gap-2.5 pt-3 shrink-0 z-20">
                {/* Mobile-only mode switcher */}
                <div className="flex md:hidden items-center justify-center">
                  <TabsList className="font-sans h-8 w-fit rounded-lg border border-border/70 bg-card/80 p-0.5">
                    <TabsTrigger
                      value="preview"
                      className="rounded-md gap-1.5 font-sans text-xs h-7 px-2.5"
                    >
                      <Eye className="size-3.5" />
                      <span>Preview</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="code"
                      className="rounded-md gap-1.5 font-sans text-xs h-7 px-2.5"
                    >
                      <Code2 className="size-3.5" />
                      <span>Code</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="history"
                      className="rounded-md gap-1.5 font-sans text-xs h-7 px-2.5"
                    >
                      <History className="size-3.5" />
                      <span>History</span>
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* Primary Centered Action Cluster: Remix · Save · Copy code | v */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleOpenStudio}
                    className="h-9 px-3.5 rounded-lg text-xs font-medium text-foreground/85 hover:text-foreground hover:bg-muted/70 gap-1.5"
                  >
                    <Sparkles className="size-3.5" />
                    <span>Remix</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleToggleSave}
                    className="h-9 px-3.5 rounded-lg text-xs font-medium text-foreground/85 hover:text-foreground hover:bg-muted/70 gap-1.5"
                  >
                    <Bookmark
                      className={cn(
                        "size-3.5",
                        isSaved && "fill-current text-foreground"
                      )}
                    />
                    <span>{isSaved ? "Saved" : "Save"}</span>
                  </Button>

                  {/* Split Primary "Copy code | v" Button using our semantic primary surface */}
                  <div className="inline-flex items-center rounded-lg overflow-hidden shadow-sm border border-primary/20">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={handleFloatingCopyPrimary}
                      className="h-9 pl-4 pr-3.5 rounded-none rounded-l-lg text-xs font-medium gap-1.5 border-0"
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
                          size="sm"
                          aria-label="More copy options"
                          className="h-9 px-2.5 rounded-none rounded-r-lg border-l border-primary-foreground/20"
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
                            toast.success("Copied component.tsx");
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

                {/* Centered "See similar v" Scroll Trigger */}
                {similarComponents.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleScrollToSimilar}
                    className="h-8 px-4 rounded-full border-border/80 bg-card/85 hover:bg-muted text-xs font-medium text-foreground/90 gap-1.5 backdrop-blur-xs"
                  >
                    <span>See similar</span>
                    <ChevronDown className="size-3.5 text-muted-foreground" />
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

            {/* 4. SECOND FOLD (BELOW THE FOLD): Edge-to-Edge 4-Column Similar Components Grid */}
            {similarComponents.length > 0 && (
              <section
                ref={similarSectionRef}
                aria-label="Similar components"
                className="relative z-30 w-full border-t border-border/70 bg-background/95 backdrop-blur-md"
              >
                <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {similarComponents.map((sim, idx) => {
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
                          priority={idx < 4}
                          onTagClick={onSelectTag}
                          onPreview={handleNavigateComponent}
                          onOpenStudio={handleOpenSimilarInStudio}
                        />
                      );
                    })}
                  </div>
                </div>
              </section>
            )}
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
