"use client";

import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useShallow } from "zustand/react/shallow";
import { useStudioStore } from "@/lib/store/studio-store";

export type AppTheme = "dark" | "light";

const FAST_THEME_STORAGE_KEY = "cp-app-theme";
const META_THEME_COLORS: Record<AppTheme, string> = {
  light: "#ffffff",
  dark: "#0a0a0a",
};
const FAVICON_URLS: Record<AppTheme, { svg: string; png32: string }> = {
  light: {
    svg: "/brand/favicon-light.svg",
    png32: "/brand/favicon-light-32.png",
  },
  dark: {
    svg: "/brand/favicon-dark.svg",
    png32: "/brand/favicon-dark-32.png",
  },
};

function syncFaviconLink(
  selector: string,
  attrName: string,
  type: string,
  href: string,
  sizes?: string
): void {
  if (typeof document === "undefined" || typeof document.querySelector !== "function") {
    return;
  }

  let link = document.querySelector(selector);
  if (!link && document.head && typeof document.createElement === "function") {
    const created = document.createElement("link");
    created.setAttribute(attrName, "true");
    created.setAttribute("rel", "icon");
    created.setAttribute("type", type);
    if (sizes) {
      created.setAttribute("sizes", sizes);
    }
    document.head.appendChild(created);
    link = created;
  }

  link?.setAttribute("href", href);
}

/**
 * Synchronizes the active theme class, color-scheme, theme-color meta tag,
 * theme-matched favicons, and fast-boot localStorage key with the document root.
 */
function applyThemeToDom(theme: AppTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!root) return;

  if (theme === "dark") {
    root.classList?.add("dark");
  } else {
    root.classList?.remove("dark");
  }

  if (root.style) {
    root.style.colorScheme = theme;
  }

  if (typeof document.querySelector === "function") {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", META_THEME_COLORS[theme]);
  }

  const icons = FAVICON_URLS[theme];
  syncFaviconLink(
    'link[data-app-favicon="true"]',
    "data-app-favicon",
    "image/svg+xml",
    icons.svg
  );
  syncFaviconLink(
    'link[data-app-favicon-png="true"]',
    "data-app-favicon-png",
    "image/png",
    icons.png32,
    "32x32"
  );

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(FAST_THEME_STORAGE_KEY, theme);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

/**
 * Shared hook managing application dark/light mode with zero-flash persistence.
 */
export function useAppTheme() {
  const { appTheme, setAppTheme } = useStudioStore(
    useShallow((state) => ({
      appTheme: state.appTheme,
      setAppTheme: state.setAppTheme,
    }))
  );

  // Start deterministic on SSR and initial hydration, then reconcile with store/DOM.
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const resolved: AppTheme = appTheme === "light" ? "light" : "dark";
    setIsDark(resolved === "dark");
    applyThemeToDom(resolved);
  }, [appTheme]);

  const setThemeWithTransition = useCallback(
    (nextTheme: AppTheme, _trigger?: React.MouseEvent | HTMLElement | null) => {
      if (typeof document === "undefined") {
        setAppTheme(nextTheme);
        setIsDark(nextTheme === "dark");
        return;
      }

      const root = document.documentElement;
      root?.classList?.add("theme-switching");

      flushSync(() => {
        applyThemeToDom(nextTheme);
        setAppTheme(nextTheme);
        setIsDark(nextTheme === "dark");
      });

      if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            root?.classList?.remove("theme-switching");
          });
        });
      } else {
        root?.classList?.remove("theme-switching");
      }
    },
    [setAppTheme]
  );

  const toggleTheme = useCallback(
    (trigger?: React.MouseEvent | HTMLElement | null) => {
      const nextTheme: AppTheme = appTheme === "dark" ? "light" : "dark";
      setThemeWithTransition(nextTheme, trigger);
    },
    [appTheme, setThemeWithTransition]
  );

  return {
    appTheme,
    isDark,
    toggleTheme,
    setThemeWithTransition,
  };
}
