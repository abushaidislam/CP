import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceAccessOrApiKey } from "@/lib/auth/tenant-context";
import { listWorkspaceComponents } from "@/lib/registry/cloud-registry";
import { buildRateLimitHeaders } from "@/lib/security/rate-limiter";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await context.params;
  const guard = await requireWorkspaceAccessOrApiKey(req, workspaceId, {
    requiredRole: "viewer",
    requiredScope: "registry:read",
    rateLimitBucket: "registry",
  });
  if (!guard.ok) return guard.response;

  try {
    const result = await listWorkspaceComponents(guard.supabase, workspaceId);
    return NextResponse.json(
      {
        success: true,
        workspaceId,
        organizationId: guard.organizationId,
        ...result,
      },
      { headers: buildRateLimitHeaders(guard.rateLimit) }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to list workspace components.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: buildRateLimitHeaders(guard.rateLimit) }
    );
  }
}
