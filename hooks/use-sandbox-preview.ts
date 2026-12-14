"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PreviewTheme, UserComponent } from "@/lib/store/studio-store";
import { compileSandboxHtml } from "@/lib/sandbox/sandbox-compiler";
import {
  isTrustedSandboxEventOrigin,
  parseSandboxInboundMessage,
} from "@/lib/sandbox/sandbox-security";
import type { DemoControlValue } from "@/lib/sandbox/demo-controls";

export type SandboxPreviewStage = "compiling" | "hydrating-deps" | "mounting";

const MAX_COMPILED_HTML_CACHE = 24;
const compiledHtmlCache = new Map<
  string,
  { compiledHtml: string; compileError: string | null }
>();

/**
 * Compiles sandbox HTML with a lightweight module-level LRU cache so revisiting
 * components (e.g. via prev/next navigation) skips synchronous transpilation.
 */
function getCachedSandboxCompile(
  cacheKey: string,
  componentCode: string,
  demoCode: string,
  cssCode: string,
  dependencies: string[],
  theme: PreviewTheme
): { compiledHtml: string; compileError: string | null } {
  const cached = compiledHtmlCache.get(cacheKey);
  if (cached) {
    compiledHtmlCache.delete(cacheKey);
    compiledHtmlCache.set(cacheKey, cached);
    return cached;
  }

  let result: { compiledHtml: string; compileError: string | null };
  try {
    const res = compileSandboxHtml(
      componentCode,
      demoCode,
      cssCode,
      dependencies,
      theme === "dark" ? "dark" : "light",
      theme
    );
    result = { compiledHtml: res.html, compileError: res.error };
  } catch (err) {
    result = {
      compiledHtml: "",
      compileError: err instanceof Error ? err.message : String(err),
    };
  }

  compiledHtmlCache.set(cacheKey, result);
  if (compiledHtmlCache.size > MAX_COMPILED_HTML_CACHE) {
    const oldestKey = compiledHtmlCache.keys().next().value;
    if (oldestKey !== undefined) {
      compiledHtmlCache.delete(oldestKey);
    }
  }
  return result;
}

export interface UseSandboxPreviewOptions {
  component: UserComponent | null;
  demoSource: string;
  isActive: boolean;
  isWaitingForFiles: boolean;
  theme: PreviewTheme;
  controlOverrides: Record<string, DemoControlValue>;
  slowTimeoutMs?: number;
}

/**
 * Shared sandbox iframe compiler, postMessage lifecycle, and live theme/props
 * synchronization hook for Quick Preview and Standalone Preview.
 */
export function useSandboxPreview({
  component,
  demoSource,
  isActive,
  isWaitingForFiles,
  theme,
  controlOverrides,
  slowTimeoutMs = 4500,
}: UseSandboxPreviewOptions) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const [isPreviewSlow, setIsPreviewSlow] = useState(false);
  const [hydrationStage, setHydrationStage] =
    useState<SandboxPreviewStage>("compiling");

  const themeRef = useRef<PreviewTheme>(theme);
  themeRef.current = theme;

  const controlOverridesRef =
    useRef<Record<string, DemoControlValue>>(controlOverrides);
  controlOverridesRef.current = controlOverrides;

  const pushDemoProps = useCallback(
    (nextOverrides: Record<string, DemoControlValue>) => {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: "SET_DEMO_PROPS", props: nextOverrides },
          "*"
        );
      }
    },
    []
  );

  const resetDemoProps = useCallback(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "RESET_DEMO_PROPS" },
        "*"
      );
    }
  }, []);

  const syncThemeToIframe = useCallback((nextTheme: PreviewTheme) => {
    if (!iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: "SET_PREVIEW_THEME", theme: nextTheme },
      "*"
    );
    iframeRef.current.contentWindow.postMessage(
      {
        type: "SET_CANVAS_BG",
        canvasBg: nextTheme === "dark" ? "dark" : "light",
      },
      "*"
    );
  }, []);

  const { compiledHtml, compileError } = useMemo(() => {
    if (!component || isWaitingForFiles) {
      return { compiledHtml: "", compileError: null };
    }
    const compCode = component.files?.["component.tsx"] || "";
    const cssCode = component.files?.["index.css"] || "";
    const deps = component.dependencies || [];
    const initialTheme = themeRef.current;
    const cacheKey = `${component.id}|${component.updatedAt || 0}|${initialTheme}|${deps.join(",")}|${compCode.length}:${demoSource.length}:${cssCode.length}|${compCode}\0${demoSource}\0${cssCode}`;

    return getCachedSandboxCompile(
      cacheKey,
      compCode,
      demoSource,
      cssCode,
      deps,
      initialTheme
    );
  }, [component, demoSource, isWaitingForFiles]);

  // Sync theme changes without triggering full sandbox recompilation
  useEffect(() => {
    syncThemeToIframe(theme);
  }, [theme, syncThemeToIframe]);

  // Track iframe boot stages, slow timeout, and initial props/theme handshake
  useEffect(() => {
    if (!isActive) return;
    setIsIframeLoading(true);
    setIsPreviewSlow(false);
    setHydrationStage("compiling");

    if (isWaitingForFiles || !compiledHtml) return;

    const slowTimer = setTimeout(() => {
      setIsPreviewSlow(true);
    }, slowTimeoutMs);

    const handleMsg = (e: MessageEvent) => {
      if (iframeRef.current && e.source !== iframeRef.current.contentWindow) {
        return;
      }
      const winOrigin =
        typeof window !== "undefined" ? window.location?.origin : undefined;
      if (!isTrustedSandboxEventOrigin(e.origin, winOrigin)) {
        return;
      }
      const msg = parseSandboxInboundMessage(e.data);
      if (!msg) {
        return;
      }
      if (msg.type === "SANDBOX_STAGE") {
        setHydrationStage(msg.stage);
      }
      if (msg.type === "RENDER_SUCCESS" || msg.type === "RUNTIME_ERROR") {
        clearTimeout(slowTimer);
        setIsIframeLoading(false);
        setIsPreviewSlow(false);
        if (msg.type === "RENDER_SUCCESS") {
          syncThemeToIframe(themeRef.current);
          if (Object.keys(controlOverridesRef.current).length > 0) {
            pushDemoProps(controlOverridesRef.current);
          }
        }
      }
    };

    window.addEventListener("message", handleMsg);
    return () => {
      window.removeEventListener("message", handleMsg);
      clearTimeout(slowTimer);
    };
  }, [
    isActive,
    component?.id,
    compiledHtml,
    reloadKey,
    isWaitingForFiles,
    slowTimeoutMs,
    syncThemeToIframe,
    pushDemoProps,
  ]);

  const reloadPreview = useCallback(() => {
    setReloadKey((k) => k + 1);
    setIsIframeLoading(true);
    setIsPreviewSlow(false);
    setHydrationStage("compiling");
  }, []);

  const handleIframeLoad = useCallback(() => {
    setHydrationStage((prev) =>
      prev === "compiling" ? "hydrating-deps" : prev
    );
  }, []);

  return {
    iframeRef,
    compiledHtml,
    compileError,
    reloadKey,
    reloadPreview,
    isIframeLoading,
    isPreviewSlow,
    hydrationStage,
    handleIframeLoad,
    pushDemoProps,
    resetDemoProps,
    syncThemeToIframe,
  };
}
