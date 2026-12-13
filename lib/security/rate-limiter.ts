import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { PlanTier } from "@/lib/auth/types";

export type RateLimitBucketName = "registry" | "mcp" | "ai";

export interface RateLimitCheckResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  source: "upstash" | "memory";
}

const PLAN_LIMITS_PER_MIN: Record<
  PlanTier,
  Record<RateLimitBucketName, number>
> = {
  free: { registry: 60, mcp: 60, ai: 5 },
  pro: { registry: 300, mcp: 300, ai: 20 },
  team: { registry: 1200, mcp: 1200, ai: 60 },
  agency: { registry: 1200, mcp: 1200, ai: 60 },
};

const globalForLimiter = globalThis as unknown as {
  __cpUpstashRedis?: Redis | null;
  __cpRatelimiters?: Map<string, Ratelimit>;
  __cpMemoryWindows?: Map<string, number[]>;
};

function resolveUpstashRedis(): Redis | null {
  if (globalForLimiter.__cpUpstashRedis !== undefined) {
    return globalForLimiter.__cpUpstashRedis;
  }
  const url =
    process.env.KV_REST_API_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token =
    process.env.KV_REST_API_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    globalForLimiter.__cpUpstashRedis = null;
    return null;
  }

  try {
    globalForLimiter.__cpUpstashRedis = new Redis({ url, token });
  } catch {
    globalForLimiter.__cpUpstashRedis = null;
  }
  return globalForLimiter.__cpUpstashRedis;
}

function getOrCreateRatelimiter(
  redis: Redis,
  bucket: RateLimitBucketName,
  limitPerMin: number
): Ratelimit {
  if (!globalForLimiter.__cpRatelimiters) {
    globalForLimiter.__cpRatelimiters = new Map();
  }
  const cacheKey = `${bucket}:${limitPerMin}`;
  const existing = globalForLimiter.__cpRatelimiters.get(cacheKey);
  if (existing) return existing;

  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limitPerMin, "1 m"),
    prefix: `cp:rl:${bucket}`,
  });
  globalForLimiter.__cpRatelimiters.set(cacheKey, limiter);
  return limiter;
}

function checkInMemoryRateLimit(
  key: string,
  limitPerMin: number
): RateLimitCheckResult {
  if (!globalForLimiter.__cpMemoryWindows) {
    globalForLimiter.__cpMemoryWindows = new Map();
  }
  const now = Date.now();
  const cutoff = now - 60_000;
  const timestamps = (globalForLimiter.__cpMemoryWindows.get(key) || []).filter(
    (t) => t > cutoff
  );

  if (timestamps.length >= limitPerMin) {
    const oldest = timestamps[0] || now;
    globalForLimiter.__cpMemoryWindows.set(key, timestamps);
    return {
      allowed: false,
      limit: limitPerMin,
      remaining: 0,
      resetAtMs: oldest + 60_000,
      source: "memory",
    };
  }

  timestamps.push(now);
  globalForLimiter.__cpMemoryWindows.set(key, timestamps);
  return {
    allowed: true,
    limit: limitPerMin,
    remaining: Math.max(0, limitPerMin - timestamps.length),
    resetAtMs: now + 60_000,
    source: "memory",
  };
}

/**
 * Returns the per-minute sliding-window limit for a plan tier and bucket.
 */
export function getPlanRateLimitPerMin(
  planTier: PlanTier = "free",
  bucket: RateLimitBucketName = "registry"
): number {
  return PLAN_LIMITS_PER_MIN[planTier]?.[bucket] ?? 60;
}

/**
 * Enforces plan-aware sliding-window rate limiting via Upstash Redis (with in-memory fallback).
 */
export async function checkWorkspaceRateLimit(params: {
  identifier: string;
  bucket: RateLimitBucketName;
  planTier?: PlanTier;
}): Promise<RateLimitCheckResult> {
  const limitPerMin = getPlanRateLimitPerMin(
    params.planTier ?? "free",
    params.bucket
  );
  const key = `${params.bucket}:${params.identifier}`;
  const redis = resolveUpstashRedis();

  if (!redis) {
    return checkInMemoryRateLimit(key, limitPerMin);
  }

  try {
    const limiter = getOrCreateRatelimiter(redis, params.bucket, limitPerMin);
    const res = await limiter.limit(key);
    return {
      allowed: res.success,
      limit: res.limit,
      remaining: res.remaining,
      resetAtMs: res.reset,
      source: "upstash",
    };
  } catch {
    return checkInMemoryRateLimit(key, limitPerMin);
  }
}

/**
 * Builds standard rate-limit response headers.
 */
export function buildRateLimitHeaders(
  result: RateLimitCheckResult
): Record<string, string> {
  const retryAfterSec = Math.max(
    1,
    Math.ceil((result.resetAtMs - Date.now()) / 1000)
  );
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAtMs / 1000)),
    ...(result.allowed ? {} : { "Retry-After": String(retryAfterSec) }),
  };
}

/**
 * Returns a standardized 429 response when a rate limit is exceeded.
 */
export function createRateLimitExceededResponse(
  result: RateLimitCheckResult
): NextResponse {
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((result.resetAtMs - Date.now()) / 1000)
  );
  return NextResponse.json(
    {
      success: false,
      rateLimited: true,
      retryAfterSeconds,
      error: `Rate limit exceeded (${result.limit} requests/min). Please retry in ${retryAfterSeconds}s.`,
      limit: result.limit,
      remaining: 0,
    },
    {
      status: 429,
      headers: buildRateLimitHeaders(result),
    }
  );
}

/**
 * Records an entry in usage_ledger for metered actions (best-effort).
 */
export async function recordUsageLedgerEntry(
  supabase: SupabaseClient,
  entry: {
    organizationId: string;
    userId?: string | null;
    actionType:
      | "ai_gen_lite"
      | "ai_gen_flash"
      | "ai_gen_argon"
      | "video_transcode"
      | "drift_check";
    creditsDelta: number;
    modelUsed?: string;
    tokensIn?: number;
    tokensOut?: number;
  }
): Promise<void> {
  try {
    await supabase.from("usage_ledger").insert({
      organization_id: entry.organizationId,
      user_id: entry.userId ?? null,
      action_type: entry.actionType,
      credits_delta: entry.creditsDelta,
      model_used: entry.modelUsed ?? null,
      tokens_in: entry.tokensIn ?? null,
      tokens_out: entry.tokensOut ?? null,
    });
  } catch {
    // Non-blocking telemetry insert
  }
}
