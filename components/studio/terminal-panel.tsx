"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import {
  useStudioStore,
  StudioViewport,
  PreviewTheme,
} from "@/lib/store/studio-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AppTooltip,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Terminal,
  Trash2,
  ChevronDown,
  CornerDownLeft,
  AlertCircle,
  AlertTriangle,
  Copy,
  Check,
  HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function TerminalPanel() {
  const {
    terminalLogs,
    isTerminalOpen,
    terminalHeight,
    terminalFilter,
    dependencies,
    clearTerminalLogs,
    toggleTerminal,
    setTerminalHeight,
    setTerminalFilter,
    addTerminalLog,
    addDependency,
    removeDependency,
    setPreviewTheme,
    setViewport,
    setZoom,
    resetCurrentTemplate,
  } = useStudioStore(
    useShallow((state) => ({
      terminalLogs: state.terminalLogs,
      isTerminalOpen: state.isTerminalOpen,
      terminalHeight: state.terminalHeight,
      terminalFilter: state.terminalFilter,
      dependencies: state.dependencies,
      clearTerminalLogs: state.clearTerminalLogs,
      toggleTerminal: state.toggleTerminal,
      setTerminalHeight: state.setTerminalHeight,
      setTerminalFilter: state.setTerminalFilter,
      addTerminalLog: state.addTerminalLog,
      addDependency: state.addDependency,
      removeDependency: state.removeDependency,
      setPreviewTheme: state.setPreviewTheme,
      setViewport: state.setViewport,
      setZoom: state.setZoom,
      resetCurrentTemplate: state.resetCurrentTemplate,
    }))
  );

  const [inputVal, setInputVal] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isResizingRef = useRef(false);
  const startYRef = useRef(0);
  const startHeightRef = useRef(0);

  // Auto-scroll to bottom on new logs
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [terminalLogs, terminalFilter]);

  // Resizing logic for top handle (mouse, touch, and pen via Pointer Events)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    isResizingRef.current = true;
    setIsResizing(true);
    startYRef.current = e.clientY;
    startHeightRef.current = terminalHeight;
    document.body.style.cursor = "ns-resize";
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isResizingRef.current) return;
      const deltaY = startYRef.current - e.clientY;
      const newHeight = startHeightRef.current + deltaY;
      setTerminalHeight(newHeight);
    };

    const stopResizing = () => {
      if (isResizingRef.current) {
        isResizingRef.current = false;
        setIsResizing(false);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResizing);
    window.addEventListener("pointercancel", stopResizing);
    window.addEventListener("blur", stopResizing);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResizing);
      window.removeEventListener("pointercancel", stopResizing);
      window.removeEventListener("blur", stopResizing);
    };
  }, [setTerminalHeight]);

  // Filter logs based on active filter
  const filteredLogs = useMemo(() => {
    return terminalLogs.filter((entry) => {
      if (terminalFilter === "all") return true;
      if (terminalFilter === "errors") return entry.type === "error";
      if (terminalFilter === "warnings") return entry.type === "warn";
      if (terminalFilter === "logs") return entry.type === "log" || entry.type === "info";
      if (terminalFilter === "system")
        return entry.type === "system" || entry.type === "command" || entry.type === "result";
      return true;
    });
  }, [terminalLogs, terminalFilter]);

  // Count levels
  const counts = useMemo(() => {
    let errorCount = 0;
    let warnCount = 0;
    let logCount = 0;
    let sysCount = 0;

    for (const log of terminalLogs) {
      if (log.type === "error") errorCount += log.count;
      else if (log.type === "warn") warnCount += log.count;
      else if (log.type === "log" || log.type === "info") logCount += log.count;
      else sysCount += log.count;
    }

    return { errorCount, warnCount, logCount, sysCount };
  }, [terminalLogs]);

  // Execute typed command or JS expression
  const handleExecute = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = inputVal.trim();
    if (!cmd) return;

    // Add to command history
    setCommandHistory((prev) => [...prev, cmd]);
    setHistoryIndex(-1);
    setInputVal("");

    // Log the user command entry
    addTerminalLog({
      type: "command",
      message: cmd,
    });

    const parts = cmd.split(" ").filter(Boolean);
    const primary = parts[0]?.toLowerCase();
    const arg = parts.slice(1).join(" ").trim();

    // Built-in studio CLI commands
    if (primary === "clear" || primary === "cls") {
      clearTerminalLogs();
      return;
    }

    if (primary === "help") {
      addTerminalLog({
        type: "system",
        message: [
          "Available Studio Commands:",
          "  help                          - Show this command reference",
          "  clear                         - Clear all terminal logs",
          "  install <pkg> | add <pkg>     - Add npm package to dependencies (esm.sh)",
          "  remove <pkg>                  - Remove npm package from dependencies",
          "  deps | packages               - List active dependencies",
          "  theme <dark|light>            - Switch canvas preview theme",
          "  viewport <desktop|tablet|mobile|responsive>",
          "  zoom <50|75|100|125|150>      - Change canvas preview zoom",
          "  reset                         - Reset code to initial template",
          "  <any javascript>              - Evaluate JavaScript expression in sandbox",
          "                                  e.g.: 2 + 2, document.title, window.innerWidth",
        ].join("\n"),
      });
      return;
    }

    if (primary === "install" || primary === "add") {
      if (!arg) {
        addTerminalLog({
          type: "warn",
          message: "Usage: install <package-name> (e.g. install canvas-confetti)",
        });
        return;
      }
      addDependency(arg);
      addTerminalLog({
        type: "system",
        message: `Package "${arg}" added to studio dependencies.`,
      });
      return;
    }

    if (primary === "remove") {
      if (!arg) {
        addTerminalLog({
          type: "warn",
          message: "Usage: remove <package-name>",
        });
        return;
      }
      removeDependency(arg);
      addTerminalLog({
        type: "system",
        message: `Package "${arg}" removed from dependencies.`,
      });
      return;
    }

    if (primary === "deps" || primary === "packages") {
      addTerminalLog({
        type: "system",
        message:
          dependencies.length > 0
            ? `Active Dependencies (${dependencies.length}):\n  - ${dependencies.join("\n  - ")}`
            : "No custom external dependencies loaded.",
      });
      return;
    }

    if (primary === "theme") {
      if (arg === "dark" || arg === "light") {
        setPreviewTheme(arg as PreviewTheme);
        addTerminalLog({
          type: "system",
          message: `Preview theme switched to "${arg}".`,
        });
      } else {
        addTerminalLog({
          type: "warn",
          message: "Usage: theme dark | theme light",
        });
      }
      return;
    }

    if (primary === "viewport") {
      if (["desktop", "tablet", "mobile", "responsive"].includes(arg)) {
        setViewport(arg as StudioViewport);
        addTerminalLog({
          type: "system",
          message: `Viewport changed to "${arg}".`,
        });
      } else {
        addTerminalLog({
          type: "warn",
          message: "Usage: viewport desktop | tablet | mobile | responsive",
        });
      }
      return;
    }

    if (primary === "zoom") {
      const z = parseInt(arg, 10);
      if ([50, 75, 100, 125, 150].includes(z)) {
        setZoom(z);
        addTerminalLog({
          type: "system",
          message: `Canvas zoom set to ${z}%.`,
        });
      } else {
        addTerminalLog({
          type: "warn",
          message: "Usage: zoom 50 | 75 | 100 | 125 | 150",
        });
      }
      return;
    }

    if (primary === "reset") {
      resetCurrentTemplate();
      addTerminalLog({
        type: "system",
        message: "Starter blueprint template reset.",
      });
      return;
    }

    // Default: Evaluate as JavaScript expression inside Sandbox Iframe
    try {
      const iframe = document.querySelector<HTMLIFrameElement>(
        'iframe[title="21st.dev Live Component Preview"]'
      );
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage(
          {
            type: "EVAL_COMMAND",
            code: cmd,
            id: Date.now(),
          },
          "*"
        );
      } else {
        addTerminalLog({
          type: "warn",
          message: "Sandbox preview iframe is not currently active.",
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      addTerminalLog({
        type: "error",
        message: `Evaluation Error: ${msg}`,
      });
    }
  };

  // Keyboard navigation for command history
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIndex =
        historyIndex === -1
          ? commandHistory.length - 1
          : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInputVal(commandHistory[nextIndex]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex === -1) return;
      const nextIndex = historyIndex + 1;
      if (nextIndex >= commandHistory.length) {
        setHistoryIndex(-1);
        setInputVal("");
      } else {
        setHistoryIndex(nextIndex);
        setInputVal(commandHistory[nextIndex]);
      }
    }
  };

  const handleCopyLog = async (id: string, text: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error("Failed to copy log entry.");
    }
  };

  if (!isTerminalOpen) return null;

  return (
    <div
      style={{ height: `${terminalHeight}px` }}
      className={cn(
        "relative flex w-full flex-col border-t border-border bg-card text-card-foreground font-sans text-xs select-none shadow-lg z-20",
        isResizing ? "transition-none" : "transition-[height] duration-200 ease-smooth-out"
      )}
    >
      {/* Resizable Top Drag Handle */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Terminal height divider"
        aria-valuenow={terminalHeight}
        aria-valuemin={140}
        aria-valuemax={600}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") setTerminalHeight(terminalHeight + 24);
          if (e.key === "ArrowDown") setTerminalHeight(terminalHeight - 24);
        }}
        className="absolute top-0 left-0 right-0 h-1.5 cursor-ns-resize touch-none hover:bg-primary/40 transition-colors z-30 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div
          className={cn(
            "mx-auto h-0.5 w-12 rounded-full transition-colors mt-0.5",
            isResizing ? "bg-primary" : "bg-border group-hover:bg-primary"
          )}
        />
      </div>

      {/* Terminal Header & Filter Tabs */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-2.5 sm:px-3 pt-1 overflow-hidden">
        {/* Left: Terminal Title & Filters */}
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-1.5 text-foreground font-semibold text-xs font-sans mr-0.5 sm:mr-1 shrink-0">
            <Terminal className="size-3.5 text-muted-foreground" />
            <span className="hidden sm:inline">Terminal</span>
          </div>

          {/* Filter Pills with sliding indicator */}
          <div
            role="group"
            aria-label="Terminal log filters"
            className="relative flex items-center bg-muted p-0.5 rounded-lg text-xs font-sans overflow-x-auto max-w-full scrollbar-none"
          >
            {(
              [
                { id: "all", label: `All (${terminalLogs.length})` },
                {
                  id: "errors",
                  label: "Errors",
                  count: counts.errorCount,
                  icon: AlertCircle,
                  color: "text-destructive",
                },
                {
                  id: "warnings",
                  label: "Warnings",
                  count: counts.warnCount,
                  icon: AlertTriangle,
                  color: "text-amber-500 dark:text-amber-400",
                },
                { id: "logs", label: `Logs (${counts.logCount})` },
                { id: "system", label: "System" },
              ] as const
            ).map((tab) => {
              const isActive = terminalFilter === tab.id;
              const Icon = "icon" in tab ? tab.icon : null;
              const hasCount = "count" in tab && tab.count > 0;
              return (
                <Button
                  key={tab.id}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={isActive}
                  onClick={() => setTerminalFilter(tab.id)}
                  className={cn(
                    "relative z-10 flex h-6 items-center gap-1 px-2 py-0.5 rounded-md text-xs font-sans font-medium transition-colors cursor-pointer hover:bg-transparent",
                    isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-terminal-filter-pill"
                      className="absolute inset-0 rounded-md bg-background shadow-xs z-[-1]"
                      transition={{ type: "spring", bounce: 0, duration: 0.2 }}
                    />
                  )}
                  {Icon && (
                    <Icon
                      className={cn(
                        "size-3",
                        hasCount && "color" in tab ? tab.color : "text-muted-foreground"
                      )}
                    />
                  )}
                  <span>{tab.label}</span>
                  {hasCount && (
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-[10px] px-1.5 py-0 h-4 rounded-full font-sans font-semibold tabular-nums border-0",
                        tab.id === "errors"
                          ? "bg-destructive/15 text-destructive"
                          : "bg-amber-500/20 text-amber-600 dark:text-amber-300"
                      )}
                    >
                      {tab.count}
                    </Badge>
                  )}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Quick Help */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  addTerminalLog({
                    type: "system",
                    message: [
                      "Available Studio Commands:",
                      "  help                          - Show this command reference",
                      "  clear                         - Clear all terminal logs",
                      "  install <pkg> | add <pkg>     - Add npm package to dependencies (esm.sh)",
                      "  remove <pkg>                  - Remove npm package from dependencies",
                      "  deps | packages               - List active dependencies",
                      "  theme <dark|light>            - Switch canvas preview theme",
                      "  viewport <desktop|tablet|mobile|responsive>",
                      "  zoom <50|75|100|125|150>      - Change canvas preview zoom",
                      "  reset                         - Reset code to initial template",
                      "  <any javascript>              - Evaluate JavaScript expression in sandbox",
                    ].join("\n"),
                  });
                }}
                className="size-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                aria-label="Commands help"
              >
                <HelpCircle className="size-3.5" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="font-sans text-xs">
              CLI command guide
            </TooltipContent>
          </Tooltip>

          {/* Clear Logs */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={clearTerminalLogs}
                aria-label="Clear logs"
                className="size-7 text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="font-sans text-xs">
              Clear console logs
            </TooltipContent>
          </Tooltip>

          {/* Close Panel */}
          <AppTooltip label="Minimize terminal" shortcut="Ctrl+`" side="top" align="end">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTerminal}
              aria-label="Close terminal"
              className="size-7 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </Button>
          </AppTooltip>
        </div>
      </div>

      {/* Log Output Stream */}
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Terminal output logs"
        className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-1 select-text scroll-smooth"
      >
        {filteredLogs.length === 0 ? (
          <div className="flex h-full items-center justify-center text-muted-foreground text-xs italic select-none">
            No {terminalFilter !== "all" ? terminalFilter : ""} logs recorded yet.
          </div>
        ) : (
          filteredLogs.map((log) => {
            const isError = log.type === "error";
            const isWarn = log.type === "warn";
            const isCommand = log.type === "command";
            const isResult = log.type === "result";
            const isSystem = log.type === "system";

            return (
              <div
                key={log.id}
                className={`group relative flex items-start gap-2 rounded-sm px-2 py-1 leading-relaxed transition-colors hover:bg-muted/50 ${
                  isError
                    ? "bg-destructive/10 text-destructive border-l border-destructive/50"
                    : isWarn
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-l border-amber-500/50"
                    : isCommand
                    ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                    : isResult
                    ? "text-sky-600 dark:text-sky-300 bg-sky-500/10"
                    : isSystem
                    ? "text-purple-600 dark:text-purple-300/90 text-[11px]"
                    : "text-foreground/90"
                }`}
              >
                {/* Timestamp */}
                <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums select-none pt-0.5">
                  [{log.timestamp}]
                </span>

                {/* Level Tag / Symbol */}
                <span className="shrink-0 select-none pt-0.5">
                  {isError && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-destructive uppercase">
                      <AlertCircle className="size-3 text-destructive inline" />
                      ERR
                    </span>
                  )}
                  {isWarn && (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-amber-500 dark:text-amber-400 uppercase">
                      <AlertTriangle className="size-3 text-amber-500 dark:text-amber-400 inline" />
                      WARN
                    </span>
                  )}
                  {isCommand && (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">&gt;</span>
                  )}
                  {isResult && (
                    <span className="text-sky-600 dark:text-sky-400 font-bold">&lt;</span>
                  )}
                  {isSystem && (
                    <span className="text-[10px] text-purple-600 dark:text-purple-400 uppercase font-semibold">
                      SYS
                    </span>
                  )}
                  {log.type === "log" && (
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                      LOG
                    </span>
                  )}
                  {log.type === "info" && (
                    <span className="text-[10px] text-sky-600 dark:text-sky-400 uppercase font-semibold">
                      INFO
                    </span>
                  )}
                </span>

                {/* Message Body */}
                <div className="flex-1 whitespace-pre-wrap break-all text-xs font-mono">
                  {log.message}
                </div>

                {/* Repeat Badge (if repeated) */}
                {log.count > 1 && (
                  <Badge
                    variant="outline"
                    className="shrink-0 text-[10px] px-1 py-0 h-4 bg-muted border-border text-muted-foreground select-none"
                  >
                    {log.count}x
                  </Badge>
                )}

                {/* Copy Button */}
                <AppTooltip label="Copy log entry" side="left">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Copy log entry"
                    onClick={() => handleCopyLog(log.id, log.message)}
                    className="size-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity p-0 text-muted-foreground hover:text-foreground hover:bg-muted select-none cursor-pointer"
                  >
                    {copiedId === log.id ? (
                      <Check className="size-3.5 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </AppTooltip>
              </div>
            );
          })
        )}
      </div>

      {/* Interactive Command Prompt Line (REPL) */}
      <form
        onSubmit={handleExecute}
        className="flex h-8 shrink-0 items-center gap-2 border-t border-border bg-background px-3"
      >
        <label htmlFor="terminal-repl-input" className="sr-only">
          Terminal command or JavaScript expression
        </label>
        <span className="text-emerald-600 dark:text-emerald-400 font-bold select-none" aria-hidden="true">
          &gt;
        </span>
        <input
          id="terminal-repl-input"
          ref={inputRef}
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type JS expression or command (help, clear, install <pkg>, theme dark/light)..."
          className="flex-1 bg-transparent text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <AppTooltip label="Execute" shortcut="Enter" side="top" align="end">
          <Button
            type="submit"
            variant="ghost"
            size="icon-sm"
            aria-label="Execute command"
            className="size-7 text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <CornerDownLeft className="size-3.5" aria-hidden="true" />
          </Button>
        </AppTooltip>
      </form>
    </div>
  );
}
