"use client";

import React, { useMemo, useState } from "react";
import { StudioFileName } from "@/lib/store/studio-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { FileCode2, CheckCircle2, FoldVertical, UnfoldVertical } from "lucide-react";

export type DiffLineType = "added" | "removed" | "unchanged";

export interface DiffLine {
  type: DiffLineType;
  oldLineNumber: number | null;
  newLineNumber: number | null;
  content: string;
}

export interface DiffResult {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
}

export interface VersionDiffViewerProps {
  oldCode: string; // The checkpoint code
  newCode: string; // The current working code (or code being compared)
  filename: StudioFileName;
  oldLabel?: string; // Default: "Checkpoint"
  newLabel?: string; // Default: "Current"
  className?: string;
}

interface RawDiffOp {
  type: DiffLineType;
  content: string;
}

/**
 * Normalizes contiguous changed runs so all "removed" lines appear
 * deterministically before "added" lines within each modified block.
 */
function normalizeChangeOrder(ops: RawDiffOp[]): RawDiffOp[] {
  const result: RawDiffOp[] = [];
  let i = 0;

  while (i < ops.length) {
    if (ops[i].type === "unchanged") {
      result.push(ops[i]);
      i++;
      continue;
    }

    const removed: RawDiffOp[] = [];
    const added: RawDiffOp[] = [];
    while (i < ops.length && ops[i].type !== "unchanged") {
      if (ops[i].type === "removed") {
        removed.push(ops[i]);
      } else {
        added.push(ops[i]);
      }
      i++;
    }
    result.push(...removed, ...added);
  }

  return result;
}

/**
 * Myers O((N+M)D) line diff on the trimmed middle slice.
 * Accurately diffs large 1,000+ line components without falling back to a full-file replacement.
 */
function computeMyersMiddleOps(midA: string[], midB: string[]): RawDiffOp[] {
  const n = midA.length;
  const m = midB.length;

  if (n === 0) {
    return midB.map((content) => ({ type: "added", content }));
  }
  if (m === 0) {
    return midA.map((content) => ({ type: "removed", content }));
  }

  const maxD = Math.min(n + m, 4000);
  const offset = maxD;
  const v = new Int32Array(2 * maxD + 1);
  const trace: Int32Array[] = [];
  let foundD = -1;

  for (let d = 0; d <= maxD; d++) {
    for (let k = -d; k <= d; k += 2) {
      let x: number;
      if (d === 0) {
        x = 0;
      } else if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])) {
        x = v[offset + k + 1];
      } else {
        x = v[offset + k - 1] + 1;
      }

      let y = x - k;
      while (x < n && y < m && midA[x] === midB[y]) {
        x++;
        y++;
      }

      v[offset + k] = x;

      if (x >= n && y >= m) {
        foundD = d;
        break;
      }
    }

    // Store only the active slice [-d, d] to keep memory compact
    const snapshot = new Int32Array(2 * d + 1);
    for (let k = -d; k <= d; k++) {
      snapshot[k + d] = v[offset + k];
    }
    trace.push(snapshot);

    if (foundD !== -1) {
      break;
    }
  }

  // Fallback only if two completely unrelated multi-thousand-line files exceed edit budget
  if (foundD === -1) {
    return [
      ...midA.map((content): RawDiffOp => ({ type: "removed", content })),
      ...midB.map((content): RawDiffOp => ({ type: "added", content })),
    ];
  }

  const reversedOps: RawDiffOp[] = [];
  let x = n;
  let y = m;

  for (let d = foundD; d > 0; d--) {
    const prevSnapshot = trace[d - 1];
    const prevOffset = d - 1;
    const k = x - y;

    let prevK: number;
    if (
      k === -d ||
      (k !== d &&
        prevSnapshot[prevOffset + k - 1] < prevSnapshot[prevOffset + k + 1])
    ) {
      prevK = k + 1;
    } else {
      prevK = k - 1;
    }

    const prevX = prevSnapshot[prevOffset + prevK];
    const prevY = prevX - prevK;

    while (x > prevX && y > prevY) {
      reversedOps.push({ type: "unchanged", content: midA[x - 1] });
      x--;
      y--;
    }

    if (x === prevX) {
      if (y > 0) {
        reversedOps.push({ type: "added", content: midB[y - 1] });
        y--;
      }
    } else if (x > 0) {
      reversedOps.push({ type: "removed", content: midA[x - 1] });
      x--;
    }
  }

  while (x > 0 && y > 0) {
    reversedOps.push({ type: "unchanged", content: midA[x - 1] });
    x--;
    y--;
  }
  while (x > 0) {
    reversedOps.push({ type: "removed", content: midA[x - 1] });
    x--;
  }
  while (y > 0) {
    reversedOps.push({ type: "added", content: midB[y - 1] });
    y--;
  }

  reversedOps.reverse();
  return normalizeChangeOrder(reversedOps);
}

/**
 * Computes a line-by-line diff between two strings using Myers' O((N+M)D) algorithm
 * with common prefix and suffix optimizations.
 */
export function computeLineDiff(oldCode: string, newCode: string): DiffResult {
  const cleanOld = oldCode.replace(/\r\n/g, "\n");
  const cleanNew = newCode.replace(/\r\n/g, "\n");

  if (cleanOld === cleanNew) {
    if (cleanOld.length === 0) {
      return { lines: [], addedCount: 0, removedCount: 0 };
    }
    const lines: DiffLine[] = cleanOld.split("\n").map((content, idx) => ({
      type: "unchanged",
      oldLineNumber: idx + 1,
      newLineNumber: idx + 1,
      content,
    }));
    return { lines, addedCount: 0, removedCount: 0 };
  }

  const oldLines = cleanOld.length === 0 ? [] : cleanOld.split("\n");
  const newLines = cleanNew.length === 0 ? [] : cleanNew.split("\n");

  if (oldLines.length === 0) {
    const lines: DiffLine[] = newLines.map((content, idx) => ({
      type: "added",
      oldLineNumber: null,
      newLineNumber: idx + 1,
      content,
    }));
    return { lines, addedCount: lines.length, removedCount: 0 };
  }

  if (newLines.length === 0) {
    const lines: DiffLine[] = oldLines.map((content, idx) => ({
      type: "removed",
      oldLineNumber: idx + 1,
      newLineNumber: null,
      content,
    }));
    return { lines, addedCount: 0, removedCount: lines.length };
  }

  // 1. Identify common prefix
  let prefixCount = 0;
  while (
    prefixCount < oldLines.length &&
    prefixCount < newLines.length &&
    oldLines[prefixCount] === newLines[prefixCount]
  ) {
    prefixCount++;
  }

  // 2. Identify common suffix
  let suffixCount = 0;
  while (
    suffixCount < oldLines.length - prefixCount &&
    suffixCount < newLines.length - prefixCount &&
    oldLines[oldLines.length - 1 - suffixCount] ===
      newLines[newLines.length - 1 - suffixCount]
  ) {
    suffixCount++;
  }

  const midA = oldLines.slice(prefixCount, oldLines.length - suffixCount);
  const midB = newLines.slice(prefixCount, newLines.length - suffixCount);

  // 3. Myers O((N+M)D) diff on middle slice
  const midOps = computeMyersMiddleOps(midA, midB);

  // 4. Assemble final lines with line numbering
  let curOld = 1;
  let curNew = 1;
  const lines: DiffLine[] = [];
  let addedCount = 0;
  let removedCount = 0;

  // Prefix
  for (let p = 0; p < prefixCount; p++) {
    lines.push({
      type: "unchanged",
      oldLineNumber: curOld++,
      newLineNumber: curNew++,
      content: oldLines[p],
    });
  }

  // Middle
  for (const op of midOps) {
    if (op.type === "unchanged") {
      lines.push({
        type: "unchanged",
        oldLineNumber: curOld++,
        newLineNumber: curNew++,
        content: op.content,
      });
    } else if (op.type === "removed") {
      removedCount++;
      lines.push({
        type: "removed",
        oldLineNumber: curOld++,
        newLineNumber: null,
        content: op.content,
      });
    } else if (op.type === "added") {
      addedCount++;
      lines.push({
        type: "added",
        oldLineNumber: null,
        newLineNumber: curNew++,
        content: op.content,
      });
    }
  }

  // Suffix
  for (let s = oldLines.length - suffixCount; s < oldLines.length; s++) {
    lines.push({
      type: "unchanged",
      oldLineNumber: curOld++,
      newLineNumber: curNew++,
      content: oldLines[s],
    });
  }

  return { lines, addedCount, removedCount };
}

type DiffRenderRow =
  | { kind: "line"; line: DiffLine; index: number }
  | { kind: "collapsed"; hiddenCount: number; key: string };

const CONTEXT_LINES = 3;

function buildCollapsedRows(lines: DiffLine[]): DiffRenderRow[] {
  const visible = new Array<boolean>(lines.length).fill(false);

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].type !== "unchanged") {
      const start = Math.max(0, i - CONTEXT_LINES);
      const end = Math.min(lines.length - 1, i + CONTEXT_LINES);
      for (let j = start; j <= end; j++) {
        visible[j] = true;
      }
    }
  }

  const rows: DiffRenderRow[] = [];
  let i = 0;
  while (i < lines.length) {
    if (visible[i]) {
      rows.push({ kind: "line", line: lines[i], index: i });
      i++;
      continue;
    }

    const start = i;
    while (i < lines.length && !visible[i]) {
      i++;
    }
    const hiddenCount = i - start;
    // Don't collapse a single line just to replace it with a separator row
    if (hiddenCount <= 2) {
      for (let j = start; j < i; j++) {
        rows.push({ kind: "line", line: lines[j], index: j });
      }
    } else {
      rows.push({
        kind: "collapsed",
        hiddenCount,
        key: `collapsed-${start}-${i}`,
      });
    }
  }

  return rows;
}

export function VersionDiffViewer({
  oldCode,
  newCode,
  filename,
  oldLabel = "Checkpoint",
  newLabel = "Current",
  className,
}: VersionDiffViewerProps) {
  const [changesOnly, setChangesOnly] = useState(false);

  const { lines, addedCount, removedCount } = useMemo(
    () => computeLineDiff(oldCode, newCode),
    [oldCode, newCode]
  );

  const isClean = addedCount === 0 && removedCount === 0;
  const unchangedCount = lines.length - addedCount - removedCount;
  const canCollapseUnchanged = !isClean && unchangedCount > CONTEXT_LINES * 2 + 2;

  const renderRows = useMemo<DiffRenderRow[]>(() => {
    if (changesOnly && canCollapseUnchanged) {
      return buildCollapsedRows(lines);
    }
    return lines.map((line, index) => ({ kind: "line", line, index }));
  }, [lines, changesOnly, canCollapseUnchanged]);

  return (
    <div
      role="region"
      aria-label={`Diff viewer for ${filename} (${addedCount} additions, ${removedCount} deletions)`}
      className={cn(
        "rounded-lg border border-border bg-card/60 overflow-hidden flex flex-col",
        className
      )}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-muted/40 text-foreground flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="size-3.5 text-muted-foreground shrink-0" />
          <span className="font-mono text-xs font-medium text-foreground truncate">
            {filename}
          </span>
          <div className="flex items-center gap-1.5 ml-1 shrink-0">
            {addedCount > 0 && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-sans font-medium tabular-nums">
                {`+${addedCount}`}
              </span>
            )}
            {removedCount > 0 && (
              <span className="text-xs text-rose-600 dark:text-rose-400 font-sans font-medium tabular-nums">
                {`-${removedCount}`}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canCollapseUnchanged && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setChangesOnly((prev) => !prev)}
              className="h-6 px-2 text-[11px] font-sans gap-1 text-muted-foreground hover:text-foreground"
              aria-pressed={changesOnly}
            >
              {changesOnly ? (
                <>
                  <UnfoldVertical className="size-3" />
                  <span>Full file</span>
                </>
              ) : (
                <>
                  <FoldVertical className="size-3" />
                  <span>Changes only</span>
                </>
              )}
            </Button>
          )}
          <AppTooltip label={`${oldLabel} vs ${newLabel}`} side="bottom" align="end">
            <Badge
              variant="outline"
              className="text-[10px] font-sans text-muted-foreground shrink-0 max-w-[200px] truncate cursor-default"
            >
              {oldLabel} vs {newLabel}
            </Badge>
          </AppTooltip>
        </div>
      </div>

      {/* Code lines container / Empty state */}
      {isClean ? (
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-in fade-in-0 duration-200">
          <CheckCircle2 className="size-8 text-emerald-500/80 mb-2.5" />
          <p className="font-sans text-xs text-muted-foreground">
            No changes detected between this checkpoint and current files.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-250px)] min-h-[220px] py-1 font-mono text-xs">
          <div className="min-w-full w-fit">
            {renderRows.map((row) => {
              if (row.kind === "collapsed") {
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between px-3 py-1 my-0.5 bg-muted/40 border-y border-border/50 text-[11px] font-sans text-muted-foreground"
                  >
                    <span>
                      {row.hiddenCount} unchanged {row.hiddenCount === 1 ? "line" : "lines"} hidden
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setChangesOnly(false)}
                      className="h-5 px-1.5 text-[10px] font-sans text-muted-foreground hover:text-foreground"
                    >
                      Show all
                    </Button>
                  </div>
                );
              }

              const { line, index } = row;
              return (
                <div
                  key={index}
                  className={cn(
                    "flex items-stretch leading-5 transition-colors duration-100",
                    line.type === "added" &&
                      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-l-2 border-emerald-500",
                    line.type === "removed" &&
                      "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-l-2 border-rose-500",
                    line.type === "unchanged" &&
                      "text-muted-foreground/90 border-l-2 border-transparent hover:bg-muted/30"
                  )}
                >
                  {/* Old line number gutter */}
                  <span
                    aria-hidden="true"
                    className="w-8 shrink-0 font-mono text-[11px] text-muted-foreground/60 text-right pr-2 select-none"
                  >
                    {line.oldLineNumber ?? ""}
                  </span>

                  {/* New line number gutter */}
                  <span
                    aria-hidden="true"
                    className="w-8 shrink-0 font-mono text-[11px] text-muted-foreground/60 text-right pr-2 select-none"
                  >
                    {line.newLineNumber ?? ""}
                  </span>

                  {/* Prefix indicator */}
                  <span
                    aria-hidden="true"
                    className="w-4 shrink-0 font-mono select-none px-1 text-center"
                  >
                    {line.type === "added"
                      ? "+"
                      : line.type === "removed"
                      ? "-"
                      : " "}
                  </span>

                  {/* Line content */}
                  <span className="font-mono text-xs whitespace-pre select-text flex-1 min-h-[1.25rem] pr-2">
                    {line.content || "\u00A0"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
