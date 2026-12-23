"use client";

import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ToastCode } from "@/lib/toast-format";
import {
  useStudioStore,
  type PreviewTheme,
  type UserComponent,
} from "@/lib/store/studio-store";
import { cn, formatRelativeTime } from "@/lib/utils";
import { buildStandalonePreviewHref } from "@/lib/sandbox/sandbox-security";
import {
  DialogClose,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowCounterClockwise,
  ArrowSquareOut,
  Check,
  DotsThreeVertical,
  Link,
  Moon,
  PencilSimple,
  SlidersHorizontal,
  Sun,
  X,
} from "@phosphor-icons/react";
import {
  QuickPreviewTooltip,
  copyTextToClipboard,
  getComponentMonogram,
} from "./quick-preview-shared";

export interface QuickPreviewHeaderProps {
  component: UserComponent;
  resolvedType: string;
  cliSlug: string;
  previewTheme: PreviewTheme;
  isHeaderScrolled: boolean;
  showControls: boolean;
  hasInteractiveControls: boolean;
  controlsCount: number;
  onToggleTheme: () => void;
  onResetPreview: () => void;
  onToggleControls: () => void;
  onOpenStudio: () => void;
  onClose: () => void;
}

/**
 * Sticky top bar for Quick Preview with component identity, live preview
 * actions (new tab, CLI copy, theme, reset, controls), and Studio handoff.
 */
export function QuickPreviewHeader({
  component,
  resolvedType,
  cliSlug,
  previewTheme,
  isHeaderScrolled,
  showControls,
  hasInteractiveControls,
  controlsCount,
  onToggleTheme,
  onResetPreview,
  onToggleControls,
  onOpenStudio,
  onClose,
}: QuickPreviewHeaderProps) {
  const [copiedCli, setCopiedCli] = useState(false);
  const cliTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (cliTimerRef.current) clearTimeout(cliTimerRef.current);
    };
  }, []);

  const handleCopyCli = async () => {
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "";
    const cli = origin
      ? `npx shadcn@latest add ${origin}/api/registry/${cliSlug}`
      : `npx shadcn@latest add /api/registry/${cliSlug}`;
    const copied = await copyTextToClipboard(cli);
    if (!copied) {
      toast.error("Failed to copy CLI command to clipboard.");
      return;
    }
    setCopiedCli(true);
    toast.success(
      <>
        Copied <ToastCode>shadcn CLI</ToastCode> command.
      </>
    );
    if (cliTimerRef.current) clearTimeout(cliTimerRef.current);
    cliTimerRef.current = setTimeout(() => setCopiedCli(false), 2000);
  };

  return (
    <DialogHeader
      className={cn(
        "sticky top-0 z-40 h-14 w-full px-4 sm:px-5 pr-4 sm:pr-5 flex flex-row items-center justify-between gap-3 shrink-0 transition-[background-color,border-color] duration-150",
        isHeaderScrolled
          ? "bg-background border-b border-border"
          : "bg-background border-b border-transparent"
      )}
    >
      <div className="sr-only">
        <Badge variant="eyebrow" className="rounded-md">
          21ST QUICK PREVIEW
        </Badge>
        <DialogDescription>
          {`Updated ${formatRelativeTime(component.updatedAt)}`}
        </DialogDescription>
      </div>

      {/* Top-Left: Subtle Monogram + Component Title + Type Badge */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="size-7 rounded-md border border-border bg-card text-foreground flex items-center justify-center text-xs font-semibold tracking-tight shrink-0 select-none">
          {getComponentMonogram(component.name)}
        </div>
        <DialogTitle className="font-sans font-semibold text-sm tracking-tight text-foreground truncate min-w-0">
          {component.name}
        </DialogTitle>
        <Badge
          variant="secondary"
          className="hidden sm:inline-flex rounded-md font-sans text-xs h-5 px-2 shrink-0"
        >
          {resolvedType}
        </Badge>
      </div>

      {/* Top-Right: Preview Action Strip */}
      <div className="flex items-center justify-end gap-1 shrink-0">
        <QuickPreviewTooltip label="Open in new tab">
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <a
              href={buildStandalonePreviewHref(component.id, previewTheme)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open preview in new tab"
            >
              <ArrowSquareOut className="size-4 icon-motion icon-nudge-up-right" weight="regular" aria-hidden="true" />
            </a>
          </Button>
        </QuickPreviewTooltip>

        <QuickPreviewTooltip label="Copy npx shadcn CLI command">
          <Button
            variant="ghost"
            size="icon"
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={handleCopyCli}
            aria-label="Copy CLI link"
          >
            <span
              className="t-icon-swap size-4"
              data-state={copiedCli ? "b" : "a"}
              aria-hidden="true"
            >
              <span className="t-icon" data-icon="a">
                <Link className="size-4" weight="regular" aria-hidden="true" />
              </span>
              <span className="t-icon" data-icon="b">
                <Check className="size-4 text-emerald-500" weight="bold" aria-hidden="true" />
              </span>
            </span>
          </Button>
        </QuickPreviewTooltip>

        <QuickPreviewTooltip
          label={
            previewTheme === "dark"
              ? "Switch preview to Light Mode"
              : "Switch preview to Dark Mode"
          }
        >
          <Button
            variant="ghost"
            size="icon"
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={onToggleTheme}
            aria-label={previewTheme === "dark" ? "Light Mode" : "Dark Mode"}
          >
            <span
              className="t-icon-swap size-4"
              data-state={previewTheme === "dark" ? "a" : "b"}
              aria-hidden="true"
            >
              <span className="t-icon" data-icon="a">
                <Sun className="size-4" weight="duotone" aria-hidden="true" />
              </span>
              <span className="t-icon" data-icon="b">
                <Moon className="size-4" weight="duotone" aria-hidden="true" />
              </span>
            </span>
          </Button>
        </QuickPreviewTooltip>

        <QuickPreviewTooltip label="Reset Preview">
          <Button
            variant="ghost"
            size="icon"
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={onResetPreview}
            aria-label="Reset Preview"
          >
            <ArrowCounterClockwise className="size-4 icon-motion icon-spin-ccw" weight="regular" aria-hidden="true" />
          </Button>
        </QuickPreviewTooltip>

        <QuickPreviewTooltip
          label={showControls ? "Hide Controls" : "Show Controls"}
        >
          <Button
            variant={showControls ? "secondary" : "ghost"}
            size="icon"
            className={cn(
              "studio-icon-btn relative size-8 rounded-md",
              showControls
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
            onClick={onToggleControls}
            aria-label={showControls ? "Hide Controls" : "Show Controls"}
            aria-pressed={showControls}
          >
            <SlidersHorizontal
              className="size-4"
              weight={showControls ? "fill" : "regular"}
              aria-hidden="true"
            />
            {hasInteractiveControls && !showControls && (
              <Badge
                variant="default"
                className="pointer-events-none absolute -top-1 -right-1 h-4 min-w-4 rounded-full px-1 py-0 text-[10px] font-sans font-semibold tabular-nums leading-none flex items-center justify-center"
              >
                {controlsCount}
              </Badge>
            )}
          </Button>
        </QuickPreviewTooltip>

        <Separator orientation="vertical" className="h-4 mx-1" />

        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={onOpenStudio}
          className="hidden sm:inline-flex h-8 rounded-md px-3 font-sans text-xs font-medium gap-1.5 mr-1"
        >
          <span>Open in Studio</span>
        </Button>

        <DropdownMenu>
          <QuickPreviewTooltip label="More options">
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="More options"
              >
                <DotsThreeVertical className="size-4" weight="bold" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
          </QuickPreviewTooltip>
          <DropdownMenuContent
            align="end"
            className="w-52 rounded-lg border-border bg-popover text-popover-foreground font-sans"
          >
            <DropdownMenuItem
              onClick={() => {
                useStudioStore
                  .getState()
                  .setEditComponentDialogOpen(true, component.id);
              }}
              className="rounded-md text-[13px] cursor-pointer gap-2"
            >
              <PencilSimple className="size-3.5 text-muted-foreground" weight="regular" aria-hidden="true" />
              <span>Edit component details</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={onOpenStudio}
              className="rounded-md text-[13px] cursor-pointer gap-2"
            >
              <ArrowSquareOut className="size-3.5 text-muted-foreground" weight="regular" aria-hidden="true" />
              <span>Open in Studio</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <QuickPreviewTooltip label="Close" shortcut="Esc">
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Close preview"
            >
              <X className="size-4" weight="bold" aria-hidden="true" />
            </Button>
          </DialogClose>
        </QuickPreviewTooltip>
      </div>
    </DialogHeader>
  );
}
