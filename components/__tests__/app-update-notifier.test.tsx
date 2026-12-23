import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

let mockedPathname = "/";

mock.module("next/navigation", () => ({
  usePathname: () => mockedPathname,
}));

const {
  AppUpdateBanner,
  AppUpdatePill,
  AppUpdateSidebarCard,
  AppUpdateNotifier,
} = await import("../app-update-notifier");

describe("AppUpdateBanner", () => {
  it("renders centered release modal with preview window, highlights, and Day/Dark tokens", () => {
    const html = renderToStaticMarkup(
      <AppUpdateBanner
        currentVersion="0.25.2"
        availableVersion="0.25.3"
        highlights={[
          "Multi-page Workspace & Organization Settings portal",
          "Bottom-docked workspace card with unified tools menu",
        ]}
        onReload={() => {}}
        onRemindLater={() => {}}
        onDismiss={() => {}}
      />
    );

    expect(html).toContain("New Version Available");
    expect(html).toContain("Upgrade Comp from");
    expect(html).toContain("v0.25.2");
    expect(html).toContain("v0.25.3");
    expect(html).toContain("What&#x27;s New");
    expect(html).toContain("Multi-page Workspace &amp; Organization Settings portal");
    expect(html).toContain("Update Now");
    expect(html).toContain("Remind me later");
    expect(html).toContain("comp.app/components");
    expect(html).toContain('aria-label="Dismiss update notification"');
    expect(html).toContain("bg-foreground text-background");
    expect(html).toContain("font-sans");
  });

  it("shows Studio edit preservation note and updating state when reloading", () => {
    const html = renderToStaticMarkup(
      <AppUpdateBanner
        currentVersion="0.25.2"
        availableVersion="0.25.3"
        isStudioContext={true}
        isReloading={true}
        onReload={() => {}}
        onDismiss={() => {}}
      />
    );

    expect(html).toContain(
      "Your local Studio edits are preserved automatically on reload."
    );
    expect(html).toContain("Updating...");
    expect(html).toContain("disabled");
  });
});

describe("AppUpdateSidebarCard", () => {
  it("renders compact bottom-left sidebar card with version diff, highlights, Update Now, and Details trigger", () => {
    const html = renderToStaticMarkup(
      <AppUpdateSidebarCard
        currentVersion="0.25.2"
        availableVersion="0.25.3"
        isSidebarRoute={true}
        highlights={["Faster studio sync"]}
        onReload={() => {}}
        onOpenModal={() => {}}
        onDismiss={() => {}}
      />
    );

    expect(html).toContain("New Version Available");
    expect(html).toContain("v0.25.2");
    expect(html).toContain("v0.25.3");
    expect(html).toContain("Faster studio sync");
    expect(html).toContain("Update Now");
    expect(html).toContain("Details");
    expect(html).toContain("md:left-2.5");
    expect(html).toContain('aria-label="Dismiss update notification"');
  });
});

describe("AppUpdatePill", () => {
  it("renders non-intrusive bottom-left pill with version badge", () => {
    const html = renderToStaticMarkup(
      <AppUpdatePill
        availableVersion="0.25.3"
        onOpenModal={() => {}}
        onDismiss={() => {}}
      />
    );

    expect(html).toContain("Update ready");
    expect(html).toContain("v0.25.3");
    expect(html).toContain("left-4");
    expect(html).toContain('aria-label="Dismiss update notification"');
  });
});

describe("AppUpdateNotifier", () => {
  it("renders docked sidebar card on Hub and quiet pill on Studio routes when newer version exists", () => {
    mockedPathname = "/";
    const hubHtml = renderToStaticMarkup(
      <AppUpdateNotifier
        currentVersion="0.25.2"
        initialAvailableVersion="0.25.3"
        initialHighlights={["Faster studio sync"]}
      />
    );
    expect(hubHtml).toContain("New Version Available");
    expect(hubHtml).toContain("Faster studio sync");
    expect(hubHtml).toContain("Details");
    expect(hubHtml).toContain("md:left-2.5");
    expect(hubHtml).not.toContain('role="dialog"');

    mockedPathname = "/studio/sample-button";
    const studioHtml = renderToStaticMarkup(
      <AppUpdateNotifier
        currentVersion="0.25.2"
        initialAvailableVersion="0.25.3"
      />
    );
    expect(studioHtml).toContain("Update ready");
    expect(studioHtml).toContain("v0.25.3");
    expect(studioHtml).not.toContain("New Version Available");

    mockedPathname = "/";
    const sameHtml = renderToStaticMarkup(
      <AppUpdateNotifier
        currentVersion="0.25.3"
        initialAvailableVersion="0.25.3"
      />
    );
    expect(sameHtml).toBe("");

    const olderHtml = renderToStaticMarkup(
      <AppUpdateNotifier
        currentVersion="0.25.4"
        initialAvailableVersion="0.25.3"
      />
    );
    expect(olderHtml).toBe("");
  });
});
