import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAuthenticatedTenantContext,
  requireAuthenticatedUser,
} from "@/lib/auth/tenant-context";

const patchAccountSchema = z.object({
  fullName: z.string().trim().min(1).max(80).optional(),
  activeOrganizationId: z.string().uuid().optional(),
  activeWorkspaceId: z.string().uuid().optional(),
  acceptInviteId: z.string().uuid().optional(),
});

export async function GET() {
  try {
    const snapshot = await getAuthenticatedTenantContext();
    return NextResponse.json({ success: true, ...snapshot });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load account context.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = patchAccountSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid request fields.",
      },
      { status: 400 }
    );
  }

  const { fullName, activeOrganizationId, activeWorkspaceId, acceptInviteId } =
    parsed.data;

  try {
    if (acceptInviteId) {
      const { error: inviteError } = await auth.supabase.rpc(
        "accept_organization_invite",
        { invite_id: acceptInviteId }
      );
      if (inviteError) {
        return NextResponse.json(
          { success: false, error: inviteError.message },
          { status: 400 }
        );
      }
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (fullName !== undefined) {
      updates.full_name = fullName;
    }

    if (activeOrganizationId) {
      const isMember = auth.snapshot.organizations.some(
        (org) => org.id === activeOrganizationId
      );
      if (!isMember) {
        return NextResponse.json(
          { success: false, error: "You do not belong to that organization." },
          { status: 403 }
        );
      }
      updates.active_organization_id = activeOrganizationId;

      if (!activeWorkspaceId) {
        const { data: firstWs } = await auth.supabase
          .from("workspaces")
          .select("id")
          .eq("organization_id", activeOrganizationId)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();
        updates.active_workspace_id = firstWs?.id ?? null;
      }
    }

    if (activeWorkspaceId) {
      const targetOrgId =
        activeOrganizationId || auth.snapshot.activeOrganization?.id;
      const { data: wsRow } = await auth.supabase
        .from("workspaces")
        .select("id, organization_id")
        .eq("id", activeWorkspaceId)
        .maybeSingle();

      if (!wsRow || (targetOrgId && wsRow.organization_id !== targetOrgId)) {
        return NextResponse.json(
          {
            success: false,
            error: "Workspace not found in the active organization.",
          },
          { status: 404 }
        );
      }

      updates.active_organization_id = wsRow.organization_id;
      updates.active_workspace_id = wsRow.id;
    }

    if (Object.keys(updates).length > 1) {
      const { error: updateErr } = await auth.supabase
        .from("profiles")
        .update(updates)
        .eq("id", auth.userId);

      if (updateErr) {
        return NextResponse.json(
          { success: false, error: updateErr.message },
          { status: 400 }
        );
      }
    }

    const updatedSnapshot = await getAuthenticatedTenantContext();
    return NextResponse.json({ success: true, ...updatedSnapshot });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update account.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
