import { describe, expect, it } from "bun:test";
import {
  buildRateLimitHeaders,
  checkWorkspaceRateLimit,
  getPlanRateLimitPerMin,
} from "../rate-limiter";

describe("plan-aware rate limiter", () => {
  it("resolves documented per-minute limits by plan tier and bucket", () => {
    expect(getPlanRateLimitPerMin("free", "registry")).toBe(60);
    expect(getPlanRateLimitPerMin("pro", "registry")).toBe(300);
    expect(getPlanRateLimitPerMin("team", "registry")).toBe(1200);
    expect(getPlanRateLimitPerMin("agency", "registry")).toBe(1200);

    expect(getPlanRateLimitPerMin("free", "ai")).toBe(5);
    expect(getPlanRateLimitPerMin("pro", "ai")).toBe(20);
    expect(getPlanRateLimitPerMin("team", "ai")).toBe(60);
  });

  it("enforces sliding-window quotas and returns standard headers", async () => {
    const id = `test-ws-${Date.now()}`;
    const first = await checkWorkspaceRateLimit({
      identifier: id,
      bucket: "ai",
      planTier: "free",
    });
    expect(first.allowed).toBe(true);
    expect(first.limit).toBe(5);
    expect(first.remaining).toBe(4);

    const headers = buildRateLimitHeaders(first);
    expect(headers["X-RateLimit-Limit"]).toBe("5");
    expect(headers["X-RateLimit-Remaining"]).toBe("4");
    expect(headers["Retry-After"]).toBeUndefined();
  });
});
