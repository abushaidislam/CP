import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizationAccess } from "@/lib/auth/tenant-context";
import type { OrganizationRole } from "@/lib/auth/types";

const inviteMemberSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum(["admin", "editor", "viewer"]).default("editor"),
});

const updateMemberRoleSchema = z.object({
  membershipId: z.string().uuid(),
  role: z.enum(["owner", "admin", "editor", "viewer"]),
});

interface RawMemberRow {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrganizationRole;
  created_at: string;
}

interface RawProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "viewer");
  if (!guard.ok) return guard.response;

  const { data: memberRows, error: memberErr } = await guard.supabase
    .from("memberships")
    .select("id, organization_id, user_id, role, created_at")
    .eq("organization_id", orgId)
    .order("created_at", { ascending: true });

  if (memberErr) {
    return NextResponse.json(
      { success: false, error: memberErr.message },
      { status: 400 }
    );
  }

  const typedMembers = (memberRows || []) as RawMemberRow[];
  const userIds = typedMembers.map((m) => m.user_id);

  let profileMap = new Map<string, RawProfileRow>();
  if (userIds.length > 0) {
    const { data: profiles } = await guard.supabase
      .from("profiles")
      .select("id, email, full_name, avatar_url")
      .in("id", userIds);

    profileMap = new Map(
      ((profiles || []) as RawProfileRow[]).map((p) => [p.id, p])
    );
  }

  const members = typedMembers.map((m) => {
    const p = profileMap.get(m.user_id);
    return {
      id: m.id,
      organizationId: m.organization_id,
      userId: m.user_id,
      role: m.role,
      email: p?.email ?? null,
      fullName: p?.full_name ?? null,
      avatarUrl: p?.avatar_url ?? null,
      createdAt: m.created_at,
    };
  });

  let invites: Array<{
    id: string;
    organizationId: string;
    email: string;
    role: string;
    status: string;
    expiresAt: string;
    createdAt: string;
  }> = [];

  if (guard.role === "owner" || guard.role === "admin") {
    const { data: inviteRows } = await guard.supabase
      .from("organization_invites")
      .select("id, organization_id, email, role, status, expires_at, created_at")
      .eq("organization_id", orgId)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    invites = (inviteRows || []).map((inv) => ({
      id: inv.id,
      organizationId: inv.organization_id,
      email: inv.email,
      role: inv.role,
      status: inv.status,
      expiresAt: inv.expires_at,
      createdAt: inv.created_at,
    }));
  }

  return NextResponse.json({
    success: true,
    members,
    invites,
    currentUserRole: guard.role,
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

  const parsed = inviteMemberSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Valid email is required.",
      },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();

  // Check if invite already pending
  const { data: existingInvite } = await guard.supabase
    .from("organization_invites")
    .select("id")
    .eq("organization_id", orgId)
    .eq("status", "pending")
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (existingInvite) {
    return NextResponse.json(
      {
        success: false,
        error: `A pending invite already exists for ${normalizedEmail}.`,
      },
      { status: 409 }
    );
  }

  const { data: invite, error } = await guard.supabase
    .from("organization_invites")
    .insert({
      organization_id: orgId,
      email: normalizedEmail,
      role: parsed.data.role,
      invited_by: guard.userId,
    })
    .select("id, organization_id, email, role, status, expires_at, created_at")
    .single();

  if (error || !invite) {
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create invite." },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      invite: {
        id: invite.id,
        organizationId: invite.organization_id,
        email: invite.email,
        role: invite.role,
        status: invite.status,
        expiresAt: invite.expires_at,
        createdAt: invite.created_at,
      },
    },
    { status: 201 }
  );
}

export async function PATCH(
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

  const parsed = updateMemberRoleSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid role update.",
      },
      { status: 400 }
    );
  }

  const { data: targetMember } = await guard.supabase
    .from("memberships")
    .select("id, user_id, role")
    .eq("id", parsed.data.membershipId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (!targetMember) {
    return NextResponse.json(
      { success: false, error: "Member not found." },
      { status: 404 }
    );
  }

  // Only owners can promote to owner or modify an existing owner
  if (
    (targetMember.role === "owner" || parsed.data.role === "owner") &&
    guard.role !== "owner"
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Only an organization owner can transfer or modify owner roles.",
      },
      { status: 403 }
    );
  }

  // Prevent demoting the last owner
  if (targetMember.role === "owner" && parsed.data.role !== "owner") {
    const { count } = await guard.supabase
      .from("memberships")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .eq("role", "owner");

    if ((count ?? 0) <= 1) {
      return NextResponse.json(
        {
          success: false,
          error: "Organization must retain at least one owner.",
        },
        { status: 400 }
      );
    }
  }

  const { error: updateErr } = await guard.supabase
    .from("memberships")
    .update({ role: parsed.data.role })
    .eq("id", targetMember.id)
    .eq("organization_id", orgId);

  if (updateErr) {
    return NextResponse.json(
      { success: false, error: updateErr.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ orgId: string }> }
) {
  const { orgId } = await context.params;
  const guard = await requireOrganizationAccess(orgId, "admin");
  if (!guard.ok) return guard.response;

  const inviteId = req.nextUrl.searchParams.get("inviteId");
  const membershipId = req.nextUrl.searchParams.get("membershipId");

  if (inviteId) {
    const { error } = await guard.supabase
      .from("organization_invites")
      .update({ status: "revoked" })
      .eq("id", inviteId)
      .eq("organization_id", orgId);

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: true });
  }

  if (membershipId) {
    const { data: targetMember } = await guard.supabase
      .from("memberships")
      .select("id, user_id, role")
      .eq("id", membershipId)
      .eq("organization_id", orgId)
      .maybeSingle();

    if (!targetMember) {
      return NextResponse.json(
        { success: false, error: "Member not found." },
        { status: 404 }
      );
    }

    if (targetMember.role === "owner") {
      if (guard.role !== "owner") {
        return NextResponse.json(
          { success: false, error: "Only an owner can remove an owner." },
          { status: 403 }
        );
      }
      const { count } = await guard.supabase
        .from("memberships")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("role", "owner");

      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          {
            success: false,
            error: "Cannot remove the last owner from an organization.",
          },
          { status: 400 }
        );
      }
    }

    const { error } = await guard.supabase
      .from("memberships")
      .delete()
      .eq("id", membershipId)
      .eq("organization_id", orgId);

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: true });
  }

  return NextResponse.json(
    { success: false, error: "Provide inviteId or membershipId." },
    { status: 400 }
  );
}
