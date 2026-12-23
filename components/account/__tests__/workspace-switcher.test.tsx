import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import type { TenantContextSnapshot } from "@/lib/auth/types";

mock.module("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipShortcut: ({ children }: { children: React.ReactNode }) => <kbd>{children}</kbd>,
  AppTooltip: ({
    children,
    label,
    shortcut,
  }: {
    children: React.ReactNode;
    label?: React.ReactNode;
    shortcut?: string;
  }) => (
    <>
      {children}
      {label ? <div>{label}{shortcut ? <kbd>{shortcut}</kbd> : null}</div> : null}
    </>
  ),
}));

mock.module("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuSub: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSubTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSubContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

mock.module("@/lib/hooks/use-app-theme", () => ({
  useAppTheme: () => ({
    theme: "dark",
    isDark: true,
    setTheme: () => {},
    toggleTheme: () => {},
  }),
}));

const { WorkspaceSwitcher } = await import("../workspace-switcher");

describe("WorkspaceSwitcher", () => {
  it("renders minimal Personal Sandbox Sign in trigger and studio tools when signed out", () => {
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
        onOpenRepoSync={() => {}}
        onOpenMcpConnect={() => {}}
        onOpenSecurity={() => {}}
        onOpenShortcuts={() => {}}
      />
    );

    expect(html).toContain("Personal Sandbox");
    expect(html).toContain("Sign in");
    expect(html).toContain('href="/studio"');
    expect(html).toContain("Studio Editor");
    expect(html).toContain('href="/design-system"');
    expect(html).toContain("Design System");
    expect(html).toContain("Repo Sync");
    expect(html).toContain("MCP Connect");
    expect(html).toContain("Security Shield");
    expect(html).toContain("Keyboard shortcuts");
    expect(html).toContain("Light mode");
    expect(html).toContain('href="/settings"');
  });

  it("renders active organization, workspace, compact submenus, studio tools, and single settings link when signed in", () => {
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
        isOwnerAuthenticated
        onOpenAuth={() => {}}
        onSwitchOrganization={() => {}}
        onSwitchWorkspace={() => {}}
        onAcceptInvite={() => {}}
        onSignOut={() => {}}
        onOpenRepoSync={() => {}}
        onOpenMcpConnect={() => {}}
        onOpenSecurity={() => {}}
        onOpenShortcuts={() => {}}
      />
    );

    expect(html).toContain("Acme Studio");
    expect(html).toContain("Design System");
    expect(html).toContain("alex@acme.dev");
    expect(html).toContain("Pending Invites");
    expect(html).toContain("Beta Agency");
    expect(html).toContain("Switch organization");
    expect(html).toContain("Switch workspace");
    expect(html).toContain('href="/studio"');
    expect(html).toContain("Studio Editor");
    expect(html).toContain('href="/design-system"');
    expect(html).toContain("Design System");
    expect(html).toContain("Repo Sync");
    expect(html).toContain("MCP Connect");
    expect(html).toContain("Security Shield");
    expect(html).toContain("Keyboard shortcuts");
    expect(html).toContain('href="/settings"');
    expect(html).not.toContain('href="/settings/members"');
    expect(html).not.toContain('href="/settings/api-keys"');
  });
});
