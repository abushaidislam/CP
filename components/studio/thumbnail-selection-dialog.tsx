"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Crop,
  Download,
  Info,
  LocateFixed,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  clampImageTransform,
  clampZoom,
  computeDefaultCropRect,
  computeDraggedCropRect,
  computeOutputDimensions,
  DEFAULT_IMAGE_TRANSFORM,
  isPointInsideCropRect,
  mapTransformedCropToNatural,
  MAX_THUMBNAIL_HEIGHT,
  MAX_THUMBNAIL_WIDTH,
  MAX_ZOOM,
  MIN_CROP_SIZE,
  MIN_ZOOM,
  moveCropRect,
  panImageTransform,
  ZOOM_STEP,
  zoomTransformAtPoint,
  type CropAspectPreset,
  type CropPoint,
  type CropRect,
  type ImageTransform,
} from "@/lib/sandbox/thumbnail-crop";
import { cn } from "@/lib/utils";

type InteractionMode = "crop" | "pan";
type ExportFormat = "png" | "webp" | "jpeg";
type ExportScale = "1" | "2";
type CornerHandle = "nw" | "ne" | "sw" | "se";

type DragState =
  | { mode: "draw"; anchor: CropPoint }
  | { mode: "move"; startPoint: CropPoint; initialRect: CropRect }
  | { mode: "pan"; startPoint: CropPoint; initialTransform: ImageTransform };

export interface ThumbnailSelectionDialogProps {
  image: string | null;
  fileNameBase?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (image: string) => void;
}

const ASPECT_OPTIONS: Array<{ value: CropAspectPreset; label: string }> = [
  { value: "4:3", label: "4:3 Card" },
  { value: "16:9", label: "16:9 Wide" },
  { value: "1:1", label: "1:1 Square" },
  { value: "free", label: "Free" },
];

const FORMAT_META: Record<
  ExportFormat,
  { label: string; mime: string; ext: string; supportsAlpha: boolean }
> = {
  png: { label: "PNG", mime: "image/png", ext: "png", supportsAlpha: true },
  webp: { label: "WEBP", mime: "image/webp", ext: "webp", supportsAlpha: true },
  jpeg: { label: "JPG", mime: "image/jpeg", ext: "jpg", supportsAlpha: false },
};

const CORNER_HANDLES: Array<{
  id: CornerHandle;
  positionClass: string;
  cursorClass: string;
}> = [
  { id: "nw", positionClass: "top-0 left-0", cursorClass: "cursor-nwse-resize" },
  { id: "ne", positionClass: "top-0 right-0", cursorClass: "cursor-nesw-resize" },
  { id: "sw", positionClass: "bottom-0 left-0", cursorClass: "cursor-nesw-resize" },
  { id: "se", positionClass: "bottom-0 right-0", cursorClass: "cursor-nwse-resize" },
];

export function ThumbnailSelectionDialog({
  image,
  fileNameBase = "component",
  open,
  onOpenChange,
  onConfirm,
}: ThumbnailSelectionDialogProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [aspectPreset, setAspectPreset] = useState<CropAspectPreset>("4:3");
  const [interactionMode, setInteractionMode] = useState<InteractionMode>("crop");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportScale, setExportScale] = useState<ExportScale>("1");
  const [transparentBg, setTransparentBg] = useState<boolean>(true);
  const [spacePressed, setSpacePressed] = useState(false);
  const [transform, setTransform] = useState<ImageTransform>(DEFAULT_IMAGE_TRANSFORM);
  const [selection, setSelection] = useState<CropRect | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredInside, setHoveredInside] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<"copied" | "downloaded" | null>(null);
  const [imageMetrics, setImageMetrics] = useState<{
    displayWidth: number;
    displayHeight: number;
    naturalWidth: number;
    naturalHeight: number;
  } | null>(null);

  const syncImageMetrics = useCallback(
    (presetOverride?: CropAspectPreset) => {
      const img = imageRef.current;
      if (!img || img.clientWidth <= 0 || img.clientHeight <= 0) return;

      const nextMetrics = {
        displayWidth: img.clientWidth,
        displayHeight: img.clientHeight,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      };
      setImageMetrics(nextMetrics);

      const activePreset = presetOverride ?? aspectPreset;
      setSelection(
        computeDefaultCropRect(
          nextMetrics.displayWidth,
          nextMetrics.displayHeight,
          activePreset
        )
      );
    },
    [aspectPreset]
  );

  // Reset transient interaction state whenever dialog closes or source image changes
  useEffect(() => {
    dragRef.current = null;
    setIsDragging(false);
    setHoveredInside(false);
    setExportFeedback(null);
    setTransform(DEFAULT_IMAGE_TRANSFORM);
    setSpacePressed(false);
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    if (!open) {
      setSelection(null);
      setImageMetrics(null);
      setAspectPreset("4:3");
      setInteractionMode("crop");
      setExportFormat("png");
      setExportScale("1");
      setTransparentBg(true);
    }
  }, [open, image]);

  // Safeguard for synchronously decoded/cached data URLs where onLoad may fire before hydration
  useEffect(() => {
    if (!open || !image) return;
    const img = imageRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.clientWidth > 0 && !imageMetrics) {
      syncImageMetrics();
    }
  }, [open, image, imageMetrics, syncImageMetrics]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // Hold Space to temporarily pan the image
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "BUTTON" ||
          target.getAttribute("role") === "combobox" ||
          target.getAttribute("role") === "switch" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      setSpacePressed(true);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        setSpacePressed(false);
      }
    };

    const handleBlur = () => setSpacePressed(false);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [open]);

  // Keep display metrics accurate if dialog/window resizes while open
  useEffect(() => {
    if (!open || !imageRef.current || typeof ResizeObserver === "undefined") {
      return;
    }
    const el = imageRef.current;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth > 0 && el.clientHeight > 0 && !dragRef.current) {
        setImageMetrics((prev) => {
          if (
            prev &&
            prev.displayWidth === el.clientWidth &&
            prev.displayHeight === el.clientHeight
          ) {
            return prev;
          }
          const next = {
            displayWidth: el.clientWidth,
            displayHeight: el.clientHeight,
            naturalWidth: el.naturalWidth,
            naturalHeight: el.naturalHeight,
          };
          setTransform((cur) =>
            clampImageTransform(cur, next.displayWidth, next.displayHeight)
          );
          setSelection((cur) => {
            if (!cur || !prev || prev.displayWidth <= 0 || prev.displayHeight <= 0) {
              return computeDefaultCropRect(
                next.displayWidth,
                next.displayHeight,
                aspectPreset
              );
            }
            const sx = next.displayWidth / prev.displayWidth;
            const sy = next.displayHeight / prev.displayHeight;
            return {
              left: cur.left * sx,
              top: cur.top * sy,
              width: cur.width * sx,
              height: cur.height * sy,
            };
          });
          return next;
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, image, aspectPreset]);

  // Smooth mouse-wheel / trackpad zoom anchored at pointer position
  useEffect(() => {
    const stage = stageRef.current;
    if (!open || !stage) return;

    const handleWheel = (event: WheelEvent) => {
      const img = imageRef.current;
      if (!img || img.clientWidth <= 0 || img.clientHeight <= 0) return;

      event.preventDefault();
      const rect = stage.getBoundingClientRect();
      const focalPoint: CropPoint = {
        x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
        y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)),
      };

      const multiplier = Math.exp(-event.deltaY * 0.002);
      setTransform((cur) =>
        zoomTransformAtPoint(
          cur,
          clampZoom(cur.zoom * multiplier),
          img.clientWidth,
          img.clientHeight,
          focalPoint
        )
      );
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [open, image]);

  const effectivePanMode = interactionMode === "pan" || spacePressed;
  const formatMeta = FORMAT_META[exportFormat];
  const effectiveTransparent = transparentBg && formatMeta.supportsAlpha;
  const scaleFactor = Number(exportScale) || 1;

  const pointFromStageEvent = (event: React.PointerEvent<HTMLElement>): CropPoint => {
    const stage = stageRef.current;
    const rect = stage
      ? stage.getBoundingClientRect()
      : event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, event.clientY - rect.top)),
    };
  };

  const handleCornerPointerDown = (
    corner: CornerHandle,
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (event.button !== 0 || effectivePanMode || !selection) return;
    const stage = stageRef.current;
    if (!stage) return;

    event.stopPropagation();
    stage.setPointerCapture(event.pointerId);

    const anchor: CropPoint =
      corner === "nw"
        ? { x: selection.left + selection.width, y: selection.top + selection.height }
        : corner === "ne"
          ? { x: selection.left, y: selection.top + selection.height }
          : corner === "sw"
            ? { x: selection.left + selection.width, y: selection.top }
            : { x: selection.left, y: selection.top };

    dragRef.current = {
      mode: "draw",
      anchor,
    };
    setIsDragging(true);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const isMiddleClick = event.button === 1;
    if (event.button !== 0 && !isMiddleClick) return;
    const img = imageRef.current;
    if (!img || img.clientWidth <= 0 || img.clientHeight <= 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFromStageEvent(event);

    if (effectivePanMode || isMiddleClick) {
      dragRef.current = {
        mode: "pan",
        startPoint: point,
        initialTransform: transform,
      };
      setIsDragging(true);
      return;
    }

    if (
      selection &&
      selection.width >= MIN_CROP_SIZE &&
      selection.height >= MIN_CROP_SIZE &&
      isPointInsideCropRect(point, selection)
    ) {
      dragRef.current = {
        mode: "move",
        startPoint: point,
        initialRect: selection,
      };
    } else {
      dragRef.current = {
        mode: "draw",
        anchor: point,
      };
      setSelection({ left: point.x, top: point.y, width: 0, height: 0 });
    }
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const point = pointFromStageEvent(event);
    const activeDrag = dragRef.current;

    if (!activeDrag) {
      setHoveredInside(Boolean(selection && isPointInsideCropRect(point, selection)));
      return;
    }

    const img = imageRef.current;
    const boundsW = img?.clientWidth || event.currentTarget.clientWidth;
    const boundsH = img?.clientHeight || event.currentTarget.clientHeight;
    if (boundsW <= 0 || boundsH <= 0) return;

    if (activeDrag.mode === "pan") {
      const next = panImageTransform(
        activeDrag.initialTransform,
        point.x - activeDrag.startPoint.x,
        point.y - activeDrag.startPoint.y,
        boundsW,
        boundsH
      );
      setTransform(next);
    } else if (activeDrag.mode === "move") {
      const next = moveCropRect(
        activeDrag.initialRect,
        point.x - activeDrag.startPoint.x,
        point.y - activeDrag.startPoint.y,
        boundsW,
        boundsH
      );
      setSelection(next);
    } else {
      const next = computeDraggedCropRect(
        activeDrag.anchor,
        point,
        boundsW,
        boundsH,
        aspectPreset
      );
      setSelection(next);
    }
  };

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const activeDrag = dragRef.current;
    if (!activeDrag) return;

    dragRef.current = null;
    setIsDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }

    // Restore default crop if the user made a tiny accidental click
    if (activeDrag.mode === "draw") {
      setSelection((cur) => {
        if (cur && cur.width >= MIN_CROP_SIZE && cur.height >= MIN_CROP_SIZE) {
          return cur;
        }
        const img = imageRef.current;
        if (!img || img.clientWidth <= 0 || img.clientHeight <= 0) return null;
        return computeDefaultCropRect(img.clientWidth, img.clientHeight, aspectPreset);
      });
    }
  };

  const handleAspectChange = (nextPreset: string) => {
    const preset = nextPreset as CropAspectPreset;
    setAspectPreset(preset);
    syncImageMetrics(preset);
  };

  const handleResetFrame = () => {
    setTransform(DEFAULT_IMAGE_TRANSFORM);
    syncImageMetrics(aspectPreset);
  };

  const handleFitFullFrame = () => {
    setAspectPreset("free");
    setTransform(DEFAULT_IMAGE_TRANSFORM);
    syncImageMetrics("free");
  };

  const applyZoomLevel = (nextZoom: number) => {
    const img = imageRef.current;
    const stageW = img?.clientWidth || imageMetrics?.displayWidth || 0;
    const stageH = img?.clientHeight || imageMetrics?.displayHeight || 0;
    if (stageW <= 0 || stageH <= 0) {
      setTransform((cur) => ({ ...cur, zoom: clampZoom(nextZoom) }));
      return;
    }
    setTransform((cur) => zoomTransformAtPoint(cur, nextZoom, stageW, stageH));
  };

  const handleZoomOut = () => applyZoomLevel(transform.zoom - ZOOM_STEP);
  const handleZoomIn = () => applyZoomLevel(transform.zoom + ZOOM_STEP);
  const handleResetZoom = () => setTransform(DEFAULT_IMAGE_TRANSFORM);

  const exportInfo = useMemo(() => {
    if (
      !selection ||
      !imageMetrics ||
      selection.width < MIN_CROP_SIZE ||
      selection.height < MIN_CROP_SIZE
    ) {
      return null;
    }

    const sourceCrop = mapTransformedCropToNatural(
      selection,
      imageMetrics.displayWidth,
      imageMetrics.displayHeight,
      imageMetrics.naturalWidth,
      imageMetrics.naturalHeight,
      transform
    );
    if (!sourceCrop) return null;

    const output = computeOutputDimensions(
      sourceCrop.width,
      sourceCrop.height,
      MAX_THUMBNAIL_WIDTH * scaleFactor,
      MAX_THUMBNAIL_HEIGHT * scaleFactor
    );
    return { sourceCrop, output };
  }, [selection, imageMetrics, transform, scaleFactor]);

  // Keep miniature Export Preview canvas synchronized with active selection & background setting
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !exportInfo || !open) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const targetW = 320;
    const targetH = 240;
    canvas.width = targetW;
    canvas.height = targetH;

    ctx.clearRect(0, 0, targetW, targetH);

    if (!effectiveTransparent) {
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, targetW, targetH);
    }

    const { width: sw, height: sh, left: sx, top: sy } = exportInfo.sourceCrop;
    const fitScale = Math.min(targetW / sw, targetH / sh);
    const drawW = sw * fitScale;
    const drawH = sh * fitScale;
    const drawX = (targetW - drawW) / 2;
    const drawY = (targetH - drawH) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, drawX, drawY, drawW, drawH);
  }, [exportInfo, open, image, effectiveTransparent]);

  const renderCroppedDataUrl = (formatOverride?: ExportFormat): string | null => {
    const img = imageRef.current;
    if (!img || !selection) return null;
    if (selection.width < MIN_CROP_SIZE || selection.height < MIN_CROP_SIZE) return null;

    const sourceCrop = mapTransformedCropToNatural(
      selection,
      img.clientWidth,
      img.clientHeight,
      img.naturalWidth,
      img.naturalHeight,
      transform
    );
    if (!sourceCrop) return null;

    const activeFormat = formatOverride ?? exportFormat;
    const meta = FORMAT_META[activeFormat];
    const output = computeOutputDimensions(
      sourceCrop.width,
      sourceCrop.height,
      MAX_THUMBNAIL_WIDTH * scaleFactor,
      MAX_THUMBNAIL_HEIGHT * scaleFactor
    );
    const canvas = document.createElement("canvas");
    canvas.width = output.width;
    canvas.height = output.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    if (!transparentBg || !meta.supportsAlpha) {
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      sourceCrop.left,
      sourceCrop.top,
      sourceCrop.width,
      sourceCrop.height,
      0,
      0,
      canvas.width,
      canvas.height
    );
    return meta.mime === "image/png"
      ? canvas.toDataURL("image/png")
      : canvas.toDataURL(meta.mime, 0.92);
  };

  const triggerFeedback = (kind: "copied" | "downloaded") => {
    setExportFeedback(kind);
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setExportFeedback(null);
    }, 2000);
  };

  const handleDownloadImage = () => {
    const dataUrl = renderCroppedDataUrl();
    if (!dataUrl) return;
    try {
      const anchor = document.createElement("a");
      anchor.href = dataUrl;
      anchor.download = `${fileNameBase || "component"}-preview.${formatMeta.ext}`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      triggerFeedback("downloaded");
    } catch {
      // Ignore download errors in restricted environments
    }
  };

  const handleCopyImage = async () => {
    // ClipboardItem reliably accepts image/png across browsers
    const dataUrl = renderCroppedDataUrl("png");
    if (!dataUrl || typeof window === "undefined" || !navigator.clipboard) return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      if (window.ClipboardItem && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      } else {
        await navigator.clipboard.writeText(dataUrl);
      }
      triggerFeedback("copied");
    } catch {
      try {
        await navigator.clipboard.writeText(dataUrl);
        triggerFeedback("copied");
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    }
  };

  const confirm = () => {
    const dataUrl = renderCroppedDataUrl();
    if (!dataUrl) return;
    onConfirm(dataUrl);
    onOpenChange(false);
  };

  const hasValidSelection = Boolean(exportInfo);
  const zoomPercent = Math.round(transform.zoom * 100);
  const isDefaultZoom = transform.zoom === DEFAULT_IMAGE_TRANSFORM.zoom;
  const dimensionLabel = exportInfo
    ? `${exportInfo.output.width} × ${exportInfo.output.height}`
    : "—";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-[1000px] max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col gap-0 p-0 rounded-xl border border-border/80 bg-card shadow-2xl font-sans">
        <TooltipProvider delayDuration={250}>
          {/* 1. Header */}
          <DialogHeader className="px-5 py-4 pr-14 border-b border-border/70 gap-0">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 text-foreground">
                <Crop className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-[15px] font-semibold tracking-tight text-foreground font-sans">
                    Capture Studio
                  </DialogTitle>
                  <Badge
                    variant="secondary"
                    className="rounded-md px-2 py-0.5 h-5 text-[11px] font-sans font-medium tabular-nums text-muted-foreground"
                  >
                    {dimensionLabel}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-muted-foreground font-sans">
                  Frame your component for a clean export
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* 2. Streamlined Single-Row Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/70 bg-muted/15 px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Tabs value={aspectPreset} onValueChange={handleAspectChange}>
                <TabsList className="h-9 rounded-lg border border-border/80 bg-background/80 p-1 gap-0.5">
                  {ASPECT_OPTIONS.map((opt) => (
                    <TabsTrigger
                      key={opt.value}
                      value={opt.value}
                      className="h-7 rounded-md px-3 text-xs font-sans font-medium data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=active]:shadow-none"
                    >
                      {opt.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <Separator
                orientation="vertical"
                className="hidden sm:block h-5 bg-border/80"
              />

              <Tabs
                value={interactionMode}
                onValueChange={(value) => setInteractionMode(value as InteractionMode)}
              >
                <TabsList className="h-9 rounded-lg border border-border/80 bg-background/80 p-1 gap-0.5">
                  <TabsTrigger
                    value="crop"
                    className="h-7 rounded-md px-3 text-xs font-sans font-medium gap-1.5 data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=active]:shadow-none"
                  >
                    <Crop className="size-3.5" aria-hidden="true" />
                    Crop
                  </TabsTrigger>
                  <TabsTrigger
                    value="pan"
                    className="h-7 rounded-md px-3 text-xs font-sans font-medium gap-1.5 data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=active]:shadow-none"
                  >
                    <LocateFixed className="size-3.5" aria-hidden="true" />
                    Position
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFrame}
              className="h-9 rounded-lg border-border/80 bg-background/70 px-3.5 text-xs font-sans font-medium gap-1.5 hover:bg-muted/60"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset frame
            </Button>
          </div>

          {/* 3. Main Split Workspace: Dot-Grid Live Canvas + Export Preview Sidebar */}
          {image && (
            <div className="p-5 flex flex-col lg:flex-row gap-4 items-stretch">
              {/* Interactive Canvas Stage */}
              <div className="relative flex-1 min-w-0 min-h-[340px] lg:min-h-[420px] max-h-[54vh] rounded-xl border border-border/80 bg-muted/40 dark:bg-[#070709] bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:16px_16px] overflow-hidden flex items-center justify-center p-6">
                {/* Floating Top-Left Stage Eyebrow */}
                <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center rounded-md border border-border/70 bg-background/85 px-2.5 py-1 backdrop-blur-md">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    LIVE CANVAS
                  </span>
                </div>

                {/* Floating Top-Right Zoom & Fit Controls */}
                <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                  <div className="flex items-center rounded-lg border border-border/80 bg-background/90 p-0.5 backdrop-blur-md shadow-xs">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={handleZoomOut}
                          disabled={transform.zoom <= MIN_ZOOM}
                          aria-label="Zoom out"
                          className="size-7 rounded-md text-muted-foreground hover:text-foreground"
                        >
                          <Minus className="size-3.5" aria-hidden="true" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="font-sans text-xs">
                        Zoom out
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleResetZoom}
                          disabled={isDefaultZoom && transform.panX === 0 && transform.panY === 0}
                          aria-label="Reset zoom to 100%"
                          className="h-7 min-w-[46px] px-1.5 rounded-md font-sans text-xs font-medium tabular-nums text-foreground hover:bg-muted/70 disabled:opacity-100"
                        >
                          {zoomPercent}%
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="font-sans text-xs">
                        Click to reset zoom (100%)
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={handleZoomIn}
                          disabled={transform.zoom >= MAX_ZOOM}
                          aria-label="Zoom in"
                          className="size-7 rounded-md text-muted-foreground hover:text-foreground"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="font-sans text-xs">
                        Zoom in
                      </TooltipContent>
                    </Tooltip>
                  </div>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={handleFitFullFrame}
                        aria-label="Fit full preview"
                        className="size-8 rounded-lg border-border/80 bg-background/90 backdrop-blur-md text-muted-foreground hover:text-foreground shadow-xs"
                      >
                        <Maximize2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="font-sans text-xs">
                      Fit full preview
                    </TooltipContent>
                  </Tooltip>
                </div>

                {/* Interactive Image + Crop Frame */}
                <div
                  ref={stageRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishDrag}
                  onPointerCancel={finishDrag}
                  onPointerLeave={() => {
                    if (!dragRef.current) setHoveredInside(false);
                  }}
                  className={cn(
                    "relative mx-auto w-fit max-w-full overflow-hidden touch-none select-none rounded-md",
                    effectivePanMode
                      ? isDragging && dragRef.current?.mode === "pan"
                        ? "cursor-grabbing"
                        : "cursor-grab"
                      : hoveredInside || (isDragging && dragRef.current?.mode === "move")
                        ? "cursor-move"
                        : "cursor-crosshair"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={imageRef}
                    src={image}
                    alt="Captured component preview to crop"
                    draggable={false}
                    onLoad={() => syncImageMetrics()}
                    style={{
                      transform: `translate(${transform.panX}px, ${transform.panY}px) scale(${transform.zoom})`,
                      transformOrigin: "center center",
                    }}
                    className="block h-auto max-h-[44vh] max-w-full object-contain will-change-transform"
                  />

                  {selection && selection.width > 0 && selection.height > 0 && (
                    <div
                      className="pointer-events-none absolute border-[1.5px] border-white/95 shadow-[0_0_0_9999px_rgba(0,0,0,0.62)] transition-none"
                      style={{
                        left: selection.left,
                        top: selection.top,
                        width: selection.width,
                        height: selection.height,
                      }}
                    >
                      {/* Rule-of-thirds composition guides while dragging */}
                      {isDragging && (
                        <>
                          <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
                          <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
                          <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
                          <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
                        </>
                      )}

                      {/* Crisp draggable square corner handles */}
                      {!effectivePanMode &&
                        CORNER_HANDLES.map((handle) => (
                          <div
                            key={handle.id}
                            role="presentation"
                            onPointerDown={(e) => handleCornerPointerDown(handle.id, e)}
                            className={cn(
                              "pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex size-5 items-center justify-center",
                              handle.positionClass,
                              handle.cursorClass
                            )}
                          >
                            <span className="size-2.5 rounded-[1px] bg-white shadow-sm ring-1 ring-black/40" />
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Sidebar: Export Preview & Settings */}
              <aside className="w-full lg:w-[276px] shrink-0 rounded-xl border border-border/80 bg-muted/20 p-4 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    EXPORT PREVIEW
                  </span>

                  {/* Live Export Preview Stage */}
                  <div
                    className={cn(
                      "relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border/80 flex items-center justify-center",
                      effectiveTransparent
                        ? "bg-muted/50 dark:bg-[#0b0b0e] bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_12%,transparent)_1px,transparent_1px)] [background-size:10px_10px]"
                        : "bg-[#09090b]"
                    )}
                  >
                    <canvas
                      ref={previewCanvasRef}
                      className="h-full w-full block"
                      aria-label="Live cropped thumbnail preview"
                    />
                    <Badge
                      variant="secondary"
                      className="pointer-events-none absolute top-2 right-2 rounded-md border border-border/70 bg-background/85 px-1.5 py-0.5 text-[10px] font-sans font-medium text-foreground/90 backdrop-blur-sm"
                    >
                      {aspectPreset === "free" ? "Free" : aspectPreset}
                    </Badge>
                  </div>

                  {/* Export Properties */}
                  <div className="flex flex-col divide-y divide-border/50 pt-1 text-xs font-sans">
                    {/* Format */}
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <span className="text-muted-foreground">Format</span>
                      <Select
                        value={exportFormat}
                        onValueChange={(value) => setExportFormat(value as ExportFormat)}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label="Export format"
                          className="h-7 w-auto gap-1.5 border-0 bg-transparent px-1.5 text-xs font-sans font-medium text-foreground shadow-none hover:bg-muted/60 focus-visible:ring-1"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="end" className="font-sans text-xs min-w-[96px]">
                          <SelectItem value="png" className="text-xs font-sans">
                            PNG
                          </SelectItem>
                          <SelectItem value="webp" className="text-xs font-sans">
                            WEBP
                          </SelectItem>
                          <SelectItem value="jpeg" className="text-xs font-sans">
                            JPG
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Dimensions */}
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <span className="text-muted-foreground">Dimensions</span>
                      <span className="font-sans text-xs font-medium tabular-nums text-foreground">
                        {dimensionLabel}
                      </span>
                    </div>

                    {/* Scale */}
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <span className="text-muted-foreground">Scale</span>
                      <Select
                        value={exportScale}
                        onValueChange={(value) => setExportScale(value as ExportScale)}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label="Export scale"
                          className="h-7 w-auto gap-1.5 border-0 bg-transparent px-1.5 text-xs font-sans font-medium tabular-nums text-foreground shadow-none hover:bg-muted/60 focus-visible:ring-1"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="end" className="font-sans text-xs min-w-[84px]">
                          <SelectItem value="1" className="text-xs font-sans tabular-nums">
                            1x
                          </SelectItem>
                          <SelectItem value="2" className="text-xs font-sans tabular-nums">
                            2x
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Background */}
                    <div className="flex items-center justify-between gap-2 py-2.5">
                      <span className="text-muted-foreground">Background</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-foreground">
                          {effectiveTransparent ? "Transparent" : "Solid"}
                        </span>
                        <Switch
                          checked={effectiveTransparent}
                          disabled={!formatMeta.supportsAlpha}
                          onCheckedChange={setTransparentBg}
                          aria-label="Toggle transparent background"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subtle Preservation Hint */}
                <div className="flex items-center gap-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground font-sans">
                  <Info className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden="true" />
                  <span>Aspect ratio is preserved on export.</span>
                </div>
              </aside>
            </div>
          )}

          {/* 4. Action Footer */}
          <DialogFooter className="border-t border-border/70 bg-muted/10 px-5 py-3.5 flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:space-x-0">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyImage}
                disabled={!hasValidSelection}
                className="h-9 rounded-lg border-border/80 bg-background/70 px-3.5 font-sans text-xs font-medium gap-2 hover:bg-muted/60"
              >
                {exportFeedback === "copied" ? (
                  <Check className="size-3.5 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {exportFeedback === "copied" ? "Copied image" : "Copy image"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadImage}
                disabled={!hasValidSelection}
                className="h-9 rounded-lg border-border/80 bg-background/70 px-3.5 font-sans text-xs font-medium gap-2 hover:bg-muted/60"
              >
                {exportFeedback === "downloaded" ? (
                  <Check className="size-3.5 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Download className="size-3.5" aria-hidden="true" />
                )}
                {exportFeedback === "downloaded"
                  ? "Downloaded"
                  : `Download ${formatMeta.label}`}
              </Button>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Separator
                orientation="vertical"
                className="hidden sm:block h-5 bg-border/80 mr-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-9 rounded-lg px-4 font-sans text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={confirm}
                disabled={!hasValidSelection}
                className="h-9 rounded-lg px-4 font-sans text-xs font-medium gap-1.5 shadow-xs"
              >
                <Check className="size-3.5" aria-hidden="true" />
                Save thumbnail
              </Button>
            </div>
          </DialogFooter>
        </TooltipProvider>
      </DialogContent>
    </Dialog>
  );
}
