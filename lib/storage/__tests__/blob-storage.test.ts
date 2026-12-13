import { describe, expect, it } from "bun:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildComponentSourceKey,
  buildReferenceUploadKey,
  buildRegistryItemKey,
  buildThumbnailKey,
  STORAGE_BUCKETS,
  SupabaseBlobStorageAdapter,
} from "../blob-storage";
import { getSupabaseConfigStatus } from "../supabase-client";

describe("storage key builders", () => {
  it("builds deterministic tenant-prefixed keys", () => {
    expect(
      buildRegistryItemKey({
        organizationId: "org_123",
        registryId: "reg_456",
        slug: "button-glow",
        version: "1.0.0",
      })
    ).toBe("registries/org_123/reg_456/button-glow/1.0.0/registry-item.json");

    expect(
      buildComponentSourceKey({
        organizationId: "org_123",
        registryId: "reg_456",
        slug: "button-glow",
        version: "1.0.0",
      })
    ).toBe("registries/org_123/reg_456/button-glow/1.0.0/source.tsx");

    expect(
      buildThumbnailKey({
        organizationId: "org_123",
        componentId: "comp_789",
        version: "1.0.0",
      })
    ).toBe("thumbnails/org_123/comp_789/1.0.0.png");

    expect(
      buildReferenceUploadKey({
        organizationId: "org_123",
        workspaceId: "ws_1",
        jobId: "job_9",
        filename: "hero-ref.png",
      })
    ).toBe("references/org_123/ws_1/job_9/hero-ref.png");
  });

  it("rejects path traversal and unsafe characters in segments", () => {
    expect(() =>
      buildRegistryItemKey({
        organizationId: "../other-org",
        registryId: "reg_1",
        slug: "card",
        version: "1.0.0",
      })
    ).toThrow();

    expect(() =>
      buildReferenceUploadKey({
        organizationId: "org_1",
        workspaceId: "ws_1",
        jobId: "job_1",
        filename: "sub/file.png",
      })
    ).toThrow();
  });
});

describe("SupabaseBlobStorageAdapter", () => {
  it("uploads, downloads text, and resolves public/signed URLs", async () => {
    const uploaded = new Map<string, Uint8Array>();

    const mockClient = {
      storage: {
        from(bucket: string) {
          return {
            async upload(path: string, body: Uint8Array) {
              uploaded.set(`${bucket}:${path}`, body);
              return { data: { path }, error: null };
            },
            async download(path: string) {
              const bytes = uploaded.get(`${bucket}:${path}`);
              if (!bytes) {
                return { data: null, error: { message: "Not found" } };
              }
              return { data: new Blob([bytes.slice()]), error: null };
            },
            getPublicUrl(path: string) {
              return {
                data: {
                  publicUrl: `https://example.supabase.co/storage/v1/object/public/${bucket}/${path}`,
                },
              };
            },
            async createSignedUrl(path: string, expiresIn: number) {
              return {
                data: {
                  signedUrl: `https://example.supabase.co/storage/v1/object/sign/${bucket}/${path}?expires=${expiresIn}`,
                },
                error: null,
              };
            },
            async createSignedUploadUrl(path: string) {
              return {
                data: {
                  signedUrl: `https://example.supabase.co/upload/${path}`,
                  token: "tok_123",
                  path,
                },
                error: null,
              };
            },
            async remove(paths: string[]) {
              for (const p of paths) {
                uploaded.delete(`${bucket}:${p}`);
              }
              return { data: [], error: null };
            },
            async list() {
              return { data: [], error: null };
            },
          };
        },
      },
    } as unknown as SupabaseClient;

    const adapter = new SupabaseBlobStorageAdapter(mockClient);
    const key = buildThumbnailKey({
      organizationId: "org_1",
      componentId: "comp_1",
      version: "1.0.0",
    });

    const res = await adapter.uploadObject({
      bucket: STORAGE_BUCKETS.THUMBNAILS,
      key,
      body: "png-bytes",
      contentType: "image/png",
      upsert: true,
    });

    expect(res.publicUrl).toContain("component-thumbnails");
    expect(await adapter.downloadText(STORAGE_BUCKETS.THUMBNAILS, key)).toBe(
      "png-bytes"
    );

    const signed = await adapter.createSignedDownloadUrl(
      STORAGE_BUCKETS.BUNDLES,
      "registries/org_1/reg_1/btn/1.0.0/source.tsx",
      600
    );
    expect(signed).toContain("expires=600");

    await adapter.deleteObjects(STORAGE_BUCKETS.THUMBNAILS, [key]);
    await expect(
      adapter.downloadText(STORAGE_BUCKETS.THUMBNAILS, key)
    ).rejects.toThrow();
  });
});

describe("getSupabaseConfigStatus", () => {
  it("reflects configured env vars safely without throwing", () => {
    const status = getSupabaseConfigStatus();
    expect(typeof status.hasUrl).toBe("boolean");
    expect(typeof status.hasPublishableKey).toBe("boolean");
    expect(typeof status.hasSecretKey).toBe("boolean");
    expect(status.isServerStorageReady).toBe(
      status.hasUrl && status.hasSecretKey
    );
  });
});
