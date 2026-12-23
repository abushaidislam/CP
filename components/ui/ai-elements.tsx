"use client";

import * as React from "react";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  FileCode,
  GitPullRequest,
  Check,
  X,
  RotateCcw,
  Copy,
  Eye,
  Code2,
  ImagePlus,
  Cpu,
  ShieldCheck,
  Sparkles,
  Terminal,
  Clock,
  Square,
  Slash,
  BookmarkPlus,
  PackagePlus,
  Layers,
} from "lucide-react";
import type { AiReasoningStepCategory } from "@/lib/ai/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { copyToClipboard } from "@/lib/clipboard";
import {
  AppTooltip,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  TraceCollapsible,
  TraceCollapsibleTrigger,
  TraceCollapsibleContent,
} from "@/components/ui/trace";
import type { AttachedImage, AttachedCodeSnippet } from "@/lib/store/studio-store";

// ==========================================
// 1. REASONING (Detailed Architectural AI Work & Thinking Pipeline)
// ==========================================
export interface ReasoningStep {
  title: string;
  description?: string;
  detail?: string;
  category?: AiReasoningStepCategory;
  items?: string[];
  status: "done" | "running" | "pending";
}

export interface ReasoningProps {
  children?: React.ReactNode;
  summary?: string;
  isStreaming?: boolean;
  durationSeconds?: number;
  defaultOpen?: boolean;
  activeStep?: string;
  steps?: ReasoningStep[];
  className?: string;
}

function inferStepCategory(
  step: ReasoningStep,
  idx: number
): AiReasoningStepCategory {
  if (step.category) return step.category;
  const text = `${step.title} ${step.description || ""} ${step.detail || ""}`.toLowerCase();
  if (text.includes("registry") || text.includes("reference") || text.includes("preview.png") || text.includes("visual ground")) {
    return "reference";
  }
  if (text.includes("read") || text.includes("workspace") || text.includes("context") || text.includes("file")) {
    return "context";
  }
  if (text.includes("ast") || text.includes("prop") || text.includes("export") || text.includes("inspect") || text.includes("struct")) {
    return "ast";
  }
  if (text.includes("audit") || text.includes("standard") || text.includes("21st") || text.includes("compliance") || text.includes("theme") || text.includes("evaluat")) {
    return "audit";
  }
  if (text.includes("verif") || text.includes("sandbox") || text.includes("diff") || text.includes("compil") || text.includes("repair")) {
    return "verify";
  }
  if (text.includes("synthes") || text.includes("draft") || text.includes("generat") || text.includes("modif") || text.includes("code")) {
    return "synthesis";
  }
  const fallbackOrder: AiReasoningStepCategory[] = [
    "context",
    "reference",
    "ast",
    "audit",
    "synthesis",
    "verify",
  ];
  return fallbackOrder[idx % fallbackOrder.length];
}

function deriveStepItems(step: ReasoningStep, category: AiReasoningStepCategory): string[] {
  if (Array.isArray(step.items) && step.items.length > 0) {
    return step.items;
  }
  const desc = step.description || "";
  const derived: string[] = [];

  if (desc.includes("component.tsx")) derived.push("File: component.tsx");
  if (desc.includes("default.tsx")) derived.push("Demo: default.tsx");
  if (desc.includes("index.css")) derived.push("Styles: index.css");
  if (desc.toLowerCase().includes("props") || desc.toLowerCase().includes("interface")) {
    derived.push("AST: TypeScript Props");
  }
  if (desc.includes("cn()")) derived.push("Rule: cn() className merge");
  if (desc.toLowerCase().includes("dark") || desc.toLowerCase().includes("theme")) {
    derived.push("Theme: Dark & Light tokens");
  }
  if (desc.toLowerCase().includes("21st.dev") || desc.toLowerCase().includes("guideline")) {
    derived.push("Audit: 21st.dev compliance");
  }

  if (derived.length === 0) {
    switch (category) {
      case "context":
        return ["Workspace files loaded", "Context synchronized"];
      case "reference":
        return ["Registry index scanned", "Visual craft calibrated"];
      case "ast":
        return ["Exports & JSX tree", "Props interface check"];
      case "audit":
        return ["21st.dev standards", "Tailwind token audit"];
      case "synthesis":
        return ["Architectural synthesis", "Type-safe implementation"];
      case "verify":
        return ["Sucrase compile check", "Diff verification"];
    }
  }
  return derived.slice(0, 4);
}

function renderStepCategoryIcon(
  category: AiReasoningStepCategory,
  className?: string
) {
  switch (category) {
    case "context":
      return <FileCode className={cn("size-3.5", className)} />;
    case "reference":
      return <Layers className={cn("size-3.5", className)} />;
    case "ast":
      return <Cpu className={cn("size-3.5", className)} />;
    case "audit":
      return <ShieldCheck className={cn("size-3.5", className)} />;
    case "synthesis":
      return <Sparkles className={cn("size-3.5", className)} />;
    case "verify":
      return <Terminal className={cn("size-3.5", className)} />;
  }
}

export function Reasoning({
  children,
  summary,
  isStreaming = false,
  durationSeconds,
  defaultOpen = true,
  activeStep,
  steps = [],
  className,
}: ReasoningProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen || isStreaming);

  React.useEffect(() => {
    if (isStreaming) {
      setIsOpen(true);
    } else {
      setIsOpen(defaultOpen);
    }
  }, [isStreaming, defaultOpen]);

  const completedStepsCount = React.useMemo(
    () => steps.filter((s) => s.status === "done").length,
    [steps]
  );

  const currentRunningStep = React.useMemo(
    () =>
      steps.find((s) => s.status === "running") ||
      steps.filter((s) => s.status !== "pending").slice(-1)[0] ||
      steps[0],
    [steps]
  );

  const displaySteps = React.useMemo(
    () => (isStreaming ? steps : steps.filter((s) => s.status !== "pending")),
    [steps, isStreaming]
  );

  return (
    <div
      className={cn(
        "w-full my-1.5 rounded-lg border border-border/80 bg-card/60 overflow-hidden select-none font-sans transition-colors",
        isStreaming && "border-primary/40 bg-card/85",
        className
      )}
    >
      <TraceCollapsible open={isOpen} onOpenChange={setIsOpen}>
        {/* Top Pipeline Header Bar */}
        <TraceCollapsibleTrigger
          hideChevron={true}
          className="group/trigger flex w-full items-center justify-between gap-2 px-3 py-2 text-left bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div
              className="t-icon-swap shrink-0"
              data-state={isStreaming ? "a" : "b"}
            >
              <span
                className="t-icon flex size-5 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary"
                data-icon="a"
              >
                <Loader2 className="size-3 animate-spin" />
              </span>
              <span
                className="t-icon flex size-5 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                data-icon="b"
              >
                <CheckCircle2 className="size-3" />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground shrink-0">
                  {isStreaming ? "AI WORK PIPELINE" : "AI EXECUTION TRACE"}
                </span>
                <span className="text-border select-none">·</span>
                {isStreaming ? (
                  <span
                    className="t-shimmer text-xs font-semibold truncate font-sans"
                    data-text={activeStep || currentRunningStep?.title || "Analyzing component..."}
                  >
                    {activeStep || currentRunningStep?.title || "Analyzing component..."}
                  </span>
                ) : (
                  <span className="text-xs font-semibold truncate font-sans text-foreground">
                    {`Completed ${displaySteps.length} work step${displaySteps.length === 1 ? "" : "s"}`}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge
              variant="outline"
              className={cn(
                "rounded-md px-1.5 py-0 text-[10px] font-sans tabular-nums border-border/80",
                isStreaming
                  ? "bg-primary/10 text-primary border-primary/30"
                  : "bg-background/80 text-muted-foreground"
              )}
            >
              {isStreaming
                ? `${Math.min(completedStepsCount + 1, Math.max(1, steps.length))}/${Math.max(1, steps.length)} ACTIVE`
                : `${displaySteps.length}/${displaySteps.length} DONE`}
            </Badge>

            {durationSeconds !== undefined && durationSeconds > 0 && (
              <Badge
                variant="outline"
                className="rounded-md px-1.5 py-0 text-[10px] font-sans text-muted-foreground tabular-nums bg-background/80 border-border/70"
              >
                <Clock className="size-2.5 text-muted-foreground/70" />
                {durationSeconds}s
              </Badge>
            )}

            <div className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground group-hover/trigger:text-foreground font-sans pl-0.5">
              <span className="hidden @[380px]:inline">
                {isOpen ? "Hide" : "Steps"}
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 text-muted-foreground/70 transition-transform duration-[var(--acc-chevron)] ease-[var(--acc-ease)]",
                  isOpen && "rotate-180"
                )}
              />
            </div>
          </div>
        </TraceCollapsibleTrigger>

        {/* Segmented Determinate Progress Bar */}
        {steps.length > 0 && (
          <div
            aria-hidden="true"
            style={{
              gridTemplateColumns: `repeat(${Math.max(1, steps.length)}, minmax(0, 1fr))`,
            }}
            className="grid gap-0.5 h-1 w-full bg-border/40 px-0.5"
          >
            {steps.map((st, idx) => (
              <div
                key={idx}
                className={cn(
                  "h-full transition-colors duration-300",
                  st.status === "done"
                    ? "bg-emerald-500/80"
                    : st.status === "running"
                    ? "bg-primary animate-pulse"
                    : "bg-muted/60"
                )}
              />
            ))}
          </div>
        )}

        {/* Compact Step Pills Strip when Collapsed */}
        {!isOpen && displaySteps.length > 0 && (
          <div
            role="button"
            tabIndex={0}
            aria-expanded={isOpen}
            onClick={() => setIsOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setIsOpen(true);
              }
            }}
            className="flex flex-wrap items-center gap-1 px-3 py-1.5 border-t border-border/50 bg-background/40 cursor-pointer hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 transition-colors"
          >
            {displaySteps.map((st, idx) => (
              <Badge
                key={idx}
                variant="outline"
                className="rounded-sm gap-1 px-1.5 py-0.5 bg-card text-[10px] font-normal text-muted-foreground font-sans"
              >
                <Check className="size-2.5 text-emerald-500 shrink-0" aria-hidden="true" />
                <span className="font-mono text-[10px] text-muted-foreground/70">
                  0{idx + 1}
                </span>
                <span className="truncate max-w-[140px] text-foreground/85">
                  {st.title}
                </span>
              </Badge>
            ))}
          </div>
        )}

        {/* Detailed Step-by-Step Work Breakdown */}
        <TraceCollapsibleContent className="pt-0 pb-0">
          <div className="divide-y divide-border/50 border-t border-border/60 bg-background/50">
            {displaySteps.map((st, i) => {
              const isRunning = isStreaming && st.status === "running";
              const isPending = st.status === "pending";
              const isDone = st.status === "done" || (!isStreaming && !isPending);
              const category = inferStepCategory(st, i);
              const stepItems = deriveStepItems(st, category);
              const stepNum = `0${i + 1}`;

              return (
                <div
                  key={i}
                  className={cn(
                    "px-3 py-2.5 transition-colors",
                    isRunning && "bg-primary/[0.04]",
                    isPending && "opacity-55 bg-muted/10"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Left Step Status / Category Box */}
                    <div
                      className={cn(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border text-[10px] font-sans",
                        isRunning
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : isDone
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                          : "border-border/70 bg-muted/40 text-muted-foreground"
                      )}
                    >
                      {isRunning ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        renderStepCategoryIcon(category)
                      )}
                    </div>

                    {/* Step Body */}
                    <div className="min-w-0 flex-1 space-y-1">
                      {/* Step Header Row: Index + Title + Detail / Status Badge */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-sans tabular-nums text-[10px] font-semibold text-muted-foreground/75 shrink-0">
                            {stepNum}
                          </span>
                          <span
                            className={cn(
                              "text-xs font-medium leading-snug font-sans truncate",
                              isRunning
                                ? "text-foreground font-semibold"
                                : isDone
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          >
                            {st.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {st.detail && (
                            <Badge
                              variant="outline"
                              className="rounded-md px-1.5 py-0 text-[10px] font-mono font-normal text-muted-foreground bg-muted/30 border-border/70"
                            >
                              {st.detail}
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className={cn(
                              "rounded-sm px-1.5 py-0 text-[10px] font-sans font-medium uppercase tracking-wider",
                              isRunning
                                ? "border-primary/40 bg-primary/10 text-primary"
                                : isDone
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                                : "border-border/60 bg-muted/30 text-muted-foreground"
                            )}
                          >
                            {isRunning ? "WORKING" : isDone ? "DONE" : "QUEUED"}
                          </Badge>
                        </div>
                      </div>

                      {/* Step Description */}
                      {st.description && (
                        <p className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                          {st.description}
                        </p>
                      )}

                      {/* Concrete Micro-Operations / Sub-tasks Performed */}
                      {!isPending && stepItems.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-1">
                          {stepItems.map((itemText, itemIdx) => (
                            <Badge
                              key={itemIdx}
                              variant="outline"
                              className={cn(
                                "rounded-sm gap-1 px-1.5 py-0.5 text-[10px] font-normal font-sans",
                                isRunning
                                  ? "border-primary/30 bg-primary/5 text-foreground/90"
                                  : "border-border/70 bg-card text-muted-foreground"
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "size-1 rounded-full shrink-0",
                                  isRunning ? "bg-primary animate-ping" : "bg-emerald-500"
                                )}
                              />
                              <span>{itemText}</span>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Architectural Summary Footer */}
          {!isStreaming && (summary || children) && (
            <div className="flex items-start gap-2 px-3 py-2 border-t border-border/60 bg-muted/25">
              <Sparkles className="size-3.5 text-primary shrink-0 mt-0.5" />
              <div className="text-[11px] text-muted-foreground leading-relaxed font-sans">
                <span className="font-semibold text-foreground mr-1">Summary:</span>
                {summary || children}
              </div>
            </div>
          )}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </div>
  );
}

// ==========================================
// 2. CHANGE APPROVAL REQUEST CARD (Diff & Review)
// ==========================================
interface DiffLine {
  type: "same" | "add" | "del";
  content: string;
  oldLine?: number;
  newLine?: number;
}

function computeFileDiff(oldText: string, newText: string): {
  added: number;
  removed: number;
  lines: DiffLine[];
} {
  const oldLines = (oldText || "").split("\n");
  const newLines = (newText || "").split("\n");

  // Fast LCS matrix for reasonable file sizes (< 600 lines)
  const M = oldLines.length;
  const N = newLines.length;

  if (M + N > 1200) {
    // Fallback line comparison for huge files
    let added = 0;
    let removed = 0;
    const lines: DiffLine[] = [];
    const maxLen = Math.max(M, N);
    for (let i = 0; i < maxLen; i++) {
      const o = oldLines[i];
      const n = newLines[i];
      if (o === n && o !== undefined) {
        lines.push({ type: "same", content: o, oldLine: i + 1, newLine: i + 1 });
      } else {
        if (o !== undefined) {
          removed++;
          lines.push({ type: "del", content: o, oldLine: i + 1 });
        }
        if (n !== undefined) {
          added++;
          lines.push({ type: "add", content: n, newLine: i + 1 });
        }
      }
    }
    return { added, removed, lines };
  }

  const dp: number[][] = Array.from({ length: M + 1 }, () =>
    new Array(N + 1).fill(0)
  );

  for (let i = M - 1; i >= 0; i--) {
    for (let j = N - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;

  while (i < M && j < N) {
    if (oldLines[i] === newLines[j]) {
      lines.push({
        type: "same",
        content: oldLines[i],
        oldLine: i + 1,
        newLine: j + 1,
      });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      removed++;
      lines.push({
        type: "del",
        content: oldLines[i],
        oldLine: i + 1,
      });
      i++;
    } else {
      added++;
      lines.push({
        type: "add",
        content: newLines[j],
        newLine: j + 1,
      });
      j++;
    }
  }

  while (i < M) {
    removed++;
    lines.push({ type: "del", content: oldLines[i], oldLine: i + 1 });
    i++;
  }

  while (j < N) {
    added++;
    lines.push({ type: "add", content: newLines[j], newLine: j + 1 });
    j++;
  }

  return { added, removed, lines };
}

export interface ChangeApprovalCardProps {
  changedFiles: Partial<Record<string, string>>;
  baselineFiles: Record<string, string>;
  approvalStatus: "pending" | "approved" | "rejected";
  addedDependencies?: string[];
  onApprove: () => void;
  onReject: () => void;
  onRevert: () => void;
  onSaveCheckpoint?: () => void;
  className?: string;
}

export function ChangeApprovalCard({
  changedFiles,
  baselineFiles,
  approvalStatus,
  addedDependencies = [],
  onApprove,
  onReject,
  onRevert,
  onSaveCheckpoint,
  className,
}: ChangeApprovalCardProps) {
  const fileNames = React.useMemo(
    () =>
      Object.keys(changedFiles).filter(
        (k) => typeof changedFiles[k] === "string" && changedFiles[k]!.trim().length > 0
      ),
    [changedFiles]
  );

  const [selectedFile, setSelectedFile] = React.useState<string>(
    fileNames[0] || "component.tsx"
  );
  const [isExpanded, setIsExpanded] = React.useState<boolean>(false);
  const [viewMode, setViewMode] = React.useState<"diff" | "full">("diff");
  const [copied, setCopied] = React.useState<boolean>(false);
  const [confirmRevert, setConfirmRevert] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (fileNames.length > 0 && !fileNames.includes(selectedFile)) {
      setSelectedFile(fileNames[0]);
    }
  }, [fileNames, selectedFile]);

  const fileDiffs = React.useMemo(() => {
    const map: Record<
      string,
      { added: number; removed: number; lines: DiffLine[]; newCode: string }
    > = {};
    for (const fname of fileNames) {
      const newCode = changedFiles[fname] || "";
      const oldCode = baselineFiles[fname] || "";
      const diff = computeFileDiff(oldCode, newCode);
      map[fname] = { ...diff, newCode };
    }
    return map;
  }, [fileNames, changedFiles, baselineFiles]);

  const totalStats = React.useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const fname of fileNames) {
      added += fileDiffs[fname]?.added || 0;
      removed += fileDiffs[fname]?.removed || 0;
    }
    return { added, removed };
  }, [fileNames, fileDiffs]);

  if (fileNames.length === 0) return null;

  const activeDiff = fileDiffs[selectedFile] || fileDiffs[fileNames[0]];

  const handleCopyActiveFile = async () => {
    if (!activeDiff) return;
    try {
      await navigator.clipboard.writeText(activeDiff.newCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className={cn(
        "mt-3 rounded-lg border bg-card/80 overflow-hidden transition-[border-color,background-color,opacity] font-sans select-none",
        approvalStatus === "pending" && "border-border",
        approvalStatus === "approved" && "border-emerald-500/35 bg-emerald-500/[0.02]",
        approvalStatus === "rejected" && "border-border/50 opacity-75",
        className
      )}
    >
      {/* 1. Card Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-border/70 bg-muted/25">
        <div className="flex items-center gap-2 min-w-0">
          {approvalStatus === "pending" && (
            <GitPullRequest className="size-3.5 text-amber-500 shrink-0" />
          )}
          {approvalStatus === "approved" && (
            <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
          )}
          {approvalStatus === "rejected" && (
            <X className="size-3.5 text-muted-foreground shrink-0" />
          )}

          <span className="text-xs font-semibold text-foreground truncate font-sans">
            {approvalStatus === "pending" && "Review Proposed File Changes"}
            {approvalStatus === "approved" && "Changes Approved & Applied"}
            {approvalStatus === "rejected" && "Changes Dismissed"}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 font-sans tabular-nums text-[10px] px-1.5 py-0.5 rounded-md bg-background border border-border/70">
            <span className="text-emerald-500 font-medium">
              +{totalStats.added}
            </span>
            <span className="text-muted-foreground/40">/</span>
            <span className="text-rose-400 font-medium">
              -{totalStats.removed}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground font-sans gap-1 rounded-md border border-transparent hover:border-border/70"
          >
            <Eye className="size-3" />
            <span>{isExpanded ? "Hide diff" : "Inspect diff"}</span>
            {isExpanded ? (
              <ChevronUp className="size-3" />
            ) : (
              <ChevronDown className="size-3" />
            )}
          </Button>
        </div>
      </div>

      {/* 2. File Summary Rows */}
      <div className="divide-y divide-border/50 bg-background/50">
        {fileNames.map((fname) => {
          const st = fileDiffs[fname];
          const isSelected = isExpanded && selectedFile === fname;
          return (
            <div
              key={fname}
              role="button"
              tabIndex={0}
              aria-expanded={isSelected}
              onClick={() => {
                setSelectedFile(fname);
                if (!isExpanded) setIsExpanded(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedFile(fname);
                  if (!isExpanded) setIsExpanded(true);
                }
              }}
              className={cn(
                "flex items-center justify-between px-3 py-1.5 text-xs cursor-pointer transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40",
                isSelected && "bg-muted/50"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileCode className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium text-foreground truncate">
                  {fname}
                </span>
                <Badge
                  variant="secondary"
                  className="rounded-md text-[10px] py-0 px-1.5 font-normal font-sans"
                >
                  {approvalStatus === "approved" ? "Applied" : "Modified"}
                </Badge>
              </div>

              <div className="flex items-center gap-2 shrink-0 font-sans tabular-nums text-[10px]">
                <span className="text-emerald-500">+{st?.added || 0}</span>
                <span className="text-rose-400">-{st?.removed || 0}</span>
              </div>
            </div>
          );
        })}
        {addedDependencies.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs bg-primary/[0.03]">
            <div className="flex items-center gap-1.5 min-w-0">
              <PackagePlus className="size-3.5 text-primary shrink-0" />
              <span className="text-[11px] font-sans text-muted-foreground">
                Dependencies synced:
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {addedDependencies.map((dep) => (
                <Badge
                  key={dep}
                  variant="outline"
                  className="rounded-md text-[10px] py-0 px-1.5 font-mono text-foreground border-border/70"
                >
                  {dep}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Expandable Diff & Code Inspector */}
      {isExpanded && activeDiff && (
        <div className="border-t border-border/70 bg-background/90">
          {/* Inspector Sub-header */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 px-3 py-1.5 border-b border-border/60 bg-muted/20">
            <div className="flex items-center gap-1">
              {fileNames.map((fname) => (
                <Button
                  key={fname}
                  variant={selectedFile === fname ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setSelectedFile(fname)}
                  className="h-6 px-2 text-[10px] font-mono rounded-md"
                >
                  {fname}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant={viewMode === "diff" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("diff")}
                className="h-6 px-2 text-[10px] font-sans rounded-md"
              >
                Diff
              </Button>
              <Button
                variant={viewMode === "full" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("full")}
                className="h-6 px-2 text-[10px] font-sans rounded-md"
              >
                Full File
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyActiveFile}
                className="h-6 px-1.5 text-[10px] text-muted-foreground hover:text-foreground font-sans gap-1 rounded-md"
              >
                {copied ? (
                  <>
                    <Check className="size-3 text-emerald-500" />
                    <span className="text-emerald-500">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Code / Diff Scroll Viewport */}
          <div className="max-h-64 overflow-y-auto overflow-x-auto font-mono text-[11px] leading-relaxed select-text">
            {viewMode === "diff" ? (
              <div className="divide-y divide-border/20">
                {activeDiff.lines.map((line, idx) => {
                  // Only show changed lines and up to 2 context lines around changes for clean readability
                  const hasNearbyChange = activeDiff.lines
                    .slice(Math.max(0, idx - 2), Math.min(activeDiff.lines.length, idx + 3))
                    .some((l) => l.type !== "same");

                  if (!hasNearbyChange) {
                    const prevHadNearby =
                      idx > 0 &&
                      activeDiff.lines
                        .slice(Math.max(0, idx - 3), Math.min(activeDiff.lines.length, idx + 2))
                        .some((l) => l.type !== "same");
                    if (prevHadNearby) {
                      return (
                        <div
                          key={`ctx-${idx}`}
                          className="px-3 py-0.5 text-[10px] text-muted-foreground/50 bg-muted/10 font-mono select-none"
                        >
                          ⋯ unchanged context ⋯
                        </div>
                      );
                    }
                    return null;
                  }

                  return (
                    <div
                      key={idx}
                      className={cn(
                        "flex items-start px-2 py-0.5 whitespace-pre font-mono",
                        line.type === "add" &&
                          "bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500",
                        line.type === "del" &&
                          "bg-rose-500/10 text-rose-400 border-l-2 border-rose-500 line-through opacity-80",
                        line.type === "same" && "text-muted-foreground/80"
                      )}
                    >
                      <span className="w-7 shrink-0 text-[10px] text-muted-foreground/50 select-none text-right pr-2">
                        {line.newLine ?? line.oldLine ?? ""}
                      </span>
                      <span className="w-4 shrink-0 select-none font-semibold">
                        {line.type === "add" ? "+" : line.type === "del" ? "-" : " "}
                      </span>
                      <span className="flex-1">{line.content}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <pre className="p-3 whitespace-pre text-foreground/90 font-mono">
                {activeDiff.newCode}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* 4. Approval Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-border/70 bg-muted/20">
        {approvalStatus === "pending" && (
          <>
            <span className="text-[11px] text-muted-foreground truncate font-sans">
              Apply {fileNames.length === 1 ? fileNames[0] : `${fileNames.length} files`} to editor?
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={onReject}
                className="h-7 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground gap-1 rounded-md font-sans"
              >
                <X className="size-3" />
                <span>Reject</span>
              </Button>

              <Button
                variant="default"
                size="sm"
                onClick={onApprove}
                className="h-7 px-3 text-xs font-medium gap-1.5 rounded-md font-sans"
              >
                <Check className="size-3.5" />
                <span>Approve & Apply</span>
              </Button>
            </div>
          </>
        )}

        {approvalStatus === "approved" && (
          <>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-500 font-medium truncate font-sans">
              <Check className="size-3.5 shrink-0" />
              <span className="truncate">
                Applied to {fileNames.join(", ")}
              </span>
            </div>

            {confirmRevert ? (
              <div className="flex items-center gap-1.5 shrink-0 animate-in fade-in duration-150">
                <span className="text-[10px] text-rose-500 font-sans hidden sm:inline">
                  Overwrite current edits?
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmRevert(false)}
                  className="h-6 px-1.5 text-[10px] text-muted-foreground hover:text-foreground font-sans rounded-md"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setConfirmRevert(false);
                    onRevert();
                  }}
                  className="h-6 px-2 text-[10px] font-sans rounded-md gap-1"
                >
                  <RotateCcw className="size-2.5" />
                  <span>Confirm Revert</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                {onSaveCheckpoint && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onSaveCheckpoint}
                    className="h-7 px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground gap-1 rounded-md font-sans shrink-0"
                  >
                    <BookmarkPlus className="size-3" aria-hidden="true" />
                    <span className="hidden @[380px]:inline">Checkpoint</span>
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmRevert(true)}
                  className="h-7 px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground gap-1 rounded-md font-sans shrink-0"
                >
                  <RotateCcw className="size-3" aria-hidden="true" />
                  <span>Revert</span>
                </Button>
              </div>
            )}
          </>
        )}

        {approvalStatus === "rejected" && (
          <>
            <span className="text-[11px] text-muted-foreground truncate font-sans">
              Changes were dismissed
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={onApprove}
              className="h-7 px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground gap-1 rounded-md font-sans shrink-0"
            >
              <Code2 className="size-3" aria-hidden="true" />
              <span>Approve Anyway</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 3. SUGGESTIONS (Subtle, High-Signal Developer Chips)
// ==========================================
export interface SuggestionGroupProps
  extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function SuggestionGroup({
  children,
  className,
  ...props
}: SuggestionGroupProps) {
  return (
    <div
      className={cn(
        "flex w-full items-center gap-1.5 overflow-x-auto py-1 scrollbar-none select-none",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface SuggestionProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode;
  children: React.ReactNode;
  variant?: "outline" | "secondary" | "default";
}

export function Suggestion({
  icon,
  children,
  className,
  variant = "outline",
  ...props
}: SuggestionProps) {
  return (
    <Button
      variant={variant}
      size="sm"
      className={cn(
        "h-7 shrink-0 gap-1.5 rounded-md px-2.5 text-[11px] font-medium border-border/60 hover:border-border hover:bg-muted/70 text-muted-foreground hover:text-foreground transition-[color,background-color,border-color] duration-150 select-none",
        className
      )}
      {...props}
    >
      {icon && <span className="size-3 shrink-0">{icon}</span>}
      <span className="truncate">{children}</span>
    </Button>
  );
}

// ==========================================
// 4. PLAN & STANDARDS AUDIT (Refined & Compact)
// ==========================================
export interface TaskItemProps {
  id: string;
  title: string;
  description?: string;
  status: "done" | "running" | "error" | "pending";
}

export interface PlanProps {
  title: string;
  tasks: TaskItemProps[];
  defaultOpen?: boolean;
  onAutoFix?: () => void;
  className?: string;
}

export function Plan({
  title,
  tasks,
  defaultOpen = false,
  onAutoFix,
  className,
}: PlanProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  const completedCount = tasks.filter((t) => t.status === "done").length;
  const totalCount = tasks.length;
  const isDone = completedCount === totalCount;
  const errorCount = tasks.filter((t) => t.status === "error").length;

  return (
    <div
      className={cn(
        "rounded-lg border border-border/70 bg-card/50 p-2.5 font-sans transition-[border-color,background-color]",
        isDone ? "border-emerald-500/30 bg-emerald-500/5" : "",
        className
      )}
    >
      <TraceCollapsible open={isOpen} onOpenChange={setIsOpen}>
        <TraceCollapsibleTrigger
          hideChevron={true}
          className="group/trigger flex w-full items-center justify-between text-left hover:no-underline select-none cursor-pointer"
        >
          <div className="flex items-center gap-2">
            {isDone ? (
              <CheckCircle2 className="size-3.5 text-emerald-500" />
            ) : errorCount > 0 ? (
              <AlertCircle className="size-3.5 text-amber-500" />
            ) : (
              <FileCode className="size-3.5 text-muted-foreground" />
            )}
            <span className="text-xs font-medium text-foreground">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Badge
              variant={isDone ? "secondary" : "outline"}
              className={cn(
                "text-[10px] px-1.5 py-0 font-normal font-sans",
                isDone && "text-emerald-500 bg-emerald-500/10 border-emerald-500/20"
              )}
            >
              {completedCount}/{totalCount} passed
            </Badge>
            <ChevronDown className="size-3 text-muted-foreground/60 transition-transform duration-[var(--acc-chevron)] ease-[var(--acc-ease)] group-data-[state=open]/trigger:rotate-180" />
          </div>
        </TraceCollapsibleTrigger>

        <TraceCollapsibleContent className="pt-2.5 mt-2 border-t border-border/40">
          <div className="space-y-1.5">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-start gap-2 rounded-md p-1.5 transition-colors hover:bg-muted/40"
              >
                <div className="mt-0.5 shrink-0">
                  {task.status === "done" && (
                    <CheckCircle2 className="size-3.5 text-emerald-500" />
                  )}
                  {task.status === "running" && (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                  )}
                  {task.status === "error" && (
                    <AlertCircle className="size-3.5 text-amber-500" />
                  )}
                  {task.status === "pending" && (
                    <div className="size-3 rounded-full border border-muted-foreground/40 mt-0.5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className={cn(
                      "text-xs font-medium text-foreground font-sans",
                      task.status === "done" && "text-muted-foreground"
                    )}
                  >
                    {task.title}
                  </div>
                  {task.description && (
                    <div className="text-[11px] text-muted-foreground/80 leading-normal mt-0.5 font-sans">
                      {task.description}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {!isDone && onAutoFix && (
            <div className="mt-2.5 pt-2 border-t border-border/40">
              <Button
                variant="outline"
                size="sm"
                onClick={onAutoFix}
                className="w-full h-7 text-xs font-medium font-sans gap-1.5"
              >
                Auto-Fix Guidelines
              </Button>
            </div>
          )}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </div>
  );
}

// ==========================================
// 5. ATTACHMENT DIALOGS & PREVIEWS (Clean shadcn)
// ==========================================
export interface AttachCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAttach: (snippet: { title: string; language: string; code: string }) => void;
  currentDemoCode?: string;
  currentCssCode?: string;
}

const COMMON_LANGUAGES = [
  { id: "tsx", label: "TSX / React" },
  { id: "typescript", label: "TypeScript" },
  { id: "css", label: "Tailwind / CSS" },
  { id: "json", label: "JSON" },
  { id: "html", label: "HTML" },
  { id: "javascript", label: "JavaScript" },
];

export function AttachCodeDialog({
  open,
  onOpenChange,
  onAttach,
  currentDemoCode,
  currentCssCode,
}: AttachCodeDialogProps) {
  const [title, setTitle] = React.useState("");
  const [language, setLanguage] = React.useState("tsx");
  const [code, setCode] = React.useState("");

  const handleAttach = () => {
    if (!code.trim()) return;
    onAttach({
      title: title.trim() || `Snippet.${language === "typescript" ? "ts" : language}`,
      language,
      code: code.trim(),
    });
    setTitle("");
    setCode("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col font-sans">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-md bg-muted border border-border/60">
              <Code2 className="size-4 text-foreground" />
            </div>
            <div>
              <DialogTitle className="text-sm font-semibold font-sans">
                Paste Code Snippet
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground font-sans">
                Attach an external component, style definition, or API schema for Copilot to reference.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {/* Title and Language Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label
                htmlFor="attach-snippet-title"
                className="text-[11px] font-medium text-foreground/80 font-sans"
              >
                Snippet Name / File
              </Label>
              <Input
                id="attach-snippet-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CardVariants.tsx"
                className="h-8 text-xs font-sans"
              />
            </div>

            <div className="space-y-1">
              <Label
                id="attach-snippet-lang-label"
                className="text-[11px] font-medium text-foreground/80 font-sans"
              >
                Syntax / Language
              </Label>
              <div
                role="group"
                aria-labelledby="attach-snippet-lang-label"
                className="flex flex-wrap gap-1"
              >
                {COMMON_LANGUAGES.map((lang) => (
                  <Button
                    key={lang.id}
                    type="button"
                    variant={language === lang.id ? "secondary" : "outline"}
                    size="sm"
                    aria-pressed={language === lang.id}
                    onClick={() => setLanguage(lang.id)}
                    className="h-6 px-2 text-[10px] font-sans"
                  >
                    {lang.id.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Code Textarea */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="attach-snippet-code"
                className="text-[11px] font-medium text-foreground/80 font-sans"
              >
                Code Content
              </Label>
              <div className="flex items-center gap-1.5 text-[10px]">
                {currentDemoCode && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTitle("default.tsx");
                      setLanguage("tsx");
                      setCode(currentDemoCode);
                    }}
                    className="h-5 px-1.5 text-[10px] text-muted-foreground hover:text-foreground font-sans"
                  >
                    Use default.tsx
                  </Button>
                )}
                {currentCssCode && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTitle("index.css");
                      setLanguage("css");
                      setCode(currentCssCode);
                    }}
                    className="h-5 px-1.5 text-[10px] text-muted-foreground hover:text-foreground font-sans"
                  >
                    Use index.css
                  </Button>
                )}
              </div>
            </div>

            <Textarea
              id="attach-snippet-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="// Paste your React component, Tailwind styles, or TypeScript types here..."
              rows={8}
              className="font-mono text-xs leading-relaxed resize-none bg-muted/30 border-border/70"
            />
          </div>
        </div>

        <DialogFooter className="flex sm:justify-between items-center gap-2 pt-2 border-t border-border/50">
          <span className="text-[11px] text-muted-foreground font-sans hidden sm:inline">
            {code ? `${code.split("\n").length} lines` : "Empty snippet"}
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs font-sans"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={handleAttach}
              disabled={!code.trim()}
              className="h-8 text-xs font-sans gap-1.5"
            >
              <Check className="size-3.5" />
              Attach Snippet
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ImagePreviewDialog({
  image,
  onClose,
}: {
  image: { url: string; name?: string } | null;
  onClose: () => void;
}) {
  if (!image) return null;

  return (
    <Dialog open={!!image} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col font-sans p-4">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xs font-medium text-foreground truncate max-w-[80%] font-sans">
              {image.name || "Attached Image"}
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="relative flex items-center justify-center rounded-lg border border-border/60 bg-muted/40 p-2 overflow-hidden max-h-[70vh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt={image.name || "Preview"}
            className="max-h-[65vh] w-auto max-w-full object-contain rounded select-none"
          />
        </div>

        <DialogFooter className="sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-7 text-xs font-sans"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CodePreviewDialog({
  snippet,
  onClose,
}: {
  snippet: AttachedCodeSnippet | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = React.useState(false);
  if (!snippet) return null;

  const handleCopy = async () => {
    const ok = await copyToClipboard(snippet.code);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={!!snippet} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col font-sans">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCode className="size-4 text-muted-foreground" />
              <DialogTitle className="text-xs font-medium text-foreground font-sans">
                {snippet.title}
              </DialogTitle>
              <Badge variant="outline" className="text-[10px] py-0 px-1 font-sans">
                {snippet.language.toUpperCase()}
              </Badge>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-7 gap-1 px-2 text-xs font-sans"
            >
              {copied ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </Button>
          </div>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto rounded-lg border border-border/70 bg-muted/50 p-3">
          <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap select-text">
            {snippet.code}
          </pre>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-7 text-xs font-sans"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================
// 6. PROMPT INPUT (Command-Grade Workspace Input with Image & Code Attachments)
// ==========================================
export interface SlashCommandItem {
  command: string;
  label: string;
  description: string;
  prompt: string;
  action?: "chat" | "autofix" | "audit";
}

export const DEFAULT_SLASH_COMMANDS: SlashCommandItem[] = [
  {
    command: "/fix",
    label: "Fix Compiler & Runtime Errors",
    description: "Resolve TypeScript, JSX, or import errors without altering UI",
    prompt:
      "Fix any compiler, runtime, or TypeScript errors in component.tsx and default.tsx cleanly while keeping the existing UI design 100% unchanged.",
    action: "chat",
  },
  {
    command: "/audit",
    label: "Audit & Auto-Fix 21st.dev Rules",
    description: "Ensure cn() merge, Props interface, and 'use client' compliance",
    prompt:
      "Audit component.tsx, default.tsx, and index.css against all 21st.dev standards and auto-fix all missing requirements while preserving the visual design.",
    action: "autofix",
  },
  {
    command: "/motion",
    label: "Add Framer Motion Physics",
    description: "Add spring entry, hover lift, and tap micro-interactions",
    prompt:
      "Add smooth Framer Motion spring animations, hover elevation, and tactile tap feedback to component.tsx while preserving layout structure.",
    action: "chat",
  },
  {
    command: "/theme",
    label: "Dark & Light Theme Tokens",
    description: "Support adaptive dark/light contrast across all surfaces",
    prompt:
      "Add complete dark and light mode support using semantic Tailwind tokens and dark: classes while keeping the existing component aesthetic.",
    action: "chat",
  },
  {
    command: "/responsive",
    label: "Mobile & Container Responsive",
    description: "Make layout fluid across mobile, tablet, and desktop widths",
    prompt:
      "Make component.tsx fully responsive across mobile (375px), tablet (768px), and desktop viewports with clean flex/grid wrapping and overflow protection.",
    action: "chat",
  },
  {
    command: "/controls",
    label: "Interactive Demo Controls",
    description: "Add interactive prop toggles & state playground in default.tsx",
    prompt:
      "Enhance default.tsx with a sleek interactive showcase toolbar allowing the developer to toggle component variants, sizes, and states live in the preview canvas.",
    action: "chat",
  },
  {
    command: "/inspire",
    label: "Elevate UI via Registry Visuals",
    description: "Pull matching registry preview designs to elevate craft & hierarchy",
    prompt:
      "Redesign and elevate the visual craft, surface elevation, typography hierarchy, and micro-interactions of component.tsx inspired by the strongest matching visual references in our component registry.",
    action: "chat",
  },
  {
    command: "/architect",
    label: "Deep Architecture & Prop System",
    description: "Full senior refactor: composable subcomponents, strict props, demo settings",
    prompt:
      "Perform a deep architectural upgrade of component.tsx and default.tsx: refine TypeScript props with defaults, optimize state ergonomics, add 21st.dev native const settings demo controls, and handle all edge cases cleanly.",
    action: "chat",
  },
  {
    command: "/a11y",
    label: "WCAG Accessibility & Keyboard Nav",
    description: "Add ARIA attributes, focus-visible rings, and keyboard support",
    prompt:
      "Audit and upgrade component.tsx with full WCAG AA accessibility, semantic ARIA roles/labels, keyboard navigation (Enter/Space/Escape/Arrows), and focus-visible rings.",
    action: "chat",
  },
];

export interface PromptInputProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onSubmit: () => void;
  onStop?: () => void;
  onSlashCommandSelect?: (cmd: SlashCommandItem) => void;
  isLoading?: boolean;
  placeholder?: string;
  modelBadge?: React.ReactNode;
  onModelClick?: () => void;
  className?: string;
  // Attachment hooks
  attachedImages?: AttachedImage[];
  onRemoveImage?: (id: string) => void;
  onPreviewImage?: (image: AttachedImage) => void;
  attachedCodeSnippets?: AttachedCodeSnippet[];
  onRemoveCodeSnippet?: (id: string) => void;
  onPreviewCodeSnippet?: (snippet: AttachedCodeSnippet) => void;
  onAttachImageClick?: () => void;
  onAttachCodeClick?: () => void;
  onImageFilesPasted?: (files: File[]) => void;
  // Registry visual reference hooks
  onOpenRegistryRefsClick?: () => void;
  registryRefLabel?: string;
  registryRefActive?: boolean;
  pinnedRegistryBar?: React.ReactNode;
}

export function PromptInput({
  value,
  onChange,
  onSubmit,
  onStop,
  onSlashCommandSelect,
  isLoading = false,
  placeholder = "Ask Copilot or type / for commands...",
  modelBadge,
  className,
  attachedImages = [],
  onRemoveImage,
  onPreviewImage,
  attachedCodeSnippets = [],
  onRemoveCodeSnippet,
  onPreviewCodeSnippet,
  onAttachImageClick,
  onAttachCodeClick,
  onImageFilesPasted,
  onOpenRegistryRefsClick,
  registryRefLabel,
  registryRefActive = false,
  pinnedRegistryBar,
}: PromptInputProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const [showSlashMenu, setShowSlashMenu] = React.useState(false);
  const [selectedSlashIndex, setSelectedSlashIndex] = React.useState(0);

  const filteredSlashCommands = React.useMemo(() => {
    const trimmed = value.trim();
    if (trimmed.startsWith("/")) {
      const q = trimmed.toLowerCase();
      return DEFAULT_SLASH_COMMANDS.filter(
        (c) =>
          c.command.toLowerCase().includes(q) ||
          c.label.toLowerCase().includes(q.slice(1))
      );
    }
    return showSlashMenu ? DEFAULT_SLASH_COMMANDS : [];
  }, [value, showSlashMenu]);

  const isSlashPaletteVisible =
    !isLoading &&
    filteredSlashCommands.length > 0 &&
    (value.trim().startsWith("/") || showSlashMenu);

  React.useEffect(() => {
    setSelectedSlashIndex(0);
  }, [filteredSlashCommands.length]);

  const handleSelectCommand = (cmd: SlashCommandItem) => {
    setShowSlashMenu(false);
    if (onSlashCommandSelect) {
      onSlashCommandSelect(cmd);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isSlashPaletteVisible) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedSlashIndex((prev) => (prev + 1) % filteredSlashCommands.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedSlashIndex(
          (prev) => (prev - 1 + filteredSlashCommands.length) % filteredSlashCommands.length
        );
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        const picked = filteredSlashCommands[selectedSlashIndex];
        if (picked) {
          e.preventDefault();
          handleSelectCommand(picked);
          return;
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setShowSlashMenu(false);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const hasContent =
        value.trim() ||
        attachedImages.length > 0 ||
        attachedCodeSnippets.length > 0;
      if (hasContent && !isLoading) {
        onSubmit();
      }
    }
  };

  // Support direct clipboard image pasting (e.g. Ctrl+V screenshots)
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!e.clipboardData || !onImageFilesPasted) return;
    const items = Array.from(e.clipboardData.items);
    const imageFiles: File[] = [];

    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          imageFiles.push(file);
        }
      }
    }

    if (imageFiles.length > 0) {
      e.preventDefault();
      onImageFilesPasted(imageFiles);
    }
  };

  // Drag and drop onto prompt box
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0 && onImageFilesPasted) {
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (files.length > 0) {
        onImageFilesPasted(files);
      }
    }
  };

  const hasAttachments =
    attachedImages.length > 0 || attachedCodeSnippets.length > 0;
  const canSubmit =
    (value.trim().length > 0 || hasAttachments) && !isLoading;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "@container relative flex flex-col rounded-lg border border-border bg-background/95 shadow-2xs transition-[border-color,background-color,box-shadow] duration-150 focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/20 focus-within:bg-background",
        isDragOver && "border-primary ring-2 ring-primary/20 bg-primary/5",
        className
      )}
    >
      {/* Slash Command Floating Palette */}
      {isSlashPaletteVisible && (
        <div className="border-b border-border bg-card/95 p-1.5 animate-in fade-in slide-in-from-bottom-1 duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] max-h-52 overflow-y-auto font-sans">
          <div className="flex items-center justify-between px-2 py-1 text-[10px] text-muted-foreground">
            <span className="font-mono uppercase tracking-wider text-[10px] font-medium">
              COPILOT SLASH COMMANDS
            </span>
            <span className="font-sans text-[10px]">↑↓ Navigate · Enter to run</span>
          </div>
          <div className="space-y-0.5">
            {filteredSlashCommands.map((cmd, idx) => (
              <Button
                key={cmd.command}
                type="button"
                variant={idx === selectedSlashIndex ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleSelectCommand(cmd)}
                className="w-full h-auto justify-between items-center px-2 py-1.5 rounded-md text-left font-sans"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Badge
                    variant="outline"
                    className="rounded-md font-mono text-[10px] px-1.5 py-0 text-primary border-primary/30 bg-primary/5 shrink-0"
                  >
                    {cmd.command}
                  </Badge>
                  <span className="text-xs font-medium text-foreground truncate font-sans">
                    {cmd.label}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground truncate max-w-[160px] hidden @[420px]:inline font-sans">
                  {cmd.description}
                </span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Top Context Strip: Active File & Model / UI Skill Controls */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 border-b border-border/60 bg-muted/25 select-none">
        <div className="flex items-center gap-1.5 min-w-0">
          <Badge
            variant="outline"
            className="rounded-md gap-1 px-1.5 py-0.5 bg-background text-[10px] font-normal text-muted-foreground font-sans shrink-0"
          >
            <FileCode className="size-3 text-muted-foreground shrink-0" aria-hidden="true" />
            <span className="font-mono text-[10px] text-foreground font-medium">
              component.tsx
            </span>
          </Badge>
          {hasAttachments && (
            <Badge
              variant="secondary"
              className="rounded-md px-1.5 py-0 text-[10px] font-sans tabular-nums"
            >
              {attachedImages.length + attachedCodeSnippets.length} attached
            </Badge>
          )}
        </div>

        {modelBadge && (
          <div className="flex items-center gap-1 min-w-0 shrink-0 ml-auto">
            {modelBadge}
          </div>
        )}
      </div>

      {/* Attached Files & Snippets Tray */}
      {hasAttachments && (
        <div className="grid grid-cols-1 @[420px]:grid-cols-2 gap-1.5 p-2 border-b border-border/50 bg-muted/10 select-none animate-in fade-in duration-150 max-h-28 overflow-y-auto">
          {/* Images */}
          {attachedImages.map((img) => (
            <div
              key={img.id}
              className="group relative flex items-center gap-2 rounded-md border border-border/80 bg-card/90 p-1.5 pr-2 hover:bg-muted/60 transition-colors min-w-0"
            >
              {/* Thumbnail image with preview zoom on click */}
              <AppTooltip label="Click to preview image" side="top">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onPreviewImage?.(img)}
                  className="relative size-7 p-0 shrink-0 overflow-hidden rounded-sm border border-border/70 cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="size-full object-cover"
                  />
                </Button>
              </AppTooltip>

              <AppTooltip label={img.name} side="top">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onPreviewImage?.(img)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onPreviewImage?.(img);
                    }
                  }}
                  className="min-w-0 flex-1 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <div className="text-[11px] font-medium text-foreground truncate font-sans leading-tight">
                    {img.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-sans tabular-nums mt-0.5">
                    {img.sizeBytes
                      ? `${(img.sizeBytes / 1024).toFixed(0)} KB`
                      : "Image"}
                  </div>
                </div>
              </AppTooltip>

              {onRemoveImage && (
                <AppTooltip label="Remove image" side="top">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveImage(img.id);
                    }}
                    className="size-5 rounded-sm p-0 text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
                  >
                    <X className="size-3" />
                    <span className="sr-only">Remove</span>
                  </Button>
                </AppTooltip>
              )}
            </div>
          ))}

          {/* Code Snippets */}
          {attachedCodeSnippets.map((snip) => (
            <div
              key={snip.id}
              className="group relative flex items-center gap-2 rounded-md border border-border/80 bg-card/90 px-2 py-1.5 hover:bg-muted/60 transition-colors min-w-0"
            >
              <AppTooltip label={snip.title} side="top">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onPreviewCodeSnippet?.(snip)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onPreviewCodeSnippet?.(snip);
                    }
                  }}
                  className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <div className="flex size-6 shrink-0 items-center justify-center rounded-sm border border-border/70 bg-muted/50">
                    <Code2 className="size-3 text-muted-foreground" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-foreground truncate font-sans leading-tight">
                      {snip.title}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-sans mt-0.5">
                      <span className="uppercase font-mono text-[10px]">{snip.language}</span>
                      <span>·</span>
                      <span className="tabular-nums">{snip.code.split("\n").length} lines</span>
                    </div>
                  </div>
                </div>
              </AppTooltip>

              {onRemoveCodeSnippet && (
                <AppTooltip label="Remove code snippet" side="top">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveCodeSnippet(snip.id);
                    }}
                    className="size-5 rounded-sm p-0 text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
                  >
                    <X className="size-3" />
                    <span className="sr-only">Remove</span>
                  </Button>
                </AppTooltip>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pinned Registry Visual References Strip */}
      {pinnedRegistryBar}

      {/* Main Textarea */}
      <Textarea
        ref={textareaRef}
        aria-label="Copilot prompt input"
        rows={2}
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        placeholder={placeholder}
        disabled={isLoading}
        className="min-h-[56px] max-h-[150px] w-full resize-none rounded-none border-0 px-2.5 py-2 text-xs bg-transparent shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/60 font-sans leading-relaxed text-foreground"
      />

      {/* Bottom Command Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1.5 border-t border-border/60 bg-muted/15 select-none">
        <div className="flex items-center gap-1 min-w-0">
          {/* Slash Commands Trigger */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant={showSlashMenu ? "secondary" : "outline"}
                size="sm"
                onClick={() => setShowSlashMenu((prev) => !prev)}
                className="h-7 gap-1 px-2 text-[11px] font-normal text-muted-foreground hover:text-foreground bg-background/70 hover:bg-muted border-border/70 font-sans rounded-md shrink-0"
              >
                <Slash className="size-3 shrink-0" aria-hidden="true" />
                <span className="hidden @[380px]:inline">Commands</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="font-sans text-xs">
              Open slash commands menu (/fix, /audit, /motion, /theme)
            </TooltipContent>
          </Tooltip>

          {/* Attach Image Button */}
          {onAttachImageClick && (
            <AppTooltip
              label="Attach image mockup or screenshot"
              shortcut="Ctrl+V"
              side="top"
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onAttachImageClick}
                className="h-7 gap-1.5 px-2 text-[11px] font-normal text-muted-foreground hover:text-foreground bg-background/70 hover:bg-muted border-border/70 font-sans rounded-md shrink-0"
              >
                <ImagePlus className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden @[380px]:inline">Image</span>
              </Button>
            </AppTooltip>
          )}

          {/* Paste Code Button */}
          {onAttachCodeClick && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onAttachCodeClick}
                  className="h-7 gap-1.5 px-2 text-[11px] font-normal text-muted-foreground hover:text-foreground bg-background/70 hover:bg-muted border-border/70 font-sans rounded-md shrink-0"
                >
                  <Code2 className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden @[420px]:inline">Code</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="font-sans text-xs">
                Paste external code snippet or style reference
              </TooltipContent>
            </Tooltip>
          )}

          {/* Registry Visual References Picker Trigger */}
          {onOpenRegistryRefsClick && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenRegistryRefsClick}
                  className={cn(
                    "h-7 gap-1.5 px-2 text-[11px] font-normal font-sans rounded-md shrink-0 transition-colors",
                    registryRefActive
                      ? "border-primary/45 bg-primary/10 text-foreground hover:bg-primary/15"
                      : "text-muted-foreground hover:text-foreground bg-background/70 hover:bg-muted border-border/70"
                  )}
                >
                  <Layers className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden @[420px]:inline">
                    {registryRefLabel || "Refs"}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="font-sans text-xs">
                Configure selective Registry visual design references or pin specific components
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span className="text-[10px] text-muted-foreground/70 hidden @[420px]:inline-flex items-center gap-1 font-sans">
            <kbd className="px-1 py-0.5 rounded-sm bg-muted font-mono text-[10px] border border-border/60">
              Enter
            </kbd>
            <span>to send</span>
          </span>

          {isLoading && onStop ? (
            <AppTooltip label="Stop AI generation" side="top" align="end">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={onStop}
                className="h-7 px-2.5 gap-1 rounded-md shrink-0 font-sans text-[11px] font-medium shadow-none"
              >
                <Square className="size-3 fill-current shrink-0" aria-hidden="true" />
                <span>Stop</span>
              </Button>
            </AppTooltip>
          ) : (
            <AppTooltip
              label="Send prompt"
              shortcut="Enter"
              side="top"
              align="end"
              wrapDisabled
            >
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={onSubmit}
                disabled={!canSubmit}
                className={cn(
                  "h-7 px-2.5 gap-1 rounded-md shrink-0 font-sans text-[11px] font-medium transition-[color,background-color,opacity] duration-150 shadow-none",
                  canSubmit
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "opacity-45"
                )}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin shrink-0" aria-hidden="true" />
                    <span className="hidden @[320px]:inline">Working</span>
                  </>
                ) : (
                  <>
                    <span className="hidden @[320px]:inline">Send</span>
                    <ArrowUp className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </>
                )}
                <span className="sr-only">Send prompt</span>
              </Button>
            </AppTooltip>
          )}
        </div>
      </div>
    </div>
  );
}

