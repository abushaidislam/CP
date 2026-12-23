"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowsClockwise,
  Check,
  Lock,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { APP_VERSION } from "@/lib/app-version";
import {
  compareSemver,
  formatVersionLabel,
  isNewerVersion,
  type AppVersionResponse,
} from "@/lib/version-check";
import { AppLogo } from "@/components/ui/app-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DEFAULT_POLL_INTERVAL_MS = 60_000;
const DEFAULT_INITIAL_DELAY_MS = 3_000;
const MIN_CHECK_GAP_MS = 15_000;
const DISMISSED_STORAGE_KEY = "cp-dismissed-update-version";
const UPDATED_TOAST_STORAGE_KEY = "cp-updated-to-version";
const UPDATE_CHANNEL_NAME = "cp-app-update-sync";

type UpdateDisplayMode = "card" | "modal" | "pill";

type UpdateSyncMessage =
  | { type: "dismiss"; version: string }
  | { type: "reload"; version: string };

export interface AppUpdateBannerProps {
  currentVersion: string;
  availableVersion: string;
  highlights?: string[];
  isStudioContext?: boolean;
  isReloading?: boolean;
  onReload: () => void;
  onRemindLater?: () => void;
  onDismiss: () => void;
}

export interface AppUpdatePillProps {
  availableVersion: string;
  onOpenModal: () => void;
  onDismiss: () => void;
}

export interface AppUpdateSidebarCardProps {
  currentVersion: string;
  availableVersion: string;
  highlights?: string[];
  isSidebarRoute?: boolean;
  isReloading?: boolean;
  onReload: () => void;
  onOpenModal: () => void;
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
            <Lock className="size-2 text-muted-foreground" weight="regular" />
            <span className="font-mono text-[7px] leading-none text-muted-foreground">
              comp.app/components
            </span>
          </div>

          <div className="w-6" />
        </div>

        {/* App Body */}
        <div className="flex h-[176px] bg-background">
          {/* Mini Left Sidebar */}
          <div className="flex w-[76px] shrink-0 flex-col justify-between border-r border-border/70 bg-muted/20 p-1.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-1 px-0.5">
                <div className="flex items-center gap-1 min-w-0">
                  <AppLogo
                    size="xs"
                    className="!size-3 shrink-0"
                  />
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
                  <div className="rounded-[2px] border border-border/60 bg-background" />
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

              {/* 12: Glowing CTA Button + Hover Cursor */}
              <div className="relative flex flex-col justify-between rounded border border-border/80 bg-card p-1">
                <div className="h-1 w-8 rounded bg-muted-foreground/40" />
                <div className="relative flex h-7 items-center justify-center rounded-[3px] bg-muted/30">
                  <div className="h-2.5 w-7 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 shadow-[0_0_8px_rgba(139,92,246,0.55)]" />
                  <svg
                    viewBox="0 0 12 14"
                    fill="none"
                    className="absolute right-1.5 bottom-0.5 size-2.5 drop-shadow-sm"
                  >
                    <path
                      d="M1 1L10.5 6.2L6.1 7.6L4.6 12L1 1Z"
                      className="fill-foreground stroke-background"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                  </svg>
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
 * Compact, non-blocking release notification card docked in the bottom-left
 * sidebar area (just above the Workspace switcher on Hub) so users are never
 * interrupted by a full-screen modal.
 */
export function AppUpdateSidebarCard({
  currentVersion,
  availableVersion,
  highlights,
  isSidebarRoute = false,
  isReloading = false,
  onReload,
  onOpenModal,
  onDismiss,
}: AppUpdateSidebarCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const currentLabel = formatVersionLabel(currentVersion);
  const nextLabel = formatVersionLabel(availableVersion);
  const visibleHighlights = Array.isArray(highlights)
    ? highlights.filter(Boolean).slice(0, 2)
    : [];

  return (
    <motion.aside
      role="status"
      aria-live="polite"
      aria-label={`New app version ${nextLabel} available`}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 10, scale: 0.98 }
      }
      animate={
        prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
      }
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 8, scale: 0.98 }
      }
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed z-[60] flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3 font-sans text-card-foreground",
        "shadow-[0_8px_28px_-6px_rgba(0,0,0,0.14)] dark:shadow-[0_14px_36px_-8px_rgba(0,0,0,0.75)]",
        isSidebarRoute
          ? "bottom-4 left-3 right-3 sm:right-auto sm:w-[264px] md:bottom-[70px] md:left-2.5 md:w-[236px]"
          : "bottom-4 left-3 right-3 sm:right-auto sm:w-[264px]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5">
            <span className="relative flex size-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <h2 className="truncate font-sans text-[13px] font-semibold tracking-tight text-foreground">
              New Version Available
            </h2>
          </div>
          <p className="font-sans text-xs text-muted-foreground tabular-nums">
            {currentLabel} → <span className="font-medium text-foreground">{nextLabel}</span>
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onDismiss}
          aria-label="Dismiss update notification"
          className="-mr-1 -mt-1 size-6 shrink-0 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" weight="regular" aria-hidden="true" />
        </Button>
      </div>

      {visibleHighlights.length > 0 && (
        <ul className="space-y-1 border-t border-border pt-2">
          {visibleHighlights.map((item) => (
            <li
              key={item}
              className="flex items-start gap-1.5 font-sans text-[11px] leading-snug text-muted-foreground"
            >
              <Check
                className="mt-0.5 size-3 shrink-0 text-emerald-500"
                weight="bold"
                aria-hidden="true"
              />
              <span className="line-clamp-2">{item}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-1.5 pt-0.5">
        <Button
          type="button"
          size="sm"
          onClick={onReload}
          disabled={isReloading}
          className="h-8 flex-1 rounded-md font-sans text-xs font-medium gap-1.5"
        >
          {isReloading ? (
            <>
              <ArrowsClockwise
                className="size-3.5 animate-spin"
                weight="regular"
                aria-hidden="true"
              />
              <span>Updating...</span>
            </>
          ) : (
            <>
              <span>Update Now</span>
              <ArrowRight className="size-3.5" weight="regular" aria-hidden="true" />
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenModal}
          aria-label="View release details"
          className="h-8 shrink-0 rounded-md px-2 font-sans text-xs text-muted-foreground hover:text-foreground"
        >
          Details
        </Button>
      </div>
    </motion.aside>
  );
}

/**
 * Non-intrusive bottom-left pill shown inside active `/studio/*` editing
 * sessions or after choosing "Remind me later", expanding into the full release
 * showcase on click.
 */
export function AppUpdatePill({
  availableVersion,
  onOpenModal,
  onDismiss,
}: AppUpdatePillProps) {
  const prefersReducedMotion = useReducedMotion();
  const nextLabel = formatVersionLabel(availableVersion);

  return (
    <motion.aside
      role="status"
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
          : { opacity: 0, y: 8, scale: 0.96 }
      }
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed bottom-4 left-4 z-[60] flex items-center gap-1 rounded-full border border-border",
        "bg-popover/95 text-popover-foreground backdrop-blur-md p-1 pl-2.5 font-sans",
        "shadow-[0_8px_28px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.72)]"
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onOpenModal}
        className="h-7 rounded-full px-1.5 font-sans text-xs font-medium gap-2 hover:bg-transparent"
      >
        <span className="relative flex size-2 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
        </span>
        <span className="text-foreground">Update ready</span>
        <Badge
          variant="secondary"
          className="rounded-full px-1.5 py-0 text-[10px] font-sans tabular-nums"
        >
          {nextLabel}
        </Badge>
        <ArrowUpRight
          className="size-3.5 text-muted-foreground"
          weight="regular"
          aria-hidden="true"
        />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onDismiss}
        aria-label="Dismiss update notification"
        className="size-6 rounded-full text-muted-foreground hover:text-foreground"
      >
        <X className="size-3" weight="regular" aria-hidden="true" />
      </Button>
    </motion.aside>
  );
}

/**
 * Centered Raycast/Linear-inspired release update modal shown when a newer app
 * version is deployed, styled consistently for both Day (light) and Dark themes.
 */
export function AppUpdateBanner({
  currentVersion,
  availableVersion,
  highlights,
  isStudioContext = false,
  isReloading = false,
  onReload,
  onRemindLater,
  onDismiss,
}: AppUpdateBannerProps) {
  const prefersReducedMotion = useReducedMotion();
  const currentLabel = formatVersionLabel(currentVersion);
  const nextLabel = formatVersionLabel(availableVersion);
  const visibleHighlights = Array.isArray(highlights)
    ? highlights.filter(Boolean).slice(0, 3)
    : [];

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
        onClick={onRemindLater ?? onDismiss}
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
          "before:pointer-events-none before:absolute before:inset-x-8 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-foreground/15 before:to-transparent",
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
          <X className="size-3.5" weight="regular" aria-hidden="true" />
        </Button>

        <UpdatePreviewShowcase nextLabel={nextLabel} />

        <div className="flex flex-col items-center px-6 pt-3 pb-6 text-center">
          <h2 className="font-sans text-xl font-semibold tracking-tight text-foreground text-balance">
            New Version Available
          </h2>
          <p className="mt-2 max-w-[300px] font-sans text-[13px] leading-relaxed text-muted-foreground text-pretty">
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

          {visibleHighlights.length > 0 && (
            <div className="mt-4 w-full rounded-xl border border-border/75 bg-muted/30 px-3.5 py-2.5 text-left">
              <div className="mb-1.5 flex items-center gap-1.5">
                <Sparkle
                  className="size-3 text-muted-foreground"
                  weight="duotone"
                  aria-hidden="true"
                />
                <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  What&apos;s New
                </span>
              </div>
              <ul className="space-y-1">
                {visibleHighlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 font-sans text-[11px] leading-snug text-foreground/85"
                  >
                    <Check
                      className="mt-0.5 size-3 shrink-0 text-emerald-500"
                      weight="bold"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isStudioContext && (
            <p className="mt-3 font-sans text-[11px] text-muted-foreground">
              Your local Studio edits are preserved automatically on reload.
            </p>
          )}

          <div className="mt-5 flex flex-col items-center gap-1.5">
            <Button
              type="button"
              onClick={onReload}
              disabled={isReloading}
              className="h-9 rounded-lg px-4 font-sans text-xs font-medium bg-foreground text-background hover:bg-foreground/90 shadow-sm gap-1.5"
            >
              {isReloading ? (
                <>
                  <ArrowsClockwise
                    className="size-3.5 animate-spin"
                    weight="regular"
                    aria-hidden="true"
                  />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <span>Update Now</span>
                  <ArrowRight className="size-3.5" weight="regular" aria-hidden="true" />
                </>
              )}
            </Button>

            {onRemindLater && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onRemindLater}
                className="h-7 rounded-md px-2.5 font-sans text-[11px] text-muted-foreground hover:text-foreground"
              >
                Remind me later
              </Button>
            )}
          </div>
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
  initialHighlights?: string[];
  onReload?: () => void;
}

async function performHardReload(): Promise<void> {
  try {
    const cleanupTasks: Promise<unknown>[] = [];
    if (typeof window !== "undefined" && "caches" in window) {
      cleanupTasks.push(
        window.caches
          .keys()
          .then((keys) =>
            Promise.all(keys.map((key) => window.caches.delete(key)))
          )
          .catch(() => {})
      );
    }
    cleanupTasks.push(
      fetch(window.location.href, {
        cache: "reload",
        credentials: "same-origin",
      }).catch(() => {})
    );
    await Promise.race([
      Promise.allSettled(cleanupTasks),
      new Promise((resolve) => window.setTimeout(resolve, 750)),
    ]);
  } catch {
    // Proceed with browser reload even if cache revalidation fails.
  }
  window.location.reload();
}

/**
 * Polls `/api/version` in the background and surfaces a smart dual-mode
 * release notifier: a quiet corner pill in `/studio/*` and a centered
 * showcase modal elsewhere, with post-update toast confirmation and
 * multi-tab state sync.
 */
export function AppUpdateNotifier({
  currentVersion = APP_VERSION,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
  initialDelayMs = DEFAULT_INITIAL_DELAY_MS,
  initialAvailableVersion = null,
  initialHighlights,
  onReload,
}: AppUpdateNotifierProps) {
  const pathname = usePathname();
  const isHubRoute = pathname === "/";
  const isPreviewRoute = pathname?.startsWith("/preview") ?? false;
  const isStudioRoute = pathname?.startsWith("/studio") ?? false;

  const [availableVersion, setAvailableVersion] = useState<string | null>(() => {
    if (
      initialAvailableVersion &&
      isNewerVersion(currentVersion, initialAvailableVersion)
    ) {
      return initialAvailableVersion;
    }
    return null;
  });
  const [highlights, setHighlights] = useState<string[]>(
    () => initialHighlights ?? []
  );
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [displayMode, setDisplayMode] = useState<UpdateDisplayMode>(() =>
    isStudioRoute ? "pill" : "card"
  );
  const [isReloading, setIsReloading] = useState(false);
  const lastCheckAtRef = useRef<number>(0);
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Switch cleanly to non-intrusive pill mode when entering Studio unless
  // user explicitly clicked the pill to open the modal.
  useEffect(() => {
    if (isStudioRoute) {
      setDisplayMode("pill");
    }
  }, [isStudioRoute]);

  // Show confirmation toast once after completing an update reload, and restore
  // (or prune) any dismissed version for this session.
  useEffect(() => {
    try {
      const storedDismissed = window.sessionStorage.getItem(
        DISMISSED_STORAGE_KEY
      );
      if (storedDismissed) {
        const cmp = compareSemver(currentVersion, storedDismissed);
        if (cmp !== null && cmp >= 0) {
          window.sessionStorage.removeItem(DISMISSED_STORAGE_KEY);
          setDismissedVersion(null);
        } else {
          setDismissedVersion(storedDismissed);
        }
      }

      const updatedTarget = window.sessionStorage.getItem(
        UPDATED_TOAST_STORAGE_KEY
      );
      if (updatedTarget) {
        window.sessionStorage.removeItem(UPDATED_TOAST_STORAGE_KEY);
        const cmp = compareSemver(currentVersion, updatedTarget);
        if (cmp !== null && cmp >= 0) {
          toast.success(`Updated to ${formatVersionLabel(currentVersion)}`, {
            description:
              "You are running the latest version of Component Studio.",
          });
        }
      }
    } catch {
      // Ignore storage access failures in restricted browsing contexts.
    }
  }, [currentVersion]);

  // Multi-tab BroadcastChannel synchronization
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
      return;
    }

    const channel = new BroadcastChannel(UPDATE_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent<UpdateSyncMessage>) => {
      const payload = event.data;
      if (!payload || typeof payload !== "object") return;

      if (payload.type === "dismiss" && typeof payload.version === "string") {
        setDismissedVersion(payload.version);
        try {
          window.sessionStorage.setItem(DISMISSED_STORAGE_KEY, payload.version);
        } catch {
          // Ignore storage failures.
        }
      } else if (payload.type === "reload") {
        void performHardReload();
      }
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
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
          if (Array.isArray(data.highlights)) {
            setHighlights(
              data.highlights.filter((item): item is string => typeof item === "string")
            );
          }
        } else {
          setAvailableVersion(null);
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

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted && document.visibilityState === "visible") {
        void checkForUpdate(true);
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [checkForUpdate, initialDelayMs, isPreviewRoute, pollIntervalMs]);

  const handleReload = useCallback(() => {
    setIsReloading(true);
    try {
      window.sessionStorage.removeItem(DISMISSED_STORAGE_KEY);
      if (availableVersion) {
        window.sessionStorage.setItem(
          UPDATED_TOAST_STORAGE_KEY,
          availableVersion
        );
      }
    } catch {
      // Ignore storage access failures.
    }
    if (availableVersion) {
      channelRef.current?.postMessage({
        type: "reload",
        version: availableVersion,
      } satisfies UpdateSyncMessage);
    }
    if (onReload) {
      onReload();
      return;
    }
    void performHardReload();
  }, [availableVersion, onReload]);

  const handleDismiss = useCallback(() => {
    if (!availableVersion) return;
    setDismissedVersion(availableVersion);
    try {
      window.sessionStorage.setItem(DISMISSED_STORAGE_KEY, availableVersion);
    } catch {
      // Ignore storage access failures.
    }
    channelRef.current?.postMessage({
      type: "dismiss",
      version: availableVersion,
    } satisfies UpdateSyncMessage);
  }, [availableVersion]);

  const handleRemindLater = useCallback(() => {
    setDisplayMode("pill");
  }, []);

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
    <AnimatePresence mode="wait">
      {shouldShow && availableVersion ? (
        displayMode === "pill" ? (
          <AppUpdatePill
            key={`pill-${availableVersion}`}
            availableVersion={availableVersion}
            onOpenModal={() => setDisplayMode("modal")}
            onDismiss={handleDismiss}
          />
        ) : displayMode === "card" ? (
          <AppUpdateSidebarCard
            key={`card-${availableVersion}`}
            currentVersion={currentVersion}
            availableVersion={availableVersion}
            highlights={highlights}
            isSidebarRoute={isHubRoute}
            isReloading={isReloading}
            onReload={handleReload}
            onOpenModal={() => setDisplayMode("modal")}
            onDismiss={handleDismiss}
          />
        ) : (
          <AppUpdateBanner
            key={`modal-${availableVersion}`}
            currentVersion={currentVersion}
            availableVersion={availableVersion}
            highlights={highlights}
            isStudioContext={isStudioRoute}
            isReloading={isReloading}
            onReload={handleReload}
            onRemindLater={handleRemindLater}
            onDismiss={handleDismiss}
          />
        )
      ) : null}
    </AnimatePresence>
  );
}
