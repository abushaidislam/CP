import type { SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { hasRequiredRole, type OrganizationRole, type PlanTier, type TenantContextSnapshot } from "@/lib/auth/types";
import { extractBearerApiKey, verifyScopedApiKeyRequest } from "@/lib/auth/api-key-auth";
import { getAuthenticatedTenantContext } from "@/lib/auth/tenant-context";
import { runAiCopilotPipeline } from "@/lib/ai/gemini-orchestrator";
import { listSelectableRegistryReferences } from "@/lib/ai/registry-reference-retriever";
import type { AiAssistantRequestBody } from "@/lib/ai/types";
import {
  checkDailyAiQuota,
  getClientIp,
  getDailyQuotaSummary,
  incrementDailyAiQuota,
  isOwnerRequestAuthenticated,
  readJsonWithLimit,
  recordBlockedRequest,
  verifySameOriginRequest,
} from "@/lib/security/api-guard";
import {
  createMonthlyQuotaExceededResponse,
  getAiActionCost,
  recordAiUsageDebit,
  resolveOrganizationAiQuota,
  type AiMonthlyQuotaSummary,
} from "@/lib/security/ai-quota";
import {
  buildRateLimitHeaders,
  checkWorkspaceRateLimit,
  createRateLimitExceededResponse,
} from "@/lib/security/rate-limiter";
import {
  getSupabaseAdminClient,
  isSupabaseStorageConfigured,
} from "@/lib/storage/supabase-client";
import {
  createSupabaseServerClient,
  isServerSupabaseAuthConfigured,
} from "@/lib/supabase/server";

interface ResolvedAiTenant {
  authMethod: "session" | "api_key";
  supabase: SupabaseClient;
  organizationId: string;
  workspaceId: string | null;
  userId: string | null;
  planTier: PlanTier;
  role?: OrganizationRole;
  snapshot: TenantContextSnapshot | null;
}

async function resolveAiTenantContext(
  req: NextRequest,
  requestedWorkspaceId?: string
): Promise<
  | { ok: true; tenant: ResolvedAiTenant | null }
  | { ok: false; response: NextResponse }
> {
  if (extractBearerApiKey(req)) {
    const keyResult = await verifyScopedApiKeyRequest(
      req,
      "mcp:tools",
      requestedWorkspaceId
    );
    if (!keyResult.ok) return keyResult;

    if (requestedWorkspaceId) {
      const { data: wsRow } = await keyResult.supabase
        .from("workspaces")
        .select("id")
        .eq("id", requestedWorkspaceId)
        .eq("organization_id", keyResult.key.organizationId)
        .maybeSingle();

      if (!wsRow) {
        return {
          ok: false,
          response: NextResponse.json(
            { success: false, error: "Workspace not found for this API key." },
            { status: 404 }
          ),
        };
      }
    }

    return {
      ok: true,
      tenant: {
        authMethod: "api_key",
        supabase: keyResult.supabase,
        organizationId: keyResult.key.organizationId,
        workspaceId: requestedWorkspaceId ?? keyResult.key.workspaceId,
        userId: keyResult.key.createdBy ?? null,
        planTier: keyResult.key.planTier,
        snapshot: null,
      },
    };
  }

  if (!isServerSupabaseAuthConfigured()) {
    return { ok: true, tenant: null };
  }

  const snapshot = await getAuthenticatedTenantContext();
  if (!snapshot.authenticated || !snapshot.user) {
    return { ok: true, tenant: null };
  }

  const targetWorkspace = requestedWorkspaceId
    ? snapshot.workspaces.find((ws) => ws.id === requestedWorkspaceId)
    : snapshot.activeWorkspace;

  if (requestedWorkspaceId && !targetWorkspace) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Workspace not found or access denied." },
        { status: 403 }
      ),
    };
  }

  const targetOrg =
    (targetWorkspace
      ? snapshot.organizations.find(
          (org) => org.id === targetWorkspace.organizationId
        )
      : snapshot.activeOrganization) ?? snapshot.organizations[0];

  if (!targetOrg) {
    return { ok: true, tenant: null };
  }

  const dbClient = isSupabaseStorageConfigured()
    ? getSupabaseAdminClient()
    : await createSupabaseServerClient();

  return {
    ok: true,
    tenant: {
      authMethod: "session",
      supabase: dbClient,
      organizationId: targetOrg.id,
      workspaceId: targetWorkspace?.id ?? null,
      userId: snapshot.user.id,
      planTier: targetOrg.planTier,
      role: targetOrg.role,
      snapshot,
    },
  };
}

/**
 * GET /api/ai-assistant
 * Lists registered components with preview images so the Copilot UI can
 * let the developer browse or pin visual design references.
 */
export async function GET(req: NextRequest) {
  try {
    const hasBearerKey = Boolean(extractBearerApiKey(req));
    if (!hasBearerKey) {
      const originCheck = verifySameOriginRequest(req);
      if (!originCheck.valid) {
        return NextResponse.json(
          {
            success: false,
            error: originCheck.reason || "Cross-origin request rejected.",
          },
          { status: 403 }
        );
      }
    }

    const workspaceHint =
      req.headers.get("x-workspace-id")?.trim() ||
      req.nextUrl.searchParams.get("workspaceId")?.trim() ||
      undefined;
    const tenantRes = await resolveAiTenantContext(req, workspaceHint);
    if (!tenantRes.ok) return tenantRes.response;

    const rateLimit = await checkWorkspaceRateLimit({
      identifier: tenantRes.tenant
        ? `org:${tenantRes.tenant.organizationId}`
        : `ip:${getClientIp(req)}`,
      bucket: "registry",
      planTier: tenantRes.tenant?.planTier ?? "free",
    });
    if (!rateLimit.allowed) {
      return createRateLimitExceededResponse(rateLimit);
    }

    const rlHeaders = buildRateLimitHeaders(rateLimit);

    let monthlyQuota: AiMonthlyQuotaSummary | null = null;
    if (tenantRes.tenant) {
      const quotaRes = await resolveOrganizationAiQuota(
        tenantRes.tenant.supabase,
        tenantRes.tenant.organizationId,
        tenantRes.tenant.planTier
      );
      if (quotaRes.ok) {
        monthlyQuota = quotaRes.summary;
      }
    }

    const q = req.nextUrl.searchParams.get("q") || undefined;
    const category = req.nextUrl.searchParams.get("category") || undefined;
    const references = await listSelectableRegistryReferences(q, category);

    return NextResponse.json(
      {
        success: true,
        references,
        total: references.length,
        ...(monthlyQuota ? { monthlyQuota } : {}),
      },
      { headers: rlHeaders }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { success: false, error: `Failed to list registry references: ${message}` },
      { status: 500 }
    );
  }
}

/**
 * POST /api/ai-assistant
 * Security-hardened entrypoint for the Component Studio AI Copilot:
 * 1. CSRF + Owner Session or Scoped `cs_live_` Bearer Auth
 * 2. Plan-aware Upstash sliding-window rate limiting (`ai` bucket)
 * 3. Organization monthly AI credit enforcement & `usage_ledger` metering
 * 4. Gemini orchestration + Sucrase TSX verification
 */
export async function POST(req: NextRequest) {
  try {
    const hasBearerKey = Boolean(extractBearerApiKey(req));

    // 1. Enforce Same-Origin & Owner Session check for browser requests
    if (!hasBearerKey) {
      const originCheck = verifySameOriginRequest(req);
      if (!originCheck.valid) {
        return NextResponse.json(
          {
            success: false,
            error:
              originCheck.reason ||
              "Cross-origin request rejected by API Credit Shield.",
          },
          { status: 403 }
        );
      }

      if (!isOwnerRequestAuthenticated(req)) {
        recordBlockedRequest();
        return NextResponse.json(
          {
            success: false,
            requiresOwnerAuth: true,
            error:
              "Owner Session Locked: Please unlock with your Owner Passcode to use Gemini AI credits.",
          },
          { status: 401 }
        );
      }
    }

    // 2. Resolve SaaS organization context (API key or Supabase SSR session)
    const workspaceHint =
      req.headers.get("x-workspace-id")?.trim() ||
      req.nextUrl.searchParams.get("workspaceId")?.trim() ||
      undefined;
    const tenantRes = await resolveAiTenantContext(req, workspaceHint);
    if (!tenantRes.ok) return tenantRes.response;

    let activeTenant = tenantRes.tenant;

    if (
      activeTenant?.authMethod === "session" &&
      activeTenant.role &&
      !hasRequiredRole(activeTenant.role, "editor")
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Requires "editor" role or higher to run AI generation in this organization.',
        },
        { status: 403 }
      );
    }

    // 3. Enforce plan-aware Upstash sliding-window rate limit
    const rateCheck = await checkWorkspaceRateLimit({
      identifier: activeTenant
        ? `org:${activeTenant.organizationId}`
        : `ip:${getClientIp(req)}`,
      bucket: "ai",
      planTier: activeTenant?.planTier ?? "free",
    });

    if (!rateCheck.allowed) {
      recordBlockedRequest();
      return createRateLimitExceededResponse(rateCheck);
    }

    const rlHeaders = buildRateLimitHeaders(rateCheck);

    // 4. Read streaming payload with 12MB cap
    const parsedBody = await readJsonWithLimit<AiAssistantRequestBody>(
      req,
      12 * 1024 * 1024
    );
    if (!parsedBody.ok) {
      return parsedBody.errorResponse;
    }

    // If body overrides workspaceId for a logged-in SSR user, verify membership & RBAC
    const bodyWorkspaceId =
      typeof parsedBody.data.workspaceId === "string" &&
      parsedBody.data.workspaceId.trim().length > 0
        ? parsedBody.data.workspaceId.trim()
        : undefined;

    if (
      bodyWorkspaceId &&
      activeTenant?.authMethod === "session" &&
      activeTenant.snapshot &&
      bodyWorkspaceId !== activeTenant.workspaceId
    ) {
      const overrideWs = activeTenant.snapshot.workspaces.find(
        (ws) => ws.id === bodyWorkspaceId
      );
      if (!overrideWs) {
        return NextResponse.json(
          { success: false, error: "Workspace not found or access denied." },
          { status: 403, headers: rlHeaders }
        );
      }
      const overrideOrg = activeTenant.snapshot.organizations.find(
        (org) => org.id === overrideWs.organizationId
      );
      if (!overrideOrg || !hasRequiredRole(overrideOrg.role, "editor")) {
        return NextResponse.json(
          {
            success: false,
            error:
              'Requires "editor" role or higher to run AI generation in this workspace.',
          },
          { status: 403, headers: rlHeaders }
        );
      }
      activeTenant = {
        ...activeTenant,
        organizationId: overrideOrg.id,
        workspaceId: overrideWs.id,
        planTier: overrideOrg.planTier,
        role: overrideOrg.role,
      };
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const estimatedCost = getAiActionCost(parsedBody.data.model);

    // 5. Enforce monthly usage_ledger credits (or local daily cap in anonymous mode)
    let monthlyQuota: AiMonthlyQuotaSummary | null = null;
    if (activeTenant) {
      const quotaRes = await resolveOrganizationAiQuota(
        activeTenant.supabase,
        activeTenant.organizationId,
        activeTenant.planTier
      );
      if (!quotaRes.ok) {
        return NextResponse.json(
          {
            success: false,
            error: `Unable to verify AI credit quota: ${quotaRes.error}`,
          },
          { status: 503, headers: rlHeaders }
        );
      }
      monthlyQuota = quotaRes.summary;

      if (apiKey && monthlyQuota.remaining < estimatedCost.credits) {
        recordBlockedRequest();
        return createMonthlyQuotaExceededResponse(
          monthlyQuota,
          estimatedCost.credits,
          rlHeaders
        );
      }
    } else if (apiKey) {
      const quotaCheck = checkDailyAiQuota();
      if (!quotaCheck.allowed) {
        return NextResponse.json(
          {
            success: false,
            quotaExceeded: true,
            dailyQuota: getDailyQuotaSummary(),
            error: `Daily AI credit protection cap reached (${quotaCheck.used}/${quotaCheck.limit} requests today). You can increase or reset your daily limit in the Security Shield modal.`,
          },
          { status: 429, headers: rlHeaders }
        );
      }
    }

    // 6. Execute Gemini Copilot pipeline
    const result = await runAiCopilotPipeline(parsedBody.data, apiKey);

    let creditsCharged = 0;
    if (result.source === "gemini-api" && activeTenant) {
      const actualCost = getAiActionCost(result.modelUsed);
      await recordAiUsageDebit(activeTenant.supabase, {
        organizationId: activeTenant.organizationId,
        userId: activeTenant.userId,
        actionType: actualCost.actionType,
        credits: actualCost.credits,
        modelUsed: result.modelUsed,
        tokensIn: result.tokenUsage?.tokensIn ?? null,
        tokensOut: result.tokenUsage?.tokensOut ?? null,
      });
      creditsCharged = actualCost.credits;
      if (monthlyQuota) {
        const nextUsed = monthlyQuota.used + creditsCharged;
        monthlyQuota = {
          ...monthlyQuota,
          used: nextUsed,
          remaining: Math.max(0, monthlyQuota.limit - nextUsed),
        };
      }
    }

    const dailyQuota = monthlyQuota
      ? {
          used: monthlyQuota.used,
          limit: monthlyQuota.limit,
          remaining: monthlyQuota.remaining,
          resetAt: monthlyQuota.resetAt,
        }
      : result.source === "gemini-api"
      ? incrementDailyAiQuota()
      : getDailyQuotaSummary();

    return NextResponse.json(
      {
        success: true,
        dailyQuota,
        ...(monthlyQuota ? { monthlyQuota, creditsCharged } : {}),
        ...result,
      },
      { headers: rlHeaders }
    );
  } catch (err: unknown) {
    console.error("[Gemini AI Assistant API Error]:", err);
    const message = err instanceof Error ? err.message : String(err);
    const isApiKeyError =
      message.includes("API key not valid") ||
      message.includes("API_KEY_INVALID") ||
      message.includes("PERMISSION_DENIED") ||
      message.includes("unauthenticated") ||
      message.includes("401");
    const isQuotaError =
      message.includes("RESOURCE_EXHAUSTED") || message.includes("429");
    const isOverloadError =
      message.includes("UNAVAILABLE") ||
      message.includes("503") ||
      message.includes("high demand");
    const isNotFoundError =
      message.includes("NOT_FOUND") || message.includes("404");

    let userFriendlyError = `AI Assistant Error: ${message}`;
    if (isApiKeyError) {
      userFriendlyError =
        "Invalid or unauthorized Gemini API Key. Please check GEMINI_API_KEY in Settings > Secrets.";
    } else if (isOverloadError) {
      userFriendlyError =
        "Gemini models are currently experiencing high demand (503). Please click Retry in a few seconds.";
    } else if (isQuotaError) {
      userFriendlyError =
        "Gemini API rate limit or quota exceeded (429). Try switching to Gemini 3.1 Flash Lite or retry shortly.";
    } else if (isNotFoundError) {
      userFriendlyError =
        "Selected Gemini model was not found (404). Please try Gemini 4 Hydrogen or Gemini 3.1 Flash Lite.";
    }

    return NextResponse.json(
      {
        success: false,
        error: userFriendlyError,
        isApiKeyError,
      },
      {
        status: isApiKeyError
          ? 401
          : isQuotaError
          ? 429
          : isOverloadError
          ? 503
          : isNotFoundError
          ? 404
          : 500,
      }
    );
  }
}
