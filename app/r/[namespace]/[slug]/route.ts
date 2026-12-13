import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedTenantContext } from "@/lib/auth/tenant-context";
import {
  extractBearerApiKey,
  verifyScopedApiKeyRequest,
} from "@/lib/auth/api-key-auth";
import type { PlanTier } from "@/lib/auth/types";
import { toComponentSlug } from "@/lib/registry/server-registry";
import {
  buildRateLimitHeaders,
  checkWorkspaceRateLimit,
  createRateLimitExceededResponse,
} from "@/lib/security/rate-limiter";
import { getBlobStorage, STORAGE_BUCKETS } from "@/lib/storage/blob-storage";
import {
  getSupabaseAdminClient,
  isSupabaseStorageConfigured,
} from "@/lib/storage/supabase-client";

function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

function parseSlugAndVersion(rawParam: string): {
  slug: string;
  version?: string;
} {
  const withoutJson = decodeURIComponent(rawParam).replace(/\.json$/i, "");
  const atIndex = withoutJson.lastIndexOf("@");
  if (atIndex > 0) {
    return {
      slug: toComponentSlug(withoutJson.slice(0, atIndex)),
      version: withoutJson.slice(atIndex + 1).replace(/^v/i, "").trim(),
    };
  }
  return { slug: toComponentSlug(withoutJson) };
}

/**
 * GET /r/[namespace]/[slug]
 * Serves shadcn CLI 3.0 compatible registry-item JSON:
 *   npx shadcn@latest add https://<origin>/r/@acme/button-glow.json
 *   npx shadcn@latest add https://<origin>/r/@acme/button-glow@1.0.0.json
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ namespace: string; slug: string }> }
) {
  const { namespace: rawNamespace, slug: rawSlugParam } = await context.params;
  const decodedNamespace = decodeURIComponent(rawNamespace).trim();
  const normalizedNamespace = decodedNamespace.startsWith("@")
    ? decodedNamespace.toLowerCase()
    : `@${decodedNamespace.toLowerCase()}`;

  const { slug, version } = parseSlugAndVersion(rawSlugParam);

  if (!isSupabaseStorageConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloud registry storage requires SUPABASE_SECRET_KEY to be configured.",
      },
      { status: 503, headers: corsHeaders() }
    );
  }

  try {
    const admin = getSupabaseAdminClient();
    const { data: registryRow } = await admin
      .from("registries")
      .select(
        "id, workspace_id, organization_id, namespace, visibility, organizations ( plan_tier )"
      )
      .eq("namespace", normalizedNamespace)
      .maybeSingle();

    if (!registryRow) {
      return NextResponse.json(
        { error: `Registry "${normalizedNamespace}" not found.` },
        { status: 404, headers: corsHeaders() }
      );
    }

    const isPublic = registryRow.visibility === "public";
    const orgMeta = Array.isArray(registryRow.organizations)
      ? registryRow.organizations[0]
      : (registryRow.organizations as { plan_tier?: PlanTier } | null);
    let planTier: PlanTier = orgMeta?.plan_tier ?? "free";

    if (!isPublic) {
      if (extractBearerApiKey(req)) {
        const keyResult = await verifyScopedApiKeyRequest(
          req,
          "registry:read",
          registryRow.workspace_id
        );
        if (!keyResult.ok) return keyResult.response;
        if (keyResult.key.organizationId !== registryRow.organization_id) {
          return NextResponse.json(
            { error: "API key does not belong to this registry organization." },
            { status: 403, headers: corsHeaders() }
          );
        }
        planTier = keyResult.key.planTier;
      } else {
        const session = await getAuthenticatedTenantContext();
        if (!session.authenticated) {
          return NextResponse.json(
            { error: "Authentication required for private registry." },
            { status: 401, headers: corsHeaders() }
          );
        }
        const memberOrg = session.organizations.find(
          (o) => o.id === registryRow.organization_id
        );
        if (!memberOrg) {
          return NextResponse.json(
            { error: "Access denied for this private registry." },
            { status: 403, headers: corsHeaders() }
          );
        }
        planTier = memberOrg.planTier;
      }
    }

    const rateLimit = await checkWorkspaceRateLimit({
      identifier: `r:${registryRow.organization_id}`,
      bucket: "registry",
      planTier,
    });
    if (!rateLimit.allowed) {
      return createRateLimitExceededResponse(rateLimit);
    }

    const { data: compRow } = await admin
      .from("components")
      .select("id, slug, latest_version")
      .eq("registry_id", registryRow.id)
      .eq("slug", slug)
      .is("deprecated_at", null)
      .maybeSingle();

    if (!compRow) {
      return NextResponse.json(
        { error: `Component "${slug}" not found in ${normalizedNamespace}.` },
        {
          status: 404,
          headers: { ...corsHeaders(), ...buildRateLimitHeaders(rateLimit) },
        }
      );
    }

    const targetVersion = version || compRow.latest_version;
    const { data: verRow } = await admin
      .from("component_versions")
      .select("registry_item_key, bundle_key, version")
      .eq("component_id", compRow.id)
      .eq("version", targetVersion)
      .maybeSingle();

    if (!verRow || (!verRow.registry_item_key && !verRow.bundle_key)) {
      return NextResponse.json(
        {
          error: `Version "${targetVersion}" not found for "${normalizedNamespace}/${slug}".`,
        },
        {
          status: 404,
          headers: { ...corsHeaders(), ...buildRateLimitHeaders(rateLimit) },
        }
      );
    }

    const storage = getBlobStorage();
    const jsonText = verRow.registry_item_key
      ? await storage.downloadText(
          STORAGE_BUCKETS.BUNDLES,
          verRow.registry_item_key
        )
      : JSON.stringify({
          $schema: "https://ui.shadcn.com/schema/registry-item.json",
          name: compRow.slug,
          type: "registry:ui",
          files: [
            {
              path: `components/ui/${compRow.slug}.tsx`,
              type: "registry:ui",
              content: await storage.downloadText(
                STORAGE_BUCKETS.BUNDLES,
                verRow.bundle_key
              ),
            },
          ],
        });

    return new NextResponse(jsonText, {
      status: 200,
      headers: {
        ...corsHeaders(),
        ...buildRateLimitHeaders(rateLimit),
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": isPublic
          ? "public, max-age=60, stale-while-revalidate=300"
          : "private, no-store",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to resolve registry item.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders() }
    );
  }
}
