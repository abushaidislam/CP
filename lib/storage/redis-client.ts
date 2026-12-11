import fs from "fs";
import path from "path";
import { Redis } from "@upstash/redis";
import type {
  RepoComponentManifest,
  RepoSummaryComponent,
} from "@/lib/registry/server-registry";
import type { StudioFiles, UserComponent } from "@/lib/store/studio-store";
import { COMPONENTS_DIR_REL } from "@/lib/registry/server-registry";
import {
  type ComponentType,
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import { resolveComponentVersion } from "@/lib/registry/version";

interface RedisLikeClient {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: string): Promise<unknown>;
  del(key: string): Promise<unknown>;
  hset(key: string, kv: Record<string, string>): Promise<unknown>;
  hgetall<T extends Record<string, unknown> = Record<string, unknown>>(
    key: string
  ): Promise<T | null>;
  hdel(key: string, ...fields: string[]): Promise<unknown>;
  lpush<TData = string>(key: string, ...elements: TData[]): Promise<number>;
  lrange<TData = string>(key: string, start: number, end: number): Promise<TData[]>;
  ltrim(key: string, start: number, end: number): Promise<"OK">;
  expire(key: string, seconds: number): Promise<0 | 1>;
}

const globalForRedisFallback = globalThis as unknown as {
  __cpMemoryKvStore?: Map<string, string>;
  __cpMemoryHashStore?: Map<string, Map<string, string>>;
  __cpMemoryListStore?: Map<string, string[]>;
  __cpMemoryExpiryStore?: Map<string, number>;
};

const memoryKvStore =
  globalForRedisFallback.__cpMemoryKvStore ??
  (globalForRedisFallback.__cpMemoryKvStore = new Map<string, string>());
const memoryHashStore =
  globalForRedisFallback.__cpMemoryHashStore ??
  (globalForRedisFallback.__cpMemoryHashStore = new Map<string, Map<string, string>>());
const memoryListStore =
  globalForRedisFallback.__cpMemoryListStore ??
  (globalForRedisFallback.__cpMemoryListStore = new Map<string, string[]>());
const memoryExpiryStore =
  globalForRedisFallback.__cpMemoryExpiryStore ??
  (globalForRedisFallback.__cpMemoryExpiryStore = new Map<string, number>());

function isMemoryKeyExpired(key: string): boolean {
  const expiresAt = memoryExpiryStore.get(key);
  if (expiresAt === undefined) return false;
  if (Date.now() <= expiresAt) return false;
  memoryExpiryStore.delete(key);
  memoryKvStore.delete(key);
  memoryHashStore.delete(key);
  memoryListStore.delete(key);
  return true;
}

function resolveRedisListRange(len: number, start: number, end: number): [number, number] {
  let s = start < 0 ? len + start : start;
  let e = end < 0 ? len + end : end;
  if (s < 0) s = 0;
  if (e >= len) e = len - 1;
  return [s, e];
}

const inMemoryRedisFallback: RedisLikeClient = {
  async get<T = unknown>(key: string): Promise<T | null> {
    if (isMemoryKeyExpired(key)) return null;
    const val = memoryKvStore.get(key);
    return (val !== undefined ? (val as unknown as T) : null);
  },
  async set(key: string, value: string): Promise<string> {
    memoryExpiryStore.delete(key);
    memoryKvStore.set(key, value);
    return "OK";
  },
  async del(key: string): Promise<number> {
    memoryExpiryStore.delete(key);
    const deletedList = memoryListStore.delete(key);
    const deletedKv = memoryKvStore.delete(key);
    const deletedHash = memoryHashStore.delete(key);
    return deletedKv || deletedList || deletedHash ? 1 : 0;
  },
  async hset(key: string, kv: Record<string, string>): Promise<number> {
    let hash = memoryHashStore.get(key);
    if (!hash) {
      hash = new Map<string, string>();
      memoryHashStore.set(key, hash);
    }
    let added = 0;
    for (const [field, val] of Object.entries(kv)) {
      if (!hash.has(field)) added++;
      hash.set(field, val);
    }
    return added;
  },
  async hgetall<T extends Record<string, unknown> = Record<string, unknown>>(
    key: string
  ): Promise<T | null> {
    const hash = memoryHashStore.get(key);
    if (!hash || hash.size === 0) return null;
    const obj: Record<string, string> = {};
    for (const [k, v] of hash.entries()) {
      obj[k] = v;
    }
    return obj as unknown as T;
  },
  async hdel(key: string, ...fields: string[]): Promise<number> {
    const hash = memoryHashStore.get(key);
    if (!hash) return 0;
    let removed = 0;
    for (const f of fields) {
      if (hash.delete(f)) removed++;
    }
    return removed;
  },
  async lpush<TData = string>(key: string, ...elements: TData[]): Promise<number> {
    let list = memoryListStore.get(key);
    if (!list) {
      list = [];
      memoryListStore.set(key, list);
    }
    for (const el of elements) {
      list.unshift(typeof el === "string" ? el : JSON.stringify(el));
    }
    return list.length;
  },
  async lrange<TData = string>(key: string, start: number, end: number): Promise<TData[]> {
    const list = memoryListStore.get(key);
    if (!list || list.length === 0) return [];
    const [s, e] = resolveRedisListRange(list.length, start, end);
    if (s > e || s >= list.length) return [];
    return list.slice(s, e + 1) as unknown as TData[];
  },
  async ltrim(key: string, start: number, end: number): Promise<"OK"> {
    const list = memoryListStore.get(key);
    if (!list || list.length === 0) return "OK";
    const [s, e] = resolveRedisListRange(list.length, start, end);
    if (s > e || s >= list.length) {
      memoryListStore.delete(key);
    } else {
      memoryListStore.set(key, list.slice(s, e + 1));
    }
    return "OK";
  },
  async expire(key: string, seconds: number): Promise<0 | 1> {
    if (
      !memoryKvStore.has(key) &&
      !memoryHashStore.has(key) &&
      !memoryListStore.has(key)
    ) {
      return 0;
    }
    memoryExpiryStore.set(key, Date.now() + Math.max(0, seconds) * 1000);
    return 1;
  },
};

let redisInstance: RedisLikeClient | null = null;
let redisInitialized = false;

export function getRedisClient(): RedisLikeClient | null {
  if (redisInitialized) {
    return redisInstance;
  }

  let url =
    process.env.KV_REST_API_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_URL?.trim();
  let token =
    process.env.KV_REST_API_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  // If running in local CLI or tests without preloaded .env.local, attempt graceful loading
  if ((!url || !token) && typeof process !== "undefined" && typeof process.cwd === "function") {
    try {
      const envPath = path.join(process.cwd(), ".env.local");
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, "utf-8") as string;
        for (const line of content.split("\n")) {
          const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
          if (match) {
            const k = match[1];
            let v = (match[2] || "").trim();
            if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
            if (!process.env[k]) process.env[k] = v;
          }
        }
        url =
          process.env.KV_REST_API_URL?.trim() ||
          process.env.UPSTASH_REDIS_REST_URL?.trim();
        token =
          process.env.KV_REST_API_TOKEN?.trim() ||
          process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
      }
    } catch {
      // ignore
    }
  }

  if (url && token) {
    try {
      redisInstance = new Redis({
        url,
        token,
      });
    } catch (err) {
      console.warn("[Redis] Failed to initialize Upstash Redis client, using in-memory fallback:", err);
      redisInstance = inMemoryRedisFallback;
    }
  } else {
    redisInstance = inMemoryRedisFallback;
  }

  redisInitialized = true;
  return redisInstance;
}

export function isRedisConfigured(): boolean {
  return Boolean(getRedisClient());
}

/**
 * Returns true only when a distributed Upstash/KV Redis instance is active
 * (not the single-process in-memory fallback).
 */
export function isDistributedRedisConfigured(): boolean {
  const client = getRedisClient();
  return Boolean(client && client !== inMemoryRedisFallback);
}

export interface RedisComponentRecord {
  manifest: RepoComponentManifest;
  files: StudioFiles;
  savedAt: number;
}

const REDIS_COMPONENT_KEY_PREFIX = "cp:comp:";
const REDIS_SUMMARIES_HASH = "cp:summaries";
const REDIS_PREVIEW_KEY_PREFIX = "cp:preview:";
const REDIS_MCP_EVENTS_KEY = "cp:mcp:events";
const REDIS_MCP_EVENTS_MAX_LEN = 100;
const REDIS_MCP_EVENTS_TTL_SECONDS = 60 * 60 * 24;

export interface RedisMcpEventRecord {
  slug: string;
  action: "create" | "update" | "patch" | "restore" | "delete";
  version?: string;
  updatedAt: number;
  message: string;
}

export interface RedisPreviewRecord {
  slug: string;
  dataBase64: string;
  contentType: string;
  version: number;
}

/**
 * Save binary preview image (base64) to Upstash Redis so serverless deployments
 * (e.g. Vercel with read-only disk and registry/** build-skip) can serve new/updated
 * thumbnails immediately without waiting for a rebuild.
 */
export async function saveRedisPreview(
  slug: string,
  dataBase64: string,
  contentType = "image/png",
  version = Date.now()
): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis || !slug || !dataBase64) return false;

  const record: RedisPreviewRecord = {
    slug,
    dataBase64,
    contentType,
    version,
  };

  try {
    await redis.set(
      `${REDIS_PREVIEW_KEY_PREFIX}${slug}`,
      JSON.stringify(record)
    );
    return true;
  } catch (err) {
    console.warn(`[Redis] Error saving preview for ${slug}:`, err);
    return false;
  }
}

/**
 * Read binary preview image (base64) from Upstash Redis by slug.
 */
export async function getRedisPreview(
  slug: string
): Promise<RedisPreviewRecord | null> {
  const redis = getRedisClient();
  if (!redis || !slug) return null;

  try {
    const raw = await redis.get<string | RedisPreviewRecord>(
      `${REDIS_PREVIEW_KEY_PREFIX}${slug}`
    );
    if (!raw) return null;
    const record: RedisPreviewRecord =
      typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!record?.dataBase64) return null;
    return record;
  } catch (err) {
    console.warn(`[Redis] Error reading preview for ${slug}:`, err);
    return null;
  }
}

function resolveRedisTaxonomy(input: {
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

  const explicitTags = Array.isArray(input.tags)
    ? normalizeTags(input.tags, MAX_TAGS_PER_COMPONENT)
    : [];

  const tags =
    explicitTags.length > 0
      ? explicitTags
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

/**
 * Save component draft to Upstash Redis.
 */
export async function saveRedisComponent(
  slug: string,
  manifest: RepoComponentManifest,
  files: StudioFiles
): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis) return false;

  const now = Date.now();
  const normalizedFiles: StudioFiles = {
    "component.tsx": files["component.tsx"] || "",
    "default.tsx": files["default.tsx"] || files["demo.tsx"] || "",
    "demo.tsx": files["demo.tsx"] || files["default.tsx"] || "",
    "index.css": files["index.css"] || "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n",
  };
  const taxonomy = resolveRedisTaxonomy({
    name: manifest.name,
    description: manifest.description,
    category: manifest.category,
    componentType: manifest.componentType,
    tags: manifest.tags,
    dependencies: manifest.dependencies,
    code: normalizedFiles["component.tsx"],
  });

  const resolvedVersion = resolveComponentVersion({
    version: manifest.version,
    variants: manifest.variants,
  });

  const record: RedisComponentRecord = {
    manifest: {
      ...manifest,
      slug,
      id: manifest.id || slug,
      componentType: taxonomy.componentType,
      tags: taxonomy.tags,
      version: resolvedVersion,
      updatedAt: manifest.updatedAt || now,
      lastRepoSyncAt: manifest.lastRepoSyncAt || now,
    },
    files: normalizedFiles,
    savedAt: now,
  };

  const summary: RepoSummaryComponent = {
    id: record.manifest.id,
    repoSlug: slug,
    repoPath: `${COMPONENTS_DIR_REL}/${slug}`,
    name: record.manifest.name,
    description: record.manifest.description || "",
    category: record.manifest.category || "Custom",
    componentType: taxonomy.componentType,
    tags: taxonomy.tags,
    version: resolvedVersion,
    isBuiltIn: false,
    createdAt: record.manifest.createdAt || now,
    updatedAt: record.manifest.updatedAt || now,
    lastRepoSyncAt: record.manifest.lastRepoSyncAt || now,
    dependencies: record.manifest.dependencies || [],
    previewImage: record.manifest.previewImage,
    filesLoaded: true,
  };

  try {
    await Promise.all([
      redis.set(`${REDIS_COMPONENT_KEY_PREFIX}${slug}`, JSON.stringify(record)),
      redis.hset(REDIS_SUMMARIES_HASH, {
        [slug]: JSON.stringify(summary),
      }),
    ]);
    return true;
  } catch (err) {
    console.error(`[Redis] Error saving component ${slug}:`, err);
    return false;
  }
}

/**
 * Read component from Upstash Redis by slug.
 */
export async function getRedisComponent(
  slugOrId: string
): Promise<{
  manifest: RepoComponentManifest;
  files: StudioFiles;
  component: UserComponent;
} | null> {
  const redis = getRedisClient();
  if (!redis || !slugOrId) return null;

  try {
    // 1. Direct slug fetch
    let raw = await redis.get<string | RedisComponentRecord>(
      `${REDIS_COMPONENT_KEY_PREFIX}${slugOrId}`
    );

    // 2. If not found directly, check summaries hash in case slugOrId is an id
    if (!raw) {
      const summaries = await listRedisSummaries();
      const matched = summaries.find(
        (s) => s.id === slugOrId || s.repoSlug === slugOrId
      );
      if (matched) {
        raw = await redis.get<string | RedisComponentRecord>(
          `${REDIS_COMPONENT_KEY_PREFIX}${matched.repoSlug}`
        );
      }
    }

    if (!raw) return null;

    const record: RedisComponentRecord =
      typeof raw === "string" ? JSON.parse(raw) : raw;

    const files = record.files;
    const taxonomy = resolveRedisTaxonomy({
      name: record.manifest.name,
      description: record.manifest.description,
      category: record.manifest.category,
      componentType: record.manifest.componentType,
      tags: record.manifest.tags,
      dependencies: record.manifest.dependencies,
      code: files["component.tsx"],
    });
    const resolvedVersion = resolveComponentVersion({
      version: record.manifest.version,
      variants: record.manifest.variants,
    });
    const manifest: RepoComponentManifest = {
      ...record.manifest,
      componentType: taxonomy.componentType,
      tags: taxonomy.tags,
      version: resolvedVersion,
    };

    const component: UserComponent = {
      id: manifest.id,
      name: manifest.name,
      description: manifest.description || "",
      category: manifest.category || "Custom",
      componentType: taxonomy.componentType,
      tags: taxonomy.tags,
      version: resolvedVersion,
      isBuiltIn: false,
      createdAt: manifest.createdAt || Date.now(),
      updatedAt: manifest.updatedAt || Date.now(),
      files: {
        "component.tsx": files["component.tsx"] || "",
        "default.tsx": files["default.tsx"] || files["demo.tsx"] || "",
        "demo.tsx": files["demo.tsx"] || files["default.tsx"] || "",
        "index.css": files["index.css"] || "",
      },
      dependencies: manifest.dependencies || [],
      previewImage: manifest.previewImage,
      repoSlug: manifest.slug,
      repoPath: `${COMPONENTS_DIR_REL}/${manifest.slug}`,
      lastRepoSyncAt: manifest.lastRepoSyncAt,
      lastCommitSha: manifest.lastCommitSha,
      lastCommitUrl: manifest.lastCommitUrl,
      filesLoaded: true,
    };

    return { manifest, files, component };
  } catch (err) {
    console.warn(`[Redis] Error reading component ${slugOrId}:`, err);
    return null;
  }
}

/**
 * List all component summaries stored in Upstash Redis.
 */
export async function listRedisSummaries(): Promise<RepoSummaryComponent[]> {
  const redis = getRedisClient();
  if (!redis) return [];

  try {
    const rawMap = await redis.hgetall<Record<string, string | RepoSummaryComponent>>(
      REDIS_SUMMARIES_HASH
    );
    if (!rawMap) return [];

    const summaries: RepoSummaryComponent[] = [];
    for (const val of Object.values(rawMap)) {
      if (val) {
        const item: RepoSummaryComponent =
          typeof val === "string" ? JSON.parse(val) : val;
        const taxonomy = resolveRedisTaxonomy({
          name: item.name,
          description: item.description,
          category: item.category,
          componentType: item.componentType,
          tags: item.tags,
          dependencies: item.dependencies,
        });
        summaries.push({
          ...item,
          componentType: taxonomy.componentType,
          tags: taxonomy.tags,
        });
      }
    }

    return summaries.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch (err) {
    console.warn("[Redis] Error listing summaries from Upstash Redis:", err);
    return [];
  }
}

/**
 * Delete a component from Upstash Redis.
 */
export async function deleteRedisComponent(
  slug: string,
  componentId?: string
): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis || (!slug && !componentId)) return false;

  try {
    const slugsToDelete = new Set<string>();
    if (slug) slugsToDelete.add(slug);

    if (componentId) {
      const summaries = await listRedisSummaries();
      for (const s of summaries) {
        if (s.id === componentId || s.repoSlug === slug) {
          slugsToDelete.add(s.repoSlug);
        }
      }
    }

    const keys = Array.from(slugsToDelete).filter(Boolean);
    if (keys.length === 0) return false;

    await Promise.all([
      ...keys.map((k) => redis.del(`${REDIS_COMPONENT_KEY_PREFIX}${k}`)),
      ...keys.map((k) => redis.del(`${REDIS_PREVIEW_KEY_PREFIX}${k}`)),
      redis.hdel(REDIS_SUMMARIES_HASH, ...keys),
    ]);
    return true;
  } catch (err) {
    console.warn(`[Redis] Error deleting component ${slug || componentId}:`, err);
    return false;
  }
}

/**
 * Append a live-sync MCP event to the distributed Redis list (`cp:mcp:events`),
 * capped at 100 items with a 24-hour TTL. Falls back seamlessly to inMemoryRedisFallback.
 */
export async function appendRedisMcpEvent(
  event: RedisMcpEventRecord
): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis || !event?.slug) return false;

  try {
    await redis.lpush(REDIS_MCP_EVENTS_KEY, JSON.stringify(event));
    await Promise.all([
      redis.ltrim(REDIS_MCP_EVENTS_KEY, 0, REDIS_MCP_EVENTS_MAX_LEN - 1),
      redis.expire(REDIS_MCP_EVENTS_KEY, REDIS_MCP_EVENTS_TTL_SECONDS),
    ]);
    return true;
  } catch (err) {
    console.warn("[Redis] Error appending MCP event:", err);
    return false;
  }
}

/**
 * List recent MCP live-sync events from Redis (`cp:mcp:events`), filtered by
 * timestamp and optional slug, sorted newest-first.
 */
export async function listRedisMcpEvents(
  sinceTimestamp = 0,
  slugFilter?: string,
  limit = REDIS_MCP_EVENTS_MAX_LEN
): Promise<RedisMcpEventRecord[]> {
  const redis = getRedisClient();
  if (!redis) return [];

  const cappedLimit = Math.max(1, Math.min(limit, REDIS_MCP_EVENTS_MAX_LEN));

  try {
    const rawItems = await redis.lrange<string | RedisMcpEventRecord>(
      REDIS_MCP_EVENTS_KEY,
      0,
      cappedLimit - 1
    );
    if (!Array.isArray(rawItems) || rawItems.length === 0) return [];

    const events: RedisMcpEventRecord[] = [];
    for (const raw of rawItems) {
      if (!raw) continue;
      try {
        const item: RedisMcpEventRecord =
          typeof raw === "string" ? JSON.parse(raw) : raw;
        if (
          item &&
          typeof item.slug === "string" &&
          typeof item.updatedAt === "number" &&
          item.updatedAt > sinceTimestamp &&
          (!slugFilter || item.slug === slugFilter)
        ) {
          events.push(item);
        }
      } catch {
        // Ignore malformed list entries
      }
    }

    return events.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (err) {
    console.warn("[Redis] Error listing MCP events:", err);
    return [];
  }
}

const REDIS_CLI_PUBLISH_JOB_PREFIX = "cp:cli:publish:";

/**
 * Stores a short-lived single-use CLI publish job with TTL.
 */
export async function saveCliPublishJob<T>(
  token: string,
  job: T,
  ttlSeconds = 600
): Promise<boolean> {
  const redis = getRedisClient();
  if (!redis || !token) return false;

  const key = `${REDIS_CLI_PUBLISH_JOB_PREFIX}${token}`;
  try {
    await redis.set(key, JSON.stringify(job));
    await redis.expire(key, ttlSeconds);
    return true;
  } catch (err) {
    console.warn("[Redis] Error saving CLI publish job:", err);
    return false;
  }
}

/**
 * Retrieves and deletes a single-use CLI publish job (best-effort atomic consume).
 */
export async function consumeCliPublishJob<T>(token: string): Promise<T | null> {
  const redis = getRedisClient();
  if (!redis || !token) return null;

  const key = `${REDIS_CLI_PUBLISH_JOB_PREFIX}${token}`;
  try {
    const raw = await redis.get<string | T>(key);
    if (!raw) return null;
    await redis.del(key).catch(() => {});
    if (typeof raw === "string") {
      return JSON.parse(raw) as T;
    }
    return raw as T;
  } catch (err) {
    console.warn("[Redis] Error consuming CLI publish job:", err);
    return null;
  }
}
