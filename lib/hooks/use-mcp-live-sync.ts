"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  formatMcpConflictToast,
  formatMcpReloadError,
  formatMcpReloadSuccess,
  formatMcpSyncToast,
} from "@/lib/toast-format";
import { useStudioStore } from "@/lib/store/studio-store";
import { getMcpActionSound, playStudioSound } from "@/lib/sound/studio-sounds";

export interface McpSyncBannerInfo {
  slug: string;
  action: "create" | "update" | "patch" | "restore" | "delete";
  version?: string;
  updatedAt: number;
  message: string;
}

const INITIAL_SKEW_BUFFER_MS = 5000;
const POLL_INTERVAL_MS = 3500;

async function fetchAndHydrateComponent(
  slug: string,
  options: { force?: boolean } = {}
): Promise<boolean> {
  const singleRes = await fetch(
    `/api/repo-sync?slug=${encodeURIComponent(slug)}`,
    { cache: "no-store" }
  );
  if (!singleRes.ok) return false;

  const singleData = await singleRes.json();
  if (!singleData?.component) return false;

  if (options.force && typeof useStudioStore.setState === "function") {
    // Clear the local dirty flag before hydrating so an explicit user reload
    // overrides conflicting unsaved edits even when local timestamps are newer.
    useStudioStore.setState((state) => {
      const existing = state.userComponents?.[singleData.component.id];
      if (!existing) return state;
      return {
        userComponents: {
          ...state.userComponents,
          [singleData.component.id]: {
            ...existing,
            savedInRepo: true,
          },
        },
      };
    });
  }

  useStudioStore.getState().hydrateSingleComponentFromServer(
    singleData.component,
    singleData.manifest?.variants,
    singleData.manifest?.activeVariantId
  );
  return true;
}

/**
 * Watches for real-time MCP updates (from Gemini, Cursor, Claude, or Antigravity)
 * and automatically hydrates the latest version into Studio or Hub without page reload.
 */
export function useMcpLiveSync(activeSlug?: string) {
  const [lastSyncedEvent, setLastSyncedEvent] = useState<McpSyncBannerInfo | null>(null);
  const lastTimestampRef = useRef<number>(Date.now() - INITIAL_SKEW_BUFFER_MS);
  const hasServerTimeRef = useRef<boolean>(false);
  const isPollingRef = useRef<boolean>(false);
  const activePollIdRef = useRef<number>(0);
  const pendingConflictKeyRef = useRef<string | null>(null);
  const notifiedConflictKeyRef = useRef<string | null>(null);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    pendingConflictKeyRef.current = null;
    notifiedConflictKeyRef.current = null;

    const showSyncedBanner = (event: McpSyncBannerInfo) => {
      if (cancelled) return;
      setLastSyncedEvent(event);
      playStudioSound(getMcpActionSound(event.action));
      const { title, description } = formatMcpSyncToast(event);
      toast.info(title, {
        id: `mcp-sync-${event.slug}-${event.updatedAt}`,
        description,
        duration: 4500,
      });
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = setTimeout(() => {
        setLastSyncedEvent(null);
      }, 4500);
    };

    const advanceCursor = (eventTimestamp: number, serverTime = 0) => {
      const baseline = hasServerTimeRef.current ? lastTimestampRef.current : 0;
      hasServerTimeRef.current = true;
      lastTimestampRef.current = Math.max(baseline, eventTimestamp, serverTime);
    };

    const notifyDirtyConflict = (newest: McpSyncBannerInfo) => {
      const conflictKey = `${newest.slug}:${newest.updatedAt}`;
      pendingConflictKeyRef.current = conflictKey;

      if (notifiedConflictKeyRef.current === conflictKey) {
        return;
      }
      notifiedConflictKeyRef.current = conflictKey;

      playStudioSound("mcp-conflict");
      const conflictContent = formatMcpConflictToast(newest);
      toast.warning(conflictContent.title, {
        id: `mcp-sync-conflict-${newest.slug}-${newest.updatedAt}`,
        description: conflictContent.description,
        duration: 12000,
        action: {
          label: "Reload",
          onClick: () => {
            void (async () => {
              try {
                const reloaded = await fetchAndHydrateComponent(newest.slug, {
                  force: true,
                });
                if (!reloaded) {
                  playStudioSound("error");
                  toast.error(formatMcpReloadError(newest.slug));
                  return;
                }
                advanceCursor(newest.updatedAt);
                pendingConflictKeyRef.current = null;
                setLastSyncedEvent(newest);
                if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
                dismissTimerRef.current = setTimeout(() => {
                  setLastSyncedEvent(null);
                }, 4500);
                playStudioSound(getMcpActionSound(newest.action));
                toast.success(formatMcpReloadSuccess(newest), {
                  id: `mcp-sync-${newest.slug}-${newest.updatedAt}`,
                  duration: 4500,
                });
              } catch {
                playStudioSound("error");
                toast.error(formatMcpReloadError(newest.slug));
              }
            })();
          },
        },
      });
    };

    const checkEvents = async () => {
      if (isPollingRef.current) return;
      if (typeof document !== "undefined" && document.hidden) return;

      isPollingRef.current = true;
      const pollId = ++activePollIdRef.current;

      try {
        const query = new URLSearchParams({
          mode: "events",
          since: String(lastTimestampRef.current),
        });
        if (activeSlug) {
          query.set("slug", activeSlug);
        }

        const res = await fetch(`/api/mcp?${query.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok || cancelled) return;

        const data = (await res.json()) as {
          events?: McpSyncBannerInfo[];
          serverTime?: number;
        };

        if (!Array.isArray(data.events) || data.events.length === 0) {
          if (typeof data.serverTime === "number") {
            if (!hasServerTimeRef.current) {
              hasServerTimeRef.current = true;
              lastTimestampRef.current = Math.max(
                0,
                data.serverTime - INITIAL_SKEW_BUFFER_MS
              );
            } else if (!pendingConflictKeyRef.current) {
              lastTimestampRef.current = Math.max(
                lastTimestampRef.current,
                data.serverTime
              );
            }
          }
          return;
        }

        const newest = data.events[0];
        const store = useStudioStore.getState();

        if (activeSlug && newest.slug === activeSlug && newest.action !== "delete") {
          if (store.repoSyncStatus === "dirty") {
            // Preserve unsaved local edits and keep cursor behind this event until resolved
            notifyDirtyConflict(newest);
            return;
          }

          pendingConflictKeyRef.current = null;
          notifiedConflictKeyRef.current = null;
          const hydrated = await fetchAndHydrateComponent(activeSlug);
          if (cancelled || !hydrated) return;
          advanceCursor(newest.updatedAt, data.serverTime || 0);
        } else {
          pendingConflictKeyRef.current = null;
          notifiedConflictKeyRef.current = null;
          // In Hub mode or when another component is created/updated, refresh summaries
          await store.hydrateFromProjectRepo?.();
          if (cancelled) return;
          advanceCursor(newest.updatedAt, data.serverTime || 0);
        }

        showSyncedBanner(newest);
      } catch {
        // Ignore transient network errors during background poll
      } finally {
        if (activePollIdRef.current === pollId) {
          isPollingRef.current = false;
        }
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        void checkEvents();
      }
    };
    const canListenVisibility =
      typeof document !== "undefined" &&
      typeof document.addEventListener === "function" &&
      typeof document.removeEventListener === "function";
    if (canListenVisibility) {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    const interval = setInterval(checkEvents, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      activePollIdRef.current += 1;
      isPollingRef.current = false;
      clearInterval(interval);
      if (canListenVisibility) {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [activeSlug]);

  return {
    lastSyncedEvent,
    dismissSyncEvent: () => setLastSyncedEvent(null),
  };
}
