import { describe, expect, it } from "bun:test";
import {
  compareSemver,
  formatVersionLabel,
  isNewerVersion,
  parseSemver,
} from "@/lib/version-check";
import { GET } from "@/app/api/version/route";
import { APP_VERSION } from "@/lib/app-version";

describe("version-check utilities", () => {
  it("parses valid semver strings with optional v prefix and prerelease", () => {
    expect(parseSemver("0.22.0")).toEqual({ major: 0, minor: 22, patch: 0 });
    expect(parseSemver("v1.2.3")).toEqual({ major: 1, minor: 2, patch: 3 });
    expect(parseSemver("v0.23.1-beta.1")).toEqual({
      major: 0,
      minor: 23,
      patch: 1,
    });
    expect(parseSemver("invalid")).toBeNull();
    expect(parseSemver("1.2")).toBeNull();
  });

  it("formats version labels consistently", () => {
    expect(formatVersionLabel("0.22.0")).toBe("v0.22.0");
    expect(formatVersionLabel("v0.23.0")).toBe("v0.23.0");
    expect(formatVersionLabel("  ")).toBe("v0.0.0");
  });

  it("compares semver versions accurately", () => {
    expect(compareSemver("0.23.0", "0.22.0")).toBe(1);
    expect(compareSemver("0.22.1", "0.22.0")).toBe(1);
    expect(compareSemver("1.0.0", "0.99.99")).toBe(1);
    expect(compareSemver("0.22.0", "0.22.0")).toBe(0);
    expect(compareSemver("0.21.0", "0.22.0")).toBe(-1);
    expect(compareSemver("bad", "0.22.0")).toBeNull();
  });

  it("detects strictly newer versions only", () => {
    expect(isNewerVersion("0.20.0", "0.21.0")).toBe(true);
    expect(isNewerVersion("0.22.0", "0.22.1")).toBe(true);
    expect(isNewerVersion("0.22.0", "0.22.0")).toBe(false);
    expect(isNewerVersion("0.23.0", "0.22.0")).toBe(false);
    expect(isNewerVersion("0.22.0", "invalid")).toBe(false);
  });
});

describe("GET /api/version", () => {
  it("returns the current app version with no-store cache headers", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");

    const data = (await response.json()) as { version: string; label: string };
    expect(data.version).toBe(APP_VERSION);
    expect(data.label).toBe(formatVersionLabel(APP_VERSION));
  });
});
