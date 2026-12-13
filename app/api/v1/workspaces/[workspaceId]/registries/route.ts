import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceAccess } from "@/lib/auth/tenant-context";
import { listWorkspaceComponents } from "@/lib/registry/cloud-registry";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await context.params;
  const guard = await requireWorkspaceAccess(workspaceId, "viewer");
  if (!guard.ok) return guard.response;

  try {
    const result = await listWorkspaceComponents(guard.supabase, workspaceId);
    return NextResponse.json({
      success: true,
      workspaceId,
      organizationId: guard.organizationId,
      ...result,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to list workspace components.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
