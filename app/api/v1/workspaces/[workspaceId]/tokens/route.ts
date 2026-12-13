import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceAccessOrApiKey } from "@/lib/auth/tenant-context";
import { sha256Hex } from "@/lib/security/component-scanner";
import { buildRateLimitHeaders } from "@/lib/security/rate-limiter";

const updateTokensSchema = z.object({
  source: z.enum(["tailwind_v4", "figma", "manual"]).default("tailwind_v4"),
  tokensJson: z.record(z.string(), z.unknown()).default({}),
  cssVariables: z.string().max(200_000).default(""),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await context.params;
  const guard = await requireWorkspaceAccessOrApiKey(req, workspaceId, {
    requiredRole: "viewer",
    requiredScope: "registry:read",
    rateLimitBucket: "registry",
  });
  if (!guard.ok) return guard.response;

  const rlHeaders = buildRateLimitHeaders(guard.rateLimit);

  const { data, error } = await guard.supabase
    .from("design_tokens")
    .select(
      "id, workspace_id, organization_id, source, tokens_json, css_variables, version_hash, updated_at"
    )
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400, headers: rlHeaders }
    );
  }

  return NextResponse.json(
    {
      success: true,
      tokens: (data || []).map((row) => ({
        id: row.id,
        workspaceId: row.workspace_id,
        organizationId: row.organization_id,
        source: row.source,
        tokensJson: row.tokens_json,
        cssVariables: row.css_variables,
        versionHash: row.version_hash,
        updatedAt: row.updated_at,
      })),
    },
    { headers: rlHeaders }
  );
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await context.params;
  const guard = await requireWorkspaceAccessOrApiKey(req, workspaceId, {
    requiredRole: "editor",
    requiredScope: "registry:write",
    rateLimitBucket: "registry",
  });
  if (!guard.ok) return guard.response;

  const rlHeaders = buildRateLimitHeaders(guard.rateLimit);

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400, headers: rlHeaders }
    );
  }

  const parsed = updateTokensSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid design token payload.",
      },
      { status: 400, headers: rlHeaders }
    );
  }

  const versionHash = await sha256Hex(
    JSON.stringify({
      source: parsed.data.source,
      tokensJson: parsed.data.tokensJson,
      cssVariables: parsed.data.cssVariables,
    })
  );

  const { data, error } = await guard.supabase
    .from("design_tokens")
    .upsert(
      {
        workspace_id: workspaceId,
        organization_id: guard.organizationId,
        source: parsed.data.source,
        tokens_json: parsed.data.tokensJson,
        css_variables: parsed.data.cssVariables,
        version_hash: versionHash,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "workspace_id,source" }
    )
    .select(
      "id, workspace_id, organization_id, source, tokens_json, css_variables, version_hash, updated_at"
    )
    .single();

  if (error || !data) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to save design tokens." },
      { status: 400, headers: rlHeaders }
    );
  }

  return NextResponse.json(
    {
      success: true,
      tokenSet: {
        id: data.id,
        workspaceId: data.workspace_id,
        organizationId: data.organization_id,
        source: data.source,
        tokensJson: data.tokens_json,
        cssVariables: data.css_variables,
        versionHash: data.version_hash,
        updatedAt: data.updated_at,
      },
    },
    { headers: rlHeaders }
  );
}
