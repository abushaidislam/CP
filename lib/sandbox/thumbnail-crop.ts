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
