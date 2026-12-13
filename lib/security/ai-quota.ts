import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { PlanTier } from "@/lib/auth/types";

export type AiActionType = "ai_gen_lite" | "ai_gen_flash" | "ai_gen_argon";

export interface AiActionCost {
  actionType: AiActionType;
  credits: number;
  canonicalModel: string;
}

export interface AiMonthlyQuotaSummary {
  organizationId: string;
  planTier: PlanTier;
  baseAllowance: number;
  bonusCredits: number;
  used: number;
  limit: number;
  remaining: number;
  monthStart: string;
  resetAt: string;
}

const MONTHLY_AI_CREDITS_BY_PLAN: Record<PlanTier, number> = {
  free: 10,
  pro: 100,
  team: 500,
  agency: 1500,
};

/**
 * Returns the monthly included AI credit allowance for an organization plan tier.
 */
export function getMonthlyAiCreditAllowance(planTier: PlanTier = "free"): number {
  return MONTHLY_AI_CREDITS_BY_PLAN[planTier] ?? MONTHLY_AI_CREDITS_BY_PLAN.free;
}

/**
 * Returns the UTC calendar month boundaries used to aggregate usage_ledger entries.
 */
export function getUtcMonthWindow(now: Date = new Date()): {
  monthStartIso: string;
  resetAtIso: string;
} {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const monthStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const nextMonthStart = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0, 0));
  return {
    monthStartIso: monthStart.toISOString(),
    resetAtIso: nextMonthStart.toISOString(),
  };
}

/**
 * Maps a requested or resolved Gemini model ID to its metered action type and credit cost.
 */
export function getAiActionCost(requestedModel?: string): AiActionCost {
  const lower = (requestedModel || "").trim().toLowerCase();
  if (lower.includes("argon") || lower.includes("pro")) {
    return {
      actionType: "ai_gen_argon",
      credits: 10,
      canonicalModel: "gemini-4-argon",
    };
  }
  if (lower.includes("lite")) {
    return {
      actionType: "ai_gen_lite",
      credits: 1,
      canonicalModel: "gemini-3.1-flash-lite",
    };
  }
  return {
    actionType: "ai_gen_flash",
    credits: 3,
    canonicalModel: "gemini-4-hydrogen",
  };
}

/**
 * Computes an organization's monthly AI credit usage and remaining balance from `usage_ledger`.
 */
export async function resolveOrganizationAiQuota(
  supabase: SupabaseClient,
  organizationId: string,
  planTier: PlanTier = "free",
  now: Date = new Date()
): Promise<
  | { ok: true; summary: AiMonthlyQuotaSummary }
  | { ok: false; error: string }
> {
  const { monthStartIso, resetAtIso } = getUtcMonthWindow(now);
  const baseAllowance = getMonthlyAiCreditAllowance(planTier);

  const { data, error } = await supabase
    .from("usage_ledger")
    .select("credits_delta")
    .eq("organization_id", organizationId)
    .gte("created_at", monthStartIso);

  if (error) {
    return {
      ok: false,
      error: error.message || "Failed to read AI usage ledger.",
    };
  }

  let used = 0;
  let bonusCredits = 0;

  for (const row of data ?? []) {
    const delta =
      typeof row.credits_delta === "number" ? row.credits_delta : 0;
    if (delta < 0) {
      used += Math.abs(delta);
    } else if (delta > 0) {
      bonusCredits += delta;
    }
  }

  const limit = baseAllowance + bonusCredits;
  const remaining = Math.max(0, limit - used);

  return {
    ok: true,
    summary: {
      organizationId,
      planTier,
      baseAllowance,
      bonusCredits,
      used,
      limit,
      remaining,
      monthStart: monthStartIso,
      resetAt: resetAtIso,
    },
  };
}

/**
 * Records an AI credit deduction entry in `public.usage_ledger`.
 */
export async function recordAiUsageDebit(
  supabase: SupabaseClient,
  params: {
    organizationId: string;
    userId?: string | null;
    actionType: AiActionType;
    credits: number;
    modelUsed: string;
    tokensIn?: number | null;
    tokensOut?: number | null;
  }
): Promise<{ ok: boolean; error?: string }> {
  const creditsDelta = -Math.max(1, Math.round(params.credits));
  const { error } = await supabase.from("usage_ledger").insert({
    organization_id: params.organizationId,
    user_id: params.userId ?? null,
    action_type: params.actionType,
    credits_delta: creditsDelta,
    model_used: params.modelUsed,
    tokens_in:
      typeof params.tokensIn === "number" ? Math.max(0, params.tokensIn) : null,
    tokens_out:
      typeof params.tokensOut === "number"
        ? Math.max(0, params.tokensOut)
        : null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/**
 * Returns a standardized 429 response when an organization's monthly AI credit allowance is exhausted.
 */
export function createMonthlyQuotaExceededResponse(
  summary: AiMonthlyQuotaSummary,
  requiredCredits: number,
  extraHeaders: Record<string, string> = {}
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      quotaExceeded: true,
      requiredCredits,
      monthlyQuota: summary,
      error: `Monthly AI credit quota exceeded (${summary.used}/${summary.limit} credits used on the ${summary.planTier} plan; this model requires ${requiredCredits} credit${requiredCredits === 1 ? "" : "s"}).`,
    },
    {
      status: 429,
      headers: extraHeaders,
    }
  );
}
