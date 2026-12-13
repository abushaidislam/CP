import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceAccess } from "@/lib/auth/tenant-context";
import { getCloudComponentDetails } from "@/lib/registry/cloud-registry";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string; slug: string }> }
) {
  const { workspaceId, slug } = await context.params;
  const guard = await requireWorkspaceAccess(workspaceId, "viewer");
  if (!guard.ok) return guard.response;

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
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, ...detail });
  } catch (err) {
    const status =
      err instanceof Error && err.message.includes("not configured") ? 503 : 500;
    const message =
      err instanceof Error ? err.message : "Failed to load cloud component.";
    return NextResponse.json(
      { success: false, error: message },
      { status }
    );
  }
}
