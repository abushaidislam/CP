import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { useStudioStore } from "@/lib/store/studio-store";
import { useAppTheme } from "../use-app-theme";

describe("useAppTheme", () => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;

  let classSet = new Set<string>(["dark"]);
  let styleMap = new Map<string, string>();
  let storageMap = new Map<string, string>();
  let metaContent = "#050506";
  let svgFaviconHref = "/brand/favicon-dark.svg";
  let pngFaviconHref = "/brand/favicon-dark-32.png";
  let startViewTransitionCalls = 0;

  beforeEach(() => {
    classSet = new Set<string>(["dark"]);
    styleMap = new Map<string, string>();
    storageMap = new Map<string, string>();
    metaContent = "#050506";
    svgFaviconHref = "/brand/favicon-dark.svg";
    pngFaviconHref = "/brand/favicon-dark-32.png";
    startViewTransitionCalls = 0;

    useStudioStore.setState({ appTheme: "dark" });

    (globalThis as any).window = {
      innerWidth: 1200,
      innerHeight: 800,
      localStorage: {
        getItem: (k: string) => storageMap.get(k) ?? null,
        setItem: (k: string, v: string) => storageMap.set(k, v),
        removeItem: (k: string) => storageMap.delete(k),
      },
      requestAnimationFrame: (cb: FrameRequestCallback) => {
        cb(0);
        return 1;
      },
    };

    (globalThis as any).document = {
      documentElement: {
        classList: {
          add: (cls: string) => classSet.add(cls),
          remove: (cls: string) => classSet.delete(cls),
          contains: (cls: string) => classSet.has(cls),
        },
        style: {
          colorScheme: "dark",
          setProperty: (k: string, v: string) => styleMap.set(k, v),
        },
      },
      querySelector: (selector: string) => {
        if (selector === 'meta[name="theme-color"]') {
          return {
            setAttribute: (_name: string, value: string) => {
              metaContent = value;
            },
          };
        }
        if (selector === 'link[data-app-favicon="true"]') {
          return {
            setAttribute: (_name: string, value: string) => {
              svgFaviconHref = value;
            },
          };
        }
        if (selector === 'link[data-app-favicon-png="true"]') {
          return {
            setAttribute: (_name: string, value: string) => {
              pngFaviconHref = value;
            },
          };
        }
        return null;
      },
      startViewTransition: () => {
        startViewTransitionCalls += 1;
      },
    };
  });

  afterEach(() => {
    (globalThis as any).document = originalDocument;
    (globalThis as any).window = originalWindow;
  });

  it("switches theme directly without circular View Transition and cleans up theme-switching class", () => {
    let latestApi: ReturnType<typeof useAppTheme> | null = null;

    function Harness() {
      latestApi = useAppTheme();
      return <div data-dark={String(latestApi.isDark)} />;
    }

    renderToString(<Harness />);
    expect(latestApi).not.toBeNull();

    latestApi!.toggleTheme();

    expect(startViewTransitionCalls).toBe(0);
    expect(useStudioStore.getState().appTheme).toBe("light");
    expect(classSet.has("dark")).toBe(false);
    expect(classSet.has("theme-switching")).toBe(false);
    expect(storageMap.get("cp-app-theme")).toBe("light");
    expect(metaContent).toBe("#ffffff");
    expect(svgFaviconHref).toBe("/brand/favicon-light.svg");
    expect(pngFaviconHref).toBe("/brand/favicon-light-32.png");
    expect(styleMap.has("--vt-x")).toBe(false);
    expect(styleMap.has("--vt-y")).toBe(false);
    expect(styleMap.has("--vt-r")).toBe(false);
  });

  it("switches back to dark theme cleanly via setThemeWithTransition", () => {
    let latestApi: ReturnType<typeof useAppTheme> | null = null;

    function Harness() {
      latestApi = useAppTheme();
      return <div />;
    }

    renderToString(<Harness />);
    latestApi!.setThemeWithTransition("light");
    expect(useStudioStore.getState().appTheme).toBe("light");
    expect(classSet.has("dark")).toBe(false);
    expect(svgFaviconHref).toBe("/brand/favicon-light.svg");
    expect(pngFaviconHref).toBe("/brand/favicon-light-32.png");

    latestApi!.setThemeWithTransition("dark");

    expect(startViewTransitionCalls).toBe(0);
    expect(useStudioStore.getState().appTheme).toBe("dark");
    expect(classSet.has("dark")).toBe(true);
    expect(classSet.has("theme-switching")).toBe(false);
    expect(storageMap.get("cp-app-theme")).toBe("dark");
    expect(metaContent).toBe("#0a0a0a");
    expect(svgFaviconHref).toBe("/brand/favicon-dark.svg");
    expect(pngFaviconHref).toBe("/brand/favicon-dark-32.png");
  });
});
