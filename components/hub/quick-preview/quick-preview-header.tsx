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
  Check,
  ExternalLink,
  Link2,
  Moon,
  MoreVertical,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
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
    const cli = `npx shadcn@latest add ${cliSlug}`;
    await copyTextToClipboard(cli);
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
        "sticky top-0 z-40 h-12 w-full px-3 sm:px-4 pr-3 sm:pr-4 flex flex-row items-center justify-between gap-3 shrink-0 transition-[background-color,border-color] duration-150",
        isHeaderScrolled
          ? "bg-background/98 border-b border-border"
          : "bg-background border-b border-transparent"
      )}
    >
      <div className="sr-only">
        <Badge variant="eyebrow" className="rounded-sm">
          21ST QUICK PREVIEW
        </Badge>
        <DialogDescription>
          {`Updated ${formatRelativeTime(component.updatedAt)}`}
        </DialogDescription>
      </div>

      {/* Top-Left: Subtle Monogram + Component Title + Type Badge */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="size-7 rounded-md border border-border bg-card text-foreground flex items-center justify-center text-[11px] font-semibold tracking-tight shrink-0 select-none">
          {getComponentMonogram(component.name)}
        </div>
        <DialogTitle className="font-sans font-semibold text-sm tracking-tight text-foreground truncate min-w-0">
          {component.name}
        </DialogTitle>
        <Badge
          variant="secondary"
          className="hidden sm:inline-flex rounded-md font-sans text-[10px] h-5 px-1.5 shrink-0"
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
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
          >
            <a
              href={buildStandalonePreviewHref(component.id, previewTheme)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open preview in new tab"
            >
              <ExternalLink className="size-3.5" />
              <span className="sr-only">Open in new tab</span>
            </a>
          </Button>
        </QuickPreviewTooltip>

        <QuickPreviewTooltip label="Copy npx shadcn CLI command">
          <Button
            variant="ghost"
            size="icon"
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            onClick={handleCopyCli}
            aria-label="Copy CLI link"
          >
            {copiedCli ? (
              <Check className="size-3.5 text-emerald-500" />
            ) : (
              <Link2 className="size-3.5" />
            )}
            <span className="sr-only">Copy CLI link</span>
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
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            onClick={onToggleTheme}
            aria-label={previewTheme === "dark" ? "Light Mode" : "Dark Mode"}
          >
            {previewTheme === "dark" ? (
              <Sun className="size-3.5" />
            ) : (
              <Moon className="size-3.5" />
            )}
            <span className="sr-only">
              {previewTheme === "dark" ? "Light Mode" : "Dark Mode"}
            </span>
          </Button>
        </QuickPreviewTooltip>

        <QuickPreviewTooltip label="Reset Preview">
          <Button
            variant="ghost"
            size="icon"
            className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            onClick={onResetPreview}
            aria-label="Reset Preview"
          >
            <RotateCcw className="size-3.5" />
            <span className="sr-only">Reset Preview</span>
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
                ? "border border-border text-foreground"
                : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            )}
            onClick={onToggleControls}
            aria-label={showControls ? "Hide Controls" : "Show Controls"}
            aria-pressed={showControls}
          >
            <SlidersHorizontal className="size-3.5" />
            {hasInteractiveControls && !showControls && (
              <Badge
                variant="secondary"
                className="pointer-events-none absolute -top-1 -right-1 h-3.5 min-w-3.5 rounded-sm px-1 py-0 text-[9px] font-sans font-semibold tabular-nums bg-primary text-primary-foreground"
              >
                {controlsCount}
              </Badge>
            )}
          </Button>
        </QuickPreviewTooltip>

        <Separator orientation="vertical" className="h-4 mx-0.5" />

        <DropdownMenu>
          <QuickPreviewTooltip label="More options">
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="studio-icon-btn size-8 rounded-md text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                aria-label="More options"
              >
                <MoreVertical className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
          </QuickPreviewTooltip>
          <DropdownMenuContent
            align="end"
            className="w-52 rounded-md border-border bg-popover text-popover-foreground font-sans"
          >
            <DropdownMenuItem
              onClick={() => {
                useStudioStore
                  .getState()
                  .setEditComponentDialogOpen(true, component.id);
              }}
              className="rounded-md text-xs cursor-pointer gap-2"
            >
              <Pencil className="size-3.5 text-muted-foreground" />
              <span>Edit component details</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={onOpenStudio}
              className="rounded-md text-xs cursor-pointer gap-2"
            >
              <ExternalLink className="size-3.5 text-muted-foreground" />
              <span>Open in Studio</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <QuickPreviewTooltip label="Close" shortcut="Esc">
          <DialogClose asChild>
            <Button
              variant="outline"
              size="icon"
              onClick={onClose}
              className="studio-icon-btn size-8 rounded-md border-border/80 bg-card/60 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Close preview"
            >
              <X className="size-3.5" />
            </Button>
          </DialogClose>
        </QuickPreviewTooltip>
      </div>
    </DialogHeader>
  );
}
