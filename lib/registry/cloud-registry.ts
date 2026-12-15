import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildComponentSourceKey,
  buildRegistryItemKey,
  buildThumbnailKey,
  getBlobStorage,
  STORAGE_BUCKETS,
} from "@/lib/storage/blob-storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/supabase-client";
import { resolveComponentTaxonomy, toComponentSlug } from "./server-registry";
import {
  scanComponentSourceSecurity,
  sha256Hex,
  type SecurityScanFinding,
} from "@/lib/security/component-scanner";

export interface CloudRegistryInfo {
  id: string;
  workspaceId: string;
  organizationId: string;
  namespace: string;
  visibility: "private" | "public" | "portal_shared";
}

export interface CloudComponentSummary {
  id: string;
  registryId: string;
  organizationId: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  componentType: string;
  tags: string[];
  dependencies: string[];
  latestVersion: string;
  thumbnailUrl: string | null;
  updatedAt: string;
}

export interface PublishCloudComponentInput {
  slug?: string;
  title: string;
  description?: string;
  category?: string;
  version: string;
  source: string;
  demoSource?: string;
  cssSource?: string;
  dependencies?: string[];
  registryDependencies?: string[];
  thumbnailPngBytes?: Uint8Array;
}

export interface PublishCloudComponentResult {
  component: CloudComponentSummary;
  versionId: string;
  version: string;
  contentHash: string;
  bundleKey: string;
  registryItemKey: string;
  thumbnailUrl: string | null;
  scanStatus: "passed" | "flagged" | "rejected";
  findings: SecurityScanFinding[];
}

export async function getWorkspaceRegistries(
  supabase: SupabaseClient,
  workspaceId: string
): Promise<CloudRegistryInfo[]> {
  const { data, error } = await supabase
    .from("registries")
    .select("id, workspace_id, organization_id, namespace, visibility")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch registries: ${error.message}`);
  }

  return (data || []).map((row) => ({
    id: row.id,
    workspaceId: row.workspace_id,
    organizationId: row.organization_id,
    namespace: row.namespace,
    visibility: row.visibility,
  }));
}

export async function listWorkspaceComponents(
  supabase: SupabaseClient,
  workspaceId: string
): Promise<{
  registries: CloudRegistryInfo[];
  components: CloudComponentSummary[];
}> {
  const registries = await getWorkspaceRegistries(supabase, workspaceId);
  const registryIds = registries.map((r) => r.id);
  if (registryIds.length === 0) {
    return { registries, components: [] };
  }

  const { data, error } = await supabase
    .from("components")
    .select(
      "id, registry_id, organization_id, slug, title, description, category, component_type, tags, dependencies, latest_version, thumbnail_url, updated_at"
    )
    .in("registry_id", registryIds)
    .is("deprecated_at", null)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch workspace components: ${error.message}`);
  }

  const components: CloudComponentSummary[] = (data || []).map((row) => ({
    id: row.id,
    registryId: row.registry_id,
    organizationId: row.organization_id,
    slug: row.slug,
    title: row.title,
    description: row.description || "",
    category: row.category || "Custom",
    componentType: row.component_type || "UI",
    tags: Array.isArray(row.tags) ? row.tags : [],
    dependencies: Array.isArray(row.dependencies) ? row.dependencies : [],
    latestVersion: row.latest_version,
    thumbnailUrl: row.thumbnail_url ?? null,
    updatedAt: row.updated_at,
  }));

  return { registries, components };
}

export async function publishComponentToCloudRegistry(params: {
  supabase: SupabaseClient;
  organizationId: string;
  workspaceId: string;
  registryId: string;
  userId: string;
  input: PublishCloudComponentInput;
}): Promise<PublishCloudComponentResult> {
  if (!isSupabaseStorageConfigured()) {
    throw new Error(
      "Supabase Storage secret key (SUPABASE_SECRET_KEY) is not configured."
    );
  }

  const { supabase, organizationId, registryId, userId, input } = params;
  const slug = toComponentSlug(input.slug || input.title);
  const cleanVersion = input.version.trim().replace(/^v/i, "");

  if (!cleanVersion) {
    throw new Error("A semantic version (e.g. 1.0.0) is required.");
  }

  // 1. Static AST/pattern security scan
  const scan = scanComponentSourceSecurity(input.source);
  if (!scan.passed) {
    const firstErr = scan.findings.find((f) => f.severity === "error");
    throw new Error(
      `Security scan rejected publish: ${firstErr?.message || "Blocked pattern detected."}`
    );
  }

  // 2. Check existing component and prevent immutable version overwrites
  const { data: existingComp } = await supabase
    .from("components")
    .select("id")
    .eq("registry_id", registryId)
    .eq("slug", slug)
    .maybeSingle();

  if (existingComp) {
    const { data: existingVersion } = await supabase
      .from("component_versions")
      .select("id")
      .eq("component_id", existingComp.id)
      .eq("version", cleanVersion)
      .maybeSingle();

    if (existingVersion) {
      const conflictErr = new Error(
        `Version "${cleanVersion}" already exists for "${slug}". Versions are immutable.`
      ) as Error & { statusCode?: number };
      conflictErr.statusCode = 409;
      throw conflictErr;
    }
  }

  // 3. Taxonomy + SHA-256 content hash
  const taxonomy = resolveComponentTaxonomy({
    name: input.title,
    description: input.description,
    category: input.category,
    dependencies: input.dependencies,
    code: input.source,
  });

  const contentHash = await sha256Hex(
    JSON.stringify({
      source: input.source,
      demoSource: input.demoSource || "",
      cssSource: input.cssSource || "",
      version: cleanVersion,
    })
  );

  // 4. Upsert component row so we have deterministic componentId
  const nowIso = new Date().toISOString();
  const { data: upsertedComp, error: upsertErr } = await supabase
    .from("components")
    .upsert(
      {
        ...(existingComp ? { id: existingComp.id } : {}),
        registry_id: registryId,
        organization_id: organizationId,
        slug,
        title: input.title.trim(),
        description: (input.description || "").trim(),
        category: (input.category || "Custom").trim(),
        component_type: taxonomy.componentType,
        tags: taxonomy.tags,
        dependencies: input.dependencies || [],
        latest_version: cleanVersion,
        updated_at: nowIso,
      },
      { onConflict: "registry_id,slug" }
    )
    .select(
      "id, registry_id, organization_id, slug, title, description, category, component_type, tags, dependencies, latest_version, thumbnail_url, updated_at"
    )
    .single();

  if (upsertErr || !upsertedComp) {
    throw new Error(
      `Failed to save component metadata: ${upsertErr?.message || "Unknown error"}`
    );
  }

  // 5. Upload source + shadcn registry-item.json + optional thumbnail to Supabase Storage
  const storage = getBlobStorage();
  const bundleKey = buildComponentSourceKey({
    organizationId,
    registryId,
    slug,
    version: cleanVersion,
    filename: "source.tsx",
  });
  const registryItemKey = buildRegistryItemKey({
    organizationId,
    registryId,
    slug,
    version: cleanVersion,
  });

  const registryItemPayload = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: slug,
    type: "registry:ui",
    title: input.title.trim(),
    description: (input.description || "").trim(),
    categories: [input.category || "Custom"],
    dependencies: input.dependencies || [],
    registryDependencies: input.registryDependencies || [],
    files: [
      {
        path: `components/ui/${slug}.tsx`,
        type: "registry:ui",
        target: `components/ui/${slug}.tsx`,
        content: input.source,
      },
      ...(input.demoSource?.trim()
        ? [
            {
              path: `components/demos/${slug}-demo.tsx`,
              type: "registry:component",
              target: `components/demos/${slug}-demo.tsx`,
              content: input.demoSource,
            },
          ]
        : []),
      ...(input.cssSource?.trim()
        ? [
            {
              path: `styles/${slug}.css`,
              type: "registry:style",
              content: input.cssSource,
            },
          ]
        : []),
    ],
    meta: {
      version: cleanVersion,
      contentHash,
      componentType: taxonomy.componentType,
      tags: taxonomy.tags,
    },
  };

  await Promise.all([
    storage.uploadObject({
      bucket: STORAGE_BUCKETS.BUNDLES,
      key: bundleKey,
      body: input.source,
      contentType: "text/plain; charset=utf-8",
      upsert: false,
    }),
    storage.uploadObject({
      bucket: STORAGE_BUCKETS.BUNDLES,
      key: registryItemKey,
      body: JSON.stringify(registryItemPayload, null, 2),
      contentType: "application/json",
      upsert: false,
    }),
  ]);

  let thumbnailKey: string | null = null;
  let thumbnailUrl: string | null = upsertedComp.thumbnail_url ?? null;

  if (input.thumbnailPngBytes && input.thumbnailPngBytes.byteLength > 0) {
    const bytes = input.thumbnailPngBytes;
    const isJpeg = bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
    const isWebp =
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;
    const thumbExt: "png" | "jpg" | "webp" = isJpeg
      ? "jpg"
      : isWebp
      ? "webp"
      : "png";
    const thumbContentType = isJpeg
      ? "image/jpeg"
      : isWebp
      ? "image/webp"
      : "image/png";

    thumbnailKey = buildThumbnailKey({
      organizationId,
      componentId: upsertedComp.id,
      version: cleanVersion,
      extension: thumbExt,
    });
    const thumbUpload = await storage.uploadObject({
      bucket: STORAGE_BUCKETS.THUMBNAILS,
      key: thumbnailKey,
      body: bytes,
      contentType: thumbContentType,
      upsert: true,
    });
    thumbnailUrl = thumbUpload.publicUrl || null;
    if (thumbnailUrl) {
      await supabase
        .from("components")
        .update({ thumbnail_url: thumbnailUrl })
        .eq("id", upsertedComp.id);
    }
  }

  // 6. Insert immutable component_versions row
  const { data: versionRow, error: verErr } = await supabase
    .from("component_versions")
    .insert({
      component_id: upsertedComp.id,
      organization_id: organizationId,
      version: cleanVersion,
      bundle_key: bundleKey,
      registry_item_key: registryItemKey,
      thumbnail_key: thumbnailKey,
      content_hash: contentHash,
      ast_metadata: {
        componentType: taxonomy.componentType,
        tags: taxonomy.tags,
        dependencies: input.dependencies || [],
        registryDependencies: input.registryDependencies || [],
      },
      security_scan_status: scan.status,
      published_by: userId,
    })
    .select("id")
    .single();

  if (verErr || !versionRow) {
    throw new Error(
      `Failed to record component version: ${verErr?.message || "Unknown error"}`
    );
  }

  // 7. Record audit log (best-effort)
  await supabase.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: userId,
    event_type: "component.published",
    metadata: {
      registryId,
      componentId: upsertedComp.id,
      slug,
      version: cleanVersion,
      contentHash,
      scanStatus: scan.status,
    },
  });

  return {
    component: {
      id: upsertedComp.id,
      registryId: upsertedComp.registry_id,
      organizationId: upsertedComp.organization_id,
      slug: upsertedComp.slug,
      title: upsertedComp.title,
      description: upsertedComp.description || "",
      category: upsertedComp.category || "Custom",
      componentType: upsertedComp.component_type || "UI",
      tags: Array.isArray(upsertedComp.tags) ? upsertedComp.tags : [],
      dependencies: Array.isArray(upsertedComp.dependencies)
        ? upsertedComp.dependencies
        : [],
      latestVersion: upsertedComp.latest_version,
      thumbnailUrl,
      updatedAt: upsertedComp.updated_at,
    },
    versionId: versionRow.id,
    version: cleanVersion,
    contentHash,
    bundleKey,
    registryItemKey,
    thumbnailUrl,
    scanStatus: scan.status,
    findings: scan.findings,
  };
}

export interface CloudComponentVersionSummary {
  id: string;
  version: string;
  contentHash: string;
  securityScanStatus: "passed" | "flagged" | "rejected";
  createdAt: string;
}

export interface CloudComponentDetail {
  component: CloudComponentSummary;
  version: string;
  contentHash: string;
  securityScanStatus: "passed" | "flagged" | "rejected";
  source: string;
  demoSource: string;
  cssSource: string;
  versions: CloudComponentVersionSummary[];
}

/**
 * Fetches a cloud component's version history and source payload from Postgres + Storage.
 */
export async function getCloudComponentDetails(
  supabase: SupabaseClient,
  workspaceId: string,
  rawSlug: string,
  requestedVersion?: string
): Promise<CloudComponentDetail | null> {
  const slug = toComponentSlug(rawSlug);
  const registries = await getWorkspaceRegistries(supabase, workspaceId);
  const registryIds = registries.map((r) => r.id);
  if (registryIds.length === 0) return null;

  const { data: compRow } = await supabase
    .from("components")
    .select(
      "id, registry_id, organization_id, slug, title, description, category, component_type, tags, dependencies, latest_version, thumbnail_url, updated_at"
    )
    .in("registry_id", registryIds)
    .eq("slug", slug)
    .is("deprecated_at", null)
    .maybeSingle();

  if (!compRow) return null;

  const { data: versionRows, error: verErr } = await supabase
    .from("component_versions")
    .select(
      "id, version, bundle_key, registry_item_key, content_hash, security_scan_status, created_at"
    )
    .eq("component_id", compRow.id)
    .order("created_at", { ascending: false });

  if (verErr || !versionRows || versionRows.length === 0) {
    return null;
  }

  const cleanRequested = requestedVersion?.trim().replace(/^v/i, "");
  const targetVer = cleanRequested
    ? versionRows.find((v) => v.version === cleanRequested)
    : versionRows[0];

  if (!targetVer) return null;

  if (!isSupabaseStorageConfigured()) {
    throw new Error(
      "Supabase Storage secret key (SUPABASE_SECRET_KEY) is not configured."
    );
  }

  const storage = getBlobStorage();
  let source = "";
  let demoSource = "";
  let cssSource = "";

  if (targetVer.registry_item_key) {
    try {
      const itemRaw = await storage.downloadText(
        STORAGE_BUCKETS.BUNDLES,
        targetVer.registry_item_key
      );
      const parsedItem = JSON.parse(itemRaw) as {
        files?: Array<{ path?: string; type?: string; content?: string }>;
      };
      for (const file of parsedItem.files || []) {
        if (file.type === "registry:ui" || file.path?.endsWith(`${slug}.tsx`)) {
          source = file.content || source;
        } else if (
          file.type === "registry:component" ||
          file.path?.includes("-demo.tsx")
        ) {
          demoSource = file.content || demoSource;
        } else if (file.type === "registry:style" || file.path?.endsWith(".css")) {
          cssSource = file.content || cssSource;
        }
      }
    } catch {
      // Fall back to direct source.tsx download below
    }
  }

  if (!source && targetVer.bundle_key) {
    source = await storage.downloadText(
      STORAGE_BUCKETS.BUNDLES,
      targetVer.bundle_key
    );
  }

  return {
    component: {
      id: compRow.id,
      registryId: compRow.registry_id,
      organizationId: compRow.organization_id,
      slug: compRow.slug,
      title: compRow.title,
      description: compRow.description || "",
      category: compRow.category || "Custom",
      componentType: compRow.component_type || "UI",
      tags: Array.isArray(compRow.tags) ? compRow.tags : [],
      dependencies: Array.isArray(compRow.dependencies)
        ? compRow.dependencies
        : [],
      latestVersion: compRow.latest_version,
      thumbnailUrl: compRow.thumbnail_url ?? null,
      updatedAt: compRow.updated_at,
    },
    version: targetVer.version,
    contentHash: targetVer.content_hash,
    securityScanStatus: targetVer.security_scan_status,
    source,
    demoSource,
    cssSource,
    versions: versionRows.map((v) => ({
      id: v.id,
      version: v.version,
      contentHash: v.content_hash,
      securityScanStatus: v.security_scan_status,
      createdAt: v.created_at,
    })),
  };
}
