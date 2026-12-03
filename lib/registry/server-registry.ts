import fs from "fs/promises";
import path from "path";
import type {
  ComponentVariant,
  StudioFiles,
  UserComponent,
} from "@/lib/store/studio-store";
import {
  getRedisComponent,
  listRedisSummaries,
} from "@/lib/storage/redis-client";
import {
  type ComponentType,
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import { resolveComponentVersion } from "@/lib/registry/version";

export const REGISTRY_ROOT_REL = "registry";
export const COMPONENTS_DIR_REL = "registry/components";
export const INDEX_FILE_REL = "registry/index.json";

export interface RepoComponentManifest {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  componentType?: ComponentType;
  tags?: string[];
  isBuiltIn?: boolean;
  version?: string;
  createdAt: number;
  updatedAt: number;
  lastRepoSyncAt: number;
  lastCommitSha?: string;
  lastCommitUrl?: string;
  dependencies: string[];
  previewImage?: string;
  variants?: ComponentVariant[];
  activeVariantId?: string;
}

export interface RepoIndexEntry {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  componentType?: ComponentType;
  tags?: string[];
  version?: string;
  isBuiltIn?: boolean;
  updatedAt: number;
  lastRepoSyncAt: number;
  path: string;
  files: string[];
  dependencies: string[];
}

export interface RepoSummaryComponent {
  id: string;
  repoSlug: string;
  repoPath: string;
  name: string;
  description: string;
  category: string;
  componentType?: ComponentType;
  tags?: string[];
  version?: string;
  isBuiltIn?: boolean;
  createdAt: number;
  updatedAt: number;
  lastRepoSyncAt: number;
  dependencies: string[];
  previewImage?: string;
  filesLoaded: boolean;
}

/**
 * Resolves canonical componentType and normalized tags (max 5) from component metadata/code,
 * inferring missing values from legacy category, name, description, dependencies, and source.
 */
export function resolveComponentTaxonomy(input: {
  name?: string;
  description?: string;
  category?: string;
  componentType?: string | null;
  tags?: string[];
  dependencies?: string[];
  code?: string;
}): { componentType: ComponentType; tags: string[] } {
  const componentType = input.componentType
    ? normalizeComponentType(input.componentType)
    : inferComponentType({
        name: input.name,
        description: input.description,
        category: input.category,
        code: input.code,
        tags: input.tags,
      });

  const normalizedExplicit = Array.isArray(input.tags)
    ? normalizeTags(input.tags, MAX_TAGS_PER_COMPONENT)
    : [];

  const tags =
    normalizedExplicit.length > 0
      ? normalizedExplicit
      : generateComponentTags({
          name: input.name,
          description: input.description,
          category: input.category,
          componentType,
          dependencies: input.dependencies || [],
          code: input.code,
        });

  return { componentType, tags };
}

export function toComponentSlug(nameOrId: string, fallbackId?: string): string {
  const raw = (nameOrId || fallbackId || "component")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return raw || "custom-component";
}

export function resolveSafeComponentDir(cwd: string, slug: string): string {
  const cleanSlug = toComponentSlug(slug);
  if (
    !cleanSlug ||
    cleanSlug.includes("..") ||
    cleanSlug.includes("/") ||
    cleanSlug.includes("\\")
  ) {
    throw new Error(`Invalid component slug: ${slug}`);
  }
  const componentsRoot = path.resolve(cwd, COMPONENTS_DIR_REL);
  const targetDir = path.resolve(componentsRoot, cleanSlug);
  if (
    targetDir === componentsRoot ||
    !targetDir.startsWith(componentsRoot + path.sep)
  ) {
    throw new Error(`Resolved component path escapes registry root: ${slug}`);
  }
  return targetDir;
}

export function isUsablePreviewRef(preview?: string | null): preview is string {
  return Boolean(
    typeof preview === "string" &&
      preview.length > 0 &&
      preview !== "./preview.png" &&
      !preview.startsWith("./")
  );
}

export function buildPreviewImageUrl(slug: string, version?: number): string {
  const safeSlug = encodeURIComponent(slug);
  const v = version && Number.isFinite(version) ? Math.floor(version) : 1;
  return `/api/repo-sync/preview/${safeSlug}?v=${v}`;
}

async function hasNonEmptyFile(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

/**
 * Fast summary reader backed directly by registry/index.json (~30 KB)
 * Avoids reading 55 component directories and 6+ MB of base64 PNGs on initial Hub load.
 */
export async function readRegistrySummaries(
  cwd: string = process.cwd()
): Promise<{
  summaries: RepoSummaryComponent[];
  indexEntries: RepoIndexEntry[];
}> {
  const indexPath = path.join(cwd, INDEX_FILE_REL);
  let sortedDiskEntries: RepoIndexEntry[] = [];
  try {
    const raw = await fs.readFile(indexPath, "utf-8");
    const parsed = JSON.parse(raw) as {
      components?: RepoIndexEntry[];
    };
    const entries = Array.isArray(parsed.components) ? parsed.components : [];
    sortedDiskEntries = [...entries].sort(
      (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
    );
  } catch {
    sortedDiskEntries = [];
  }

  const diskSummaries: RepoSummaryComponent[] = await Promise.all(
    sortedDiskEntries.map(async (entry) => {
      const versionStamp = entry.lastRepoSyncAt || entry.updatedAt || 1;
      let hasPng =
        Array.isArray(entry.files) && entry.files.includes("preview.png");
      let fallbackManifestPreview: string | undefined;
      let fallbackManifestType: ComponentType | string | undefined;
      let fallbackManifestTags: string[] | undefined;
      let fallbackManifestVersion: string | undefined;

      if (!hasPng) {
        try {
          const compDir = resolveSafeComponentDir(cwd, entry.slug);
          // Self-heal if preview.png actually exists on disk even when index.json omitted it
          if (await hasNonEmptyFile(path.join(compDir, "preview.png"))) {
            hasPng = true;
          } else {
            const manifestRaw = await fs
              .readFile(path.join(compDir, "manifest.json"), "utf-8")
              .catch(() => null);
            if (manifestRaw) {
              const parsedManifest = JSON.parse(
                manifestRaw
              ) as Partial<RepoComponentManifest>;
              fallbackManifestType = parsedManifest.componentType;
              fallbackManifestTags = parsedManifest.tags;
              fallbackManifestVersion = resolveComponentVersion({
                version: parsedManifest.version,
                variants: parsedManifest.variants,
              });
              const candidate = parsedManifest.previewImage;
              if (
                typeof candidate === "string" &&
                candidate.length > 0 &&
                candidate !== "./preview.png" &&
                (candidate.startsWith("data:image/") ||
                  candidate.startsWith("/") ||
                  candidate.startsWith("https://"))
              ) {
                fallbackManifestPreview = candidate;
              }
            }
          }
        } catch {
          // Ignore invalid slug or unreadable manifest
        }
      }

      const dependencies = Array.isArray(entry.dependencies)
        ? entry.dependencies
        : [];
      const taxonomy = resolveComponentTaxonomy({
        name: entry.name,
        description: entry.description || "",
        category: entry.category || "Custom",
        componentType: entry.componentType ?? fallbackManifestType,
        tags:
          Array.isArray(entry.tags) && entry.tags.length > 0
            ? entry.tags
            : fallbackManifestTags,
        dependencies,
      });

      return {
        id: entry.id,
        repoSlug: entry.slug,
        repoPath: entry.path || `${COMPONENTS_DIR_REL}/${entry.slug}`,
        name: entry.name,
        description: entry.description || "",
        category: entry.category || "Custom",
        componentType: taxonomy.componentType,
        tags: taxonomy.tags,
        version: resolveComponentVersion({
          version: entry.version ?? fallbackManifestVersion,
        }),
        isBuiltIn: entry.isBuiltIn,
        createdAt: entry.updatedAt || Date.now(),
        updatedAt: entry.updatedAt || Date.now(),
        lastRepoSyncAt: entry.lastRepoSyncAt || entry.updatedAt || Date.now(),
        dependencies,
        previewImage: hasPng
          ? buildPreviewImageUrl(entry.slug, versionStamp)
          : fallbackManifestPreview,
        filesLoaded: false,
      };
    })
  );

  // Query Upstash Redis summaries
  let redisSummaries: RepoSummaryComponent[] = [];
  try {
    redisSummaries = await listRedisSummaries();
  } catch {
    redisSummaries = [];
  }

  // Merge: if present in both, newest wins. If in Redis only, include it.
  // Never let a disk-relative placeholder ("./preview.png") from Redis clobber a resolved preview URL.
  const summaryMap = new Map<string, RepoSummaryComponent>();
  for (const s of diskSummaries) {
    summaryMap.set(s.repoSlug, s);
  }
  for (const r of redisSummaries) {
    const existing = summaryMap.get(r.repoSlug);
    if (!existing || (r.updatedAt || 0) >= (existing.updatedAt || 0)) {
      const hasDiskPreviewUrl = Boolean(
        existing?.previewImage?.startsWith("/api/repo-sync/preview/")
      );
      const versionStamp =
        r.lastRepoSyncAt ||
        r.updatedAt ||
        existing?.lastRepoSyncAt ||
        existing?.updatedAt ||
        1;
      let resolvedPreview: string | undefined;
      if (isUsablePreviewRef(r.previewImage)) {
        resolvedPreview =
          r.previewImage.startsWith("/api/repo-sync/preview/") && hasDiskPreviewUrl
            ? buildPreviewImageUrl(r.repoSlug, versionStamp)
            : r.previewImage;
      } else if (hasDiskPreviewUrl) {
        resolvedPreview = buildPreviewImageUrl(r.repoSlug, versionStamp);
      } else if (isUsablePreviewRef(existing?.previewImage)) {
        resolvedPreview = existing.previewImage;
      }
      const taxonomy = resolveComponentTaxonomy({
        name: r.name,
        description: r.description,
        category: r.category,
        componentType: r.componentType ?? existing?.componentType,
        tags:
          Array.isArray(r.tags) && r.tags.length > 0 ? r.tags : existing?.tags,
        dependencies: r.dependencies || existing?.dependencies,
      });
      summaryMap.set(r.repoSlug, {
        ...r,
        componentType: taxonomy.componentType,
        tags: taxonomy.tags,
        version: resolveComponentVersion({
          version: r.version ?? existing?.version,
        }),
        previewImage: resolvedPreview,
      });
    }
  }

  const mergedSummaries = Array.from(summaryMap.values()).sort(
    (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
  );

  // Build merged index entries
  const indexEntryMap = new Map<string, RepoIndexEntry>();
  for (const entry of sortedDiskEntries) {
    const resolvedSummary = summaryMap.get(entry.slug);
    indexEntryMap.set(entry.slug, {
      ...entry,
      version: resolvedSummary?.version ?? entry.version,
      componentType:
        resolvedSummary?.componentType ??
        normalizeComponentType(entry.componentType ?? entry.category),
      tags:
        resolvedSummary?.tags ??
        resolveComponentTaxonomy({
          name: entry.name,
          description: entry.description,
          category: entry.category,
          componentType: entry.componentType,
          tags: entry.tags,
          dependencies: entry.dependencies,
        }).tags,
    });
  }
  for (const s of mergedSummaries) {
    if (!indexEntryMap.has(s.repoSlug)) {
      indexEntryMap.set(s.repoSlug, {
        id: s.id,
        slug: s.repoSlug,
        name: s.name,
        description: s.description,
        category: s.category,
        componentType: s.componentType,
        tags: s.tags,
        version: s.version,
        isBuiltIn: s.isBuiltIn,
        updatedAt: s.updatedAt,
        lastRepoSyncAt: s.lastRepoSyncAt,
        path: s.repoPath,
        files: ["component.tsx", "default.tsx", "manifest.json"],
        dependencies: s.dependencies,
      });
    }
  }

  const mergedIndexEntries = Array.from(indexEntryMap.values()).sort(
    (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
  );

  return { summaries: mergedSummaries, indexEntries: mergedIndexEntries };
}

/**
 * Reads a single component's full source files + manifest by ID or slug in ~1-2ms.
 * Uses binary preview URL instead of inline base64 PNG.
 */
export async function readSingleRepoComponent(
  idOrSlug: string,
  cwd: string = process.cwd()
): Promise<{
  manifest: RepoComponentManifest;
  files: StudioFiles;
  component: UserComponent;
} | null> {
  if (!idOrSlug || typeof idOrSlug !== "string") return null;

  // 1. Fast Redis lookup first (for cloud drafts & AI generated components)
  try {
    const redisComp = await getRedisComponent(idOrSlug);
    if (redisComp) {
      if (!isUsablePreviewRef(redisComp.component.previewImage)) {
        const slug = redisComp.manifest.slug || toComponentSlug(idOrSlug);
        let resolvedPreview: string | undefined;
        try {
          const diskDir = resolveSafeComponentDir(cwd, slug);
          if (await hasNonEmptyFile(path.join(diskDir, "preview.png"))) {
            const versionStamp =
              redisComp.manifest.lastRepoSyncAt ||
              redisComp.manifest.updatedAt ||
              1;
            resolvedPreview = buildPreviewImageUrl(slug, versionStamp);
          }
        } catch {
          // Ignore invalid slug or missing disk dir
        }
        redisComp.manifest.previewImage = resolvedPreview;
        redisComp.component.previewImage = resolvedPreview;
      }
      const taxonomy = resolveComponentTaxonomy({
        name: redisComp.manifest.name,
        description: redisComp.manifest.description,
        category: redisComp.manifest.category,
        componentType:
          redisComp.manifest.componentType ??
          redisComp.component.componentType,
        tags:
          Array.isArray(redisComp.manifest.tags) &&
          redisComp.manifest.tags.length > 0
            ? redisComp.manifest.tags
            : redisComp.component.tags,
        dependencies: redisComp.manifest.dependencies,
        code: redisComp.files["component.tsx"],
      });
      redisComp.manifest.componentType = taxonomy.componentType;
      redisComp.manifest.tags = taxonomy.tags;
      redisComp.component.componentType = taxonomy.componentType;
      redisComp.component.tags = taxonomy.tags;
      return redisComp;
    }
  } catch {
    // Fall back to local filesystem if Redis read fails
  }

  // 2. Resolve slug via registry/index.json first (fast O(N) lookup over 30KB JSON)
  const { indexEntries } = await readRegistrySummaries(cwd);
  const matchedEntry = indexEntries.find(
    (entry) => entry.id === idOrSlug || entry.slug === idOrSlug
  );
  const candidateSlug = matchedEntry?.slug || toComponentSlug(idOrSlug);

  let compDir: string;
  try {
    compDir = resolveSafeComponentDir(cwd, candidateSlug);
  } catch {
    return null;
  }

  try {
    const manifestPath = path.join(compDir, "manifest.json");
    const compFilePath = path.join(compDir, "component.tsx");
    const defaultFilePath = path.join(compDir, "default.tsx");
    const cssFilePath = path.join(compDir, "index.css");
    const previewPngPath = path.join(compDir, "preview.png");

    const [manifestRaw, componentTsx, defaultTsx, indexCss, hasPreviewPng] =
      await Promise.all([
        fs.readFile(manifestPath, "utf-8"),
        fs.readFile(compFilePath, "utf-8"),
        fs.readFile(defaultFilePath, "utf-8").catch(() => ""),
        fs
          .readFile(cssFilePath, "utf-8")
          .catch(
            () =>
              "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n"
          ),
        hasNonEmptyFile(previewPngPath),
      ]);

    const manifest = JSON.parse(manifestRaw) as RepoComponentManifest;
    const slug = manifest.slug || candidateSlug;
    const versionStamp = manifest.lastRepoSyncAt || manifest.updatedAt || 1;

    if (
      hasPreviewPng &&
      (!manifest.previewImage ||
        manifest.previewImage === "./preview.png" ||
        manifest.previewImage.startsWith("/api/repo-sync/preview/"))
    ) {
      manifest.previewImage = buildPreviewImageUrl(slug, versionStamp);
    }

    const taxonomy = resolveComponentTaxonomy({
      name: manifest.name,
      description: manifest.description,
      category: manifest.category,
      componentType: manifest.componentType,
      tags: manifest.tags,
      dependencies: manifest.dependencies,
      code: componentTsx,
    });
    manifest.componentType = taxonomy.componentType;
    manifest.tags = taxonomy.tags;

    const files: StudioFiles = {
      "component.tsx": componentTsx,
      "default.tsx": defaultTsx,
      "demo.tsx": defaultTsx,
      "index.css": indexCss,
    };

    const resolvedVersion = resolveComponentVersion({
      version: manifest.version,
      variants: manifest.variants,
    });
    manifest.version = resolvedVersion;

    const component: UserComponent = {
      id: manifest.id,
      name: manifest.name,
      description: manifest.description || "",
      category: manifest.category || "Custom",
      componentType: taxonomy.componentType,
      tags: taxonomy.tags,
      version: resolvedVersion,
      isBuiltIn: manifest.isBuiltIn,
      createdAt: manifest.createdAt || Date.now(),
      updatedAt: manifest.updatedAt || Date.now(),
      files,
      dependencies: manifest.dependencies || [],
      previewImage: manifest.previewImage,
      repoSlug: slug,
      repoPath: `${COMPONENTS_DIR_REL}/${slug}`,
      lastRepoSyncAt: manifest.lastRepoSyncAt,
      lastCommitSha: manifest.lastCommitSha,
      lastCommitUrl: manifest.lastCommitUrl,
      filesLoaded: true,
    };

    return { manifest, files, component };
  } catch {
    return null;
  }
}
