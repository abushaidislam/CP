import type { SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  isServerSupabaseAuthConfigured,
} from "@/lib/supabase/server";
import {
  extractBearerApiKey,
  verifyScopedApiKeyRequest,
  type ApiKeyScope,
} from "./api-key-auth";
import {
  checkWorkspaceRateLimit,
  createRateLimitExceededResponse,
  type RateLimitBucketName,
  type RateLimitCheckResult,
} from "@/lib/security/rate-limiter";
import {
  hasRequiredRole,
  type OrganizationInvite,
  type OrganizationRole,
  type OrganizationSummary,
  type PlanTier,
  type TenantContextSnapshot,
  type UserProfile,
  type WorkspaceSummary,
} from "./types";

interface RawMembershipRow {
  role: OrganizationRole;
  organizations:
    | {
        id: string;
        name: string;
        slug: string;
        plan_tier: PlanTier;
        custom_domain: string | null;
      }
    | Array<{
        id: string;
        name: string;
        slug: string;
        plan_tier: PlanTier;
        custom_domain: string | null;
      }>
    | null;
}

interface RawWorkspaceRow {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  is_client_portal: boolean;
  portal_public_read: boolean;
  custom_domain: string | null;
  default_branch: string;
}

interface RawInviteRow {
  id: string;
  organization_id: string;
  email: string;
  role: Exclude<OrganizationRole, "owner">;
  status: OrganizationInvite["status"];
  expires_at: string;
  created_at: string;
  organizations?: { name: string } | Array<{ name: string }> | null;
}

export interface AuthenticatedTenantGuardSuccess {
  ok: true;
  supabase: SupabaseClient;
  userId: string;
  email: string | null;
  snapshot: TenantContextSnapshot;
}

export interface AuthenticatedTenantGuardFailure {
  ok: false;
  response: NextResponse;
}

function unwrapRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function emptySnapshot(configured: boolean): TenantContextSnapshot {
  return {
    authenticated: false,
    configured,
    user: null,
    activeOrganization: null,
    activeWorkspace: null,
    organizations: [],
    workspaces: [],
    pendingInvitesForUser: [],
  };
}

/**
 * Loads the current authenticated user's profile, organizations, workspaces,
 * and pending invites using verified JWT claims (`getClaims()`) and RLS-backed queries.
 */
export async function getAuthenticatedTenantContext(): Promise<TenantContextSnapshot> {
  if (!isServerSupabaseAuthConfigured()) {
    return emptySnapshot(false);
  }

  const supabase = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  const claims = claimsData?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  if (claimsError || !userId) {
    return emptySnapshot(true);
  }

  const claimEmail =
    typeof claims?.email === "string" ? claims.email : null;

  let { data: profileRow } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, avatar_url, active_organization_id, active_workspace_id"
    )
    .eq("id", userId)
    .maybeSingle();

  // Bootstrap profile for users created before migration
  if (!profileRow) {
    const { data: authUserData } = await supabase.auth.getUser();
    const authUser = authUserData.user;
    const fallbackName =
      (typeof authUser?.user_metadata?.full_name === "string" &&
        authUser.user_metadata.full_name.trim()) ||
      (claimEmail ? claimEmail.split("@")[0] : "Studio User");

    await supabase.from("profiles").upsert({
      id: userId,
      email: claimEmail || authUser?.email || null,
      full_name: fallbackName,
      avatar_url:
        typeof authUser?.user_metadata?.avatar_url === "string"
          ? authUser.user_metadata.avatar_url
          : null,
    });

    const reloaded = await supabase
      .from("profiles")
      .select(
        "id, email, full_name, avatar_url, active_organization_id, active_workspace_id"
      )
      .eq("id", userId)
      .maybeSingle();
    profileRow = reloaded.data;
  }

  const { data: membershipRows } = await supabase
    .from("memberships")
    .select(
      "role, organizations ( id, name, slug, plan_tier, custom_domain )"
    )
    .eq("user_id", userId);

  let organizations: OrganizationSummary[] = (
    (membershipRows || []) as RawMembershipRow[]
  )
    .map((row) => {
      const org = unwrapRelation(row.organizations);
      if (!org) return null;
      return {
        id: org.id,
        name: org.name,
        slug: org.slug,
        planTier: org.plan_tier,
        role: row.role,
        customDomain: org.custom_domain,
      };
    })
    .filter((item): item is OrganizationSummary => item !== null);

  // If user has no organizations yet, provision a personal studio org
  if (organizations.length === 0) {
    const baseName =
      (profileRow?.full_name && profileRow.full_name.trim()) ||
      (claimEmail ? claimEmail.split("@")[0] : "Personal");
    const slugBase = baseName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const uniqueSlug = `${slugBase || "studio"}-${userId.replace(/-/g, "").slice(0, 6)}`;

    await supabase.rpc("create_organization_workspace", {
      org_name: `${baseName}'s Studio`,
      org_slug: uniqueSlug,
    });

    const [refreshedMemberships, refreshedProfile] = await Promise.all([
      supabase
        .from("memberships")
        .select(
          "role, organizations ( id, name, slug, plan_tier, custom_domain )"
        )
        .eq("user_id", userId),
      supabase
        .from("profiles")
        .select(
          "id, email, full_name, avatar_url, active_organization_id, active_workspace_id"
        )
        .eq("id", userId)
        .maybeSingle(),
    ]);

    if (refreshedProfile.data) {
      profileRow = refreshedProfile.data;
    }

    organizations = (
      (refreshedMemberships.data || []) as RawMembershipRow[]
    )
      .map((row) => {
        const org = unwrapRelation(row.organizations);
        if (!org) return null;
        return {
          id: org.id,
          name: org.name,
          slug: org.slug,
          planTier: org.plan_tier,
          role: row.role,
          customDomain: org.custom_domain,
        };
      })
      .filter((item): item is OrganizationSummary => item !== null);
  }

  const activeOrganization =
    organizations.find((o) => o.id === profileRow?.active_organization_id) ||
    organizations[0] ||
    null;

  let workspaces: WorkspaceSummary[] = [];
  if (activeOrganization) {
    const { data: wsRows } = await supabase
      .from("workspaces")
      .select(
        "id, organization_id, name, slug, is_client_portal, portal_public_read, custom_domain, default_branch"
      )
      .eq("organization_id", activeOrganization.id)
      .order("created_at", { ascending: true });

    workspaces = ((wsRows || []) as RawWorkspaceRow[]).map((ws) => ({
      id: ws.id,
      organizationId: ws.organization_id,
      name: ws.name,
      slug: ws.slug,
      isClientPortal: ws.is_client_portal,
      portalPublicRead: ws.portal_public_read,
      customDomain: ws.custom_domain,
      defaultBranch: ws.default_branch,
    }));
  }

  const activeWorkspace =
    workspaces.find((w) => w.id === profileRow?.active_workspace_id) ||
    workspaces[0] ||
    null;

  let pendingInvitesForUser: OrganizationInvite[] = [];
  if (claimEmail) {
    const { data: inviteRows } = await supabase
      .from("organization_invites")
      .select(
        "id, organization_id, email, role, status, expires_at, created_at, organizations ( name )"
      )
      .eq("status", "pending")
      .ilike("email", claimEmail);

    pendingInvitesForUser = ((inviteRows || []) as RawInviteRow[]).map(
      (inv) => {
        const org = unwrapRelation(inv.organizations);
        return {
          id: inv.id,
          organizationId: inv.organization_id,
          organizationName: org?.name,
          email: inv.email,
          role: inv.role,
          status: inv.status,
          expiresAt: inv.expires_at,
          createdAt: inv.created_at,
        };
      }
    );
  }

  const user: UserProfile = {
    id: userId,
    email: profileRow?.email || claimEmail,
    fullName: profileRow?.full_name || null,
    avatarUrl: profileRow?.avatar_url || null,
    activeOrganizationId: activeOrganization?.id || null,
    activeWorkspaceId: activeWorkspace?.id || null,
  };

  return {
    authenticated: true,
    configured: true,
    user,
    activeOrganization,
    activeWorkspace,
    organizations,
    workspaces,
    pendingInvitesForUser,
  };
}

/**
 * Route-handler guard requiring an authenticated Supabase session.
 */
export async function requireAuthenticatedUser(): Promise<
  AuthenticatedTenantGuardSuccess | AuthenticatedTenantGuardFailure
> {
  if (!isServerSupabaseAuthConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Supabase Auth is not configured." },
        { status: 503 }
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  const snapshot = await getAuthenticatedTenantContext();
  if (!snapshot.authenticated || !snapshot.user) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true,
    supabase,
    userId: snapshot.user.id,
    email: snapshot.user.email,
    snapshot,
  };
}

/**
 * Route-handler guard enforcing explicit tenant membership & RBAC role check.
 */
export async function requireOrganizationAccess(
  organizationId: string,
  requiredRole: OrganizationRole = "viewer"
): Promise<
  | (AuthenticatedTenantGuardSuccess & { role: OrganizationRole })
  | AuthenticatedTenantGuardFailure
> {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult;

  const org = authResult.snapshot.organizations.find(
    (item) => item.id === organizationId
  );

  if (!org) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Organization not found or access denied." },
        { status: 403 }
      ),
    };
  }

  if (!hasRequiredRole(org.role, requiredRole)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          success: false,
          error: `Requires "${requiredRole}" role or higher in this organization.`,
        },
        { status: 403 }
      ),
    };
  }

  return {
    ...authResult,
    role: org.role,
  };
}

/**
 * Route-handler guard resolving a workspace by ID and enforcing org RBAC.
 */
export async function requireWorkspaceAccess(
  workspaceId: string,
  requiredRole: OrganizationRole = "viewer"
): Promise<
  | (AuthenticatedTenantGuardSuccess & {
      organizationId: string;
      workspaceId: string;
      role: OrganizationRole;
    })
  | AuthenticatedTenantGuardFailure
> {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult;

  const { data: wsRow } = await authResult.supabase
    .from("workspaces")
    .select("id, organization_id")
    .eq("id", workspaceId)
    .maybeSingle();

  if (!wsRow) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: "Workspace not found or access denied." },
        { status: 404 }
      ),
    };
  }

  const orgGuard = await requireOrganizationAccess(
    wsRow.organization_id,
    requiredRole
  );
  if (!orgGuard.ok) return orgGuard;

  return {
    ...orgGuard,
    organizationId: wsRow.organization_id,
    workspaceId: wsRow.id,
  };
}

export interface WorkspaceAuthResult {
  ok: true;
  authMethod: "session" | "api_key";
  supabase: SupabaseClient;
  organizationId: string;
  workspaceId: string;
  userId: string;
  actorUserId: string | null;
  planTier: PlanTier;
  rateLimit: RateLimitCheckResult;
}

/**
 * Dual-mode workspace guard accepting either a `Bearer cs_live_...` API key
 * or a Supabase SSR session cookie, plus plan-aware sliding-window rate limiting.
 */
export async function requireWorkspaceAccessOrApiKey(
  req: NextRequest,
  workspaceId: string,
  options: {
    requiredRole?: OrganizationRole;
    requiredScope?: ApiKeyScope;
    rateLimitBucket?: RateLimitBucketName;
  } = {}
): Promise<WorkspaceAuthResult | AuthenticatedTenantGuardFailure> {
  const requiredRole = options.requiredRole ?? "viewer";
  const requiredScope = options.requiredScope ?? "registry:read";
  const bucket = options.rateLimitBucket ?? "registry";

  let authMethod: "session" | "api_key" = "session";
  let supabase: SupabaseClient;
  let organizationId: string;
  let userId: string;
  let actorUserId: string | null = null;
  let planTier: PlanTier = "free";

  if (extractBearerApiKey(req)) {
    const keyResult = await verifyScopedApiKeyRequest(
      req,
      requiredScope,
      workspaceId
    );
    if (!keyResult.ok) return keyResult;

    // Verify workspace exists and belongs to the API key's organization
    const { data: wsRow } = await keyResult.supabase
      .from("workspaces")
      .select("id, organization_id")
      .eq("id", workspaceId)
      .eq("organization_id", keyResult.key.organizationId)
      .maybeSingle();

    if (!wsRow) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: "Workspace not found for this API key." },
          { status: 404 }
        ),
      };
    }

    authMethod = "api_key";
    supabase = keyResult.supabase;
    organizationId = keyResult.key.organizationId;
    userId = keyResult.key.createdBy || keyResult.key.keyId;
    actorUserId = keyResult.key.createdBy ?? null;
    planTier = keyResult.key.planTier;
  } else {
    const sessionGuard = await requireWorkspaceAccess(workspaceId, requiredRole);
    if (!sessionGuard.ok) return sessionGuard;

    const org = sessionGuard.snapshot.organizations.find(
      (o) => o.id === sessionGuard.organizationId
    );
    supabase = sessionGuard.supabase;
    organizationId = sessionGuard.organizationId;
    userId = sessionGuard.userId;
    actorUserId = sessionGuard.userId;
    planTier = org?.planTier ?? "free";
  }

  const rateLimit = await checkWorkspaceRateLimit({
    identifier: `ws:${workspaceId}`,
    bucket,
    planTier,
  });

  if (!rateLimit.allowed) {
    return {
      ok: false,
      response: createRateLimitExceededResponse(rateLimit),
    };
  }

  return {
    ok: true,
    authMethod,
    supabase,
    organizationId,
    workspaceId,
    userId,
    actorUserId,
    planTier,
    rateLimit,
  };
}
