import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceAccessOrApiKey } from "@/lib/auth/tenant-context";
import { getCloudComponentDetails } from "@/lib/registry/cloud-registry";
import { buildRateLimitHeaders } from "@/lib/security/rate-limiter";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string; slug: string }> }
) {
  const { workspaceId, slug } = await context.params;
  const guard = await requireWorkspaceAccessOrApiKey(req, workspaceId, {
    requiredRole: "viewer",
    requiredScope: "registry:read",
    rateLimitBucket: "registry",
  });
  if (!guard.ok) return guard.response;

  const rlHeaders = buildRateLimitHeaders(guard.rateLimit);
  const version = req.nextUrl.searchParams.get("version") || undefined;

  try {
    const detail = await getCloudComponentDetails(
      guard.supabase,
      workspaceId,
      slug,
      version
    );

    if (!detail) {
      return NextResponse.json(
        { success: false, error: `Component "${slug}" not found in workspace.` },
        { status: 404, headers: rlHeaders }
      );
    }

    return NextResponse.json(
      { success: true, ...detail },
      { headers: rlHeaders }
    );
  } catch (err) {
    const status =
      err instanceof Error && err.message.includes("not configured") ? 503 : 500;
    const message =
      err instanceof Error ? err.message : "Failed to load cloud component.";
    return NextResponse.json(
      { success: false, error: message },
      { status, headers: rlHeaders }
    );
  }
}
