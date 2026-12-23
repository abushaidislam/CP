"use client";

import React from "react";
import type {
  CanvasBackground,
  PreviewTheme,
  StudioViewport,
} from "@/lib/store/studio-store";
import type { PreviewFitMode } from "@/lib/sandbox/sandbox-compiler";
import type { ParsedDemoControls } from "@/lib/sandbox/demo-controls";
import type { SandboxHydrationMode } from "../canvas-preview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  ArrowsClockwise,
  Camera,
  Check,
  CornersIn,
  CornersOut,
  CursorClick,
  DeviceMobile,
  DeviceTablet,
  DotsThree,
  Monitor,
  Moon,
  PaintBrush,
  SlidersHorizontal,
  SpinnerGap,
  Stack,
  Sun,
  VideoCamera,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface CanvasToolbarProps {
  viewport: StudioViewport;
  isFluidResponsive: boolean;
  draggedWidth: number | null;
  computedWidth: string;
  onSelectViewport: (vp: StudioViewport) => void;
  isSimulatingHover: boolean;
  isSandboxLoading: boolean;
  error: string | null;
  hydrationMode: SandboxHydrationMode;
  isControlsOpen: boolean;
  onToggleControls: () => void;
  parsedDemoControls: ParsedDemoControls;
  modifiedControlKeysCount: number;
  onTriggerTestSimulation: () => void;
  previewTheme: PreviewTheme;
  onThemeChange: (nextTheme: PreviewTheme) => void;
  canvasBg: CanvasBackground;
  onCanvasBgChange: (bg: CanvasBackground) => void;
  isReloading: boolean;
  onReload: () => void;
  isCapturingSnapshot: boolean;
  captureSuccess: boolean;
  currentPreviewImage?: string;
  onCaptureSnapshot: (
    action?: "thumbnail" | "both" | "download" | "copy"
  ) => void;
  isRecordingOpen?: boolean;
  onOpenRecordingModal: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  fitMode: PreviewFitMode;
  onFitModeChange: (fit: PreviewFitMode) => void;
}

export function CanvasToolbar({
  viewport,
  isFluidResponsive,
  draggedWidth,
  computedWidth,
  onSelectViewport,
  isSimulatingHover,
  isSandboxLoading,
  error,
  hydrationMode,
  isControlsOpen,
  onToggleControls,
  parsedDemoControls,
  modifiedControlKeysCount,
  onTriggerTestSimulation,
  previewTheme,
  onThemeChange,
  canvasBg,
  onCanvasBgChange,
  isReloading,
  onReload,
  isCapturingSnapshot,
  captureSuccess,
  currentPreviewImage,
  onCaptureSnapshot,
  isRecordingOpen = false,
  onOpenRecordingModal,
  isFullscreen,
  onToggleFullscreen,
  zoom,
  onZoomChange,
  fitMode,
  onFitModeChange,
}: CanvasToolbarProps) {
  return (
    <div className="studio-toolbar-surface flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-2.5 @[420px]:px-3 select-none transition-colors overflow-hidden">
      {/* Left: Icon-Only Viewport Switcher & Dimension Badge */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
        <Tabs
          value={isFluidResponsive ? "responsive" : viewport}
          onValueChange={(val) => onSelectViewport(val as StudioViewport)}
        >
          <TabsList className="h-8 bg-muted p-0.5 rounded-lg gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger
                  value="responsive"
                  aria-label="Fluid responsive viewport"
                  className="size-7 p-0 text-xs font-sans rounded-md transition-colors"
                >
                  <Stack className="size-4" weight={isFluidResponsive ? "fill" : "regular"} aria-hidden="true" />
                  <span className="sr-only">Fluid</span>
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                Fluid Viewport (100%)
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger
                  value="desktop"
                  aria-label="Desktop viewport"
                  className="size-7 p-0 text-xs font-sans rounded-md transition-colors"
                >
                  <Monitor className="size-4" weight={!isFluidResponsive && viewport === "desktop" ? "fill" : "regular"} aria-hidden="true" />
                  <span className="sr-only">Desktop</span>
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                Desktop Viewport (1200px)
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger
                  value="tablet"
                  aria-label="Tablet viewport"
                  className="size-7 p-0 text-xs font-sans rounded-md transition-colors"
                >
                  <DeviceTablet className="size-4" weight={!isFluidResponsive && viewport === "tablet" ? "fill" : "regular"} aria-hidden="true" />
                  <span className="sr-only">Tablet</span>
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                Tablet Viewport (768px)
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <TabsTrigger
                  value="mobile"
                  aria-label="Mobile viewport"
                  className="size-7 p-0 text-xs font-sans rounded-md transition-colors"
                >
                  <DeviceMobile className="size-4" weight={!isFluidResponsive && viewport === "mobile" ? "fill" : "regular"} aria-hidden="true" />
                  <span className="sr-only">Mobile</span>
                </TabsTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="font-sans text-xs">
                Mobile Viewport (375px)
              </TooltipContent>
            </Tooltip>
          </TabsList>
        </Tabs>

        <Badge
          variant="secondary"
          className="hidden @[580px]:inline-flex h-6 rounded-md px-2 text-xs font-sans font-normal text-muted-foreground tabular-nums whitespace-nowrap shrink-0"
        >
          {draggedWidth !== null
            ? `${draggedWidth}px`
            : isFluidResponsive
            ? "100% Fluid"
            : computedWidth}
        </Badge>
      </div>

      {/* Center: Subtle Status */}
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 min-w-0 overflow-hidden"
      >
        {isSimulatingHover ? (
          <span className="text-xs font-sans text-muted-foreground animate-pulse truncate">
            Simulating pointer...
          </span>
        ) : isSandboxLoading && !error && hydrationMode === "warm" ? (
          <div className="flex items-center gap-1.5 text-xs font-sans text-muted-foreground truncate">
            <SpinnerGap className="size-3.5 animate-spin text-muted-foreground shrink-0" weight="regular" aria-hidden="true" />
            <span className="truncate hidden @[360px]:inline">
              Syncing live changes...
            </span>
          </div>
        ) : null}
      </div>

      {/* Right: Pure Icon-Only Canvas Controls */}
      <div className="flex items-center gap-1 shrink-0">
        {/* 21st.dev Native Component Controls Panel Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onToggleControls}
              aria-label="Toggle 21st.dev Native Component Controls"
              aria-pressed={isControlsOpen}
              className={cn(
                "studio-icon-btn relative size-7 rounded-md transition-colors",
                isControlsOpen
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <SlidersHorizontal className="size-4" weight={isControlsOpen ? "fill" : "regular"} aria-hidden="true" />
              {parsedDemoControls.status === "active" &&
                parsedDemoControls.controls.length > 0 && (
                  <Badge
                    variant="secondary"
                    className={cn(
                      "pointer-events-none absolute -top-1 -right-1 h-3.5 min-w-3.5 rounded-full px-1 py-0 text-[10px] font-sans font-semibold leading-none tabular-nums",
                      modifiedControlKeysCount > 0
                        ? "bg-primary text-primary-foreground"
                        : "bg-foreground text-background"
                    )}
                  >
                    {modifiedControlKeysCount > 0
                      ? modifiedControlKeysCount
                      : parsedDemoControls.controls.length}
                  </Badge>
                )}
              <span className="sr-only">21st.dev Controls</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-sans text-xs">
            {parsedDemoControls.status === "active"
              ? `21st.dev Native Controls (${parsedDemoControls.controls.length} active${
                  modifiedControlKeysCount > 0
                    ? `, ${modifiedControlKeysCount} edited`
                    : ""
                })`
              : "21st.dev Native Component Controls (setup settings)"}
          </TooltipContent>
        </Tooltip>

        {/* Simulated Hover trigger - Icon-Only */}
        <AppTooltip
          label="Simulate pointer hover & interactions inside sandbox"
          side="bottom"
          wrapDisabled
        >
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onTriggerTestSimulation}
            disabled={isSimulatingHover}
            aria-label="Simulate pointer hover"
            className="studio-icon-btn hidden @[640px]:inline-flex size-7 rounded-md text-muted-foreground hover:text-foreground"
          >
            <CursorClick className="size-4" weight="regular" aria-hidden="true" />
            <span className="sr-only">Simulate</span>
          </Button>
        </AppTooltip>

        {/* Component Preview Dark / Light Theme Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Toggle preview theme"
              onClick={() =>
                onThemeChange(previewTheme === "dark" ? "light" : "dark")
              }
              className="studio-icon-btn size-7 rounded-md text-muted-foreground hover:text-foreground"
            >
              <span className="t-icon-swap size-4" data-state={previewTheme === "dark" ? "a" : "b"} aria-hidden="true">
                <span className="t-icon" data-icon="a">
                  <Sun className="size-4" weight="duotone" aria-hidden="true" />
                </span>
                <span className="t-icon" data-icon="b">
                  <Moon className="size-4" weight="duotone" aria-hidden="true" />
                </span>
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-sans text-xs">
            Preview theme:{" "}
            {previewTheme === "dark"
              ? "Dark (click for Light)"
              : "Light (click for Dark)"}
          </TooltipContent>
        </Tooltip>

        {/* Canvas Background Dropdown */}
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Canvas background"
                  className="studio-icon-btn hidden @[500px]:inline-flex size-7 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <PaintBrush className="size-4" weight="regular" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="font-sans text-xs">
              Canvas background style
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent
            align="end"
            className="w-44 rounded-lg font-sans"
          >
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-sans text-muted-foreground">
              Backdrop
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {[
              { id: "mesh" as const, label: "Subtle Ambient" },
              { id: "grid" as const, label: "Dot Grid" },
              { id: "light" as const, label: "Solid Light" },
              { id: "dark" as const, label: "Neutral Dark" },
              { id: "black" as const, label: "Pure Black" },
            ].map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => onCanvasBgChange(item.id)}
                className="flex items-center justify-between cursor-pointer font-sans"
              >
                <span>{item.label}</span>
                {canvasBg === item.id && (
                  <Check className="size-3.5 text-foreground" weight="regular" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Separator
          orientation="vertical"
          className="hidden @[500px]:block h-4 mx-0.5 bg-border"
        />

        {/* Refresh Canvas */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Reload sandbox"
              onClick={onReload}
              className="studio-icon-btn size-7 rounded-md text-muted-foreground hover:text-foreground"
            >
              <ArrowsClockwise
                weight="regular"
                aria-hidden="true"
                className={cn(
                  "size-4 transition-transform duration-500 ease-smooth-out",
                  isReloading && "rotate-180"
                )}
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-sans text-xs">
            Force reload sandbox
          </TooltipContent>
        </Tooltip>

        {/* Direct Capture & Framing Modal Trigger */}
        <AppTooltip
          label={
            captureSuccess
              ? "Thumbnail updated!"
              : isCapturingSnapshot
              ? "Capturing preview snapshot..."
              : error
              ? "Fix preview error before capturing"
              : isSandboxLoading
              ? "Wait for preview to load..."
              : "Capture & frame thumbnail / export PNG"
          }
          side="bottom"
          wrapDisabled
        >
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onCaptureSnapshot("thumbnail")}
            disabled={isCapturingSnapshot || isSandboxLoading || Boolean(error)}
            aria-label="Capture preview snapshot"
            className={cn(
              "studio-icon-btn relative hidden @[360px]:inline-flex size-7 rounded-md transition-colors",
              captureSuccess
                ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {isCapturingSnapshot ? (
              <SpinnerGap className="size-4 animate-spin text-muted-foreground" weight="regular" aria-hidden="true" />
            ) : captureSuccess ? (
              <Check className="size-4 text-emerald-500" weight="regular" aria-hidden="true" />
            ) : (
              <Camera className="size-4" weight="regular" aria-hidden="true" />
            )}
          </Button>
        </AppTooltip>

        {/* 16:9 60fps Video Capture Side Panel Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onOpenRecordingModal}
              aria-label="Toggle 16:9 Video Capture Side Panel"
              aria-pressed={isRecordingOpen}
              className={cn(
                "studio-icon-btn relative hidden @[420px]:inline-flex size-7 rounded-md transition-colors",
                isRecordingOpen
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <VideoCamera className="size-4" weight={isRecordingOpen ? "fill" : "regular"} aria-hidden="true" />
              {isRecordingOpen && (
                <span
                  className="pointer-events-none absolute top-1 right-1 size-1.5 rounded-full bg-foreground"
                  aria-hidden="true"
                />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="flex items-center gap-1.5">
            <span>
              {isRecordingOpen
                ? "Close Video Capture side panel"
                : "Video Capture side panel"}
            </span>
            <kbd className="inline-flex shrink-0 items-center justify-center rounded-sm border border-background/20 bg-background/15 px-1 py-0.5 font-mono text-[10px] font-medium leading-none text-background/85">
              Ctrl+Shift+E
            </kbd>
          </TooltipContent>
        </Tooltip>

        {/* Fullscreen Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen preview"}
              onClick={onToggleFullscreen}
              className="studio-icon-btn size-7 rounded-md text-muted-foreground hover:text-foreground"
            >
              {isFullscreen ? (
                <CornersIn className="size-4" weight="regular" aria-hidden="true" />
              ) : (
                <CornersOut className="size-4" weight="regular" aria-hidden="true" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="font-sans text-xs">
            {isFullscreen ? "Exit fullscreen" : "Fullscreen preview"}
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
                  aria-label="More canvas options"
                  className="studio-icon-btn size-7 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <DotsThree className="size-4" weight="regular" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="font-sans text-xs">
              More options
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent
            align="end"
            className="w-56 rounded-lg font-sans"
          >
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-sans text-muted-foreground flex items-center justify-between">
              <span>Canvas Options</span>
              <span className="text-[11px] text-muted-foreground font-normal normal-case tracking-normal tabular-nums">
                {zoom}% zoom
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onTriggerTestSimulation}
              disabled={isSimulatingHover}
              className="flex items-center gap-2 cursor-pointer font-sans"
            >
              <CursorClick className="size-4 text-muted-foreground" weight="regular" aria-hidden="true" />
              <span>Simulate Interaction</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-sans text-muted-foreground">
              Snapshot &amp; Export
            </DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => onCaptureSnapshot("thumbnail")}
              disabled={isCapturingSnapshot || isSandboxLoading || Boolean(error)}
              className="flex items-center gap-2 cursor-pointer font-sans"
            >
              <Camera className="size-4 text-muted-foreground" weight="regular" aria-hidden="true" />
              <span>Capture &amp; Frame Snapshot...</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={onOpenRecordingModal}
              className="flex items-center gap-2 cursor-pointer font-sans"
            >
              <VideoCamera className="size-4 text-muted-foreground" weight="regular" aria-hidden="true" />
              <span>
                {isRecordingOpen
                  ? "Close Video Capture Panel"
                  : "Video Capture Side Panel"}
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-sans text-muted-foreground">
              Backdrop
            </DropdownMenuLabel>
            {[
              { id: "mesh" as const, label: "Subtle Ambient" },
              { id: "grid" as const, label: "Dot Grid" },
              { id: "light" as const, label: "Solid Light" },
              { id: "dark" as const, label: "Neutral Dark" },
              { id: "black" as const, label: "Pure Black" },
            ].map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => onCanvasBgChange(item.id)}
                className="flex items-center justify-between cursor-pointer font-sans"
              >
                <span>{item.label}</span>
                {canvasBg === item.id && (
                  <Check className="size-3.5 text-foreground" weight="regular" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-sans text-muted-foreground">
              21st.dev Frame Fit
            </DropdownMenuLabel>
            {[
              { id: "normal" as const, label: "Normal (Full)" },
              { id: "scale" as const, label: "Scale & Center" },
              { id: "crop" as const, label: "Crop & Fade" },
            ].map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => onFitModeChange(item.id)}
                className="flex items-center justify-between cursor-pointer font-sans"
              >
                <span>{item.label}</span>
                {fitMode === item.id && (
                  <Check className="size-3.5 text-foreground" weight="regular" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-sans text-muted-foreground">
              Zoom Level
            </DropdownMenuLabel>
            {[50, 75, 100, 125, 150].map((level) => (
              <DropdownMenuItem
                key={level}
                onClick={() => onZoomChange(level)}
                className="flex items-center justify-between cursor-pointer font-sans tabular-nums"
              >
                <span>{level}%</span>
                {zoom === level && <Check className="size-3.5 text-foreground" weight="regular" aria-hidden="true" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
