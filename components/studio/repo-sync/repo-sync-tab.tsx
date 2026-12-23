"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AppTooltip } from "@/components/ui/tooltip";
import {
  CheckCircle2,
  AlertCircle,
  FileCode2,
  FileJson,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Check,
  Copy,
  Download,
  FolderDown,
  UploadCloud,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RepoGitInfo } from "@/lib/store/studio-store";

export interface RepoSyncActionResult {
  type: "single" | "all";
  repoPath?: string;
  savedCount?: number;
  commitSha?: string;
  commitUrl?: string;
  pushedToGithub?: boolean;
}

export interface BundleStatus {
  type: "success" | "error";
  message: string;
}

interface RepoSyncTabProps {
  activeName: string;
  derivedSlug: string;
  targetDir: string;
  savedRepoCount: number;
  allComponentsCount: number;
  autoSaveToRepo: boolean;
  onAutoSaveChange: (checked: boolean) => void;
  compCode: string;
  demoCode: string;
  cssCode: string;
  compLines: number;
  demoLines: number;
  cssLines: number;
  dependenciesCount: number;
  copiedFileKey: string | null;
  downloadedAll: boolean;
  onCopyFile: (key: string, content: string) => void;
  onDownloadFile: (filename: string, content: string) => void;
  onDownloadAllFiles: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onImportWorkspaceJsonFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExportWorkspaceJson: () => void;
  isExportingBundle: boolean;
  bundleStatus: BundleStatus | null;
  showAdvancedGit: boolean;
  onToggleAdvancedGit: () => void;
  commitMessage: string;
  onCommitMessageChange: (val: string) => void;
  defaultCommitMsg: string;
  pushToGithub: boolean;
  onPushToGithubChange: (checked: boolean) => void;
  githubRepoConfig: {
    repo: string;
    branch: string;
    token: string;
  };
  onGithubRepoConfigChange: (
    config: Partial<{ repo: string; branch: string; token: string }>
  ) => void;
  repoGitInfo: RepoGitInfo | null;
  lastRepoSyncError: string | null;
  actionResult: RepoSyncActionResult | null;
}

export function RepoSyncTab({
  activeName,
  derivedSlug,
  targetDir,
  savedRepoCount,
  allComponentsCount,
  autoSaveToRepo,
  onAutoSaveChange,
  compCode,
  demoCode,
  cssCode,
  compLines,
  demoLines,
  cssLines,
  dependenciesCount,
  copiedFileKey,
  downloadedAll,
  onCopyFile,
  onDownloadFile,
  onDownloadAllFiles,
  fileInputRef,
  onImportWorkspaceJsonFile,
  onExportWorkspaceJson,
  isExportingBundle,
  bundleStatus,
  showAdvancedGit,
  onToggleAdvancedGit,
  commitMessage,
  onCommitMessageChange,
  defaultCommitMsg,
  pushToGithub,
  onPushToGithubChange,
  githubRepoConfig,
  onGithubRepoConfigChange,
  repoGitInfo,
  lastRepoSyncError,
  actionResult,
}: RepoSyncTabProps) {
  const hasDemo = demoCode.trim().length > 0;
  const hasCss = cssCode.trim().length > 0;

  return (
    <div className="space-y-4">
      {/* 1. Auto-Save Toggle & Library Status Strip */}
      <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/25 px-4 py-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-foreground font-sans">
              Auto-Save Edits to Project Repo
            </span>
            <Badge
              variant="success"
              className="rounded-sm text-[11px] py-0 px-1.5 font-sans tabular-nums"
            >
              {savedRepoCount}/{allComponentsCount} synced
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground font-sans leading-relaxed">
            Automatically writes your code and preview snapshot to{" "}
            <span className="font-mono text-foreground/90 break-all">
              {targetDir}/
            </span>{" "}
            as you work.
          </p>
        </div>

        <div className="flex items-center shrink-0">
          <Switch
            checked={autoSaveToRepo}
            onCheckedChange={onAutoSaveChange}
            aria-label="Toggle auto-save to project repository"
          />
        </div>
      </div>

      {/* 2. Target Project Repository File Structure + Quick Copy/Download */}
      <div className="rounded-lg bg-muted/25 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground shrink-0">
              REPO FILES &amp; QUICK EXPORT
            </span>
            <span className="text-border shrink-0">/</span>
            <AppTooltip
              label={<span className="font-mono text-[10px]">{targetDir}/</span>}
              side="bottom"
            >
              <span className="font-mono text-xs font-medium text-foreground truncate cursor-default">
                {targetDir}/
              </span>
            </AppTooltip>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onDownloadAllFiles}
            className="rounded-md h-7 px-2.5 gap-1.5 text-[11px] font-sans shrink-0"
          >
            {downloadedAll ? (
              <>
                <Check className="size-3 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                <span>Downloaded!</span>
              </>
            ) : (
              <>
                <FolderDown className="size-3 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                <span>Download All</span>
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {/* component.tsx */}
          <div className="flex items-center justify-between rounded-lg border border-border/80 bg-background px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileCode2 className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="font-mono text-[11px] text-foreground truncate">
                component.tsx
              </span>
              <span className="font-sans text-[11px] text-muted-foreground tabular-nums shrink-0">
                {compLines}L
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onCopyFile("component.tsx", compCode)}
                aria-label="Copy component.tsx"
                className="size-7 rounded-md text-muted-foreground hover:text-foreground"
              >
                {copiedFileKey === "component.tsx" ? (
                  <Check className="size-3 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Copy className="size-3" strokeWidth={1.5} aria-hidden="true" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onDownloadFile(`${derivedSlug}.tsx`, compCode)}
                aria-label="Download component.tsx"
                className="size-7 rounded-md text-muted-foreground hover:text-foreground"
              >
                <Download className="size-3" strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* default.tsx */}
          <div className="flex items-center justify-between rounded-lg border border-border/80 bg-background px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileCode2 className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="font-mono text-[11px] text-foreground truncate">
                default.tsx
              </span>
              <span className="font-sans text-[11px] text-muted-foreground tabular-nums shrink-0">
                {demoLines}L
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!hasDemo}
                onClick={() => onCopyFile("default.tsx", demoCode)}
                aria-label="Copy default.tsx"
                className="size-7 rounded-md text-muted-foreground hover:text-foreground"
              >
                {copiedFileKey === "default.tsx" ? (
                  <Check className="size-3 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Copy className="size-3" strokeWidth={1.5} aria-hidden="true" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!hasDemo}
                onClick={() =>
                  onDownloadFile(`${derivedSlug}-demo.tsx`, demoCode)
                }
                aria-label="Download default.tsx"
                className="size-7 rounded-md text-muted-foreground hover:text-foreground"
              >
                <Download className="size-3" strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* index.css */}
          <div className="flex items-center justify-between rounded-lg border border-border/80 bg-background px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileCode2 className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="font-mono text-[11px] text-foreground truncate">
                index.css
              </span>
              <span className="font-sans text-[11px] text-muted-foreground tabular-nums shrink-0">
                {cssLines}L
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!hasCss}
                onClick={() => onCopyFile("index.css", cssCode)}
                aria-label="Copy index.css"
                className="size-7 rounded-md text-muted-foreground hover:text-foreground"
              >
                {copiedFileKey === "index.css" ? (
                  <Check className="size-3 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Copy className="size-3" strokeWidth={1.5} aria-hidden="true" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={!hasCss}
                onClick={() => onDownloadFile(`${derivedSlug}.css`, cssCode)}
                aria-label="Download index.css"
                className="size-7 rounded-md text-muted-foreground hover:text-foreground"
              >
                <Download className="size-3" strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </div>
          </div>

          {/* manifest.json & preview.png */}
          <div className="flex items-center justify-between rounded-lg border border-border/80 bg-background px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileJson className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="font-mono text-[11px] text-foreground truncate">
                manifest.json + preview.png
              </span>
            </div>
            <span className="font-sans text-[11px] text-muted-foreground tabular-nums shrink-0">
              {dependenciesCount} deps
            </span>
          </div>
        </div>

        {/* Workspace Backup & Migration Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
          <div className="text-[11px] text-muted-foreground font-sans">
            Workspace Backup Bundle ({allComponentsCount} components):
          </div>
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              aria-label="Import workspace backup JSON file"
              onChange={onImportWorkspaceJsonFile}
              className="hidden"
            />
            <Button
              variant="outline"
              size="sm"
              type="button"
              disabled={isExportingBundle}
              onClick={onExportWorkspaceJson}
              className="rounded-md h-7 px-2.5 text-[11px] font-sans gap-1"
            >
              {isExportingBundle ? (
                <Loader2 className="size-3 animate-spin text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Download className="size-3 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>
                {isExportingBundle
                  ? "Exporting..."
                  : `Export All (${allComponentsCount}) .json`}
              </span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md h-7 px-2.5 text-[11px] font-sans gap-1"
            >
              <UploadCloud className="size-3 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              <span>Import Backup .json</span>
            </Button>
          </div>
        </div>
        {bundleStatus && (
          <div
            role={bundleStatus.type === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start gap-1.5 text-[11px] font-sans pt-0.5",
              bundleStatus.type === "error"
                ? "text-destructive"
                : "text-emerald-600 dark:text-emerald-400"
            )}
          >
            {bundleStatus.type === "error" ? (
              <AlertCircle className="size-3.5 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-3.5 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span className="min-w-0 break-words">{bundleStatus.message}</span>
          </div>
        )}
      </div>

      {/* 3. Optional Collapsible: Direct GitHub API Push */}
      <div className="rounded-lg bg-muted/25 px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground font-sans">
            Optional: Custom Git Commit &amp; Direct Remote GitHub Push
          </span>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            aria-expanded={showAdvancedGit}
            onClick={onToggleAdvancedGit}
            className="h-7 px-2 text-[11px] font-sans text-muted-foreground hover:text-foreground rounded-md gap-1 shrink-0"
          >
            <span>{showAdvancedGit ? "Hide Options" : "Configure"}</span>
            {showAdvancedGit ? (
              <ChevronUp className="size-3" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3" strokeWidth={1.5} aria-hidden="true" />
            )}
          </Button>
        </div>

        {showAdvancedGit && (
          <div className="mt-3 pt-3 border-t border-border/70 space-y-3">
            <div>
              <label
                htmlFor="repo-sync-commit-message"
                className="text-xs font-medium text-foreground font-sans"
              >
                Commit Message (Optional)
              </label>
              <Input
                id="repo-sync-commit-message"
                type="text"
                value={commitMessage}
                onChange={(e) => onCommitMessageChange(e.target.value)}
                placeholder={defaultCommitMsg}
                className="mt-1.5 h-8 text-xs rounded-md bg-background font-sans"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-foreground font-sans">
                Also push directly to a remote GitHub branch via REST API
              </span>
              <Switch
                checked={pushToGithub}
                onCheckedChange={onPushToGithubChange}
                aria-label="Also push commit directly to remote GitHub API"
              />
            </div>

            {pushToGithub && (
              <div className="rounded-md border border-border/80 bg-background p-3 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="repo-sync-github-repo"
                      className="text-[11px] font-medium text-muted-foreground font-sans"
                    >
                      Repository (owner/repo)
                    </label>
                    <Input
                      id="repo-sync-github-repo"
                      type="text"
                      value={githubRepoConfig.repo}
                      onChange={(e) =>
                        onGithubRepoConfigChange({ repo: e.target.value })
                      }
                      placeholder={
                        repoGitInfo?.envGithubRepo ||
                        "username/component-studio"
                      }
                      className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="repo-sync-github-branch"
                      className="text-[11px] font-medium text-muted-foreground font-sans"
                    >
                      Branch
                    </label>
                    <Input
                      id="repo-sync-github-branch"
                      type="text"
                      value={githubRepoConfig.branch}
                      onChange={(e) =>
                        onGithubRepoConfigChange({ branch: e.target.value })
                      }
                      placeholder={repoGitInfo?.envGithubBranch || "main"}
                      className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="repo-sync-github-token"
                    className="text-[11px] font-medium text-muted-foreground font-sans"
                  >
                    GitHub Personal Access Token (repo scope)
                  </label>
                  <Input
                    id="repo-sync-github-token"
                    type="password"
                    value={githubRepoConfig.token}
                    onChange={(e) =>
                      onGithubRepoConfigChange({ token: e.target.value })
                    }
                    placeholder={
                      repoGitInfo?.hasGithubToken
                        ? "Configured via server GITHUB_TOKEN"
                        : "ghp_xxxxxxxxxxxxxxxxxxxx"
                    }
                    className="mt-1 h-8 text-xs rounded-md font-mono bg-card"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Live Status / Error / Success Banner */}
      {lastRepoSyncError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/35 bg-destructive/10 p-3 text-xs text-destructive font-sans"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Repository Sync Error</div>
            <div className="text-[11px] opacity-90 break-words mt-0.5">
              {lastRepoSyncError}
            </div>
          </div>
        </div>
      )}

      {actionResult && !lastRepoSyncError && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400 font-sans"
        >
          <div className="flex items-start gap-2 min-w-0">
            <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-emerald-500" strokeWidth={1.5} aria-hidden="true" />
            <div className="space-y-0.5 min-w-0">
              <div className="font-semibold">
                {actionResult.type === "single"
                  ? `Saved "${activeName}" into Project Repository!`
                  : `Synced ${actionResult.savedCount ?? 0} component${
                      actionResult.savedCount === 1 ? "" : "s"
                    } into Project Repository!`}
              </div>
              <div className="text-[11px] opacity-90">
                Written to{" "}
                <span className="font-mono">
                  {actionResult.repoPath || "registry/components/"}
                </span>{" "}
                and indexed in{" "}
                <span className="font-mono">registry/index.json</span>
                {actionResult.commitSha
                  ? ` • Commit ${actionResult.commitSha}`
                  : ""}
              </div>
            </div>
          </div>

          {actionResult.commitUrl && (
            <Button
              variant="outline"
              size="sm"
              asChild
              className="rounded-md h-7 px-2.5 text-[11px] font-sans shrink-0 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
            >
              <a
                href={actionResult.commitUrl}
                target="_blank"
                rel="noreferrer"
              >
                <span>View on GitHub</span>
                <ExternalLink className="size-3 ml-1" />
              </a>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
