"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_TEMPLATE_PREVIEWS,
  UserComponent,
  useStudioStore,
} from "@/lib/store/studio-store";
import { getCachedPreview } from "@/lib/cache/preview-cache";
import { resolveComponentVersion } from "@/lib/registry/version";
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
      className="relative flex flex-col overflow-hidden rounded-xl border border-border bg-card p-0 gap-0 text-card-foreground transition-[border-color,box-shadow] duration-200 hover:border-foreground/25 hover:shadow-sm font-sans h-full group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      {/* Top Edge-to-Edge Preview Canvas */}
      <div className="aspect-[16/10] w-full bg-muted/40 dark:bg-background/60 border-b border-border overflow-hidden relative flex items-center justify-center">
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
                className="relative z-10 w-full h-full object-cover object-top transition-transform duration-300 ease-smooth-out group-hover:scale-[1.015] pointer-events-none select-none"
              />
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center justify-center gap-2 px-6 text-center select-none pointer-events-none">
            {renderCategoryIcon(component.category, "size-5 text-muted-foreground/70")}
            <p className="max-w-[200px] truncate font-sans text-xs font-medium text-muted-foreground">
              Preview canvas
            </p>
          </div>
        )}
      </div>

      {/* Bottom Footer Row: Title First + Quiet Version Metadata */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-3 min-w-0">
        <h3 className="min-w-0 flex-1 truncate font-sans text-sm font-medium text-foreground leading-tight tracking-tight">
          {component.name}
        </h3>
        <span className="shrink-0 font-sans text-xs text-muted-foreground tabular-nums">
          {resolvedVersion}
        </span>
      </div>
    </Card>
  );
}

export const ComponentCard = React.memo(ComponentCardInner);
ComponentCard.displayName = "ComponentCard";
