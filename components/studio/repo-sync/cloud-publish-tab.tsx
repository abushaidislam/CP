"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  hasRequiredRole,
  type TenantContextSnapshot,
} from "@/lib/auth/types";
import type { CloudComponentVersionSummary } from "@/lib/registry/cloud-registry";
import type { SecurityScanResult } from "@/lib/security/component-scanner";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Cloud,
  ExternalLink,
  Loader2,
  LogIn,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

export interface CloudPublishResultInfo {
  slug: string;
  version: string;
  contentHash: string;
  thumbnailUrl: string | null;
}

export interface CloudPublishTabProps {
  tenantSnapshot: TenantContextSnapshot;
  isTenantLoading: boolean;
  onOpenAuth: () => void;
  title: string;
  onTitleChange: (val: string) => void;
  slug: string;
  onSlugChange: (val: string) => void;
  version: string;
  onVersionChange: (val: string) => void;
  category: string;
  onCategoryChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  includeThumbnail: boolean;
  onIncludeThumbnailChange: (checked: boolean) => void;
  hasThumbnailData: boolean;
  securityScan: SecurityScanResult;
  existingVersions: CloudComponentVersionSummary[];
  isLoadingVersions: boolean;
  publishError: string | null;
  publishResult: CloudPublishResultInfo | null;
}

export function CloudPublishTab({
  tenantSnapshot,
  isTenantLoading,
  onOpenAuth,
  title,
  onTitleChange,
  slug,
  onSlugChange,
  version,
  onVersionChange,
  category,
  onCategoryChange,
  description,
  onDescriptionChange,
  includeThumbnail,
  onIncludeThumbnailChange,
  hasThumbnailData,
  securityScan,
  existingVersions,
  isLoadingVersions,
  publishError,
  publishResult,
}: CloudPublishTabProps) {
  if (isTenantLoading) {
    return (
      <div className="flex items-center justify-center py-12 font-sans text-xs text-muted-foreground gap-2">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        <span>Checking workspace session...</span>
      </div>
    );
  }

  if (!tenantSnapshot.authenticated || !tenantSnapshot.activeWorkspace) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center font-sans">
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground">
          <Cloud className="size-5" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <h3 className="font-sans text-sm font-semibold text-foreground">
          Publish to a Cloud Workspace
        </h3>
        <p className="mt-1.5 max-w-sm font-sans text-xs text-muted-foreground leading-relaxed">
          Sign in to version components with SHA-256 integrity, store immutable
          shadcn bundles in Supabase Storage, and share across your team.
        </p>
        <Button
          type="button"
          size="sm"
          onClick={onOpenAuth}
          className="mt-4 h-8 rounded-md px-3.5 font-sans text-xs gap-1.5 shadow-none"
        >
          <LogIn className="size-3.5" aria-hidden="true" />
          <span>Sign in to continue</span>
        </Button>
      </div>
    );
  }

  const activeOrg = tenantSnapshot.activeOrganization;
  const activeWs = tenantSnapshot.activeWorkspace;
  const canPublish = hasRequiredRole(activeOrg?.role, "editor");

  return (
    <div className="flex flex-col gap-4 font-sans">
      {/* Active Workspace Context Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/25 px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Building2
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-sans text-xs font-medium text-foreground">
                {activeOrg?.name}
              </span>
              <span className="text-muted-foreground text-xs">/</span>
              <span className="truncate font-sans text-xs text-foreground">
                {activeWs.name}
              </span>
            </div>
            <p className="font-mono text-[11px] text-muted-foreground">
              @{activeOrg?.slug} · /{activeWs.slug}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {activeOrg && (
            <Badge variant="secondary" className="capitalize text-[11px]">
              {activeOrg.role}
            </Badge>
          )}
          <Badge
            variant={
              securityScan.status === "rejected"
                ? "destructive"
                : securityScan.status === "flagged"
                ? "warning"
                : "success"
            }
            className="text-[11px] gap-1"
          >
            {securityScan.status === "rejected" ? (
              <ShieldAlert className="size-3" aria-hidden="true" />
            ) : securityScan.status === "flagged" ? (
              <AlertTriangle className="size-3" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-3" aria-hidden="true" />
            )}
            <span>
              {securityScan.status === "rejected"
                ? "Scan Rejected"
                : securityScan.status === "flagged"
                ? "Scan Flagged"
                : "Scan Passed"}
            </span>
          </Badge>
        </div>
      </div>

      {!canPublish && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 font-sans text-xs text-amber-700 dark:text-amber-400">
          Your role (<span className="capitalize">{activeOrg?.role}</span>) is
          read-only. Ask an Admin or Owner for Editor access to publish.
        </div>
      )}

      {securityScan.findings.length > 0 && (
        <div className="rounded-md border border-border bg-muted/20 px-3 py-2 flex flex-col gap-1">
          <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
            Static Security Findings
          </span>
          {securityScan.findings.map((finding) => (
            <p
              key={finding.rule}
              className="font-sans text-[11px] text-muted-foreground"
            >
              <code className="font-mono text-foreground">{finding.rule}</code>:{" "}
              {finding.message}
            </p>
          ))}
        </div>
      )}

      {/* Metadata Form */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 flex flex-col gap-1.5">
          <Label
            htmlFor="cloud-comp-title"
            className="font-sans text-xs font-medium"
          >
            Component Title
          </Label>
          <Input
            id="cloud-comp-title"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Interactive Card"
            className="h-9 rounded-md font-sans text-xs"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="cloud-comp-version"
            className="font-sans text-xs font-medium"
          >
            Immutable Version
          </Label>
          <Input
            id="cloud-comp-version"
            value={version}
            onChange={(e) => onVersionChange(e.target.value)}
            placeholder="1.0.0"
            className="h-9 rounded-md font-mono text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="cloud-comp-slug"
            className="font-sans text-xs font-medium"
          >
            Registry Slug
          </Label>
          <Input
            id="cloud-comp-slug"
            value={slug}
            onChange={(e) => onSlugChange(e.target.value)}
            placeholder="interactive-card"
            className="h-9 rounded-md font-mono text-xs"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="cloud-comp-category"
            className="font-sans text-xs font-medium"
          >
            Category
          </Label>
          <Input
            id="cloud-comp-category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            placeholder="Cards"
            className="h-9 rounded-md font-sans text-xs"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="cloud-comp-description"
          className="font-sans text-xs font-medium"
        >
          Description
        </Label>
        <Input
          id="cloud-comp-description"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Concise description for team search & MCP discovery..."
          className="h-9 rounded-md font-sans text-xs"
        />
      </div>

      <div className="flex items-center justify-between rounded-md border border-border bg-muted/20 px-3 py-2.5">
        <div className="space-y-0.5">
          <Label
            htmlFor="cloud-include-thumbnail"
            className="font-sans text-xs font-medium text-foreground cursor-pointer"
          >
            Upload Studio Thumbnail to CDN
          </Label>
          <p className="font-sans text-[11px] text-muted-foreground">
            {hasThumbnailData
              ? "Stores the current preview PNG in Supabase Storage."
              : "No captured PNG preview on this component yet."}
          </p>
        </div>
        <Switch
          id="cloud-include-thumbnail"
          disabled={!hasThumbnailData}
          checked={hasThumbnailData && includeThumbnail}
          onCheckedChange={onIncludeThumbnailChange}
        />
      </div>

      {publishError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 font-sans text-xs text-destructive"
        >
          {publishError}
        </div>
      )}

      {publishResult && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2
              className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="font-sans text-xs font-medium text-foreground">
                Published{" "}
                <code className="font-mono">
                  {publishResult.slug}@{publishResult.version}
                </code>
              </p>
              <p className="truncate font-mono text-[10px] text-muted-foreground">
                sha256:{publishResult.contentHash.slice(0, 16)}...
              </p>
            </div>
          </div>
          {publishResult.thumbnailUrl && (
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-7 px-2 rounded-md font-sans text-xs gap-1 shrink-0"
            >
              <a
                href={publishResult.thumbnailUrl}
                target="_blank"
                rel="noreferrer"
              >
                <span>Thumbnail</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </Button>
          )}
        </div>
      )}

      {/* Existing Immutable Versions */}
      <Separator />
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
            Published Versions ({existingVersions.length})
          </span>
          {isLoadingVersions && (
            <Loader2
              className="size-3.5 animate-spin text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </div>

        {existingVersions.length === 0 ? (
          <p className="font-sans text-xs text-muted-foreground">
            No cloud versions published for{" "}
            <code className="font-mono text-[11px]">{slug}</code> in this
            workspace yet.
          </p>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
            {existingVersions.slice(0, 5).map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant="eyebrow">{v.version}</Badge>
                  <span className="truncate font-mono text-[11px] text-muted-foreground">
                    sha256:{v.contentHash.slice(0, 12)}
                  </span>
                </div>
                <Badge
                  variant={
                    v.securityScanStatus === "rejected"
                      ? "destructive"
                      : v.securityScanStatus === "flagged"
                      ? "warning"
                      : "success"
                  }
                  className="text-[10px] capitalize"
                >
                  {v.securityScanStatus}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
