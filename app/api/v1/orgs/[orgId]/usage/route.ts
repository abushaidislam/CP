import { NextRequest, NextResponse } from "next/server";
import { requireOrganizationAccess } from "@/lib/auth/tenant-context";
import { resolveOrganizationAiQuota } from "@/lib/security/ai-quota";
import { getPlanRateLimitPerMin } from "@/lib/security/rate-limiter";
import {
  getSupabaseAdminClient,
  isSupabaseStorageConfigured,
} from "@/lib/storage/supabase-client";

export interface UsageLedgerEventSummary {
  id: string;
  actionType: string;
  creditsDelta: number;
  modelUsed: string | null;
  tokensIn: number | null;
  tokensOut: number | null;
  createdAt: string;
}

/**
 * GET /api/v1/orgs/[orgId]/usage
 * Returns monthly AI credit quota summary, plan rate limits, and recent usage_ledger activity.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "viewer");
  if (!guard.ok) return guard.response;

  const org = guard.snapshot.organizations.find((item) => item.id === orgId);
  const planTier = org?.planTier ?? "free";
  const dbClient = isSupabaseStorageConfigured()
    ? getSupabaseAdminClient()
    : guard.supabase;

  const quotaRes = await resolveOrganizationAiQuota(dbClient, orgId, planTier);
  if (!quotaRes.ok) {
    return NextResponse.json(
      { success: false, error: quotaRes.error },
      { status: 500 }
    );
  }

  const { data: recentRows } = await dbClient
    .from("usage_ledger")
    .select(
      "id, action_type, credits_delta, model_used, tokens_in, tokens_out, created_at"
    )
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(8);

  const recentEvents: UsageLedgerEventSummary[] = (recentRows ?? []).map(
    (row) => ({
      id: String(row.id),
      actionType: String(row.action_type),
      creditsDelta:
        typeof row.credits_delta === "number" ? row.credits_delta : 0,
      modelUsed: row.model_used ? String(row.model_used) : null,
      tokensIn: typeof row.tokens_in === "number" ? row.tokens_in : null,
      tokensOut: typeof row.tokens_out === "number" ? row.tokens_out : null,
      createdAt: String(row.created_at),
    })
  );

  return NextResponse.json({
    success: true,
    quota: quotaRes.summary,
    rateLimits: {
      aiPerMin: getPlanRateLimitPerMin(planTier, "ai"),
      mcpPerMin: getPlanRateLimitPerMin(planTier, "mcp"),
      registryPerMin: getPlanRateLimitPerMin(planTier, "registry"),
    },
    recentEvents,
  });
}
