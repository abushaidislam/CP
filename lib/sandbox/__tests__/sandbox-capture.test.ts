import { describe, it, expect } from "bun:test";
import { compileSandboxHtml } from "../sandbox-compiler";

describe("Live Canvas Snapshot Capture Protocol (compileSandboxHtml)", () => {
  const sampleComponent = `
    import React from "react";
    export default function TestComponent() {
      return <div className="p-4 text-white">Hello World</div>;
    }
  `;
  const sampleDemo = `
    import React from "react";
    import TestComponent from "./component";
    export default function Demo() {
      return <TestComponent />;
    }
  `;

  it("should compile sandbox HTML cleanly without errors", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      ["react", "react-dom"]
    );

    expect(result.error).toBeNull();
    expect(result.html).toBeTruthy();
    expect(result.html).toContain("<!DOCTYPE html>");
  });

  it("should include CAPTURE_PREVIEW message listener in compiled script", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      []
    );

    expect(result.error).toBeNull();
    expect(result.html).toContain('event.data.type === "CAPTURE_PREVIEW"');
    expect(result.html).toContain("captureLivePreview(event.data.componentId)");
  });

  it("should include PREVIEW_CAPTURED parent notification in capture handler", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      []
    );

    expect(result.error).toBeNull();
    expect(result.html).toContain('type: "PREVIEW_CAPTURED"');
    expect(result.html).toContain("componentId: componentId");
    expect(result.html).toContain("dataUrl: finalDataUrl");
  });

  it("should include canvas capture check and foreignObject SVG capture logic", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      []
    );

    expect(result.error).toBeNull();
    // Check for canvas detection and toDataURL
    expect(result.html).toContain("innerCanvas.toDataURL");
    // Check for SVG foreignObject DOM capture
    expect(result.html).toContain("<foreignObject");
    expect(result.html).toContain("http://www.w3.org/2000/svg");
    expect(result.html).toContain("XMLSerializer().serializeToString");
    // Check for offscreen canvas / image or SVG fallback logic
    expect(result.html).toContain("captureLivePreview");
    expect(result.html).toContain("new Image()");
    expect(result.html).toContain("document.createElement(\"canvas\")");
    expect(result.html).toContain("500");
  });

  it("should preserve body background classes and wrap styles in CDATA", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      []
    );

    expect(result.error).toBeNull();
    // Body background and html classes combined
    expect(result.html).toContain("document.documentElement.className + \" \" + document.body.className");
    expect(result.html).toContain("document.body.style.cssText");
    // CDATA wrapper around style text
    expect(result.html).toContain("/* <![CDATA[ */");
    expect(result.html).toContain("/* ]]> */");
  });

  it("should clean up image handlers on timeout and notify error on failure", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      []
    );

    expect(result.error).toBeNull();
    // Timeout cleanup
    expect(result.html).toContain("img.onload = null;");
    expect(result.html).toContain("img.onerror = null;");
    // Error notification
    expect(result.html).toContain("dataUrl: null");
    expect(result.html).toContain("error:");
  });

  it("should maintain capture protocol when using different themes and background configs", () => {
    const lightResult = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      ".test { color: red; }",
      [],
      "light",
      "light"
    );

    expect(lightResult.error).toBeNull();
    expect(lightResult.html).toContain('event.data.type === "CAPTURE_PREVIEW"');
    expect(lightResult.html).toContain("captureLivePreview");

    const darkResult = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      [],
      "mesh",
      "dark"
    );

    expect(darkResult.error).toBeNull();
    expect(darkResult.html).toContain('event.data.type === "CAPTURE_PREVIEW"');
    expect(darkResult.html).toContain("captureLivePreview");
  });

  it("should register component aliases in importsMap and load demo via data URI directly", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      []
    );

    expect(result.error).toBeNull();
    // Verify importmap aliases
    expect(result.html).toContain('"./component": "data:text/javascript;charset=utf-8,');
    expect(result.html).toContain('"./component.tsx": "data:text/javascript;charset=utf-8,');
    expect(result.html).toContain('"@/components/component": "data:text/javascript;charset=utf-8,');

    // Verify bootstrap imports ./component first
    expect(result.html).toContain('await import("./component")');

    // Verify demo.tsx is loaded via data URI
    expect(result.html).toContain('data:text/javascript;charset=utf-8,');

    // Verify notifyParent RENDER_SUCCESS
    expect(result.html).toContain('notifyParent({ type: "RENDER_SUCCESS" })');
  });

  it("should emit SANDBOX_STAGE progressive hydration lifecycle events and return detectedDependencies", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      ["framer-motion", "lucide-react"]
    );

    expect(result.error).toBeNull();
    expect(result.detectedDependencies).toContain("framer-motion");
    expect(result.detectedDependencies).toContain("lucide-react");
    expect(result.html).toContain('type: "SANDBOX_STAGE"');
    expect(result.html).toContain('stage: "hydrating-deps"');
    expect(result.html).toContain('stage: "mounting"');
  });

  it("should generate syntactically valid Video Studio Auto-Pilot choreography script with properly escaped regexes", async () => {
    const { buildVideoStudioRuntimeScript } = await import("../video-choreography-runtime");
    const scriptCode = buildVideoStudioRuntimeScript();

    // Must parse as valid JavaScript without throwing any SyntaxError
    expect(() => new Function(scriptCode)).not.toThrow();

    // Must not contain raw ASCII backspace (\x08) from unescaped \b inside template literals
    expect(scriptCode.includes("\x08")).toBe(false);
    expect(scriptCode).toContain("VIDEO_STUDIO_START_AUTOPILOT");
    expect(scriptCode).toContain("VIDEO_STUDIO_CHOREOGRAPHY_COMPLETE");

    const videoResult = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      ["react", "react-dom"],
      "dark",
      "dark",
      { videoStudio: true }
    );
    expect(videoResult.error).toBeNull();
    expect(videoResult.html).toContain("initVideoStudioRuntime");
  });

  it("should patch HTMLCanvasElement.prototype.getContext only once and wrap fallback ComponentFromCode in an inner ErrorBoundary", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      ["react", "react-dom"]
    );

    expect(result.error).toBeNull();
    const origGetContextMatches = result.html.match(/var origGetContext = HTMLCanvasElement\.prototype\.getContext/g) || [];
    expect(origGetContextMatches.length).toBe(1);
    expect(result.html).toContain("__studioPatchedGetContext");
    expect(result.html).toContain("React.createElement(\n              ErrorBoundary,\n              null,");
  });

  it("should supersample live preview and DOM fallback captures at HiDPI (2x-3x) up to 3200px", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      ["react", "react-dom"]
    );

    expect(result.error).toBeNull();
    expect(result.html).toContain("function getCaptureScale(width)");
    expect(result.html).toContain("const targetScale = Math.min(3, Math.max(2, window.devicePixelRatio || 2));");
    expect(result.html).toContain("const maxOutW = 3200;");
    expect(result.html).toContain('ctx.imageSmoothingQuality = "high";');
    expect(result.html).toContain('width="\' + outWidth + \'" height="\' + outHeight + \'" viewBox="0 0 \' + width + \' \' + height + \'"');
    expect(result.html).toContain("offCanvas.width = outWidth;");
    expect(result.html).toContain("offCanvas.height = outHeight;");
    expect(result.html).toContain("const scale = getCaptureScale(width);");
  });

  it("should emit syntactically valid capture engine JavaScript with zero unescaped control chars", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      ["react", "react-dom"]
    );

    expect(result.error).toBeNull();
    const startIdx = result.html.indexOf("function getCaptureScale(width)");
    const endIdx = result.html.indexOf("function runSimulatedHover(totalDuration)");
    expect(startIdx).toBeGreaterThan(-1);
    expect(endIdx).toBeGreaterThan(startIdx);

    const captureEngineSource = result.html.slice(startIdx, endIdx);
    // Must not contain raw ASCII backspace (\x08) from unescaped \b inside template literals
    expect(captureEngineSource.includes("\x08")).toBe(false);
    // Must parse cleanly as real JavaScript
    expect(() => new Function(captureEngineSource)).not.toThrow();
  });

  it("should resolve live responsive @media queries and studio dark/light theme before HiDPI SVG scaling", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "@media (min-width: 768px) { .card { color: oklch(0.7 0.15 240); } }",
      ["react", "react-dom"],
      "dark",
      "dark"
    );

    expect(result.error).toBeNull();
    expect(result.html).toContain("function serializeCssRuleList(rules)");
    expect(result.html).toContain("window.matchMedia(cond).matches");
    expect(result.html).toContain('document.documentElement.classList.contains("dark")');
    expect(result.html).toContain("function rewriteRootSelectors(selectorText)");
    expect(result.html).toContain('data-canvas-bg="\' + canvasBgAttr');
    expect(result.html).toContain('data-fit-mode="\' + fitModeAttr');
    expect(result.html).toContain('clonedRoot.style.width = width + "px";');
    expect(result.html).toContain("const maxFrameHeight = Math.min(1600, Math.max(Math.round(vh), Math.round(width * 0.85)));");
  });

  it("should normalize modern CSS colors, snapshot CSS variables, and preserve lockstep DOM traversal & SVG fidelity", () => {
    const result = compileSandboxHtml(
      sampleComponent,
      sampleDemo,
      "",
      ["react", "react-dom"]
    );

    expect(result.error).toBeNull();
    // Modern color normalizer (oklch / oklab / color-mix -> rgb/rgba)
    expect(result.html).toContain("function createColorNormalizer()");
    expect(result.html).toContain("oklch|oklab|lch|lab|color-mix|light-dark|color");
    expect(result.html).toContain("let rootVarsCss = \"\";");
    expect(result.html).toContain("function escapeXmlAttr(str)");

    // Deferred removal to preserve 1-to-1 lockstep child indices during traversal
    expect(result.html).toContain("const nodesToRemove = [];");
    expect(result.html).toContain("while (liveQueue.length > 0 && visited < 4000)");
    expect(result.html).toContain("for (let i = 0; i < nodesToRemove.length; i++)");

    // Deep inline SVG fidelity & two-pass filter rasterization + SVG-aware fallback
    expect(result.html).toContain('cloneEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");');
    expect(result.html).toContain('cloneEl.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");');
    expect(result.html).toContain('cloneEl.setAttribute("stop-color", normStop);');
    expect(result.html).toContain('if (cs.fill.startsWith("url("))');
    expect(result.html).toContain("function bakeSvgElementForStandalone(liveSvg, colorNorm)");
    expect(result.html).toContain('const heavyFilters = clonedRoot.querySelectorAll("feTurbulence");');
    // Unresolved var() expressions should not be zeroed out into rgba(0,0,0,0)
    expect(result.html).toContain("cCtx.fillStyle = \"#010203\";");
    expect(result.html).toContain("const imgScale = Math.min(1, 800 / Math.max(natW, natH));");
    expect(result.html).toContain("function replaceCssUrlsWithData(val, urlMap)");
    expect(result.html).toContain("RESOLVE_CAPTURE_IMAGES");
    expect(result.html).toContain("CAPTURE_IMAGES_RESOLVED");
  });
});


