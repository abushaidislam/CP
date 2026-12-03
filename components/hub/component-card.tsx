"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_TEMPLATE_PREVIEWS,
  UserComponent,
  useStudioStore,
} from "@/lib/store/studio-store";
import { getCachedPreview } from "@/lib/cache/preview-cache";
import { playStudioSound } from "@/lib/sound/studio-sounds";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardFooter } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Eye,
  ArrowUpRight,
  MoreVertical,
  Copy,
  Trash2,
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
  AlertTriangle,
  FolderGit2,
  Check,
  Pencil,
  Download,
  Loader2,
  Lock,
} from "lucide-react";
import { downloadComponentTsxZip } from "@/lib/utils/zip-export";
import {
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import { toast } from "sonner";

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
  const strokeWidth = 1.65;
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
  priority = false,
  activeTag,
  onTagClick,
  onPreview,
  onOpenStudio,
  onDuplicate,
  onDelete,
  isDeleteDialogOpen: controlledOpen,
  onDeleteDialogOpenChange,
}: ComponentCardProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [failedPreviewSrcs, setFailedPreviewSrcs] = useState<string[]>([]);
  const [cachedBrowserPreview, setCachedBrowserPreview] = useState<string>();
  const [loadedPreviewSrc, setLoadedPreviewSrc] = useState<string>();
  const imgRef = useRef<HTMLImageElement>(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<{
    message: string;
    requiresOwnerAuth?: boolean;
  } | null>(null);

  useEffect(() => {
    let isActive = true;
    void getCachedPreview(component.id).then((preview) => {
      if (isActive && preview) setCachedBrowserPreview(preview);
    });
    return () => {
      isActive = false;
    };
  }, [component.id]);

  const isDeleteDialogOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const setIsDeleteDialogOpen = (open: boolean) => {
    if (!open && isDeleting) return;
    setUncontrolledOpen(open);
    if (!open) {
      setDeleteError(null);
    }
    onDeleteDialogOpenChange?.(open);
  };

  const handlePreview = () => {
    if (onPreview) {
      onPreview(component.id);
    } else {
      useStudioStore.getState().setQuickPreviewComponentId(component.id);
    }
  };

  const handleOpenStudio = () => {
    if (onOpenStudio) {
      onOpenStudio(component.id);
    } else {
      useStudioStore.getState().loadComponent(component.id);
    }
  };

  const handleDuplicate = () => {
    if (onDuplicate) {
      onDuplicate(component.id);
    } else {
      useStudioStore.getState().duplicateUserComponent(component.id);
    }
  };

  const handleDownloadComponentZip = async () => {
    if (isDownloadingZip) return;
    setIsDownloadingZip(true);
    try {
      const store = useStudioStore.getState();
      let resolved: UserComponent | null =
        store.userComponents?.[component.id] || component;

      const needsHydration =
        resolved.filesLoaded === false || !resolved.files?.["component.tsx"];

      if (needsHydration && typeof store.ensureComponentFilesLoaded === "function") {
        const loaded = await store.ensureComponentFilesLoaded(component.id);
        if (loaded) {
          resolved = loaded;
        }
      }

      const componentTsx = resolved.files?.["component.tsx"] || "";
      const defaultTsx =
        resolved.files?.["default.tsx"] || resolved.files?.["demo.tsx"] || "";

      downloadComponentTsxZip({
        slug: resolved.repoSlug || component.repoSlug || component.name || component.id,
        componentTsx,
        defaultTsx,
      });
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const result = onDelete
        ? await onDelete(component.id)
        : await useStudioStore
            .getState()
            .deleteUserComponent(component.id, { awaitServer: true });

      if (result && result.success === false) {
        const errorMsg = result.error || "Failed to delete component.";
        setDeleteError({
          message: errorMsg,
          requiresOwnerAuth: result.requiresOwnerAuth,
        });
        if (!onDelete) {
          playStudioSound("error");
          toast.error(errorMsg);
        }
        setIsDeleting(false);
        return;
      }

      if (!onDelete) {
        playStudioSound("delete");
        toast.success(`Deleted "${component.name}".`);
      }
      setIsDeleting(false);
      setUncontrolledOpen(false);
      onDeleteDialogOpenChange?.(false);
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to delete component.";
      setDeleteError({
        message: errorMsg,
      });
      if (!onDelete) {
        toast.error(errorMsg);
      }
      setIsDeleting(false);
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

  const resolvedType = component.componentType
    ? normalizeComponentType(component.componentType)
    : inferComponentType({
        name: component.name,
        description: component.description,
        category: component.category,
        code: component.files?.["component.tsx"],
        tags: component.tags,
      });

  const resolvedTags =
    component.tags && component.tags.length > 0
      ? normalizeTags(component.tags, MAX_TAGS_PER_COMPONENT)
      : generateComponentTags({
          name: component.name,
          description: component.description,
          category: component.category,
          componentType: resolvedType,
          dependencies: component.dependencies,
          code: component.files?.["component.tsx"],
        });

  return (
    <>
      <Card className="relative flex flex-col justify-between overflow-hidden rounded-lg bg-card text-card-foreground transition-colors duration-200 hover:bg-muted/15 font-sans h-full group py-0 gap-0">
        {/* Static Image Stage (Zero Live Iframes for Low CPU/RAM) */}
        <div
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
          className="aspect-[4/3] w-full bg-muted/40 border-b border-border/70 relative overflow-hidden flex items-center justify-center cursor-pointer group/canvas transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          {/* Subtle shimmer while network thumbnail is decoding */}
          {hasValidPreviewImage && !isImageLoaded && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[5] bg-muted/50 animate-pulse"
            />
          )}

          {/* Keep the full captured composition visible in a consistent thumbnail frame. */}
          {hasValidPreviewImage ? (
            // eslint-disable-next-line @next/next/no-img-element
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
              className="relative z-10 w-full h-full object-contain pointer-events-none select-none opacity-100 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="relative z-10 flex flex-col items-center justify-center gap-2.5 px-6 text-center select-none pointer-events-none">
              <div className="flex size-10 items-center justify-center rounded-md bg-card border border-border text-muted-foreground shadow-xs">
                {renderCategoryIcon(component.category, "size-4 text-muted-foreground")}
              </div>
              <div className="space-y-1 max-w-[200px]">
                <p className="truncate font-sans text-xs font-medium text-foreground">
                  {component.name}
                </p>
                <Badge
                  variant="outline"
                  className="font-sans text-[10px] text-muted-foreground font-normal px-2 py-0.5 rounded-md border-border bg-card"
                >
                  Preview canvas
                </Badge>
              </div>
            </div>
          )}

          {/* Top-Left Type Badge & Repo Sync Status on Stage */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
            <Badge
              variant="secondary"
              className="rounded-md bg-background/90 text-foreground border border-border px-2 py-0.5 text-[10px] font-sans font-medium uppercase tracking-wider shadow-xs"
            >
              {resolvedType}
            </Badge>
            {component.savedInRepo && (
              <Badge
                variant="outline"
                className="rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-sans font-medium uppercase tracking-wider shadow-xs gap-1"
              >
                <Check className="size-2.5" />
                <span>In Repo</span>
              </Badge>
            )}
          </div>

          {/* Top-Right Always-Accessible on Touch / Hover & Focus Menu Action */}
          <div
            className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="icon-sm"
                  className="size-7 rounded-md bg-background/90 text-muted-foreground hover:text-foreground hover:bg-muted border border-border shadow-none"
                  aria-label={`More options for ${component.name}`}
                >
                  <MoreVertical className="size-3.5" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 rounded-md font-sans">
                <DropdownMenuItem
                  onClick={() => {
                    useStudioStore
                      .getState()
                      .setEditComponentDialogOpen(true, component.id);
                  }}
                  className="gap-2 cursor-pointer font-sans text-xs"
                >
                  <Pencil className="size-3.5 text-primary" />
                  <span>Edit Details...</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isDownloadingZip}
                  onClick={() => {
                    void handleDownloadComponentZip();
                  }}
                  className="gap-2 cursor-pointer font-sans text-xs"
                >
                  {isDownloadingZip ? (
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                  ) : (
                    <Download className="size-3.5 text-primary" />
                  )}
                  <span>
                    {isDownloadingZip ? "Preparing ZIP..." : "Download Component"}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    useStudioStore
                      .getState()
                      .saveComponentToProjectRepo?.({ componentId: component.id });
                  }}
                  className="gap-2 cursor-pointer font-sans text-xs"
                >
                  <FolderGit2 className="size-3.5 text-primary" />
                  <span>Save to Project Repo</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleDuplicate}
                  className="gap-2 cursor-pointer font-sans text-xs"
                >
                  <Copy className="size-3.5" />
                  <span>Duplicate Component</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    setDeleteError(null);
                    setIsDeleteDialogOpen(true);
                  }}
                  className="gap-2 cursor-pointer font-sans text-xs text-destructive focus:text-destructive focus:bg-destructive/10"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete Component</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Always-Visible Architectural Footer Bar with Icon-Only Action Buttons & Tags */}
        <CardFooter
          className="studio-toolbar-surface flex flex-col items-stretch gap-2.5 px-3.5 py-3 bg-card"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 w-full min-w-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-foreground/80 shadow-2xs">
                {renderCategoryIcon(
                  component.category || resolvedType,
                  "size-3.5 text-foreground/80"
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-sans font-medium text-xs sm:text-sm text-foreground leading-tight">
                  {component.name}
                </h3>
                <p className="truncate font-sans text-[11px] text-muted-foreground mt-0.5">
                  {component.description || `${resolvedType} component`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={handlePreview}
                title={`Quick Preview ${component.name}`}
                aria-label={`Quick Preview ${component.name}`}
                className="studio-icon-btn size-7 rounded-md border-border/80 bg-background hover:bg-muted/60 text-muted-foreground hover:text-foreground"
              >
                <Eye className="size-3.5" strokeWidth={1.65} />
                <span className="sr-only">Preview</span>
              </Button>

              <Button
                variant="default"
                size="icon-sm"
                onClick={handleOpenStudio}
                title={`Open ${component.name} in Studio`}
                aria-label={`Open ${component.name} in Studio`}
                className="size-7 rounded-md shadow-none"
              >
                <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
                <span className="sr-only">Studio</span>
              </Button>
            </div>
          </div>

          {resolvedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {resolvedTags.slice(0, MAX_TAGS_PER_COMPONENT).map((tag) => {
                const isActiveTag = activeTag === tag;
                if (onTagClick) {
                  return (
                    <Button
                      key={tag}
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onTagClick(tag)}
                      aria-pressed={isActiveTag}
                      aria-label={`Filter by tag ${tag}`}
                      className="h-auto p-0 rounded-md hover:bg-transparent"
                    >
                      <Badge
                        variant={isActiveTag ? "default" : "outline"}
                        className="font-sans text-[10px] px-1.5 py-0 rounded-md cursor-pointer hover:bg-muted"
                      >
                        {tag}
                      </Badge>
                    </Button>
                  );
                }

                return (
                  <Badge
                    key={tag}
                    variant={isActiveTag ? "default" : "outline"}
                    className="font-sans text-[10px] px-1.5 py-0 rounded-md text-muted-foreground"
                  >
                    {tag}
                  </Badge>
                );
              })}
            </div>
          )}
        </CardFooter>
      </Card>

      {/* Delete Confirmation Dialog */}
      {isDeleteDialogOpen && (
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col rounded-lg font-sans">
            <DialogHeader>
              <div className="flex items-center gap-2 text-destructive mb-1">
                <AlertTriangle className="size-5 shrink-0" />
                <DialogTitle className="font-sans text-base">Delete Component</DialogTitle>
              </div>
              <DialogDescription className="font-sans text-xs text-muted-foreground">
                Are you sure you want to delete <strong className="text-foreground">{component.name}</strong>? This action cannot be undone and will permanently remove it from your workspace and project repository.
              </DialogDescription>
            </DialogHeader>

            {deleteError && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive font-sans space-y-2">
                <p className="leading-relaxed break-words">{deleteError.message}</p>
                {deleteError.requiresOwnerAuth && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsDeleteDialogOpen(false);
                      useStudioStore.getState().setSecurityModalOpen(true);
                    }}
                    className="h-7 rounded-md text-[11px] font-sans gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/15"
                  >
                    <Lock className="size-3" />
                    <span>Unlock Security Shield</span>
                  </Button>
                )}
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0 font-sans">
              <Button
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setIsDeleteDialogOpen(false)}
                className="rounded-md font-sans text-xs"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="rounded-md font-sans text-xs gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="size-3.5" />
                    <span>Delete</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export const ComponentCard = React.memo(ComponentCardInner);
ComponentCard.displayName = "ComponentCard";
