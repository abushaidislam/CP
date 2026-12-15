"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Lock, RefreshCw, X } from "lucide-react";
import { APP_VERSION } from "@/lib/app-version";
import {
  formatVersionLabel,
  isNewerVersion,
  type AppVersionResponse,
} from "@/lib/version-check";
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
 * Miniature adaptive light/dark preview of the Comp workspace displayed inside
 * the update showcase card.
 */
function UpdatePreviewShowcase({ nextLabel }: { nextLabel: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative px-6 pt-8 pb-1 overflow-hidden select-none pointer-events-none"
    >
      {/* Subtle top ambient highlight */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-muted/50 via-muted/15 to-transparent" />

      {/* Miniature macOS App Window */}
      <div className="relative mx-auto overflow-hidden rounded-xl border border-border/90 bg-background shadow-[0_12px_32px_-8px_rgba(0,0,0,0.14)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.85)]">
        {/* Window Chrome */}
        <div className="flex h-6 items-center justify-between border-b border-border/70 bg-muted/40 px-2.5">
          <div className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-[#ff5f57]" />
            <span className="size-1.5 rounded-full bg-[#febc2e]" />
            <span className="size-1.5 rounded-full bg-[#28c840]" />
          </div>

          <div className="flex items-center gap-1 rounded border border-border/60 bg-background/80 px-2.5 py-0.5">
            <Lock className="size-2 text-muted-foreground" />
            <span className="font-mono text-[7px] leading-none text-muted-foreground">
              comp.app/components
            </span>
          </div>

          <div className="w-6" />
        </div>

        {/* App Body */}
        <div className="flex h-[176px] bg-background">
          {/* Mini Left Sidebar */}
          <div className="flex w-[74px] shrink-0 flex-col justify-between border-r border-border/70 bg-muted/20 p-1.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-1 px-0.5">
                <div className="flex items-center gap-1">
                  <span className="size-2.5 rounded-[3px] bg-foreground" />
                  <span className="font-sans text-[7px] font-semibold text-foreground">
                    Comp
                  </span>
                </div>
                <span className="rounded bg-muted px-1 py-0.5 font-mono text-[6px] text-muted-foreground">
                  {nextLabel}
                </span>
              </div>

              <div className="space-y-1">
                <div className="h-2.5 w-full rounded bg-accent/80" />
                <div className="h-2 w-4/5 rounded bg-muted/80" />
                <div className="h-2 w-3/4 rounded bg-muted/60" />
              </div>

              <div className="space-y-1 pt-1">
                <div className="h-1.5 w-1/2 rounded bg-muted-foreground/20" />
                <div className="h-2 w-full rounded bg-muted/60" />
                <div className="h-2 w-5/6 rounded bg-muted/50" />
                <div className="h-2 w-2/3 rounded bg-muted/40" />
              </div>
            </div>

            {/* Bottom Workspace Pill */}
            <div className="flex items-center gap-1 rounded border border-border/70 bg-background/80 p-1">
              <span className="flex size-3 shrink-0 items-center justify-center rounded-[2px] bg-muted font-sans text-[5px] font-semibold text-foreground">
                AS
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="h-1 w-full rounded-full bg-foreground/60" />
                <div className="h-1 w-2/3 rounded-full bg-muted-foreground/40" />
              </div>
            </div>
          </div>

          {/* Mini Component Grid */}
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2">
            {/* Mini Top Bar */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <div className="h-2 w-14 rounded bg-foreground/80" />
                <div className="h-2 w-4 rounded bg-muted" />
              </div>
              <div className="flex items-center gap-1">
                <div className="h-2.5 w-14 rounded border border-border/80 bg-muted/30" />
                <div className="h-2.5 w-9 rounded bg-foreground" />
              </div>
            </div>

            {/* Mini Filter Chips */}
            <div className="flex items-center gap-1">
              <div className="h-2 w-8 rounded-full bg-foreground/90" />
              <div className="h-2 w-6 rounded-full bg-muted" />
              <div className="h-2 w-7 rounded-full bg-muted" />
              <div className="h-2 w-8 rounded-full bg-muted" />
              <div className="h-2 w-6 rounded-full bg-muted" />
            </div>

            {/* 4x3 Miniature Cards */}
            <div className="grid flex-1 grid-cols-4 gap-1.5">
              {/* 1: Indigo Banner Card */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-8 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center rounded-[3px] bg-gradient-to-br from-indigo-500/85 to-violet-600/85">
                  <div className="h-1.5 w-7 rounded-full bg-white/85" />
                </div>
              </div>

              {/* 2: Warm Hardware Preview */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-9 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center gap-1 rounded-[3px] bg-muted/60">
                  <span className="size-2 rounded-full bg-amber-500/70" />
                  <span className="size-2 rounded-full bg-foreground/30" />
                  <span className="size-2 rounded-full bg-sky-500/60" />
                </div>
              </div>

              {/* 3: Ruler Slider */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-7 rounded bg-muted-foreground/40" />
                <div className="flex h-7 flex-col items-center justify-center gap-0.5 rounded-[3px] bg-muted/40">
                  <span className="rounded-full bg-foreground px-1 font-mono text-[5px] text-background">
                    44
                  </span>
                  <div className="h-2 w-px bg-foreground/60" />
                </div>
              </div>

              {/* 4: Clean Preview */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-10 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center rounded-[3px] bg-muted/30">
                  <div className="h-1 w-6 rounded bg-muted-foreground/30" />
                </div>
              </div>

              {/* 5: Split Card */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-8 rounded bg-muted-foreground/40" />
                <div className="grid h-7 grid-cols-2 gap-0.5 rounded-[3px] bg-muted/30 p-0.5">
                  <div className="rounded-[2px] bg-muted" />
                  <div className="rounded-[2px] bg-background border border-border/60" />
                </div>
              </div>

              {/* 6: Toolbar Preview */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-9 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center rounded-[3px] bg-muted/30">
                  <div className="h-2 w-8 rounded-full border border-border bg-background" />
                </div>
              </div>

              {/* 7: Bento Color Tiles */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-8 rounded bg-muted-foreground/40" />
                <div className="grid h-7 grid-cols-4 gap-0.5 rounded-[3px] p-0.5">
                  <div className="rounded-[2px] bg-rose-500/75" />
                  <div className="rounded-[2px] bg-sky-500/75" />
                  <div className="rounded-[2px] bg-amber-400/80" />
                  <div className="rounded-[2px] bg-emerald-500/75" />
                </div>
              </div>

              {/* 8: Task Checklist */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-7 rounded bg-muted-foreground/40" />
                <div className="flex h-7 flex-col justify-center gap-0.5 rounded-[3px] bg-muted/30 px-1">
                  <div className="h-1 w-full rounded bg-muted-foreground/30" />
                  <div className="h-1 w-4/5 rounded bg-muted-foreground/25" />
                  <div className="h-1 w-3/4 rounded bg-muted-foreground/20" />
                </div>
              </div>

              {/* 9: Wave Card */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-8 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center rounded-[3px] bg-gradient-to-r from-violet-500/20 via-indigo-500/35 to-sky-500/20">
                  <div className="h-0.5 w-9 rounded-full bg-indigo-500/70" />
                </div>
              </div>

              {/* 10: Card Fan */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-8 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center gap-0.5 rounded-[3px] bg-muted/30">
                  <div className="h-4 w-3 -rotate-6 rounded-[2px] border border-border bg-background" />
                  <div className="h-4 w-3 rotate-6 rounded-[2px] border border-border bg-muted" />
                </div>
              </div>

              {/* 11: Minimal Clock */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-9 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center rounded-[3px] bg-muted/30">
                  <span className="font-mono text-[6px] font-semibold tracking-tight text-foreground/80">
                    10:02
                  </span>
                </div>
              </div>

              {/* 12: Glowing CTA Button */}
              <div className="flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-8 rounded bg-muted-foreground/40" />
                <div className="flex h-7 items-center justify-center rounded-[3px] bg-muted/30">
                  <div className="h-2.5 w-7 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 shadow-[0_0_8px_rgba(139,92,246,0.55)]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom fade vignette blending showcase into card surface */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card via-card/80 to-transparent" />
    </div>
  );
}

/**
 * Centered Raycast/Linear-inspired release update modal shown when a newer app
 * version is deployed, styled consistently for both Day (light) and Dark themes.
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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-[70]"
    >
      {/* Subtle dotted translucent backdrop for Day & Dark modes */}
      <div
        onClick={onDismiss}
        aria-hidden="true"
        className="fixed inset-0 bg-background/70 backdrop-blur-md text-foreground/[0.08] dark:text-white/[0.08]"
        style={{
          backgroundImage:
            "radial-gradient(circle, currentColor 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* Centered Release Card */}
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-live="polite"
        aria-label={`New app version ${nextLabel} available`}
        initial={
          prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, y: 12, scale: 0.96 }
        }
        animate={
          prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
        }
        exit={
          prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, y: 8, scale: 0.97 }
        }
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[71]",
          "w-[calc(100vw-2rem)] max-w-[440px] max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col",
          "font-sans rounded-2xl border border-border/90 bg-card text-card-foreground",
          "shadow-[0_24px_64px_-12px_rgba(0,0,0,0.18),0_0_0_1px_rgba(0,0,0,0.04)]",
          "dark:shadow-[0_32px_80px_-14px_rgba(0,0,0,0.88),0_0_0_1px_rgba(255,255,255,0.06)]"
        )}
      >
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={onDismiss}
          aria-label="Dismiss update notification"
          className="absolute right-3.5 top-3.5 z-20 size-7 rounded-full border border-border/80 bg-background/85 text-muted-foreground backdrop-blur-sm hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
        </Button>

        <UpdatePreviewShowcase nextLabel={nextLabel} />

        <div className="flex flex-col items-center px-6 pt-3 pb-7 text-center">
          <h2 className="font-sans text-xl font-semibold tracking-tight text-foreground text-balance">
            New Version Available
          </h2>
          <p className="mt-2 max-w-[290px] font-sans text-[13px] leading-relaxed text-muted-foreground text-pretty">
            Upgrade Comp from{" "}
            <span className="font-medium text-foreground/85 tabular-nums">
              {currentLabel}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground/85 tabular-nums">
              {nextLabel}
            </span>{" "}
            seamlessly with a single click.
          </p>

          <Button
            type="button"
            onClick={onReload}
            disabled={isReloading}
            className="mt-5 h-9 rounded-lg px-4 font-sans text-xs font-medium bg-foreground text-background hover:bg-foreground/90 shadow-sm gap-1.5"
          >
            {isReloading ? (
              <>
                <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
                <span>Updating...</span>
              </>
            ) : (
              <>
                <span>Update Now</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </motion.aside>
    </motion.div>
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
