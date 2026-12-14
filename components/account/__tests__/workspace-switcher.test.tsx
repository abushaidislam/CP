import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import type { TenantContextSnapshot } from "@/lib/auth/types";

mock.module("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

mock.module("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
}));

const { WorkspaceSwitcher } = await import("../workspace-switcher");

describe("WorkspaceSwitcher", () => {
  it("renders minimal Personal Sandbox Sign in trigger when signed out", () => {
    const html = renderToString(
      <WorkspaceSwitcher
        snapshot={{
          authenticated: false,
          configured: true,
          user: null,
          activeOrganization: null,
          activeWorkspace: null,
          organizations: [],
          workspaces: [],
          pendingInvitesForUser: [],
        }}
        onOpenAuth={() => {}}
        onSwitchOrganization={() => {}}
        onSwitchWorkspace={() => {}}
        onAcceptInvite={() => {}}
        onSignOut={() => {}}
      />
    );

    expect(html).toContain("Personal Sandbox");
    expect(html).toContain("Sign in");
  });

  it("renders active organization, workspace, pending invites, and portal settings links when signed in", () => {
    const snapshot: TenantContextSnapshot = {
      authenticated: true,
      configured: true,
      user: {
        id: "user-1",
        email: "alex@acme.dev",
        fullName: "Alex Rivera",
        avatarUrl: null,
        activeOrganizationId: "org-1",
        activeWorkspaceId: "ws-1",
      },
      activeOrganization: {
        id: "org-1",
        name: "Acme Studio",
        slug: "acme",
        planTier: "free",
        role: "owner",
        customDomain: null,
      },
      activeWorkspace: {
        id: "ws-1",
        organizationId: "org-1",
        name: "Design System",
        slug: "design-system",
        isClientPortal: false,
        portalPublicRead: false,
        customDomain: null,
        defaultBranch: "main",
      },
      organizations: [
        {
          id: "org-1",
          name: "Acme Studio",
          slug: "acme",
          planTier: "free",
          role: "owner",
          customDomain: null,
        },
      ],
      workspaces: [
        {
          id: "ws-1",
          organizationId: "org-1",
          name: "Design System",
          slug: "design-system",
          isClientPortal: false,
          portalPublicRead: false,
          customDomain: null,
          defaultBranch: "main",
        },
      ],
      pendingInvitesForUser: [
        {
          id: "inv-1",
          organizationId: "org-2",
          organizationName: "Beta Agency",
          email: "alex@acme.dev",
          role: "editor",
          status: "pending",
          expiresAt: "2026-12-20T00:00:00.000Z",
          createdAt: "2026-12-13T00:00:00.000Z",
        },
      ],
    };

    const html = renderToString(
      <WorkspaceSwitcher
        snapshot={snapshot}
        onOpenAuth={() => {}}
        onSwitchOrganization={() => {}}
        onSwitchWorkspace={() => {}}
        onAcceptInvite={() => {}}
        onSignOut={() => {}}
      />
    );

    expect(html).toContain("Acme Studio");
    expect(html).toContain("Design System");
    expect(html).toContain("alex@acme.dev");
    expect(html).toContain("Pending Invites");
    expect(html).toContain("Beta Agency");
    expect(html).toContain('href="/settings/profile"');
    expect(html).toContain('href="/settings/workspaces"');
    expect(html).toContain('href="/settings"');
    expect(html).toContain('href="/settings/members"');
    expect(html).toContain('href="/settings/usage"');
    expect(html).toContain('href="/settings/api-keys"');
  });
});
