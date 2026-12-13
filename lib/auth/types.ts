export type OrganizationRole = "owner" | "admin" | "editor" | "viewer";
export type PlanTier = "free" | "pro" | "team" | "agency";
export type InviteStatus = "pending" | "accepted" | "revoked" | "expired";

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  activeOrganizationId: string | null;
  activeWorkspaceId: string | null;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  planTier: PlanTier;
  role: OrganizationRole;
  customDomain: string | null;
}

export interface WorkspaceSummary {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  isClientPortal: boolean;
  portalPublicRead: boolean;
  customDomain: string | null;
  defaultBranch: string;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  role: OrganizationRole;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface OrganizationInvite {
  id: string;
  organizationId: string;
  organizationName?: string;
  email: string;
  role: Exclude<OrganizationRole, "owner">;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

export interface TenantContextSnapshot {
  authenticated: boolean;
  configured: boolean;
  user: UserProfile | null;
  activeOrganization: OrganizationSummary | null;
  activeWorkspace: WorkspaceSummary | null;
  organizations: OrganizationSummary[];
  workspaces: WorkspaceSummary[];
  pendingInvitesForUser: OrganizationInvite[];
}

const ROLE_WEIGHT: Record<OrganizationRole, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
  owner: 4,
};

/**
 * Checks whether a user's organization role satisfies the required minimum role.
 */
export function hasRequiredRole(
  actualRole: OrganizationRole | null | undefined,
  requiredRole: OrganizationRole
): boolean {
  if (!actualRole) return false;
  return ROLE_WEIGHT[actualRole] >= ROLE_WEIGHT[requiredRole];
}

/**
 * Sanitizes an organization or workspace slug into lowercase kebab-case.
 */
export function toTenantSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
