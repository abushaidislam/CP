"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_TEMPLATE_PREVIEWS,
  UserComponent,
  useStudioStore,
} from "@/lib/store/studio-store";
import { getCachedPreview } from "@/lib/cache/preview-cache";
import { resolveComponentVersion } from "@/lib/registry/version";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Component,
  PanelTop,
  CreditCard,
  MousePointerClick,
  Tag,
  Blocks,
  Wand2,
  Compass,
  TextCursorInput,
  AppWindow,
  Table2,
} from "lucide-react";

export type DeleteComponentResult =
  | void
  | {
      success: boolean;
      error?: string;
      requiresOwnerAuth?: boolean;
    };

export interface ComponentCardProps {
  component: UserComponent;
  variantsCount?: number;
  checkpointsCount?: number;
  isRecent?: boolean;
  priority?: boolean;
  activeTag?: string | null;
  onTagClick?: (tag: string) => void;
  onPreview?: (id: string) => void;
  onOpenStudio?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onDelete?: (id: string) => DeleteComponentResult | Promise<DeleteComponentResult>;
  isDeleteDialogOpen?: boolean;
  onDeleteDialogOpenChange?: (open: boolean) => void;
}

function renderCategoryIcon(category?: string, customClassName?: string) {
  const className = customClassName || "size-4 text-muted-foreground/80 shrink-0";
  const strokeWidth = 1.5;
  switch ((category || "").toLowerCase().trim()) {
    case "hero":
    case "heroes":
    case "block":
      return <PanelTop className={className} strokeWidth={strokeWidth} />;
    case "card":
    case "cards":
      return <CreditCard className={className} strokeWidth={strokeWidth} />;
    case "button":
    case "buttons":
      return <MousePointerClick className={className} strokeWidth={strokeWidth} />;
    case "badge":
    case "badges":
      return <Tag className={className} strokeWidth={strokeWidth} />;
    case "widget":
    case "widgets":
    case "hook":
      return <Blocks className={className} strokeWidth={strokeWidth} />;
    case "effect":
    case "effects":
      return <Wand2 className={className} strokeWidth={strokeWidth} />;
    case "icon":
      return <Component className={className} strokeWidth={strokeWidth} />;
    case "navigation":
    case "nav":
      return <Compass className={className} strokeWidth={strokeWidth} />;
    case "form":
    case "forms":
    case "input":
    case "inputs":
      return <TextCursorInput className={className} strokeWidth={strokeWidth} />;
    case "modal":
    case "modals":
    case "dialog":
    case "dialogs":
    case "overlay":
    case "overlays":
      return <AppWindow className={className} strokeWidth={strokeWidth} />;
    case "table":
    case "tables":
    case "data":
      return <Table2 className={className} strokeWidth={strokeWidth} />;
    default:
      return <Component className={className} strokeWidth={strokeWidth} />;
  }
}

function ComponentCardInner({
  component,
  checkpointsCount,
  priority = false,
  onPreview,
}: ComponentCardProps) {
  const [failedPreviewSrcs, setFailedPreviewSrcs] = useState<string[]>([]);
  const [cachedBrowserPreview, setCachedBrowserPreview] = useState<string>();
  const [loadedPreviewSrc, setLoadedPreviewSrc] = useState<string>();
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let isActive = true;
    void getCachedPreview(component.id).then((preview) => {
      if (isActive && preview) setCachedBrowserPreview(preview);
    });
    return () => {
      isActive = false;
    };
  }, [component.id]);

  const handlePreview = () => {
    if (onPreview) {
      onPreview(component.id);
    } else {
      useStudioStore.getState().setQuickPreviewComponentId(component.id);
    }
  };

  const isBlankPlaceholder =
    !component.previewImage ||
    component.previewImage === "./preview.png" ||
    component.previewImage.startsWith("./") ||
    component.previewImage === DEFAULT_TEMPLATE_PREVIEWS["blank"];

  const builtInTemplateFallback =
    DEFAULT_TEMPLATE_PREVIEWS[component.id] &&
    DEFAULT_TEMPLATE_PREVIEWS[component.id] !== DEFAULT_TEMPLATE_PREVIEWS["blank"]
      ? DEFAULT_TEMPLATE_PREVIEWS[component.id]
      : undefined;

  const primaryPreviewImage = isBlankPlaceholder
    ? cachedBrowserPreview || component.previewImage
    : component.previewImage;

  const markPreviewFailed = useCallback((src: string) => {
    if (!src) return;
    setFailedPreviewSrcs((prev) => (prev.includes(src) ? prev : [...prev, src]));
  }, []);

  const isUsableCardSrc = (src?: string): src is string =>
    Boolean(
      src &&
        src !== "./preview.png" &&
        !src.startsWith("./") &&
        src !== DEFAULT_TEMPLATE_PREVIEWS["blank"] &&
        !failedPreviewSrcs.includes(src)
    );

  const effectivePreviewImage = isUsableCardSrc(primaryPreviewImage)
    ? primaryPreviewImage
    : isUsableCardSrc(cachedBrowserPreview)
    ? cachedBrowserPreview
    : isUsableCardSrc(builtInTemplateFallback)
    ? builtInTemplateFallback
    : undefined;

  const hasValidPreviewImage = Boolean(effectivePreviewImage);

  const isImageLoaded =
    Boolean(effectivePreviewImage?.startsWith("data:")) ||
    loadedPreviewSrc === effectivePreviewImage;

  useEffect(() => {
    const img = imgRef.current;
    if (!effectivePreviewImage || !img) return;
    if (img.complete) {
      if (img.naturalWidth > 0) {
        setLoadedPreviewSrc(effectivePreviewImage);
      } else if (
        priority ||
        effectivePreviewImage.startsWith("data:") ||
        Boolean(img.currentSrc)
      ) {
        markPreviewFailed(effectivePreviewImage);
      }
    }
  }, [effectivePreviewImage, priority, markPreviewFailed]);

  const resolvedVersion = resolveComponentVersion({
    version: component.version,
    checkpointsCount,
  });

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={handlePreview}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handlePreview();
        }
      }}
      aria-label={`Preview ${component.name}`}
      className="relative flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-muted/60 dark:bg-card p-2 text-card-foreground transition-[border-color,box-shadow] duration-200 hover:border-foreground/20 hover:shadow-[0_1px_2px_-1px_oklch(0_0_0/0.06),0_2px_4px_0_oklch(0_0_0/0.04)] dark:hover:shadow-[0_0_0_1px_oklch(1_0_0/0.12)] font-sans h-full group gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shadow-none"
    >
      {/* Top Header: Recessed Version Pill + Component Name */}
      <div className="flex items-center gap-2.5 px-1.5 pt-1 pb-0.5 min-w-0">
        <Badge
          variant="secondary"
          className="h-6 min-w-7 shrink-0 justify-center rounded-full bg-background/95 dark:bg-black/75 border border-border/70 px-2 py-0 font-sans text-xs font-medium text-foreground/90 tabular-nums shadow-none"
        >
          {resolvedVersion}
        </Badge>
        <h3 className="min-w-0 flex-1 truncate font-sans text-sm font-semibold text-foreground leading-tight tracking-tight text-balance">
          {component.name}
        </h3>
      </div>

      {/* Inset Rounded Preview Canvas */}
      <div className="aspect-[4/3] w-full rounded-lg bg-background dark:bg-black/85 border border-border/60 dark:border-white/[0.06] relative overflow-hidden flex items-center justify-center">
        {/* Keep the full captured composition visible in a consistent inset thumbnail frame */}
        {hasValidPreviewImage ? (
          <div className={cn("t-skel size-full", isImageLoaded && "is-revealed")}>
            <div
              aria-hidden="true"
              className={cn(
                "t-skel-skeleton pointer-events-none",
                !isImageLoaded && "is-pulsing"
              )}
            >
              <div className="size-full animate-shimmer bg-muted/40" />
            </div>
            <div className="t-skel-content size-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                src={effectivePreviewImage}
                alt={component.name}
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : "auto"}
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => {
                  if (effectivePreviewImage) {
                    setLoadedPreviewSrc(effectivePreviewImage);
                  }
                }}
                onError={() => {
                  if (effectivePreviewImage) {
                    markPreviewFailed(effectivePreviewImage);
                  }
                }}
                className="relative z-10 w-full h-full object-contain outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 pointer-events-none select-none transition-transform duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] group-hover:scale-[1.02]"
              />
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center justify-center gap-2 px-6 text-center select-none pointer-events-none">
            <div className="flex size-9 items-center justify-center rounded-md bg-card border border-border/80 text-muted-foreground">
              {renderCategoryIcon(component.category, "size-4 text-muted-foreground")}
            </div>
            <p className="max-w-[200px] truncate font-sans text-xs font-medium text-muted-foreground">
              Preview canvas
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

export const ComponentCard = React.memo(ComponentCardInner);
ComponentCard.displayName = "ComponentCard";
