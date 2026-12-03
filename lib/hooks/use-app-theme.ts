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

/**
 * Synchronizes the active theme class, color-scheme, theme-color meta tag, and
 * fast-boot localStorage key with the document root.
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
