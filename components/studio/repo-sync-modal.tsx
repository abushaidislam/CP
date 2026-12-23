"use client";

import React, { useState, useMemo, useEffect } from "react";
import confetti from "canvas-confetti";
import { useShallow } from "zustand/react/shallow";
import { useStudioStore } from "@/lib/store/studio-store";
import { parseComponentAST } from "@/lib/sandbox/ast-parser";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AppTooltip } from "@/components/ui/tooltip";
import {
  GitCommit,
  GitBranch,
  FolderGit2,
  Loader2,
  Layers,
  ExternalLink,
  Check,
  RefreshCw,
  UploadCloud,
  Sparkles,
  Rocket,
  Cloud,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  RepoSyncTab,
  type BundleStatus,
  type RepoSyncActionResult,
} from "./repo-sync/repo-sync-tab";
import {
  PublishExportTab,
  type DaemonConnectionState,
  type FallbackPublishJobInfo,
  type PublishLogEntry,
} from "./repo-sync/publish-export-tab";
import {
  CloudPublishTab,
  type CloudPublishResultInfo,
} from "./repo-sync/cloud-publish-tab";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { useTenantSession } from "@/lib/hooks/use-tenant-session";
import { hasRequiredRole } from "@/lib/auth/types";
import type { CloudComponentVersionSummary } from "@/lib/registry/cloud-registry";
import { scanComponentSourceSecurity } from "@/lib/security/component-scanner";
import {
  buildPublishDependencyMap,
  ensurePublishDescription,
  normalizeComponentRef,
  normalizePublishTags,
  normalizeWebsiteUrl,
  type CliPublishMode,
  type CliPublishRegistry,
  type CliPublishResult,
} from "@/lib/cli/publish-job";
import type { ComponentVariant, StudioFiles, UserComponent } from "@/lib/store/types";

const CSTUDIO_DAEMON_URL = "http://127.0.0.1:4821";
const CSTUDIO_PAIRING_STORAGE_KEY = "cstudio_pairing_code";

function toCleanSlug(raw: string): string {
  return (
    raw
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "custom-component"
  );
}

function countLines(code: string): number {
  return code.length === 0 ? 0 : code.split("\n").length;
}

export function RepoSyncModal() {
  const {
    files,
    dependencies,
    currentTemplateId,
    userComponents,
    isRepoSyncModalOpen,
    isPublishModalOpen,
    setRepoSyncModalOpen,
    repoSyncStatus,
    autoSaveToRepo,
    setAutoSaveToRepo,
    lastRepoSyncError,
    repoGitInfo,
    githubRepoConfig,
    setGithubRepoConfig,
    saveComponentToProjectRepo,
    syncAllComponentsToProjectRepo,
    hydrateFromProjectRepo,
    importWorkspaceBundle,
  } = useStudioStore(
    useShallow((state) => ({
      files: state.files,
      dependencies: state.dependencies,
      currentTemplateId: state.currentTemplateId,
      userComponents: state.userComponents,
      isRepoSyncModalOpen: state.isRepoSyncModalOpen,
      isPublishModalOpen: state.isPublishModalOpen,
      setRepoSyncModalOpen: state.setRepoSyncModalOpen,
      repoSyncStatus: state.repoSyncStatus,
      autoSaveToRepo: state.autoSaveToRepo,
      setAutoSaveToRepo: state.setAutoSaveToRepo,
      lastRepoSyncError: state.lastRepoSyncError,
      repoGitInfo: state.repoGitInfo,
      githubRepoConfig: state.githubRepoConfig,
      setGithubRepoConfig: state.setGithubRepoConfig,
      saveComponentToProjectRepo: state.saveComponentToProjectRepo,
      syncAllComponentsToProjectRepo: state.syncAllComponentsToProjectRepo,
      hydrateFromProjectRepo: state.hydrateFromProjectRepo,
      importWorkspaceBundle: state.importWorkspaceBundle,
    }))
  );

  const isOpen = Boolean(isRepoSyncModalOpen || isPublishModalOpen);
  const [activeTab, setActiveTab] = useState<"repo" | "cloud" | "publish">("repo");

  const {
    snapshot: tenantSnapshot,
    isLoading: isTenantLoading,
    refresh: refreshTenantSession,
  } = useTenantSession();
  const [isCloudAuthOpen, setIsCloudAuthOpen] = useState(false);

  const activeComponent = userComponents?.[currentTemplateId];
  const allComponentsCount = Object.keys(userComponents || {}).length;
  const savedRepoCount = Object.values(userComponents || {}).filter(
    (c) => c.savedInRepo
  ).length;
  const syncableComponentsCount = useMemo(
    () =>
      Object.values(userComponents || {}).filter(
        (c) =>
          c &&
          (c.id === currentTemplateId ||
            (c.filesLoaded !== false && Boolean(c.files?.["component.tsx"])))
      ).length,
    [userComponents, currentTemplateId]
  );

  const ast = useMemo(() => {
    return parseComponentAST(
      files["component.tsx"] || "",
      files["default.tsx"] || files["demo.tsx"] || "",
      files["index.css"] || ""
    );
  }, [files]);

  // CLI Publish Tab state (isolated from Project Repo target path)
  const [customTitle, setCustomTitle] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customTags, setCustomTags] = useState("");
  const [visibility, setVisibility] = useState<"published" | "private">(
    "published"
  );
  const [cliFormat, setCliFormat] = useState<"oneline" | "powershell" | "bash">(
    "oneline"
  );
  const [pathStyle, setPathStyle] = useState<"folder" | "project">("folder");
  const [copiedPublishCli, setCopiedPublishCli] = useState(false);
  const [copiedSetupCli, setCopiedSetupCli] = useState(false);
  const [downloadedAll, setDownloadedAll] = useState(false);

  // cstudio Hybrid CLI Publish state
  const [publishMode, setPublishMode] = useState<CliPublishMode>("draft");
  const [publishRegistry, setPublishRegistry] = useState<CliPublishRegistry>("ui");
  const [submitToCatalog, setSubmitToCatalog] = useState(false);
  const [librarySlug, setLibrarySlug] = useState("");
  const [componentRef, setComponentRef] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [daemonState, setDaemonState] = useState<DaemonConnectionState>("checking");
  const [hasLocal21stCli, setHasLocal21stCli] = useState<boolean | undefined>(undefined);
  const [pairingCode, setPairingCode] = useState("");
  const [isPublishingCli, setIsPublishingCli] = useState(false);
  const [publishLogs, setPublishLogs] = useState<PublishLogEntry[]>([]);
  const [publishResult, setPublishResult] = useState<CliPublishResult | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [fallbackJob, setFallbackJob] = useState<FallbackPublishJobInfo | null>(null);
  const [copiedFallbackCmd, setCopiedFallbackCmd] = useState(false);

  // Project Repo identity (authoritative, matches what saveComponentToProjectRepo writes)
  const repoComponentName =
    activeComponent?.name || ast.title || "Interactive Component";

  const repoSlug = useMemo(() => {
    return toCleanSlug(
      activeComponent?.repoSlug ||
        (activeComponent?.isBuiltIn ? activeComponent.id : repoComponentName)
    );
  }, [activeComponent, repoComponentName]);

  // CLI Publish identity (optional overrides scoped strictly to Tab 2 CLI command)
  const publishName = customTitle.trim() || repoComponentName;
  const publishSlug = useMemo(() => {
    return toCleanSlug(customSlug.trim() || repoSlug);
  }, [customSlug, repoSlug]);

  const defaultCommitMsg = `feat(registry): save ${repoComponentName} (${repoSlug}) to project repo`;
  const [commitMessage, setCommitMessage] = useState("");
  const [pushToGithub, setPushToGithub] = useState(false);
  const [showAdvancedGit, setShowAdvancedGit] = useState(false);
  const [copiedFileKey, setCopiedFileKey] = useState<string | null>(null);
  const [actionResult, setActionResult] = useState<RepoSyncActionResult | null>(
    null
  );
  const [isExportingBundle, setIsExportingBundle] = useState(false);
  const [bundleStatus, setBundleStatus] = useState<BundleStatus | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Cloud Workspace Publish state (null = inherit active component default; "" = user cleared input)
  const [cloudTitle, setCloudTitle] = useState<string | null>(null);
  const [cloudSlug, setCloudSlug] = useState<string | null>(null);
  const [cloudVersion, setCloudVersion] = useState("1.0.0");
  const [cloudCategory, setCloudCategory] = useState<string | null>(null);
  const [cloudDescription, setCloudDescription] = useState<string | null>(null);
  const [cloudIncludeThumb, setCloudIncludeThumb] = useState(true);
  const [cloudVersions, setCloudVersions] = useState<
    CloudComponentVersionSummary[]
  >([]);
  const [isLoadingCloudVersions, setIsLoadingCloudVersions] = useState(false);
  const [isPublishingCloud, setIsPublishingCloud] = useState(false);
  const [cloudPublishError, setCloudPublishError] = useState<string | null>(
    null
  );
  const [cloudPublishResult, setCloudPublishResult] =
    useState<CloudPublishResultInfo | null>(null);
  const cloudVersionFetchSeqRef = React.useRef(0);

  useEffect(() => {
    if (isOpen) {
      hydrateFromProjectRepo();
      setActionResult(null);
      setCloudPublishError(null);
      setCloudPublishResult(null);
      if (isPublishModalOpen) {
        setActiveTab("publish");
      }
    }
  }, [isOpen, isPublishModalOpen, hydrateFromProjectRepo]);

  const effectiveCloudTitle = (cloudTitle ?? "").trim() || repoComponentName;
  const effectiveCloudSlug = toCleanSlug((cloudSlug ?? "").trim() || repoSlug);
  const effectiveCloudCategory =
    (cloudCategory ?? "").trim() || activeComponent?.category || "Custom";
  const effectiveCloudDescription =
    (cloudDescription ?? "").trim() || activeComponent?.description || "";
  const cloudSecurityScan = useMemo(
    () => scanComponentSourceSecurity(files["component.tsx"] || ""),
    [files]
  );

  const loadCloudComponentVersions = React.useCallback(
    async (workspaceId: string, slug: string) => {
      const seq = ++cloudVersionFetchSeqRef.current;
      setIsLoadingCloudVersions(true);
      try {
        const res = await fetch(
          `/api/v1/workspaces/${workspaceId}/registries/${encodeURIComponent(slug)}`,
          { method: "GET", cache: "no-store", credentials: "same-origin" }
        );
        if (seq !== cloudVersionFetchSeqRef.current) return;
        if (!res.ok) {
          setCloudVersions([]);
          return;
        }
        const data = await res.json();
        if (seq !== cloudVersionFetchSeqRef.current) return;
        const versions = Array.isArray(data.versions)
          ? (data.versions as CloudComponentVersionSummary[])
          : [];
        setCloudVersions(versions);
        if (versions.length > 0) {
          const parts = versions[0].version.split(".").map((n) => Number(n));
          if (parts.length === 3 && parts.every((n) => Number.isInteger(n) && n >= 0)) {
            setCloudVersion(`${parts[0]}.${parts[1]}.${parts[2] + 1}`);
          }
        } else {
          setCloudVersion("1.0.0");
        }
      } catch {
        if (seq === cloudVersionFetchSeqRef.current) {
          setCloudVersions([]);
        }
      } finally {
        if (seq === cloudVersionFetchSeqRef.current) {
          setIsLoadingCloudVersions(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const wsId = tenantSnapshot.activeWorkspace?.id;
    if (isOpen && activeTab === "cloud" && tenantSnapshot.authenticated && wsId) {
      loadCloudComponentVersions(wsId, effectiveCloudSlug);
    }
  }, [
    isOpen,
    activeTab,
    tenantSnapshot.authenticated,
    tenantSnapshot.activeWorkspace?.id,
    effectiveCloudSlug,
    loadCloudComponentVersions,
  ]);

  const handlePublishToCloud = async () => {
    const wsId = tenantSnapshot.activeWorkspace?.id;
    if (!wsId) {
      setIsCloudAuthOpen(true);
      return;
    }

    setCloudPublishError(null);
    setCloudPublishResult(null);
    setIsPublishingCloud(true);

    try {
      const thumb = activeComponent?.previewImage;
      const thumbnailBase64 =
        cloudIncludeThumb &&
        typeof thumb === "string" &&
        /^data:image\/(?:png|jpeg|webp);base64,/i.test(thumb)
          ? thumb
          : undefined;

      const res = await fetch(`/api/v1/workspaces/${wsId}/registries/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          slug: effectiveCloudSlug,
          title: effectiveCloudTitle,
          description: effectiveCloudDescription,
          category: effectiveCloudCategory,
          version: cloudVersion.trim() || "1.0.0",
          source: files["component.tsx"] || "",
          demoSource: files["default.tsx"] || files["demo.tsx"] || "",
          cssSource: files["index.css"] || "",
          dependencies,
          thumbnailBase64,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const errMsg = data.error || "Failed to publish to Cloud Workspace.";
        setCloudPublishError(errMsg);
        toast.error(errMsg);
        return;
      }

      setCloudPublishResult({
        slug: data.component?.slug || effectiveCloudSlug,
        version: data.version,
        contentHash: data.contentHash,
        thumbnailUrl: data.thumbnailUrl ?? null,
      });
      toast.success(
        `Published ${data.component?.slug || effectiveCloudSlug}@${data.version} to Cloud Workspace.`
      );
      confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
      await loadCloudComponentVersions(wsId, effectiveCloudSlug);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Network error while publishing to Cloud Workspace.";
      setCloudPublishError(msg);
      toast.error(msg);
    } finally {
      setIsPublishingCloud(false);
    }
  };

  // Hydrate pairing code from localStorage once on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CSTUDIO_PAIRING_STORAGE_KEY);
      if (saved) setPairingCode(saved);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const checkDaemonHealth = React.useCallback(async () => {
    setDaemonState("checking");
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1600);
      const res = await fetch(`${CSTUDIO_DAEMON_URL}/health`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        setDaemonState("offline");
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        originAllowed?: boolean;
        has21stCli?: boolean;
      };
      if (data.ok) {
        setHasLocal21stCli(data.has21stCli);
        setDaemonState(data.originAllowed === false ? "origin-blocked" : "connected");
      } else {
        setDaemonState("offline");
      }
    } catch {
      setDaemonState("offline");
    }
  }, []);

  useEffect(() => {
    if (isOpen && activeTab === "publish") {
      checkDaemonHealth();
    }
  }, [isOpen, activeTab, checkDaemonHealth]);

  // Reset per-component modal inputs whenever active component changes
  useEffect(() => {
    cloudVersionFetchSeqRef.current += 1;
    setCustomTitle("");
    setCustomSlug("");
    setCustomDescription("");
    setCustomTags("");
    setLibrarySlug("");
    setComponentRef("");
    setWebsiteUrl("");
    setSubmitToCatalog(false);
    setPublishRegistry("ui");
    setCommitMessage("");
    setActionResult(null);
    setBundleStatus(null);
    setPublishLogs([]);
    setPublishResult(null);
    setPublishError(null);
    setFallbackJob(null);
    setCloudTitle(null);
    setCloudSlug(null);
    setCloudCategory(null);
    setCloudDescription(null);
    setCloudVersion("1.0.0");
    setCloudVersions([]);
    setCloudPublishError(null);
    setCloudPublishResult(null);
  }, [currentTemplateId]);

  // Clear stale save banner/button state whenever the component becomes dirty again
  useEffect(() => {
    if (repoSyncStatus === "dirty") {
      setActionResult(null);
    }
  }, [repoSyncStatus]);

  useEffect(() => {
    if (lastRepoSyncError && /github/i.test(lastRepoSyncError)) {
      setShowAdvancedGit(true);
      setPushToGithub(true);
    }
  }, [lastRepoSyncError]);

  const compCode = files["component.tsx"] || "";
  const demoCode = files["default.tsx"] || files["demo.tsx"] || "";
  const cssCode =
    files["index.css"] ||
    "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n";

  const compLines = countLines(compCode);
  const demoLines = countLines(demoCode);
  const cssLines = countLines(cssCode);

  const repoTargetDir = `registry/components/${repoSlug}`;
  const repoCompFilename = `${repoSlug}.tsx`;
  const repoDemoFilename = `${repoSlug}-demo.tsx`;
  const repoCssFilename = `${repoSlug}.css`;

  const publishCompFilename = `${publishSlug}.tsx`;
  const publishDemoFilename = `${publishSlug}-demo.tsx`;
  const compPath =
    pathStyle === "folder"
      ? `./${publishCompFilename}`
      : `./components/ui/${publishCompFilename}`;
  const demoPath =
    pathStyle === "folder"
      ? `./${publishDemoFilename}`
      : `./components/demo/${publishDemoFilename}`;
  const hasDemo = demoCode.trim().length > 0;
  const hasCss = cssCode.trim().length > 0;

  const escapeCliArg = (val: string) =>
    val.replace(/[\r\n]/g, " ").replace(/(["`$\\])/g, "\\$1");

  const publishCommand = useMemo(() => {
    const safeName = escapeCliArg(publishName);
    const safeSlug = escapeCliArg(publishSlug);
    const resolvedDesc = ensurePublishDescription(
      customDescription || activeComponent?.description,
      publishName
    );
    const safeDescription = escapeCliArg(resolvedDesc);
    const safeTags = customTags.trim() ? escapeCliArg(customTags.trim()) : "";
    const safeLib = librarySlug.trim() ? escapeCliArg(librarySlug.trim()) : "";
    const normalizedCompRef = normalizeComponentRef(componentRef);
    const normalizedWebsite = normalizeWebsiteUrl(websiteUrl);
    const modeFlag = publishMode === "auto" ? "--auto" : "--prepare";
    const shouldSubmitCatalog =
      submitToCatalog && publishMode === "auto" && visibility === "published";

    const flags: string[] = [];
    if (hasDemo) flags.push(`--demo ${demoPath}`);
    flags.push(`--name "${safeName}"`);
    flags.push(`--slug "${safeSlug}"`);
    flags.push(`--visibility ${visibility}`);
    flags.push(`--registry ${publishRegistry}`);
    flags.push(`--description "${safeDescription}"`);
    if (safeTags) flags.push(`--tags "${safeTags}"`);
    if (safeLib) flags.push(`--to "${safeLib}"`);
    if (normalizedCompRef) flags.push(`--component ${normalizedCompRef}`);
    if (normalizedWebsite) flags.push(`--website "${escapeCliArg(normalizedWebsite)}"`);
    flags.push(modeFlag);

    if (cliFormat === "powershell") {
      const mainCmd = `21st publish ${compPath} \`\n  ${flags.join(" `\n  ")}`;
      return shouldSubmitCatalog
        ? `${mainCmd}; if ($LASTEXITCODE -eq 0) { 21st submit "${safeSlug}" }`
        : mainCmd;
    }
    if (cliFormat === "bash") {
      const mainCmd = `21st publish ${compPath} \\\n  ${flags.join(" \\\n  ")}`;
      return shouldSubmitCatalog
        ? `${mainCmd} && \\\n  21st submit "${safeSlug}"`
        : mainCmd;
    }
    const mainCmd = `21st publish ${compPath} ${flags.join(" ")}`;
    return shouldSubmitCatalog
      ? `${mainCmd} && 21st submit "${safeSlug}"`
      : mainCmd;
  }, [
    compPath,
    demoPath,
    hasDemo,
    publishName,
    publishSlug,
    customDescription,
    activeComponent?.description,
    visibility,
    publishRegistry,
    publishMode,
    submitToCatalog,
    librarySlug,
    componentRef,
    websiteUrl,
    customTags,
    cliFormat,
  ]);

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (!navigator.clipboard?.writeText) {
        toast.error("Clipboard is unavailable in this browser context.");
        return false;
      }
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      toast.error("Failed to copy to clipboard. Please copy manually.");
      return false;
    }
  };

  const handleCopyFile = async (key: string, content: string) => {
    const ok = await copyTextToClipboard(content);
    if (!ok) return;
    setCopiedFileKey(key);
    setTimeout(() => setCopiedFileKey(null), 1800);
  };

  const handleDownloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllFiles = () => {
    const downloads: Array<{ filename: string; content: string }> = [
      { filename: repoCompFilename, content: compCode },
    ];
    if (hasDemo) {
      downloads.push({ filename: repoDemoFilename, content: demoCode });
    }
    if (hasCss) {
      downloads.push({ filename: repoCssFilename, content: cssCode });
    }
    downloads.forEach((item, index) => {
      if (index === 0) {
        handleDownloadFile(item.filename, item.content);
      } else {
        setTimeout(() => {
          handleDownloadFile(item.filename, item.content);
        }, index * 180);
      }
    });
    setDownloadedAll(true);
    setTimeout(() => setDownloadedAll(false), 2200);
    confetti({ particleCount: 55, spread: 60, origin: { y: 0.65 } });
  };

  const handleCopyPublishCli = async () => {
    const ok = await copyTextToClipboard(publishCommand);
    if (!ok) return;
    setCopiedPublishCli(true);
    setTimeout(() => setCopiedPublishCli(false), 2000);
    confetti({ particleCount: 55, spread: 60, origin: { y: 0.65 } });
  };

  const handleCopySetupCli = async () => {
    const ok = await copyTextToClipboard("npm i -g @21st-dev/cli && 21st login");
    if (!ok) return;
    setCopiedSetupCli(true);
    setTimeout(() => setCopiedSetupCli(false), 2000);
  };

  const handlePairingCodeChange = (val: string) => {
    setPairingCode(val);
    setPublishError(null);
    try {
      if (val.trim()) {
        window.localStorage.setItem(CSTUDIO_PAIRING_STORAGE_KEY, val.trim());
      } else {
        window.localStorage.removeItem(CSTUDIO_PAIRING_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  };

  const handleCopyFallbackCmd = async () => {
    if (!fallbackJob) return;
    const ok = await copyTextToClipboard(fallbackJob.command);
    if (!ok) return;
    setCopiedFallbackCmd(true);
    setTimeout(() => setCopiedFallbackCmd(false), 2000);
  };

  const appendPublishLog = (stream: "status" | "stdout" | "stderr", text: string) => {
    setPublishLogs((prev) => [
      ...prev.slice(-150),
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        stream,
        text,
      },
    ]);
  };

  const handlePublishViaCli = async () => {
    if (!compCode.trim()) {
      setPublishError("Component code is empty. Add component code before publishing.");
      return;
    }

    const normalizedCompRef = normalizeComponentRef(componentRef);
    if (componentRef.trim() && !normalizedCompRef) {
      setPublishError("Invalid Component ID. Use a positive number (e.g. 123) or component:123.");
      return;
    }

    const normalizedWebsite = normalizeWebsiteUrl(websiteUrl);
    if (websiteUrl.trim() && !normalizedWebsite) {
      setPublishError("Invalid Website URL. Enter a full http:// or https:// URL.");
      return;
    }

    setIsPublishingCli(true);
    setPublishError(null);
    setPublishResult(null);
    setFallbackJob(null);
    setPublishLogs([]);

    const resolvedTags = normalizePublishTags(
      customTags.trim()
        ? customTags
        : activeComponent?.tags?.length
        ? activeComponent.tags
        : activeComponent?.category
        ? [activeComponent.category]
        : []
    );

    const payload = {
      name: publishName,
      slug: publishSlug,
      title: publishName,
      description: ensurePublishDescription(
        customDescription || activeComponent?.description,
        publishName
      ),
      tags: resolvedTags,
      visibility,
      registry: publishRegistry,
      librarySlug: librarySlug.trim() || undefined,
      mode: publishMode,
      submitToCatalog:
        submitToCatalog &&
        publishMode === "auto" &&
        visibility === "published",
      componentRef: normalizedCompRef,
      websiteUrl: normalizedWebsite,
      componentCode: compCode,
      demoCode,
      cssCode: hasCss ? cssCode : "",
      dependencies: buildPublishDependencyMap(compCode, demoCode, dependencies),
    };

    // Path A: Try direct local daemon streaming if connected and paired
    if (daemonState === "connected" && pairingCode.trim()) {
      try {
        const res = await fetch(`${CSTUDIO_DAEMON_URL}/publish`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CStudio-Pairing-Code": pairingCode.trim(),
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          setPublishError(
            errBody.error || `Local cstudio agent returned HTTP ${res.status}.`
          );
          setIsPublishingCli(false);
          return;
        }

        const reader = res.body?.getReader();
        if (!reader) {
          setPublishError("Local daemon did not return a readable stream.");
          setIsPublishingCli(false);
          return;
        }

        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const evt = JSON.parse(line) as
                | { type: "status"; message: string }
                | { type: "log"; stream: "stdout" | "stderr"; line: string }
                | { type: "result"; result: CliPublishResult };
              if (evt.type === "status") {
                appendPublishLog("status", evt.message);
              } else if (evt.type === "log") {
                appendPublishLog(evt.stream, evt.line);
              } else if (evt.type === "result") {
                setPublishResult(evt.result);
                if (evt.result.state === "published" || evt.result.state === "draft") {
                  confetti({ particleCount: 65, spread: 65, origin: { y: 0.65 } });
                }
              }
            } catch {
              // Ignore malformed NDJSON chunk
            }
          }
        }
        setIsPublishingCli(false);
        return;
      } catch {
        // Local daemon connection dropped mid-flight; fall through to online job fallback
        setDaemonState("offline");
      }
    }

    // Path B: Create short-lived online job and return 1-line laptop CLI fallback command
    try {
      const res = await fetch("/api/cli/publish-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        token?: string;
        expiresAt?: number;
        distributed?: boolean;
        error?: string;
      };
      if (!res.ok || !data.success || !data.token) {
        setPublishError(data.error || "Failed to create publish job.");
        setIsPublishingCli(false);
        return;
      }

      const origin =
        typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      const cmd = `cstudio publish ${data.token} --url ${origin}`;
      setFallbackJob({
        token: data.token,
        command: cmd,
        expiresAt: data.expiresAt || Date.now() + 600_000,
        distributed: Boolean(data.distributed),
      });
      const copied = await copyTextToClipboard(cmd);
      if (copied) {
        setCopiedFallbackCmd(true);
        setTimeout(() => setCopiedFallbackCmd(false), 2000);
      }
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : "Failed to create publish job."
      );
    } finally {
      setIsPublishingCli(false);
    }
  };

  const handleExportWorkspaceJson = async () => {
    setIsExportingBundle(true);
    setBundleStatus(null);
    try {
      // Export strictly sanitized component & variant data — never dump raw localStorage or credentials
      const storeState = useStudioStore.getState();
      const exportComponents: Record<string, UserComponent> = {};
      const exportVariants: Record<string, ComponentVariant[]> = {
        ...(storeState.variantsByTemplate || {}),
      };
      const exportActiveVariants: Record<string, string> = {
        ...(storeState.activeVariantByTemplate || {}),
      };

      const localEntries = Object.entries(storeState.userComponents || {});
      const hasUnloadedSummary = localEntries.some(
        ([, comp]) =>
          comp &&
          (comp.filesLoaded === false || !comp.files?.["component.tsx"])
      );

      const serverFullMap = new Map<
        string,
        {
          manifest: {
            id: string;
            slug: string;
            name: string;
            description?: string;
            category?: string;
            isBuiltIn?: boolean;
            createdAt?: number;
            updatedAt?: number;
            lastRepoSyncAt?: number;
            dependencies?: string[];
            previewImage?: string;
            variants?: ComponentVariant[];
            activeVariantId?: string;
          };
          files: StudioFiles;
        }
      >();
      let fullFetchFailed = false;

      if (hasUnloadedSummary) {
        try {
          const res = await fetch("/api/repo-sync?mode=full", {
            method: "GET",
            credentials: "same-origin",
            headers: { Accept: "application/json" },
          });
          if (res.ok) {
            const data = (await res.json()) as {
              success?: boolean;
              components?: Array<{
                manifest: {
                  id: string;
                  slug: string;
                  name: string;
                  description?: string;
                  category?: string;
                  isBuiltIn?: boolean;
                  createdAt?: number;
                  updatedAt?: number;
                  lastRepoSyncAt?: number;
                  dependencies?: string[];
                  previewImage?: string;
                  variants?: ComponentVariant[];
                  activeVariantId?: string;
                };
                files: StudioFiles;
              }>;
            };
            if (data.success && Array.isArray(data.components)) {
              for (const item of data.components) {
                if (item?.manifest?.id) {
                  serverFullMap.set(item.manifest.id, item);
                }
              }
            } else {
              fullFetchFailed = true;
            }
          } else {
            fullFetchFailed = true;
          }
        } catch {
          fullFetchFailed = true;
        }
      }

      let skippedUnloadedCount = 0;

      for (const [id, comp] of localEntries) {
        if (!comp) continue;
        const isActive = id === storeState.currentTemplateId;
        const hasLocalSource =
          isActive ||
          (comp.filesLoaded !== false && Boolean(comp.files?.["component.tsx"]));

        if (hasLocalSource) {
          const resolvedFiles = isActive
            ? {
                ...storeState.files,
                "default.tsx":
                  storeState.files["default.tsx"] ??
                  storeState.files["demo.tsx"] ??
                  "",
                "demo.tsx":
                  storeState.files["demo.tsx"] ??
                  storeState.files["default.tsx"] ??
                  "",
              }
            : comp.files;
          if (!resolvedFiles?.["component.tsx"]) {
            skippedUnloadedCount++;
            continue;
          }
          exportComponents[id] = {
            ...comp,
            files: resolvedFiles,
            dependencies: isActive
              ? [...storeState.dependencies]
              : comp.dependencies || [],
            filesLoaded: true,
          };
          continue;
        }

        const serverEntry = serverFullMap.get(id);
        if (serverEntry?.files?.["component.tsx"]) {
          exportComponents[id] = {
            ...comp,
            files: serverEntry.files,
            dependencies:
              serverEntry.manifest.dependencies || comp.dependencies || [],
            filesLoaded: true,
          };
          if (
            Array.isArray(serverEntry.manifest.variants) &&
            serverEntry.manifest.variants.length > 0 &&
            !exportVariants[id]
          ) {
            exportVariants[id] = serverEntry.manifest.variants;
          }
          if (
            serverEntry.manifest.activeVariantId &&
            !exportActiveVariants[id]
          ) {
            exportActiveVariants[id] = serverEntry.manifest.activeVariantId;
          }
        } else {
          skippedUnloadedCount++;
        }
      }

      const exportedCount = Object.keys(exportComponents).length;
      if (exportedCount === 0) {
        setBundleStatus({
          type: "error",
          message:
            "Could not load source files for any component. Open a component or verify the server connection and try again.",
        });
        return;
      }

      const payload = JSON.stringify(
        {
          version: 1,
          exportedAt: new Date().toISOString(),
          state: {
            userComponents: exportComponents,
            variantsByTemplate: exportVariants,
            activeVariantByTemplate: exportActiveVariants,
          },
        },
        null,
        2
      );
      const blob = new Blob([payload], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `component-studio-backup-${exportedCount}-components.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      if (skippedUnloadedCount > 0 || fullFetchFailed) {
        setBundleStatus({
          type: "error",
          message: `Exported ${exportedCount} complete components (${skippedUnloadedCount} unloaded summary entries skipped because full repo fetch failed).`,
        });
      } else {
        setBundleStatus({
          type: "success",
          message: `Exported all ${exportedCount} complete components to sanitized backup .json`,
        });
      }
    } finally {
      setIsExportingBundle(false);
    }
  };

  const handleImportWorkspaceJsonFile = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      const res = importWorkspaceBundle(content);
      if (res.success) {
        setBundleStatus({
          type: "success",
          message: `Imported ${res.importedCount} component${
            res.importedCount === 1 ? "" : "s"
          }! Click 'Sync' below to save them to the repository.`,
        });
        confetti({ particleCount: 55, spread: 60, origin: { y: 0.65 } });
      } else {
        setBundleStatus({
          type: "error",
          message: res.error || "Failed to import JSON backup.",
        });
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    };
    reader.onerror = () => {
      setBundleStatus({
        type: "error",
        message: "Failed to read the selected JSON backup file.",
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleSaveActiveToRepo = async () => {
    setActionResult(null);
    const wasPushEnabled = pushToGithub;
    const res = await saveComponentToProjectRepo({
      componentId: currentTemplateId,
      commitMessage: commitMessage.trim() || defaultCommitMsg,
      pushToGithub: wasPushEnabled,
    });
    if (res.success) {
      setActionResult({
        type: "single",
        repoPath: res.repoPath || repoTargetDir,
        commitSha: res.commitSha,
        commitUrl: res.commitUrl,
        pushedToGithub: wasPushEnabled,
      });
      setCommitMessage("");
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.65 } });
    }
  };

  const handleSyncAllToRepo = async () => {
    setActionResult(null);
    const wasPushEnabled = pushToGithub;
    const expectedCount = wasPushEnabled
      ? allComponentsCount
      : syncableComponentsCount;
    const res = await syncAllComponentsToProjectRepo({
      commitMessage:
        commitMessage.trim() ||
        `feat(registry): sync ${expectedCount} workspace component${
          expectedCount === 1 ? "" : "s"
        } to project repo`,
      pushToGithub: wasPushEnabled,
    });
    if (res.success) {
      setActionResult({
        type: "all",
        savedCount: res.savedCount ?? 0,
        commitSha: res.commitSha,
        commitUrl: res.commitUrl,
        pushedToGithub: wasPushEnabled,
      });
      setCommitMessage("");
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
    }
  };

  const handleCommitMessageChange = (val: string) => {
    setCommitMessage(val);
    setActionResult(null);
  };

  const handlePushToGithubChange = (checked: boolean) => {
    setPushToGithub(checked);
    setActionResult(null);
  };

  const handleGithubRepoConfigChange = (
    config: Partial<{ repo: string; branch: string; token: string }>
  ) => {
    setGithubRepoConfig(config);
    setActionResult(null);
  };

  const isSyncing = repoSyncStatus === "syncing";
  const isActiveSavedInRepo =
    Boolean(activeComponent?.savedInRepo) && repoSyncStatus !== "dirty";

  const syncAllLabel = pushToGithub
    ? `Sync All (${allComponentsCount}) to GitHub`
    : syncableComponentsCount < allComponentsCount
    ? `Sync Loaded (${syncableComponentsCount}/${allComponentsCount})`
    : `Sync All (${allComponentsCount}) to Repo`;

  const tabBarPathLabel =
    activeTab === "repo"
      ? `${repoTargetDir}/`
      : activeTab === "cloud"
      ? tenantSnapshot.activeOrganization
        ? `@${tenantSnapshot.activeOrganization.slug}/${effectiveCloudSlug}`
        : "Cloud Workspace"
      : compPath;

  return (
    <Dialog open={isOpen} onOpenChange={setRepoSyncModalOpen}>
      <DialogContent className="max-w-2xl w-[calc(100vw-2rem)] max-h-[90vh] flex flex-col border border-border bg-card p-0 gap-0 rounded-xl overflow-hidden font-sans">
        {/* Clean Minimal Header */}
        <DialogHeader className="border-b border-border px-6 py-4 pr-12 shrink-0 bg-card">
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="text-base font-semibold tracking-tight text-foreground font-sans text-balance">
              Save, Export &amp; Publish
            </DialogTitle>
            {repoGitInfo?.branch && (
              <Badge
                variant="outline"
                className="rounded-sm text-[11px] py-0 px-1.5 font-sans text-muted-foreground border-border/80 bg-muted/40 gap-1"
              >
                <GitBranch className="size-3 text-muted-foreground" strokeWidth={1.5} />
                <span>{repoGitInfo.branch}</span>
              </Badge>
            )}
            <Badge
              variant={isActiveSavedInRepo ? "success" : "warning"}
              className="rounded-sm text-[11px] py-0 px-1.5 font-sans font-medium"
            >
              {isActiveSavedInRepo ? "Saved in Repo" : "Unsaved Changes"}
            </Badge>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1 font-sans text-pretty">
            Sync with{" "}
            <span className="font-mono text-foreground break-all">
              {repoTargetDir}/
            </span>{" "}
            or publish to 21st.dev.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "repo" | "cloud" | "publish")}
          className="flex flex-1 min-h-0 flex-col overflow-hidden"
        >
          {/* Mode Switcher Strip (Fixed) */}
          <div className="shrink-0 border-b border-border px-6 py-2.5 flex items-center justify-between gap-3 bg-card">
            <TabsList className="h-8 rounded-md bg-muted/70 p-0.5 font-sans shrink-0">
              <TabsTrigger
                value="repo"
                className="rounded-sm h-7 px-3 text-xs font-sans gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
              >
                <FolderGit2 className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
                <span>Project Repo</span>
              </TabsTrigger>
              <TabsTrigger
                value="cloud"
                className="rounded-sm h-7 px-3 text-xs font-sans gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
              >
                <Cloud className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
                <span>Cloud Workspace</span>
              </TabsTrigger>
              <TabsTrigger
                value="publish"
                className="rounded-sm h-7 px-3 text-xs font-sans gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-xs"
              >
                <UploadCloud className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
                <span>CLI (21st.dev)</span>
              </TabsTrigger>
            </TabsList>

            <AppTooltip
              label={
                <span className="font-mono text-[10px]">{tabBarPathLabel}</span>
              }
              side="bottom"
              align="end"
            >
              <span className="hidden sm:block min-w-0 flex-1 text-right font-mono text-[11px] text-muted-foreground/80 truncate cursor-default">
                {tabBarPathLabel}
              </span>
            </AppTooltip>
          </div>

          {/* TAB 1: Project Repo Storage & File Export (Scrollable Body) */}
          <TabsContent
            value="repo"
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-6 py-4 m-0"
          >
            <RepoSyncTab
              activeName={repoComponentName}
              derivedSlug={repoSlug}
              targetDir={repoTargetDir}
              savedRepoCount={savedRepoCount}
              allComponentsCount={allComponentsCount}
              autoSaveToRepo={autoSaveToRepo}
              onAutoSaveChange={setAutoSaveToRepo}
              compCode={compCode}
              demoCode={demoCode}
              cssCode={cssCode}
              compLines={compLines}
              demoLines={demoLines}
              cssLines={cssLines}
              dependenciesCount={dependencies.length}
              copiedFileKey={copiedFileKey}
              downloadedAll={downloadedAll}
              onCopyFile={handleCopyFile}
              onDownloadFile={handleDownloadFile}
              onDownloadAllFiles={handleDownloadAllFiles}
              fileInputRef={fileInputRef}
              onImportWorkspaceJsonFile={handleImportWorkspaceJsonFile}
              onExportWorkspaceJson={handleExportWorkspaceJson}
              isExportingBundle={isExportingBundle}
              bundleStatus={bundleStatus}
              showAdvancedGit={showAdvancedGit}
              onToggleAdvancedGit={() => setShowAdvancedGit((p) => !p)}
              commitMessage={commitMessage}
              onCommitMessageChange={handleCommitMessageChange}
              defaultCommitMsg={defaultCommitMsg}
              pushToGithub={pushToGithub}
              onPushToGithubChange={handlePushToGithubChange}
              githubRepoConfig={githubRepoConfig}
              onGithubRepoConfigChange={handleGithubRepoConfigChange}
              repoGitInfo={repoGitInfo}
              lastRepoSyncError={lastRepoSyncError}
              actionResult={actionResult}
            />
          </TabsContent>

          {/* TAB 2: Cloud Workspace Publish & Versions (Scrollable Body) */}
          <TabsContent
            value="cloud"
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-6 py-4 m-0"
          >
            <CloudPublishTab
              tenantSnapshot={tenantSnapshot}
              isTenantLoading={isTenantLoading}
              onOpenAuth={() => setIsCloudAuthOpen(true)}
              title={cloudTitle ?? repoComponentName}
              onTitleChange={setCloudTitle}
              slug={cloudSlug ?? repoSlug}
              onSlugChange={setCloudSlug}
              version={cloudVersion}
              onVersionChange={setCloudVersion}
              category={cloudCategory ?? (activeComponent?.category || "Custom")}
              onCategoryChange={setCloudCategory}
              description={cloudDescription ?? (activeComponent?.description || "")}
              onDescriptionChange={setCloudDescription}
              includeThumbnail={cloudIncludeThumb}
              onIncludeThumbnailChange={setCloudIncludeThumb}
              hasThumbnailData={Boolean(
                activeComponent?.previewImage &&
                  /^data:image\/(?:png|jpeg|webp);base64,/i.test(
                    activeComponent.previewImage
                  )
              )}
              securityScan={cloudSecurityScan}
              existingVersions={cloudVersions}
              isLoadingVersions={isLoadingCloudVersions}
              publishError={cloudPublishError}
              publishResult={cloudPublishResult}
            />
          </TabsContent>

          {/* TAB 3: CLI Publish & Metadata (Scrollable Body) */}
          <TabsContent
            value="publish"
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-6 py-4 m-0"
          >
            <PublishExportTab
              activeName={publishName}
              derivedSlug={publishSlug}
              defaultDescription={activeComponent?.description}
              customTitle={customTitle}
              onCustomTitleChange={setCustomTitle}
              customSlug={customSlug}
              onCustomSlugChange={setCustomSlug}
              customDescription={customDescription}
              onCustomDescriptionChange={setCustomDescription}
              customTags={customTags}
              onCustomTagsChange={setCustomTags}
              visibility={visibility}
              onVisibilityChange={setVisibility}
              publishMode={publishMode}
              onPublishModeChange={setPublishMode}
              registry={publishRegistry}
              onRegistryChange={setPublishRegistry}
              submitToCatalog={submitToCatalog}
              onSubmitToCatalogChange={setSubmitToCatalog}
              librarySlug={librarySlug}
              onLibrarySlugChange={setLibrarySlug}
              componentRef={componentRef}
              onComponentRefChange={setComponentRef}
              websiteUrl={websiteUrl}
              onWebsiteUrlChange={setWebsiteUrl}
              daemonState={daemonState}
              hasLocal21stCli={hasLocal21stCli}
              onRecheckDaemon={checkDaemonHealth}
              pairingCode={pairingCode}
              onPairingCodeChange={handlePairingCodeChange}
              isPublishing={isPublishingCli}
              onPublishViaCli={handlePublishViaCli}
              publishLogs={publishLogs}
              publishResult={publishResult}
              publishError={publishError}
              fallbackJob={fallbackJob}
              copiedFallbackCmd={copiedFallbackCmd}
              onCopyFallbackCmd={handleCopyFallbackCmd}
              pathStyle={pathStyle}
              onPathStyleChange={setPathStyle}
              cliFormat={cliFormat}
              onCliFormatChange={setCliFormat}
              publishCommand={publishCommand}
              copiedPublishCli={copiedPublishCli}
              onCopyPublishCli={handleCopyPublishCli}
              copiedSetupCli={copiedSetupCli}
              onCopySetupCli={handleCopySetupCli}
            />
          </TabsContent>
        </Tabs>

        {/* Fixed Footer Bar */}
        <DialogFooter className="shrink-0 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between sm:space-x-0 gap-2 border-t border-border px-6 py-3.5 bg-card font-sans">
          {activeTab === "cloud" ? (
            <>
              <span className="font-sans text-[11px] text-muted-foreground">
                {tenantSnapshot.authenticated && tenantSnapshot.activeWorkspace
                  ? `Target: ${tenantSnapshot.activeWorkspace.name}`
                  : "Sign in required to publish"}
              </span>
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRepoSyncModalOpen(false)}
                  className="rounded-md h-8 px-3.5 text-xs font-sans"
                >
                  Close
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  disabled={
                    isPublishingCloud ||
                    (tenantSnapshot.authenticated &&
                      (!cloudSecurityScan.passed ||
                        !hasRequiredRole(
                          tenantSnapshot.activeOrganization?.role,
                          "editor"
                        )))
                  }
                  onClick={handlePublishToCloud}
                  className="rounded-md h-8 gap-1.5 px-4 font-medium text-xs font-sans"
                >
                  {isPublishingCloud ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <Cloud className="size-3.5" strokeWidth={1.5} />
                      <span>
                        {tenantSnapshot.authenticated
                          ? `Publish v${cloudVersion.trim() || "1.0.0"}`
                          : "Sign in to Publish"}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </>
          ) : activeTab === "repo" ? (
            <>
              <AppTooltip
                label={
                  pushToGithub
                    ? `Push all ${allComponentsCount} repository components to GitHub in one atomic commit`
                    : syncableComponentsCount < allComponentsCount
                    ? `Sync ${syncableComponentsCount} loaded components (${allComponentsCount - syncableComponentsCount} untouched repo components are already saved on disk)`
                    : `Sync all ${allComponentsCount} workspace components to project repo`
                }
                side="top"
                wrapDisabled
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isSyncing || syncableComponentsCount === 0}
                  onClick={handleSyncAllToRepo}
                  className="rounded-md h-8 gap-1.5 text-xs font-sans shrink-0"
                >
                  {isSyncing ? (
                    <Loader2 className="size-3.5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Layers className="size-3.5 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  )}
                  <span>{syncAllLabel}</span>
                </Button>
              </AppTooltip>

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRepoSyncModalOpen(false)}
                  className="rounded-md h-8 px-3.5 text-xs font-sans"
                >
                  Close
                </Button>

                <Button
                  variant="default"
                  size="sm"
                  disabled={isSyncing}
                  onClick={handleSaveActiveToRepo}
                  className="rounded-md h-8 gap-1.5 px-4 font-medium text-xs font-sans"
                >
                  {isSyncing ? (
                    <>
                      <RefreshCw className="size-3.5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                      <span>Saving to Repo...</span>
                    </>
                  ) : actionResult?.type === "single" ? (
                    <>
                      <Check className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                      <span>
                        {actionResult.pushedToGithub
                          ? "Saved & Pushed to GitHub"
                          : "Saved in Project Repo"}
                      </span>
                    </>
                  ) : (
                    <>
                      <GitCommit className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                      <span>
                        {pushToGithub
                          ? "Save to Repo & Push to GitHub"
                          : "Save Active Component to Repo"}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="rounded-md h-8 gap-1.5 text-xs font-sans text-muted-foreground hover:text-foreground"
              >
                <a href="https://21st.dev" target="_blank" rel="noreferrer">
                  <span>Visit 21st.dev</span>
                  <ExternalLink className="size-3" strokeWidth={1.5} />
                </a>
              </Button>

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRepoSyncModalOpen(false)}
                  className="rounded-md h-8 px-3.5 text-xs font-sans"
                >
                  Close
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  disabled={
                    isPublishingCli ||
                    (daemonState === "connected" && !pairingCode.trim())
                  }
                  onClick={handlePublishViaCli}
                  className="rounded-md h-8 gap-1.5 px-4 font-medium text-xs font-sans"
                >
                  {isPublishingCli ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : daemonState === "connected" ? (
                    <>
                      <Rocket className="size-3.5" strokeWidth={1.5} />
                      <span>
                        {publishMode === "auto"
                          ? "Publish to 21st.dev"
                          : "Create Draft"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-3.5" strokeWidth={1.5} />
                      <span>Generate Publish Command</span>
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </DialogFooter>
      </DialogContent>
      {isCloudAuthOpen && (
        <AuthDialog
          open={isCloudAuthOpen}
          onOpenChange={setIsCloudAuthOpen}
          onAuthenticated={refreshTenantSession}
        />
      )}
    </Dialog>
  );
}
