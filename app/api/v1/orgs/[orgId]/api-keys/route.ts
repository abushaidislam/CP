import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizationAccess } from "@/lib/auth/tenant-context";
import { generateScopedApiKey } from "@/lib/security/component-scanner";

const createKeySchema = z.object({
  name: z.string().trim().min(2).max(60),
  workspaceId: z.string().uuid().optional(),
  scopes: z
    .array(
      z.enum(["registry:read", "registry:write", "mcp:tools", "cli:sync"])
    )
    .min(1)
    .default(["registry:read", "cli:sync"]),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "admin");
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.supabase
    .from("api_keys")
    .select(
      "id, organization_id, workspace_id, name, key_prefix, scopes, last_used_at, expires_at, revoked_at, created_at"
    )
    .eq("organization_id", orgId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    apiKeys: (data || []).map((row) => ({
      id: row.id,
      organizationId: row.organization_id,
      workspaceId: row.workspace_id,
      name: row.name,
      keyPrefix: row.key_prefix,
      scopes: row.scopes,
      lastUsedAt: row.last_used_at,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    })),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "admin");
  if (!guard.ok) return guard.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = createKeySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid API key request.",
      },
      { status: 400 }
    );
  }

  if (parsed.data.workspaceId) {
    const { data: ws } = await guard.supabase
      .from("workspaces")
      .select("id")
      .eq("id", parsed.data.workspaceId)
      .eq("organization_id", orgId)
      .maybeSingle();

    if (!ws) {
      return NextResponse.json(
        {
          success: false,
          error: "Workspace does not belong to this organization.",
        },
        { status: 400 }
      );
    }
  }

  const { plaintextKey, keyPrefix, keyHash } = await generateScopedApiKey();

  const { data: created, error } = await guard.supabase
    .from("api_keys")
    .insert({
      organization_id: orgId,
      workspace_id: parsed.data.workspaceId ?? null,
      name: parsed.data.name,
      key_prefix: keyPrefix,
      key_hash: keyHash,
      scopes: parsed.data.scopes,
      created_by: guard.userId,
    })
    .select(
      "id, organization_id, workspace_id, name, key_prefix, scopes, created_at"
    )
    .single();

  if (error || !created) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create API key." },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      plaintextKey,
      apiKey: {
        id: created.id,
        organizationId: created.organization_id,
        workspaceId: created.workspace_id,
        name: created.name,
        keyPrefix: created.key_prefix,
        scopes: created.scopes,
        createdAt: created.created_at,
      },
    },
    { status: 201 }
  );
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "admin");
  if (!guard.ok) return guard.response;

  const keyId = req.nextUrl.searchParams.get("keyId");
  if (!keyId) {
    return NextResponse.json(
      { success: false, error: "keyId query parameter is required." },
      { status: 400 }
    );
  }

  const { error } = await guard.supabase
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", keyId)
    .eq("organization_id", orgId);

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ success: true });
}
