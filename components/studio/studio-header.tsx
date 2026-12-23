"use client";

import React, { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStudioStore } from "@/lib/store/studio-store";
import { isDefaultComponentVariant } from "@/lib/store/slices/version-control-slice";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { AppLogo } from "@/components/ui/app-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SoundToggle } from "@/components/ui/sound-toggle";
import {
  isSoundEnabled,
  subscribeSoundPreference,
  toggleSoundEnabled,
} from "@/lib/sound/studio-sounds";
import { useAppTheme } from "@/lib/hooks/use-app-theme";
import {
  AppTooltip,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowSquareOut,
  BookmarkSimple,
  Camera,
  CaretDown,
  Check,
  ClockCounterClockwise,
  Code,
  Columns,
  Cpu,
  DotsThree,
  Eye,
  FolderSimple,
  GitBranch,
  Keyboard,
  Lock,
  MagnifyingGlass,
  Moon,
  Package,
  Palette,
  PencilSimple,
  Plus,
  ShieldCheck,
  Sparkle,
  SpeakerHigh,
  SpeakerSlash,
  SpinnerGap,
  Stack,
  Sun,
  TerminalWindow,
  Trash,
  VideoCamera,
  X,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { McpConnectDialog } from "@/components/mcp/mcp-connect-dialog";
import { CommandPaletteDialog } from "@/components/hub/command-palette-dialog";
import { useMcpLiveSync } from "@/lib/hooks/use-mcp-live-sync";
import { EditComponentDialog } from "@/components/hub/edit-component-dialog";
import { CreateComponentDialog } from "@/components/hub/create-component-dialog";

export function StudioHeader() {
  const router = useRouter();
  const {
    currentTemplateId,
    userComponents,
    loadComponent,
    setRepoSyncModalOpen,
    repoSyncStatus,
    saveComponentToProjectRepo,
    isTerminalOpen,
    toggleTerminal,
    terminalLogs,
    isAiPanelOpen,
    toggleAiPanel,
    layoutMode,
    setLayoutMode,
    variantsByTemplate,
    activeVariantByTemplate,
    switchVariant,
    deleteVariant,
    renameVariant,
    setCreateVariantDialogOpen,
    setSaveCheckpointDialogOpen,
    isHistorySheetOpen,
    setHistorySheetOpen,
    isOwnerAuthenticated,
    setSecurityModalOpen,
    isRecordingModalOpen,
    setRecordingModalOpen,
    setCreateComponentDialogOpen,
    setEditComponentDialogOpen,
    setDependencyModalOpen,
    isCompiling,
    compilerError,
  } = useStudioStore(
    useShallow((state) => ({
      currentTemplateId: state.currentTemplateId,
      userComponents: state.userComponents,
      loadComponent: state.loadComponent,
      setRepoSyncModalOpen: state.setRepoSyncModalOpen,
      repoSyncStatus: state.repoSyncStatus,
      saveComponentToProjectRepo: state.saveComponentToProjectRepo,
      isTerminalOpen: state.isTerminalOpen,
      toggleTerminal: state.toggleTerminal,
      terminalLogs: state.terminalLogs,
      isAiPanelOpen: state.isAiPanelOpen,
      toggleAiPanel: state.toggleAiPanel,
      layoutMode: state.layoutMode,
      setLayoutMode: state.setLayoutMode,
      variantsByTemplate: state.variantsByTemplate,
      activeVariantByTemplate: state.activeVariantByTemplate,
      switchVariant: state.switchVariant,
      deleteVariant: state.deleteVariant,
      renameVariant: state.renameVariant,
      setCreateVariantDialogOpen: state.setCreateVariantDialogOpen,
      setSaveCheckpointDialogOpen: state.setSaveCheckpointDialogOpen,
      isHistorySheetOpen: state.isHistorySheetOpen,
      setHistorySheetOpen: state.setHistorySheetOpen,
      isOwnerAuthenticated: state.isOwnerAuthenticated,
      setSecurityModalOpen: state.setSecurityModalOpen,
      isRecordingModalOpen: state.isRecordingModalOpen,
      setRecordingModalOpen: state.setRecordingModalOpen,
      setCreateComponentDialogOpen: state.setCreateComponentDialogOpen,
      setEditComponentDialogOpen: state.setEditComponentDialogOpen,
      setDependencyModalOpen: state.setDependencyModalOpen,
      isCompiling: state.isCompiling,
      compilerError: state.compilerError,
    }))
  );

  const { isDark, toggleTheme } = useAppTheme();
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedSuccess, setCapturedSuccess] = useState(false);
  const [isMcpConnectOpen, setIsMcpConnectOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const [isVariantMenuOpen, setIsVariantMenuOpen] = useState(false);
  const [confirmDeleteVariantId, setConfirmDeleteVariantId] = useState<string | null>(null);
  const [renamingVariantId, setRenamingVariantId] = useState<string | null>(null);
  const [renameVariantDraft, setRenameVariantDraft] = useState("");
  const [templateSearchQuery, setTemplateSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("All");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const captureTimeoutRef = React.useRef<NodeJS.Timeout | number | null>(null);

  React.useEffect(() => {
    setSoundEnabled(isSoundEnabled());
    return subscribeSoundPreference(setSoundEnabled);
  }, []);

  const activeComp = userComponents?.[currentTemplateId];
  const activeSlug = activeComp
    ? activeComp.repoSlug || activeComp.id
    : currentTemplateId;
  const { lastSyncedEvent } = useMcpLiveSync(activeSlug);
  const isCaptureBlocked =
    isCapturing || capturedSuccess || isCompiling || Boolean(compilerError);

  React.useEffect(() => {
    let successTimer: NodeJS.Timeout | number | undefined;
    const handleCaptured = (e: Event) => {
      const customEvent = e as CustomEvent<{ dataUrl?: string | null; error?: string }>;
      if (captureTimeoutRef.current) {
        clearTimeout(captureTimeoutRef.current);
        captureTimeoutRef.current = null;
      }
      setIsCapturing(false);
      if (customEvent.detail?.dataUrl) {
        if (successTimer) clearTimeout(successTimer);
        setCapturedSuccess(true);
        successTimer = setTimeout(() => {
          setCapturedSuccess(false);
        }, 2000);
      }
    };

    window.addEventListener("studio:preview-captured", handleCaptured);
    return () => {
      window.removeEventListener("studio:preview-captured", handleCaptured);
      if (successTimer) clearTimeout(successTimer);
      if (captureTimeoutRef.current) clearTimeout(captureTimeoutRef.current);
    };
  }, []);

  const handleCapturePreview = () => {
    if (layoutMode === "editor") {
      setLayoutMode("split");
    }
    setCapturedSuccess(false);
    setIsCapturing(true);
    window.dispatchEvent(
      new CustomEvent("studio:request-preview-capture", {
        detail: { componentId: currentTemplateId },
      })
    );
    if (captureTimeoutRef.current) {
      clearTimeout(captureTimeoutRef.current);
    }
    captureTimeoutRef.current = setTimeout(() => {
      setIsCapturing(false);
    }, 10500);
  };

  const templateVariants = variantsByTemplate[currentTemplateId] || [];
  const activeVariantId = activeVariantByTemplate[currentTemplateId];
  const activeVariant =
    templateVariants.find((v) => v.id === activeVariantId) ||
    templateVariants[0] ||
    { id: "default", name: "Default", checkpoints: [] };
  const checkpointCount = activeVariant?.checkpoints?.length || 0;

  const errorCount = terminalLogs.filter((l) => l.type === "error").reduce((acc, l) => acc + l.count, 0);
  const warnCount = terminalLogs.filter((l) => l.type === "warn").reduce((acc, l) => acc + l.count, 0);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key?.toLowerCase() === "s") {
        e.preventDefault();
        saveComponentToProjectRepo?.({ componentId: currentTemplateId });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === "s") {
        e.preventDefault();
        setSaveCheckpointDialogOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setSaveCheckpointDialogOpen, saveComponentToProjectRepo, currentTemplateId]);

  const currentTemplate =
    DEFAULT_TEMPLATES.find((t) => t.id === currentTemplateId) ||
    DEFAULT_TEMPLATES[0];

  const componentName =
    userComponents?.[currentTemplateId]?.name ||
    currentTemplate?.name ||
    "Component Studio";

  const allTemplatesList = React.useMemo(() => {
    const userComps = Object.values(userComponents || {});
    if (userComps.length > 0) {
      return userComps;
    }
    return DEFAULT_TEMPLATES;
  }, [userComponents]);

  const templateCategories = React.useMemo(() => {
    const cats = new Set<string>();
    allTemplatesList.forEach((c) => {
      if (c.category) cats.add(c.category);
    });
    return ["All", ...Array.from(cats)];
  }, [allTemplatesList]);

  const filteredTemplates = React.useMemo(() => {
    const q = templateSearchQuery.trim().toLowerCase();
    return allTemplatesList.filter((comp) => {
      const matchesCategory =
        selectedCategoryFilter === "All" ||
        comp.category?.toLowerCase() === selectedCategoryFilter.toLowerCase();
      if (!matchesCategory) return false;

      if (!q) return true;
      return (
        comp.name?.toLowerCase().includes(q) ||
        comp.description?.toLowerCase().includes(q) ||
        comp.category?.toLowerCase().includes(q)
      );
    });
  }, [allTemplatesList, templateSearchQuery, selectedCategoryFilter]);

  return (
    <header className="studio-glass-header flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-3 sm:px-4 select-none z-30">
      {/* Left: Icon-Only Back Button, Brand Mark & Breadcrumb Selectors */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent shrink-0"
            >
              <Link href="/" aria-label="Back to Component Library">
                <ArrowLeft className="size-4 icon-motion icon-nudge-left" weight="regular" aria-hidden="true" />
                <span className="sr-only">Library</span>
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-sans text-xs">
            Back to Component Library
          </TooltipContent>
        </Tooltip>

        {/* Brand Mark & Unified Logical Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] font-sans min-w-0">
          <AppLogo size="sm" priority />
          <span className="font-semibold text-[13px] tracking-tight text-foreground hidden md:inline shrink-0">
            Comp
          </span>
          <span className="text-muted-foreground/40 font-sans text-[13px] hidden md:inline">/</span>

          {/* Active Template Selector as Breadcrumb Leaf */}
          <div className="flex items-center gap-0.5 min-w-0">
            <DropdownMenu
              open={isTemplateMenuOpen}
              onOpenChange={(open) => {
                setIsTemplateMenuOpen(open);
                if (!open) {
                  setTemplateSearchQuery("");
                  setSelectedCategoryFilter("All");
                }
              }}
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1.5 px-2 text-[13px] font-medium text-foreground hover:bg-accent rounded-md font-sans max-w-[120px] xs:max-w-[150px] sm:max-w-[190px] md:max-w-[220px] truncate"
                    >
                      <Stack className="size-3.5 text-muted-foreground shrink-0" weight="duotone" aria-hidden="true" />
                      <span className="font-medium text-[13px] truncate">{componentName}</span>
                      <CaretDown className="size-3.5 text-muted-foreground shrink-0" weight="regular" aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="font-sans text-xs">Switch component template</TooltipContent>
              </Tooltip>

              <DropdownMenuContent
                align="start"
                className="w-[calc(100vw-2rem)] xs:w-80 sm:w-96 max-w-sm max-h-[75vh] sm:max-h-[80vh] flex flex-col p-0 overflow-hidden rounded-lg font-sans border border-border bg-popover shadow-lg z-50"
              >
                {/* Search & Header Section */}
                <div className="p-2.5 pb-2 border-b border-border shrink-0 space-y-2 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <DropdownMenuLabel className="text-[11px] uppercase font-medium text-muted-foreground tracking-wider p-0 font-sans">
                      Component Templates ({filteredTemplates.length})
                    </DropdownMenuLabel>
                    <AppTooltip label="Edit current component details" side="bottom">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setIsTemplateMenuOpen(false);
                          setEditComponentDialogOpen(true, currentTemplateId);
                        }}
                        className="h-7 text-xs gap-1 px-2 font-sans text-muted-foreground hover:text-foreground hover:bg-accent rounded-md"
                      >
                        <PencilSimple className="size-3.5" weight="regular" aria-hidden="true" />
                        <span>Edit Current</span>
                      </Button>
                    </AppTooltip>
                  </div>

                  {/* Filter Search Input */}
                  <div className="relative">
                    <MagnifyingGlass className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" weight="regular" aria-hidden="true" />
                    <Input
                      value={templateSearchQuery}
                      onChange={(e) => setTemplateSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Search templates or components..."
                      className="h-8 pl-8 pr-8 text-[13px] font-sans rounded-md bg-background border-border"
                    />
                    {templateSearchQuery && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Clear template search"
                        onClick={() => setTemplateSearchQuery("")}
                        className="absolute right-1 top-1/2 -translate-y-1/2 size-6 rounded-md text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3" weight="regular" aria-hidden="true" />
                      </Button>
                    )}
                  </div>

                  {/* Category Filter Pills */}
                  {templateCategories.length > 2 && (
                    <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
                      {templateCategories.map((cat) => {
                        const isCatActive = selectedCategoryFilter.toLowerCase() === cat.toLowerCase();
                        return (
                          <Button
                            key={cat}
                            type="button"
                            variant={isCatActive ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setSelectedCategoryFilter(cat)}
                            className={cn(
                              "h-6 px-2 py-0 text-xs rounded-md font-sans whitespace-nowrap select-none shrink-0",
                              isCatActive
                                ? "font-medium"
                                : "text-muted-foreground hover:text-foreground hover:bg-accent"
                            )}
                          >
                            {cat}
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Scrollable Templates List */}
                <div className="overflow-y-auto overflow-x-hidden flex-1 p-1 max-h-[50vh] space-y-0.5">
                  {filteredTemplates.length === 0 ? (
                    <div className="py-6 text-center text-[13px] text-muted-foreground font-sans">
                      No components found matching &ldquo;{templateSearchQuery}&rdquo;
                    </div>
                  ) : (
                    filteredTemplates.map((comp) => {
                      const isActive = comp.id === currentTemplateId;
                      return (
                        <div
                          key={comp.id}
                          className={cn(
                            "group relative flex items-start justify-between gap-1 rounded-md p-1 hover:bg-accent transition-colors font-sans",
                            isActive && "bg-accent"
                          )}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                              setIsTemplateMenuOpen(false);
                              loadComponent(comp.id);
                              router?.push?.(`/studio/${comp.id}`);
                            }}
                            className="h-auto min-w-0 flex-1 flex-col items-start justify-start gap-0.5 whitespace-normal rounded-md px-1.5 py-1 text-left font-normal hover:bg-transparent"
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={cn(
                                  "text-[13px] truncate max-w-[190px] text-foreground",
                                  isActive ? "font-semibold" : "font-medium"
                                )}
                              >
                                {comp.name}
                              </span>
                              <Badge
                                variant="secondary"
                                className="rounded-md text-[11px] py-0 px-1.5 font-normal font-sans shrink-0"
                              >
                                {comp.category || "Custom"}
                              </Badge>
                              {isActive && (
                                <Badge
                                  variant="outline"
                                  className="rounded-md text-[11px] py-0 px-1.5 font-medium font-sans text-foreground shrink-0"
                                >
                                  Active
                                </Badge>
                              )}
                            </div>
                            {comp.description ? (
                              <span className="line-clamp-2 text-xs text-muted-foreground leading-snug">
                                {comp.description}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground/60 italic">
                                No description provided
                              </span>
                            )}
                          </Button>

                          {/* Quick Edit Action Button for each component */}
                          <div className="flex items-center shrink-0 pt-0.5 opacity-80 sm:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            <AppTooltip
                              label={`Edit ${comp.name} title, description & category`}
                              side="left"
                            >
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => {
                                  setIsTemplateMenuOpen(false);
                                  setEditComponentDialogOpen(true, comp.id);
                                }}
                                aria-label={`Edit ${comp.name}`}
                                className="size-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-background"
                              >
                                <PencilSimple className="size-3.5" weight="regular" aria-hidden="true" />
                              </Button>
                            </AppTooltip>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Footer Action */}
                <div className="p-2 border-t border-border shrink-0 bg-muted/30">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsTemplateMenuOpen(false);
                      setCreateComponentDialogOpen(true);
                    }}
                    className="h-8 text-[13px] gap-1.5 rounded-md font-sans font-medium w-full"
                  >
                    <Plus className="size-3.5" weight="regular" aria-hidden="true" />
                    <span>Create New Component...</span>
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Breadcrumb Direct Edit Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setEditComponentDialogOpen(true, currentTemplateId)}
                  aria-label="Edit active component title and description"
                  className="studio-icon-btn size-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent shrink-0"
                >
                  <PencilSimple className="size-3.5" weight="regular" aria-hidden="true" />
                  <span className="sr-only">Edit details</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                Edit component name &amp; description
              </TooltipContent>
            </Tooltip>
          </div>

          <span className="text-muted-foreground/40 font-sans text-[13px] hidden xs:inline">/</span>

          {/* Variant Switcher Dropdown */}
          <DropdownMenu
            open={isVariantMenuOpen}
            onOpenChange={(open) => {
              setIsVariantMenuOpen(open);
              if (!open) {
                setConfirmDeleteVariantId(null);
                setRenamingVariantId(null);
                setRenameVariantDraft("");
              }
            }}
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5 px-2 text-[13px] font-medium text-foreground hover:bg-accent rounded-md font-sans transition-colors duration-100 max-w-[100px] sm:max-w-[140px] truncate hidden xs:inline-flex"
                  >
                    <GitBranch className="size-3.5 text-muted-foreground shrink-0" weight="regular" aria-hidden="true" />
                    <span className="font-medium text-[13px] truncate">{activeVariant.name}</span>
                    <CaretDown className="size-3.5 text-muted-foreground shrink-0" weight="regular" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom">Switch or create component variants</TooltipContent>
            </Tooltip>

            <DropdownMenuContent align="start" className="w-64 rounded-lg font-sans p-1">
              <DropdownMenuLabel className="text-[11px] uppercase font-medium text-muted-foreground tracking-wider font-sans px-2 py-1.5">
                Component Variants
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-64 overflow-y-auto space-y-0.5 py-0.5">
                {templateVariants.map((v) => {
                  const isActive = v.id === activeVariant.id;
                  const canModify =
                    !isDefaultComponentVariant(v) && templateVariants.length > 1;
                  const isConfirmingDelete = confirmDeleteVariantId === v.id;
                  const isRenaming = renamingVariantId === v.id;

                  if (isRenaming) {
                    return (
                      <div
                        key={v.id}
                        className="flex items-center gap-1 px-1.5 py-1 bg-muted/50 rounded-md"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Input
                          value={renameVariantDraft}
                          onChange={(e) => setRenameVariantDraft(e.target.value)}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === "Enter" && renameVariantDraft.trim()) {
                              e.preventDefault();
                              renameVariant(v.id, renameVariantDraft.trim());
                              setRenamingVariantId(null);
                              setRenameVariantDraft("");
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              setRenamingVariantId(null);
                              setRenameVariantDraft("");
                            }
                          }}
                          placeholder="Variant name"
                          className="h-7 text-[13px] font-sans rounded-md px-2 flex-1 min-w-0"
                          autoFocus
                        />
                        <Button
                          type="button"
                          variant="default"
                          size="icon-sm"
                          disabled={!renameVariantDraft.trim()}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (renameVariantDraft.trim()) {
                              renameVariant(v.id, renameVariantDraft.trim());
                              setRenamingVariantId(null);
                              setRenameVariantDraft("");
                            }
                          }}
                          aria-label={`Confirm rename for ${v.name}`}
                          className="size-7 rounded-md shrink-0"
                        >
                          <Check className="size-3.5" weight="bold" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenamingVariantId(null);
                            setRenameVariantDraft("");
                          }}
                          aria-label="Cancel rename"
                          className="size-7 rounded-md shrink-0"
                        >
                          <X className="size-3.5" weight="regular" aria-hidden="true" />
                        </Button>
                      </div>
                    );
                  }

                  if (isConfirmingDelete) {
                    return (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md bg-destructive/10 border border-destructive/30"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-xs font-sans text-destructive truncate">
                          Delete &ldquo;{v.name}&rdquo;?
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteVariant(v.id);
                              setConfirmDeleteVariantId(null);
                            }}
                            className="h-6 px-2 text-xs rounded-md font-sans"
                          >
                            Delete
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteVariantId(null);
                            }}
                            className="h-6 px-2 text-xs rounded-md font-sans"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={v.id}
                      className={cn(
                        "group flex items-center justify-between gap-1 px-1 py-0.5 rounded-md hover:bg-accent transition-colors",
                        isActive && "bg-accent"
                      )}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          switchVariant(v.id);
                          setIsVariantMenuOpen(false);
                        }}
                        className="h-8 flex-1 min-w-0 justify-start gap-2 px-1.5 rounded-md font-sans text-[13px] hover:bg-transparent"
                      >
                        {isActive ? (
                          <Check className="size-3.5 text-foreground shrink-0" weight="bold" aria-hidden="true" />
                        ) : (
                          <span className="size-3.5 shrink-0" />
                        )}
                        <span className={cn("truncate", isActive && "font-medium text-foreground")}>
                          {v.name}
                        </span>
                        <span className="ml-auto text-[11px] font-sans text-muted-foreground tabular-nums shrink-0">
                          {v.checkpoints?.length || 0} snaps
                        </span>
                      </Button>

                      {canModify && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <AppTooltip label={`Rename variant "${v.name}"`} side="top">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteVariantId(null);
                                setRenamingVariantId(v.id);
                                setRenameVariantDraft(v.name);
                              }}
                              className="size-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-background"
                              aria-label={`Rename variant ${v.name}`}
                            >
                              <PencilSimple className="size-3.5" weight="regular" aria-hidden="true" />
                            </Button>
                          </AppTooltip>
                          <AppTooltip label={`Delete variant "${v.name}"`} side="top">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRenamingVariantId(null);
                                setConfirmDeleteVariantId(v.id);
                              }}
                              className="size-6 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              aria-label={`Delete variant ${v.name}`}
                            >
                              <Trash className="size-3.5" weight="regular" aria-hidden="true" />
                            </Button>
                          </AppTooltip>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setIsVariantMenuOpen(false);
                  setCreateVariantDialogOpen(true);
                }}
                className="gap-2 cursor-pointer rounded-md font-sans text-[13px] font-medium"
              >
                <Plus className="size-3.5" weight="regular" aria-hidden="true" />
                <span>Create Variant...</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>
      </div>

      {/* Center: Icon-Only Layout View Mode Switcher with Sliding Indicator */}
      <div className="hidden md:flex items-center shrink-0">
        <div
          role="group"
          aria-label="Workspace layout view"
          className="relative flex items-center bg-muted p-0.5 rounded-lg"
        >
          {(["split", "editor", "preview"] as const).map((mode) => {
            const isActive = layoutMode === mode;
            const modeLabel =
              mode === "editor" ? "Code" : mode === "split" ? "Split" : "Preview";
            return (
              <Tooltip key={mode}>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setLayoutMode(mode)}
                    aria-label={`${modeLabel} view`}
                    aria-pressed={isActive}
                    className={cn(
                      "relative z-10 flex size-7 items-center justify-center rounded-md text-[13px] font-sans font-medium transition-colors cursor-pointer select-none hover:bg-transparent",
                      isActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="active-header-layout-pill"
                        className="absolute inset-0 rounded-md bg-background shadow-xs z-[-1]"
                        transition={{ type: "spring", bounce: 0, duration: 0.22 }}
                      />
                    )}
                    {mode === "split" && <Columns className="size-4" weight={isActive ? "fill" : "regular"} aria-hidden="true" />}
                    {mode === "editor" && <Code className="size-4" weight={isActive ? "duotone" : "regular"} aria-hidden="true" />}
                    {mode === "preview" && <Eye className="size-4" weight={isActive ? "fill" : "regular"} aria-hidden="true" />}
                    <span className="sr-only">{modeLabel}</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="font-sans text-xs">
                  {modeLabel} View
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>

      {/* Right: Ghost Icon Tools + Text-Labeled Save & Primary Publish Actions */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Capture Preview Button (Only shown in Editor-only mode when CanvasPreview toolbar is hidden) */}
        <div
          className={cn(
            "items-center",
            layoutMode === "editor" ? "hidden md:flex" : "hidden"
          )}
        >
          <AppTooltip
            label="Capture live canvas preview for library card"
            side="bottom"
            wrapDisabled
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCapturePreview}
              disabled={isCapturing || capturedSuccess}
              className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
              aria-label={
                capturedSuccess
                  ? "Preview snapshot saved"
                  : isCapturing
                  ? "Capturing preview snapshot..."
                  : "Capture preview snapshot"
              }
            >
              {capturedSuccess ? (
                <>
                  <Check className="size-4 text-emerald-500" weight="bold" aria-hidden="true" />
                  <span className="sr-only">Saved!</span>
                </>
              ) : isCapturing ? (
                <>
                  <SpinnerGap className="size-4 animate-spin" weight="bold" aria-hidden="true" />
                  <span className="sr-only">Capturing...</span>
                </>
              ) : (
                <>
                  <Camera className="size-4" weight="regular" aria-hidden="true" />
                  <span className="sr-only">Capture</span>
                </>
              )}
            </Button>
          </AppTooltip>
        </div>

        {/* Version History Button (Icon-Only with subtle neutral count badge) */}
        <div className="hidden sm:flex items-center">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setHistorySheetOpen(!isHistorySheetOpen)}
                aria-label="Version History & Snapshots"
                aria-pressed={isHistorySheetOpen}
                className={cn(
                  "studio-icon-btn relative size-8 rounded-md",
                  isHistorySheetOpen
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
              >
                <ClockCounterClockwise className="size-4" weight={isHistorySheetOpen ? "duotone" : "regular"} aria-hidden="true" />
                <span className="sr-only">History</span>
                {checkpointCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="pointer-events-none absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full px-1 py-0 text-[10px] font-sans font-medium tabular-nums bg-foreground text-background"
                  >
                    {checkpointCount}
                  </Badge>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="font-sans text-xs">
              Version History &amp; Snapshots ({checkpointCount})
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Terminal Toggle Button (Icon-Only with live error/warning count badge) */}
        <div className="hidden md:flex items-center">
          <AppTooltip
            label="Toggle Terminal & Dev Console"
            shortcut="Ctrl+`"
            side="bottom"
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTerminal}
              aria-label="Toggle Terminal & Dev Console"
              aria-pressed={isTerminalOpen}
              className={cn(
                "studio-icon-btn relative size-8 rounded-md",
                isTerminalOpen
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              <TerminalWindow className="size-4" weight={isTerminalOpen ? "fill" : "regular"} aria-hidden="true" />
              <span className="sr-only">Terminal</span>
              {errorCount > 0 ? (
                <Badge
                  variant="destructive"
                  className="pointer-events-none absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full px-1 py-0 text-[10px] font-semibold font-sans tabular-nums"
                >
                  {errorCount}
                </Badge>
              ) : warnCount > 0 ? (
                <Badge
                  variant="secondary"
                  className="pointer-events-none absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full px-1 py-0 text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/15 font-sans tabular-nums"
                >
                  {warnCount}
                </Badge>
              ) : null}
            </Button>
          </AppTooltip>
        </div>

        {/* AI Copilot Toggle Button (Icon-Only) */}
        <div className="hidden md:flex items-center">
          <AppTooltip
            label="Toggle Copilot Assistant"
            shortcut="Ctrl+I"
            side="bottom"
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleAiPanel}
              aria-label="Toggle Copilot Assistant (Ctrl+I)"
              aria-pressed={isAiPanelOpen}
              className={cn(
                "studio-icon-btn size-8 rounded-md",
                isAiPanelOpen
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              <Sparkle className="size-4" weight={isAiPanelOpen ? "fill" : "regular"} aria-hidden="true" />
              <span className="sr-only">Copilot</span>
              <kbd className="sr-only">Ctrl+I</kbd>
            </Button>
          </AppTooltip>
        </div>

        {/* Sound & Theme Switchers (Borderless Ghost) */}
        <div className="hidden sm:flex items-center gap-0.5">
          <SoundToggle
            className="border-transparent bg-transparent shadow-none text-muted-foreground hover:text-foreground hover:bg-accent"
            iconClassName="size-4"
          />
          <ThemeToggle
            className="border-transparent bg-transparent shadow-none text-muted-foreground hover:text-foreground hover:bg-accent"
            iconClassName="size-4"
          />
        </div>

        <Separator orientation="vertical" className="hidden sm:block h-4 mx-1" />

        {/* Secondary Action: Save Checkpoint */}
        <AppTooltip label="Save Checkpoint" shortcut="Ctrl+S" side="bottom">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSaveCheckpointDialogOpen(true)}
            aria-label="Save Checkpoint (Ctrl+S)"
            className="h-8 gap-1.5 px-2 lg:px-3 text-[13px] font-medium font-sans shrink-0"
          >
            <BookmarkSimple className="size-4 shrink-0" weight="regular" aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">Save</span>
            <kbd className="sr-only">Ctrl+S</kbd>
          </Button>
        </AppTooltip>

        {/* Primary CTA: Publish & Repo Sync */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="default"
              size="sm"
              onClick={() => setRepoSyncModalOpen?.(true)}
              aria-label="Publish, Export & Repo Sync"
              className="relative h-8 gap-1.5 px-2 sm:px-3 text-[13px] font-medium font-sans shrink-0"
            >
              {repoSyncStatus === "syncing" ? (
                <SpinnerGap className="size-4 animate-spin shrink-0" weight="bold" aria-hidden="true" />
              ) : (
                <FolderSimple className="size-4 shrink-0" weight="duotone" aria-hidden="true" />
              )}
              <span className="sr-only sm:not-sr-only">Publish</span>
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1 right-1 sm:static size-1.5 rounded-full shrink-0",
                  userComponents?.[currentTemplateId]?.savedInRepo &&
                    repoSyncStatus !== "dirty"
                    ? "bg-emerald-500"
                    : repoSyncStatus === "dirty"
                    ? "bg-amber-400"
                    : "hidden"
                )}
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-sans text-xs">
            {userComponents?.[currentTemplateId]?.savedInRepo &&
            repoSyncStatus !== "dirty"
              ? "Saved in Project Repo • Publish, Export & Repo Sync"
              : "Publish, Export & Repo Sync"}
          </TooltipContent>
        </Tooltip>

        {/* Secondary Actions Overflow ("More actions" ...) Menu */}
        <div className="flex items-center">
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
                    aria-label="More actions"
                  >
                    <DotsThree className="size-4" weight="bold" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                More actions &amp; tools
              </TooltipContent>
            </Tooltip>

            <DropdownMenuContent align="end" className="w-60 rounded-lg font-sans">
              <DropdownMenuLabel className="text-[11px] uppercase font-medium text-muted-foreground tracking-wider font-sans">
                Studio Actions
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              {/* Capture Snapshot */}
              <DropdownMenuItem
                onClick={handleCapturePreview}
                disabled={isCaptureBlocked}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                {capturedSuccess ? (
                  <Check className="size-4 text-emerald-500" weight="bold" aria-hidden="true" />
                ) : isCapturing ? (
                  <SpinnerGap className="size-4 animate-spin" weight="bold" aria-hidden="true" />
                ) : (
                  <Camera className="size-4" weight="regular" aria-hidden="true" />
                )}
                <span className="flex-1">
                  {capturedSuccess
                    ? "Snapshot Saved!"
                    : isCapturing
                    ? "Capturing..."
                    : compilerError
                    ? "Fix Error to Capture"
                    : isCompiling
                    ? "Waiting for Preview..."
                    : "Capture Preview"}
                </span>
              </DropdownMenuItem>

              {/* Dependencies */}
              <DropdownMenuItem
                onClick={() => setDependencyModalOpen(true)}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                <Package className="size-4" weight="duotone" aria-hidden="true" />
                <span className="flex-1">Dependencies</span>
              </DropdownMenuItem>

              {/* Direct Save to Project Repo (Ctrl+Shift+S) */}
              <DropdownMenuItem
                onClick={() =>
                  saveComponentToProjectRepo?.({ componentId: currentTemplateId })
                }
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                <BookmarkSimple className="size-4" weight="regular" aria-hidden="true" />
                <span className="flex-1">Save to Project Repo</span>
                <kbd className="px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground">
                  Ctrl+Shift+S
                </kbd>
              </DropdownMenuItem>

              {/* Repo Sync & Publish Modal */}
              <DropdownMenuItem
                onClick={() => setRepoSyncModalOpen?.(true)}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                <FolderSimple className="size-4" weight="duotone" aria-hidden="true" />
                <span className="flex-1">Repo Sync &amp; Publish</span>
                <Badge
                  variant="secondary"
                  className={cn(
                    "h-5 rounded-md px-1.5 text-[11px] font-sans font-medium",
                    userComponents?.[currentTemplateId]?.savedInRepo &&
                      repoSyncStatus !== "dirty"
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  )}
                >
                  {userComponents?.[currentTemplateId]?.savedInRepo &&
                  repoSyncStatus !== "dirty"
                    ? "In Repo"
                    : "Sync"}
                </Badge>
              </DropdownMenuItem>

              {/* Connect MCP */}
              <DropdownMenuItem
                onClick={() => setIsMcpConnectOpen(true)}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                <Cpu className="size-4" weight="duotone" aria-hidden="true" />
                <span className="flex-1">Connect AI via MCP</span>
                {lastSyncedEvent && (
                  <Badge
                    variant="secondary"
                    className="h-5 rounded-md px-1.5 text-[11px] font-sans font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  >
                    Synced
                  </Badge>
                )}
              </DropdownMenuItem>

              {/* Security Shield */}
              <DropdownMenuItem
                onClick={() => setSecurityModalOpen(true)}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                {isOwnerAuthenticated ? (
                  <ShieldCheck className="size-4" weight="duotone" aria-hidden="true" />
                ) : (
                  <Lock className="size-4" weight="duotone" aria-hidden="true" />
                )}
                <span className="flex-1">Security Shield</span>
                <Badge
                  variant="secondary"
                  className={cn(
                    "h-5 rounded-md px-1.5 text-[11px] font-sans font-medium",
                    isOwnerAuthenticated
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  )}
                >
                  {isOwnerAuthenticated ? "Active" : "Locked"}
                </Badge>
              </DropdownMenuItem>

              {/* Video Capture Side Panel */}
              <DropdownMenuItem
                onClick={() => {
                  const nextOpen = !isRecordingModalOpen;
                  if (nextOpen && layoutMode === "editor") {
                    setLayoutMode("split");
                  }
                  setRecordingModalOpen(nextOpen);
                }}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                <VideoCamera className="size-4" weight={isRecordingModalOpen ? "fill" : "regular"} aria-hidden="true" />
                <span className="flex-1">
                  {isRecordingModalOpen
                    ? "Close Video Capture Panel"
                    : "Video Capture Side Panel"}
                </span>
                <kbd className="px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground">
                  Ctrl+Shift+E
                </kbd>
              </DropdownMenuItem>

              {/* Variant Switcher & Create (< xs screens where header variant selector is hidden) */}
              <DropdownMenuSeparator className="xs:hidden" />
              <DropdownMenuLabel className="text-[11px] uppercase font-medium text-muted-foreground tracking-wider font-sans xs:hidden">
                Variants
              </DropdownMenuLabel>
              {templateVariants.map((v) => {
                const isActiveVariant = v.id === activeVariant.id;
                return (
                  <DropdownMenuItem
                    key={v.id}
                    onClick={() => switchVariant(v.id)}
                    className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 xs:hidden"
                  >
                    <GitBranch className="size-4" weight="regular" aria-hidden="true" />
                    <span className="flex-1 truncate">{v.name}</span>
                    {isActiveVariant && (
                      <Check className="size-3.5 text-foreground" weight="bold" aria-hidden="true" />
                    )}
                  </DropdownMenuItem>
                );
              })}
              <DropdownMenuItem
                onClick={() => setCreateVariantDialogOpen(true)}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 xs:hidden"
              >
                <Plus className="size-3.5" weight="regular" aria-hidden="true" />
                <span className="flex-1">Create Variant...</span>
              </DropdownMenuItem>

              {/* Version History */}
              <DropdownMenuItem
                onClick={() => setHistorySheetOpen(!isHistorySheetOpen)}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 sm:hidden"
              >
                <ClockCounterClockwise className="size-4" weight="regular" aria-hidden="true" />
                <span className="flex-1">Version History</span>
                {checkpointCount > 0 && (
                  <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[11px] font-sans tabular-nums">
                    {checkpointCount}
                  </Badge>
                )}
              </DropdownMenuItem>

              {/* Terminal */}
              <DropdownMenuItem
                onClick={toggleTerminal}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 md:hidden"
              >
                <TerminalWindow className="size-4" weight="regular" aria-hidden="true" />
                <span className="flex-1">Terminal</span>
                {errorCount > 0 ? (
                  <Badge variant="destructive" className="h-5 rounded-md px-1.5 text-[11px] font-sans font-semibold tabular-nums">
                    {errorCount}
                  </Badge>
                ) : warnCount > 0 ? (
                  <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/15 font-sans tabular-nums">
                    {warnCount}
                  </Badge>
                ) : null}
              </DropdownMenuItem>

              {/* Copilot Assistant */}
              <DropdownMenuItem
                onClick={() => {
                  const nextOpen = !isAiPanelOpen;
                  toggleAiPanel();
                  window.dispatchEvent(
                    new CustomEvent("studio:set-mobile-tab", {
                      detail: { tab: nextOpen ? "ai" : "preview" },
                    })
                  );
                }}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 md:hidden"
              >
                <Sparkle className="size-4" weight="regular" aria-hidden="true" />
                <span className="flex-1">AI Copilot</span>
                <kbd className="px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground">
                  Ctrl+I
                </kbd>
              </DropdownMenuItem>

              {/* Responsive Layout Mode Switcher (< md screens where desktop split bar is hidden) */}
              <DropdownMenuSeparator className="md:hidden" />
              <DropdownMenuLabel className="text-[11px] uppercase font-medium text-muted-foreground tracking-wider font-sans md:hidden">
                Layout View
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => {
                  setLayoutMode("editor");
                  window.dispatchEvent(
                    new CustomEvent("studio:set-mobile-tab", {
                      detail: { tab: "editor" },
                    })
                  );
                }}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 md:hidden"
              >
                <Code className="size-4" weight="regular" aria-hidden="true" />
                <span className="flex-1">Code Editor</span>
                {layoutMode === "editor" && (
                  <Check className="size-3.5 text-foreground" weight="bold" aria-hidden="true" />
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setLayoutMode("preview");
                  window.dispatchEvent(
                    new CustomEvent("studio:set-mobile-tab", {
                      detail: { tab: "preview" },
                    })
                  );
                }}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 md:hidden"
              >
                <Eye className="size-4" weight="regular" aria-hidden="true" />
                <span className="flex-1">Live Preview</span>
                {layoutMode === "preview" && (
                  <Check className="size-3.5 text-foreground" weight="bold" aria-hidden="true" />
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator className="sm:hidden" />

              {/* Sound & Theme Toggles (< sm screens) */}
              <DropdownMenuItem
                onClick={() => setSoundEnabled(toggleSoundEnabled())}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 sm:hidden"
              >
                {soundEnabled ? (
                  <SpeakerHigh className="size-4" weight="duotone" aria-hidden="true" />
                ) : (
                  <SpeakerSlash className="size-4" weight="regular" aria-hidden="true" />
                )}
                <span>{soundEnabled ? "Mute Sounds" : "Enable Sounds"}</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => toggleTheme(e)}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5 sm:hidden"
              >
                {isDark ? (
                  <Sun className="size-4" weight="duotone" aria-hidden="true" />
                ) : (
                  <Moon className="size-4" weight="duotone" aria-hidden="true" />
                )}
                <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
              </DropdownMenuItem>

              {/* Keyboard Shortcuts */}
              <DropdownMenuItem
                onClick={() => window.dispatchEvent(new CustomEvent("studio:open-shortcuts"))}
                className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5"
              >
                <Keyboard className="size-4" weight="regular" aria-hidden="true" />
                <span className="flex-1">Keyboard Shortcuts</span>
                <kbd className="px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground">
                  ?
                </kbd>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Design System Link */}
              <DropdownMenuItem asChild className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5">
                <Link href="/design-system">
                  <Palette className="size-4" weight="duotone" aria-hidden="true" />
                  <span>Design System</span>
                </Link>
              </DropdownMenuItem>

              {/* 21st.dev Link */}
              <DropdownMenuItem asChild className="gap-2.5 cursor-pointer rounded-md font-sans text-[13px] py-1.5">
                <a href="https://21st.dev" target="_blank" rel="noreferrer">
                  <ArrowSquareOut className="size-4" weight="regular" aria-hidden="true" />
                  <span>Visit 21st.dev</span>
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {isMcpConnectOpen && (
        <McpConnectDialog open={isMcpConnectOpen} onOpenChange={setIsMcpConnectOpen} />
      )}
      {isCommandPaletteOpen && (
        <CommandPaletteDialog
          open={isCommandPaletteOpen}
          onOpenChange={setIsCommandPaletteOpen}
          onOpenMcpConnect={() => setIsMcpConnectOpen(true)}
        />
      )}
      <EditComponentDialog />
      <CreateComponentDialog
        onCreated={(newId) => {
          loadComponent(newId);
          router?.push?.(`/studio/${newId}`);
        }}
      />
    </header>
  );
}
