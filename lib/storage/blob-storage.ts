import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdminClient } from "./supabase-client";

export const STORAGE_BUCKETS = {
  BUNDLES: "component-bundles",
  THUMBNAILS: "component-thumbnails",
  REFERENCES: "reference-uploads",
} as const;

export type StorageBucketName =
  (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export interface UploadObjectInput {
  bucket: StorageBucketName;
  key: string;
  body: string | Uint8Array | ArrayBuffer | Blob;
  contentType: string;
  upsert?: boolean;
  cacheControl?: string;
}

export interface UploadObjectResult {
  bucket: StorageBucketName;
  key: string;
  path: string;
  publicUrl?: string;
}

export interface SignedUploadUrlResult {
  signedUrl: string;
  token: string;
  path: string;
}

export interface ListedStorageObject {
  name: string;
  id: string | null;
  updatedAt: string | null;
  createdAt: string | null;
  size: number | null;
}

export interface BlobStorageAdapter {
  uploadObject(input: UploadObjectInput): Promise<UploadObjectResult>;
  downloadBytes(bucket: StorageBucketName, key: string): Promise<Uint8Array>;
  downloadText(bucket: StorageBucketName, key: string): Promise<string>;
  getPublicUrl(bucket: StorageBucketName, key: string): string;
  createSignedDownloadUrl(
    bucket: StorageBucketName,
    key: string,
    expiresInSeconds?: number
  ): Promise<string>;
  createSignedUploadUrl(
    bucket: StorageBucketName,
    key: string,
    options?: { upsert?: boolean }
  ): Promise<SignedUploadUrlResult>;
  deleteObjects(bucket: StorageBucketName, keys: string[]): Promise<void>;
  listObjects(
    bucket: StorageBucketName,
    prefix?: string,
    options?: { limit?: number; offset?: number }
  ): Promise<ListedStorageObject[]>;
}

const VALID_SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;

/**
 * Validates a single object-key path segment to prevent path traversal or empty segments.
 */
export function assertSafeKeySegment(segment: string, label: string): string {
  const trimmed = segment.trim();
  if (
    !trimmed ||
    trimmed === "." ||
    trimmed === ".." ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    !VALID_SEGMENT_RE.test(trimmed)
  ) {
    throw new Error(`Invalid storage ${label}: "${segment}"`);
  }
  return trimmed;
}

function normalizeObjectKey(key: string): string {
  const parts = key.split("/").filter(Boolean);
  if (parts.length === 0) {
    throw new Error("Storage object key cannot be empty.");
  }
  return parts
    .map((part, idx) => assertSafeKeySegment(part, `key segment #${idx + 1}`))
    .join("/");
}

/**
 * Deterministic key builders aligned with docs/saas-transformation/03-DATABASE-SCHEMA.md.
 */
export function buildRegistryItemKey(params: {
  organizationId: string;
  registryId: string;
  slug: string;
  version: string;
}): string {
  const org = assertSafeKeySegment(params.organizationId, "organizationId");
  const reg = assertSafeKeySegment(params.registryId, "registryId");
  const slug = assertSafeKeySegment(params.slug, "slug");
  const version = assertSafeKeySegment(params.version, "version");
  return `registries/${org}/${reg}/${slug}/${version}/registry-item.json`;
}

export function buildComponentSourceKey(params: {
  organizationId: string;
  registryId: string;
  slug: string;
  version: string;
  filename?: string;
}): string {
  const org = assertSafeKeySegment(params.organizationId, "organizationId");
  const reg = assertSafeKeySegment(params.registryId, "registryId");
  const slug = assertSafeKeySegment(params.slug, "slug");
  const version = assertSafeKeySegment(params.version, "version");
  const filename = assertSafeKeySegment(
    params.filename || "source.tsx",
    "filename"
  );
  return `registries/${org}/${reg}/${slug}/${version}/${filename}`;
}

export function buildThumbnailKey(params: {
  organizationId: string;
  componentId: string;
  version: string;
  extension?: "png" | "jpg" | "webp" | "svg";
}): string {
  const org = assertSafeKeySegment(params.organizationId, "organizationId");
  const componentId = assertSafeKeySegment(params.componentId, "componentId");
  const version = assertSafeKeySegment(params.version, "version");
  const ext = params.extension || "png";
  return `thumbnails/${org}/${componentId}/${version}.${ext}`;
}

export function buildReferenceUploadKey(params: {
  organizationId: string;
  workspaceId: string;
  jobId: string;
  filename: string;
}): string {
  const org = assertSafeKeySegment(params.organizationId, "organizationId");
  const workspace = assertSafeKeySegment(params.workspaceId, "workspaceId");
  const job = assertSafeKeySegment(params.jobId, "jobId");
  const filename = assertSafeKeySegment(params.filename, "filename");
  return `references/${org}/${workspace}/${job}/${filename}`;
}

export class SupabaseBlobStorageAdapter implements BlobStorageAdapter {
  constructor(private readonly client: SupabaseClient) {}

  async uploadObject(input: UploadObjectInput): Promise<UploadObjectResult> {
    const safeKey = normalizeObjectKey(input.key);
    const payload =
      typeof input.body === "string"
        ? new TextEncoder().encode(input.body)
        : input.body;

    const { data, error } = await this.client.storage
      .from(input.bucket)
      .upload(safeKey, payload, {
        contentType: input.contentType,
        upsert: input.upsert ?? false,
        cacheControl: input.cacheControl ?? "3600",
      });

    if (error) {
      throw new Error(
        `Supabase Storage upload failed (${input.bucket}/${safeKey}): ${error.message}`
      );
    }

    const storedPath = data?.path || safeKey;
    return {
      bucket: input.bucket,
      key: safeKey,
      path: storedPath,
      ...(input.bucket === STORAGE_BUCKETS.THUMBNAILS
        ? { publicUrl: this.getPublicUrl(input.bucket, storedPath) }
        : {}),
    };
  }

  async downloadBytes(
    bucket: StorageBucketName,
    key: string
  ): Promise<Uint8Array> {
    const safeKey = normalizeObjectKey(key);
    const { data, error } = await this.client.storage
      .from(bucket)
      .download(safeKey);

    if (error || !data) {
      throw new Error(
        `Supabase Storage download failed (${bucket}/${safeKey}): ${error?.message || "Empty response"}`
      );
    }

    const buffer = await data.arrayBuffer();
    return new Uint8Array(buffer);
  }

  async downloadText(bucket: StorageBucketName, key: string): Promise<string> {
    const bytes = await this.downloadBytes(bucket, key);
    return new TextDecoder().decode(bytes);
  }

  getPublicUrl(bucket: StorageBucketName, key: string): string {
    const safeKey = normalizeObjectKey(key);
    const { data } = this.client.storage.from(bucket).getPublicUrl(safeKey);
    return data.publicUrl;
  }

  async createSignedDownloadUrl(
    bucket: StorageBucketName,
    key: string,
    expiresInSeconds = 3600
  ): Promise<string> {
    const safeKey = normalizeObjectKey(key);
    const { data, error } = await this.client.storage
      .from(bucket)
      .createSignedUrl(safeKey, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(
        `Supabase Storage signed URL failed (${bucket}/${safeKey}): ${error?.message || "No signedUrl returned"}`
      );
    }

    return data.signedUrl;
  }

  async createSignedUploadUrl(
    bucket: StorageBucketName,
    key: string,
    options?: { upsert?: boolean }
  ): Promise<SignedUploadUrlResult> {
    const safeKey = normalizeObjectKey(key);
    const { data, error } = await this.client.storage
      .from(bucket)
      .createSignedUploadUrl(safeKey, {
        upsert: options?.upsert ?? false,
      });

    if (error || !data) {
      throw new Error(
        `Supabase Storage signed upload URL failed (${bucket}/${safeKey}): ${error?.message || "No data returned"}`
      );
    }

    return {
      signedUrl: data.signedUrl,
      token: data.token,
      path: data.path,
    };
  }

  async deleteObjects(bucket: StorageBucketName, keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    const safeKeys = keys.map(normalizeObjectKey);
    const { error } = await this.client.storage.from(bucket).remove(safeKeys);

    if (error) {
      throw new Error(
        `Supabase Storage delete failed (${bucket}): ${error.message}`
      );
    }
  }

  async listObjects(
    bucket: StorageBucketName,
    prefix = "",
    options?: { limit?: number; offset?: number }
  ): Promise<ListedStorageObject[]> {
    const safePrefix = prefix ? normalizeObjectKey(prefix) : "";
    const { data, error } = await this.client.storage
      .from(bucket)
      .list(safePrefix, {
        limit: options?.limit ?? 100,
        offset: options?.offset ?? 0,
      });

    if (error) {
      throw new Error(
        `Supabase Storage list failed (${bucket}/${safePrefix}): ${error.message}`
      );
    }

    return (data || []).map((item) => ({
      name: item.name,
      id: item.id ?? null,
      updatedAt: item.updated_at ?? null,
      createdAt: item.created_at ?? null,
      size:
        typeof item.metadata?.size === "number" ? item.metadata.size : null,
    }));
  }
}

/**
 * Returns the active BlobStorageAdapter backed by Supabase Storage.
 * Swapping to Cloudflare R2 later only requires returning an R2 adapter here.
 */
export function getBlobStorage(): BlobStorageAdapter {
  return new SupabaseBlobStorageAdapter(getSupabaseAdminClient());
}
