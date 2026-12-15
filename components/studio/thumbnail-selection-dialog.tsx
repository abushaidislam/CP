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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  clampFreeImageTransform,
  clampFreeZoom,
  computeDefaultCropRect,
  computeFreeFrameExportMapping,
  DEFAULT_IMAGE_TRANSFORM,
  FREE_MIN_ZOOM,
  isPointInsideCropRect,
  MAX_THUMBNAIL_HEIGHT,
  MAX_THUMBNAIL_WIDTH,
  MAX_ZOOM,
  MIN_CROP_SIZE,
  moveCropRect,
  panFreeImageTransform,
  resizeCropFromHandle,
  snapCropToCenter,
  snapPanToCenter,
  ZOOM_STEP,
  zoomFreeTransformAtPoint,
  type CropAspectPreset,
  type CropPoint,
  type CropRect,
  type CropResizeHandle,
  type ImageTransform,
} from "@/lib/sandbox/thumbnail-crop";
import { cn } from "@/lib/utils";

type ExportFormat = "png" | "webp" | "jpeg";
type ExportScale = "1" | "2";
type ExportPadding = "0" | "16" | "32" | "48";
type BackgroundMode = "auto" | "transparent" | "dark" | "light";

type DragState =
  | { mode: "move"; startPoint: CropPoint; initialRect: CropRect }
  | { mode: "resize"; handle: CropResizeHandle; startPoint: CropPoint; initialRect: CropRect }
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
  id: CropResizeHandle;
  positionClass: string;
  cursorClass: string;
}> = [
  {
    id: "nw",
    positionClass: "top-0 left-0 -translate-x-1/2 -translate-y-1/2",
    cursorClass: "cursor-nwse-resize",
  },
  {
    id: "ne",
    positionClass: "top-0 right-0 translate-x-1/2 -translate-y-1/2",
    cursorClass: "cursor-nesw-resize",
  },
  {
    id: "sw",
    positionClass: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2",
    cursorClass: "cursor-nesw-resize",
  },
  {
    id: "se",
    positionClass: "bottom-0 right-0 translate-x-1/2 translate-y-1/2",
    cursorClass: "cursor-nwse-resize",
  },
];

const EDGE_HANDLES: Array<{
  id: CropResizeHandle;
  positionClass: string;
  barClass: string;
  cursorClass: string;
}> = [
  {
    id: "n",
    positionClass: "top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-10",
    barClass: "h-[3px] w-5 rounded-full",
    cursorClass: "cursor-ns-resize",
  },
  {
    id: "s",
    positionClass: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 h-4 w-10",
    barClass: "h-[3px] w-5 rounded-full",
    cursorClass: "cursor-ns-resize",
  },
  {
    id: "w",
    positionClass: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-10",
    barClass: "w-[3px] h-5 rounded-full",
    cursorClass: "cursor-ew-resize",
  },
  {
    id: "e",
    positionClass: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-4 h-10",
    barClass: "w-[3px] h-5 rounded-full",
    cursorClass: "cursor-ew-resize",
  },
];

function sampleImageEdgeColor(img: HTMLImageElement): string {
  try {
    const probe = document.createElement("canvas");
    probe.width = 16;
    probe.height = 16;
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    if (!ctx) return "#09090b";
    ctx.drawImage(img, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    const coords = [
      [0, 0],
      [15, 0],
      [0, 15],
      [15, 15],
      [8, 0],
      [8, 15],
    ];
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    for (const [x, y] of coords) {
      const idx = (y * 16 + x) * 4;
      if (data[idx + 3] >= 128) {
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count++;
      }
    }
    if (count === 0) return "#09090b";
    return `rgb(${Math.round(rSum / count)}, ${Math.round(gSum / count)}, ${Math.round(bSum / count)})`;
  } catch {
    return "#09090b";
  }
}

export function ThumbnailSelectionDialog({
  image,
  fileNameBase = "component",
  open,
  onOpenChange,
  onConfirm,
}: ThumbnailSelectionDialogProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [aspectPreset, setAspectPreset] = useState<CropAspectPreset>("4:3");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportScale, setExportScale] = useState<ExportScale>("1");
  const [exportPadding, setExportPadding] = useState<ExportPadding>("0");
  const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>("auto");
  const [autoBgColor, setAutoBgColor] = useState<string>("#09090b");
  const [spacePressed, setSpacePressed] = useState(false);
  const [transform, setTransform] = useState<ImageTransform>(DEFAULT_IMAGE_TRANSFORM);
  const [selection, setSelection] = useState<CropRect | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [activeDragKind, setActiveDragKind] = useState<DragState["mode"] | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [hoveredInside, setHoveredInside] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<"copied" | "downloaded" | null>(null);
  const aspectPresetRef = useRef<CropAspectPreset>(aspectPreset);
  aspectPresetRef.current = aspectPreset;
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
      setAutoBgColor(sampleImageEdgeColor(img));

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
    setActiveDragKind(null);
    setSnapGuides({ x: false, y: false });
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
      setExportFormat("png");
      setExportScale("1");
      setExportPadding("0");
      setBackgroundMode("auto");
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

  // Keyboard shortcuts: Space to force-pan, Arrows to nudge crop/image, +/- to zoom, 0 to reset view
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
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

      if (event.code === "Space") {
        event.preventDefault();
        setSpacePressed(true);
        return;
      }

      const img = imageRef.current;
      const boundsW = img?.clientWidth || imageMetrics?.displayWidth || 0;
      const boundsH = img?.clientHeight || imageMetrics?.displayHeight || 0;
      if (boundsW <= 0 || boundsH <= 0) return;

      const step = event.shiftKey ? 10 : 1;
      if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
        const dx =
          event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy =
          event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;

        if (event.altKey) {
          setTransform((cur) => panFreeImageTransform(cur, dx, dy, boundsW, boundsH));
        } else {
          setSelection((cur) => (cur ? moveCropRect(cur, dx, dy, boundsW, boundsH) : cur));
        }
        return;
      }

      if (event.key === "=" || event.key === "+") {
        event.preventDefault();
        setTransform((cur) =>
          zoomFreeTransformAtPoint(cur, cur.zoom + ZOOM_STEP, boundsW, boundsH)
        );
      } else if (event.key === "-") {
        event.preventDefault();
        setTransform((cur) =>
          zoomFreeTransformAtPoint(cur, cur.zoom - ZOOM_STEP, boundsW, boundsH)
        );
      } else if (event.key === "0") {
        event.preventDefault();
        setTransform(DEFAULT_IMAGE_TRANSFORM);
      }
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
  }, [open, imageMetrics]);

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
            clampFreeImageTransform(
              {
                zoom: cur.zoom,
                panX:
                  prev && prev.displayWidth > 0
                    ? cur.panX * (next.displayWidth / prev.displayWidth)
                    : cur.panX,
                panY:
                  prev && prev.displayHeight > 0
                    ? cur.panY * (next.displayHeight / prev.displayHeight)
                    : cur.panY,
              },
              next.displayWidth,
              next.displayHeight
            )
          );
          setSelection((cur) => {
            if (!cur || !prev || prev.displayWidth <= 0 || prev.displayHeight <= 0) {
              return computeDefaultCropRect(
                next.displayWidth,
                next.displayHeight,
                aspectPresetRef.current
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
  }, [open, image]);

  // Smooth mouse-wheel / trackpad zoom across the entire Live Canvas viewport anchored at pointer
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!open || !viewport) return;

    const handleWheel = (event: WheelEvent) => {
      const img = imageRef.current;
      const stage = stageRef.current;
      if (!img || !stage || img.clientWidth <= 0 || img.clientHeight <= 0) return;

      event.preventDefault();
      const stageRect = stage.getBoundingClientRect();
      const focalPoint: CropPoint = {
        x: Math.max(0, Math.min(stageRect.width, event.clientX - stageRect.left)),
        y: Math.max(0, Math.min(stageRect.height, event.clientY - stageRect.top)),
      };

      const multiplier = Math.exp(-event.deltaY * 0.0022);
      setTransform((cur) =>
        zoomFreeTransformAtPoint(
          cur,
          clampFreeZoom(cur.zoom * multiplier),
          img.clientWidth,
          img.clientHeight,
          focalPoint
        )
      );
    };

    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", handleWheel);
  }, [open, image]);

  const formatMeta = FORMAT_META[exportFormat];
  const scaleFactor = Number(exportScale) || 1;
  const paddingPx = Number(exportPadding) || 0;

  const resolvedBackgroundFill: string | null = useMemo(() => {
    if (backgroundMode === "transparent" && formatMeta.supportsAlpha) {
      return null;
    }
    if (backgroundMode === "light") return "#ffffff";
    if (backgroundMode === "dark") return "#09090b";
    // "auto" or JPEG fallback
    return autoBgColor || "#09090b";
  }, [backgroundMode, formatMeta.supportsAlpha, autoBgColor]);

  const pointInStage = (clientX: number, clientY: number): CropPoint => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const rect = stage.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handleResizeHandlePointerDown = (
    handle: CropResizeHandle,
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (event.button !== 0 || spacePressed || !selection) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    event.stopPropagation();
    viewport.setPointerCapture(event.pointerId);

    const startPoint = pointInStage(event.clientX, event.clientY);
    dragRef.current = {
      mode: "resize",
      handle,
      startPoint,
      initialRect: selection,
    };
    setIsDragging(true);
    setActiveDragKind("resize");
  };

  // Unified Pointer Handling on the entire Live Canvas viewport:
  // - Inside crop frame (without Space) -> Move crop frame (with magnetic center snap)
  // - Outside crop frame OR Space held OR middle-click -> Freely pan/reposition image!
  const handleViewportPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("button,[role='button'],[data-floating-control='true']")) {
      return;
    }
    const isMiddleClick = event.button === 1;
    if (event.button !== 0 && !isMiddleClick) return;
    const img = imageRef.current;
    if (!img || img.clientWidth <= 0 || img.clientHeight <= 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointInStage(event.clientX, event.clientY);

    if (
      !spacePressed &&
      !isMiddleClick &&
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
      setActiveDragKind("move");
    } else {
      dragRef.current = {
        mode: "pan",
        startPoint: point,
        initialTransform: transform,
      };
      setActiveDragKind("pan");
    }
    setIsDragging(true);
  };

  const handleViewportPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const point = pointInStage(event.clientX, event.clientY);
    const activeDrag = dragRef.current;

    if (!activeDrag) {
      setHoveredInside(Boolean(selection && isPointInsideCropRect(point, selection)));
      return;
    }

    const img = imageRef.current;
    const boundsW = img?.clientWidth || imageMetrics?.displayWidth || 0;
    const boundsH = img?.clientHeight || imageMetrics?.displayHeight || 0;
    if (boundsW <= 0 || boundsH <= 0) return;

    const dx = point.x - activeDrag.startPoint.x;
    const dy = point.y - activeDrag.startPoint.y;

    if (activeDrag.mode === "pan") {
      const rawPan = panFreeImageTransform(
        activeDrag.initialTransform,
        dx,
        dy,
        boundsW,
        boundsH
      );
      if (event.altKey) {
        setTransform(rawPan);
        setSnapGuides({ x: false, y: false });
      } else {
        const snapped = snapPanToCenter(rawPan);
        setTransform(snapped.transform);
        setSnapGuides({ x: snapped.snappedX, y: snapped.snappedY });
      }
    } else if (activeDrag.mode === "move") {
      const moved = moveCropRect(activeDrag.initialRect, dx, dy, boundsW, boundsH);
      if (event.altKey) {
        setSelection(moved);
        setSnapGuides({ x: false, y: false });
      } else {
        const snapped = snapCropToCenter(moved, boundsW, boundsH);
        setSelection(snapped.rect);
        setSnapGuides({ x: snapped.snappedX, y: snapped.snappedY });
      }
    } else if (activeDrag.mode === "resize") {
      // Holding Shift temporarily flips between locked preset and free resize
      const effectivePreset: CropAspectPreset = event.shiftKey
        ? aspectPreset === "free"
          ? "4:3"
          : "free"
        : aspectPreset;
      const resized = resizeCropFromHandle(
        activeDrag.initialRect,
        activeDrag.handle,
        dx,
        dy,
        boundsW,
        boundsH,
        effectivePreset
      );
      setSelection(resized);
      setSnapGuides({ x: false, y: false });
    }
  };

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;

    dragRef.current = null;
    setIsDragging(false);
    setActiveDragKind(null);
    setSnapGuides({ x: false, y: false });

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }
  };

  const handleAspectChange = (nextPreset: string) => {
    const preset = nextPreset as CropAspectPreset;
    setAspectPreset(preset);
    syncImageMetrics(preset);
  };

  const handleCenterAll = () => {
    const img = imageRef.current;
    setTransform((cur) => ({ ...cur, panX: 0, panY: 0 }));
    if (img && img.clientWidth > 0 && img.clientHeight > 0 && selection) {
      setSelection({
        ...selection,
        left: (img.clientWidth - selection.width) / 2,
        top: (img.clientHeight - selection.height) / 2,
      });
    }
  };

  const handleResetFrame = () => {
    setTransform(DEFAULT_IMAGE_TRANSFORM);
    setExportPadding("0");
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
      setTransform((cur) => ({ ...cur, zoom: clampFreeZoom(nextZoom) }));
      return;
    }
    setTransform((cur) => zoomFreeTransformAtPoint(cur, nextZoom, stageW, stageH));
  };

  const handleZoomOut = () => applyZoomLevel(transform.zoom - ZOOM_STEP);
  const handleZoomIn = () => applyZoomLevel(transform.zoom + ZOOM_STEP);
  const handleResetZoom = () => setTransform(DEFAULT_IMAGE_TRANSFORM);

  const exportMapping = useMemo(() => {
    if (
      !selection ||
      !imageMetrics ||
      selection.width < MIN_CROP_SIZE ||
      selection.height < MIN_CROP_SIZE
    ) {
      return null;
    }

    return computeFreeFrameExportMapping(
      selection,
      imageMetrics.displayWidth,
      imageMetrics.displayHeight,
      imageMetrics.naturalWidth,
      imageMetrics.naturalHeight,
      transform,
      MAX_THUMBNAIL_WIDTH * scaleFactor,
      MAX_THUMBNAIL_HEIGHT * scaleFactor,
      paddingPx * scaleFactor
    );
  }, [selection, imageMetrics, transform, scaleFactor, paddingPx]);

  // Keep miniature Export Preview canvas 100% WYSIWYG with live frame, pan, zoom, padding & background
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const img = imageRef.current;
    if (!canvas || !open) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const previewW = 320;
    const previewH = 240;
    canvas.width = previewW;
    canvas.height = previewH;
    ctx.clearRect(0, 0, previewW, previewH);

    if (!img || !exportMapping) return;

    // Letterbox the exported output aspect ratio cleanly inside the 4:3 preview slot
    const outW = exportMapping.outputWidth;
    const outH = exportMapping.outputHeight;
    const fitScale = Math.min(previewW / outW, previewH / outH);
    const frameW = outW * fitScale;
    const frameH = outH * fitScale;
    const frameX = (previewW - frameW) / 2;
    const frameY = (previewH - frameH) / 2;

    if (resolvedBackgroundFill) {
      ctx.fillStyle = resolvedBackgroundFill;
      ctx.fillRect(frameX, frameY, frameW, frameH);
    }

    const { sourceRect, destRect } = exportMapping;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      sourceRect.left,
      sourceRect.top,
      sourceRect.width,
      sourceRect.height,
      frameX + destRect.left * fitScale,
      frameY + destRect.top * fitScale,
      destRect.width * fitScale,
      destRect.height * fitScale
    );
  }, [exportMapping, open, image, resolvedBackgroundFill]);

  const renderCroppedDataUrl = (formatOverride?: ExportFormat): string | null => {
    const img = imageRef.current;
    if (!img || !selection || !imageMetrics) return null;
    if (selection.width < MIN_CROP_SIZE || selection.height < MIN_CROP_SIZE) return null;

    const mapping = computeFreeFrameExportMapping(
      selection,
      img.clientWidth,
      img.clientHeight,
      img.naturalWidth,
      img.naturalHeight,
      transform,
      MAX_THUMBNAIL_WIDTH * scaleFactor,
      MAX_THUMBNAIL_HEIGHT * scaleFactor,
      paddingPx * scaleFactor
    );
    if (!mapping) return null;

    const activeFormat = formatOverride ?? exportFormat;
    const meta = FORMAT_META[activeFormat];
    const allowTransparency =
      FORMAT_META[exportFormat].supportsAlpha && meta.supportsAlpha;

    const canvas = document.createElement("canvas");
    canvas.width = mapping.outputWidth;
    canvas.height = mapping.outputHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const fill =
      backgroundMode === "transparent" && allowTransparency
        ? null
        : backgroundMode === "light"
          ? "#ffffff"
          : backgroundMode === "dark"
            ? "#09090b"
            : autoBgColor || "#09090b";

    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      mapping.sourceRect.left,
      mapping.sourceRect.top,
      mapping.sourceRect.width,
      mapping.sourceRect.height,
      mapping.destRect.left,
      mapping.destRect.top,
      mapping.destRect.width,
      mapping.destRect.height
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
    // Always store internal component thumbnails as PNG for repo/cloud/storage compatibility
    const dataUrl = renderCroppedDataUrl("png");
    if (!dataUrl) return;
    onConfirm(dataUrl);
    onOpenChange(false);
  };

  const hasValidSelection = Boolean(exportMapping);
  const zoomPercent = Math.round(transform.zoom * 100);
  const isDefaultView =
    transform.zoom === DEFAULT_IMAGE_TRANSFORM.zoom &&
    transform.panX === 0 &&
    transform.panY === 0;
  const dimensionLabel = exportMapping
    ? `${exportMapping.outputWidth} × ${exportMapping.outputHeight}`
    : "—";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-[960px] max-h-[88vh] overflow-hidden flex flex-col gap-0 p-0 rounded-xl border border-border bg-card shadow-lg font-sans">
        <TooltipProvider delayDuration={250}>
          {/* 1. Compact Pinned Header */}
          <DialogHeader className="shrink-0 px-4 py-3 pr-12 border-b border-border gap-0 bg-card">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-foreground">
                <Crop className="size-3.5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex flex-col gap-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <DialogTitle className="text-sm font-semibold tracking-tight text-foreground font-sans truncate">
                    Capture Studio
                  </DialogTitle>
                  <span aria-hidden="true" className="text-border">
                    ·
                  </span>
                  <span className="text-xs font-sans font-medium tabular-nums text-muted-foreground shrink-0">
                    {dimensionLabel}
                  </span>
                </div>
                <DialogDescription className="text-[11px] leading-snug text-muted-foreground font-sans truncate">
                  Drag frame to crop &amp; resize, drag outside or scroll to pan &amp; zoom freely
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* 2. Pinned Single-Row Aspect & Framing Toolbar (Official shadcn h-8 / rounded-md rhythm) */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-1.5">
            <Tabs value={aspectPreset} onValueChange={handleAspectChange}>
              <TabsList className="h-8 rounded-md border border-border bg-background p-0.5 gap-0.5">
                {ASPECT_OPTIONS.map((opt) => (
                  <TabsTrigger
                    key={opt.value}
                    value={opt.value}
                    onPointerUp={(e) => {
                      if (e.pointerType === "mouse") e.currentTarget.blur();
                    }}
                    className="h-7 rounded-sm px-2.5 text-xs font-sans font-medium data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=active]:shadow-none"
                  >
                    {opt.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCenterAll}
                    onPointerUp={(e) => {
                      if (e.pointerType === "mouse") e.currentTarget.blur();
                    }}
                    className="h-8 rounded-md border-border bg-background px-2.5 text-xs font-sans font-medium gap-1.5 hover:bg-muted/70"
                  >
                    <LocateFixed className="size-3.5" aria-hidden="true" />
                    Center
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="font-sans text-xs">
                  Center component and crop frame
                </TooltipContent>
              </Tooltip>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFrame}
                onPointerUp={(e) => {
                  if (e.pointerType === "mouse") e.currentTarget.blur();
                }}
                className="h-8 rounded-md border-border bg-background px-2.5 text-xs font-sans font-medium gap-1.5 hover:bg-muted/70"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset frame
              </Button>
            </div>
          </div>

          {/* 3. Flush Split-Pane Workspace (Zero nested card-inside-card chrome, zero desktop vertical scroll) */}
          {image && (
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
              {/* Left Pane: Interactive Free Dot-Grid Live Canvas */}
              <div
                ref={viewportRef}
                onPointerDown={handleViewportPointerDown}
                onPointerMove={handleViewportPointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                onPointerLeave={() => {
                  if (!dragRef.current) setHoveredInside(false);
                }}
                onDoubleClick={handleCenterAll}
                className={cn(
                  "relative flex-1 min-w-0 min-h-[290px] lg:min-h-[380px] bg-muted/35 dark:bg-[#09090b] bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_13%,transparent)_1px,transparent_1px)] [background-size:16px_16px] overflow-hidden flex items-center justify-center px-5 py-9 touch-none select-none",
                  spacePressed || activeDragKind === "pan"
                    ? isDragging
                      ? "cursor-grabbing"
                      : "cursor-grab"
                    : hoveredInside || activeDragKind === "move"
                      ? "cursor-move"
                      : "cursor-grab"
                )}
              >
                {/* Quiet Unboxed Top-Left Stage Eyebrow */}
                <span className="pointer-events-none absolute top-3 left-3.5 z-20 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                  LIVE CANVAS
                </span>

                {/* Compact Top-Right Zoom & Fit Controls */}
                <div
                  data-floating-control="true"
                  className="absolute top-2.5 right-3 z-20 flex items-center gap-1"
                >
                  <div className="flex items-center rounded-md border border-border bg-card/95 p-0.5">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={handleZoomOut}
                          onPointerUp={(e) => {
                            if (e.pointerType === "mouse") e.currentTarget.blur();
                          }}
                          disabled={transform.zoom <= FREE_MIN_ZOOM}
                          aria-label="Zoom out"
                          className="size-6 rounded-sm text-muted-foreground hover:text-foreground"
                        >
                          <Minus className="size-3" aria-hidden="true" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="font-sans text-xs">
                        Zoom out (−)
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleResetZoom}
                          onPointerUp={(e) => {
                            if (e.pointerType === "mouse") e.currentTarget.blur();
                          }}
                          disabled={isDefaultView}
                          aria-label="Reset zoom to 100%"
                          className="h-6 min-w-[42px] px-1.5 rounded-sm font-sans text-[11px] font-medium tabular-nums text-foreground hover:bg-muted/70 disabled:opacity-100"
                        >
                          {zoomPercent}%
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="font-sans text-xs">
                        Reset zoom &amp; position (0)
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={handleZoomIn}
                          onPointerUp={(e) => {
                            if (e.pointerType === "mouse") e.currentTarget.blur();
                          }}
                          disabled={transform.zoom >= MAX_ZOOM}
                          aria-label="Zoom in"
                          className="size-6 rounded-sm text-muted-foreground hover:text-foreground"
                        >
                          <Plus className="size-3" aria-hidden="true" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="font-sans text-xs">
                        Zoom in (+)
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
                        onPointerUp={(e) => {
                          if (e.pointerType === "mouse") e.currentTarget.blur();
                        }}
                        aria-label="Fit full preview"
                        className="size-7 rounded-md border-border bg-card/95 text-muted-foreground hover:text-foreground"
                      >
                        <Maximize2 className="size-3" aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="font-sans text-xs">
                      Fit full preview (Free)
                    </TooltipContent>
                  </Tooltip>
                </div>

                {/* Stage Wrapper (non-clipping so corner/edge resize handles stay fully reachable) */}
                <div
                  ref={stageRef}
                  className="relative mx-auto w-fit max-w-full rounded-md"
                >
                  <div className="overflow-hidden rounded-md">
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
                      className="block h-auto max-h-[min(48vh,380px)] max-w-full object-contain outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 will-change-transform pointer-events-none"
                    />
                  </div>

                  {/* Magnetic Center Snap Guides */}
                  {isDragging && snapGuides.x && (
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-sky-400/90 shadow-[0_0_6px_rgba(56,189,248,0.65)] z-10" />
                  )}
                  {isDragging && snapGuides.y && (
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-sky-400/90 shadow-[0_0_6px_rgba(56,189,248,0.65)] z-10" />
                  )}

                  {selection && selection.width > 0 && selection.height > 0 && (
                    <div
                      className="pointer-events-none absolute border-[1.5px] border-white/95 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] transition-none z-10"
                      style={{
                        left: selection.left,
                        top: selection.top,
                        width: selection.width,
                        height: selection.height,
                      }}
                    >
                      {/* Rule-of-thirds composition guides while dragging/resizing */}
                      {isDragging && (
                        <>
                          <div className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
                          <div className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
                          <div className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
                          <div className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
                        </>
                      )}

                      {/* 4 Corner Resize Handles (centered cleanly on each corner vertex) */}
                      {!spacePressed &&
                        CORNER_HANDLES.map((handle) => (
                          <div
                            key={handle.id}
                            role="presentation"
                            onPointerDown={(e) => handleResizeHandlePointerDown(handle.id, e)}
                            className={cn(
                              "pointer-events-auto absolute flex size-5 items-center justify-center",
                              handle.positionClass,
                              handle.cursorClass
                            )}
                          >
                            <span className="size-2.5 rounded-[2px] bg-white shadow-sm ring-1 ring-black/45" />
                          </div>
                        ))}

                      {/* 4 Side Edge Resize Handles */}
                      {!spacePressed &&
                        EDGE_HANDLES.map((handle) => (
                          <div
                            key={handle.id}
                            role="presentation"
                            onPointerDown={(e) => handleResizeHandlePointerDown(handle.id, e)}
                            className={cn(
                              "pointer-events-auto absolute flex items-center justify-center group",
                              handle.positionClass,
                              handle.cursorClass
                            )}
                          >
                            <span
                              className={cn(
                                "bg-white/90 shadow-xs ring-1 ring-black/35 transition-transform duration-150 group-hover:scale-110",
                                handle.barClass
                              )}
                            />
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Quiet Unboxed Bottom-Left Interaction Hint */}
                <div className="pointer-events-none absolute bottom-2.5 left-3.5 z-20 hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground/75 font-sans">
                  <span>Inside: move crop</span>
                  <span aria-hidden="true">·</span>
                  <span>Outside /</span>
                  <kbd className="rounded-sm border border-border bg-card px-1 py-0.5 font-mono text-[9px] text-foreground leading-none">
                    Space
                  </kbd>
                  <span>pan image</span>
                  <span aria-hidden="true">·</span>
                  <span>Scroll: zoom</span>
                </div>
              </div>

              {/* Right Pane: Flush shadcn Inspector Sidebar (2-column compact settings grid, zero scroll) */}
              <aside className="w-full lg:w-[292px] shrink-0 border-t lg:border-t-0 lg:border-l border-border bg-muted/15 p-3.5 flex flex-col justify-between gap-3">
                <div className="flex flex-col gap-3">
                  {/* Inspector Section Eyebrow */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      EXPORT PREVIEW
                    </span>
                    <Badge
                      variant="secondary"
                      className="rounded-sm px-1.5 py-0 h-4 text-[10px] font-sans font-medium text-muted-foreground"
                    >
                      {aspectPreset === "free" ? "Free" : aspectPreset}
                    </Badge>
                  </div>

                  {/* Compact Live WYSIWYG Export Preview Frame */}
                  <div
                    className={cn(
                      "relative h-[138px] w-full overflow-hidden rounded-md border border-border flex items-center justify-center",
                      !resolvedBackgroundFill
                        ? "bg-muted/50 dark:bg-[#0b0b0e] bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_12%,transparent)_1px,transparent_1px)] [background-size:10px_10px]"
                        : "bg-background/60"
                    )}
                  >
                    <canvas
                      ref={previewCanvasRef}
                      className="h-full w-auto max-w-full block object-contain"
                      aria-label="Live cropped thumbnail preview"
                    />
                    {!hasValidSelection && imageMetrics && (
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center px-3 text-center font-sans text-[11px] text-muted-foreground">
                        Frame outside image bounds — click Center
                      </span>
                    )}
                  </div>

                  {/* Compact 2-Column Export Controls Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-sans">
                    {/* Format */}
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Format
                      </span>
                      <Select
                        value={exportFormat}
                        onValueChange={(value) => setExportFormat(value as ExportFormat)}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label="Export format"
                          className="h-8 w-full rounded-md border-border bg-background px-2.5 text-xs font-sans font-medium text-foreground shadow-none"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="start" className="font-sans text-xs min-w-[96px]">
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

                    {/* Scale */}
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Scale
                      </span>
                      <Select
                        value={exportScale}
                        onValueChange={(value) => setExportScale(value as ExportScale)}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label="Export scale"
                          className="h-8 w-full rounded-md border-border bg-background px-2.5 text-xs font-sans font-medium tabular-nums text-foreground shadow-none"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="start" className="font-sans text-xs min-w-[84px]">
                          <SelectItem value="1" className="text-xs font-sans tabular-nums">
                            1x
                          </SelectItem>
                          <SelectItem value="2" className="text-xs font-sans tabular-nums">
                            2x
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Frame Padding */}
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Padding
                      </span>
                      <Select
                        value={exportPadding}
                        onValueChange={(value) => setExportPadding(value as ExportPadding)}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label="Frame padding"
                          className="h-8 w-full rounded-md border-border bg-background px-2.5 text-xs font-sans font-medium tabular-nums text-foreground shadow-none"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="start" className="font-sans text-xs min-w-[96px]">
                          <SelectItem value="0" className="text-xs font-sans tabular-nums">
                            0 px
                          </SelectItem>
                          <SelectItem value="16" className="text-xs font-sans tabular-nums">
                            16 px
                          </SelectItem>
                          <SelectItem value="32" className="text-xs font-sans tabular-nums">
                            32 px
                          </SelectItem>
                          <SelectItem value="48" className="text-xs font-sans tabular-nums">
                            48 px
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Background Fill */}
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Background
                      </span>
                      <Select
                        value={
                          backgroundMode === "transparent" && !formatMeta.supportsAlpha
                            ? "auto"
                            : backgroundMode
                        }
                        onValueChange={(value) => setBackgroundMode(value as BackgroundMode)}
                      >
                        <SelectTrigger
                          size="sm"
                          aria-label="Export background"
                          className="h-8 w-full rounded-md border-border bg-background px-2 text-xs font-sans font-medium text-foreground shadow-none gap-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "size-3 rounded-[3px] border border-border shrink-0",
                              !resolvedBackgroundFill &&
                                "bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_28%,transparent)_1px,transparent_1px)] [background-size:4px_4px]"
                            )}
                            style={
                              resolvedBackgroundFill
                                ? { backgroundColor: resolvedBackgroundFill }
                                : undefined
                            }
                          />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="end" className="font-sans text-xs min-w-[128px]">
                          <SelectItem value="auto" className="text-xs font-sans">
                            Auto match
                          </SelectItem>
                          {formatMeta.supportsAlpha && (
                            <SelectItem value="transparent" className="text-xs font-sans">
                              Transparent
                            </SelectItem>
                          )}
                          <SelectItem value="dark" className="text-xs font-sans">
                            Dark
                          </SelectItem>
                          <SelectItem value="light" className="text-xs font-sans">
                            Light
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Output Dimensions Readout Row */}
                  <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs font-sans">
                    <span className="text-muted-foreground">Dimensions</span>
                    <span className="font-sans text-xs font-medium tabular-nums text-foreground">
                      {dimensionLabel}
                    </span>
                  </div>
                </div>

                {/* Subtle Preservation Hint */}
                <div className="flex items-center gap-1.5 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground font-sans">
                  <Info className="size-3 shrink-0 text-muted-foreground/80" aria-hidden="true" />
                  <span>Aspect ratio is preserved on export.</span>
                </div>
              </aside>
            </div>
          )}

          {/* 4. Pinned Action Footer (Always visible without scrolling) */}
          <DialogFooter className="shrink-0 border-t border-border bg-card px-4 py-2.5 flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 sm:space-x-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyImage}
                disabled={!hasValidSelection}
                className="h-8 rounded-md border-border bg-background px-3 font-sans text-xs font-medium gap-1.5 hover:bg-muted/70"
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
                className="h-8 rounded-md border-border bg-background px-3 font-sans text-xs font-medium gap-1.5 hover:bg-muted/70"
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

            <div className="flex items-center justify-end gap-1.5">
              <Separator
                orientation="vertical"
                className="hidden sm:block h-4 bg-border mr-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-8 rounded-md px-3 font-sans text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={confirm}
                disabled={!hasValidSelection}
                className="h-8 rounded-md px-3.5 font-sans text-xs font-medium gap-1.5"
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
