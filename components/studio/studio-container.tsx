"use client";

import React, { useRef, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import { StudioHeader } from "./studio-header";
import { EditorPanel } from "./editor-panel";
import { CanvasPreview } from "./canvas-preview";
import { SaveCheckpointDialog } from "./save-checkpoint-dialog";
import { CreateVariantDialog } from "./create-variant-dialog";
import { KeyboardShortcutsDialog } from "./keyboard-shortcuts-dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AppTooltip } from "@/components/ui/tooltip";
import { Code, Eye, Sparkles } from "lucide-react";
import { useStudioStore } from "@/lib/store/studio-store";
import { useSyncSecuritySession } from "@/lib/hooks/use-sync-security-session";

// Code-split heavy optional panels & modals so initial Studio workspace stays lightweight
const AiAssistantPanel = dynamic(
  () => import("./ai-assistant-panel").then((mod) => mod.AiAssistantPanel),
  { ssr: false }
);
const TerminalPanel = dynamic(
  () => import("./terminal-panel").then((mod) => mod.TerminalPanel),
  { ssr: false }
);
const DependencyModal = dynamic(
  () => import("./dependency-modal").then((mod) => mod.DependencyModal),
  { ssr: false }
);
const VersionHistorySheet = dynamic(
  () => import("./version-history-sheet").then((mod) => mod.VersionHistorySheet),
  { ssr: false }
);
const SecurityShieldModal = dynamic(
  () => import("./security-shield-modal").then((mod) => mod.SecurityShieldModal),
  { ssr: false }
);
const RepoSyncModal = dynamic(
  () => import("./repo-sync-modal").then((mod) => mod.RepoSyncModal),
  { ssr: false }
);

export interface StudioContainerProps {
  componentId?: string;
}

export function StudioContainer(props: StudioContainerProps = {}) {
  void props.componentId;
  const {
    isAiPanelOpen,
    toggleAiPanel,
    setAiPanelOpen,
    layoutMode,
    setLayoutMode,
    isTerminalOpen,
    isHistorySheetOpen,
    isSaveCheckpointDialogOpen,
    isCreateVariantDialogOpen,
    isDependencyModalOpen,
    isSecurityModalOpen,
    isRepoSyncModalOpen,
    isPublishModalOpen,
    autoSaveToRepo,
    repoSyncStatus,
    currentTemplateId,
    hydrateFromProjectRepo,
    saveComponentToProjectRepo,
    setRecordingModalOpen,
  } = useStudioStore(
    useShallow((state) => ({
      isAiPanelOpen: state.isAiPanelOpen,
      toggleAiPanel: state.toggleAiPanel,
      setAiPanelOpen: state.setAiPanelOpen,
      layoutMode: state.layoutMode,
      setLayoutMode: state.setLayoutMode,
      isTerminalOpen: state.isTerminalOpen,
      isHistorySheetOpen: state.isHistorySheetOpen,
      isSaveCheckpointDialogOpen: state.isSaveCheckpointDialogOpen,
      isCreateVariantDialogOpen: state.isCreateVariantDialogOpen,
      isDependencyModalOpen: state.isDependencyModalOpen,
      isSecurityModalOpen: state.isSecurityModalOpen,
      isRepoSyncModalOpen: state.isRepoSyncModalOpen,
      isPublishModalOpen: state.isPublishModalOpen,
      autoSaveToRepo: state.autoSaveToRepo,
      repoSyncStatus: state.repoSyncStatus,
      currentTemplateId: state.currentTemplateId,
      hydrateFromProjectRepo: state.hydrateFromProjectRepo,
      saveComponentToProjectRepo: state.saveComponentToProjectRepo,
      setRecordingModalOpen: state.setRecordingModalOpen,
    }))
  );

  useSyncSecuritySession();

  useEffect(() => {
    hydrateFromProjectRepo?.();
  }, [hydrateFromProjectRepo]);

  // Debounced auto-save to project repository when edits are made and autoSaveToRepo is on
  useEffect(() => {
    if (!autoSaveToRepo || repoSyncStatus !== "dirty") return;
    const timer = setTimeout(() => {
      saveComponentToProjectRepo?.({ componentId: currentTemplateId });
    }, 1800);
    return () => clearTimeout(timer);
  }, [autoSaveToRepo, repoSyncStatus, currentTemplateId, saveComponentToProjectRepo]);



  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const [workspaceWidth, setWorkspaceWidth] = useState(1280);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview" | "ai">("preview");
  const [splitRatio, setSplitRatio] = useState(46); // Left width percentage relative to split area
  const isDraggingRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  // Observe the real workspace width so split math & adaptive pane rules never rely on raw window size
  useEffect(() => {
    const el = workspaceRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = (width: number) => {
      if (width > 0) setWorkspaceWidth(Math.round(width));
    };
    update(el.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) update(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Adaptive pane tiers (Vercel v0 / Linear style):
  // - >= 1440px (wide): Editor + Preview + Copilot can all breathe side by side
  // - 1024px-1439px (laptop): Max 2 panes; opening Copilot collapses Editor into a slim left rail
  // - 768px-1023px (tablet): Core 2-pane split stays intact; Copilot opens as a slide-over overlay
  const isWideDesktop = workspaceWidth >= 1440;
  const isLaptop = workspaceWidth >= 1024 && workspaceWidth < 1440;
  const isTabletOverlay = workspaceWidth >= 768 && workspaceWidth < 1024;
  const collapseEditorForCopilot =
    isLaptop && isAiPanelOpen && layoutMode === "split";
  const showSplitter =
    layoutMode === "split" && !collapseEditorForCopilot;

  // Allow dragging the center splitter divider (mouse, touch, and pen via Pointer Events)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable in synthetic test environments
    }
    isDraggingRef.current = true;
    setIsDragging(true);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const el = workspaceRef.current;
      const rect = el ? el.getBoundingClientRect() : null;
      const totalWidth = rect && rect.width > 0 ? rect.width : window.innerWidth;
      const offsetX = rect ? e.clientX - rect.left : e.clientX;
      // Subtract docked Copilot width when Copilot sits side-by-side so split ratio maps to actual code+preview space
      const copilotWidth =
        isAiPanelOpen && isWideDesktop
          ? useStudioStore.getState().aiPanelWidth || 360
          : 0;
      const availableWidth = Math.max(400, totalWidth - copilotWidth);
      const newRatio = (offsetX / availableWidth) * 100;
      if (newRatio >= 28 && newRatio <= 72) {
        setSplitRatio(newRatio);
      }
    };

    const stopDragging = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setIsDragging(false);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopDragging);
    window.addEventListener("pointercancel", stopDragging);
    window.addEventListener("blur", stopDragging);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopDragging);
      window.removeEventListener("pointercancel", stopDragging);
      window.removeEventListener("blur", stopDragging);
    };
  }, [isAiPanelOpen, isWideDesktop]);

  // Global shortcuts: Ctrl/Cmd+I for AI Copilot, Ctrl/Cmd+Shift+E for Video Capture side panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
        e.preventDefault();
        const nextOpen = !useStudioStore.getState().isAiPanelOpen;
        toggleAiPanel();
        setMobileTab((prev) =>
          nextOpen ? "ai" : prev === "ai" ? "preview" : prev
        );
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        const latest = useStudioStore.getState();
        const nextOpen = !latest.isRecordingModalOpen;
        if (nextOpen) {
          if (latest.layoutMode === "editor") {
            latest.setLayoutMode("split");
          }
          setMobileTab("preview");
        }
        setRecordingModalOpen(nextOpen);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleAiPanel, setRecordingModalOpen]);

  // Synchronize mobile tab with layoutMode and switch to preview when capture is requested
  useEffect(() => {
    if (layoutMode === "editor") {
      setMobileTab("editor");
    } else if (layoutMode === "preview") {
      setMobileTab("preview");
    }
  }, [layoutMode]);

  useEffect(() => {
    const handleCaptureRequest = () => {
      setMobileTab("preview");
    };
    const handleSetMobileTab = (e: Event) => {
      const tab = (e as CustomEvent<{ tab?: "editor" | "preview" | "ai" }>).detail?.tab;
      if (tab === "editor" || tab === "preview" || tab === "ai") {
        setMobileTab(tab);
      }
    };
    window.addEventListener("studio:request-preview-capture", handleCaptureRequest);
    window.addEventListener("studio:set-mobile-tab", handleSetMobileTab);
    return () => {
      window.removeEventListener(
        "studio:request-preview-capture",
        handleCaptureRequest
      );
      window.removeEventListener("studio:set-mobile-tab", handleSetMobileTab);
    };
  }, []);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground font-sans">
      {/* Top Header */}
      <StudioHeader />

      {/* Mobile Tab Toggle (< md screens) */}
      <div className="flex md:hidden border-b border-border bg-background px-3 py-2">
        <Tabs
          value={mobileTab}
          onValueChange={(val) => {
            const next = val as "editor" | "preview" | "ai";
            setMobileTab(next);
            if (next === "ai") {
              setAiPanelOpen(true);
            } else {
              setAiPanelOpen(false);
              setLayoutMode(next);
            }
          }}
          className="w-full"
        >
          <TabsList className="grid grid-cols-3 w-full h-9">
            <TabsTrigger value="editor" className="gap-1.5 text-[13px]">
              <Code className="size-3.5" />
              <span>Editor</span>
            </TabsTrigger>
            <TabsTrigger value="preview" className="gap-1.5 text-[13px]">
              <Eye className="size-3.5" />
              <span>Preview</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="gap-1.5 text-[13px]">
              <Sparkles className="size-3.5" />
              <span>Copilot</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Main Workspace Body */}
      <main
        id="main-content"
        tabIndex={-1}
        aria-label="Component Studio Workspace"
        className="relative flex flex-1 flex-col overflow-hidden focus:outline-none"
      >
        {/* Full-screen drag overlay to prevent iframe event interception */}
        {isDragging && (
          <div className="fixed inset-0 z-50 cursor-col-resize select-none bg-transparent" />
        )}

        {/* Workspace Split Area (Editor + Splitter + Canvas + Adaptive AI Copilot) */}
        <div
          ref={workspaceRef}
          data-layout-tier={
            isWideDesktop ? "wide" : isLaptop ? "laptop" : "tablet"
          }
          className="relative flex flex-1 overflow-hidden"
        >
          {/* Compact Left Code Swap Rail (laptop 1024-1439px when Copilot + Split are active) */}
          {collapseEditorForCopilot && (
            <div className="hidden md:flex h-full w-9 shrink-0 flex-col items-center border-r border-border bg-card/40 py-2">
              <AppTooltip
                label="Show Code Editor (closes Copilot)"
                shortcut="Ctrl+I"
                side="right"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setAiPanelOpen(false)}
                  aria-label="Show code editor"
                  className="h-auto w-7 flex-col gap-1.5 rounded-md py-2 px-0 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Code className="size-3.5 shrink-0" aria-hidden="true" />
                  <span
                    className="font-sans text-[11px] font-medium tracking-wide"
                    style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                  >
                    Code
                  </span>
                </Button>
              </AppTooltip>
            </div>
          )}

          {/* Primary Code + Preview Split Group (shares flex-1 beside docked Copilot) */}
          <div className="relative flex flex-1 min-w-0 overflow-hidden">
            {/* Editor Column */}
            <div
              style={{
                "--split-width": layoutMode === "editor" ? "100%" : `${splitRatio}%`,
              } as React.CSSProperties}
              className={`h-full flex-col min-w-0 ${
                mobileTab === "editor" ? "flex w-full" : "hidden"
              } ${
                collapseEditorForCopilot
                  ? "md:hidden"
                  : layoutMode === "editor"
                  ? "md:flex md:flex-1"
                  : layoutMode === "preview"
                  ? "md:hidden"
                  : "md:flex md:w-[var(--split-width)] md:min-w-[260px]"
              }`}
            >
              <EditorPanel />
            </div>

            {/* Resizable Splitter Divider (only when both Editor & Preview are side-by-side) */}
            {showSplitter && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-valuenow={Math.round(splitRatio)}
                aria-valuemin={28}
                aria-valuemax={72}
                aria-label="Panel size divider"
                tabIndex={0}
                onPointerDown={handlePointerDown}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") setSplitRatio((r) => Math.max(28, r - 2));
                  if (e.key === "ArrowRight") setSplitRatio((r) => Math.min(72, r + 2));
                  if (e.key === "Home") {
                    e.preventDefault();
                    setSplitRatio(28);
                  }
                  if (e.key === "End") {
                    e.preventDefault();
                    setSplitRatio(72);
                  }
                }}
                className="hidden md:flex relative w-2 shrink-0 cursor-col-resize touch-none items-center justify-center bg-transparent transition-colors duration-150 ease-smooth-out z-20 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <div
                  className={`h-full w-px transition-colors duration-150 ease-smooth-out ${
                    isDragging ? "bg-foreground/30" : "bg-border group-hover:bg-foreground/30"
                  }`}
                />
              </div>
            )}

            {/* Center / Right Column: Canvas Live Preview */}
            <div
              className={`h-full flex-1 overflow-hidden min-w-0 ${
                isHistorySheetOpen || isSaveCheckpointDialogOpen || isCreateVariantDialogOpen
                  ? "pointer-events-none select-none"
                  : ""
              } ${
                mobileTab === "preview" ? "flex w-full" : "hidden"
              } md:flex ${layoutMode === "editor" ? "md:hidden" : "md:min-w-[280px]"}`}
            >
              <CanvasPreview iframeRef={iframeRef} />
            </div>
          </div>

          {/* Desktop AI Assistant Docked Right-Hand Pane (overlay Sheet on 768-1023px tablets) */}
          <AnimatePresence initial={false}>
            {isAiPanelOpen && (
              <>
                {isTabletOverlay && (
                  <motion.div
                    key="tablet-ai-copilot-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => setAiPanelOpen(false)}
                    aria-hidden="true"
                    className="hidden md:block fixed inset-0 top-12 z-30 bg-black/40 backdrop-blur-[1px]"
                  />
                )}
                <motion.div
                  key="desktop-ai-copilot-drawer"
                  initial={isTabletOverlay ? { x: "100%", opacity: 0 } : { width: 0, opacity: 0 }}
                  animate={isTabletOverlay ? { x: 0, opacity: 1 } : { width: "auto", opacity: 1 }}
                  exit={isTabletOverlay ? { x: "100%", opacity: 0 } : { width: 0, opacity: 0 }}
                  transition={{
                    duration: 0.22,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={
                    isTabletOverlay
                      ? "hidden md:flex fixed right-0 top-12 bottom-0 z-40 shadow-2xl bg-background"
                      : "hidden md:flex h-full shrink-0 overflow-hidden bg-background"
                  }
                >
                  <AiAssistantPanel
                    isMobile={false}
                    onClose={() => setAiPanelOpen(false)}
                  />
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* Mobile AI Panel View */}
          {mobileTab === "ai" && (
            <div className="flex md:hidden w-full h-full min-h-0 min-w-0 overflow-hidden">
              <AiAssistantPanel
                isMobile={true}
                onClose={() => {
                  setAiPanelOpen(false);
                  setMobileTab("preview");
                }}
              />
            </div>
          )}
        </div>

        {/* Full-Width Bottom Terminal Shelf */}
        <AnimatePresence initial={false}>
          {isTerminalOpen && (
            <motion.div
              key="studio-terminal-shelf"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <TerminalPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Modals & Dialogs (Conditionally mounted & code-split when closed) */}
      {(isRepoSyncModalOpen || isPublishModalOpen) && <RepoSyncModal />}
      {isDependencyModalOpen && <DependencyModal />}
      {isSaveCheckpointDialogOpen && <SaveCheckpointDialog />}
      {isCreateVariantDialogOpen && <CreateVariantDialog />}
      {isHistorySheetOpen && <VersionHistorySheet />}
      <KeyboardShortcutsDialog />
      {isSecurityModalOpen && <SecurityShieldModal />}
    </div>
  );
}
