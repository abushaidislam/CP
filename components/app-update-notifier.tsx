"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, RefreshCw, X } from "lucide-react";
import { APP_VERSION } from "@/lib/app-version";
import {
  formatVersionLabel,
  isNewerVersion,
  type AppVersionResponse,
} from "@/lib/version-check";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DEFAULT_POLL_INTERVAL_MS = 60_000;
const DEFAULT_INITIAL_DELAY_MS = 3_000;
const MIN_CHECK_GAP_MS = 15_000;
const DISMISSED_STORAGE_KEY = "cp-dismissed-update-version";

export interface AppUpdateBannerProps {
  currentVersion: string;
  availableVersion: string;
  isReloading?: boolean;
  onReload: () => void;
  onDismiss: () => void;
}

/**
 * Compact bottom-right notification banner shown when a newer app version is deployed.
 */
export function AppUpdateBanner({
  currentVersion,
  availableVersion,
  isReloading = false,
  onReload,
  onDismiss,
}: AppUpdateBannerProps) {
  const prefersReducedMotion = useReducedMotion();
  const currentLabel = formatVersionLabel(currentVersion);
  const nextLabel = formatVersionLabel(availableVersion);

  return (
    <motion.aside
      role="status"
      aria-live="polite"
      aria-label={`New app version ${nextLabel} available`}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 12, scale: 0.97 }
      }
      animate={
        prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
      }
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 8, scale: 0.97 }
      }
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed bottom-4 right-4 z-[60] max-w-[calc(100vw-2rem)]",
        "font-sans rounded-xl border border-border/90 bg-popover/95 text-popover-foreground backdrop-blur-md",
        "shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_36px_-4px_rgba(0,0,0,0.75)]",
        "px-3 py-2 flex items-center gap-2.5"
      )}
    >
      <div
        className="relative flex size-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        aria-hidden="true"
      >
        <ArrowUpRight className="size-3.5" />
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-popover" />
      </div>

      <div className="min-w-0 flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className="font-sans text-xs font-medium leading-tight text-foreground truncate">
            Update available
          </span>
          <Badge
            variant="success"
            className="h-4 px-1.5 text-[10px] font-sans tabular-nums"
          >
            {nextLabel}
          </Badge>
        </div>
        <span className="font-sans text-[11px] leading-tight text-muted-foreground tabular-nums truncate">
          {currentLabel} → {nextLabel} · Reload to update
        </span>
      </div>

      <div className="flex items-center gap-1 pl-1 shrink-0">
        <Button
          type="button"
          size="sm"
          variant="default"
          onClick={onReload}
          disabled={isReloading}
          className="h-7 rounded-lg px-2.5 text-[11px] font-sans font-medium gap-1.5"
        >
          <RefreshCw
            className={cn("size-3", isReloading && "animate-spin")}
            aria-hidden="true"
          />
          <span>{isReloading ? "Updating" : "Update"}</span>
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={onDismiss}
          aria-label="Dismiss update notification"
          className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </motion.aside>
  );
}

export interface AppUpdateNotifierProps {
  currentVersion?: string;
  pollIntervalMs?: number;
  initialDelayMs?: number;
  initialAvailableVersion?: string | null;
  onReload?: () => void;
}

/**
 * Polls `/api/version` in the background and surfaces `AppUpdateBanner`
 * whenever a newer application release is available on the server.
 */
export function AppUpdateNotifier({
  currentVersion = APP_VERSION,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
  initialDelayMs = DEFAULT_INITIAL_DELAY_MS,
  initialAvailableVersion = null,
  onReload,
}: AppUpdateNotifierProps) {
  const pathname = usePathname();
  const isPreviewRoute = pathname?.startsWith("/preview") ?? false;

  const [availableVersion, setAvailableVersion] = useState<string | null>(() => {
    if (
      initialAvailableVersion &&
      isNewerVersion(currentVersion, initialAvailableVersion)
    ) {
      return initialAvailableVersion;
    }
    return null;
  });
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [isReloading, setIsReloading] = useState(false);
  const lastCheckAtRef = useRef<number>(0);

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(DISMISSED_STORAGE_KEY);
      if (stored) {
        setDismissedVersion(stored);
      }
    } catch {
      // Ignore storage access failures in restricted browsing contexts.
    }
  }, []);

  const checkForUpdate = useCallback(
    async (force = false) => {
      if (isPreviewRoute) return;

      const now = Date.now();
      if (!force && now - lastCheckAtRef.current < MIN_CHECK_GAP_MS) {
        return;
      }
      lastCheckAtRef.current = now;

      try {
        const res = await fetch("/api/version", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;

        const data = (await res.json()) as Partial<AppVersionResponse>;
        if (typeof data.version !== "string") return;

        if (isNewerVersion(currentVersion, data.version)) {
          setAvailableVersion(data.version);
        }
      } catch {
        // Ignore transient network errors during background version checks.
      }
    },
    [currentVersion, isPreviewRoute]
  );

  useEffect(() => {
    if (isPreviewRoute) return;

    const initialTimer = window.setTimeout(() => {
      if (document.visibilityState === "visible") {
        void checkForUpdate(true);
      }
    }, initialDelayMs);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void checkForUpdate();
      }
    }, pollIntervalMs);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void checkForUpdate();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [checkForUpdate, initialDelayMs, isPreviewRoute, pollIntervalMs]);

  const handleReload = useCallback(() => {
    setIsReloading(true);
    try {
      window.sessionStorage.removeItem(DISMISSED_STORAGE_KEY);
    } catch {
      // Ignore storage access failures.
    }
    if (onReload) {
      onReload();
      return;
    }
    window.location.reload();
  }, [onReload]);

  const handleDismiss = useCallback(() => {
    if (!availableVersion) return;
    setDismissedVersion(availableVersion);
    try {
      window.sessionStorage.setItem(DISMISSED_STORAGE_KEY, availableVersion);
    } catch {
      // Ignore storage access failures.
    }
  }, [availableVersion]);

  const isDismissed = Boolean(
    dismissedVersion &&
      availableVersion &&
      !isNewerVersion(dismissedVersion, availableVersion)
  );

  const shouldShow =
    !isPreviewRoute &&
    Boolean(availableVersion) &&
    !isDismissed &&
    isNewerVersion(currentVersion, availableVersion!);

  return (
    <AnimatePresence>
      {shouldShow && availableVersion ? (
        <AppUpdateBanner
          key={availableVersion}
          currentVersion={currentVersion}
          availableVersion={availableVersion}
          isReloading={isReloading}
          onReload={handleReload}
          onDismiss={handleDismiss}
        />
      ) : null}
    </AnimatePresence>
  );
}
