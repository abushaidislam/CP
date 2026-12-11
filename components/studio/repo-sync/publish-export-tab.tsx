"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type {
  CliPublishMode,
  CliPublishRegistry,
  CliPublishResult,
} from "@/lib/cli/publish-job";

export type DaemonConnectionState =
  | "checking"
  | "connected"
  | "origin-blocked"
  | "offline";

export interface PublishLogEntry {
  id: string;
  stream: "status" | "stdout" | "stderr";
  text: string;
}

export interface FallbackPublishJobInfo {
  token: string;
  command: string;
  expiresAt: number;
  distributed: boolean;
}

interface PublishExportTabProps {
  activeName: string;
  derivedSlug: string;
  defaultDescription?: string;
  customTitle: string;
  onCustomTitleChange: (val: string) => void;
  customSlug: string;
  onCustomSlugChange: (val: string) => void;
  customDescription: string;
  onCustomDescriptionChange: (val: string) => void;
  customTags: string;
  onCustomTagsChange: (val: string) => void;
  visibility: "published" | "private";
  onVisibilityChange: (val: "published" | "private") => void;
  publishMode: CliPublishMode;
  onPublishModeChange: (val: CliPublishMode) => void;
  registry: CliPublishRegistry;
  onRegistryChange: (val: CliPublishRegistry) => void;
  submitToCatalog: boolean;
  onSubmitToCatalogChange: (val: boolean) => void;
  librarySlug: string;
  onLibrarySlugChange: (val: string) => void;
  componentRef: string;
  onComponentRefChange: (val: string) => void;
  websiteUrl: string;
  onWebsiteUrlChange: (val: string) => void;
  daemonState: DaemonConnectionState;
  hasLocal21stCli?: boolean;
  onRecheckDaemon: () => void;
  pairingCode: string;
  onPairingCodeChange: (val: string) => void;
  isPublishing: boolean;
  onPublishViaCli: () => void;
  publishLogs: PublishLogEntry[];
  publishResult: CliPublishResult | null;
  publishError: string | null;
  fallbackJob: FallbackPublishJobInfo | null;
  copiedFallbackCmd: boolean;
  onCopyFallbackCmd: () => void;
  pathStyle: "folder" | "project";
  onPathStyleChange: (val: "folder" | "project") => void;
  cliFormat: "oneline" | "powershell" | "bash";
  onCliFormatChange: (val: "oneline" | "powershell" | "bash") => void;
  publishCommand: string;
  copiedPublishCli: boolean;
  onCopyPublishCli: () => void;
  copiedSetupCli: boolean;
  onCopySetupCli: () => void;
}

export function PublishExportTab({
  activeName,
  derivedSlug,
  defaultDescription,
  customTitle,
  onCustomTitleChange,
  customSlug,
  onCustomSlugChange,
  customDescription,
  onCustomDescriptionChange,
  customTags,
  onCustomTagsChange,
  visibility,
  onVisibilityChange,
  publishMode,
  onPublishModeChange,
  registry,
  onRegistryChange,
  submitToCatalog,
  onSubmitToCatalogChange,
  librarySlug,
  onLibrarySlugChange,
  componentRef,
  onComponentRefChange,
  websiteUrl,
  onWebsiteUrlChange,
  daemonState,
  hasLocal21stCli,
  onRecheckDaemon,
  pairingCode,
  onPairingCodeChange,
  isPublishing,
  onPublishViaCli,
  publishLogs,
  publishResult,
  publishError,
  fallbackJob,
  copiedFallbackCmd,
  onCopyFallbackCmd,
  pathStyle,
  onPathStyleChange,
  cliFormat,
  onCliFormatChange,
  publishCommand,
  copiedPublishCli,
  onCopyPublishCli,
  copiedSetupCli,
  onCopySetupCli,
}: PublishExportTabProps) {
  const [showManualCli, setShowManualCli] = useState(false);
  const [showMetadataDetails, setShowMetadataDetails] = useState(false);
  const [copiedInstallRef, setCopiedInstallRef] = useState(false);
  const [showPairingCode, setShowPairingCode] = useState(false);

  const effectiveDesc = (customDescription || defaultDescription || "").trim();
  const showShortDescHint =
    customDescription.trim().length > 0 && customDescription.trim().length < 10;

  const handleCopyInstallRef = (ref: string) => {
    navigator.clipboard?.writeText(`npx @21st-dev/cli add ${ref}`);
    setCopiedInstallRef(true);
    setTimeout(() => setCopiedInstallRef(false), 1800);
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Component Identity & Metadata */}
      <div className="rounded-md border border-border bg-background p-4 space-y-3 font-sans">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="publish-component-title"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Component Name
            </label>
            <Input
              id="publish-component-title"
              type="text"
              value={customTitle}
              onChange={(e) => onCustomTitleChange(e.target.value)}
              placeholder={activeName}
              className="mt-1 h-8 text-xs rounded-md bg-card font-sans"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="publish-component-slug"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Slug / Filename
            </label>
            <Input
              id="publish-component-slug"
              type="text"
              value={customSlug}
              onChange={(e) => onCustomSlugChange(e.target.value)}
              placeholder={derivedSlug}
              className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              id="publish-visibility-label"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Visibility
            </label>
            <div
              role="group"
              aria-labelledby="publish-visibility-label"
              className="mt-1 grid grid-cols-2 gap-px bg-border border border-border h-8 font-sans"
            >
              <Button
                variant={visibility === "published" ? "default" : "ghost"}
                size="sm"
                type="button"
                aria-pressed={visibility === "published"}
                onClick={() => onVisibilityChange("published")}
                className="rounded-md h-full text-[11px] font-sans px-1"
              >
                Public
              </Button>
              <Button
                variant={visibility === "private" ? "default" : "ghost"}
                size="sm"
                type="button"
                aria-pressed={visibility === "private"}
                onClick={() => onVisibilityChange("private")}
                className="rounded-md h-full text-[11px] font-sans px-1"
              >
                Private
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 items-start">
          <div>
            <label
              htmlFor="publish-custom-description"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans block"
            >
              Description
            </label>
            <Input
              id="publish-custom-description"
              type="text"
              value={customDescription}
              onChange={(e) => onCustomDescriptionChange(e.target.value)}
              placeholder={
                defaultDescription ||
                `Interactive ${activeName} component built in Component Studio.`
              }
              className="mt-1 h-8 text-xs rounded-md bg-card font-sans"
            />
            {showShortDescHint ? (
              <p className="mt-1 text-[10px] text-amber-500 font-sans">
                Min 10 chars (auto-completes if shorter)
              </p>
            ) : !effectiveDesc ? (
              <p className="mt-1 text-[10px] text-muted-foreground font-sans">
                Auto-generates a 10+ char description if left blank.
              </p>
            ) : null}
          </div>
          <div>
            <label
              htmlFor="publish-custom-tags"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Tags (comma separated)
            </label>
            <Input
              id="publish-custom-tags"
              type="text"
              value={customTags}
              onChange={(e) => onCustomTagsChange(e.target.value)}
              placeholder="button, animation, tailwind, ui"
              className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1 items-end">
          <div className="sm:col-span-5">
            <label
              id="publish-mode-label"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Publish Mode
            </label>
            <div
              role="group"
              aria-labelledby="publish-mode-label"
              className="mt-1.5 grid grid-cols-2 gap-1 rounded-md border border-border bg-muted/60 p-0.5 h-8 font-sans"
            >
              <Button
                variant={publishMode === "draft" ? "default" : "ghost"}
                size="sm"
                type="button"
                aria-pressed={publishMode === "draft"}
                onClick={() => onPublishModeChange("draft")}
                className="rounded-sm h-full text-[11px] font-sans px-2"
              >
                Draft
              </Button>
              <Button
                variant={publishMode === "auto" ? "default" : "ghost"}
                size="sm"
                type="button"
                aria-pressed={publishMode === "auto"}
                onClick={() => onPublishModeChange("auto")}
                className="rounded-sm h-full text-[11px] font-sans px-2"
              >
                Publish Now
              </Button>
            </div>
          </div>

          <div className="sm:col-span-7">
            <label
              id="publish-registry-label"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Registry Category (--registry)
            </label>
            <div
              role="group"
              aria-labelledby="publish-registry-label"
              className="mt-1 grid grid-cols-4 gap-px bg-border border border-border h-8 font-sans"
            >
              {(["ui", "hooks", "blocks", "icons"] as const).map((reg) => (
                <Button
                  key={reg}
                  variant={registry === reg ? "default" : "ghost"}
                  size="sm"
                  type="button"
                  aria-pressed={registry === reg}
                  onClick={() => onRegistryChange(reg)}
                  className="rounded-md h-full text-[11px] font-sans px-1"
                >
                  {reg}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1 items-end">
          <div className="sm:col-span-4">
            <label
              htmlFor="publish-library-slug"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Library Slug (--to)
            </label>
            <Input
              id="publish-library-slug"
              type="text"
              value={librarySlug}
              onChange={(e) => onLibrarySlugChange(e.target.value)}
              placeholder="personal (blank) or team-slug"
              className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="publish-component-ref"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Update Component (--component)
            </label>
            <Input
              id="publish-component-ref"
              type="text"
              value={componentRef}
              onChange={(e) => onComponentRefChange(e.target.value)}
              placeholder="new (blank) or component:123"
              className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="publish-website-url"
              className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans"
            >
              Website URL (--website)
            </label>
            <Input
              id="publish-website-url"
              type="url"
              value={websiteUrl}
              onChange={(e) => onWebsiteUrlChange(e.target.value)}
              placeholder="https://example.com"
              className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
            />
          </div>
        </div>

        {/* Submit to Catalog Toggle */}
        <div className="rounded-md border border-border bg-card px-3 py-2 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <label
              htmlFor="publish-submit-catalog"
              className="text-xs font-medium text-foreground font-sans cursor-pointer"
            >
              Submit to 21st.dev catalog
            </label>
            <p className="text-[11px] text-muted-foreground font-sans">
              {visibility === "private"
                ? "Private components cannot be submitted to the public catalog."
                : publishMode === "draft"
                ? "Available in Publish Now mode (in Draft mode, toggle it on the 21st.dev review page)."
                : "Automatically runs `21st submit` after publishing so it enters catalog featuring review."}
            </p>
          </div>
          <Switch
            id="publish-submit-catalog"
            checked={
              submitToCatalog &&
              publishMode === "auto" &&
              visibility === "published"
            }
            disabled={publishMode !== "auto" || visibility !== "published"}
            onCheckedChange={onSubmitToCatalogChange}
          />
        </div>
      </div>

      {/* cstudio Local CLI Direct & Hybrid Publish Panel */}
      <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3 font-sans">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="size-4 text-primary shrink-0" />
            <div>
              <p className="text-xs font-semibold text-foreground font-sans">
                Publish via Local cstudio CLI
              </p>
              <p className="text-[11px] text-muted-foreground font-sans">
                Downloads code to your laptop and runs{" "}
                <code className="font-mono text-[10px] bg-card px-1 py-0.5 border border-border">
                  21st publish
                </code>{" "}
                with your local account.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {daemonState === "checking" ? (
              <Badge variant="secondary" className="text-[11px] gap-1 font-sans">
                <Loader2 className="size-3 animate-spin" />
                <span>Checking Agent</span>
              </Badge>
            ) : daemonState === "connected" ? (
              <Badge
                variant="secondary"
                className="text-[11px] gap-1 font-sans border-emerald-500/40 text-emerald-500 bg-emerald-500/10"
              >
                <span className="size-1.5 rounded-full bg-emerald-500" />
                <span>
                  Agent Connected
                  {hasLocal21stCli === false ? " (npx fallback)" : ""}
                </span>
              </Badge>
            ) : daemonState === "origin-blocked" ? (
              <Badge variant="destructive" className="text-[11px] gap-1 font-sans">
                <span>Origin Not Allowlisted</span>
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[11px] gap-1 font-sans">
                <span>Agent Offline (CLI Fallback Ready)</span>
              </Badge>
            )}

            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={onRecheckDaemon}
              className="rounded-md h-7 px-2 text-xs font-sans"
              title="Re-check local cstudio daemon on 127.0.0.1:4821"
            >
              <RefreshCw className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Pairing Code when daemon is connected or origin-blocked */}
        {daemonState === "connected" ? (
          <div className="rounded-md border border-border bg-card p-3 flex flex-col sm:flex-row sm:items-end gap-2.5">
            <div className="flex-1 min-w-0">
              <label
                htmlFor="cstudio-pairing-code"
                className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider font-sans flex items-center gap-1.5"
              >
                <KeyRound className="size-3 text-primary" />
                <span>Pairing Code (from `cstudio listen`)</span>
              </label>
              <div className="relative mt-1">
                <Input
                  id="cstudio-pairing-code"
                  type={showPairingCode ? "text" : "password"}
                  value={pairingCode}
                  onChange={(e) => onPairingCodeChange(e.target.value)}
                  placeholder="CS-XXXX-XXXX-XXXX-XXXX"
                  className="h-8 pr-8 text-xs rounded-md font-mono bg-background"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  aria-label={showPairingCode ? "Hide pairing code" : "Show pairing code"}
                  onClick={() => setShowPairingCode((prev) => !prev)}
                  className="rounded-md absolute right-0 top-0 h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                >
                  {showPairingCode ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                </Button>
              </div>
            </div>
            <Button
              variant="default"
              size="sm"
              type="button"
              disabled={isPublishing || !pairingCode.trim()}
              onClick={onPublishViaCli}
              className="rounded-md h-8 px-4 text-xs font-medium gap-1.5 font-sans shrink-0 cursor-pointer"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <Rocket className="size-3.5" />
                  <span>
                    {publishMode === "auto"
                      ? "Publish to 21st.dev"
                      : "Create Draft on 21st.dev"}
                  </span>
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="rounded-md border border-border bg-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-foreground font-sans">
                {daemonState === "origin-blocked"
                  ? "Local agent detected, but this website origin is not allowlisted yet."
                  : "Local agent is not running — use 1-line CLI Publish or start the agent."}
              </p>
              <p className="text-[11px] text-muted-foreground font-sans">
                Run{" "}
                <code className="font-mono text-[11px] bg-background px-1.5 py-0.5 border border-border text-foreground">
                  cstudio listen
                </code>{" "}
                for 1-click browser publishing, or click below to generate a one-time command.
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              type="button"
              disabled={isPublishing}
              onClick={onPublishViaCli}
              className="rounded-md h-8 px-4 text-xs font-medium gap-1.5 font-sans shrink-0 cursor-pointer"
            >
              {isPublishing ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Generating Job...</span>
                </>
              ) : (
                <>
                  <Rocket className="size-3.5" />
                  <span>Generate Publish Command</span>
                </>
              )}
            </Button>
          </div>
        )}

        {/* Fallback 1-line command box */}
        {fallbackJob ? (
          <div className="rounded-md border border-primary/40 bg-card p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-primary">
                ONE-TIME LAPTOP CLI COMMAND
              </span>
              <span className="text-[11px] text-muted-foreground font-sans">
                Single-use • Expires in 10m
                {!fallbackJob.distributed ? " • Single-instance memory" : ""}
              </span>
            </div>
            <div className="relative rounded-md border border-border bg-background p-3 pr-24">
              <pre className="whitespace-pre-wrap break-all text-xs font-mono text-foreground select-all">
                {fallbackJob.command}
              </pre>
              <Button
                variant="default"
                size="sm"
                type="button"
                onClick={onCopyFallbackCmd}
                className="rounded-md absolute top-2 right-2 h-7 gap-1.5 px-2.5 text-xs font-sans cursor-pointer"
              >
                {copiedFallbackCmd ? (
                  <Check className="size-3.5 text-emerald-400" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedFallbackCmd ? "Copied!" : "Copy"}</span>
              </Button>
            </div>
          </div>
        ) : null}

        {/* Live CLI Streaming Logs */}
        {publishLogs.length > 0 ? (
          <div className="rounded-md border border-border bg-card">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-background">
              <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
                CLI OUTPUT STREAM
              </span>
              <Badge variant="outline" className="text-[10px] font-sans">
                {publishLogs.length} lines
              </Badge>
            </div>
            <div className="max-h-40 overflow-y-auto p-2.5 space-y-1 font-mono text-[11px] leading-relaxed">
              {publishLogs.map((entry) => (
                <div
                  key={entry.id}
                  className={
                    entry.stream === "stderr"
                      ? "text-amber-500 break-all"
                      : entry.stream === "status"
                      ? "text-primary break-all"
                      : "text-foreground/90 break-all"
                  }
                >
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Error banner */}
        {publishError ? (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 flex items-start gap-2 text-xs text-destructive font-sans">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span className="break-words">{publishError}</span>
          </div>
        ) : null}

        {/* Result card with 21st.dev Live / Draft URL */}
        {publishResult ? (
          <div
            className={
              publishResult.state === "failed"
                ? "rounded-md border border-destructive/40 bg-destructive/10 p-3 space-y-2 font-sans"
                : "rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2 font-sans"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {publishResult.state === "failed" ? (
                  <AlertCircle className="size-4 text-destructive shrink-0" />
                ) : (
                  <Check className="size-4 text-emerald-500 shrink-0" />
                )}
                <span className="text-xs font-semibold text-foreground font-sans">
                  {publishResult.state === "published"
                    ? "Published to 21st.dev!"
                    : publishResult.state === "draft"
                    ? "Draft Created on 21st.dev"
                    : "Publish Failed"}
                </span>
              </div>

              {publishResult.url ? (
                <Button
                  variant="default"
                  size="sm"
                  asChild
                  className="rounded-md h-7 gap-1.5 px-3 text-xs font-sans"
                >
                  <a
                    href={publishResult.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>
                      {publishResult.state === "draft"
                        ? "Open Draft on 21st.dev"
                        : "Open on 21st.dev"}
                    </span>
                    <ExternalLink className="size-3" />
                  </a>
                </Button>
              ) : null}
            </div>

            {publishResult.message ? (
              <p className="text-xs text-muted-foreground font-sans">
                {publishResult.message}
              </p>
            ) : null}

            {publishResult.catalogSubmitted !== undefined ? (
              <div className="flex items-center gap-2 text-xs font-sans">
                <Badge
                  variant={publishResult.catalogSubmitted ? "secondary" : "outline"}
                  className="text-[10px] font-sans"
                >
                  {publishResult.catalogSubmitted
                    ? "Catalog Submitted"
                    : "Catalog Not Submitted"}
                </Badge>
                {publishResult.catalogMessage ? (
                  <span className="text-[11px] text-muted-foreground font-sans">
                    {publishResult.catalogMessage}
                  </span>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-sans">
              {publishResult.editorUrl &&
              publishResult.editorUrl !== publishResult.url ? (
                <a
                  href={publishResult.editorUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline font-sans"
                >
                  <span>Editor Link</span>
                  <ExternalLink className="size-3" />
                </a>
              ) : null}
              {publishResult.reviewUrl &&
              publishResult.reviewUrl !== publishResult.url ? (
                <a
                  href={publishResult.reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline font-sans"
                >
                  <span>Review Link</span>
                  <ExternalLink className="size-3" />
                </a>
              ) : null}
              {publishResult.installRef ? (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => handleCopyInstallRef(publishResult.installRef!)}
                  className="rounded-md h-6 px-2 text-[11px] gap-1 font-sans"
                >
                  {copiedInstallRef ? (
                    <Check className="size-3 text-emerald-500" />
                  ) : (
                    <Copy className="size-3" />
                  )}
                  <span className="font-mono">
                    {publishResult.installRef}
                  </span>
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Collapsible Raw 21st.dev CLI Generator (Legacy / Manual Files) */}
      <div className="rounded-lg border border-border bg-muted/20 overflow-hidden font-sans">
        <Button
          variant="ghost"
          size="sm"
          type="button"
          onClick={() => setShowManualCli((prev) => !prev)}
          className="w-full justify-between rounded-md h-9 px-4 text-xs font-medium font-sans"
        >
          <span className="flex items-center gap-2">
            {showManualCli ? (
              <ChevronDown className="size-3.5" strokeWidth={1.5} />
            ) : (
              <ChevronRight className="size-3.5" strokeWidth={1.5} />
            )}
            <span>Manual 21st.dev CLI Command &amp; Setup</span>
          </span>
          <Badge variant="outline" className="rounded-sm text-[11px] font-sans">
            Manual Export
          </Badge>
        </Button>

        {showManualCli ? (
          <div className="border-t border-border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground font-sans">
                Raw 21st Publish Command
              </span>

              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="CLI file path style"
                  className="inline-flex rounded-md border border-border bg-card p-0.5 text-xs font-sans"
                >
                  <Button
                    variant={pathStyle === "folder" ? "default" : "ghost"}
                    size="sm"
                    type="button"
                    aria-pressed={pathStyle === "folder"}
                    onClick={() => onPathStyleChange("folder")}
                    className="rounded-md h-6 px-2 text-[10px] font-sans"
                  >
                    Folder Root
                  </Button>
                  <Button
                    variant={pathStyle === "project" ? "default" : "ghost"}
                    size="sm"
                    type="button"
                    aria-pressed={pathStyle === "project"}
                    onClick={() => onPathStyleChange("project")}
                    className="rounded-md h-6 px-2 text-[10px] font-sans"
                  >
                    Next.js Path
                  </Button>
                </div>

                <div
                  role="group"
                  aria-label="CLI shell format"
                  className="inline-flex rounded-md border border-border bg-card p-0.5 text-xs font-sans"
                >
                  <Button
                    variant={cliFormat === "oneline" ? "default" : "ghost"}
                    size="sm"
                    type="button"
                    aria-pressed={cliFormat === "oneline"}
                    onClick={() => onCliFormatChange("oneline")}
                    className="rounded-md h-6 px-2 text-[10px] font-sans"
                  >
                    One-Liner
                  </Button>
                  <Button
                    variant={cliFormat === "powershell" ? "default" : "ghost"}
                    size="sm"
                    type="button"
                    aria-pressed={cliFormat === "powershell"}
                    onClick={() => onCliFormatChange("powershell")}
                    className="rounded-md h-6 px-2 text-[10px] font-sans"
                  >
                    PowerShell
                  </Button>
                  <Button
                    variant={cliFormat === "bash" ? "default" : "ghost"}
                    size="sm"
                    type="button"
                    aria-pressed={cliFormat === "bash"}
                    onClick={() => onCliFormatChange("bash")}
                    className="rounded-md h-6 px-2 text-[10px] font-sans"
                  >
                    Bash
                  </Button>
                </div>
              </div>
            </div>

            <div className="relative rounded-md border border-border bg-card p-3.5 pr-24 font-mono text-xs text-foreground">
              <pre className="whitespace-pre-wrap break-all leading-relaxed select-all font-mono">
                {publishCommand}
              </pre>
              <Button
                variant="default"
                size="sm"
                type="button"
                onClick={onCopyPublishCli}
                className="rounded-md absolute top-2.5 right-2.5 h-7 gap-1.5 px-3 text-xs font-sans cursor-pointer"
              >
                {copiedPublishCli ? (
                  <Check className="size-3.5 text-emerald-400" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedPublishCli ? "Copied!" : "Copy"}</span>
              </Button>
            </div>

            <div className="rounded-md border border-border bg-card px-3 py-2 flex items-center justify-between gap-3 text-xs font-sans">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="size-3.5 text-primary shrink-0" />
                <span className="text-[11px] text-muted-foreground font-sans shrink-0">
                  First time?
                </span>
                <code className="rounded-md bg-background px-2 py-0.5 font-mono text-[11px] border border-border text-foreground truncate">
                  npm i -g @21st-dev/cli &amp;&amp; 21st login
                </code>
              </div>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={onCopySetupCli}
                className="rounded-md h-6 text-[11px] gap-1 px-2 font-sans shrink-0"
              >
                {copiedSetupCli ? (
                  <Check className="size-3 text-emerald-500" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span>{copiedSetupCli ? "Copied" : "Copy Setup"}</span>
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
