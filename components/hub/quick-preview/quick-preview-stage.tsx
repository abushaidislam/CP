"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { PreviewTheme, UserComponent } from "@/lib/store/studio-store";
import type {
  DemoControlValue,
  ParsedDemoControls,
} from "@/lib/sandbox/demo-controls";
import type { SandboxPreviewStage } from "@/hooks/use-sandbox-preview";
import { DemoControlsPanel } from "@/components/studio/demo-controls-panel";
import { SandboxStepLoader } from "@/components/ui/sandbox-step-loader";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import {
  QuickPreviewTooltip,
  formatOptionLabel,
  getComponentMonogram,
  getUsablePreviewSrc,
} from "./quick-preview-shared";

function resolveAutoPreviewTheme(): PreviewTheme {
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    if (root.classList.contains("dark")) return "dark";
    if (root.classList.contains("light")) return "light";
  }
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
  ) {
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }
  return "dark";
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

export interface QuickPreviewStageProps {
  component: UserComponent;
  prevComponent: UserComponent | null;
  nextComponent: UserComponent | null;
  navDirection: 1 | -1;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  compiledHtml: string;
  compileError: string | null;
  reloadKey: number;
  isWaitingForFiles: boolean;
  isIframeLoading: boolean;
  isPreviewSlow: boolean;
  hydrationStage: SandboxPreviewStage;
  showControls: boolean;
  parsedDemoControls: ParsedDemoControls;
  effectiveControlValues: Record<string, DemoControlValue>;
  modifiedControlKeys: string[];
  hasNativeThemeControl: boolean;
  stageThemeSelect: "auto" | "dark" | "light";
  onNavigateComponent: (nextId: string, directionHint?: 1 | -1) => void;
  onRetryPreview: () => void;
  onIframeLoad: () => void;
  onControlChange: (key: string, value: DemoControlValue) => void;
  onResetControlKey: (key: string) => void;
  onResetAllControls: () => void;
  onCopyBakedDemo: () => void;
  onCloseControls: () => void;
  onSelectStageTheme: (theme: "auto" | "dark" | "light") => void;
  onChangePreviewTheme: (theme: PreviewTheme) => void;
}

/**
 * Centered live sandbox stage with flanking prev/next carousel peeks and
 * an optional side-by-side DemoControlsPanel drawer.
 */
export function QuickPreviewStage({
  component,
  prevComponent,
  nextComponent,
  navDirection,
  iframeRef,
  compiledHtml,
  compileError,
  reloadKey,
  isWaitingForFiles,
  isIframeLoading,
  isPreviewSlow,
  hydrationStage,
  showControls,
  parsedDemoControls,
  effectiveControlValues,
  modifiedControlKeys,
  hasNativeThemeControl,
  stageThemeSelect,
  onNavigateComponent,
  onRetryPreview,
  onIframeLoad,
  onControlChange,
  onResetControlKey,
  onResetAllControls,
  onCopyBakedDemo,
  onCloseControls,
  onSelectStageTheme,
  onChangePreviewTheme,
}: QuickPreviewStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const prevPreviewSrc = getUsablePreviewSrc(prevComponent);
  const nextPreviewSrc = getUsablePreviewSrc(nextComponent);

  const fallbackThemeControl = !hasNativeThemeControl ? (
    <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/35 px-3 py-1.5 transition-colors hover:bg-muted/55">
      <span className="text-xs font-medium text-foreground truncate">Theme</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 rounded-md text-xs font-semibold text-foreground hover:bg-muted gap-1"
          >
            <span>{formatOptionLabel(stageThemeSelect)}</span>
            <ChevronDown
              className="size-3.5 text-muted-foreground"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-36 rounded-lg border-border bg-popover text-popover-foreground font-sans"
        >
          {(["auto", "dark", "light"] as const).map((opt) => (
            <DropdownMenuItem
              key={opt}
              onClick={() => {
                onSelectStageTheme(opt);
                onChangePreviewTheme(
                  opt === "auto" ? resolveAutoPreviewTheme() : opt
                );
              }}
              className="flex items-center justify-between rounded-md text-[13px] cursor-pointer"
            >
              <span>{formatOptionLabel(opt)}</span>
              {stageThemeSelect === opt && (
                <Check
                  className="size-3.5 text-primary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  ) : null;

  return (
    <div className="relative w-full flex-1 min-h-0 flex flex-col md:flex-row items-center justify-center overflow-x-hidden px-3 sm:px-5 lg:px-14 xl:px-20 2xl:px-24 py-1 gap-2 md:gap-0">
      {/* Left Peeking Adjacent Component Card */}
      {prevComponent && (
        <QuickPreviewTooltip
          label={`Previous: ${prevComponent.name}`}
          shortcut="←"
          side="right"
        >
          <Button
            variant="ghost"
            onClick={() => onNavigateComponent(prevComponent.id, -1)}
            aria-label={`Preview previous component: ${prevComponent.name}`}
            className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 h-[clamp(420px,calc(100dvh-12.5rem),800px)] w-[48px] xl:w-[64px] 2xl:w-[80px] p-1.5 pl-0 rounded-r-xl border border-l-0 border-border bg-card hover:bg-card overflow-hidden opacity-75 hover:opacity-100 transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] items-stretch justify-stretch"
          >
            <div className="w-full h-full rounded-r-md border border-l-0 border-border/60 bg-background overflow-hidden flex items-center justify-center">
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
        </QuickPreviewTooltip>
      )}

      {/* Left Carousel Chevron */}
      <div className="hidden md:flex items-center justify-center w-8 lg:w-10 shrink-0 mr-1.5 lg:mr-2.5">
        {prevComponent && (
          <QuickPreviewTooltip
            label={`Previous: ${prevComponent.name}`}
            shortcut="←"
            side="right"
          >
            <Button
              variant="outline"
              size="icon"
              onClick={() => onNavigateComponent(prevComponent.id, -1)}
              aria-label={`Previous component: ${prevComponent.name}`}
              className="studio-icon-btn size-8 rounded-md border-border/80 bg-card/80 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <ChevronLeft
                className="size-4"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </Button>
          </QuickPreviewTooltip>
        )}
      </div>

      {/* Dominant Center Stage Frame */}
      <div className="relative w-full max-w-[1280px] h-[clamp(380px,calc(100dvh-12.5rem),860px)] md:h-[clamp(460px,calc(100dvh-9.75rem),860px)] min-w-0">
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
            className="w-full h-full flex flex-col gap-2 min-w-0 [contain:layout_style]"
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
                  onClick={onRetryPreview}
                >
                  <RotateCcw
                    className="size-3.5"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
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
                        hydrationStage === "compiling"
                          ? 0
                          : hydrationStage === "hydrating-deps"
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
                        onClick={onRetryPreview}
                      >
                        <RotateCcw
                          className="size-3"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        <span>Retry Preview</span>
                      </Button>
                    )}
                  </div>
                )}

                {!isWaitingForFiles && (
                  <iframe
                    ref={iframeRef}
                    key={`${component.id}-${reloadKey}`}
                    title={`${component.name} Preview`}
                    srcDoc={compiledHtml}
                    onLoad={onIframeLoad}
                    sandbox="allow-scripts allow-modals allow-popups"
                    className="w-full h-full border-0"
                  />
                )}
              </div>

              {/* Optional Side-by-Side Controls Drawer inside the Stage Frame */}
              {showControls && (
                <DemoControlsPanel
                  parsed={parsedDemoControls}
                  values={effectiveControlValues}
                  modifiedKeys={modifiedControlKeys}
                  onChangeValue={onControlChange}
                  onResetKey={onResetControlKey}
                  onResetAll={onResetAllControls}
                  onCopyBakedCode={onCopyBakedDemo}
                  onClose={onCloseControls}
                  readOnly
                  extraControls={fallbackThemeControl}
                  className="w-full lg:w-72 sm:w-full h-56 lg:h-full border-l-0 border-t lg:border-t-0 lg:border-l"
                />
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Mobile / Tablet Previous & Next Navigation */}
      {(prevComponent || nextComponent) && (
        <div className="flex md:hidden items-center justify-between gap-2 w-full shrink-0">
          <Button
            variant="outline"
            size="sm"
            disabled={!prevComponent}
            onClick={() =>
              prevComponent && onNavigateComponent(prevComponent.id, -1)
            }
            aria-label={
              prevComponent
                ? `Previous component: ${prevComponent.name}`
                : "No previous component"
            }
            className="h-8 px-2.5 rounded-md border-border/80 bg-card/80 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted gap-1"
          >
            <ChevronLeft
              className="size-4"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span>Previous</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!nextComponent}
            onClick={() =>
              nextComponent && onNavigateComponent(nextComponent.id, 1)
            }
            aria-label={
              nextComponent
                ? `Next component: ${nextComponent.name}`
                : "No next component"
            }
            className="h-8 px-2.5 rounded-md border-border/80 bg-card/80 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted gap-1"
          >
            <span>Next</span>
            <ChevronRight
              className="size-4"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </Button>
        </div>
      )}

      {/* Right Carousel Chevron */}
      <div className="hidden md:flex items-center justify-center w-8 lg:w-10 shrink-0 ml-1.5 lg:ml-2.5">
        {nextComponent && (
          <QuickPreviewTooltip
            label={`Next: ${nextComponent.name}`}
            shortcut="→"
            side="left"
          >
            <Button
              variant="outline"
              size="icon"
              onClick={() => onNavigateComponent(nextComponent.id, 1)}
              aria-label={`Next component: ${nextComponent.name}`}
              className="studio-icon-btn size-8 rounded-md border-border/80 bg-card/80 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <ChevronRight
                className="size-4"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </Button>
          </QuickPreviewTooltip>
        )}
      </div>

      {/* Right Peeking Adjacent Component Card */}
      {nextComponent && (
        <QuickPreviewTooltip
          label={`Next: ${nextComponent.name}`}
          shortcut="→"
          side="left"
        >
          <Button
            variant="ghost"
            onClick={() => onNavigateComponent(nextComponent.id, 1)}
            aria-label={`Preview next component: ${nextComponent.name}`}
            className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 h-[clamp(420px,calc(100dvh-12.5rem),800px)] w-[48px] xl:w-[64px] 2xl:w-[80px] p-1.5 pr-0 rounded-l-xl border border-r-0 border-border bg-card hover:bg-card overflow-hidden opacity-80 hover:opacity-100 transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] items-stretch justify-stretch"
          >
            <div className="w-full h-full rounded-l-md border border-r-0 border-border/60 bg-background overflow-hidden flex items-center justify-center">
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
        </QuickPreviewTooltip>
      )}
    </div>
  );
}
