"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { SettingsPageHeader } from "@/components/settings/settings-shell";
import { useSettingsTenant } from "@/components/settings/tenant-session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { hasRequiredRole } from "@/lib/auth/types";
import { Copy, KeyRound, Loader2, Lock, Plus } from "lucide-react";

type ApiKeyScope = "registry:read" | "registry:write" | "cli:sync" | "mcp:tools";

const AVAILABLE_SCOPES: Array<{
  value: ApiKeyScope;
  label: string;
  description: string;
}> = [
  {
    value: "registry:read",
    label: "registry:read",
    description: "Pull components & tokens",
  },
  {
    value: "registry:write",
    label: "registry:write",
    description: "Publish & update registry items",
  },
  {
    value: "cli:sync",
    label: "cli:sync",
    description: "Run cstudio sync & CI push",
  },
  {
    value: "mcp:tools",
    label: "mcp:tools",
    description: "Invoke hosted MCP server tools",
  },
];

interface OrgApiKeySummary {
  id: string;
  name: string;
  keyPrefix: string;
  workspaceId: string | null;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
}

export default function SettingsApiKeysPage() {
  const { snapshot } = useSettingsTenant();
  const activeOrg = snapshot.activeOrganization;
  const activeWs = snapshot.activeWorkspace;
  const canAdminOrg = hasRequiredRole(activeOrg?.role, "admin");

  const [apiKeys, setApiKeys] = useState<OrgApiKeySummary[]>([]);
  const [apiKeysLoading, setApiKeysLoading] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>(
    activeWs?.id || "all"
  );
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScope[]>([
    "registry:read",
    "registry:write",
    "cli:sync",
    "mcp:tools",
  ]);
  const [createdPlaintextKey, setCreatedPlaintextKey] = useState<string | null>(
    null
  );
  const [apiKeyActionId, setApiKeyActionId] = useState<string | null>(null);

  useEffect(() => {
    if (activeWs?.id) {
      setSelectedWorkspaceId(activeWs.id);
    }
  }, [activeWs?.id]);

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
    if (activeOrg?.id && canAdminOrg) {
      loadApiKeys(activeOrg.id);
    }
  }, [activeOrg?.id, canAdminOrg, loadApiKeys]);

  const toggleScope = (scope: ApiKeyScope, checked: boolean) => {
    setSelectedScopes((prev) => {
      if (checked) {
        return prev.includes(scope) ? prev : [...prev, scope];
      }
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item !== scope);
    });
  };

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
          workspaceId:
            selectedWorkspaceId && selectedWorkspaceId !== "all"
              ? selectedWorkspaceId
              : undefined,
          scopes: selectedScopes,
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

  const workspaceNameMap = new Map(
    snapshot.workspaces.map((ws) => [ws.id, ws.name])
  );

  return (
    <>
      <SettingsPageHeader
        title="API Keys"
        description={`Create and revoke scoped access tokens for the cstudio CLI, GitHub Actions, and MCP integrations in ${activeOrg?.name || "your organization"}.`}
      />

      {!canAdminOrg ? (
        <Card className="border-dashed shadow-none">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
              <CardTitle className="font-sans text-base">
                Admin or Owner access required
              </CardTitle>
            </div>
            <CardDescription className="font-sans text-xs">
              Only organization owners and admins can generate or revoke CLI,
              CI/CD, and MCP API keys.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          {createdPlaintextKey && (
            <Card className="border-emerald-500/35 bg-emerald-500/5 shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle className="font-sans text-sm text-emerald-700 dark:text-emerald-400">
                      New API Key Created (Shown Once)
                    </CardTitle>
                    <CardDescription className="font-sans text-xs">
                      Store this secret token securely. You will not be able to
                      view it again after leaving this page.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(createdPlaintextKey);
                      toast.success("API key copied.");
                    }}
                    className="h-8 rounded-md px-2.5 font-sans text-xs gap-1.5 shadow-none shrink-0"
                  >
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>Copy key</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <code className="block break-all rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">
                  {createdPlaintextKey}
                </code>
              </CardContent>
            </Card>
          )}

          {/* Create API Key Card */}
          <Card className="shadow-none">
            <form onSubmit={handleCreateApiKey}>
              <CardHeader>
                <CardTitle className="font-sans text-base">
                  Create CLI / MCP Key
                </CardTitle>
                <CardDescription className="font-sans text-xs">
                  Restrict token permissions to specific scopes and optionally
                  pin it to a single workspace.
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="portal-key-name"
                      className="font-sans text-xs font-medium"
                    >
                      Key label
                    </Label>
                    <Input
                      id="portal-key-name"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      placeholder="cstudio CI / GitHub Actions"
                      className="h-9 rounded-md font-sans text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="portal-key-workspace"
                      className="font-sans text-xs font-medium"
                    >
                      Workspace scope
                    </Label>
                    <Select
                      value={selectedWorkspaceId}
                      onValueChange={setSelectedWorkspaceId}
                    >
                      <SelectTrigger
                        id="portal-key-workspace"
                        className="h-9 rounded-md font-sans text-xs"
                      >
                        <SelectValue placeholder="Select workspace" />
                      </SelectTrigger>
                      <SelectContent className="font-sans text-xs">
                        <SelectItem value="all">All workspaces in org</SelectItem>
                        {snapshot.workspaces.map((ws) => (
                          <SelectItem key={ws.id} value={ws.id}>
                            {ws.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="font-sans text-xs font-medium">
                    Token permissions
                  </Label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {AVAILABLE_SCOPES.map((scope) => {
                      const checked = selectedScopes.includes(scope.value);
                      return (
                        <label
                          key={scope.value}
                          className="flex items-start gap-2.5 rounded-lg border border-border bg-background p-3 cursor-pointer hover:bg-muted/30"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(val) =>
                              toggleScope(scope.value, val === true)
                            }
                            className="mt-0.5"
                          />
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-medium text-foreground">
                              {scope.label}
                            </p>
                            <p className="font-sans text-xs text-muted-foreground">
                              {scope.description}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </CardContent>

              <CardFooter className="mt-6 border-t justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    apiKeyActionId === "create" || newKeyName.trim().length < 2
                  }
                  className="h-8 rounded-md px-3.5 font-sans text-xs gap-1.5 shadow-none"
                >
                  {apiKeyActionId === "create" ? (
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus className="size-3.5" aria-hidden="true" />
                  )}
                  <span>Generate token</span>
                </Button>
              </CardFooter>
            </form>
          </Card>

          {/* Active Keys List Card */}
          <Card className="shadow-none">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <CardTitle className="font-sans text-base">
                    Active Tokens ({apiKeys.length})
                  </CardTitle>
                  <CardDescription className="font-sans text-xs">
                    Revoke compromised or unused keys immediately.
                  </CardDescription>
                </div>
                {apiKeysLoading && (
                  <Loader2
                    className="size-4 animate-spin text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </div>
            </CardHeader>

            <CardContent>
              {apiKeys.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center font-sans text-xs text-muted-foreground">
                  No active API keys yet. Generate one for{" "}
                  <code className="font-mono text-[11px]">cstudio</code> CLI or
                  CI/CD sync.
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
                  {apiKeys.map((key) => {
                    const wsName = key.workspaceId
                      ? workspaceNameMap.get(key.workspaceId)
                      : null;
                    return (
                      <div
                        key={key.id}
                        className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <KeyRound
                              className="size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="truncate font-sans text-sm font-medium text-foreground">
                              {key.name}
                            </span>
                            <Badge variant="eyebrow">
                              <span className="font-mono">
                                {key.keyPrefix}•••
                              </span>
                            </Badge>
                            {wsName && (
                              <Badge
                                variant="outline"
                                className="rounded-sm px-1.5 py-0 text-[11px] font-sans"
                              >
                                {wsName}
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {key.scopes.map((scope) => (
                              <Badge
                                key={scope}
                                variant="secondary"
                                className="rounded-sm px-1.5 py-0 text-[10px] font-mono"
                              >
                                {scope}
                              </Badge>
                            ))}
                            {key.lastUsedAt && (
                              <span className="font-sans text-[11px] text-muted-foreground ml-1">
                                Last used{" "}
                                {new Date(key.lastUsedAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-end shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={apiKeyActionId === key.id}
                            onClick={() => handleRevokeApiKey(key.id)}
                            className="h-8 rounded-md px-2.5 font-sans text-xs text-muted-foreground hover:text-destructive"
                          >
                            Revoke
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
