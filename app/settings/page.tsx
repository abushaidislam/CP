"use client";

import React, { useState } from "react";
import Link from "next/link";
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
import { toTenantSlug } from "@/lib/auth/types";
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  FolderKanban,
  KeyRound,
  Plus,
  User,
  Users,
} from "lucide-react";

export default function SettingsOverviewPage() {
  const {
    snapshot,
    isMutating,
    switchOrganization,
    createOrganization,
  } = useSettingsTenant();
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgSlug, setNewOrgSlug] = useState("");

  const activeOrg = snapshot.activeOrganization;
  const activeWs = snapshot.activeWorkspace;

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newOrgName.trim().length < 2) return;
    const ok = await createOrganization(
      newOrgName.trim(),
      newOrgSlug.trim() || undefined
    );
    if (ok) {
      setNewOrgName("");
      setNewOrgSlug("");
    }
  };

  return (
    <>
      <SettingsPageHeader
        title="Organization General"
        description="Manage your active team namespace, switch organizations, or create a new studio."
        actions={
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
            >
              <Link href="/settings/profile">
                <User className="size-3.5" aria-hidden="true" />
                <span>Profile</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
            >
              <Link href="/settings/workspaces">
                <FolderKanban className="size-3.5" aria-hidden="true" />
                <span>Manage workspaces</span>
              </Link>
            </Button>
          </div>
        }
      />

      {/* Active Organization Overview Card */}
      <Card className="shadow-none">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="font-sans text-base">
                {activeOrg?.name || "Active Organization"}
              </CardTitle>
              <CardDescription className="font-sans text-xs">
                Isolated component registries, workspace portals, and billing
                belong to this organization.
              </CardDescription>
            </div>
            {activeOrg && (
              <div className="flex items-center gap-1.5">
                <Badge variant="eyebrow">
                  <span className="font-mono">@{activeOrg.slug}</span>
                </Badge>
                <Badge variant="secondary" className="capitalize text-xs">
                  {activeOrg.planTier}
                </Badge>
                <Badge variant="outline" className="capitalize text-xs">
                  {activeOrg.role}
                </Badge>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/settings/workspaces"
            className="group rounded-lg border border-border bg-background p-3.5 transition-colors hover:bg-muted/40"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-sans font-medium">Workspaces</span>
              <FolderKanban className="size-3.5" aria-hidden="true" />
            </div>
            <p className="mt-2 font-sans text-lg font-semibold tabular-nums text-foreground">
              {snapshot.workspaces.length}
            </p>
            <p className="mt-0.5 truncate font-sans text-xs text-muted-foreground">
              Active: {activeWs?.name || "Default"}
            </p>
          </Link>

          <Link
            href="/settings/members"
            className="group rounded-lg border border-border bg-background p-3.5 transition-colors hover:bg-muted/40"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-sans font-medium">Team &amp; Access</span>
              <Users className="size-3.5" aria-hidden="true" />
            </div>
            <p className="mt-2 font-sans text-sm font-semibold text-foreground flex items-center gap-1">
              <span>Roles &amp; Invites</span>
              <ArrowRight
                className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </p>
            <p className="mt-0.5 font-sans text-xs text-muted-foreground">
              Manage owner, admin, editor &amp; viewer roles
            </p>
          </Link>

          <Link
            href="/settings/usage"
            className="group rounded-lg border border-border bg-background p-3.5 transition-colors hover:bg-muted/40"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-sans font-medium">AI Credits &amp; Keys</span>
              <Activity className="size-3.5" aria-hidden="true" />
            </div>
            <p className="mt-2 font-sans text-sm font-semibold text-foreground flex items-center gap-1">
              <span>Quotas &amp; Ledger</span>
              <ArrowRight
                className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </p>
            <p className="mt-0.5 font-sans text-xs text-muted-foreground">
              Inspect monthly usage &amp; rate limits
            </p>
          </Link>
        </CardContent>

        <CardFooter className="border-t justify-between gap-2">
          <span className="font-sans text-xs text-muted-foreground">
            {activeOrg?.customDomain ? (
              <>
                Custom domain:{" "}
                <span className="font-mono text-foreground">
                  {activeOrg.customDomain}
                </span>
              </>
            ) : (
              "Need CLI or CI/CD automation for this organization?"
            )}
          </span>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 rounded-md px-2.5 font-sans text-xs gap-1.5"
          >
            <Link href="/settings/api-keys">
              <KeyRound className="size-3.5" aria-hidden="true" />
              <span>Manage API keys</span>
            </Link>
          </Button>
        </CardFooter>
      </Card>

      {/* Switch Organizations Card */}
      {snapshot.organizations.length > 0 && (
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="font-sans text-base">
              Your Organizations
            </CardTitle>
            <CardDescription className="font-sans text-xs">
              Switch your active team context across all Studio registries and
              dashboards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
              {snapshot.organizations.map((org) => {
                const isCurrent = org.id === activeOrg?.id;
                return (
                  <div
                    key={org.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-muted-foreground">
                        <Building2 className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-sans text-sm font-medium text-foreground">
                            {org.name}
                          </span>
                          <Badge
                            variant="secondary"
                            className="rounded-sm px-1.5 py-0 text-[11px] capitalize"
                          >
                            {org.role}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="rounded-sm px-1.5 py-0 text-[11px] capitalize"
                          >
                            {org.planTier}
                          </Badge>
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                          @{org.slug}
                        </p>
                      </div>
                    </div>

                    {isCurrent ? (
                      <Badge variant="success" className="gap-1 text-xs">
                        <Check className="size-3" aria-hidden="true" />
                        <span>Active</span>
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isMutating}
                        onClick={() => switchOrganization(org.id)}
                        className="h-8 rounded-md px-3 font-sans text-xs shadow-none"
                      >
                        Switch
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Organization Card */}
      <Card className="shadow-none">
        <form onSubmit={handleCreateOrg}>
          <CardHeader>
            <CardTitle className="font-sans text-base">
              Create New Organization
            </CardTitle>
            <CardDescription className="font-sans text-xs">
              Provision a dedicated team or agency organization with its own
              isolated workspaces, members, and registries.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="portal-new-org-name"
                className="font-sans text-xs font-medium"
              >
                Organization name
              </Label>
              <Input
                id="portal-new-org-name"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="Acme Design Studio"
                className="h-9 rounded-md font-sans text-xs"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="portal-new-org-slug"
                className="font-sans text-xs font-medium"
              >
                Namespace slug
              </Label>
              <Input
                id="portal-new-org-slug"
                value={newOrgSlug}
                onChange={(e) => setNewOrgSlug(e.target.value)}
                placeholder={toTenantSlug(newOrgName) || "acme-studio"}
                className="h-9 rounded-md font-mono text-xs"
              />
            </div>
          </CardContent>
          <CardFooter className="mt-6 border-t justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isMutating || newOrgName.trim().length < 2}
              className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Create organization</span>
            </Button>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}
