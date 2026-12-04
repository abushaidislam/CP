export type CropPoint = {
  x: number;
  y: number;
};

export type CropRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type CropAspectPreset = "4:3" | "16:9" | "1:1" | "free";

export const CROP_ASPECT_RATIOS: Record<Exclude<CropAspectPreset, "free">, number> = {
  "4:3": 4 / 3,
  "16:9": 16 / 9,
  "1:1": 1,
};

export const MIN_CROP_SIZE = 12;
export const MAX_THUMBNAIL_WIDTH = 800;
export const MAX_THUMBNAIL_HEIGHT = 600;

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 4;
export const DEFAULT_ZOOM = 1;
export const ZOOM_STEP = 0.25;

export type ImageTransform = {
  zoom: number;
  panX: number;
  panY: number;
};

export const DEFAULT_IMAGE_TRANSFORM: ImageTransform = {
  zoom: DEFAULT_ZOOM,
  panX: 0,
  panY: 0,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes the largest centered crop rectangle inside the display bounds
 * matching the requested aspect preset.
 */
export function computeDefaultCropRect(
  boundsWidth: number,
  boundsHeight: number,
  preset: CropAspectPreset
): CropRect {
  if (boundsWidth <= 0 || boundsHeight <= 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }

  if (preset === "free") {
    return { left: 0, top: 0, width: boundsWidth, height: boundsHeight };
  }

  const ratio = CROP_ASPECT_RATIOS[preset];
  const boundsRatio = boundsWidth / boundsHeight;

  let width: number;
  let height: number;
  if (boundsRatio > ratio) {
    height = boundsHeight;
    width = height * ratio;
  } else {
    width = boundsWidth;
    height = width / ratio;
  }

  return {
    left: (boundsWidth - width) / 2,
    top: (boundsHeight - height) / 2,
    width,
    height,
  };
}

/**
 * Computes a clamped crop rectangle while dragging from `anchor` to `current`.
 * Locks aspect ratio when `preset !== "free"`.
 */
export function computeDraggedCropRect(
  anchor: CropPoint,
  current: CropPoint,
  boundsWidth: number,
  boundsHeight: number,
  preset: CropAspectPreset
): CropRect {
  if (boundsWidth <= 0 || boundsHeight <= 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }

  const ax = clamp(anchor.x, 0, boundsWidth);
  const ay = clamp(anchor.y, 0, boundsHeight);
  const cx = clamp(current.x, 0, boundsWidth);
  const cy = clamp(current.y, 0, boundsHeight);

  if (preset === "free") {
    const left = Math.min(ax, cx);
    const top = Math.min(ay, cy);
    return {
      left,
      top,
      width: Math.abs(cx - ax),
      height: Math.abs(cy - ay),
    };
  }

  const ratio = CROP_ASPECT_RATIOS[preset];
  const dx = cx - ax;
  const dy = cy - ay;
  const signX = dx >= 0 ? 1 : -1;
  const signY = dy >= 0 ? 1 : -1;

  const maxW = signX > 0 ? boundsWidth - ax : ax;
  const maxH = signY > 0 ? boundsHeight - ay : ay;

  const desiredW = Math.max(Math.abs(dx), Math.abs(dy) * ratio);
  const width = Math.max(0, Math.min(desiredW, maxW, maxH * ratio));
  const height = width / ratio;

  return {
    left: signX > 0 ? ax : ax - width,
    top: signY > 0 ? ay : ay - height,
    width,
    height,
  };
}

/**
 * Moves an existing crop rectangle within bounds without resizing it.
 */
export function moveCropRect(
  rect: CropRect,
  deltaX: number,
  deltaY: number,
  boundsWidth: number,
  boundsHeight: number
): CropRect {
  const maxLeft = Math.max(0, boundsWidth - rect.width);
  const maxTop = Math.max(0, boundsHeight - rect.height);
  return {
    ...rect,
    left: clamp(rect.left + deltaX, 0, maxLeft),
    top: clamp(rect.top + deltaY, 0, maxTop),
  };
}

export function isPointInsideCropRect(point: CropPoint, rect: CropRect): boolean {
  return (
    point.x >= rect.left &&
    point.x <= rect.left + rect.width &&
    point.y >= rect.top &&
    point.y <= rect.top + rect.height
  );
}

/**
 * Maps a display-space crop rectangle to clamped natural-pixel source coordinates.
 */
export function mapDisplayCropToNatural(
  crop: CropRect,
  displayWidth: number,
  displayHeight: number,
  naturalWidth: number,
  naturalHeight: number
): CropRect | null {
  if (
    displayWidth <= 0 ||
    displayHeight <= 0 ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return null;
  }

  const scaleX = naturalWidth / displayWidth;
  const scaleY = naturalHeight / displayHeight;

  const left = clamp(Math.round(crop.left * scaleX), 0, naturalWidth - 1);
  const top = clamp(Math.round(crop.top * scaleY), 0, naturalHeight - 1);
  const right = clamp(
    Math.round((crop.left + crop.width) * scaleX),
    left + 1,
    naturalWidth
  );
  const bottom = clamp(
    Math.round((crop.height + crop.top) * scaleY),
    top + 1,
    naturalHeight
  );

  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return null;

  return { left, top, width, height };
}

/**
 * Computes aspect-preserving PNG export dimensions bounded by maxWidth x maxHeight.
 */
export function computeOutputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxWidth = MAX_THUMBNAIL_WIDTH,
  maxHeight = MAX_THUMBNAIL_HEIGHT
): { width: number; height: number } {
  if (sourceWidth <= 0 || sourceHeight <= 0) {
    return { width: maxWidth, height: maxHeight };
  }

  const scale = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight, 2);
  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

/**
 * Clamps a zoom factor to `[MIN_ZOOM, MAX_ZOOM]`, falling back to `DEFAULT_ZOOM`
 * if the input is not finite.
 */
export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) {
    return DEFAULT_ZOOM;
  }
  return clamp(zoom, MIN_ZOOM, MAX_ZOOM);
}

/**
 * Computes the maximum symmetric pan offsets (`[-maxPanX, maxPanX]` and
 * `[-maxPanY, maxPanY]`) for a given stage size and zoom level so the image
 * stays within or covers the crop stage.
 */
export function computePanBounds(
  stageWidth: number,
  stageHeight: number,
  zoom: number
): { maxPanX: number; maxPanY: number } {
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { maxPanX: 0, maxPanY: 0 };
  }
  const clampedZoom = clampZoom(zoom);
  return {
    maxPanX: Math.abs(stageWidth * clampedZoom - stageWidth) / 2,
    maxPanY: Math.abs(stageHeight * clampedZoom - stageHeight) / 2,
  };
}

/**
 * Clamps an `ImageTransform` (`zoom`, `panX`, `panY`) to valid bounds for the
 * given stage dimensions.
 */
export function clampImageTransform(
  transform: ImageTransform,
  stageWidth: number,
  stageHeight: number
): ImageTransform {
  const zoom = clampZoom(transform.zoom);
  const { maxPanX, maxPanY } = computePanBounds(stageWidth, stageHeight, zoom);
  const safePanX = Number.isFinite(transform.panX) ? transform.panX : 0;
  const safePanY = Number.isFinite(transform.panY) ? transform.panY : 0;

  return {
    zoom,
    panX: clamp(safePanX, -maxPanX, maxPanX) || 0,
    panY: clamp(safePanY, -maxPanY, maxPanY) || 0,
  };
}

/**
 * Computes the rendered image rectangle inside the stage (in display pixels)
 * for a given `ImageTransform` centered at `(stageWidth / 2, stageHeight / 2)`
 * and offset by `(panX, panY)`.
 */
export function computeTransformedImageRect(
  stageWidth: number,
  stageHeight: number,
  transform: ImageTransform
): CropRect {
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }

  const clamped = clampImageTransform(transform, stageWidth, stageHeight);
  const width = stageWidth * clamped.zoom;
  const height = stageHeight * clamped.zoom;

  return {
    left: (stageWidth - width) / 2 + clamped.panX,
    top: (stageHeight - height) / 2 + clamped.panY,
    width,
    height,
  };
}

/**
 * Applies a display-pixel pan delta to an `ImageTransform` and clamps the result
 * to the stage bounds.
 */
export function panImageTransform(
  transform: ImageTransform,
  deltaX: number,
  deltaY: number,
  stageWidth: number,
  stageHeight: number
): ImageTransform {
  const safeDx = Number.isFinite(deltaX) ? deltaX : 0;
  const safeDy = Number.isFinite(deltaY) ? deltaY : 0;

  return clampImageTransform(
    {
      zoom: transform.zoom,
      panX: transform.panX + safeDx,
      panY: transform.panY + safeDy,
    },
    stageWidth,
    stageHeight
  );
}

/**
 * Updates `zoom` while keeping `focalPoint` (defaults to the stage center)
 * anchored over the same relative image coordinate, then clamps pan bounds.
 */
export function zoomTransformAtPoint(
  transform: ImageTransform,
  nextZoom: number,
  stageWidth: number,
  stageHeight: number,
  focalPoint?: CropPoint
): ImageTransform {
  const targetZoom = clampZoom(nextZoom);
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { zoom: targetZoom, panX: 0, panY: 0 };
  }

  const currentRect = computeTransformedImageRect(stageWidth, stageHeight, transform);
  if (currentRect.width <= 0 || currentRect.height <= 0) {
    return { zoom: targetZoom, panX: 0, panY: 0 };
  }

  const fx = focalPoint ? focalPoint.x : stageWidth / 2;
  const fy = focalPoint ? focalPoint.y : stageHeight / 2;

  const relX = (fx - currentRect.left) / currentRect.width;
  const relY = (fy - currentRect.top) / currentRect.height;

  const nextWidth = stageWidth * targetZoom;
  const nextHeight = stageHeight * targetZoom;

  const nextLeft = fx - relX * nextWidth;
  const nextTop = fy - relY * nextHeight;

  const nextPanX = nextLeft - (stageWidth - nextWidth) / 2;
  const nextPanY = nextTop - (stageHeight - nextHeight) / 2;

  return clampImageTransform(
    {
      zoom: targetZoom,
      panX: nextPanX,
      panY: nextPanY,
    },
    stageWidth,
    stageHeight
  );
}

/**
 * Maps a stage-space crop rectangle and `ImageTransform` to clamped
 * natural-pixel source coordinates. Intersects the crop with the transformed
 * image bounds so zoomed-out or panned selections never exceed source pixels.
 */
export function mapTransformedCropToNatural(
  crop: CropRect,
  stageWidth: number,
  stageHeight: number,
  naturalWidth: number,
  naturalHeight: number,
  transform: ImageTransform = DEFAULT_IMAGE_TRANSFORM
): CropRect | null {
  if (
    stageWidth <= 0 ||
    stageHeight <= 0 ||
    naturalWidth <= 0 ||
    naturalHeight <= 0 ||
    crop.width <= 0 ||
    crop.height <= 0
  ) {
    return null;
  }

  const imageRect = computeTransformedImageRect(stageWidth, stageHeight, transform);
  if (imageRect.width <= 0 || imageRect.height <= 0) {
    return null;
  }

  const interLeft = Math.max(crop.left, imageRect.left);
  const interTop = Math.max(crop.top, imageRect.top);
  const interRight = Math.min(crop.left + crop.width, imageRect.left + imageRect.width);
  const interBottom = Math.min(crop.top + crop.height, imageRect.top + imageRect.height);

  if (interRight <= interLeft || interBottom <= interTop) {
    return null;
  }

  const scaleX = naturalWidth / imageRect.width;
  const scaleY = naturalHeight / imageRect.height;

  const left = clamp(
    Math.round((interLeft - imageRect.left) * scaleX),
    0,
    naturalWidth - 1
  );
  const top = clamp(
    Math.round((interTop - imageRect.top) * scaleY),
    0,
    naturalHeight - 1
  );
  const right = clamp(
    Math.round((interRight - imageRect.left) * scaleX),
    left + 1,
    naturalWidth
  );
  const bottom = clamp(
    Math.round((interBottom - imageRect.top) * scaleY),
    top + 1,
    naturalHeight
  );

  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return null;

  return { left, top, width, height };
}

export const FREE_MIN_ZOOM = 0.25;
export const SNAP_THRESHOLD_PX = 6;

export type CropResizeHandle = "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";

export function clampFreeZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) {
    return DEFAULT_ZOOM;
  }
  return clamp(zoom, FREE_MIN_ZOOM, MAX_ZOOM);
}

/**
 * Computes unconstrained free-canvas pan bounds so the user can reposition
 * the image freely at any zoom level (including 100% and zoomed out) while
 * keeping a small grab margin reachable inside the stage.
 */
export function computeFreePanBounds(
  stageWidth: number,
  stageHeight: number,
  zoom: number
): { maxPanX: number; maxPanY: number } {
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { maxPanX: 0, maxPanY: 0 };
  }
  const clampedZoom = clampFreeZoom(zoom);
  const imgW = stageWidth * clampedZoom;
  const imgH = stageHeight * clampedZoom;
  const keepMarginX = Math.min(48, imgW * 0.25);
  const keepMarginY = Math.min(48, imgH * 0.25);
  return {
    maxPanX: Math.max(0, (stageWidth + imgW) / 2 - keepMarginX),
    maxPanY: Math.max(0, (stageHeight + imgH) / 2 - keepMarginY),
  };
}

export function clampFreeImageTransform(
  transform: ImageTransform,
  stageWidth: number,
  stageHeight: number
): ImageTransform {
  const zoom = clampFreeZoom(transform.zoom);
  const { maxPanX, maxPanY } = computeFreePanBounds(stageWidth, stageHeight, zoom);
  const safePanX = Number.isFinite(transform.panX) ? transform.panX : 0;
  const safePanY = Number.isFinite(transform.panY) ? transform.panY : 0;

  return {
    zoom,
    panX: clamp(safePanX, -maxPanX, maxPanX) || 0,
    panY: clamp(safePanY, -maxPanY, maxPanY) || 0,
  };
}

export function computeFreeTransformedImageRect(
  stageWidth: number,
  stageHeight: number,
  transform: ImageTransform
): CropRect {
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }
  const clamped = clampFreeImageTransform(transform, stageWidth, stageHeight);
  const width = stageWidth * clamped.zoom;
  const height = stageHeight * clamped.zoom;
  return {
    left: (stageWidth - width) / 2 + clamped.panX,
    top: (stageHeight - height) / 2 + clamped.panY,
    width,
    height,
  };
}

export function panFreeImageTransform(
  transform: ImageTransform,
  deltaX: number,
  deltaY: number,
  stageWidth: number,
  stageHeight: number
): ImageTransform {
  const safeDx = Number.isFinite(deltaX) ? deltaX : 0;
  const safeDy = Number.isFinite(deltaY) ? deltaY : 0;

  return clampFreeImageTransform(
    {
      zoom: transform.zoom,
      panX: transform.panX + safeDx,
      panY: transform.panY + safeDy,
    },
    stageWidth,
    stageHeight
  );
}

export function zoomFreeTransformAtPoint(
  transform: ImageTransform,
  nextZoom: number,
  stageWidth: number,
  stageHeight: number,
  focalPoint?: CropPoint
): ImageTransform {
  const targetZoom = clampFreeZoom(nextZoom);
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { zoom: targetZoom, panX: 0, panY: 0 };
  }
  const currentRect = computeFreeTransformedImageRect(stageWidth, stageHeight, transform);
  if (currentRect.width <= 0 || currentRect.height <= 0) {
    return { zoom: targetZoom, panX: 0, panY: 0 };
  }

  const fx = focalPoint ? focalPoint.x : stageWidth / 2;
  const fy = focalPoint ? focalPoint.y : stageHeight / 2;

  const relX = (fx - currentRect.left) / currentRect.width;
  const relY = (fy - currentRect.top) / currentRect.height;

  const nextWidth = stageWidth * targetZoom;
  const nextHeight = stageHeight * targetZoom;

  const nextLeft = fx - relX * nextWidth;
  const nextTop = fy - relY * nextHeight;

  const nextPanX = nextLeft - (stageWidth - nextWidth) / 2;
  const nextPanY = nextTop - (stageHeight - nextHeight) / 2;

  return clampFreeImageTransform(
    {
      zoom: targetZoom,
      panX: nextPanX,
      panY: nextPanY,
    },
    stageWidth,
    stageHeight
  );
}

/**
 * Resizes an existing crop rectangle from any of the 8 handles (4 corners + 4 edges).
 * Respects aspect lock when `preset !== "free"`, and allows fully unconstrained resizing
 * when `preset === "free"`.
 */
export function resizeCropFromHandle(
  initialRect: CropRect,
  handle: CropResizeHandle,
  deltaX: number,
  deltaY: number,
  boundsWidth: number,
  boundsHeight: number,
  preset: CropAspectPreset
): CropRect {
  if (boundsWidth <= 0 || boundsHeight <= 0) {
    return initialRect;
  }

  const right = initialRect.left + initialRect.width;
  const bottom = initialRect.top + initialRect.height;
  const minW = Math.min(MIN_CROP_SIZE, boundsWidth);
  const minH = Math.min(MIN_CROP_SIZE, boundsHeight);

  // Corner handles reuse anchored ratio-safe dragging
  if (handle === "nw" || handle === "ne" || handle === "sw" || handle === "se") {
    const anchor: CropPoint =
      handle === "nw"
        ? { x: right, y: bottom }
        : handle === "ne"
          ? { x: initialRect.left, y: bottom }
          : handle === "sw"
            ? { x: right, y: initialRect.top }
            : { x: initialRect.left, y: initialRect.top };

    const movingStart: CropPoint =
      handle === "nw"
        ? { x: initialRect.left, y: initialRect.top }
        : handle === "ne"
          ? { x: right, y: initialRect.top }
          : handle === "sw"
            ? { x: initialRect.left, y: bottom }
            : { x: right, y: bottom };

    const target: CropPoint = {
      x: clamp(movingStart.x + deltaX, 0, boundsWidth),
      y: clamp(movingStart.y + deltaY, 0, boundsHeight),
    };

    // Prevent inversion past the anchor edge
    if (handle === "nw" || handle === "sw") {
      target.x = Math.min(target.x, anchor.x - minW);
    } else {
      target.x = Math.max(target.x, anchor.x + minW);
    }
    if (handle === "nw" || handle === "ne") {
      target.y = Math.min(target.y, anchor.y - minH);
    } else {
      target.y = Math.max(target.y, anchor.y + minH);
    }

    const resized = computeDraggedCropRect(anchor, target, boundsWidth, boundsHeight, preset);
    if (resized.width < minW || resized.height < minH) {
      return initialRect;
    }
    return resized;
  }

  // Side edge handles (n, s, e, w)
  if (preset === "free") {
    let nextLeft = initialRect.left;
    let nextTop = initialRect.top;
    let nextRight = right;
    let nextBottom = bottom;

    if (handle === "e") {
      nextRight = clamp(right + deltaX, initialRect.left + minW, boundsWidth);
    } else if (handle === "w") {
      nextLeft = clamp(initialRect.left + deltaX, 0, right - minW);
    } else if (handle === "s") {
      nextBottom = clamp(bottom + deltaY, initialRect.top + minH, boundsHeight);
    } else if (handle === "n") {
      nextTop = clamp(initialRect.top + deltaY, 0, bottom - minH);
    }

    return {
      left: nextLeft,
      top: nextTop,
      width: nextRight - nextLeft,
      height: nextBottom - nextTop,
    };
  }

  // Aspect-locked side edge resize expands/contracts orthogonally around center
  const ratio = CROP_ASPECT_RATIOS[preset];
  const centerX = initialRect.left + initialRect.width / 2;
  const centerY = initialRect.top + initialRect.height / 2;

  if (handle === "e" || handle === "w") {
    const rawW =
      handle === "e"
        ? clamp(initialRect.width + deltaX, minW, boundsWidth - initialRect.left)
        : clamp(initialRect.width - deltaX, minW, right);
    const maxHFromCenter = Math.min(centerY, boundsHeight - centerY) * 2;
    const maxW = Math.min(
      handle === "e" ? boundsWidth - initialRect.left : right,
      Math.max(minH, maxHFromCenter) * ratio
    );
    const width = clamp(rawW, minW, Math.max(minW, maxW));
    const height = width / ratio;
    const left = handle === "e" ? initialRect.left : right - width;
    const top = clamp(centerY - height / 2, 0, Math.max(0, boundsHeight - height));
    return { left, top, width, height };
  }

  const rawH =
    handle === "s"
      ? clamp(initialRect.height + deltaY, minH, boundsHeight - initialRect.top)
      : clamp(initialRect.height - deltaY, minH, bottom);
  const maxWFromCenter = Math.min(centerX, boundsWidth - centerX) * 2;
  const maxH = Math.min(
    handle === "s" ? boundsHeight - initialRect.top : bottom,
    Math.max(minW, maxWFromCenter) / ratio
  );
  const height = clamp(rawH, minH, Math.max(minH, maxH));
  const width = height * ratio;
  const top = handle === "s" ? initialRect.top : bottom - height;
  const left = clamp(centerX - width / 2, 0, Math.max(0, boundsWidth - width));
  return { left, top, width, height };
}

/**
 * Magnetically snaps a crop rect's center to the stage center when within `threshold`.
 */
export function snapCropToCenter(
  rect: CropRect,
  boundsWidth: number,
  boundsHeight: number,
  threshold = SNAP_THRESHOLD_PX
): { rect: CropRect; snappedX: boolean; snappedY: boolean } {
  const centeredLeft = (boundsWidth - rect.width) / 2;
  const centeredTop = (boundsHeight - rect.height) / 2;
  const snappedX = Math.abs(rect.left - centeredLeft) <= threshold;
  const snappedY = Math.abs(rect.top - centeredTop) <= threshold;

  return {
    rect: {
      ...rect,
      left: snappedX ? centeredLeft : rect.left,
      top: snappedY ? centeredTop : rect.top,
    },
    snappedX,
    snappedY,
  };
}

/**
 * Magnetically snaps an image transform's pan offsets to (0, 0) when within `threshold`.
 */
export function snapPanToCenter(
  transform: ImageTransform,
  threshold = SNAP_THRESHOLD_PX
): { transform: ImageTransform; snappedX: boolean; snappedY: boolean } {
  const snappedX = Math.abs(transform.panX) <= threshold;
  const snappedY = Math.abs(transform.panY) <= threshold;
  return {
    transform: {
      ...transform,
      panX: snappedX ? 0 : transform.panX,
      panY: snappedY ? 0 : transform.panY,
    },
    snappedX,
    snappedY,
  };
}

export interface CanvasDrawMapping {
  outputWidth: number;
  outputHeight: number;
  sourceRect: CropRect;
  destRect: CropRect;
}

/**
 * Computes exact WYSIWYG source & destination rectangles for drawing a freely
 * positioned/zoomed image inside a crop frame onto an export or preview canvas,
 * preserving intentional margins/breathing room and optional frame padding.
 */
export function computeFreeFrameExportMapping(
  crop: CropRect,
  stageWidth: number,
  stageHeight: number,
  naturalWidth: number,
  naturalHeight: number,
  transform: ImageTransform,
  maxOutputWidth = MAX_THUMBNAIL_WIDTH,
  maxOutputHeight = MAX_THUMBNAIL_HEIGHT,
  paddingPx = 0
): CanvasDrawMapping | null {
  if (
    stageWidth <= 0 ||
    stageHeight <= 0 ||
    naturalWidth <= 0 ||
    naturalHeight <= 0 ||
    crop.width <= 0 ||
    crop.height <= 0
  ) {
    return null;
  }

  const imageRect = computeFreeTransformedImageRect(stageWidth, stageHeight, transform);
  if (imageRect.width <= 0 || imageRect.height <= 0) {
    return null;
  }

  // Output dimensions match the crop frame's aspect ratio at full crispness
  const naturalPixelsPerStageX = naturalWidth / stageWidth;
  const naturalPixelsPerStageY = naturalHeight / stageHeight;
  const virtualCropW = Math.max(1, crop.width * naturalPixelsPerStageX);
  const virtualCropH = Math.max(1, crop.height * naturalPixelsPerStageY);
  const { width: outputWidth, height: outputHeight } = computeOutputDimensions(
    virtualCropW,
    virtualCropH,
    maxOutputWidth,
    maxOutputHeight
  );

  // Intersect crop frame with transformed image bounds in stage coordinates
  const interLeft = Math.max(crop.left, imageRect.left);
  const interTop = Math.max(crop.top, imageRect.top);
  const interRight = Math.min(crop.left + crop.width, imageRect.left + imageRect.width);
  const interBottom = Math.min(crop.top + crop.height, imageRect.top + imageRect.height);

  if (interRight <= interLeft || interBottom <= interTop) {
    return null;
  }

  // Map intersection to natural image source pixels
  const natScaleX = naturalWidth / imageRect.width;
  const natScaleY = naturalHeight / imageRect.height;
  const srcLeft = clamp((interLeft - imageRect.left) * natScaleX, 0, naturalWidth);
  const srcTop = clamp((interTop - imageRect.top) * natScaleY, 0, naturalHeight);
  const srcRight = clamp((interRight - imageRect.left) * natScaleX, srcLeft, naturalWidth);
  const srcBottom = clamp((interBottom - imageRect.top) * natScaleY, srcTop, naturalHeight);

  const srcWidth = srcRight - srcLeft;
  const srcHeight = srcBottom - srcTop;
  if (srcWidth <= 0 || srcHeight <= 0) return null;

  // Map intersection to output canvas destination coordinates (with optional padding inset)
  const safePad = clamp(paddingPx, 0, Math.min(outputWidth, outputHeight) * 0.35);
  const innerW = Math.max(1, outputWidth - safePad * 2);
  const innerH = Math.max(1, outputHeight - safePad * 2);

  const relLeft = (interLeft - crop.left) / crop.width;
  const relTop = (interTop - crop.top) / crop.height;
  const relW = (interRight - interLeft) / crop.width;
  const relH = (interBottom - interTop) / crop.height;

  return {
    outputWidth,
    outputHeight,
    sourceRect: {
      left: srcLeft,
      top: srcTop,
      width: srcWidth,
      height: srcHeight,
    },
    destRect: {
      left: safePad + relLeft * innerW,
      top: safePad + relTop * innerH,
      width: relW * innerW,
      height: relH * innerH,
    },
  };
}

