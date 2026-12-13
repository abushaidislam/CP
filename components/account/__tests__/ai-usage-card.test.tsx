import { describe, expect, it } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AiUsageCard } from "../ai-usage-card";

describe("AiUsageCard", () => {
  it("renders loading and empty organization states cleanly", () => {
    const loadingHtml = renderToStaticMarkup(
      <AiUsageCard quota={null} isLoading={true} />
    );
    expect(loadingHtml).toContain("Loading monthly credit balance");

    const emptyHtml = renderToStaticMarkup(
      <AiUsageCard quota={null} isLoading={false} />
    );
    expect(emptyHtml).toContain(
      "Usage metrics will appear once an organization is active."
    );
  });

  it("renders monthly quota progress bar, rate limits, and recent ledger events", () => {
    const html = renderToStaticMarkup(
      <AiUsageCard
        quota={{
          organizationId: "org-1",
          planTier: "pro",
          baseAllowance: 100,
          bonusCredits: 0,
          used: 23,
          limit: 100,
          remaining: 77,
          monthStart: "2026-12-01T00:00:00.000Z",
          resetAt: "2027-01-01T00:00:00.000Z",
        }}
        rateLimits={{
          aiPerMin: 20,
          mcpPerMin: 300,
          registryPerMin: 300,
        }}
        recentEvents={[
          {
            id: "ev-1",
            actionType: "ai_gen_flash",
            creditsDelta: -3,
            modelUsed: "gemini-4-hydrogen",
            tokensIn: 1200,
            tokensOut: 500,
            createdAt: "2026-12-13T10:00:00.000Z",
          },
          {
            id: "ev-2",
            actionType: "ai_gen_lite",
            creditsDelta: 20,
            modelUsed: null,
            tokensIn: null,
            tokensOut: null,
            createdAt: "2026-12-12T10:00:00.000Z",
          },
        ]}
        onRefresh={() => {}}
      />
    );

    expect(html).toContain("AI Credits &amp; Usage");
    expect(html).toContain("Resets Jan 1");
    expect(html).toContain("pro");
    expect(html).toContain("20 req/min");
    expect(html).toContain("77");
    expect(html).toContain("of 100 credits left");
    expect(html).toContain("23 used (23%)");
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('style="width:23%"');
    expect(html).toContain("300 MCP · 300 Registry req/min");
    expect(html).toContain("Hydrogen component generation");
    expect(html).toContain("1.7k tokens");
    expect(html).toContain("-3");
    expect(html).toContain("+20");
  });

  it("highlights near-limit and exhausted quota states cleanly", () => {
    const warningHtml = renderToStaticMarkup(
      <AiUsageCard
        quota={{
          organizationId: "org-1",
          planTier: "free",
          baseAllowance: 10,
          bonusCredits: 0,
          used: 8,
          limit: 10,
          remaining: 2,
          monthStart: "2026-12-01T00:00:00.000Z",
          resetAt: "2027-01-01T00:00:00.000Z",
        }}
      />
    );
    expect(warningHtml).toContain("bg-amber-500");

    const exhaustedHtml = renderToStaticMarkup(
      <AiUsageCard
        quota={{
          organizationId: "org-1",
          planTier: "free",
          baseAllowance: 10,
          bonusCredits: 0,
          used: 10,
          limit: 10,
          remaining: 0,
          monthStart: "2026-12-01T00:00:00.000Z",
          resetAt: "2027-01-01T00:00:00.000Z",
        }}
      />
    );
    expect(exhaustedHtml).toContain("bg-destructive");
    expect(exhaustedHtml).toContain("10 used (100%)");
  });
});
