import { describe, expect, it } from "bun:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMonthlyQuotaExceededResponse,
  getAiActionCost,
  getMonthlyAiCreditAllowance,
  getUtcMonthWindow,
  recordAiUsageDebit,
  resolveOrganizationAiQuota,
} from "../ai-quota";

describe("AI Credit Quota & Usage Ledger", () => {
  it("maps plan tiers and models to expected allowances and credit costs", () => {
    expect(getMonthlyAiCreditAllowance("free")).toBe(10);
    expect(getMonthlyAiCreditAllowance("pro")).toBe(100);
    expect(getMonthlyAiCreditAllowance("team")).toBe(500);
    expect(getMonthlyAiCreditAllowance("agency")).toBe(1500);

    expect(getAiActionCost("gemini-3.1-flash-lite")).toEqual({
      actionType: "ai_gen_lite",
      credits: 1,
      canonicalModel: "gemini-3.1-flash-lite",
    });
    expect(getAiActionCost("gemini-4-hydrogen")).toEqual({
      actionType: "ai_gen_flash",
      credits: 3,
      canonicalModel: "gemini-4-hydrogen",
    });
    expect(getAiActionCost("gemini-4-argon")).toEqual({
      actionType: "ai_gen_argon",
      credits: 10,
      canonicalModel: "gemini-4-argon",
    });
  });

  it("computes UTC month boundaries cleanly including December rollover", () => {
    const { monthStartIso, resetAtIso } = getUtcMonthWindow(
      new Date("2026-12-13T12:00:00.000Z")
    );
    expect(monthStartIso).toBe("2026-12-01T00:00:00.000Z");
    expect(resetAtIso).toBe("2027-01-01T00:00:00.000Z");
  });

  it("aggregates monthly debits and top-up grants from usage_ledger", async () => {
    const mockSupabase = {
      from(table: string) {
        expect(table).toBe("usage_ledger");
        return {
          select() {
            return {
              eq() {
                return {
                  gte: async () => ({
                    data: [
                      { credits_delta: -3 },
                      { credits_delta: -1 },
                      { credits_delta: 20 },
                    ],
                    error: null,
                  }),
                };
              },
            };
          },
        };
      },
    } as unknown as SupabaseClient;

    const result = await resolveOrganizationAiQuota(
      mockSupabase,
      "org-123",
      "free",
      new Date("2026-12-13T12:00:00.000Z")
    );

    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("Expected ok result");
    expect(result.summary.baseAllowance).toBe(10);
    expect(result.summary.bonusCredits).toBe(20);
    expect(result.summary.limit).toBe(30);
    expect(result.summary.used).toBe(4);
    expect(result.summary.remaining).toBe(26);
  });

  it("inserts negative credit debits and formats 429 quota exceeded responses", async () => {
    let insertedRow: Record<string, unknown> | null = null;
    const mockSupabase = {
      from(table: string) {
        expect(table).toBe("usage_ledger");
        return {
          insert: async (payload: Record<string, unknown>) => {
            insertedRow = payload;
            return { error: null };
          },
        };
      },
    } as unknown as SupabaseClient;

    const writeRes = await recordAiUsageDebit(mockSupabase, {
      organizationId: "org-123",
      userId: null,
      actionType: "ai_gen_flash",
      credits: 3,
      modelUsed: "gemini-4-hydrogen",
      tokensIn: 1200,
      tokensOut: 450,
    });

    expect(writeRes.ok).toBe(true);
    expect(insertedRow).toEqual({
      organization_id: "org-123",
      user_id: null,
      action_type: "ai_gen_flash",
      credits_delta: -3,
      model_used: "gemini-4-hydrogen",
      tokens_in: 1200,
      tokens_out: 450,
    });

    const resp = createMonthlyQuotaExceededResponse(
      {
        organizationId: "org-123",
        planTier: "free",
        baseAllowance: 10,
        bonusCredits: 0,
        used: 9,
        limit: 10,
        remaining: 1,
        monthStart: "2026-12-01T00:00:00.000Z",
        resetAt: "2027-01-01T00:00:00.000Z",
      },
      3,
      { "X-RateLimit-Limit": "5" }
    );

    expect(resp.status).toBe(429);
    expect(resp.headers.get("X-RateLimit-Limit")).toBe("5");
    const json = (await resp.json()) as {
      quotaExceeded: boolean;
      requiredCredits: number;
    };
    expect(json.quotaExceeded).toBe(true);
    expect(json.requiredCredits).toBe(3);
  });
});
