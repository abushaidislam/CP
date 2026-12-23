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
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import {
  Check,
  Component,
  Copy,
  ExternalLink,
  MoreHorizontal,
  PanelTop,
  CreditCard,
  MousePointerClick,
  Tag,
  Blocks,
  Trash2,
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
  activeTag = null,
  onTagClick,
  onPreview,
  onOpenStudio,
  onDuplicate,
  onDelete,
  isDeleteDialogOpen: controlledDeleteOpen,
  onDeleteDialogOpenChange,
}: ComponentCardProps) {
  const [failedPreviewSrcs, setFailedPreviewSrcs] = useState<string[]>([]);
  const [cachedBrowserPreview, setCachedBrowserPreview] = useState<string>();
  const [loadedPreviewSrc, setLoadedPreviewSrc] = useState<string>();
  const [internalDeleteOpen, setInternalDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const isDeleteOpen =
    controlledDeleteOpen !== undefined ? controlledDeleteOpen : internalDeleteOpen;
  const setDeleteOpen = useCallback(
    (next: boolean) => {
      if (onDeleteDialogOpenChange) {
        onDeleteDialogOpenChange(next);
      } else {
        setInternalDeleteOpen(next);
      }
    },
    [onDeleteDialogOpenChange]
  );

  const cardTags = component.tags || [];
  const hasActionsMenu = Boolean(
    onOpenStudio || onDuplicate || onDelete || (onTagClick && cardTags.length > 0)
  );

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

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDelete(component.id);
      setDeleteOpen(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={handlePreview}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handlePreview();
        }
      }}
      aria-label={`Preview ${component.name}`}
      className="relative flex flex-col overflow-hidden rounded-xl border border-border bg-card p-0 gap-0 text-card-foreground transition-[border-color,box-shadow] duration-200 hover:border-foreground/25 hover:shadow-sm font-sans h-full group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      {hasActionsMenu && (
        <div
          className="absolute right-2 top-2 z-20"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                aria-label={`Actions for ${component.name}`}
                className="size-7 rounded-md border border-border bg-card/90 text-muted-foreground shadow-xs backdrop-blur-sm transition-opacity hover:bg-accent hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
              >
                <MoreHorizontal className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={4}
              className="w-44 rounded-lg border border-border bg-popover p-1 font-sans shadow-lg"
            >
              {onOpenStudio && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenStudio(component.id);
                  }}
                  className="gap-2 rounded-md text-[13px] cursor-pointer"
                >
                  <ExternalLink className="size-3.5 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  <span>Open in Studio</span>
                </DropdownMenuItem>
              )}
              {onDuplicate && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate(component.id);
                  }}
                  className="gap-2 rounded-md text-[13px] cursor-pointer"
                >
                  <Copy className="size-3.5 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  <span>Duplicate</span>
                </DropdownMenuItem>
              )}
              {onTagClick && cardTags.length > 0 && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="gap-2 rounded-md text-[13px]">
                    <Tag className="size-3.5 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                    <span>Filter by tag</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="w-44 rounded-lg border border-border bg-popover p-1 font-sans shadow-lg">
                    {cardTags.map((tag) => {
                      const isActiveTag = activeTag === tag;
                      return (
                        <DropdownMenuItem
                          key={tag}
                          onClick={(e) => {
                            e.stopPropagation();
                            onTagClick(tag);
                          }}
                          className="flex items-center justify-between gap-2 rounded-md text-[13px] cursor-pointer"
                        >
                          <span className="truncate">{tag}</span>
                          {isActiveTag && (
                            <Check className="size-3.5 shrink-0 text-foreground" strokeWidth={1.5} aria-hidden="true" />
                          )}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}
              {onDelete && (
                <>
                  {(onOpenStudio || onDuplicate || (onTagClick && cardTags.length > 0)) && (
                    <DropdownMenuSeparator />
                  )}
                  <DropdownMenuItem
                    onSelect={(e) => {
                      e.preventDefault();
                      setDeleteOpen(true);
                    }}
                    className="gap-2 rounded-md text-[13px] text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                  >
                    <Trash2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                    <span>Delete</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {onDelete && (
            <AlertDialog open={isDeleteOpen} onOpenChange={setDeleteOpen}>
              <AlertDialogContent
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className="font-sans"
              >
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete component?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will remove <span className="font-medium text-foreground">{component.name}</span> from your Component Hub. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={isDeleting}
                    onClick={handleConfirmDelete}
                  >
                    {isDeleting ? "Deleting..." : "Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      )}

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
