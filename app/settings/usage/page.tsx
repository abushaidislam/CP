"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { UsageLedgerEventSummary } from "@/app/api/v1/orgs/[orgId]/usage/route";
import { AiUsageCard } from "@/components/account/ai-usage-card";
import { SettingsPageHeader } from "@/components/settings/settings-shell";
import { useSettingsTenant } from "@/components/settings/tenant-session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AiMonthlyQuotaSummary } from "@/lib/security/ai-quota";
import { Loader2, RefreshCw } from "lucide-react";

const ACTION_LABELS: Record<string, string> = {
  ai_gen_lite: "Flash Lite synthesis",
  ai_gen_flash: "Hydrogen component generation",
  ai_gen_argon: "Argon deep reasoning",
  video_transcode: "Video reference transcode",
  drift_check: "PR drift inspection",
};

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SettingsUsagePage() {
  const { snapshot } = useSettingsTenant();
  const activeOrg = snapshot.activeOrganization;

  const [usageQuota, setUsageQuota] = useState<AiMonthlyQuotaSummary | null>(
    null
  );
  const [usageRateLimits, setUsageRateLimits] = useState<{
    aiPerMin: number;
    mcpPerMin: number;
    registryPerMin: number;
  } | null>(null);
  const [usageEvents, setUsageEvents] = useState<UsageLedgerEventSummary[]>([]);
  const [usageLoading, setUsageLoading] = useState(false);

  const loadUsage = useCallback(async (orgId: string) => {
    setUsageLoading(true);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/usage`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setUsageQuota(data.quota ?? null);
        setUsageRateLimits(data.rateLimits ?? null);
        setUsageEvents(
          Array.isArray(data.recentEvents) ? data.recentEvents : []
        );
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setUsageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeOrg?.id) return;
    loadUsage(activeOrg.id);
    const onFocus = () => loadUsage(activeOrg.id);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [activeOrg?.id, loadUsage]);

  return (
    <>
      <SettingsPageHeader
        title="Usage & Credits"
        description={`Monitor monthly AI credit consumption, plan rate limits, and activity for ${activeOrg?.name || "your organization"}.`}
        actions={
          activeOrg ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={usageLoading}
              onClick={() => loadUsage(activeOrg.id)}
              className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
            >
              {usageLoading ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="size-3.5" aria-hidden="true" />
              )}
              <span>Refresh</span>
            </Button>
          ) : null
        }
      />

      {/* Monthly Quota Meter */}
      <Card className="shadow-none">
        <CardContent>
          <AiUsageCard
            quota={usageQuota}
            rateLimits={usageRateLimits}
            recentEvents={usageEvents}
            isLoading={usageLoading}
            onRefresh={activeOrg ? () => loadUsage(activeOrg.id) : undefined}
          />
        </CardContent>
      </Card>

      {/* Rate Limits Breakdown */}
      {usageRateLimits && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="py-4 shadow-none">
            <CardHeader className="pb-1">
              <CardDescription className="font-mono text-[10px] uppercase tracking-wider">
                AI Generation Limit
              </CardDescription>
              <CardTitle className="font-sans text-xl tabular-nums">
                {usageRateLimits.aiPerMin} req/min
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="py-4 shadow-none">
            <CardHeader className="pb-1">
              <CardDescription className="font-mono text-[10px] uppercase tracking-wider">
                MCP Tools Limit
              </CardDescription>
              <CardTitle className="font-sans text-xl tabular-nums">
                {usageRateLimits.mcpPerMin} req/min
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="py-4 shadow-none">
            <CardHeader className="pb-1">
              <CardDescription className="font-mono text-[10px] uppercase tracking-wider">
                Registry API Limit
              </CardDescription>
              <CardTitle className="font-sans text-xl tabular-nums">
                {usageRateLimits.registryPerMin} req/min
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      {/* Full Usage Ledger Table */}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="font-sans text-base">
            Recent Usage Ledger
          </CardTitle>
          <CardDescription className="font-sans text-xs">
            Latest metered AI generations, transcoding jobs, and credit grants.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usageEvents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center font-sans text-xs text-muted-foreground">
              No usage events recorded in this billing cycle yet.
            </div>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-sans text-xs">Action</TableHead>
                    <TableHead className="font-sans text-xs">Model</TableHead>
                    <TableHead className="font-sans text-xs text-right">
                      Tokens
                    </TableHead>
                    <TableHead className="font-sans text-xs text-right">
                      Credits
                    </TableHead>
                    <TableHead className="font-sans text-xs text-right">
                      Timestamp
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usageEvents.map((ev) => {
                    const totalTokens =
                      (ev.tokensIn ?? 0) + (ev.tokensOut ?? 0);
                    const isGrant = ev.creditsDelta > 0;
                    return (
                      <TableRow key={ev.id}>
                        <TableCell className="font-sans text-xs font-medium">
                          {ACTION_LABELS[ev.actionType] || ev.actionType}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {ev.modelUsed || "—"}
                        </TableCell>
                        <TableCell className="font-sans text-xs text-right tabular-nums text-muted-foreground">
                          {totalTokens > 0 ? totalTokens.toLocaleString() : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant={isGrant ? "success" : "outline"}
                            className="tabular-nums text-[11px]"
                          >
                            {isGrant ? `+${ev.creditsDelta}` : ev.creditsDelta}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-sans text-xs text-right text-muted-foreground whitespace-nowrap">
                          {formatDate(ev.createdAt)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
