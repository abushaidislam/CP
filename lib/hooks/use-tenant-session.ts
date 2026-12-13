"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { TenantContextSnapshot } from "@/lib/auth/types";
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/client";

const INITIAL_SNAPSHOT: TenantContextSnapshot = {
  authenticated: false,
  configured: false,
  user: null,
  activeOrganization: null,
  activeWorkspace: null,
  organizations: [],
  workspaces: [],
  pendingInvitesForUser: [],
};

export function useTenantSession() {
  const [snapshot, setSnapshot] =
    useState<TenantContextSnapshot>(INITIAL_SNAPSHOT);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/account", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) {
        setSnapshot((prev) => ({ ...prev, configured: isBrowserSupabaseConfigured() }));
        return;
      }
      const data = (await res.json()) as TenantContextSnapshot & {
        success?: boolean;
      };
      setSnapshot({
        authenticated: Boolean(data.authenticated),
        configured: Boolean(data.configured),
        user: data.user ?? null,
        activeOrganization: data.activeOrganization ?? null,
        activeWorkspace: data.activeWorkspace ?? null,
        organizations: Array.isArray(data.organizations)
          ? data.organizations
          : [],
        workspaces: Array.isArray(data.workspaces) ? data.workspaces : [],
        pendingInvitesForUser: Array.isArray(data.pendingInvitesForUser)
          ? data.pendingInvitesForUser
          : [],
      });
    } catch {
      // Keep previous snapshot on transient network failures
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!isBrowserSupabaseConfigured()) return;
    const supabase = createSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      refresh();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [refresh]);

  const applyAccountPatch = useCallback(
    async (payload: Record<string, unknown>, successMessage?: string) => {
      setIsMutating(true);
      try {
        const res = await fetch("/api/v1/account", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          toast.error(data.error || "Unable to update workspace settings.");
          return false;
        }
        setSnapshot({
          authenticated: Boolean(data.authenticated),
          configured: Boolean(data.configured),
          user: data.user ?? null,
          activeOrganization: data.activeOrganization ?? null,
          activeWorkspace: data.activeWorkspace ?? null,
          organizations: Array.isArray(data.organizations)
            ? data.organizations
            : [],
          workspaces: Array.isArray(data.workspaces) ? data.workspaces : [],
          pendingInvitesForUser: Array.isArray(data.pendingInvitesForUser)
            ? data.pendingInvitesForUser
            : [],
        });
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Network error while updating."
        );
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  const switchOrganization = useCallback(
    (organizationId: string) =>
      applyAccountPatch(
        { activeOrganizationId: organizationId },
        "Switched organization."
      ),
    [applyAccountPatch]
  );

  const switchWorkspace = useCallback(
    (workspaceId: string) =>
      applyAccountPatch(
        { activeWorkspaceId: workspaceId },
        "Switched workspace."
      ),
    [applyAccountPatch]
  );

  const updateProfile = useCallback(
    (fullName: string) =>
      applyAccountPatch({ fullName }, "Profile updated."),
    [applyAccountPatch]
  );

  const acceptInvite = useCallback(
    (acceptInviteId: string) =>
      applyAccountPatch({ acceptInviteId }, "Joined organization."),
    [applyAccountPatch]
  );

  const createOrganization = useCallback(
    async (name: string, slug?: string) => {
      setIsMutating(true);
      try {
        const res = await fetch("/api/v1/orgs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ name, slug }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          toast.error(data.error || "Failed to create organization.");
          return false;
        }
        setSnapshot({
          authenticated: Boolean(data.authenticated),
          configured: Boolean(data.configured),
          user: data.user ?? null,
          activeOrganization: data.activeOrganization ?? null,
          activeWorkspace: data.activeWorkspace ?? null,
          organizations: Array.isArray(data.organizations)
            ? data.organizations
            : [],
          workspaces: Array.isArray(data.workspaces) ? data.workspaces : [],
          pendingInvitesForUser: Array.isArray(data.pendingInvitesForUser)
            ? data.pendingInvitesForUser
            : [],
        });
        toast.success(`Organization "${name}" created.`);
        return true;
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to create organization."
        );
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  const createWorkspace = useCallback(
    async (
      orgId: string,
      input: {
        name: string;
        slug?: string;
        isClientPortal?: boolean;
        portalPublicRead?: boolean;
      }
    ) => {
      setIsMutating(true);
      try {
        const res = await fetch(`/api/v1/orgs/${orgId}/workspaces`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          toast.error(data.error || "Failed to create workspace.");
          return false;
        }
        setSnapshot({
          authenticated: Boolean(data.authenticated),
          configured: Boolean(data.configured),
          user: data.user ?? null,
          activeOrganization: data.activeOrganization ?? null,
          activeWorkspace: data.activeWorkspace ?? null,
          organizations: Array.isArray(data.organizations)
            ? data.organizations
            : [],
          workspaces: Array.isArray(data.workspaces) ? data.workspaces : [],
          pendingInvitesForUser: Array.isArray(data.pendingInvitesForUser)
            ? data.pendingInvitesForUser
            : [],
        });
        toast.success(`Workspace "${input.name}" created.`);
        return true;
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to create workspace."
        );
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!isBrowserSupabaseConfigured()) return;
    setIsMutating(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      await refresh();
      toast.success("Signed out.");
    } catch {
      toast.error("Failed to sign out.");
    } finally {
      setIsMutating(false);
    }
  }, [refresh]);

  return {
    snapshot,
    isLoading,
    isMutating,
    refresh,
    switchOrganization,
    switchWorkspace,
    updateProfile,
    acceptInvite,
    createOrganization,
    createWorkspace,
    signOut,
  };
}
