import { describe, expect, it } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AppUpdateBanner,
  AppUpdateNotifier,
} from "../app-update-notifier";

describe("AppUpdateBanner", () => {
  it("renders a compact update notice with current and next version labels", () => {
    const html = renderToStaticMarkup(
      <AppUpdateBanner
        currentVersion="0.20.0"
        availableVersion="0.21.0"
        onReload={() => {}}
        onDismiss={() => {}}
      />
    );

    expect(html).toContain("Update available");
    expect(html).toContain("v0.21.0");
    expect(html).toContain("v0.20.0 → v0.21.0");
    expect(html).toContain("Reload to update");
    expect(html).toContain("Update");
    expect(html).toContain('aria-label="Dismiss update notification"');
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

    expect(html).toContain("Updating");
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
    expect(newerHtml).toContain("Update available");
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
