import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import type { TenantContextSnapshot } from "@/lib/auth/types";

let mockedPathname = "/settings/workspaces";
let mockedSessionState: {
  snapshot: TenantContextSnapshot;
  isLoading: boolean;
} = {
  isLoading: false,
  snapshot: {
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
      planTier: "pro",
      role: "owner",
      customDomain: null,
    },
    activeWorkspace: {
      id: "ws-1",
      organizationId: "org-1",
      name: "Core UI",
      slug: "core-ui",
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
        planTier: "pro",
        role: "owner",
        customDomain: null,
      },
    ],
    workspaces: [
      {
        id: "ws-1",
        organizationId: "org-1",
        name: "Core UI",
        slug: "core-ui",
        isClientPortal: false,
        portalPublicRead: false,
        customDomain: null,
        defaultBranch: "main",
      },
    ],
    pendingInvitesForUser: [],
  },
};

mock.module("next/navigation", () => ({
  usePathname: () => mockedPathname,
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}));

mock.module("@/components/settings/tenant-session-provider", () => ({
  useSettingsTenant: () => ({
    ...mockedSessionState,
    isMutating: false,
    refresh: async () => {},
    switchOrganization: async () => true,
    switchWorkspace: async () => true,
    updateProfile: async () => true,
    acceptInvite: async () => true,
    createOrganization: async () => true,
    createWorkspace: async () => true,
    signOut: async () => {},
    openAuth: () => {},
  }),
}));

mock.module("@/components/ui/theme-toggle", () => ({
  ThemeToggle: () => <div data-testid="theme-toggle" />,
}));

mock.module("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
}));

const { SettingsShell } = await import("../settings-shell");

describe("SettingsShell", () => {
  it("renders portal sidebar navigation, active org context, and children when signed in", () => {
    mockedPathname = "/settings/workspaces";
    const html = renderToString(
      <SettingsShell>
        <div>Workspaces Content</div>
      </SettingsShell>
    );

    expect(html).toContain("Acme Studio");
    expect(html).toContain("@acme");
    expect(html).toContain("Workspaces");
    expect(html).toContain("Members");
    expect(html).toContain("Usage &amp; Credits");
    expect(html).toContain("API Keys");
    expect(html).toContain("Workspaces Content");
    expect(html).toContain('href="/settings/profile"');
    expect(html).toContain('href="/settings/api-keys"');
  });

  it("renders sign-in prompt when unauthenticated", () => {
    mockedSessionState = {
      isLoading: false,
      snapshot: {
        authenticated: false,
        configured: true,
        user: null,
        activeOrganization: null,
        activeWorkspace: null,
        organizations: [],
        workspaces: [],
        pendingInvitesForUser: [],
      },
    };

    const html = renderToString(
      <SettingsShell>
        <div>Hidden Content</div>
      </SettingsShell>
    );

    expect(html).toContain("Sign in to access the Workspace Portal");
    expect(html).not.toContain("Hidden Content");
  });
});
