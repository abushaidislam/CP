import { mock, describe, it, expect } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";

mock.module(import.meta.resolve("@/components/ui/dialog"), () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div data-testid="dialog-root">{children}</div> : null,
  DialogContent: ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  DialogHeader: ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  DialogTitle: ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <h2 className={className}>{children}</h2>
  ),
  DialogDescription: ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <p className={className}>{children}</p>
  ),
  DialogFooter: ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));

mock.module(import.meta.resolve("@/components/ui/tooltip"), () => ({
  TooltipProvider: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  Tooltip: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  TooltipShortcut: ({ children }: { children?: React.ReactNode }) => <kbd>{children}</kbd>,
  AppTooltip: ({
    children,
    label,
    shortcut,
  }: {
    children?: React.ReactNode;
    label?: React.ReactNode;
    shortcut?: string;
  }) => (
    <>
      {children}
      {label ? <div>{label}{shortcut ? <kbd>{shortcut}</kbd> : null}</div> : null}
    </>
  ),
}));

const { ThumbnailSelectionDialog } = await import("../thumbnail-selection-dialog");

describe("ThumbnailSelectionDialog (Capture Studio)", () => {
  const sampleImage = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

  it("should not render Capture Studio content when closed", () => {
    const html = renderToString(
      <ThumbnailSelectionDialog
        image={sampleImage}
        open={false}
        onOpenChange={() => {}}
        onConfirm={() => {}}
      />
    );
    expect(html).not.toContain("Capture Studio");
  });

  it("should render polished Capture Studio layout with toolbar, live canvas, export preview settings, and footer actions", () => {
    const html = renderToString(
      <ThumbnailSelectionDialog
        image={sampleImage}
        fileNameBase="number-wheel-switch"
        open={true}
        onOpenChange={() => {}}
        onConfirm={() => {}}
      />
    );

    // Header
    expect(html).toContain("Capture Studio");
    expect(html).toContain("Drag frame to crop");

    // Streamlined single-row toolbar (unified Crop + Position without mode toggle)
    expect(html).toContain("4:3 Card");
    expect(html).toContain("16:9 Wide");
    expect(html).toContain("1:1 Square");
    expect(html).toContain("Free");
    expect(html).toContain("Center");
    expect(html).toContain("Reset frame");
    expect(html).not.toContain(">Position<");

    // Live Canvas + Floating Zoom controls & interaction hint
    expect(html).toContain("LIVE CANVAS");
    expect(html).toContain("100%");
    expect(html).toContain('aria-label="Zoom out"');
    expect(html).toContain('aria-label="Zoom in"');
    expect(html).toContain('aria-label="Fit full preview"');
    expect(html).toContain("Inside: move crop");
    expect(html).toContain("pan image");

    // Right Sidebar Export Preview & Controls
    expect(html).toContain("EXPORT PREVIEW");
    expect(html).toContain("Format");
    expect(html).toContain("Dimensions");
    expect(html).toContain("Scale");
    expect(html).toContain("Padding");
    expect(html).toContain("Background");
    expect(html).toContain("Aspect ratio is preserved on export.");

    // Footer actions
    expect(html).toContain("Copy image");
    expect(html).toContain("Download PNG");
    expect(html).toContain("Cancel");
    expect(html).toContain("Save thumbnail");
  });
});
