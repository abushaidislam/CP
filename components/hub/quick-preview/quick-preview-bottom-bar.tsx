"use client";

import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ToastCode, ToastDashed } from "@/lib/toast-format";
import type { UserComponent } from "@/lib/store/studio-store";
import {
  bakeSettingsIntoDemoCode,
  type DemoControlValue,
} from "@/lib/sandbox/demo-controls";
import { MAX_TAGS_PER_COMPONENT } from "@/lib/registry/taxonomy";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Link2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  copyTextToClipboard,
  resolveComponentFile,
} from "./quick-preview-shared";

export interface QuickPreviewBottomBarProps {
  component: UserComponent;
  demoSource: string;
  controlOverrides: Record<string, DemoControlValue>;
  cliSlug: string;
  resolvedTags: string[];
  hasSimilarComponents: boolean;
  onOpenStudio: () => void;
  onCopyBakedDemo: () => void;
  onScrollToSimilar: () => void;
  onSelectTag?: (tag: string) => void;
}

/**
 * Centered bottom action cluster for Quick Preview: Remix in Studio, Save,
 * split primary Copy code dropdown, "See similar" scroll trigger, and SR tags.
 */
export function QuickPreviewBottomBar({
  component,
  demoSource,
  controlOverrides,
  cliSlug,
  resolvedTags,
  hasSimilarComponents,
  onOpenStudio,
  onCopyBakedDemo,
  onScrollToSimilar,
  onSelectTag,
}: QuickPreviewBottomBarProps) {
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [copiedFloatingCode, setCopiedFloatingCode] = useState(false);
  const copyTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const isSaved = Boolean(savedIds[component.id]);

  const markCopied = () => {
    setCopiedFloatingCode(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedFloatingCode(false), 2000);
  };

  const handleToggleSave = () => {
    const nextSaved = !isSaved;
    setSavedIds((prev) => ({ ...prev, [component.id]: nextSaved }));
    toast.success(
      nextSaved ? (
        <>
          Saved <ToastCode>{component.name}</ToastCode> to bookmarks.
        </>
      ) : (
        <>
          Removed <ToastCode>{component.name}</ToastCode> from saved.
        </>
      )
    );
  };

  const handleFloatingCopyPrimary = async () => {
    const compCode = resolveComponentFile(component, "component.tsx");
    const hasTuned = Object.keys(controlOverrides).length > 0;
    const payload =
      hasTuned && demoSource
        ? bakeSettingsIntoDemoCode(demoSource, controlOverrides)
        : compCode || demoSource;
    await copyTextToClipboard(payload);
    markCopied();
    toast.success(
      hasTuned ? (
        <>
          Copied tuned component code with <ToastDashed>active props</ToastDashed>.
        </>
      ) : (
        <>Copied component code to clipboard.</>
      )
    );
  };

  const handleCopyCli = async () => {
    const cli = `npx shadcn@latest add ${cliSlug}`;
    await copyTextToClipboard(cli);
    toast.success(
      <>
        Copied <ToastCode>shadcn CLI</ToastCode> command.
      </>
    );
  };

  return (
    <>
      <div className="w-full max-w-3xl px-4 flex flex-col items-center gap-1.5 pt-2 shrink-0 z-20">
        {/* Primary Centered Action Cluster: Remix · Save · Copy code | v */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            size="default"
            onClick={onOpenStudio}
            className="h-8 px-3 rounded-md border-border bg-card/80 hover:bg-muted text-xs font-medium gap-1.5"
          >
            <Sparkles className="size-3.5" />
            <span>Remix</span>
          </Button>

          <Button
            variant="outline"
            size="default"
            onClick={handleToggleSave}
            className="h-8 px-3 rounded-md border-border bg-card/80 hover:bg-muted text-xs font-medium gap-1.5"
          >
            <Bookmark
              className={cn(
                "size-3.5",
                isSaved && "fill-current text-foreground"
              )}
            />
            <span>{isSaved ? "Saved" : "Save"}</span>
          </Button>

          {/* Split Primary "Copy code | v" Button */}
          <div className="inline-flex items-center rounded-md overflow-hidden">
            <Button
              variant="default"
              size="default"
              onClick={handleFloatingCopyPrimary}
              className="h-8 pl-3.5 pr-3 rounded-none rounded-l-md text-xs font-medium gap-1.5"
            >
              {copiedFloatingCode ? (
                <Check className="size-3.5" />
              ) : (
                <Copy className="size-3.5" />
              )}
              <span>{copiedFloatingCode ? "Copied" : "Copy code"}</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="default"
                  size="default"
                  aria-label="More copy options"
                  className="h-8 px-2 rounded-none rounded-r-md border-l border-primary-foreground/20"
                >
                  <ChevronDown className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-md border-border bg-popover text-popover-foreground font-sans"
              >
                <DropdownMenuItem
                  onClick={async () => {
                    await copyTextToClipboard(
                      resolveComponentFile(component, "component.tsx")
                    );
                    markCopied();
                    toast.success(
                      <>
                        Copied <ToastCode>component.tsx</ToastCode> to clipboard.
                      </>
                    );
                  }}
                  className="rounded-md text-xs cursor-pointer gap-2"
                >
                  <Copy className="size-3.5 text-muted-foreground" />
                  <span>Copy component.tsx</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    onCopyBakedDemo();
                    markCopied();
                  }}
                  className="rounded-md text-xs cursor-pointer gap-2"
                >
                  <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                  <span>Copy default.tsx (baked controls)</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleCopyCli}
                  className="rounded-md text-xs cursor-pointer gap-2"
                >
                  <Link2 className="size-3.5 text-muted-foreground" />
                  <span>Copy npx shadcn CLI</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onOpenStudio}
                  className="rounded-md text-xs cursor-pointer gap-2"
                >
                  <ExternalLink className="size-3.5 text-muted-foreground" />
                  <span>Open in Studio</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Centered "See similar v" Scroll Trigger */}
        {hasSimilarComponents && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onScrollToSimilar}
            className="h-7 px-3 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/70 gap-1"
          >
            <span>See similar</span>
            <ChevronDown className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Screen-reader accessible tag filters */}
      {resolvedTags.length > 0 && (
        <div className="sr-only" aria-label="Component tags">
          {resolvedTags.slice(0, MAX_TAGS_PER_COMPONENT).map((tag) =>
            onSelectTag ? (
              <Button
                key={tag}
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onSelectTag(tag)}
                aria-label={`Filter by tag ${tag}`}
              >
                {tag}
              </Button>
            ) : (
              <span key={tag}>{tag}</span>
            )
          )}
        </div>
      )}
    </>
  );
}
