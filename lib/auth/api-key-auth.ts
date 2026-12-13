import type { SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import type { PlanTier } from "@/lib/auth/types";
import { sha256Hex } from "@/lib/security/component-scanner";
import {
  getSupabaseAdminClient,
  isSupabaseStorageConfigured,
} from "@/lib/storage/supabase-client";

export type ApiKeyScope =
  | "registry:read"
  | "registry:write"
  | "mcp:tools"
  | "cli:sync";

export interface VerifiedApiKeyContext {
  keyId: string;
  organizationId: string;
  workspaceId: string | null;
  scopes: ApiKeyScope[];
  planTier: PlanTier;
  createdBy: string | null;
}

export type ApiKeyVerifyResult =
  | {
      ok: true;
      supabase: SupabaseClient;
      key: VerifiedApiKeyContext;
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Extracts a `cs_live_...` Bearer token from the Authorization header if present.
 */
export function extractBearerApiKey(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.startsWith("cs_live_") ? token : null;
}

/**
 * Extracts a `cs_live_...` API key from either Authorization Bearer or x-mcp-key headers.
 */
export function extractMcpApiKey(req: NextRequest): string | null {
  const bearer = extractBearerApiKey(req);
  if (bearer) return bearer;
  const custom = req.headers.get("x-mcp-key")?.trim();
  return custom && custom.startsWith("cs_live_") ? custom : null;
}

/**
 * Validates a scoped `cs_live_...` Bearer API key against `public.api_keys`
 * via SHA-256 hash lookup and enforces scope/workspace/expiry/revocation checks.
 */
export async function verifyScopedApiKeyRequest(
  req: NextRequest,
  requiredScope: ApiKeyScope,
  targetWorkspaceId?: string,
  tokenOverride?: string
): Promise<ApiKeyVerifyResult> {
  const token = tokenOverride || extractBearerApiKey(req);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Missing Bearer cs_live_ API key." },
        { status: 401 }
      ),
    };
  }

  if (!isSupabaseStorageConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error:
            "API key verification requires SUPABASE_SECRET_KEY to be configured on the server.",
        },
        { status: 503 }
      ),
    };
  }

  const keyHash = await sha256Hex(token);
  const adminClient = getSupabaseAdminClient();

  const { data: keyRow, error } = await adminClient
    .from("api_keys")
    .select(
      "id, organization_id, workspace_id, scopes, expires_at, revoked_at, created_by, organizations ( plan_tier )"
    )
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (error || !keyRow) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Invalid API key." },
        { status: 401 }
      ),
    };
  }

  if (keyRow.revoked_at) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "API key has been revoked." },
        { status: 401 }
      ),
    };
  }

  if (
    keyRow.expires_at &&
    new Date(keyRow.expires_at).getTime() <= Date.now()
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "API key has expired." },
        { status: 401 }
      ),
    };
  }

  const scopes = Array.isArray(keyRow.scopes)
    ? (keyRow.scopes as ApiKeyScope[])
    : [];

  if (!scopes.includes(requiredScope)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: `API key lacks required scope "${requiredScope}".`,
        },
        { status: 403 }
      ),
    };
  }

  if (
    targetWorkspaceId &&
    keyRow.workspace_id &&
    keyRow.workspace_id !== targetWorkspaceId
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: "API key is scoped to a different workspace.",
        },
        { status: 403 }
      ),
    };
  }

  // Best-effort non-blocking last_used_at stamp
  void adminClient
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", keyRow.id);

  const orgMeta = Array.isArray(keyRow.organizations)
    ? keyRow.organizations[0]
    : (keyRow.organizations as { plan_tier?: PlanTier } | null);

  return {
    ok: true,
    supabase: adminClient,
    key: {
      keyId: keyRow.id,
      organizationId: keyRow.organization_id,
      workspaceId: keyRow.workspace_id ?? null,
      scopes,
      planTier: orgMeta?.plan_tier ?? "free",
      createdBy: keyRow.created_by ?? null,
    },
  };
}
