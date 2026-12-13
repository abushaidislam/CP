"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { UsageLedgerEventSummary } from "@/app/api/v1/orgs/[orgId]/usage/route";
import type { AiMonthlyQuotaSummary } from "@/lib/security/ai-quota";
import { cn } from "@/lib/utils";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";

export interface AiUsageCardProps {
  quota: AiMonthlyQuotaSummary | null;
  rateLimits?: {
    aiPerMin: number;
    mcpPerMin: number;
    registryPerMin: number;
  } | null;
  recentEvents?: UsageLedgerEventSummary[];
  isLoading?: boolean;
  onRefresh?: () => void;
}

const ACTION_LABELS: Record<string, string> = {
  ai_gen_lite: "Flash Lite synthesis",
  ai_gen_flash: "Hydrogen component generation",
  ai_gen_argon: "Argon deep reasoning",
  video_transcode: "Video reference transcode",
  drift_check: "PR drift inspection",
};

function formatResetDate(iso?: string): string {
  if (!iso) return "Resets next month";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Resets next month";
  return `Resets ${parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })}`;
}

function formatTokenCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return String(count);
}

function formatEventDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/**
 * Minimal Notion/Vercel-inspired monthly AI credit meter and usage ledger card.
 */
export function AiUsageCard({
  quota,
  rateLimits,
  recentEvents = [],
  isLoading = false,
  onRefresh,
}: AiUsageCardProps) {
  const limit = quota?.limit ?? 0;
  const used = quota?.used ?? 0;
  const remaining = quota?.remaining ?? 0;
  const percentUsed =
    limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  const isExhausted = Boolean(quota && remaining === 0);
  const isNearLimit = Boolean(quota && !isExhausted && percentUsed >= 80);

  return (
    <section
      aria-label="AI credits and monthly usage"
      className="flex flex-col gap-2.5 font-sans"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider font-medium text-muted-foreground">
            AI Credits &amp; Usage
          </span>
          {quota && (
            <span className="font-sans text-[11px] text-muted-foreground">
              {formatResetDate(quota.resetAt)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {quota && (
            <Badge
              variant={
                isExhausted
                  ? "destructive"
                  : isNearLimit
                    ? "warning"
                    : "secondary"
              }
              className="capitalize text-[11px]"
            >
              {quota.planTier}
              {rateLimits ? ` · ${rateLimits.aiPerMin} req/min` : ""}
            </Badge>
          )}
          {onRefresh && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={isLoading}
              onClick={onRefresh}
              aria-label="Refresh AI usage"
              className="size-6 rounded-md text-muted-foreground hover:text-foreground"
            >
              {isLoading ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="size-3.5" aria-hidden="true" />
              )}
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-background p-4 flex flex-col gap-3">
        {isLoading && !quota ? (
          <div className="flex items-center gap-2 py-2 font-sans text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            <span>Loading monthly credit balance...</span>
          </div>
        ) : !quota ? (
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Usage metrics will appear once an organization is active.</span>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-1.5">
                <span className="font-sans text-lg font-semibold tracking-tight tabular-nums text-foreground">
                  {remaining}
                </span>
                <span className="font-sans text-xs text-muted-foreground tabular-nums">
                  of {limit} credits left
                </span>
              </div>

              <span
                className={cn(
                  "font-sans text-xs font-medium tabular-nums",
                  isExhausted
                    ? "text-destructive"
                    : isNearLimit
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground"
                )}
              >
                {used} used ({percentUsed}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Monthly AI credit utilization"
              aria-valuemin={0}
              aria-valuemax={limit}
              aria-valuenow={Math.min(used, limit)}
              className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  isExhausted
                    ? "bg-destructive"
                    : isNearLimit
                      ? "bg-amber-500"
                      : "bg-foreground"
                )}
                style={{ width: `${percentUsed}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span className="font-sans">
                Flash Lite 1 · Hydrogen 3 · Argon 10 credits
              </span>
              {quota.bonusCredits > 0 ? (
                <span className="font-sans tabular-nums">
                  Includes +{quota.bonusCredits} bonus credits
                </span>
              ) : rateLimits ? (
                <span className="font-sans tabular-nums">
                  {rateLimits.mcpPerMin} MCP · {rateLimits.registryPerMin} Registry req/min
                </span>
              ) : null}
            </div>

            {recentEvents.length > 0 ? (
              <div className="mt-1 divide-y divide-border border-t border-border pt-2">
                {recentEvents.slice(0, 4).map((ev) => {
                  const isCreditGrant = ev.creditsDelta > 0;
                  const totalTokens =
                    (ev.tokensIn ?? 0) + (ev.tokensOut ?? 0);
                  return (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-3 py-1.5 first:pt-1 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-sans text-xs font-medium text-foreground">
                          {ACTION_LABELS[ev.actionType] || ev.actionType}
                        </p>
                        <p className="truncate font-sans text-[11px] text-muted-foreground tabular-nums">
                          {formatEventDate(ev.createdAt)}
                          {totalTokens > 0
                            ? ` · ${formatTokenCount(totalTokens)} tokens`
                            : ""}
                        </p>
                      </div>
                      <Badge
                        variant={isCreditGrant ? "success" : "outline"}
                        className="shrink-0 tabular-nums text-[11px]"
                      >
                        {isCreditGrant
                          ? `+${ev.creditsDelta}`
                          : ev.creditsDelta}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="border-t border-border pt-2.5 font-sans text-[11px] text-muted-foreground">
                No AI credits consumed in this billing cycle yet.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
