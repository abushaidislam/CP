"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStudioStore, StudioFileName } from "@/lib/store/studio-store";
import { CodeEditor } from "./code-editor";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AppTooltip,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  FileCode2,
  FileText,
  Palette,
  AlignLeft,
  Package,
  RotateCcw,
  Check,
  AlertCircle,
  Loader2,
  Copy,
  MoreHorizontal,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function EditorPanel() {
  const {
    currentTemplateId,
    activeVariantByTemplate,
    files,
    activeTab,
    dependencies,
    compilerError,
    updateFile,
    setActiveTab,
    resetCurrentTemplate,
    setDependencyModalOpen,
    toggleTerminal,
  } = useStudioStore(
    useShallow((state) => ({
      currentTemplateId: state.currentTemplateId,
      activeVariantByTemplate: state.activeVariantByTemplate,
      files: state.files,
      activeTab: state.activeTab,
      dependencies: state.dependencies,
      compilerError: state.compilerError,
      updateFile: state.updateFile,
      setActiveTab: state.setActiveTab,
      resetCurrentTemplate: state.resetCurrentTemplate,
      setDependencyModalOpen: state.setDependencyModalOpen,
      toggleTerminal: state.toggleTerminal,
    }))
  );

  const activeVariantId = activeVariantByTemplate?.[currentTemplateId] || "default";

  const [isFormatting, setIsFormatting] = useState(false);
  const [formatSuccess, setFormatSuccess] = useState(false);
  const [formatError, setFormatError] = useState<string | null>(null);

  // Global shortcut to toggle terminal (Ctrl+` or Cmd+`)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "`") {
        e.preventDefault();
        toggleTerminal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleTerminal]);

  const tabs: Array<{
    id: StudioFileName;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "component.tsx",
      label: "component.tsx",
      shortLabel: "component",
      icon: <FileCode2 className="size-3.5 text-muted-foreground" />,
    },
    {
      id: "default.tsx",
      label: "default.tsx",
      shortLabel: "default",
      icon: <FileText className="size-3.5 text-muted-foreground" />,
    },
    {
      id: "index.css",
      label: "index.css",
      shortLabel: "css",
      icon: <Palette className="size-3.5 text-muted-foreground" />,
    },
  ];

  const [copied, setCopied] = useState(false);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const effectiveTab = (activeTab === "demo.tsx" ? "default.tsx" : activeTab) as StudioFileName;

  const resolveFileContent = (tab: StudioFileName): string => {
    if (tab === "default.tsx" || tab === "demo.tsx") {
      return files["default.tsx"] ?? files["demo.tsx"] ?? "";
    }
    return files[tab] ?? "";
  };

  const handleCopyFor21st = async () => {
    const content = resolveFileContent(effectiveTab);
    if (!content) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy code to clipboard.");
    }
  };

  const handleFormat = useCallback(async () => {
    const latestState = useStudioStore.getState();
    const startTemplateId = latestState.currentTemplateId;
    const startVariantId =
      latestState.activeVariantByTemplate?.[startTemplateId] || "default";
    const tab = latestState.activeTab;

    const isSameTarget = () => {
      const currentState = useStudioStore.getState();
      const currentVariantId =
        currentState.activeVariantByTemplate?.[currentState.currentTemplateId] ||
        "default";
      return (
        currentState.currentTemplateId === startTemplateId &&
        currentVariantId === startVariantId &&
        currentState.activeTab === tab
      );
    };

    try {
      setIsFormatting(true);
      setFormatError(null);
      const code =
        tab === "default.tsx" || tab === "demo.tsx"
          ? latestState.files["default.tsx"] ?? latestState.files["demo.tsx"] ?? ""
          : latestState.files[tab] ?? "";

      const res = await fetch("/api/format-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Studio-Client": "component-studio",
        },
        body: JSON.stringify({
          code,
          filename: tab,
        }),
      });

      const data = await res.json();
      if (!isSameTarget()) {
        toast.info("Format skipped because the active file changed.");
        return;
      }
      if (res.ok && data.formatted) {
        updateFile(tab, data.formatted);
        setFormatSuccess(true);
        setTimeout(() => setFormatSuccess(false), 2000);
      } else {
        setFormatError(
          data?.error || "Unable to format code due to a syntax error."
        );
      }
    } catch (err) {
      if (!isSameTarget()) {
        return;
      }
      console.error("Format error", err);
      setFormatError(
        err instanceof Error ? err.message : "Failed to format code."
      );
    } finally {
      setIsFormatting(false);
    }
  }, [updateFile]);

  const currentFileContent = resolveFileContent(effectiveTab);

  const handleEditorChange = useCallback(
    (newVal: string) => {
      if (newVal === currentFileContent) return;
      if (formatError) setFormatError(null);
      updateFile(effectiveTab, newVal);
    },
    [effectiveTab, currentFileContent, updateFile, formatError]
  );

  const lineCount = currentFileContent.split("\n").length;

  return (
    <div className="@container flex h-full w-full min-w-0 flex-col overflow-hidden border-r-0 md:border-r border-border bg-background">
      {/* File Tabs Header */}
      <div className="studio-toolbar-surface flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-2.5 @[420px]:px-3 select-none overflow-hidden">
        {/* Left: File Navigation with sliding active pill & Line Count Badge */}
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <div
            role="tablist"
            aria-label="Component source files"
            className="relative flex items-center bg-muted p-0.5 rounded-lg min-w-0 max-w-full overflow-x-auto scrollbar-none"
          >
            {tabs.map((tab) => {
              const isActive = effectiveTab === tab.id || activeTab === tab.id;
              return (
                <Button
                  key={tab.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={tab.label}
                  onClick={() => setActiveTab(tab.id as StudioFileName)}
                  className={cn(
                    "relative z-10 flex h-7 shrink-0 items-center gap-1.5 px-2 @[420px]:px-2.5 text-xs font-sans whitespace-nowrap transition-colors cursor-pointer select-none rounded-md hover:bg-transparent",
                    isActive
                      ? "text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-editor-file-tab-pill"
                      className="absolute inset-0 rounded-md bg-background shadow-xs z-[-1]"
                      transition={{ type: "spring", bounce: 0, duration: 0.2 }}
                    />
                  )}
                  <span className="shrink-0">{tab.icon}</span>
                  <span className="hidden @[420px]:inline font-mono text-xs">{tab.label}</span>
                  <span className="@[420px]:hidden font-mono text-xs">{tab.shortLabel}</span>
                </Button>
              );
            })}
          </div>

          <Badge
            variant="secondary"
            className="hidden @[540px]:inline-flex h-6 rounded-md px-2 text-xs font-sans font-normal text-muted-foreground tabular-nums whitespace-nowrap shrink-0"
          >
            {lineCount} lines
          </Badge>
        </div>

        {/* Right: Pure Icon-Only Action Controls */}
        <div className="flex items-center gap-1 shrink-0 pl-1 z-10">
          {/* Format (Prettier) - Icon-Only */}
          <AppTooltip
            label="Auto-format code with Prettier"
            shortcut="Shift+Alt+F"
            side="bottom"
            wrapDisabled
          >
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleFormat}
              disabled={isFormatting}
              aria-label="Format code with Prettier"
              className="studio-icon-btn size-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
            >
              {isFormatting ? (
                <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
              ) : formatSuccess ? (
                <Check className="size-3.5 text-emerald-500" />
              ) : (
                <AlignLeft className="size-3.5" />
              )}
              <span className="sr-only">Format</span>
            </Button>
          </AppTooltip>

          {/* Dependencies Button - Icon-Only with micro count badge */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setDependencyModalOpen(true)}
                aria-label="Configure NPM packages"
                className="studio-icon-btn relative hidden @[350px]:inline-flex size-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
              >
                <Package className="size-3.5" />
                <span className="sr-only">Packages</span>
                {dependencies.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="pointer-events-none absolute -top-1 -right-1 h-3.5 min-w-3.5 rounded-full px-1 py-0 text-[10px] font-sans font-semibold leading-none tabular-nums bg-foreground text-background"
                  >
                    {dependencies.length}
                  </Badge>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="font-sans text-xs">
              Configure NPM dependencies ({dependencies.length})
            </TooltipContent>
          </Tooltip>

          {/* Reset Template Button - Icon-Only */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setIsResetDialogOpen(true)}
                aria-label="Reset template"
                className="studio-icon-btn hidden @[500px]:inline-flex size-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="font-sans text-xs">
              Reset code to starter blueprint
            </TooltipContent>
          </Tooltip>

          {/* Tablet & Compact Overflow (...) Menu */}
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="More editor options"
                    className="studio-icon-btn size-7 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <MoreHorizontal className="size-3.5" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                More options
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-56 rounded-lg font-sans">
              <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-sans text-muted-foreground flex items-center justify-between">
                <span>Editor Options</span>
                <span className="text-[11px] text-muted-foreground font-normal normal-case tracking-normal tabular-nums">
                  {lineCount} lines
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDependencyModalOpen(true)}
                className="flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Package className="size-3.5 text-muted-foreground" />
                  <span>Packages</span>
                </span>
                <Badge
                  variant="secondary"
                  className="h-5 min-w-5 px-1.5 rounded-md text-[11px] font-sans font-medium tabular-nums"
                >
                  {dependencies.length}
                </Badge>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleFormat}
                disabled={isFormatting}
                className="flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <AlignLeft className="size-3.5 text-muted-foreground" />
                  <span>Format Code</span>
                </span>
                <kbd className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-sm border border-border">
                  Shift+Alt+F
                </kbd>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setIsResetDialogOpen(true)}
                className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset Starter Blueprint</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Compiler / Format Error Notification Banner with smooth exit */}
      <AnimatePresence initial={false}>
        {(compilerError || formatError) && (
          <motion.div
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-center justify-between gap-2 border-b border-destructive/20 bg-destructive/10 px-3 py-1.5 text-xs text-destructive"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="size-3.5 shrink-0" />
                <span className="truncate text-[11px] font-sans">
                  {formatError ? `Format error: ${formatError}` : compilerError}
                </span>
              </div>
              {formatError && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setFormatError(null)}
                  aria-label="Dismiss format error"
                  className="size-5 rounded-md text-destructive hover:bg-destructive/15 shrink-0"
                >
                  <X className="size-3" />
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 21st.dev Breadcrumb File Path Header (Container-Responsive) */}
      <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-2.5 @[420px]:px-3 font-mono text-xs text-muted-foreground select-none overflow-hidden">
        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden whitespace-nowrap">
          {effectiveTab === "index.css" ? (
            <span className="font-bold text-muted-foreground shrink-0">#</span>
          ) : (
            <svg
              className="size-3.5 text-muted-foreground shrink-0"
              viewBox="-11.5 -10.23174 23 20.46348"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <circle cx="0" cy="0" r="2.05" fill="currentColor" stroke="none" />
              <ellipse rx="11" ry="4.2" />
              <ellipse rx="11" ry="4.2" transform="rotate(60)" />
              <ellipse rx="11" ry="4.2" transform="rotate(120)" />
            </svg>
          )}
          {/* Full project/sandbox prefix on wide editor containers */}
          <span className="hidden @[480px]:inline-flex items-center gap-1.5 shrink-0">
            <span className="opacity-70">project</span>
            <span className="opacity-40">/</span>
            <span className="opacity-70">sandbox</span>
            <span className="opacity-40">/</span>
          </span>
          {/* Compact ellipsis root indicator on narrower split widths */}
          <span className="@[480px]:hidden inline-flex items-center gap-1.5 shrink-0 opacity-50">
            <span>…</span>
            <span className="opacity-60">/</span>
          </span>
          <span className="hidden @[340px]:inline-flex items-center gap-1.5 shrink-0">
            <span className="opacity-70">src</span>
            <span className="opacity-40">/</span>
          </span>
          {effectiveTab === "component.tsx" && (
            <>
              <span className="hidden @[410px]:inline-flex items-center gap-1.5 shrink-0">
                <span className="opacity-70">components</span>
                <span className="opacity-40">/</span>
                <span className="opacity-70">ui</span>
                <span className="opacity-40">/</span>
              </span>
              <span className="font-semibold text-foreground truncate min-w-0">
                component.tsx
              </span>
            </>
          )}
          {(effectiveTab === "default.tsx" || effectiveTab === "demo.tsx") && (
            <>
              <span className="hidden @[380px]:inline-flex items-center gap-1.5 shrink-0">
                <span className="opacity-70">demos</span>
                <span className="opacity-40">/</span>
              </span>
              <span className="font-semibold text-foreground truncate min-w-0">
                default.tsx
              </span>
            </>
          )}
          {effectiveTab === "index.css" && (
            <span className="font-semibold text-foreground truncate min-w-0">
              index.css
            </span>
          )}
        </div>

        {/* Right: 1-Click Copy for 21st.dev Button & Non-Wrapping Line Count */}
        <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap pl-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleCopyFor21st}
                aria-label="Copy for 21st.dev"
                className="studio-icon-btn size-6 shrink-0 rounded-md text-muted-foreground hover:text-foreground"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-500" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span className="sr-only">{copied ? "Copied!" : "Copy for 21st.dev"}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="font-sans text-xs">
              {copied ? "Copied to clipboard!" : "Copy file code for 21st.dev"}
            </TooltipContent>
          </Tooltip>
          <span className="text-[11px] font-sans text-muted-foreground tabular-nums whitespace-nowrap hidden @[300px]:inline">
            {lineCount} lines
          </span>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 relative overflow-hidden bg-background min-h-0">
        <CodeEditor
          key={`${currentTemplateId}::${activeVariantId}::${effectiveTab}`}
          filename={effectiveTab}
          value={currentFileContent}
          onChange={handleEditorChange}
          onFormat={handleFormat}
        />
      </div>

      {/* Clean Status Footer */}
      <div className="studio-toolbar-surface flex h-7 shrink-0 items-center justify-between gap-2 border-t border-border bg-background px-2.5 @[420px]:px-3 text-xs text-muted-foreground select-none overflow-hidden whitespace-nowrap">
        <div className="flex items-center gap-2 text-[11px] min-w-0 overflow-hidden">
          <span className="text-foreground font-mono text-[11px] font-medium truncate">
            {activeTab}
          </span>
          <span className="text-border shrink-0">•</span>
          <span className="font-sans tabular-nums shrink-0">{lineCount} lines</span>
        </div>

        <div className="flex items-center gap-2 text-[11px] shrink-0">
          <span className="hidden @[320px]:inline">TypeScript</span>
          <span className="text-border hidden @[320px]:inline">•</span>
          <span>UTF-8</span>
        </div>
      </div>

      {/* Reset Template Confirmation Dialog */}
      <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset to starter blueprint?</AlertDialogTitle>
            <AlertDialogDescription>
              This replaces all unsaved edits in the current component files with
              the original starter blueprint. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                resetCurrentTemplate();
                setIsResetDialogOpen(false);
              }}
            >
              Reset Code
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
