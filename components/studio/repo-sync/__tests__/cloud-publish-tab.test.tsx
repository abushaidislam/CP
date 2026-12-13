import { describe, expect, it } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { CloudPublishTab } from "../cloud-publish-tab";

describe("CloudPublishTab", () => {
  it("renders a clean sign-in prompt when unauthenticated", () => {
    const html = renderToString(
      <CloudPublishTab
        tenantSnapshot={{
          authenticated: false,
          configured: true,
          user: null,
          activeOrganization: null,
          activeWorkspace: null,
          organizations: [],
          workspaces: [],
          pendingInvitesForUser: [],
        }}
        isTenantLoading={false}
        onOpenAuth={() => {}}
        title="Button"
        onTitleChange={() => {}}
        slug="button"
        onSlugChange={() => {}}
        version="1.0.0"
        onVersionChange={() => {}}
        category="Buttons"
        onCategoryChange={() => {}}
        description=""
        onDescriptionChange={() => {}}
        includeThumbnail={false}
        onIncludeThumbnailChange={() => {}}
        hasThumbnailData={false}
        securityScan={{ passed: true, status: "passed", findings: [] }}
        existingVersions={[]}
        isLoadingVersions={false}
        publishError={null}
        publishResult={null}
      />
    );

    expect(html).toContain("Publish to a Cloud Workspace");
    expect(html).toContain("Sign in to continue");
  });

  it("renders workspace context, security badge, and published versions when signed in", () => {
    const html = renderToString(
      <CloudPublishTab
        tenantSnapshot={{
          authenticated: true,
          configured: true,
          user: {
            id: "u1",
            email: "dev@acme.dev",
            fullName: "Dev",
            avatarUrl: null,
            activeOrganizationId: "org1",
            activeWorkspaceId: "ws1",
          },
          activeOrganization: {
            id: "org1",
            name: "Acme UI",
            slug: "acme",
            planTier: "free",
            role: "owner",
            customDomain: null,
          },
          activeWorkspace: {
            id: "ws1",
            organizationId: "org1",
            name: "Design System",
            slug: "design-system",
            isClientPortal: false,
            portalPublicRead: false,
            customDomain: null,
            defaultBranch: "main",
          },
          organizations: [],
          workspaces: [],
          pendingInvitesForUser: [],
        }}
        isTenantLoading={false}
        onOpenAuth={() => {}}
        title="Spotlight Card"
        onTitleChange={() => {}}
        slug="spotlight-card"
        onSlugChange={() => {}}
        version="1.0.1"
        onVersionChange={() => {}}
        category="Cards"
        onCategoryChange={() => {}}
        description="Interactive card"
        onDescriptionChange={() => {}}
        includeThumbnail={true}
        onIncludeThumbnailChange={() => {}}
        hasThumbnailData={true}
        securityScan={{ passed: true, status: "passed", findings: [] }}
        existingVersions={[
          {
            id: "v1",
            version: "1.0.0",
            contentHash: "abcdef1234567890abcdef",
            securityScanStatus: "passed",
            createdAt: "2026-12-13T00:00:00.000Z",
          },
        ]}
        isLoadingVersions={false}
        publishError={null}
        publishResult={null}
      />
    );

    expect(html).toContain("Acme UI");
    expect(html).toContain("Scan Passed");
    expect(html).toContain("1.0.0");
    expect(html).toContain("abcdef123456");
  });
});
