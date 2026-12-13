import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAuthenticatedTenantContext,
  requireOrganizationAccess,
} from "@/lib/auth/tenant-context";
import { toTenantSlug } from "@/lib/auth/types";

const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(40).optional(),
  isClientPortal: z.boolean().optional(),
  portalPublicRead: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "viewer");
  if (!guard.ok) return guard.response;

  const { data, error } = await guard.supabase
    .from("workspaces")
    .select(
      "id, organization_id, name, slug, is_client_portal, portal_public_read, custom_domain, default_branch, created_at"
    )
    .eq("organization_id", orgId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    workspaces: (data || []).map((ws) => ({
      id: ws.id,
      organizationId: ws.organization_id,
      name: ws.name,
      slug: ws.slug,
      isClientPortal: ws.is_client_portal,
      portalPublicRead: ws.portal_public_read,
      customDomain: ws.custom_domain,
      defaultBranch: ws.default_branch,
    })),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "admin");
  if (!guard.ok) return guard.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = createWorkspaceSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid workspace fields.",
      },
      { status: 400 }
    );
  }

  const slug = toTenantSlug(parsed.data.slug || parsed.data.name);
  if (slug.length < 2) {
    return NextResponse.json(
      {
        success: false,
        error: "Workspace slug must have at least 2 alphanumeric characters.",
      },
      { status: 400 }
    );
  }

  const { data: createdWs, error: insertErr } = await guard.supabase
    .from("workspaces")
    .insert({
      organization_id: orgId,
      name: parsed.data.name,
      slug,
      is_client_portal: parsed.data.isClientPortal ?? false,
      portal_public_read: parsed.data.portalPublicRead ?? false,
    })
    .select(
      "id, organization_id, name, slug, is_client_portal, portal_public_read, custom_domain, default_branch"
    )
    .single();

  if (insertErr || !createdWs) {
    const isDuplicate =
      insertErr?.code === "23505" ||
      insertErr?.message?.toLowerCase().includes("duplicate");
    return NextResponse.json(
      {
        success: false,
        error: isDuplicate
          ? `Workspace slug "${slug}" already exists in this organization.`
          : insertErr?.message || "Failed to create workspace.",
      },
      { status: isDuplicate ? 409 : 400 }
    );
  }

  const org = guard.snapshot.organizations.find((o) => o.id === orgId);
  const namespace = `@${org?.slug || "org"}-${slug}`;
  await guard.supabase.from("registries").insert({
    workspace_id: createdWs.id,
    organization_id: orgId,
    namespace,
    visibility: parsed.data.isClientPortal ? "portal_shared" : "private",
  });

  await guard.supabase
    .from("profiles")
    .update({
      active_organization_id: orgId,
      active_workspace_id: createdWs.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", guard.userId);

  const snapshot = await getAuthenticatedTenantContext();
  return NextResponse.json(
    { success: true, ...snapshot },
    { status: 201 }
  );
}
