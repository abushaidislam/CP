"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useShallow } from "zustand/react/shallow";
import {
  useStudioStore,
  type PreviewTheme,
  type UserComponent,
} from "@/lib/store/studio-store";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import { compileSandboxHtml } from "@/lib/sandbox/sandbox-compiler";
import { SandboxStepLoader } from "@/components/ui/sandbox-step-loader";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw } from "lucide-react";

export interface StandalonePreviewClientProps {
  id: string;
  initialComponent?: UserComponent | null;
  initialTheme?: PreviewTheme;
}

/**
 * Full-viewport standalone component preview rendered without modal or Studio
 * chrome, matching the clean new-tab preview pattern.
 */
export function StandalonePreviewClient({
  id,
  initialComponent = null,
  initialTheme,
}: StandalonePreviewClientProps) {
  const { userComponents, ensureComponentFilesLoaded, globalPreviewTheme } =
    useStudioStore(
      useShallow((s) => ({
        userComponents: s.userComponents,
        ensureComponentFilesLoaded: s.ensureComponentFilesLoaded,
        globalPreviewTheme: s.previewTheme,
      }))
    );

  const [fetchedComponent, setFetchedComponent] = useState<UserComponent | null>(
    initialComponent
  );
  const [hasCheckedServer, setHasCheckedServer] = useState<boolean>(
    Boolean(initialComponent)
  );
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const [hydrationStage, setHydrationStage] = useState<
    "compiling" | "hydrating-deps" | "mounting"
  >("compiling");

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const resolvedTheme: PreviewTheme =
    initialTheme || globalPreviewTheme || "dark";

  const component = useMemo<UserComponent | null>(() => {
    if (fetchedComponent) return fetchedComponent;
    const direct = userComponents?.[id];
    if (direct) return direct;

    const builtin = DEFAULT_TEMPLATES.find((t) => t.id === id);
    if (builtin) {
      const demoContent =
        builtin.files["default.tsx"] ?? builtin.files["demo.tsx"] ?? "";
      return {
        id: builtin.id,
        name: builtin.name,
        description: builtin.description,
        category: builtin.category,
        files: {
          "component.tsx": builtin.files["component.tsx"],
          "default.tsx": demoContent,
          "demo.tsx": demoContent,
          "index.css": builtin.files["index.css"],
        },
        dependencies: builtin.dependencies,
        createdAt: 0,
        updatedAt: 0,
      };
    }

    return null;
  }, [fetchedComponent, userComponents, id]);

  const needsFiles = Boolean(
    !component ||
      component.filesLoaded === false ||
      !component.files?.["component.tsx"]?.trim()
  );

  useEffect(() => {
    if (!id || !needsFiles) {
      setHasCheckedServer(true);
      return;
    }

    let cancelled = false;
    const hydrate = async () => {
      try {
        const loaded = await ensureComponentFilesLoaded(id);
        if (!cancelled && loaded) {
          setFetchedComponent(loaded);
        }
      } finally {
        if (!cancelled) {
          setHasCheckedServer(true);
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [id, needsFiles, ensureComponentFilesLoaded]);

  const { compiledHtml, compileError } = useMemo(() => {
    if (!component || needsFiles) {
      return { compiledHtml: "", compileError: null };
    }
    const files = component.files || {};
    const componentCode = files["component.tsx"] || "";
    const demoCode = files["default.tsx"] ?? files["demo.tsx"] ?? "";
    const cssCode = files["index.css"] || "";
    const dependencies = component.dependencies || [];

    try {
      const res = compileSandboxHtml(
        componentCode,
        demoCode,
        cssCode,
        dependencies,
        resolvedTheme === "dark" ? "dark" : "light",
        resolvedTheme
      );
      return { compiledHtml: res.html, compileError: res.error };
    } catch (err) {
      return {
        compiledHtml: "",
        compileError: err instanceof Error ? err.message : String(err),
      };
    }
  }, [component, needsFiles, resolvedTheme]);

  useEffect(() => {
    if (!compiledHtml) return;
    setIsIframeLoading(true);
    setHydrationStage("compiling");

    const handleMsg = (e: MessageEvent) => {
      if (iframeRef.current && e.source !== iframeRef.current.contentWindow) {
        return;
      }
      if (
        e.data?.type === "SANDBOX_STAGE" &&
        (e.data.stage === "hydrating-deps" || e.data.stage === "mounting")
      ) {
        setHydrationStage(e.data.stage);
      }
      if (e.data?.type === "RENDER_SUCCESS" || e.data?.type === "RUNTIME_ERROR") {
        setIsIframeLoading(false);
        if (e.data?.type === "RENDER_SUCCESS" && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            { type: "SET_PREVIEW_THEME", theme: resolvedTheme },
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            {
              type: "SET_CANVAS_BG",
              canvasBg: resolvedTheme === "dark" ? "dark" : "light",
            },
            "*"
          );
        }
      }
    };

    window.addEventListener("message", handleMsg);
    return () => window.removeEventListener("message", handleMsg);
  }, [compiledHtml, reloadKey, resolvedTheme]);

  if (!component && hasCheckedServer) {
    return (
      <main className="min-h-dvh w-full bg-background text-foreground flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-sm rounded-xl border border-border bg-card p-6 flex flex-col items-center gap-3">
          <h1 className="text-sm font-semibold text-foreground">
            Component Not Found
          </h1>
          <p className="text-xs text-muted-foreground">
            No component matching <span className="font-mono">{id}</span> could be loaded for preview.
          </p>
          <Button asChild variant="outline" size="sm" className="rounded-md gap-1.5 mt-1">
            <Link href="/">
              <ArrowLeft className="size-3.5" />
              <span>Back to Gallery</span>
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  if (compileError) {
    return (
      <main className="min-h-dvh w-full bg-background text-foreground flex flex-col items-center justify-center p-6 text-center font-sans">
        <div
          role="alert"
          className="max-w-md rounded-xl border border-destructive/30 bg-destructive/10 p-6 flex flex-col items-center gap-3"
        >
          <h1 className="text-sm font-semibold text-destructive">
            Preview Compilation Error
          </h1>
          <p className="text-xs text-destructive/90 break-words">
            {compileError}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setReloadKey((k) => k + 1);
              setIsIframeLoading(true);
            }}
            className="rounded-md gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            <span>Retry Preview</span>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main
      className={
        resolvedTheme === "light"
          ? "fixed inset-0 w-screen h-dvh overflow-hidden bg-white"
          : "fixed inset-0 w-screen h-dvh overflow-hidden bg-zinc-950"
      }
    >
      {(needsFiles || isIframeLoading) && (
        <div
          aria-busy="true"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/95 backdrop-blur-xs select-none pointer-events-none p-6"
        >
          <SandboxStepLoader
            activeStep={
              needsFiles || hydrationStage === "compiling"
                ? 0
                : hydrationStage === "hydrating-deps"
                  ? 1
                  : 2
            }
          />
        </div>
      )}

      {!needsFiles && compiledHtml && (
        <iframe
          ref={iframeRef}
          key={`${component?.id || id}-${reloadKey}`}
          title={`${component?.name || id} Preview`}
          srcDoc={compiledHtml}
          onLoad={() => {
            setHydrationStage((prev) =>
              prev === "compiling" ? "hydrating-deps" : prev
            );
          }}
          sandbox="allow-scripts allow-modals allow-popups"
          className="w-full h-full border-0"
        />
      )}
    </main>
  );
}
