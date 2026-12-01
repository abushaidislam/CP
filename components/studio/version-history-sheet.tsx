"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import {
  useStudioStore,
  StudioFileName,
  type StudioFiles,
  type ComponentCheckpoint,
} from "@/lib/store/studio-store";
import { VersionDiffViewer, computeLineDiff } from "./version-diff-viewer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  GitBranch,
  X,
  BookmarkPlus,
  History,
  Eye,
  RotateCcw,
  GitFork,
  Trash2,
  ArrowLeft,
  ChevronDown,
  Check,
  Package,
} from "lucide-react";

const DIFF_FILES: readonly StudioFileName[] = [
  "component.tsx",
  "default.tsx",
  "index.css",
];

/**
 * Safely reads a file from a snapshot/working files map, handling legacy `demo.tsx`
 * aliasing and empty-string `default.tsx` values without losing demo content.
 */
export function resolveSnapshotFile(
  fileMap: Partial<StudioFiles> | undefined,
  fileName: StudioFileName
): string {
  if (!fileMap) return "";
  if (fileName === "default.tsx" || fileName === "demo.tsx") {
    const defVal = fileMap["default.tsx"];
    const demoVal = fileMap["demo.tsx"];
    if (typeof defVal === "string" && defVal.length > 0) return defVal;
    if (typeof demoVal === "string" && demoVal.length > 0) return demoVal;
    return defVal ?? demoVal ?? "";
  }
  return fileMap[fileName] ?? "";
}

/**
 * Sorts checkpoints strictly newest-first by `createdAt` so MCP-appended
 * and Studio-prepended checkpoints render in a consistent chronological order.
 */
export function sortCheckpointsNewestFirst(
  checkpoints: ComponentCheckpoint[]
): ComponentCheckpoint[] {
  return checkpoints
    .map((cp, idx) => ({ cp, idx }))
    .sort((a, b) => {
      const timeDiff = (b.cp.createdAt || 0) - (a.cp.createdAt || 0);
      if (timeDiff !== 0) return timeDiff;
      return a.idx - b.idx;
    })
    .map((entry) => entry.cp);
}

/**
 * Formats checkpoint creation time into a human-friendly relative or date string.
 */
function formatCheckpointDate(createdAt?: number, timestamp?: string): string {
  const date = createdAt ? new Date(createdAt) : timestamp ? new Date(timestamp) : new Date();
  if (isNaN(date.getTime())) {
    return timestamp || "Recently";
  }

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHr / 24);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).format(date);
}

export function VersionHistorySheet() {
  const {
    variantsByTemplate,
    activeVariantByTemplate,
    currentTemplateId,
    isHistorySheetOpen,
    setHistorySheetOpen,
    selectedCheckpointId,
    setSelectedCheckpointId,
    restoreCheckpoint,
    forkCheckpointToNewVariant,
    deleteCheckpoint,
    files,
    dependencies,
    setSaveCheckpointDialogOpen,
  } = useStudioStore(
    useShallow((state) => ({
      variantsByTemplate: state.variantsByTemplate,
      activeVariantByTemplate: state.activeVariantByTemplate,
      currentTemplateId: state.currentTemplateId,
      isHistorySheetOpen: state.isHistorySheetOpen,
      setHistorySheetOpen: state.setHistorySheetOpen,
      selectedCheckpointId: state.selectedCheckpointId,
      setSelectedCheckpointId: state.setSelectedCheckpointId,
      restoreCheckpoint: state.restoreCheckpoint,
      forkCheckpointToNewVariant: state.forkCheckpointToNewVariant,
      deleteCheckpoint: state.deleteCheckpoint,
      files: state.files,
      dependencies: state.dependencies,
      setSaveCheckpointDialogOpen: state.setSaveCheckpointDialogOpen,
    }))
  );

  const [activeDiffFile, setActiveDiffFile] = useState<StudioFileName>("component.tsx");
  const [compareTargetId, setCompareTargetId] = useState<string>("current");
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDiffRestore, setConfirmDiffRestore] = useState(false);
  const [confirmDiffDelete, setConfirmDiffDelete] = useState(false);
  const [forkingId, setForkingId] = useState<string | null>(null);
  const [forkName, setForkName] = useState<string>("");
  const closeBtnRef = React.useRef<HTMLButtonElement | null>(null);

  // Resolve active variant and its checkpoints (consistently newest-first)
  const variants = variantsByTemplate[currentTemplateId] || [];
  const activeVariantId = activeVariantByTemplate[currentTemplateId];
  const activeVariant = variants.find((v) => v.id === activeVariantId) || variants[0];
  const rawCheckpoints = activeVariant?.checkpoints;
  const checkpoints = useMemo(
    () => sortCheckpointsNewestFirst(rawCheckpoints || []),
    [rawCheckpoints]
  );

  // Selected checkpoint for diff comparison
  const selectedCp = checkpoints.find((cp) => cp.id === selectedCheckpointId);

  // Resolve comparison target (defaults to live working files, or another checkpoint)
  const compareTargetCp = useMemo(() => {
    if (compareTargetId === "current") return null;
    if (compareTargetId === selectedCheckpointId) return null;
    return checkpoints.find((cp) => cp.id === compareTargetId) || null;
  }, [compareTargetId, selectedCheckpointId, checkpoints]);

  const compareTargetFiles: Partial<StudioFiles> = compareTargetCp
    ? compareTargetCp.files
    : files;
  const compareTargetDependencies: string[] = compareTargetCp
    ? compareTargetCp.dependencies || []
    : dependencies || [];
  const compareTargetLabel = compareTargetCp
    ? compareTargetCp.name
    : "Current Working";

  // Precompute per-file diff stats for the selected checkpoint so tabs show exact change counts
  const fileDiffStats = useMemo(() => {
    const stats: Record<
      StudioFileName,
      { addedCount: number; removedCount: number; hasChanges: boolean }
    > = {
      "component.tsx": { addedCount: 0, removedCount: 0, hasChanges: false },
      "default.tsx": { addedCount: 0, removedCount: 0, hasChanges: false },
      "demo.tsx": { addedCount: 0, removedCount: 0, hasChanges: false },
      "index.css": { addedCount: 0, removedCount: 0, hasChanges: false },
    };

    if (!selectedCp) return stats;

    for (const fileName of DIFF_FILES) {
      const oldText = resolveSnapshotFile(selectedCp.files, fileName);
      const newText = resolveSnapshotFile(compareTargetFiles, fileName);
      const diff = computeLineDiff(oldText, newText);
      stats[fileName] = {
        addedCount: diff.addedCount,
        removedCount: diff.removedCount,
        hasChanges: diff.addedCount > 0 || diff.removedCount > 0,
      };
    }

    return stats;
  }, [selectedCp, compareTargetFiles]);

  // Compute dependency differences between selected checkpoint and target
  const dependencyDiff = useMemo(() => {
    if (!selectedCp) return { added: [] as string[], removed: [] as string[] };
    const oldSet = new Set(selectedCp.dependencies || []);
    const newSet = new Set(compareTargetDependencies);
    const added = Array.from(newSet).filter((dep) => !oldSet.has(dep));
    const removed = Array.from(oldSet).filter((dep) => !newSet.has(dep));
    return { added, removed };
  }, [selectedCp, compareTargetDependencies]);

  const resetLocalUiState = React.useCallback(() => {
    setConfirmRestoreId(null);
    setConfirmDeleteId(null);
    setConfirmDiffRestore(false);
    setConfirmDiffDelete(false);
    setForkingId(null);
    setCompareTargetId("current");
  }, []);

  // Reset transient confirmations when closing sheet or switching component/variant
  useEffect(() => {
    if (!isHistorySheetOpen) {
      resetLocalUiState();
    }
  }, [isHistorySheetOpen, resetLocalUiState]);

  useEffect(() => {
    resetLocalUiState();
  }, [currentTemplateId, activeVariant?.id, resetLocalUiState]);

  // Reset diff-view confirmations & target when switching inspected checkpoint
  useEffect(() => {
    setConfirmDiffRestore(false);
    setConfirmDiffDelete(false);
    setCompareTargetId("current");
  }, [selectedCheckpointId]);

  const openCheckpointCompare = React.useCallback(
    (cp: ComponentCheckpoint) => {
      setConfirmRestoreId(null);
      setConfirmDeleteId(null);
      setForkingId(null);
      setCompareTargetId("current");

      // Automatically jump to the first file that actually has changes vs current working files
      let preferredFile: StudioFileName = "component.tsx";
      for (const fileName of DIFF_FILES) {
        const oldText = resolveSnapshotFile(cp.files, fileName);
        const newText = resolveSnapshotFile(files, fileName);
        if (oldText.replace(/\r\n/g, "\n") !== newText.replace(/\r\n/g, "\n")) {
          preferredFile = fileName;
          break;
        }
      }
      setActiveDiffFile(preferredFile);
      setSelectedCheckpointId(cp.id);
    },
    [files, setSelectedCheckpointId]
  );

  // Close sheet and reset selected diff checkpoint
  const handleClose = React.useCallback(() => {
    resetLocalUiState();
    setSelectedCheckpointId(null);
    setHistorySheetOpen(false);
  }, [resetLocalUiState, setSelectedCheckpointId, setHistorySheetOpen]);

  // Close sheet on Escape key & move focus into sheet when opened
  useEffect(() => {
    if (!isHistorySheetOpen) return;
    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isHistorySheetOpen, handleClose]);

  const otherCheckpoints = useMemo(
    () => checkpoints.filter((cp) => cp.id !== selectedCheckpointId),
    [checkpoints, selectedCheckpointId]
  );

  return (
    <AnimatePresence>
      {isHistorySheetOpen && (
        <>
          {/* Dark semi-transparent backdrop overlay */}
          <motion.div
            key="version-history-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={handleClose}
            className="fixed inset-0 z-40 bg-black/60 pointer-events-auto"
            aria-hidden="true"
          />

          {/* Drawer container */}
          <motion.div
            key="version-history-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Version History"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%", transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
            transition={{ type: "spring", damping: 30, stiffness: 320, mass: 0.8 }}
            className="fixed inset-y-0 right-0 z-50 flex flex-col bg-background border-l border-border shadow-2xl w-full sm:w-[540px] md:w-[600px] lg:w-[680px] will-change-transform"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <h2 className="font-sans font-semibold text-base text-foreground truncate">
                  Version History
                </h2>
                <Badge variant="outline" className="font-sans text-xs gap-1 shrink-0">
                  <GitBranch className="size-3" />
                  <span className="truncate max-w-[120px]">
                    {activeVariant?.name || "Default"}
                  </span>
                </Badge>
                <Badge variant="secondary" className="font-sans text-xs shrink-0">
                  {`${checkpoints.length} ${checkpoints.length === 1 ? "checkpoint" : "checkpoints"}`}
                </Badge>
              </div>

              <Button
                ref={closeBtnRef}
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={handleClose}
                aria-label="Close version history"
              >
                <X className="size-4" />
              </Button>
            </div>

            {/* View Switching: Diff Inspection View vs Timeline View */}
            {selectedCheckpointId !== null ? (
              /* Diff Inspection View */
              <div className="flex flex-col flex-1 overflow-hidden">
                {/* Diff Header Bar */}
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/70 bg-muted/20 shrink-0 gap-2 flex-wrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setConfirmDiffRestore(false);
                      setConfirmDiffDelete(false);
                      setSelectedCheckpointId(null);
                    }}
                    className="font-sans text-xs gap-1.5"
                  >
                    <ArrowLeft className="size-3.5" />
                    Back to timeline
                  </Button>

                  <span
                    className="font-sans text-xs font-medium truncate max-w-[180px] text-foreground text-center"
                    title={selectedCp?.name}
                  >
                    {selectedCp?.name || "Checkpoint"}
                  </span>

                  {selectedCp && (
                    <div className="flex items-center gap-1.5 ml-auto">
                      {confirmDiffDelete ? (
                        <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              deleteCheckpoint(selectedCp.id);
                              setSelectedCheckpointId(null);
                              setConfirmDiffDelete(false);
                            }}
                            className="font-sans text-xs h-7"
                          >
                            Confirm Delete
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDiffDelete(false)}
                            className="font-sans text-xs h-7"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : confirmDiffRestore ? (
                        <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              restoreCheckpoint(selectedCp.id);
                              setSelectedCheckpointId(null);
                              setConfirmDiffRestore(false);
                            }}
                            className="font-sans text-xs h-7"
                          >
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDiffRestore(false)}
                            className="font-sans text-xs h-7"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              setConfirmDiffDelete(false);
                              setConfirmDiffRestore(true);
                            }}
                            className="font-sans text-xs gap-1.5"
                          >
                            <RotateCcw className="size-3.5" />
                            Restore Checkpoint
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => {
                              setConfirmDiffRestore(false);
                              setConfirmDiffDelete(true);
                            }}
                            className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            aria-label={`Delete checkpoint ${selectedCp.name}`}
                            title={`Delete checkpoint "${selectedCp.name}"`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {!selectedCp ? (
                  <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                    <p className="text-xs text-muted-foreground font-sans mb-3">
                      Checkpoint not found or was removed.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedCheckpointId(null)}
                      className="font-sans text-xs gap-1.5"
                    >
                      <ArrowLeft className="size-3.5" />
                      Back to timeline
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Comparison Target Bar & File Selector Tabs */}
                    <div className="px-4 pt-3 pb-2.5 border-b border-border bg-background/50 shrink-0 space-y-2.5">
                      {/* Compare against selector */}
                      <div className="flex items-center justify-between gap-2 text-xs font-sans">
                        <span className="text-muted-foreground shrink-0">
                          Comparing against:
                        </span>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs font-sans gap-1.5 max-w-[260px]"
                            >
                              <span className="truncate">{compareTargetLabel}</span>
                              <ChevronDown className="size-3 text-muted-foreground shrink-0" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-60 font-sans">
                            <DropdownMenuLabel className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider font-sans">
                              Compare Target
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setCompareTargetId("current")}
                              className="flex items-center justify-between text-xs cursor-pointer font-sans"
                            >
                              <span>Current Working</span>
                              {!compareTargetCp && (
                                <Check className="size-3.5 text-primary shrink-0" />
                              )}
                            </DropdownMenuItem>
                            {otherCheckpoints.length > 0 && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuLabel className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider font-sans">
                                  Other Checkpoints
                                </DropdownMenuLabel>
                                {otherCheckpoints.map((other) => (
                                  <DropdownMenuItem
                                    key={other.id}
                                    onClick={() => setCompareTargetId(other.id)}
                                    className="flex items-center justify-between gap-2 text-xs cursor-pointer font-sans"
                                  >
                                    <span className="truncate">{other.name}</span>
                                    {compareTargetCp?.id === other.id && (
                                      <Check className="size-3.5 text-primary shrink-0" />
                                    )}
                                  </DropdownMenuItem>
                                ))}
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* File selector tabs with per-file change badges */}
                      <Tabs
                        value={activeDiffFile}
                        onValueChange={(val) => setActiveDiffFile(val as StudioFileName)}
                        className="w-full"
                      >
                        <TabsList className="grid grid-cols-3 w-full h-9">
                          {DIFF_FILES.map((fileName) => {
                            const stat = fileDiffStats[fileName];
                            return (
                              <TabsTrigger
                                key={fileName}
                                value={fileName}
                                className="text-xs gap-1.5 px-2"
                              >
                                <span className="font-mono truncate">{fileName}</span>
                                {stat.hasChanges && (
                                  <span className="font-sans text-[10px] font-medium tabular-nums shrink-0 flex items-center gap-0.5">
                                    {stat.addedCount > 0 && (
                                      <span className="text-emerald-600 dark:text-emerald-400">
                                        {`+${stat.addedCount}`}
                                      </span>
                                    )}
                                    {stat.removedCount > 0 && (
                                      <span className="text-rose-600 dark:text-rose-400">
                                        {`-${stat.removedCount}`}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </TabsTrigger>
                            );
                          })}
                        </TabsList>
                      </Tabs>

                      {/* Dependency changes strip (if dependencies differ) */}
                      {(dependencyDiff.added.length > 0 ||
                        dependencyDiff.removed.length > 0) && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-[11px] font-sans">
                          <Package className="size-3 text-muted-foreground shrink-0" />
                          <span className="text-muted-foreground">Dependencies:</span>
                          {dependencyDiff.added.map((dep) => (
                            <Badge
                              key={`dep-add-${dep}`}
                              variant="outline"
                              className="text-[10px] py-0 px-1.5 font-mono border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                            >
                              {`+${dep}`}
                            </Badge>
                          ))}
                          {dependencyDiff.removed.map((dep) => (
                            <Badge
                              key={`dep-rem-${dep}`}
                              variant="outline"
                              className="text-[10px] py-0 px-1.5 font-mono border-rose-500/40 text-rose-600 dark:text-rose-400"
                            >
                              {`-${dep}`}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Diff Viewer container */}
                    <div className="flex-1 overflow-y-auto p-4">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={`${selectedCp.id}:${compareTargetId}:${activeDiffFile}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <VersionDiffViewer
                            oldCode={resolveSnapshotFile(selectedCp.files, activeDiffFile)}
                            newCode={resolveSnapshotFile(compareTargetFiles, activeDiffFile)}
                            filename={activeDiffFile}
                            oldLabel={selectedCp.name}
                            newLabel={compareTargetLabel}
                          />
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </>
                )}
              </div>
            ) : (
              /* Timeline View */
              <div className="flex flex-col flex-1 overflow-hidden">
                {/* Action Bar */}
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/60 bg-muted/20 shrink-0">
                  <span className="text-xs text-muted-foreground font-sans">
                    Snapshots &amp; Checkpoints
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSaveCheckpointDialogOpen(true)}
                    className="font-sans text-xs gap-1.5"
                  >
                    <BookmarkPlus className="size-3.5" />
                    Save Checkpoint
                  </Button>
                </div>

                {checkpoints.length === 0 ? (
                  /* Empty state */
                  <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                    <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-4">
                      <History className="size-6" />
                    </div>
                    <h3 className="text-sm font-medium font-sans text-foreground mb-1">
                      No checkpoints saved yet for this variant.
                    </h3>
                    <p className="text-xs text-muted-foreground font-sans max-w-xs mb-4">
                      Checkpoints allow you to take snapshots of your code and restore them anytime.
                    </p>
                    <Button
                      size="sm"
                      onClick={() => setSaveCheckpointDialogOpen(true)}
                      className="font-sans text-xs gap-1.5"
                    >
                      <BookmarkPlus className="size-3.5" />
                      Create First Checkpoint
                    </Button>
                  </div>
                ) : (
                  /* Scrollable timeline list */
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {checkpoints.map((cp) => {
                      const isConfirmingRestore = confirmRestoreId === cp.id;
                      const isConfirmingDelete = confirmDeleteId === cp.id;
                      const isForking = forkingId === cp.id;

                      return (
                        <div
                          key={cp.id}
                          className="rounded-lg border border-border/60 bg-card p-3.5 hover:border-primary/40 transition-colors shadow-2xs animate-in fade-in duration-150"
                        >
                          {/* Top row */}
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-sans font-medium text-sm text-foreground break-words flex-1">
                              {cp.name}
                            </span>
                            <span className="text-xs text-muted-foreground font-sans shrink-0 whitespace-nowrap">
                              {formatCheckpointDate(cp.createdAt, cp.timestamp)}
                            </span>
                          </div>

                          {/* Description / notes */}
                          {cp.description && (
                            <p className="text-xs text-muted-foreground font-sans mt-1 line-clamp-2">
                              {cp.description}
                            </p>
                          )}

                          {/* Action buttons row */}
                          <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-border/40">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openCheckpointCompare(cp)}
                              className="h-7 text-xs font-sans gap-1 active:scale-[0.98] transition-all duration-100"
                            >
                              <Eye className="size-3" /> Compare
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setForkingId(null);
                                setConfirmDeleteId(null);
                                setConfirmRestoreId(
                                  isConfirmingRestore ? null : cp.id
                                );
                              }}
                              className="h-7 text-xs font-sans gap-1 text-amber-600 dark:text-amber-500 hover:text-amber-500 dark:hover:text-amber-400 active:scale-[0.98] transition-all duration-100"
                            >
                              <RotateCcw className="size-3" /> Restore
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setConfirmRestoreId(null);
                                setConfirmDeleteId(null);
                                if (isForking) {
                                  setForkingId(null);
                                } else {
                                  setForkingId(cp.id);
                                  setForkName(`Fork of ${cp.name}`);
                                }
                              }}
                              className="h-7 text-xs font-sans gap-1 active:scale-[0.98] transition-all duration-100"
                            >
                              <GitFork className="size-3" /> Fork
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setConfirmRestoreId(null);
                                setForkingId(null);
                                setConfirmDeleteId(
                                  isConfirmingDelete ? null : cp.id
                                );
                              }}
                              className="h-7 text-xs font-sans gap-1 text-destructive hover:text-destructive ml-auto active:scale-[0.98] transition-all duration-100"
                              aria-label={`Delete checkpoint ${cp.name}`}
                            >
                              <Trash2 className="size-3" />
                            </Button>
                          </div>

                          {/* Inline confirmation for Restore */}
                          <AnimatePresence>
                            {isConfirmingRestore && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden mt-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 flex flex-col gap-2"
                              >
                                <p className="text-xs text-amber-600 dark:text-amber-400 font-sans">
                                  Restore this checkpoint? Unsaved working changes will be replaced.
                                </p>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => {
                                      restoreCheckpoint(cp.id);
                                      setSelectedCheckpointId(null);
                                      setConfirmRestoreId(null);
                                    }}
                                    className="font-sans text-xs h-7 active:scale-[0.98] transition-transform duration-100"
                                  >
                                    Yes, Restore
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setConfirmRestoreId(null)}
                                    className="font-sans text-xs h-7 active:scale-[0.98] transition-transform duration-100"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Inline confirmation for Delete */}
                          <AnimatePresence>
                            {isConfirmingDelete && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden mt-2.5 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 flex flex-col gap-2"
                              >
                                <p className="text-xs text-destructive font-sans">
                                  Delete checkpoint &ldquo;{cp.name}&rdquo;? This snapshot will be permanently removed.
                                </p>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => {
                                      deleteCheckpoint(cp.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="font-sans text-xs h-7 active:scale-[0.98] transition-transform duration-100"
                                  >
                                    Yes, Delete
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="font-sans text-xs h-7 active:scale-[0.98] transition-transform duration-100"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Inline prompt for Fork */}
                          <AnimatePresence>
                            {isForking && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden mt-2.5 rounded-md border border-border/80 bg-muted/40 p-2.5 flex flex-col gap-2"
                              >
                                <label
                                  htmlFor={`fork-input-${cp.id}`}
                                  className="text-xs font-medium text-foreground font-sans"
                                >
                                  New Variant Name
                                </label>
                                <Input
                                  id={`fork-input-${cp.id}`}
                                  value={forkName}
                                  onChange={(e) => setForkName(e.target.value)}
                                  className="h-8 text-xs font-sans transition-all duration-150"
                                  placeholder="Variant name..."
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && forkName.trim()) {
                                      e.preventDefault();
                                      forkCheckpointToNewVariant(cp.id, forkName.trim());
                                      setForkingId(null);
                                    } else if (e.key === "Escape") {
                                      e.stopPropagation();
                                      setForkingId(null);
                                    }
                                  }}
                                />
                                <div className="flex items-center gap-2">
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      if (forkName.trim()) {
                                        forkCheckpointToNewVariant(cp.id, forkName.trim());
                                        setForkingId(null);
                                      }
                                    }}
                                    disabled={!forkName.trim()}
                                    className="font-sans text-xs h-7 active:scale-[0.98] transition-transform duration-100"
                                  >
                                    Create Fork
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setForkingId(null)}
                                    className="font-sans text-xs h-7 active:scale-[0.98] transition-transform duration-100"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
