import { describe, expect, it } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AppUpdateBanner,
  AppUpdateNotifier,
} from "../app-update-notifier";

describe("AppUpdateBanner", () => {
  it("renders a centered release modal with preview window, current and next version labels, and Day/Dark theme tokens", () => {
    const html = renderToStaticMarkup(
      <AppUpdateBanner
        currentVersion="0.20.0"
        availableVersion="0.21.0"
        onReload={() => {}}
        onDismiss={() => {}}
      />
    );

    expect(html).toContain("New Version Available");
    expect(html).toContain("Upgrade Comp from");
    expect(html).toContain("v0.20.0");
    expect(html).toContain("v0.21.0");
    expect(html).toContain("Update Now");
    expect(html).toContain("comp.app/components");
    expect(html).toContain('aria-label="Dismiss update notification"');
    expect(html).toContain("bg-foreground text-background");
    expect(html).toContain("font-sans");
  });

  it("shows updating state when reload is triggered", () => {
    const html = renderToStaticMarkup(
      <AppUpdateBanner
        currentVersion="0.20.0"
        availableVersion="0.21.0"
        isReloading={true}
        onReload={() => {}}
        onDismiss={() => {}}
      />
    );

    expect(html).toContain("Updating...");
    expect(html).toContain("disabled");
  });
});

describe("AppUpdateNotifier", () => {
  it("renders banner only when initialAvailableVersion is newer than currentVersion", () => {
    const newerHtml = renderToStaticMarkup(
      <AppUpdateNotifier
        currentVersion="0.20.0"
        initialAvailableVersion="0.21.0"
      />
    );
    expect(newerHtml).toContain("New Version Available");
    expect(newerHtml).toContain("v0.21.0");

    const sameHtml = renderToStaticMarkup(
      <AppUpdateNotifier
        currentVersion="0.21.0"
        initialAvailableVersion="0.21.0"
      />
    );
    expect(sameHtml).toBe("");

    const olderHtml = renderToStaticMarkup(
      <AppUpdateNotifier
        currentVersion="0.22.0"
        initialAvailableVersion="0.21.0"
      />
    );
    expect(olderHtml).toBe("");
  });
});
