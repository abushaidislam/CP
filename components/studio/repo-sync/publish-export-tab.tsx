"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AppTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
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

  const showShortDescHint =
    customDescription.trim().length > 0 && customDescription.trim().length < 10;

  const effectiveSlug = customSlug.trim() || derivedSlug;
  const parsedTagCount = customTags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean).length;

  const handleCopyInstallRef = (ref: string) => {
    navigator.clipboard?.writeText(`npx @21st-dev/cli add ${ref}`);
    setCopiedInstallRef(true);
    setTimeout(() => setCopiedInstallRef(false), 1800);
  };

  return (
    <div className="space-y-5 font-sans">
      {/* 1. Core Publish Settings (Flat, clean 2-row form) */}
      <section aria-label="Publish settings" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6 space-y-1.5">
            <label
              htmlFor="publish-component-title"
              className="text-xs font-medium text-foreground block"
            >
              Component Name
            </label>
            <Input
              id="publish-component-title"
              type="text"
              value={customTitle}
              onChange={(e) => onCustomTitleChange(e.target.value)}
              placeholder={activeName}
              className="h-8 text-xs rounded-md bg-background"
            />
          </div>

          <div className="sm:col-span-3 space-y-1.5">
            <span
              id="publish-visibility-label"
              className="text-xs font-medium text-foreground block"
            >
              Visibility
            </span>
            <div
              role="group"
              aria-labelledby="publish-visibility-label"
              className="grid grid-cols-2 gap-0.5 rounded-md bg-muted/70 p-0.5 h-8"
            >
              <Button
                variant="ghost"
                size="sm"
                type="button"
                aria-pressed={visibility === "published"}
                onClick={() => onVisibilityChange("published")}
                className={cn(
                  "rounded-sm h-full text-xs px-2 hover:bg-transparent",
                  visibility === "published"
                    ? "bg-background text-foreground shadow-xs hover:bg-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Public
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                aria-pressed={visibility === "private"}
                onClick={() => onVisibilityChange("private")}
                className={cn(
                  "rounded-sm h-full text-xs px-2 hover:bg-transparent",
                  visibility === "private"
                    ? "bg-background text-foreground shadow-xs hover:bg-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Private
              </Button>
            </div>
          </div>

          <div className="sm:col-span-3 space-y-1.5">
            <span
              id="publish-mode-label"
              className="text-xs font-medium text-foreground block"
            >
              Publish Mode
            </span>
            <div
              role="group"
              aria-labelledby="publish-mode-label"
              className="grid grid-cols-2 gap-0.5 rounded-md bg-muted/70 p-0.5 h-8"
            >
              <Button
                variant="ghost"
                size="sm"
                type="button"
                aria-pressed={publishMode === "draft"}
                onClick={() => onPublishModeChange("draft")}
                className={cn(
                  "rounded-sm h-full text-xs px-2 hover:bg-transparent",
                  publishMode === "draft"
                    ? "bg-background text-foreground shadow-xs hover:bg-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Draft
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                aria-pressed={publishMode === "auto"}
                onClick={() => onPublishModeChange("auto")}
                className={cn(
                  "rounded-sm h-full text-xs px-2 hover:bg-transparent",
                  publishMode === "auto"
                    ? "bg-background text-foreground shadow-xs hover:bg-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Publish
              </Button>
            </div>
          </div>
        </div>

        {/* Row 2: Registry Category + Catalog Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-6 space-y-1.5">
            <span
              id="publish-registry-label"
              className="text-xs font-medium text-foreground block"
            >
              Registry Category
            </span>
            <div
              role="group"
              aria-labelledby="publish-registry-label"
              className="grid grid-cols-4 gap-0.5 rounded-md bg-muted/70 p-0.5 h-8"
            >
              {(["ui", "hooks", "blocks", "icons"] as const).map((reg) => (
                <Button
                  key={reg}
                  variant="ghost"
                  size="sm"
                  type="button"
                  aria-pressed={registry === reg}
                  onClick={() => onRegistryChange(reg)}
                  className={cn(
                    "rounded-sm h-full text-xs px-1 hover:bg-transparent",
                    registry === reg
                      ? "bg-background text-foreground shadow-xs hover:bg-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {reg}
                </Button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-6 sm:pt-5">
            <div className="flex items-center justify-between gap-3 rounded-md bg-muted/35 px-3 py-2">
              <div className="min-w-0">
                <label
                  htmlFor="publish-submit-catalog"
                  className="text-xs font-medium text-foreground cursor-pointer block"
                >
                  Submit to 21st.dev catalog
                </label>
                <p className="text-[11px] text-muted-foreground truncate">
                  {visibility === "private"
                    ? "Public visibility required"
                    : publishMode === "draft"
                    ? "Switch to Publish mode to auto-submit"
                    : "Runs `21st submit` after publish"}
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
        </div>

        {/* Progressive Disclosure: Metadata & Advanced Targets */}
        <div className="pt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={showMetadataDetails}
            onClick={() => setShowMetadataDetails((prev) => !prev)}
            className="w-full justify-between h-8 px-2.5 -mx-2.5 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <span className="flex items-center gap-1.5">
              {showMetadataDetails ? (
                <ChevronDown className="size-3.5" strokeWidth={1.5} />
              ) : (
                <ChevronRight className="size-3.5" strokeWidth={1.5} />
              )}
              <span>Details &amp; advanced options</span>
            </span>
            <span className="font-mono text-[11px] text-muted-foreground/80 truncate max-w-[260px]">
              {effectiveSlug}
              {parsedTagCount > 0 ? ` · ${parsedTagCount} tags` : ""}
              {librarySlug.trim() ? ` · ${librarySlug.trim()}` : ""}
            </span>
          </Button>

          <AnimatePresence initial={false}>
            {showMetadataDetails && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="mt-3 space-y-3 rounded-lg bg-muted/25 p-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="publish-component-slug"
                      className="text-xs font-medium text-foreground block"
                    >
                      Slug / Filename
                    </label>
                    <Input
                      id="publish-component-slug"
                      type="text"
                      value={customSlug}
                      onChange={(e) => onCustomSlugChange(e.target.value)}
                      placeholder={derivedSlug}
                      className="h-8 text-xs rounded-md font-mono bg-background"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="publish-custom-tags"
                      className="text-xs font-medium text-foreground block"
                    >
                      Tags
                    </label>
                    <Input
                      id="publish-custom-tags"
                      type="text"
                      value={customTags}
                      onChange={(e) => onCustomTagsChange(e.target.value)}
                      placeholder="button, animation, tailwind"
                      className="h-8 text-xs rounded-md font-mono bg-background"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="publish-custom-description"
                    className="text-xs font-medium text-foreground block"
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
                    className="h-8 text-xs rounded-md bg-background"
                  />
                  {showShortDescHint && (
                    <p className="text-[11px] text-amber-500">
                      Min 10 chars (auto-completes if shorter)
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="publish-library-slug"
                      className="text-xs font-medium text-foreground block"
                    >
                      Library Slug
                    </label>
                    <Input
                      id="publish-library-slug"
                      type="text"
                      value={librarySlug}
                      onChange={(e) => onLibrarySlugChange(e.target.value)}
                      placeholder="personal (--to)"
                      className="h-8 text-xs rounded-md font-mono bg-background"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="publish-component-ref"
                      className="text-xs font-medium text-foreground block"
                    >
                      Update Existing
                    </label>
                    <Input
                      id="publish-component-ref"
                      type="text"
                      value={componentRef}
                      onChange={(e) => onComponentRefChange(e.target.value)}
                      placeholder="component:123"
                      className="h-8 text-xs rounded-md font-mono bg-background"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="publish-website-url"
                      className="text-xs font-medium text-foreground block"
                    >
                      Website URL
                    </label>
                    <Input
                      id="publish-website-url"
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => onWebsiteUrlChange(e.target.value)}
                      placeholder="https://example.com"
                      className="h-8 text-xs rounded-md font-mono bg-background"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 2. Local CLI Agent & Output (Flat, separated cleanly by hairline) */}
      <section
        aria-label="Local CLI publishing"
        className="border-t border-border/70 pt-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="size-4 text-muted-foreground shrink-0" strokeWidth={1.5} />
            <span className="text-xs font-semibold text-foreground">
              Local cstudio CLI
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {daemonState === "checking" ? (
              <Badge variant="secondary" className="rounded-sm text-[11px] gap-1 font-sans">
                <Loader2 className="size-3 animate-spin" />
                <span>Checking Agent</span>
              </Badge>
            ) : daemonState === "connected" ? (
              <Badge variant="success" className="rounded-sm text-[11px] gap-1 font-sans">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                <span>
                  Agent Connected
                  {hasLocal21stCli === false ? " (npx)" : ""}
                </span>
              </Badge>
            ) : daemonState === "origin-blocked" ? (
              <Badge variant="destructive" className="rounded-sm text-[11px] gap-1 font-sans">
                <span>Origin Not Allowlisted</span>
              </Badge>
            ) : (
              <Badge variant="outline" className="rounded-sm text-[11px] gap-1 font-sans text-muted-foreground">
                <span>Agent Offline · Fallback Ready</span>
              </Badge>
            )}

            <AppTooltip
              label="Re-check local cstudio daemon on 127.0.0.1:4821"
              side="left"
            >
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                onClick={onRecheckDaemon}
                aria-label="Re-check local cstudio daemon"
                className="rounded-md size-7 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="size-3.5" strokeWidth={1.5} />
              </Button>
            </AppTooltip>
          </div>
        </div>

        {daemonState === "connected" ? (
          <div className="space-y-1.5">
            <label
              htmlFor="cstudio-pairing-code"
              className="text-xs font-medium text-foreground flex items-center gap-1.5"
            >
              <KeyRound className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
              <span>Pairing Code (from `cstudio listen`)</span>
            </label>
            <div className="relative">
              <Input
                id="cstudio-pairing-code"
                type={showPairingCode ? "text" : "password"}
                value={pairingCode}
                onChange={(e) => onPairingCodeChange(e.target.value)}
                placeholder="CS-XXXX-XXXX-XXXX-XXXX"
                className="h-8 pr-9 text-xs rounded-md font-mono bg-background"
              />
              <Button
                variant="ghost"
                size="icon-sm"
                type="button"
                aria-label={showPairingCode ? "Hide pairing code" : "Show pairing code"}
                onClick={() => setShowPairingCode((prev) => !prev)}
                className="rounded-md absolute right-0.5 top-0.5 size-7 text-muted-foreground hover:text-foreground"
              >
                {showPairingCode ? (
                  <EyeOff className="size-3.5" strokeWidth={1.5} />
                ) : (
                  <Eye className="size-3.5" strokeWidth={1.5} />
                )}
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground text-pretty">
            {daemonState === "origin-blocked" ? (
              "Local agent detected, but this website origin is not allowlisted yet."
            ) : (
              <>
                Run{" "}
                <code className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded-sm text-foreground">
                  cstudio listen
                </code>{" "}
                for 1-click publishing, or use the button below to generate a one-time CLI command.
              </>
            )}
          </p>
        )}

        {/* Fallback 1-line command box */}
        {fallbackJob ? (
          <div className="rounded-lg border border-primary/35 bg-primary/[0.03] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-primary">
                One-time CLI command
              </span>
              <span className="text-[11px] text-muted-foreground">
                Expires in 10m
                {!fallbackJob.distributed ? " · Single-instance" : ""}
              </span>
            </div>
            <div className="relative rounded-md bg-background border border-border/80 p-2.5 pr-20">
              <pre className="whitespace-pre-wrap break-all text-xs font-mono text-foreground select-all">
                {fallbackJob.command}
              </pre>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={onCopyFallbackCmd}
                className="rounded-md absolute top-2 right-2 h-7 gap-1.5 px-2.5 text-xs"
              >
                {copiedFallbackCmd ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" strokeWidth={1.5} />
                )}
                <span>{copiedFallbackCmd ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>
        ) : null}

        {/* Live CLI Streaming Logs */}
        {publishLogs.length > 0 ? (
          <div className="rounded-lg border border-border bg-muted/20 overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/70">
              <span className="text-[11px] font-medium text-muted-foreground">
                CLI Output
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {publishLogs.length} lines
              </span>
            </div>
            <div className="max-h-36 overflow-y-auto p-2.5 space-y-1 font-mono text-[11px] leading-relaxed">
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
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 flex items-start gap-2 text-xs text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span className="break-words">{publishError}</span>
          </div>
        ) : null}

        {/* Result card */}
        {publishResult ? (
          <div
            className={
              publishResult.state === "failed"
                ? "rounded-lg border border-destructive/40 bg-destructive/10 p-3 space-y-2"
                : "rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 space-y-2"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {publishResult.state === "failed" ? (
                  <AlertCircle className="size-4 text-destructive shrink-0" strokeWidth={1.5} />
                ) : (
                  <Check className="size-4 text-emerald-500 shrink-0" strokeWidth={1.5} />
                )}
                <span className="text-xs font-semibold text-foreground">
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
                  className="rounded-md h-7 gap-1.5 px-3 text-xs"
                >
                  <a href={publishResult.url} target="_blank" rel="noreferrer">
                    <span>
                      {publishResult.state === "draft"
                        ? "Open Draft"
                        : "Open on 21st.dev"}
                    </span>
                    <ExternalLink className="size-3" strokeWidth={1.5} />
                  </a>
                </Button>
              ) : null}
            </div>

            {publishResult.message ? (
              <p className="text-xs text-muted-foreground text-pretty">
                {publishResult.message}
              </p>
            ) : null}

            {publishResult.catalogSubmitted !== undefined ? (
              <div className="flex items-center gap-2 text-xs">
                <Badge
                  variant={publishResult.catalogSubmitted ? "success" : "outline"}
                  className="rounded-sm text-[11px]"
                >
                  {publishResult.catalogSubmitted
                    ? "Catalog Submitted"
                    : "Catalog Not Submitted"}
                </Badge>
                {publishResult.catalogMessage ? (
                  <span className="text-[11px] text-muted-foreground">
                    {publishResult.catalogMessage}
                  </span>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {publishResult.editorUrl &&
              publishResult.editorUrl !== publishResult.url ? (
                <a
                  href={publishResult.editorUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <span>Editor Link</span>
                  <ExternalLink className="size-3" strokeWidth={1.5} />
                </a>
              ) : null}
              {publishResult.reviewUrl &&
              publishResult.reviewUrl !== publishResult.url ? (
                <a
                  href={publishResult.reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <span>Review Link</span>
                  <ExternalLink className="size-3" strokeWidth={1.5} />
                </a>
              ) : null}
              {publishResult.installRef ? (
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => handleCopyInstallRef(publishResult.installRef!)}
                  className="rounded-md h-7 px-2.5 text-[11px] gap-1"
                >
                  {copiedInstallRef ? (
                    <Check className="size-3 text-emerald-500" />
                  ) : (
                    <Copy className="size-3" strokeWidth={1.5} />
                  )}
                  <span className="font-mono">{publishResult.installRef}</span>
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      {/* 3. Quiet Manual CLI Collapsible */}
      <section className="border-t border-border/70 pt-2">
        <Button
          variant="ghost"
          size="sm"
          type="button"
          aria-expanded={showManualCli}
          onClick={() => setShowManualCli((prev) => !prev)}
          className="w-full justify-between rounded-md h-8 px-2.5 -mx-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <span className="flex items-center gap-1.5">
            {showManualCli ? (
              <ChevronDown className="size-3.5" strokeWidth={1.5} />
            ) : (
              <ChevronRight className="size-3.5" strokeWidth={1.5} />
            )}
            <span>Manual 21st.dev CLI command</span>
          </span>
          <span className="text-[11px] text-muted-foreground/80">
            Raw export
          </span>
        </Button>

        <AnimatePresence initial={false}>
          {showManualCli ? (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="mt-2.5 rounded-lg bg-muted/25 p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="CLI file path style"
                  className="inline-flex rounded-md bg-muted/70 p-0.5 text-xs gap-0.5"
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-pressed={pathStyle === "folder"}
                    onClick={() => onPathStyleChange("folder")}
                    className={cn(
                      "rounded-sm h-7 px-2.5 text-[11px] hover:bg-transparent",
                      pathStyle === "folder"
                        ? "bg-background text-foreground shadow-xs hover:bg-background"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Folder Root
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-pressed={pathStyle === "project"}
                    onClick={() => onPathStyleChange("project")}
                    className={cn(
                      "rounded-sm h-7 px-2.5 text-[11px] hover:bg-transparent",
                      pathStyle === "project"
                        ? "bg-background text-foreground shadow-xs hover:bg-background"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Next.js Path
                  </Button>
                </div>

                <div
                  role="group"
                  aria-label="CLI shell format"
                  className="inline-flex rounded-md bg-muted/70 p-0.5 text-xs gap-0.5"
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-pressed={cliFormat === "oneline"}
                    onClick={() => onCliFormatChange("oneline")}
                    className={cn(
                      "rounded-sm h-7 px-2.5 text-[11px] hover:bg-transparent",
                      cliFormat === "oneline"
                        ? "bg-background text-foreground shadow-xs hover:bg-background"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    One-Liner
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-pressed={cliFormat === "powershell"}
                    onClick={() => onCliFormatChange("powershell")}
                    className={cn(
                      "rounded-sm h-7 px-2.5 text-[11px] hover:bg-transparent",
                      cliFormat === "powershell"
                        ? "bg-background text-foreground shadow-xs hover:bg-background"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    PowerShell
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-pressed={cliFormat === "bash"}
                    onClick={() => onCliFormatChange("bash")}
                    className={cn(
                      "rounded-sm h-7 px-2.5 text-[11px] hover:bg-transparent",
                      cliFormat === "bash"
                        ? "bg-background text-foreground shadow-xs hover:bg-background"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Bash
                  </Button>
                </div>
              </div>

              <div className="relative rounded-md border border-border/80 bg-background p-3 pr-20 font-mono text-xs text-foreground">
                <pre className="whitespace-pre-wrap break-all leading-relaxed select-all font-mono">
                  {publishCommand}
                </pre>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={onCopyPublishCli}
                  className="rounded-md absolute top-2 right-2 h-7 gap-1.5 px-2.5 text-xs font-sans"
                >
                  {copiedPublishCli ? (
                    <Check className="size-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="size-3.5" strokeWidth={1.5} />
                  )}
                  <span>{copiedPublishCli ? "Copied" : "Copy"}</span>
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} />
                  <span className="text-[11px] text-muted-foreground shrink-0">
                    First time?
                  </span>
                  <code className="rounded-sm bg-background px-2 py-0.5 font-mono text-[11px] border border-border/80 text-foreground truncate">
                    npm i -g @21st-dev/cli &amp;&amp; 21st login
                  </code>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={onCopySetupCli}
                  className="rounded-md h-7 text-[11px] gap-1 px-2.5 shrink-0"
                >
                  {copiedSetupCli ? (
                    <Check className="size-3 text-emerald-500" />
                  ) : (
                    <Copy className="size-3" strokeWidth={1.5} />
                  )}
                  <span>{copiedSetupCli ? "Copied" : "Copy Setup"}</span>
                </Button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    </div>
  );
}
