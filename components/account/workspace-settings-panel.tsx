"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  hasRequiredRole,
  toTenantSlug,
  type OrganizationInvite,
  type OrganizationMember,
  type OrganizationRole,
  type TenantContextSnapshot,
} from "@/lib/auth/types";
import type { UsageLedgerEventSummary } from "@/app/api/v1/orgs/[orgId]/usage/route";
import type { AiMonthlyQuotaSummary } from "@/lib/security/ai-quota";
import { AiUsageCard } from "./ai-usage-card";
import {
  Building2,
  Check,
  Copy,
  FolderKanban,
  Globe,
  KeyRound,
  Loader2,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

export type WorkspaceSettingsTab = "general" | "workspaces" | "members" | "keys";

interface OrgApiKeySummary {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
}

export interface WorkspaceSettingsPanelProps {
  snapshot: TenantContextSnapshot;
  isMutating?: boolean;
  defaultTab?: WorkspaceSettingsTab;
  onUpdateProfile: (fullName: string) => Promise<boolean>;
  onCreateOrganization: (name: string, slug?: string) => Promise<boolean>;
  onCreateWorkspace: (
    orgId: string,
    input: {
      name: string;
      slug?: string;
      isClientPortal?: boolean;
      portalPublicRead?: boolean;
    }
  ) => Promise<boolean>;
  onSwitchWorkspace: (workspaceId: string) => Promise<boolean>;
  onAcceptInvite: (inviteId: string) => Promise<boolean>;
}

export function WorkspaceSettingsPanel({
  snapshot,
  isMutating = false,
  defaultTab = "general",
  onUpdateProfile,
  onCreateOrganization,
  onCreateWorkspace,
  onSwitchWorkspace,
  onAcceptInvite,
}: WorkspaceSettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceSettingsTab>(defaultTab);
  const [fullName, setFullName] = useState(snapshot.user?.fullName || "");
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgSlug, setNewOrgSlug] = useState("");

  const [newWsName, setNewWsName] = useState("");
  const [newWsSlug, setNewWsSlug] = useState("");
  const [newWsClientPortal, setNewWsClientPortal] = useState(false);

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invites, setInvites] = useState<OrganizationInvite[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<Exclude<OrganizationRole, "owner">>("editor");
  const [memberActionId, setMemberActionId] = useState<string | null>(null);

  const [apiKeys, setApiKeys] = useState<OrgApiKeySummary[]>([]);
  const [apiKeysLoading, setApiKeysLoading] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdPlaintextKey, setCreatedPlaintextKey] = useState<string | null>(
    null
  );
  const [apiKeyActionId, setApiKeyActionId] = useState<string | null>(null);

  const [usageQuota, setUsageQuota] = useState<AiMonthlyQuotaSummary | null>(
    null
  );
  const [usageRateLimits, setUsageRateLimits] = useState<{
    aiPerMin: number;
    mcpPerMin: number;
    registryPerMin: number;
  } | null>(null);
  const [usageEvents, setUsageEvents] = useState<UsageLedgerEventSummary[]>([]);
  const [usageLoading, setUsageLoading] = useState(false);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    setFullName(snapshot.user?.fullName || "");
  }, [snapshot.user?.fullName]);

  const activeOrg = snapshot.activeOrganization;
  const activeWs = snapshot.activeWorkspace;
  const canAdminOrg = hasRequiredRole(activeOrg?.role, "admin");

  const loadUsage = useCallback(async (orgId: string) => {
    setUsageLoading(true);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/usage`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setUsageQuota(data.quota ?? null);
        setUsageRateLimits(data.rateLimits ?? null);
        setUsageEvents(
          Array.isArray(data.recentEvents) ? data.recentEvents : []
        );
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setUsageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeOrg?.id || activeTab !== "general") return;
    loadUsage(activeOrg.id);
    const onFocus = () => loadUsage(activeOrg.id);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [activeOrg?.id, activeTab, loadUsage]);

  const loadMembers = useCallback(async (orgId: string) => {
    setMembersLoading(true);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/members`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setMembers(Array.isArray(data.members) ? data.members : []);
        setInvites(Array.isArray(data.invites) ? data.invites : []);
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setMembersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeOrg?.id && activeTab === "members") {
      loadMembers(activeOrg.id);
    }
  }, [activeOrg?.id, activeTab, loadMembers]);

  const loadApiKeys = useCallback(async (orgId: string) => {
    setApiKeysLoading(true);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/api-keys`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setApiKeys(Array.isArray(data.apiKeys) ? data.apiKeys : []);
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setApiKeysLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeOrg?.id && activeTab === "keys" && canAdminOrg) {
      loadApiKeys(activeOrg.id);
    }
  }, [activeOrg?.id, activeTab, canAdminOrg, loadApiKeys]);

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || !canAdminOrg) return;
    const cleanName = newKeyName.trim();
    if (cleanName.length < 2) {
      toast.error("Key name must be at least 2 characters.");
      return;
    }
    setApiKeyActionId("create");
    try {
      const res = await fetch(`/api/v1/orgs/${activeOrg.id}/api-keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: cleanName,
          workspaceId: activeWs?.id,
          scopes: ["registry:read", "registry:write", "cli:sync", "mcp:tools"],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to generate API key.");
        return;
      }
      setCreatedPlaintextKey(data.plaintextKey || null);
      setNewKeyName("");
      toast.success("API key generated. Copy it now—it will not be shown again.");
      await loadApiKeys(activeOrg.id);
    } catch {
      toast.error("Network error while creating API key.");
    } finally {
      setApiKeyActionId(null);
    }
  };

  const handleRevokeApiKey = async (keyId: string) => {
    if (!activeOrg || !canAdminOrg) return;
    setApiKeyActionId(keyId);
    try {
      const res = await fetch(
        `/api/v1/orgs/${activeOrg.id}/api-keys?keyId=${encodeURIComponent(keyId)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to revoke API key.");
        return;
      }
      toast.success("API key revoked.");
      await loadApiKeys(activeOrg.id);
    } catch {
      toast.error("Network error while revoking API key.");
    } finally {
      setApiKeyActionId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = fullName.trim();
    if (!clean) {
      toast.error("Display name cannot be empty.");
      return;
    }
    await onUpdateProfile(clean);
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newOrgName.trim();
    if (clean.length < 2) {
      toast.error("Organization name must be at least 2 characters.");
      return;
    }
    const ok = await onCreateOrganization(
      clean,
      newOrgSlug.trim() || undefined
    );
    if (ok) {
      setNewOrgName("");
      setNewOrgSlug("");
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg) return;
    const clean = newWsName.trim();
    if (clean.length < 2) {
      toast.error("Workspace name must be at least 2 characters.");
      return;
    }
    const ok = await onCreateWorkspace(activeOrg.id, {
      name: clean,
      slug: newWsSlug.trim() || undefined,
      isClientPortal: newWsClientPortal,
      portalPublicRead: false,
    });
    if (ok) {
      setNewWsName("");
      setNewWsSlug("");
      setNewWsClientPortal(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg) return;
    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail) return;

    setMemberActionId("invite");
    try {
      const res = await fetch(`/api/v1/orgs/${activeOrg.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: cleanEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to send invite.");
        return;
      }
      toast.success(`Invited ${cleanEmail} as ${inviteRole}.`);
      setInviteEmail("");
      await loadMembers(activeOrg.id);
    } catch {
      toast.error("Network error while sending invite.");
    } finally {
      setMemberActionId(null);
    }
  };

  const handleChangeMemberRole = async (
    membershipId: string,
    role: OrganizationRole
  ) => {
    if (!activeOrg) return;
    setMemberActionId(membershipId);
    try {
      const res = await fetch(`/api/v1/orgs/${activeOrg.id}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ membershipId, role }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to update role.");
        return;
      }
      toast.success("Member role updated.");
      await loadMembers(activeOrg.id);
    } catch {
      toast.error("Network error while updating role.");
    } finally {
      setMemberActionId(null);
    }
  };

  const handleDeleteMemberOrInvite = async (opts: {
    membershipId?: string;
    inviteId?: string;
  }) => {
    if (!activeOrg) return;
    const query = opts.inviteId
      ? `inviteId=${encodeURIComponent(opts.inviteId)}`
      : `membershipId=${encodeURIComponent(opts.membershipId || "")}`;
    setMemberActionId(opts.inviteId || opts.membershipId || null);
    try {
      const res = await fetch(`/api/v1/orgs/${activeOrg.id}/members?${query}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to update membership.");
        return;
      }
      toast.success(opts.inviteId ? "Invite revoked." : "Member removed.");
      await loadMembers(activeOrg.id);
    } catch {
      toast.error("Network error while updating membership.");
    } finally {
      setMemberActionId(null);
    }
  };

  if (!snapshot.authenticated || !snapshot.user) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center font-sans">
        <p className="text-sm font-medium text-foreground">
          Sign in to manage organizations and teammates
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Create shared workspaces, client portals, and role-based access
          controls.
        </p>
      </div>
    );
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={(val) => setActiveTab(val as WorkspaceSettingsTab)}
      className="w-full font-sans"
    >
      <TabsList className="grid w-full grid-cols-4 h-9 rounded-md bg-muted/60 p-1">
        <TabsTrigger
          value="general"
          className="h-7 rounded-sm font-sans text-xs gap-1.5"
        >
          <Building2 className="size-3.5" aria-hidden="true" />
          <span>General</span>
        </TabsTrigger>
        <TabsTrigger
          value="workspaces"
          className="h-7 rounded-sm font-sans text-xs gap-1.5"
        >
          <FolderKanban className="size-3.5" aria-hidden="true" />
          <span>Workspaces</span>
        </TabsTrigger>
        <TabsTrigger
          value="members"
          className="h-7 rounded-sm font-sans text-xs gap-1.5"
        >
          <Users className="size-3.5" aria-hidden="true" />
          <span>Members</span>
        </TabsTrigger>
        <TabsTrigger
          value="keys"
          className="h-7 rounded-sm font-sans text-xs gap-1.5"
        >
          <KeyRound className="size-3.5" aria-hidden="true" />
          <span>API Keys</span>
        </TabsTrigger>
      </TabsList>

      {/* TAB 1: Profile & Organizations */}
      <TabsContent value="general" className="mt-4 flex flex-col gap-5">
        {snapshot.pendingInvitesForUser.length > 0 && (
          <div className="rounded-lg border border-sky-500/25 bg-sky-500/5 p-3.5 flex flex-col gap-2.5">
            <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-sky-600 dark:text-sky-400">
              Pending Invitations
            </span>
            {snapshot.pendingInvitesForUser.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-sans text-xs font-medium text-foreground">
                    {inv.organizationName || "Organization"}
                  </p>
                  <p className="font-sans text-[11px] text-muted-foreground">
                    Invited as{" "}
                    <span className="capitalize font-medium">{inv.role}</span>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => onAcceptInvite(inv.id)}
                  className="h-7 rounded-md px-2.5 font-sans text-xs shadow-none"
                >
                  Accept
                </Button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              Profile
            </span>
            {activeOrg && (
              <div className="flex items-center gap-1.5">
                <Badge variant="eyebrow">@{activeOrg.slug}</Badge>
                <Badge variant="secondary" className="capitalize text-[11px]">
                  {activeOrg.planTier}
                </Badge>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="settings-full-name"
                className="font-sans text-xs font-medium"
              >
                Display name
              </Label>
              <Input
                id="settings-full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="h-9 rounded-md font-sans text-xs"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="settings-email"
                className="font-sans text-xs font-medium"
              >
                Email
              </Label>
              <Input
                id="settings-email"
                value={snapshot.user.email || ""}
                disabled
                className="h-9 rounded-md font-sans text-xs bg-muted/40 text-muted-foreground"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isMutating}
              className="h-8 rounded-md px-3 font-sans text-xs shadow-none"
            >
              Save profile
            </Button>
          </div>
        </form>

        <Separator />

        <AiUsageCard
          quota={usageQuota}
          rateLimits={usageRateLimits}
          recentEvents={usageEvents}
          isLoading={usageLoading}
          onRefresh={activeOrg ? () => loadUsage(activeOrg.id) : undefined}
        />

        <Separator />

        <form onSubmit={handleCreateOrg} className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              New Organization
            </span>
            <p className="font-sans text-xs text-muted-foreground">
              Create a dedicated team or agency organization with its own
              isolated registries.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="new-org-name"
                className="font-sans text-xs font-medium"
              >
                Organization name
              </Label>
              <Input
                id="new-org-name"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Acme Design Studio"
                className="h-9 rounded-md font-sans text-xs"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="new-org-slug"
                className="font-sans text-xs font-medium"
              >
                Namespace slug
              </Label>
              <Input
                id="new-org-slug"
                value={newOrgSlug}
                onChange={(e) => setNewOrgSlug(e.target.value)}
                placeholder={toTenantSlug(newOrgName) || "acme-studio"}
                className="h-9 rounded-md font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={isMutating || newOrgName.trim().length < 2}
              className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Create organization</span>
            </Button>
          </div>
        </form>
      </TabsContent>

      {/* TAB 2: Workspaces */}
      <TabsContent value="workspaces" className="mt-4 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
            Workspaces in {activeOrg?.name || "Organization"}
          </span>

          <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
            {snapshot.workspaces.map((ws) => {
              const isCurrent = ws.id === activeWs?.id;
              return (
                <div
                  key={ws.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-sans text-xs font-medium text-foreground">
                        {ws.name}
                      </span>
                      {ws.isClientPortal && (
                        <Badge
                          variant="outline"
                          className="rounded-sm px-1.5 py-0 text-[10px] font-sans gap-1"
                        >
                          <Globe className="size-2.5" aria-hidden="true" />
                          <span>Client Portal</span>
                        </Badge>
                      )}
                      {isCurrent && (
                        <Badge
                          variant="success"
                          className="rounded-sm px-1.5 py-0 text-[10px] font-sans"
                        >
                          Active
                        </Badge>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      /{ws.slug} · branch: {ws.defaultBranch}
                    </span>
                  </div>

                  {!isCurrent ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isMutating}
                      onClick={() => onSwitchWorkspace(ws.id)}
                      className="h-7 rounded-md px-2.5 font-sans text-xs shadow-none"
                    >
                      Switch
                    </Button>
                  ) : (
                    <span className="flex items-center gap-1 font-sans text-xs text-muted-foreground px-2">
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Current</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <Separator />

        <form onSubmit={handleCreateWorkspace} className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              Create Workspace
            </span>
            {!canAdminOrg && (
              <Badge variant="outline" className="text-[10px] font-sans">
                Admin or Owner required
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="new-ws-name"
                className="font-sans text-xs font-medium"
              >
                Workspace name
              </Label>
              <Input
                id="new-ws-name"
                disabled={!canAdminOrg}
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                placeholder="Client Design Portal"
                className="h-9 rounded-md font-sans text-xs"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="new-ws-slug"
                className="font-sans text-xs font-medium"
              >
                Workspace slug
              </Label>
              <Input
                id="new-ws-slug"
                disabled={!canAdminOrg}
                value={newWsSlug}
                onChange={(e) => setNewWsSlug(e.target.value)}
                placeholder={toTenantSlug(newWsName) || "client-portal"}
                className="h-9 rounded-md font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border border-border bg-muted/20 px-3 py-2.5">
            <div className="space-y-0.5">
              <Label
                htmlFor="ws-portal-switch"
                className="font-sans text-xs font-medium text-foreground cursor-pointer"
              >
                Agency Client Portal Mode
              </Label>
              <p className="font-sans text-[11px] text-muted-foreground">
                Provision a shared design-system portal for external clients.
              </p>
            </div>
            <Switch
              id="ws-portal-switch"
              disabled={!canAdminOrg}
              checked={newWsClientPortal}
              onCheckedChange={setNewWsClientPortal}
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={
                !canAdminOrg || isMutating || newWsName.trim().length < 2
              }
              className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Add workspace</span>
            </Button>
          </div>
        </form>
      </TabsContent>

      {/* TAB 3: Members & Roles */}
      <TabsContent value="members" className="mt-4 flex flex-col gap-4">
        {canAdminOrg && (
          <form onSubmit={handleInviteMember} className="flex flex-col gap-2.5">
            <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              Invite Teammate
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                aria-label="Teammate email"
                className="h-9 flex-1 rounded-md font-sans text-xs"
              />
              <Select
                value={inviteRole}
                onValueChange={(val) =>
                  setInviteRole(val as Exclude<OrganizationRole, "owner">)
                }
              >
                <SelectTrigger className="h-9 w-full sm:w-28 rounded-md font-sans text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="font-sans text-xs">
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="submit"
                size="sm"
                disabled={memberActionId === "invite" || !inviteEmail.trim()}
                className="h-9 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none shrink-0"
              >
                {memberActionId === "invite" ? (
                  <Loader2
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <UserPlus className="size-3.5" aria-hidden="true" />
                )}
                <span>Invite</span>
              </Button>
            </div>
          </form>
        )}

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              Members ({members.length})
            </span>
            {membersLoading && (
              <Loader2
                className="size-3.5 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
            {members.map((member) => {
              const isSelf = member.userId === snapshot.user?.id;
              const initials = (
                member.fullName ||
                member.email ||
                "U"
              )
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar className="size-7 rounded-md border border-border/70 shrink-0">
                      {member.avatarUrl && (
                        <AvatarImage
                          src={member.avatarUrl}
                          alt={member.fullName || "Member"}
                        />
                      )}
                      <AvatarFallback className="rounded-md bg-muted font-sans text-[11px] font-medium">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-sans text-xs font-medium text-foreground">
                          {member.fullName || member.email || "Member"}
                        </span>
                        {isSelf && (
                          <Badge
                            variant="outline"
                            className="rounded-sm px-1 py-0 text-[10px] font-sans"
                          >
                            You
                          </Badge>
                        )}
                      </div>
                      {member.email && (
                        <p className="truncate font-sans text-[11px] text-muted-foreground">
                          {member.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {canAdminOrg &&
                    !(
                      member.role === "owner" && activeOrg?.role !== "owner"
                    ) ? (
                      <Select
                        value={member.role}
                        disabled={memberActionId === member.id}
                        onValueChange={(val) =>
                          handleChangeMemberRole(
                            member.id,
                            val as OrganizationRole
                          )
                        }
                      >
                        <SelectTrigger className="h-7 w-24 rounded-md font-sans text-xs capitalize">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="font-sans text-xs">
                          {activeOrg?.role === "owner" && (
                            <SelectItem value="owner">Owner</SelectItem>
                          )}
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="editor">Editor</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge
                        variant="secondary"
                        className="rounded-sm px-2 py-0.5 text-[11px] font-sans capitalize"
                      >
                        {member.role}
                      </Badge>
                    )}

                    {canAdminOrg && !isSelf && member.role !== "owner" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={memberActionId === member.id}
                        onClick={() =>
                          handleDeleteMemberOrInvite({
                            membershipId: member.id,
                          })
                        }
                        aria-label={`Remove ${member.fullName || member.email || "member"}`}
                        className="size-7 rounded-md text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {invites.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
              Pending Invites ({invites.length})
            </span>
            <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-sans text-xs text-foreground">
                      {inv.email}
                    </p>
                    <p className="font-sans text-[11px] text-muted-foreground capitalize">
                      Role: {inv.role}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={memberActionId === inv.id}
                    onClick={() =>
                      handleDeleteMemberOrInvite({ inviteId: inv.id })
                    }
                    className="h-7 rounded-md px-2 font-sans text-xs text-muted-foreground hover:text-destructive"
                  >
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </TabsContent>

      {/* TAB 4: Scoped API Keys */}
      <TabsContent value="keys" className="mt-4 flex flex-col gap-4">
        {!canAdminOrg ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/20 p-5 text-center font-sans">
            <p className="text-xs font-medium text-foreground">
              Admin or Owner access required
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Only organization owners and admins can manage CLI and CI API
              keys.
            </p>
          </div>
        ) : (
          <>
            {createdPlaintextKey && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-emerald-700 dark:text-emerald-400">
                    New API Key (Shown Once)
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(createdPlaintextKey);
                      toast.success("API key copied.");
                    }}
                    className="h-6 px-2 rounded-sm font-sans text-[11px] gap-1"
                  >
                    <Copy className="size-3" aria-hidden="true" />
                    <span>Copy</span>
                  </Button>
                </div>
                <code className="block break-all rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground">
                  {createdPlaintextKey}
                </code>
              </div>
            )}

            <form onSubmit={handleCreateApiKey} className="flex flex-col gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                Create CLI / MCP Key
              </span>
              <div className="flex gap-2">
                <Input
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="cstudio CI / GitHub Actions"
                  aria-label="API key label"
                  className="h-9 flex-1 rounded-md font-sans text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    apiKeyActionId === "create" || newKeyName.trim().length < 2
                  }
                  className="h-9 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none shrink-0"
                >
                  {apiKeyActionId === "create" ? (
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus className="size-3.5" aria-hidden="true" />
                  )}
                  <span>Generate</span>
                </Button>
              </div>
            </form>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                  Active Keys ({apiKeys.length})
                </span>
                {apiKeysLoading && (
                  <Loader2
                    className="size-3.5 animate-spin text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </div>

              {apiKeys.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center font-sans text-xs text-muted-foreground">
                  No active API keys yet. Generate one for{" "}
                  <code className="font-mono text-[11px]">cstudio</code> CLI or
                  CI/CD sync.
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
                  {apiKeys.map((key) => (
                    <div
                      key={key.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-sans text-xs font-medium text-foreground">
                            {key.name}
                          </span>
                          <Badge variant="eyebrow">{key.keyPrefix}•••</Badge>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {key.scopes.map((scope) => (
                            <Badge
                              key={scope}
                              variant="secondary"
                              className="rounded-sm px-1.5 py-0 text-[10px] font-sans"
                            >
                              {scope}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={apiKeyActionId === key.id}
                        onClick={() => handleRevokeApiKey(key.id)}
                        className="h-7 rounded-md px-2 font-sans text-xs text-muted-foreground hover:text-destructive shrink-0"
                      >
                        Revoke
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </TabsContent>
    </Tabs>
  );
}
