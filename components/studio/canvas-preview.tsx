"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { ToastCode, ToastDashed } from "@/lib/toast-format";
import { useShallow } from "zustand/react/shallow";
import {
  useStudioStore,
  StudioViewport,
  CanvasBackground,
  PreviewTheme,
} from "@/lib/store/studio-store";
import {
  compileSandboxHtml,
  type PreviewFitMode,
} from "@/lib/sandbox/sandbox-compiler";
import {
  isTrustedSandboxEventOrigin,
  parseSandboxInboundMessage,
} from "@/lib/sandbox/sandbox-security";
import {
  parseDemoControls,
  bakeSettingsIntoDemoCode,
  scaffoldSettingsDemo,
  type DemoControlValue,
} from "@/lib/sandbox/demo-controls";
import { DemoControlsPanel } from "./demo-controls-panel";
import { CanvasToolbar } from "./canvas/canvas-toolbar";
import { SandboxHydrationOverlay } from "./canvas/sandbox-hydration-overlay";
import { ThumbnailSelectionDialog } from "./thumbnail-selection-dialog";
import { cn } from "@/lib/utils";

const VideoStudioWorkspace = dynamic(
  () =>
    import("./video/video-studio-workspace").then(
      (mod) => mod.VideoStudioWorkspace
    ),
  { ssr: false }
);

interface CanvasPreviewProps {
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
}

export type SandboxHydrationStage =
  | "compiling"
  | "hydrating-deps"
  | "mounting"
  | "ready"
  | "error";

export type SandboxHydrationMode = "cold" | "warm";

export function CanvasPreview({ iframeRef }: CanvasPreviewProps) {
  const {
    files,
    viewport,
    canvasBg,
    previewTheme,
    zoom,
    dependencies,
    setViewport,
    setCanvasBg,
    setPreviewTheme,
    setZoom,
    setCompilerState,
    addTerminalLog,
    currentTemplateId,
    userComponents,
    activeVariantByTemplate,
    updateFile,
    updateComponentPreview,
    isRecordingModalOpen,
    setRecordingModalOpen,
  } = useStudioStore(
    useShallow((s) => ({
      files: s.files,
      viewport: s.viewport,
      canvasBg: s.canvasBg,
      previewTheme: s.previewTheme,
      zoom: s.zoom,
      dependencies: s.dependencies,
      setViewport: s.setViewport,
      setCanvasBg: s.setCanvasBg,
      setPreviewTheme: s.setPreviewTheme,
      setZoom: s.setZoom,
      setCompilerState: s.setCompilerState,
      addTerminalLog: s.addTerminalLog,
      currentTemplateId: s.currentTemplateId,
      userComponents: s.userComponents,
      activeVariantByTemplate: s.activeVariantByTemplate,
      updateFile: s.updateFile,
      updateComponentPreview: s.updateComponentPreview,
      isRecordingModalOpen: s.isRecordingModalOpen,
      setRecordingModalOpen: s.setRecordingModalOpen,
    }))
  );

  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [hasAutoOpenedControls, setHasAutoOpenedControls] = useState<string | null>(null);
  const [controlOverrides, setControlOverrides] = useState<Record<string, DemoControlValue>>({});
  const [fitMode, setFitMode] = useState<PreviewFitMode>("normal");
  const controlOverridesRef = useRef<Record<string, DemoControlValue>>({});
  controlOverridesRef.current = controlOverrides;
  const canvasBgRef = useRef<CanvasBackground>(canvasBg);
  canvasBgRef.current = canvasBg;
  const previewThemeRef = useRef<PreviewTheme>(previewTheme);
  previewThemeRef.current = previewTheme;
  const fitModeRef = useRef<PreviewFitMode>(fitMode);
  fitModeRef.current = fitMode;

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSimulatingHover, setIsSimulatingHover] = useState(false);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [draggedWidth, setDraggedWidth] = useState<number | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [isSandboxLoading, setIsSandboxLoading] = useState(true);
  const [hydrationStage, setHydrationStage] =
    useState<SandboxHydrationStage>("compiling");
  const [hydrationMode, setHydrationMode] =
    useState<SandboxHydrationMode>("cold");
  const [isHydrationSlow, setIsHydrationSlow] = useState(false);
  const [runtimePackages, setRuntimePackages] = useState<string[]>([]);
  // Tracks which coldSignature has actually completed its initial mount (RENDER_SUCCESS)
  const renderedColdSignatureRef = useRef<string>("");
  const coldSignatureRef = useRef<string>("");

  // Instant Snapshot Capture States
  const [isCapturingSnapshot, setIsCapturingSnapshot] = useState(false);
  const [captureSuccess, setCaptureSuccess] = useState(false);
  const [pendingThumbnail, setPendingThumbnail] = useState<{ id: string; image: string } | null>(null);
  const pendingThumbnailRef = useRef<{ id: string; image: string } | null>(null);
  const pendingCaptureActionRef = useRef<
    "thumbnail" | "both" | "download" | "copy" | null
  >(null);
  const captureTimeoutRef = useRef<NodeJS.Timeout | number | null>(null);
  const captureSuccessTimeoutRef = useRef<NodeJS.Timeout | number | null>(null);
  const visibilityWaitRafRef = useRef<number | null>(null);
  const compilerErrorRef = useRef<string | null>(null);

  const activeVariantId =
    activeVariantByTemplate?.[currentTemplateId] || "default";

  // Debounce files (200ms) during active typing, but flush immediately on component/variant switch or initial hydration
  const [debouncedFiles, setDebouncedFiles] = useState(files);
  const debouncedFilesRef = useRef(debouncedFiles);
  debouncedFilesRef.current = debouncedFiles;
  const lastDebounceScopeRef = useRef(`${currentTemplateId}::${activeVariantId}`);
  useEffect(() => {
    const scope = `${currentTemplateId}::${activeVariantId}`;
    const scopeChanged = lastDebounceScopeRef.current !== scope;
    const hydratedFromEmpty =
      !debouncedFilesRef.current["component.tsx"]?.trim() &&
      Boolean(files["component.tsx"]?.trim());

    if (scopeChanged || hydratedFromEmpty) {
      lastDebounceScopeRef.current = scope;
      setDebouncedFiles(files);
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedFiles(files);
    }, 200);
    return () => clearTimeout(timer);
  }, [files, currentTemplateId, activeVariantId]);

  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const isResizingRef = useRef(false);

  const handleSelectViewport = (vp: StudioViewport) => {
    setDraggedWidth(null);
    setViewport(vp);
  };

  const handleThemeChange = (nextTheme: PreviewTheme) => {
    setPreviewTheme(nextTheme);

    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: "SET_PREVIEW_THEME",
          theme: nextTheme,
        },
        "*"
      );
    }
  };

  const handleReloadSandbox = () => {
    setIsReloading(true);
    setReloadKey((k) => k + 1);
    setTimeout(() => setIsReloading(false), 500);
  };

  const clearCaptureTimers = useCallback(() => {
    if (captureTimeoutRef.current) {
      clearTimeout(captureTimeoutRef.current);
      captureTimeoutRef.current = null;
    }
    if (visibilityWaitRafRef.current !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(visibilityWaitRafRef.current);
      visibilityWaitRafRef.current = null;
    }
  }, []);

  const failCapture = useCallback(
    (targetId: string, message: string) => {
      clearCaptureTimers();
      setIsCapturingSnapshot(false);
      pendingCaptureActionRef.current = null;
      toast.error(message, { duration: 3000 });
      window.dispatchEvent(
        new CustomEvent("studio:preview-captured", {
          detail: {
            componentId: targetId,
            dataUrl: null,
            error: message,
          },
        })
      );
    },
    [clearCaptureTimers]
  );

  const dispatchCaptureToIframe = useCallback(
    (
      targetId: string,
      action: "thumbnail" | "both" | "download" | "copy" = "thumbnail"
    ) => {
      if (compilerErrorRef.current) {
        failCapture(targetId, "Fix preview compiler/runtime errors before capturing.");
        return;
      }

      const contentWindow = iframeRef.current?.contentWindow;
      if (!contentWindow) {
        failCapture(targetId, "Preview sandbox is not ready yet.");
        return;
      }

      pendingCaptureActionRef.current = action;
      setIsCapturingSnapshot(true);
      setCaptureSuccess(false);
      clearCaptureTimers();

      captureTimeoutRef.current = setTimeout(() => {
        failCapture(
          targetId,
          "Thumbnail capture timed out. Try reloading the preview and capturing again."
        );
      }, 10000);

      const iframeEl = iframeRef.current as
        | (HTMLIFrameElement & { getBoundingClientRect?: () => DOMRect })
        | null;

      // If transitioning out of hidden editor-only/mobile tab, wait briefly for non-zero layout box
      if (iframeEl && typeof iframeEl.getBoundingClientRect === "function") {
        const rect = iframeEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
          let attempts = 0;
          const waitForLayout = () => {
            attempts++;
            const curEl = iframeRef.current;
            const curWin = curEl?.contentWindow;
            const curRect = curEl?.getBoundingClientRect?.();
            if (curWin && curRect && curRect.width > 0 && curRect.height > 0) {
              visibilityWaitRafRef.current = null;
              curWin.postMessage(
                { type: "CAPTURE_PREVIEW", componentId: targetId },
                "*"
              );
              return;
            }
            if (attempts < 30 && typeof requestAnimationFrame === "function") {
              visibilityWaitRafRef.current = requestAnimationFrame(waitForLayout);
            } else {
              failCapture(targetId, "Preview canvas is hidden or collapsed.");
            }
          };
          if (typeof requestAnimationFrame === "function") {
            visibilityWaitRafRef.current = requestAnimationFrame(waitForLayout);
            return;
          }
        }
      }

      contentWindow.postMessage(
        {
          type: "CAPTURE_PREVIEW",
          componentId: targetId,
        },
        "*"
      );
    },
    [iframeRef, clearCaptureTimers, failCapture]
  );

  const handleCaptureSnapshot = (
    action: "thumbnail" | "both" | "download" | "copy" = "thumbnail"
  ) => {
    dispatchCaptureToIframe(currentTemplateId, action);
  };

  const activeDemoSource = debouncedFiles["default.tsx"] || debouncedFiles["demo.tsx"] || "";

  const parsedDemoControls = useMemo(() => {
    return parseDemoControls(activeDemoSource, debouncedFiles["component.tsx"]);
  }, [activeDemoSource, debouncedFiles]);

  // Reset overrides when switching to a different component template or variant
  useEffect(() => {
    setControlOverrides({});
    controlOverridesRef.current = {};
  }, [currentTemplateId, activeVariantId]);

  // Prune any override keys that no longer exist in settings
  useEffect(() => {
    setControlOverrides((prev) => {
      const validKeys = new Set(parsedDemoControls.controls.map((c) => c.key));
      let changed = false;
      const next: Record<string, DemoControlValue> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (validKeys.has(k)) {
          next[k] = v;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [parsedDemoControls]);

  // Auto-open native controls only when the preview pane itself is wide enough (>= 720px)
  useEffect(() => {
    if (
      parsedDemoControls.status === "active" &&
      parsedDemoControls.controls.length > 0 &&
      hasAutoOpenedControls !== currentTemplateId
    ) {
      setHasAutoOpenedControls(currentTemplateId);
      const paneWidth = containerRef.current?.getBoundingClientRect().width ?? 0;
      if (paneWidth >= 720) {
        setIsControlsOpen(true);
      } else {
        setIsControlsOpen(false);
      }
    }
  }, [
    parsedDemoControls.status,
    parsedDemoControls.controls.length,
    currentTemplateId,
    hasAutoOpenedControls,
  ]);

  const effectiveControlValues = useMemo(() => {
    return {
      ...parsedDemoControls.defaultValues,
      ...controlOverrides,
    };
  }, [parsedDemoControls.defaultValues, controlOverrides]);

  const modifiedControlKeys = useMemo(() => {
    return Object.keys(controlOverrides).filter((k) => {
      const defVal = parsedDemoControls.defaultValues[k];
      const curVal = controlOverrides[k];
      return JSON.stringify(defVal) !== JSON.stringify(curVal);
    });
  }, [controlOverrides, parsedDemoControls.defaultValues]);

  const pushDemoPropsToIframe = useCallback(
    (nextOverrides: Record<string, DemoControlValue>) => {
      if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          {
            type: "SET_DEMO_PROPS",
            props: nextOverrides,
          },
          "*"
        );
      }
    },
    [iframeRef]
  );

  const handleControlChange = (key: string, value: DemoControlValue) => {
    setControlOverrides((prev) => {
      const defVal = parsedDemoControls.defaultValues[key];
      const next = { ...prev };
      if (JSON.stringify(defVal) === JSON.stringify(value)) {
        delete next[key];
      } else {
        next[key] = value;
      }
      controlOverridesRef.current = next;
      pushDemoPropsToIframe(next);
      return next;
    });
  };

  const handleResetControlKey = (key: string) => {
    setControlOverrides((prev) => {
      const next = { ...prev };
      delete next[key];
      controlOverridesRef.current = next;
      pushDemoPropsToIframe(next);
      return next;
    });
  };

  const handleResetAllControls = () => {
    setControlOverrides({});
    controlOverridesRef.current = {};
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "RESET_DEMO_PROPS" },
        "*"
      );
    }
  };

  const showQuickToast = useCallback(
    (
      msg: React.ReactNode,
      options?: {
        variant?: "success" | "info";
        markCaptureSuccess?: boolean;
        durationMs?: number;
      }
    ) => {
      const duration = options?.durationMs ?? 2400;
      if (options?.variant === "info") {
        toast.info(msg, { duration });
      } else {
        toast.success(msg, { duration });
      }
      if (options?.markCaptureSuccess) {
        setCaptureSuccess(true);
        if (captureSuccessTimeoutRef.current) {
          clearTimeout(captureSuccessTimeoutRef.current);
        }
        captureSuccessTimeoutRef.current = setTimeout(() => {
          setCaptureSuccess(false);
        }, duration);
      }
    },
    []
  );

  const handleCopyBakedDemoCode = () => {
    const rawDemo = files["default.tsx"] || files["demo.tsx"] || "";
    const baked = bakeSettingsIntoDemoCode(rawDemo, controlOverrides);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(baked).catch(() => {});
    }
    showQuickToast(
      modifiedControlKeys.length > 0 ? (
        <>
          Copied <ToastCode>default.tsx</ToastCode> with{" "}
          <ToastDashed>
            {modifiedControlKeys.length} tuned control
            {modifiedControlKeys.length > 1 ? "s" : ""}
          </ToastDashed>
          .
        </>
      ) : (
        <>
          Copied <ToastCode>default.tsx</ToastCode> code.
        </>
      )
    );
  };

  const handleApplyBakedToEditor = () => {
    if (modifiedControlKeys.length === 0) return;
    const rawDemo = files["default.tsx"] || files["demo.tsx"] || "";
    const baked = bakeSettingsIntoDemoCode(rawDemo, controlOverrides);
    updateFile("default.tsx", baked);
    setControlOverrides({});
    controlOverridesRef.current = {};
    showQuickToast(
      <>
        Tuned controls baked into <ToastCode>default.tsx</ToastCode>.
      </>
    );
  };

  const handleScaffoldControls = () => {
    const scaffolded = scaffoldSettingsDemo(
      files["component.tsx"] || "",
      files["default.tsx"] || files["demo.tsx"] || ""
    );
    updateFile("default.tsx", scaffolded);
    setControlOverrides({});
    controlOverridesRef.current = {};
    showQuickToast(
      <>
        Scaffolded <ToastCode>21st.dev</ToastCode> settings controls in{" "}
        <ToastCode>default.tsx</ToastCode>.
      </>
    );
  };

  const handleFitModeChange = (nextFit: PreviewFitMode) => {
    setFitMode(nextFit);
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: "SET_FIT_MODE",
          fitMode: nextFit,
        },
        "*"
      );
    }
  };

  const { html, error, detectedDependencies } = useMemo(() => {
    return compileSandboxHtml(
      debouncedFiles["component.tsx"],
      activeDemoSource,
      debouncedFiles["index.css"],
      dependencies,
      canvasBgRef.current,
      previewThemeRef.current,
      {
        fitMode: fitModeRef.current,
      }
    );
  }, [debouncedFiles, activeDemoSource, dependencies]);
  compilerErrorRef.current = error;

  // Keep live iframe theme, background & fit mode synchronized via instant postMessage without reloading srcDoc
  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "SET_PREVIEW_THEME", theme: previewTheme },
        "*"
      );
    }
  }, [previewTheme, iframeRef]);

  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "SET_CANVAS_BG", canvasBg },
        "*"
      );
    }
  }, [canvasBg, iframeRef]);

  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "SET_FIT_MODE", fitMode },
        "*"
      );
    }
  }, [fitMode, iframeRef]);

  const coldSignature = useMemo(() => {
    const depKey = (detectedDependencies || dependencies)
      .slice()
      .sort()
      .join(",");
    return `${currentTemplateId}::${activeVariantId}::${reloadKey}::${depKey}`;
  }, [
    currentTemplateId,
    activeVariantId,
    reloadKey,
    detectedDependencies,
    dependencies,
  ]);
  coldSignatureRef.current = coldSignature;

  const activeHydrationPackages = useMemo(() => {
    const base = ["react@19", "react-dom@19"];
    const extra = (
      runtimePackages.length > 0
        ? runtimePackages
        : detectedDependencies || dependencies
    ).filter(
      (pkg) =>
        pkg &&
        pkg !== "react" &&
        pkg !== "react-dom" &&
        pkg !== "react/jsx-runtime"
    );
    return Array.from(new Set([...base, ...extra])).slice(0, 6);
  }, [runtimePackages, detectedDependencies, dependencies]);

  useEffect(() => {
    if (error) {
      setHydrationStage("error");
      setIsSandboxLoading(false);
      setIsHydrationSlow(false);
      return;
    }

    // Stay in cold hydration mode until this coldSignature has completed at least one RENDER_SUCCESS
    const isColdStart = renderedColdSignatureRef.current !== coldSignature;

    setIsSandboxLoading(true);
    setIsHydrationSlow(false);

    if (isColdStart) {
      setHydrationMode("cold");
      setHydrationStage("compiling");
      setRuntimePackages([]);

      const slowTimer = setTimeout(() => {
        setIsHydrationSlow(true);
      }, 4500);

      return () => {
        clearTimeout(slowTimer);
      };
    } else {
      setHydrationMode("warm");
      setHydrationStage("hydrating-deps");
    }
  }, [html, reloadKey, coldSignature, error]);

  useEffect(() => {
    if (error) {
      setCompilerState(false, error);
    } else {
      setCompilerState(false, null);
    }
  }, [error, setCompilerState]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const winOrigin =
        typeof window !== "undefined" ? window.location?.origin : undefined;
      if (!isTrustedSandboxEventOrigin(event.origin, winOrigin)) {
        return;
      }
      const msg = parseSandboxInboundMessage(event.data);
      if (!msg) {
        return;
      }
      if (msg.type === "TRIGGER_SIMULATED_HOVER") {
        setIsSimulatingHover(true);
        setTimeout(() => setIsSimulatingHover(false), msg.durationMs || 4000);
      }
      if (msg.type === "SANDBOX_STAGE") {
        setHydrationStage(msg.stage);
        if (Array.isArray(msg.packages) && msg.packages.length > 0) {
          setRuntimePackages(msg.packages);
        }
      }
      if (msg.type === "RENDER_SUCCESS") {
        if (debouncedFilesRef.current["component.tsx"]?.trim()) {
          renderedColdSignatureRef.current = coldSignatureRef.current;
        }
        setHydrationStage("ready");
        setIsSandboxLoading(false);
        setIsHydrationSlow(false);
        if (iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            { type: "SET_PREVIEW_THEME", theme: previewThemeRef.current },
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            { type: "SET_CANVAS_BG", canvasBg: canvasBgRef.current },
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            { type: "SET_FIT_MODE", fitMode: fitModeRef.current },
            "*"
          );
        }
        if (Object.keys(controlOverridesRef.current).length > 0) {
          pushDemoPropsToIframe(controlOverridesRef.current);
        }
      }
      if (msg.type === "RUNTIME_ERROR") {
        setHydrationStage("error");
        setIsSandboxLoading(false);
        setIsHydrationSlow(false);
        setCompilerState(false, msg.message);
      }
      if (msg.type === "SANDBOX_CONSOLE") {
        addTerminalLog({
          type: msg.level,
          message: msg.message,
        });
      }
      if (msg.type === "PREVIEW_CAPTURED") {
        clearCaptureTimers();
        setIsCapturingSnapshot(false);

        if (msg.dataUrl) {
          const dataUrl = msg.dataUrl;
          const targetId = msg.componentId || currentTemplateId;
          const requestedAction =
            pendingCaptureActionRef.current || "thumbnail";
          pendingCaptureActionRef.current = null;

          if (requestedAction === "thumbnail") {
            const staged = { id: targetId, image: dataUrl };
            pendingThumbnailRef.current = staged;
            setPendingThumbnail(staged);
            showQuickToast(
              <>
                Select the <ToastDashed>crop area</ToastDashed> for your thumbnail.
              </>,
              {
                variant: "info",
                durationMs: 2600,
              }
            );
            window.dispatchEvent(
              new CustomEvent("studio:preview-captured", {
                detail: {
                  componentId: targetId,
                  dataUrl: null,
                  pendingSelection: true,
                },
              })
            );
            return;
          }

          updateComponentPreview(targetId, dataUrl);

          if (requestedAction === "both" || requestedAction === "download") {
            try {
              const downloadAnchor = document.createElement("a");
              downloadAnchor.href = dataUrl;
              downloadAnchor.download = `${
                msg.componentId || currentTemplateId || "component"
              }-preview.png`;
              document.body.appendChild(downloadAnchor);
              downloadAnchor.click();
              document.body.removeChild(downloadAnchor);
            } catch {
              // Ignore download trigger errors in restricted contexts
            }
          }

          if (requestedAction === "both" || requestedAction === "copy") {
            if (typeof window !== "undefined" && navigator.clipboard) {
              fetch(dataUrl)
                .then((res) => res.blob())
                .then((blob) => {
                  if (window.ClipboardItem && navigator.clipboard.write) {
                    const item = new ClipboardItem({ "image/png": blob });
                    navigator.clipboard.write([item]).catch(() => {
                      navigator.clipboard.writeText(dataUrl);
                    });
                  } else {
                    navigator.clipboard.writeText(dataUrl);
                  }
                })
                .catch(() => {
                  navigator.clipboard.writeText(dataUrl);
                });
            }
          }

          const message =
            requestedAction === "both" ? (
              <>
                Snapshot <ToastCode>PNG</ToastCode> downloaded &amp; copied.
              </>
            ) : requestedAction === "download" ? (
              <>
                Snapshot <ToastCode>PNG</ToastCode> downloaded.
              </>
            ) : (
              <>Snapshot copied to clipboard.</>
            );
          showQuickToast(message, {
            markCaptureSuccess: true,
            durationMs: 2600,
          });
        } else {
          pendingCaptureActionRef.current = null;
          toast.error(
            msg.error || "Could not capture component preview. Try reloading the sandbox.",
            { duration: 3000 }
          );
        }

        window.dispatchEvent(
          new CustomEvent("studio:preview-captured", { detail: msg })
        );
      }
      if (msg.type === "RESOLVE_CAPTURE_IMAGES") {
        const { requestId, urls } = msg;
        void (async () => {
          const resolved: Record<string, string> = {};
          const sameOriginUrls: string[] = [];
          const externalUrls: string[] = [];
          const externalToRaw = new Map<string, string[]>();

          for (const raw of urls) {
            if (!raw || raw.startsWith("data:") || raw.startsWith("blob:")) continue;
            if (raw.startsWith("/") && !raw.startsWith("//")) {
              sameOriginUrls.push(raw);
            } else {
              const normalized =
                raw.startsWith("//") && typeof window !== "undefined"
                  ? `${window.location.protocol}${raw}`
                  : raw;
              if (/^https?:\/\//i.test(normalized)) {
                if (!externalToRaw.has(normalized)) {
                  externalToRaw.set(normalized, []);
                  externalUrls.push(normalized);
                }
                externalToRaw.get(normalized)!.push(raw);
              }
            }
          }

          await Promise.all(
            sameOriginUrls.map(async (relUrl) => {
              try {
                const res = await fetch(relUrl, { credentials: "same-origin" });
                if (!res.ok) return;
                const blob = await res.blob();
                if (!blob.type.startsWith("image/") || blob.size > 4 * 1024 * 1024) {
                  return;
                }
                const dataUrl = await new Promise<string | null>((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () =>
                    resolve(typeof reader.result === "string" ? reader.result : null);
                  reader.onerror = () => resolve(null);
                  reader.readAsDataURL(blob);
                });
                if (dataUrl) resolved[relUrl] = dataUrl;
              } catch {
                // Ignore failed same-origin fetch
              }
            })
          );

          if (externalUrls.length > 0) {
            try {
              const res = await fetch("/api/preview-image-proxy", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ urls: externalUrls.slice(0, 20) }),
              });
              if (res.ok) {
                const json = (await res.json()) as {
                  resolved?: Record<string, string>;
                };
                if (json.resolved) {
                  for (const [normUrl, dataUrl] of Object.entries(json.resolved)) {
                    for (const origUrl of externalToRaw.get(normUrl) || [normUrl]) {
                      resolved[origUrl] = dataUrl;
                    }
                  }
                }
              }
            } catch {
              // Ignore proxy failure; sandbox handles fallback cleanly
            }
          }

          iframeRef.current?.contentWindow?.postMessage(
            {
              type: "CAPTURE_IMAGES_RESOLVED",
              requestId,
              resolved,
            },
            "*"
          );
        })();
      }
      if (msg.type === "COMMAND_RESULT") {
        if (msg.success) {
          addTerminalLog({
            type: "result",
            message: msg.result || "",
          });
        } else {
          addTerminalLog({
            type: "error",
            message: `Error: ${msg.error || "Unknown error"}`,
          });
        }
      }
    }
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      if (captureSuccessTimeoutRef.current) clearTimeout(captureSuccessTimeoutRef.current);
      clearCaptureTimers();
    };
  }, [
    iframeRef,
    setCompilerState,
    addTerminalLog,
    updateComponentPreview,
    currentTemplateId,
    pushDemoPropsToIframe,
    showQuickToast,
    clearCaptureTimers,
  ]);

  useEffect(() => {
    const handleRequestCapture = (e: Event) => {
      const customEvent = e as CustomEvent<{ componentId?: string }>;
      const targetId = customEvent.detail?.componentId || currentTemplateId;
      dispatchCaptureToIframe(targetId, "thumbnail");
    };
    window.addEventListener("studio:request-preview-capture", handleRequestCapture);
    return () => {
      window.removeEventListener(
        "studio:request-preview-capture",
        handleRequestCapture
      );
    };
  }, [currentTemplateId, dispatchCaptureToIframe]);

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    isResizingRef.current = true;
    setIsResizing(true);
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isResizingRef.current || !cardRef.current || !containerRef.current)
        return;
      const cardRect = cardRef.current.getBoundingClientRect();
      const newWidth = Math.max(320, Math.min(1600, e.clientX - cardRect.left));
      setDraggedWidth(Math.round(newWidth));
    };

    const stopResizing = () => {
      if (isResizingRef.current) {
        isResizingRef.current = false;
        setIsResizing(false);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResizing);
    window.addEventListener("pointercancel", stopResizing);
    window.addEventListener("blur", stopResizing);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResizing);
      window.removeEventListener("pointercancel", stopResizing);
      window.removeEventListener("blur", stopResizing);
    };
  }, []);

  const getComputedWidth = () => {
    if (draggedWidth !== null) return `${draggedWidth}px`;
    switch (viewport) {
      case "mobile":
        return "375px";
      case "tablet":
        return "768px";
      case "desktop":
        return "1200px";
      case "responsive":
      default:
        return "100%";
    }
  };

  const getCanvasBackgroundClass = (
    bg: CanvasBackground,
    theme: PreviewTheme = previewTheme
  ) => {
    const isDark = theme === "dark";
    switch (bg) {
      case "mesh":
        return isDark ? "vercel-mesh-gradient-dark" : "vercel-mesh-gradient";
      case "grid":
        return isDark ? "canvas-grid-dark" : "canvas-grid-light";
      case "light":
        return isDark ? "bg-muted" : "bg-muted/60";
      case "black":
        return isDark ? "bg-background" : "bg-muted";
      case "dark":
      default:
        return isDark ? "bg-background/95" : "bg-muted/80";
    }
  };

  const triggerTestSimulation = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      setIsSimulatingHover(true);
      iframeRef.current.contentWindow.postMessage(
        {
          type: "TRIGGER_SIMULATED_HOVER",
          durationMs: 4000,
        },
        "*"
      );
      setTimeout(() => setIsSimulatingHover(false), 4200);
    }
  };

  const isFluidResponsive = viewport === "responsive" && draggedWidth === null;
  const currentPreviewImage = userComponents?.[currentTemplateId]?.previewImage;

  return (
    <div
      ref={containerRef}
      className={`@container flex h-full w-full min-w-0 flex-col overflow-hidden bg-background ${
        isFullscreen ? "fixed inset-0 z-50" : "relative"
      }`}
    >
      {/* Top Toolbar: Pure Icon-Only Instrument Strip */}
      <CanvasToolbar
        viewport={viewport}
        isFluidResponsive={isFluidResponsive}
        draggedWidth={draggedWidth}
        computedWidth={getComputedWidth()}
        onSelectViewport={handleSelectViewport}
        isSimulatingHover={isSimulatingHover}
        isSandboxLoading={isSandboxLoading}
        error={error}
        hydrationMode={hydrationMode}
        isControlsOpen={isControlsOpen && !isRecordingModalOpen}
        onToggleControls={() => {
          if (isRecordingModalOpen) {
            setRecordingModalOpen(false);
            setIsControlsOpen(true);
            return;
          }
          setIsControlsOpen((prev) => !prev);
        }}
        parsedDemoControls={parsedDemoControls}
        modifiedControlKeysCount={modifiedControlKeys.length}
        onTriggerTestSimulation={triggerTestSimulation}
        previewTheme={previewTheme}
        onThemeChange={handleThemeChange}
        canvasBg={canvasBg}
        onCanvasBgChange={setCanvasBg}
        isReloading={isReloading}
        onReload={handleReloadSandbox}
        isCapturingSnapshot={isCapturingSnapshot}
        captureSuccess={captureSuccess}
        currentPreviewImage={currentPreviewImage}
        onCaptureSnapshot={handleCaptureSnapshot}
        isRecordingOpen={isRecordingModalOpen}
        onOpenRecordingModal={() => {
          const next = !isRecordingModalOpen;
          if (next) {
            setIsControlsOpen(false);
          }
          setRecordingModalOpen(next);
        }}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
        zoom={zoom}
        onZoomChange={setZoom}
        fitMode={fitMode}
        onFitModeChange={handleFitModeChange}
      />

      {/* Main Canvas Stage + Docked Side Panel (Component Controls OR Video Capture) */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {isRecordingModalOpen ? (
          <VideoStudioWorkspace
            backdropClassName={getCanvasBackgroundClass(canvasBg, previewTheme)}
            reloadTrigger={reloadKey}
            onClose={() => setRecordingModalOpen(false)}
          />
        ) : (
          <>
            <ThumbnailSelectionDialog
              image={pendingThumbnail?.image || null}
              fileNameBase={(() => {
                const targetId = pendingThumbnail?.id || currentTemplateId;
                const comp = targetId ? userComponents?.[targetId] : undefined;
                const sluggedName = comp?.name
                  ?.toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "");
                return comp?.repoSlug || sluggedName || targetId || "component";
              })()}
              open={Boolean(pendingThumbnail)}
              onOpenChange={(open) => {
                if (!open) {
                  const cancelled = pendingThumbnailRef.current;
                  pendingThumbnailRef.current = null;
                  setPendingThumbnail(null);
                  if (cancelled) {
                    window.dispatchEvent(
                      new CustomEvent("studio:preview-captured", {
                        detail: {
                          componentId: cancelled.id,
                          dataUrl: null,
                          cancelled: true,
                        },
                      })
                    );
                  }
                }
              }}
              onConfirm={(croppedImage) => {
                const active = pendingThumbnailRef.current || pendingThumbnail;
                pendingThumbnailRef.current = null;
                setPendingThumbnail(null);
                if (!active) return;
                updateComponentPreview(active.id, croppedImage);
                showQuickToast(
                  <>
                    Thumbnail saved. <ToastDashed mono>PUSH</ToastDashed> to publish it with the component.
                  </>,
                  { markCaptureSuccess: true, durationMs: 3000 }
                );
                window.dispatchEvent(
                  new CustomEvent("studio:preview-captured", {
                    detail: {
                      componentId: active.id,
                      dataUrl: croppedImage,
                    },
                  })
                );
              }}
            />
            <div
              className={`flex-1 min-w-0 relative overflow-auto p-4 md:p-6 flex items-center justify-center transition-colors duration-250 ease-smooth-out ${getCanvasBackgroundClass(
                canvasBg,
                previewTheme
              )}`}
            >
              {isResizing && (
                <div className="fixed inset-0 z-50 cursor-ew-resize select-none bg-transparent" />
              )}

              {/* Sharp Architectural Canvas Card */}
              <div
                ref={cardRef}
                style={{
                  width: getComputedWidth(),
                  maxWidth: isFluidResponsive ? "100%" : "none",
                  height: "100%",
                  maxHeight: "100%",
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: "center center",
                }}
                className={cn(
                  "relative rounded-lg border border-border shadow-none overflow-hidden flex flex-col",
                  previewTheme === "dark" ? "dark bg-background" : "bg-background",
                  isFluidResponsive ? "w-full" : "",
                  draggedWidth !== null
                    ? "transition-none"
                    : "transition-[width,transform] duration-250 ease-smooth-out"
                )}
              >
                <div
                  className={cn(
                    "relative flex-1 w-full h-full overflow-hidden transition-colors duration-250 ease-smooth-out",
                    previewTheme === "dark" ? "dark bg-background" : "bg-background"
                  )}
                >
                  {/* Warm Update Non-Blocking Top Progress Strip */}
                  {isSandboxLoading && !error && hydrationMode === "warm" && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 right-0 z-20 h-0.5 bg-muted/30 overflow-hidden"
                    >
                      <div className="h-full w-1/3 bg-primary/80 animate-studio-progress" />
                    </div>
                  )}

                  {/* Cold Start Progressive Skeletal Placeholder & Hydration HUD */}
                  {isSandboxLoading && !error && hydrationMode === "cold" && (
                    <SandboxHydrationOverlay
                      previewTheme={previewTheme}
                      previewImage={currentPreviewImage}
                      hydrationStage={hydrationStage}
                      activeHydrationPackages={activeHydrationPackages}
                      isHydrationSlow={isHydrationSlow}
                      onRetryHydration={handleReloadSandbox}
                    />
                  )}

                  <iframe
                    ref={iframeRef}
                    key={reloadKey}
                    srcDoc={html}
                    onLoad={() => {
                      setHydrationStage((prev) =>
                        prev === "compiling" ? "hydrating-deps" : prev
                      );
                    }}
                    title="21st.dev Live Component Preview"
                    sandbox="allow-scripts allow-modals allow-popups"
                    className={cn(
                      "w-full h-full border-none bg-transparent transition-opacity duration-200",
                      isSandboxLoading && !error && hydrationMode === "cold"
                        ? "opacity-0"
                        : "opacity-100",
                      isResizing && "pointer-events-none"
                    )}
                  />
                </div>

                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Resize preview viewport width"
                  aria-valuenow={
                    draggedWidth ??
                    (viewport === "mobile"
                      ? 375
                      : viewport === "tablet"
                      ? 768
                      : 1200)
                  }
                  aria-valuemin={320}
                  aria-valuemax={1600}
                  tabIndex={0}
                  onPointerDown={handleResizeStart}
                  onKeyDown={(e) => {
                    const step = e.shiftKey ? 50 : 20;
                    const currentW =
                      draggedWidth ??
                      (cardRef.current?.offsetWidth ||
                        (viewport === "mobile"
                          ? 375
                          : viewport === "tablet"
                          ? 768
                          : 1200));
                    if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      setDraggedWidth(Math.max(320, currentW - step));
                    } else if (e.key === "ArrowRight") {
                      e.preventDefault();
                      setDraggedWidth(Math.min(1600, currentW + step));
                    }
                  }}
                  className="absolute right-0 top-0 bottom-0 w-3 cursor-ew-resize touch-none hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring flex items-center justify-center transition-colors duration-150 ease-smooth-out group z-20"
                >
                  <div
                    className={cn(
                      "h-8 w-1 rounded-full transition-colors duration-150 ease-smooth-out",
                      isResizing ? "bg-primary" : "bg-border group-hover:bg-primary"
                    )}
                  />
                </div>
              </div>
            </div>

            {/* 21st.dev Native Component Controls Panel (Docked on wide preview, overlay drawer on narrow split) */}
            {isControlsOpen && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setIsControlsOpen(false)}
                  className="absolute inset-0 z-20 bg-black/30 backdrop-blur-[1px] @[720px]:hidden"
                />
                <DemoControlsPanel
                  parsed={parsedDemoControls}
                  values={effectiveControlValues}
                  modifiedKeys={modifiedControlKeys}
                  onChangeValue={handleControlChange}
                  onResetKey={handleResetControlKey}
                  onResetAll={handleResetAllControls}
                  onCopyBakedCode={handleCopyBakedDemoCode}
                  onApplyToEditor={handleApplyBakedToEditor}
                  onScaffoldControls={handleScaffoldControls}
                  onClose={() => setIsControlsOpen(false)}
                  className="absolute right-0 top-0 bottom-0 z-30 shadow-lg @[720px]:static @[720px]:shadow-none"
                />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
