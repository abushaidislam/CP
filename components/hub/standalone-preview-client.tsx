"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";
import { toast } from "sonner";
import {
  useStudioStore,
  type PreviewTheme,
  type UserComponent,
} from "@/lib/store/studio-store";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import { compileSandboxHtml } from "@/lib/sandbox/sandbox-compiler";
import {
  parseDemoControls,
  bakeSettingsIntoDemoCode,
  type DemoControlValue,
} from "@/lib/sandbox/demo-controls";
import { DemoControlsPanel } from "@/components/studio/demo-controls-panel";
import { SandboxStepLoader } from "@/components/ui/sandbox-step-loader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ArrowLeft,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";

export interface StandalonePreviewClientProps {
  id: string;
  initialComponent?: UserComponent | null;
  initialTheme?: PreviewTheme;
}

/**
 * Full-viewport standalone component preview with a minimal bottom-right
 * floating pill for live component settings/controls, theme, and reset.
 */
export function StandalonePreviewClient({
  id,
  initialComponent = null,
  initialTheme,
}: StandalonePreviewClientProps) {
  const { userComponents, ensureComponentFilesLoaded, globalPreviewTheme } =
    useStudioStore(
      useShallow((s) => ({
        userComponents: s.userComponents,
        ensureComponentFilesLoaded: s.ensureComponentFilesLoaded,
        globalPreviewTheme: s.previewTheme,
      }))
    );

  const [fetchedComponent, setFetchedComponent] = useState<UserComponent | null>(
    initialComponent
  );
  const [hasCheckedServer, setHasCheckedServer] = useState<boolean>(
    Boolean(initialComponent)
  );
  const [themeOverride, setThemeOverride] = useState<PreviewTheme | null>(
    initialTheme ?? null
  );
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const [hydrationStage, setHydrationStage] = useState<
    "compiling" | "hydrating-deps" | "mounting"
  >("compiling");
  const [showControls, setShowControls] = useState<boolean>(false);
  const [controlOverrides, setControlOverrides] = useState<
    Record<string, DemoControlValue>
  >({});

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const morphContainerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const [morphDims, setMorphDims] = useState<{
    closedWidth: number;
    closedHeight: number;
    openWidth: number;
    openHeight: number;
  }>({
    closedWidth: 114,
    closedHeight: 42,
    openWidth: 320,
    openHeight: 320,
  });
  const controlOverridesRef = useRef<Record<string, DemoControlValue>>({});
  controlOverridesRef.current = controlOverrides;

  const resolvedTheme: PreviewTheme =
    themeOverride || globalPreviewTheme || "dark";
  const resolvedThemeRef = useRef<PreviewTheme>(resolvedTheme);
  resolvedThemeRef.current = resolvedTheme;

  const component = useMemo<UserComponent | null>(() => {
    if (fetchedComponent) return fetchedComponent;
    const direct = userComponents?.[id];
    if (direct) return direct;

    const builtin = DEFAULT_TEMPLATES.find((t) => t.id === id);
    if (builtin) {
      const demoContent =
        builtin.files["default.tsx"] ?? builtin.files["demo.tsx"] ?? "";
      return {
        id: builtin.id,
        name: builtin.name,
        description: builtin.description,
        category: builtin.category,
        files: {
          "component.tsx": builtin.files["component.tsx"],
          "default.tsx": demoContent,
          "demo.tsx": demoContent,
          "index.css": builtin.files["index.css"],
        },
        dependencies: builtin.dependencies,
        createdAt: 0,
        updatedAt: 0,
      };
    }

    return null;
  }, [fetchedComponent, userComponents, id]);

  const needsFiles = Boolean(
    !component ||
      component.filesLoaded === false ||
      !component.files?.["component.tsx"]?.trim()
  );

  useEffect(() => {
    if (!id || !needsFiles) {
      setHasCheckedServer(true);
      return;
    }

    let cancelled = false;
    const hydrate = async () => {
      try {
        const loaded = await ensureComponentFilesLoaded(id);
        if (!cancelled && loaded) {
          setFetchedComponent(loaded);
        }
      } finally {
        if (!cancelled) {
          setHasCheckedServer(true);
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [id, needsFiles, ensureComponentFilesLoaded]);

  const demoSource = useMemo(() => {
    if (!component?.files) return "";
    return component.files["default.tsx"] ?? component.files["demo.tsx"] ?? "";
  }, [component]);

  const parsedDemoControls = useMemo(
    () => parseDemoControls(demoSource),
    [demoSource]
  );

  const hasInteractiveControls =
    parsedDemoControls.status === "active" &&
    parsedDemoControls.controls.length > 0;

  const effectiveControlValues = useMemo(
    () => ({
      ...parsedDemoControls.defaultValues,
      ...controlOverrides,
    }),
    [parsedDemoControls.defaultValues, controlOverrides]
  );

  const pushDemoProps = (nextOverrides: Record<string, DemoControlValue>) => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "SET_DEMO_PROPS", props: nextOverrides },
        "*"
      );
    }
  };

  const handleControlChange = (key: string, value: DemoControlValue) => {
    if (key.toLowerCase() === "theme" && typeof value === "string") {
      if (value === "light" || value === "dark") {
        setThemeOverride(value);
      } else if (value === "auto") {
        setThemeOverride("dark");
      }
    }
    setControlOverrides((prev) => {
      const next = { ...prev, [key]: value };
      controlOverridesRef.current = next;
      pushDemoProps(next);
      return next;
    });
  };

  const handleResetKey = (key: string) => {
    setControlOverrides((prev) => {
      const next = { ...prev };
      delete next[key];
      controlOverridesRef.current = next;
      pushDemoProps(next);
      return next;
    });
  };

  const handleResetAll = () => {
    setControlOverrides({});
    controlOverridesRef.current = {};
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "RESET_DEMO_PROPS" },
        "*"
      );
    }
  };

  const handleToggleTheme = () => {
    const nextTheme: PreviewTheme = resolvedTheme === "dark" ? "light" : "dark";
    setThemeOverride(nextTheme);
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "SET_PREVIEW_THEME", theme: nextTheme },
        "*"
      );
      iframeRef.current.contentWindow.postMessage(
        { type: "SET_CANVAS_BG", canvasBg: nextTheme === "dark" ? "dark" : "light" },
        "*"
      );
    }
  };

  const handleCopyBakedCode = async () => {
    if (!demoSource) return;
    const baked =
      Object.keys(controlOverrides).length > 0
        ? bakeSettingsIntoDemoCode(demoSource, controlOverrides)
        : demoSource;
    try {
      await navigator.clipboard.writeText(baked);
      toast.success("Copied tuned demo code to clipboard");
    } catch {
      toast.error("Failed to copy code");
    }
  };

  const { compiledHtml, compileError } = useMemo(() => {
    if (!component || needsFiles) {
      return { compiledHtml: "", compileError: null };
    }
    const files = component.files || {};
    const componentCode = files["component.tsx"] || "";
    const cssCode = files["index.css"] || "";
    const dependencies = component.dependencies || [];

    try {
      const initialCompileTheme = resolvedThemeRef.current;
      const res = compileSandboxHtml(
        componentCode,
        demoSource,
        cssCode,
        dependencies,
        initialCompileTheme === "dark" ? "dark" : "light",
        initialCompileTheme
      );
      return { compiledHtml: res.html, compileError: res.error };
    } catch (err) {
      return {
        compiledHtml: "",
        compileError: err instanceof Error ? err.message : String(err),
      };
    }
  }, [component, needsFiles, demoSource]);

  useEffect(() => {
    if (!compiledHtml) return;
    setIsIframeLoading(true);
    setHydrationStage("compiling");

    const handleMsg = (e: MessageEvent) => {
      if (iframeRef.current && e.source !== iframeRef.current.contentWindow) {
        return;
      }
      if (
        e.data?.type === "SANDBOX_STAGE" &&
        (e.data.stage === "hydrating-deps" || e.data.stage === "mounting")
      ) {
        setHydrationStage(e.data.stage);
      }
      if (e.data?.type === "RENDER_SUCCESS" || e.data?.type === "RUNTIME_ERROR") {
        setIsIframeLoading(false);
        if (e.data?.type === "RENDER_SUCCESS" && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            { type: "SET_PREVIEW_THEME", theme: resolvedThemeRef.current },
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            {
              type: "SET_CANVAS_BG",
              canvasBg: resolvedThemeRef.current === "dark" ? "dark" : "light",
            },
            "*"
          );
          if (Object.keys(controlOverridesRef.current).length > 0) {
            pushDemoProps(controlOverridesRef.current);
          }
        }
      }
    };

    window.addEventListener("message", handleMsg);
    return () => window.removeEventListener("message", handleMsg);
  }, [compiledHtml, reloadKey]);

  // Outside click / Escape closes the morphed controls panel
  useEffect(() => {
    if (!showControls || !hasInteractiveControls) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          "[data-radix-popper-content-wrapper], [role='menu'], [role='listbox'], [role='dialog']"
        )
      ) {
        return;
      }
      if (
        morphContainerRef.current &&
        !morphContainerRef.current.contains(target)
      ) {
        setShowControls(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowControls(false);
    };
    document.addEventListener("click", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [showControls, hasInteractiveControls]);

  // Measure closed pill & open controls panel so CSS width/height/radius morph smoothly
  useEffect(() => {
    if (needsFiles) return;

    const measure = () => {
      const maxOpenWidth = Math.min(320, Math.max(240, window.innerWidth - 32));
      const maxOpenHeight = Math.min(Math.round(window.innerHeight * 0.7), 540);
      const pillEl = pillRef.current;
      const panelEl = panelRef.current;

      const nextClosedW = pillEl ? Math.ceil(pillEl.offsetWidth) : hasInteractiveControls ? 114 : 78;
      const nextClosedH = pillEl ? Math.ceil(pillEl.offsetHeight) : 42;
      const rawPanelH = panelEl ? Math.ceil(panelEl.scrollHeight) : 320;
      const nextOpenH = Math.min(Math.max(rawPanelH, 172), maxOpenHeight);

      setMorphDims((prev) => {
        if (
          prev.closedWidth === nextClosedW &&
          prev.closedHeight === nextClosedH &&
          prev.openWidth === maxOpenWidth &&
          prev.openHeight === nextOpenH
        ) {
          return prev;
        }
        return {
          closedWidth: nextClosedW,
          closedHeight: nextClosedH,
          openWidth: maxOpenWidth,
          openHeight: nextOpenH,
        };
      });
    };

    measure();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => measure())
        : null;
    if (ro) {
      if (pillRef.current) ro.observe(pillRef.current);
      if (panelRef.current) ro.observe(panelRef.current);
    }
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [needsFiles, hasInteractiveControls, parsedDemoControls.controls.length, showControls]);

  if (!component && hasCheckedServer) {
    return (
      <main className="min-h-dvh w-full bg-background text-foreground flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-sm rounded-xl border border-border bg-card p-6 flex flex-col items-center gap-3">
          <h1 className="text-sm font-semibold text-foreground">
            Component Not Found
          </h1>
          <p className="text-xs text-muted-foreground">
            No component matching <span className="font-mono">{id}</span> could be loaded for preview.
          </p>
          <Button asChild variant="outline" size="sm" className="rounded-md gap-1.5 mt-1">
            <Link href="/">
              <ArrowLeft className="size-3.5" />
              <span>Back to Gallery</span>
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  if (compileError) {
    return (
      <main className="min-h-dvh w-full bg-background text-foreground flex flex-col items-center justify-center p-6 text-center font-sans">
        <div
          role="alert"
          className="max-w-md rounded-xl border border-destructive/30 bg-destructive/10 p-6 flex flex-col items-center gap-3"
        >
          <h1 className="text-sm font-semibold text-destructive">
            Preview Compilation Error
          </h1>
          <p className="text-xs text-destructive/90 break-words">
            {compileError}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setReloadKey((k) => k + 1);
              setIsIframeLoading(true);
            }}
            className="rounded-md gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            <span>Retry Preview</span>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <TooltipProvider delayDuration={250}>
      <main
        className={
          resolvedTheme === "light"
            ? "fixed inset-0 w-screen h-dvh overflow-hidden bg-white font-sans"
            : "fixed inset-0 w-screen h-dvh overflow-hidden bg-zinc-950 font-sans"
        }
      >
        {(needsFiles || isIframeLoading) && (
          <div
            aria-busy="true"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/95 backdrop-blur-xs select-none pointer-events-none p-6"
          >
            <SandboxStepLoader
              activeStep={
                needsFiles || hydrationStage === "compiling"
                  ? 0
                  : hydrationStage === "hydrating-deps"
                    ? 1
                    : 2
              }
            />
          </div>
        )}

        {!needsFiles && compiledHtml && (
          <iframe
            ref={iframeRef}
            key={`${component?.id || id}-${reloadKey}`}
            title={`${component?.name || id} Preview`}
            srcDoc={compiledHtml}
            onLoad={() => {
              setHydrationStage((prev) =>
                prev === "compiling" ? "hydrating-deps" : prev
              );
            }}
            sandbox="allow-scripts allow-modals allow-popups"
            className="w-full h-full border-0"
          />
        )}

        {/* Morphing Floating Bottom-Right Controls Pill <-> Settings Panel */}
        {!needsFiles && (
          <div
            ref={morphContainerRef}
            data-open={showControls && hasInteractiveControls ? "true" : "false"}
            style={
              {
                "--morph-closed-w": `${morphDims.closedWidth}px`,
                "--morph-closed-h": `${morphDims.closedHeight}px`,
                "--morph-open-w": `${morphDims.openWidth}px`,
                "--morph-open-h": `${morphDims.openHeight}px`,
              } as React.CSSProperties
            }
            className={
              showControls && hasInteractiveControls
                ? "t-preview-morph fixed bottom-4 right-4 z-30 border border-border bg-card/95 backdrop-blur-md shadow-2xl"
                : "t-preview-morph fixed bottom-4 right-4 z-30 border border-border/80 bg-card/85 backdrop-blur-md shadow-lg"
            }
          >
            {hasInteractiveControls && (
              <aside
                ref={panelRef}
                aria-label="Component Controls"
                aria-hidden={!showControls}
                inert={!showControls ? true : undefined}
                className="t-preview-morph-panel"
              >
                <DemoControlsPanel
                  parsed={parsedDemoControls}
                  values={effectiveControlValues}
                  modifiedKeys={Object.keys(controlOverrides)}
                  onChangeValue={handleControlChange}
                  onResetKey={handleResetKey}
                  onResetAll={handleResetAll}
                  onCopyBakedCode={handleCopyBakedCode}
                  onClose={() => setShowControls(false)}
                  readOnly
                  className="flex-1 min-h-0 h-auto w-full shrink border-0 bg-transparent"
                />
              </aside>
            )}

            <div
              ref={pillRef}
              className="t-preview-morph-pill flex items-center gap-1 p-1"
            >
              {hasInteractiveControls && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={showControls ? "secondary" : "ghost"}
                      size="icon"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowControls((v) => !v);
                      }}
                      aria-label={showControls ? "Hide Controls" : "Show Controls"}
                      aria-expanded={showControls}
                      aria-pressed={showControls}
                      className="relative size-8 rounded-full text-muted-foreground hover:text-foreground"
                    >
                      <SlidersHorizontal className="t-preview-morph-icon size-3.5" />
                      {!showControls && (
                        <Badge
                          variant="secondary"
                          className="pointer-events-none absolute -top-1 -right-1 h-3.5 min-w-3.5 rounded-full px-1 py-0 text-[9px] font-sans font-semibold tabular-nums bg-primary text-primary-foreground"
                        >
                          {parsedDemoControls.controls.length}
                        </Badge>
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="font-sans text-xs">
                    {showControls ? "Hide Controls" : "Controls"}
                  </TooltipContent>
                </Tooltip>
              )}

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleToggleTheme}
                    aria-label={resolvedTheme === "dark" ? "Light Mode" : "Dark Mode"}
                    className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                  >
                    {resolvedTheme === "dark" ? (
                      <Sun className="size-3.5" />
                    ) : (
                      <Moon className="size-3.5" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="font-sans text-xs">
                  {resolvedTheme === "dark" ? "Light Mode" : "Dark Mode"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      handleResetAll();
                      setReloadKey((k) => k + 1);
                      setIsIframeLoading(true);
                    }}
                    aria-label="Reset Preview"
                    className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="font-sans text-xs">
                  Reset Preview
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        )}
      </main>
    </TooltipProvider>
  );
}
