"use client";

import React, { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { hasRequiredRole, toTenantSlug } from "@/lib/auth/types";
import { Check, FolderKanban, Globe, Lock, Plus } from "lucide-react";

export default function SettingsWorkspacesPage() {
  const { snapshot, isMutating, createWorkspace, switchWorkspace } =
    useSettingsTenant();

  const [newWsName, setNewWsName] = useState("");
  const [newWsSlug, setNewWsSlug] = useState("");
  const [newWsClientPortal, setNewWsClientPortal] = useState(false);
  const [newWsPublicRead, setNewWsPublicRead] = useState(false);

  const activeOrg = snapshot.activeOrganization;
  const activeWs = snapshot.activeWorkspace;
  const canAdminOrg = hasRequiredRole(activeOrg?.role, "admin");

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || newWsName.trim().length < 2) return;
    const ok = await createWorkspace(activeOrg.id, {
      name: newWsName.trim(),
      slug: newWsSlug.trim() || undefined,
      isClientPortal: newWsClientPortal,
      portalPublicRead: newWsClientPortal ? newWsPublicRead : false,
    });
    if (ok) {
      setNewWsName("");
      setNewWsSlug("");
      setNewWsClientPortal(false);
      setNewWsPublicRead(false);
    }
  };

  return (
    <>
      <SettingsPageHeader
        title="Workspaces & Client Portals"
        description={`Manage isolated component workspaces and external client portals inside ${activeOrg?.name || "your organization"}.`}
      />

      {/* Workspaces List Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="font-sans text-base">
                Active Workspaces ({snapshot.workspaces.length})
              </CardTitle>
              <CardDescription className="font-sans text-xs">
                Switch workspaces to scope Component Studio registries, tokens,
                and CLI sync targets.
              </CardDescription>
            </div>
            {activeOrg && (
              <Badge
                variant="secondary"
                className="font-mono normal-case text-xs"
              >
                @{activeOrg.slug}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {snapshot.workspaces.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center font-sans text-xs text-muted-foreground">
              No workspaces found in this organization yet.
            </div>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
              {snapshot.workspaces.map((ws) => {
                const isCurrent = ws.id === activeWs?.id;
                return (
                  <div
                    key={ws.id}
                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
                        {ws.isClientPortal ? (
                          <Globe className="size-4" aria-hidden="true" />
                        ) : (
                          <FolderKanban className="size-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-sans text-sm font-medium text-foreground">
                            {ws.name}
                          </span>
                          {ws.isClientPortal && (
                            <Badge
                              variant="outline"
                              className="rounded-sm px-1.5 py-0 text-[11px] font-sans gap-1"
                            >
                              <Globe className="size-3" aria-hidden="true" />
                              <span>Client Portal</span>
                            </Badge>
                          )}
                          {ws.isClientPortal && ws.portalPublicRead && (
                            <Badge
                              variant="blue"
                              className="rounded-sm px-1.5 py-0 text-[11px] font-sans"
                            >
                              Public Read
                            </Badge>
                          )}
                          {isCurrent && (
                            <Badge
                              variant="success"
                              className="rounded-sm px-1.5 py-0 text-[11px] font-sans"
                            >
                              Active
                            </Badge>
                          )}
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                          /{ws.slug} · branch: {ws.defaultBranch}
                          {ws.customDomain ? ` · ${ws.customDomain}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end shrink-0">
                      {!isCurrent ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isMutating}
                          onClick={() => switchWorkspace(ws.id)}
                          className="h-8 rounded-md px-3 font-sans text-xs"
                        >
                          Switch workspace
                        </Button>
                      ) : (
                        <span className="flex items-center gap-1.5 font-sans text-xs font-medium text-muted-foreground px-2">
                          <Check className="size-3.5 text-emerald-500" aria-hidden="true" />
                          <span>Current</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Workspace Card */}
      <Card>
        <form onSubmit={handleCreateWorkspace} className="flex flex-col gap-6">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="font-sans text-base">
                  Create Workspace
                </CardTitle>
                <CardDescription className="font-sans text-xs">
                  Separate design systems by product, client, or environment.
                </CardDescription>
              </div>
              {!canAdminOrg && (
                <Badge variant="outline" className="text-xs gap-1">
                  <Lock className="size-3" aria-hidden="true" />
                  <span>Admin or Owner required</span>
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="portal-new-ws-name"
                  className="font-sans text-xs font-medium"
                >
                  Workspace name
                </Label>
                <Input
                  id="portal-new-ws-name"
                  disabled={!canAdminOrg}
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="Client Design Portal"
                  className="h-9 rounded-md font-sans text-xs"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="portal-new-ws-slug"
                  className="font-sans text-xs font-medium"
                >
                  Workspace slug
                </Label>
                <Input
                  id="portal-new-ws-slug"
                  disabled={!canAdminOrg}
                  value={newWsSlug}
                  onChange={(e) => setNewWsSlug(e.target.value)}
                  placeholder={toTenantSlug(newWsName) || "client-portal"}
                  className="h-9 rounded-md font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/20 px-4 py-3">
              <div className="space-y-0.5">
                <Label
                  htmlFor="portal-ws-client-mode"
                  className="font-sans text-xs font-medium text-foreground cursor-pointer"
                >
                  Agency Client Portal Mode
                </Label>
                <p className="font-sans text-xs text-muted-foreground">
                  Provision a shared design-system portal tailored for external
                  client review.
                </p>
              </div>
              <Switch
                id="portal-ws-client-mode"
                disabled={!canAdminOrg}
                checked={newWsClientPortal}
                onCheckedChange={(checked) => {
                  setNewWsClientPortal(checked);
                  if (!checked) setNewWsPublicRead(false);
                }}
              />
            </div>

            {newWsClientPortal && (
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/20 px-4 py-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="portal-ws-public-read"
                    className="font-sans text-xs font-medium text-foreground cursor-pointer"
                  >
                    Allow Public Read Access
                  </Label>
                  <p className="font-sans text-xs text-muted-foreground">
                    Allow unauthenticated clients to browse published portal
                    components read-only.
                  </p>
                </div>
                <Switch
                  id="portal-ws-public-read"
                  disabled={!canAdminOrg}
                  checked={newWsPublicRead}
                  onCheckedChange={setNewWsPublicRead}
                />
              </div>
            )}
          </CardContent>

          <CardFooter className="border-t justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={
                !canAdminOrg || isMutating || newWsName.trim().length < 2
              }
              className="h-8 rounded-md px-3 font-sans text-xs gap-1.5"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Create workspace</span>
            </Button>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}
