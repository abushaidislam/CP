import { describe, expect, it } from "bun:test";
import {
  clampImageTransform,
  clampZoom,
  computeDefaultCropRect,
  computeDraggedCropRect,
  computeOutputDimensions,
  computePanBounds,
  computeTransformedImageRect,
  DEFAULT_IMAGE_TRANSFORM,
  DEFAULT_ZOOM,
  isPointInsideCropRect,
  mapDisplayCropToNatural,
  mapTransformedCropToNatural,
  MAX_ZOOM,
  MIN_ZOOM,
  moveCropRect,
  panImageTransform,
  zoomTransformAtPoint,
} from "../thumbnail-crop";

describe("thumbnail-crop geometry helpers", () => {
  it("computes a centered 4:3 default crop inside wider bounds", () => {
    const rect = computeDefaultCropRect(1000, 600, "4:3");
    expect(rect.height).toBe(600);
    expect(rect.width).toBe(800);
    expect(rect.left).toBe(100);
    expect(rect.top).toBe(0);
  });

  it("computes a centered 16:9 default crop inside taller bounds", () => {
    const rect = computeDefaultCropRect(800, 600, "16:9");
    expect(rect.width).toBe(800);
    expect(rect.height).toBeCloseTo(450, 5);
    expect(rect.left).toBe(0);
    expect(rect.top).toBeCloseTo(75, 5);
  });

  it("clamps dragged crop rects within bounds while preserving locked aspect ratio", () => {
    const rect = computeDraggedCropRect(
      { x: 300, y: 200 },
      { x: 950, y: 700 },
      500,
      400,
      "4:3"
    );
    expect(rect.left).toBe(300);
    expect(rect.top).toBe(200);
    expect(rect.width).toBeLessThanOrEqual(200);
    expect(rect.height).toBeLessThanOrEqual(200);
    expect(rect.width / rect.height).toBeCloseTo(4 / 3, 5);
  });

  it("moves crop rects without overflowing image edges", () => {
    const moved = moveCropRect(
      { left: 100, top: 50, width: 200, height: 150 },
      500,
      -100,
      400,
      300
    );
    expect(moved).toEqual({ left: 200, top: 0, width: 200, height: 150 });
  });

  it("detects whether a pointer coordinate falls inside the selection", () => {
    const rect = { left: 50, top: 40, width: 120, height: 90 };
    expect(isPointInsideCropRect({ x: 100, y: 80 }, rect)).toBe(true);
    expect(isPointInsideCropRect({ x: 10, y: 80 }, rect)).toBe(false);
  });

  it("maps display coordinates to natural pixels and guards zero dimensions", () => {
    expect(mapDisplayCropToNatural({ left: 0, top: 0, width: 100, height: 100 }, 0, 100, 800, 600)).toBeNull();

    const mapped = mapDisplayCropToNatural(
      { left: 50, top: 25, width: 200, height: 150 },
      400,
      300,
      1200,
      900
    );
    expect(mapped).toEqual({ left: 150, top: 75, width: 600, height: 450 });
  });

  it("computes aspect-preserving PNG export dimensions without stretching", () => {
    expect(computeOutputDimensions(1200, 900)).toEqual({ width: 800, height: 600 });
    expect(computeOutputDimensions(1600, 400)).toEqual({ width: 800, height: 200 });
    expect(computeOutputDimensions(400, 1200)).toEqual({ width: 200, height: 600 });
    expect(computeOutputDimensions(200, 150)).toEqual({ width: 400, height: 300 });
  });
});

describe("thumbnail-crop zoom and pan helpers", () => {
  it("clamps zoom values and falls back to DEFAULT_ZOOM for non-finite inputs", () => {
    expect(clampZoom(0.1)).toBe(MIN_ZOOM);
    expect(clampZoom(10)).toBe(MAX_ZOOM);
    expect(clampZoom(2.25)).toBe(2.25);
    expect(clampZoom(Number.NaN)).toBe(DEFAULT_ZOOM);
    expect(clampZoom(Number.POSITIVE_INFINITY)).toBe(DEFAULT_ZOOM);
  });

  it("computes symmetric pan bounds for zoomed-in, 1x, and zoomed-out stages", () => {
    expect(computePanBounds(400, 300, 1)).toEqual({ maxPanX: 0, maxPanY: 0 });
    expect(computePanBounds(400, 300, 2)).toEqual({ maxPanX: 200, maxPanY: 150 });
    expect(computePanBounds(400, 300, 0.5)).toEqual({ maxPanX: 100, maxPanY: 75 });
    expect(computePanBounds(0, 300, 2)).toEqual({ maxPanX: 0, maxPanY: 0 });
  });

  it("clamps image transforms within stage pan bounds", () => {
    expect(
      clampImageTransform({ zoom: 2, panX: 500, panY: -500 }, 400, 300)
    ).toEqual({ zoom: 2, panX: 200, panY: -150 });

    expect(
      clampImageTransform({ zoom: 1, panX: 40, panY: -20 }, 400, 300)
    ).toEqual({ zoom: 1, panX: 0, panY: 0 });

    expect(
      clampImageTransform({ zoom: 2, panX: Number.NaN, panY: 50 }, 400, 300)
    ).toEqual({ zoom: 2, panX: 0, panY: 50 });
  });

  it("computes the transformed image rectangle inside the stage", () => {
    expect(
      computeTransformedImageRect(400, 300, DEFAULT_IMAGE_TRANSFORM)
    ).toEqual({ left: 0, top: 0, width: 400, height: 300 });

    expect(
      computeTransformedImageRect(400, 300, { zoom: 2, panX: 0, panY: 0 })
    ).toEqual({ left: -200, top: -150, width: 800, height: 600 });

    expect(
      computeTransformedImageRect(400, 300, { zoom: 2, panX: 200, panY: -150 })
    ).toEqual({ left: 0, top: -300, width: 800, height: 600 });

    expect(
      computeTransformedImageRect(400, 300, { zoom: 0.5, panX: 0, panY: 0 })
    ).toEqual({ left: 100, top: 75, width: 200, height: 150 });

    expect(
      computeTransformedImageRect(0, 300, DEFAULT_IMAGE_TRANSFORM)
    ).toEqual({ left: 0, top: 0, width: 0, height: 0 });
  });

  it("applies pan deltas and clamps to image edges", () => {
    const start = { zoom: 2, panX: 50, panY: -20 };
    expect(panImageTransform(start, 30, -40, 400, 300)).toEqual({
      zoom: 2,
      panX: 80,
      panY: -60,
    });
    expect(panImageTransform(start, 500, -500, 400, 300)).toEqual({
      zoom: 2,
      panX: 200,
      panY: -150,
    });
  });

  it("zooms around a focal point while keeping that image point anchored", () => {
    // Center zoom keeps pan at (0, 0)
    expect(
      zoomTransformAtPoint(DEFAULT_IMAGE_TRANSFORM, 2, 400, 300)
    ).toEqual({ zoom: 2, panX: 0, panY: 0 });

    // Zooming 1x -> 2x around (100, 75) (top-left quadrant: rel = 0.25, 0.25)
    // newLeft = 100 - 0.25 * 800 = -100; centeredLeft = -200 => panX = +100
    // newTop  = 75  - 0.25 * 600 = -75;  centeredTop  = -150 => panY = +75
    expect(
      zoomTransformAtPoint(DEFAULT_IMAGE_TRANSFORM, 2, 400, 300, { x: 100, y: 75 })
    ).toEqual({ zoom: 2, panX: 100, panY: 75 });

    // Zooming back to 1x re-clamps pan to (0, 0)
    expect(
      zoomTransformAtPoint({ zoom: 2, panX: 100, panY: 75 }, 1, 400, 300, { x: 100, y: 75 })
    ).toEqual({ zoom: 1, panX: 0, panY: 0 });
  });

  it("maps zoomed and panned display crop rects accurately to natural pixels", () => {
    // 1x default transform matches mapDisplayCropToNatural
    const crop = { left: 50, top: 25, width: 200, height: 150 };
    expect(
      mapTransformedCropToNatural(crop, 400, 300, 1200, 900, DEFAULT_IMAGE_TRANSFORM)
    ).toEqual(mapDisplayCropToNatural(crop, 400, 300, 1200, 900));

    // 2x centered zoom: full stage (400x300) sees the central 50% of the image (600x450)
    expect(
      mapTransformedCropToNatural(
        { left: 0, top: 0, width: 400, height: 300 },
        400,
        300,
        1200,
        900,
        { zoom: 2, panX: 0, panY: 0 }
      )
    ).toEqual({ left: 300, top: 225, width: 600, height: 450 });

    // 2x zoom panned all the way to top-left (panX=+200, panY=+150):
    // top-left stage crop (0, 0, 200, 150) maps to (0, 0, 300, 225) in natural pixels
    expect(
      mapTransformedCropToNatural(
        { left: 0, top: 0, width: 200, height: 150 },
        400,
        300,
        1200,
        900,
        { zoom: 2, panX: 200, panY: 150 }
      )
    ).toEqual({ left: 0, top: 0, width: 300, height: 225 });

    // 0.5x zoomed out: image occupies [100..300, 75..225] in stage.
    // Full-stage crop intersects to the full natural image.
    expect(
      mapTransformedCropToNatural(
        { left: 0, top: 0, width: 400, height: 300 },
        400,
        300,
        1200,
        900,
        { zoom: 0.5, panX: 0, panY: 0 }
      )
    ).toEqual({ left: 0, top: 0, width: 1200, height: 900 });

    // Crop completely outside zoomed-out image returns null
    expect(
      mapTransformedCropToNatural(
        { left: 0, top: 0, width: 80, height: 60 },
        400,
        300,
        1200,
        900,
        { zoom: 0.5, panX: 0, panY: 0 }
      )
    ).toBeNull();

    // Zero dimensions return null
    expect(
      mapTransformedCropToNatural(
        { left: 0, top: 0, width: 0, height: 100 },
        400,
        300,
        1200,
        900,
        DEFAULT_IMAGE_TRANSFORM
      )
    ).toBeNull();
  });
});

describe("free-canvas framing, 8-handle resize, snapping, and WYSIWYG export", () => {
  it("allows unconstrained free panning at 1x and zoomed-out scales", async () => {
    const { computeFreePanBounds, panFreeImageTransform, clampFreeZoom, FREE_MIN_ZOOM } =
      await import("../thumbnail-crop");

    expect(clampFreeZoom(0.1)).toBe(FREE_MIN_ZOOM);
    const boundsAt1x = computeFreePanBounds(400, 300, 1);
    expect(boundsAt1x.maxPanX).toBeGreaterThan(200);
    expect(boundsAt1x.maxPanY).toBeGreaterThan(150);

    const pannedAt1x = panFreeImageTransform({ zoom: 1, panX: 0, panY: 0 }, 120, -80, 400, 300);
    expect(pannedAt1x).toEqual({ zoom: 1, panX: 120, panY: -80 });
  });

  it("resizes crop rectangles from corner and side edge handles in both free and aspect-locked modes", async () => {
    const { resizeCropFromHandle } = await import("../thumbnail-crop");
    const start = { left: 100, top: 100, width: 200, height: 150 };

    // Free east edge resize expands only width
    const freeEast = resizeCropFromHandle(start, "e", 50, 0, 500, 400, "free");
    expect(freeEast).toEqual({ left: 100, top: 100, width: 250, height: 150 });

    // Free north edge resize moves top upward and grows height
    const freeNorth = resizeCropFromHandle(start, "n", 0, -40, 500, 400, "free");
    expect(freeNorth).toEqual({ left: 100, top: 60, width: 200, height: 190 });

    // Aspect-locked 4:3 east edge resize preserves 4:3 ratio
    const lockedEast = resizeCropFromHandle(start, "e", 40, 0, 500, 400, "4:3");
    expect(lockedEast.width).toBeCloseTo(240, 5);
    expect(lockedEast.height).toBeCloseTo(180, 5);

    // Aspect-locked 1:1 SE corner resize preserves 1:1 ratio
    const square = { left: 100, top: 100, width: 100, height: 100 };
    const lockedCorner = resizeCropFromHandle(square, "se", 60, 20, 500, 400, "1:1");
    expect(lockedCorner.width / lockedCorner.height).toBeCloseTo(1, 5);
    expect(lockedCorner.width).toBeGreaterThan(100);
  });

  it("magnetically snaps crop frame and image pan to center within threshold", async () => {
    const { snapCropToCenter, snapPanToCenter } = await import("../thumbnail-crop");

    const cropSnap = snapCropToCenter({ left: 103, top: 72, width: 200, height: 150 }, 400, 300, 6);
    expect(cropSnap.snappedX).toBe(true);
    expect(cropSnap.snappedY).toBe(true);
    expect(cropSnap.rect.left).toBe(100);
    expect(cropSnap.rect.top).toBe(75);

    const panSnap = snapPanToCenter({ zoom: 1, panX: -4, panY: 25 }, 6);
    expect(panSnap.snappedX).toBe(true);
    expect(panSnap.snappedY).toBe(false);
    expect(panSnap.transform).toEqual({ zoom: 1, panX: 0, panY: 25 });
  });

  it("computes WYSIWYG export mapping preserving zoomed-out breathing room and padding inset", async () => {
    const { computeFreeFrameExportMapping } = await import("../thumbnail-crop");

    // 0.5x zoomed-out centered image inside full 400x300 crop -> dest occupies center 50% of 800x600 output
    const zoomedOut = computeFreeFrameExportMapping(
      { left: 0, top: 0, width: 400, height: 300 },
      400,
      300,
      1200,
      900,
      { zoom: 0.5, panX: 0, panY: 0 },
      800,
      600,
      0
    );
    expect(zoomedOut).not.toBeNull();
    expect(zoomedOut?.outputWidth).toBe(800);
    expect(zoomedOut?.outputHeight).toBe(600);
    expect(zoomedOut?.destRect).toEqual({ left: 200, top: 150, width: 400, height: 300 });

    // 1x full frame with 32px padding inset
    const padded = computeFreeFrameExportMapping(
      { left: 0, top: 0, width: 400, height: 300 },
      400,
      300,
      1200,
      900,
      DEFAULT_IMAGE_TRANSFORM,
      800,
      600,
      32
    );
    expect(padded?.destRect).toEqual({ left: 32, top: 32, width: 736, height: 536 });
  });
});

