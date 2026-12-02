import { describe, it, expect, afterAll } from "bun:test";
import { componentRegistryService } from "@/lib/mcp/component-service";

describe("MCP AI Version Control & Checkpoint Engine", () => {
  const testSlug = "test-ai-versioning-card";

  afterAll(async () => {
    try {
      await componentRegistryService.deleteComponent({ slug: testSlug, confirm: true });
    } catch {
      // ignore
    }
  });

  it("should create component and initialize version v1 in checkpoints", async () => {
    const created = await componentRegistryService.createComponent({
      name: "Test AI Versioning Card",
      slug: testSlug,
      componentCode: `export function VersionCard() { return <div>Version 1 Content</div>; }`,
      defaultCode: `import { VersionCard } from "./component"; export default function Demo() { return <VersionCard />; }`,
      category: "Card",
      description: "Initial AI component",
    });

    expect(created.success).toBe(true);
    expect(created.slug).toBe(testSlug);

    // List versions to verify v1
    const listRes = await componentRegistryService.manageVersions({
      slug: testSlug,
      action: "list",
    });

    expect(listRes.success).toBe(true);
    expect(listRes.totalVersions).toBe(1);
    expect(listRes.activeVersion).toBe("v1");
    expect(listRes.versions?.[0].id).toBe("v1");
  });

  it("should update component, auto-increment to v2, and preserve v1 in history", async () => {
    const updated = await componentRegistryService.updateComponent({
      slug: testSlug,
      componentCode: `export function VersionCard() { return <div>Version 2 with Glow Effect</div>; }`,
      changeMessage: "Added glow effect and border",
    });

    expect(updated.success).toBe(true);
    expect(updated.version).toBe("v2");
    expect(updated.totalVersions).toBe(2);

    const listRes = await componentRegistryService.manageVersions({
      slug: testSlug,
      action: "list",
    });

    expect(listRes.totalVersions).toBe(2);
    expect(listRes.activeVersion).toBe("v2");
    expect(listRes.versions?.some((v) => v.id === "v1")).toBe(true);
    expect(listRes.versions?.some((v) => v.id === "v2")).toBe(true);
  });

  it("should update component targeting a past baseVersion (v1) and create v3", async () => {
    const updated = await componentRegistryService.updateComponent({
      slug: testSlug,
      baseVersion: "v1",
      componentCode: `export function VersionCard() { return <div>Version 3 Based on V1 Clean Style</div>; }`,
      changeMessage: "Restyled based on v1 minimalist aesthetic",
    });

    expect(updated.success).toBe(true);
    expect(updated.version).toBe("v3");
    expect(updated.totalVersions).toBe(3);

    const listRes = await componentRegistryService.manageVersions({
      slug: testSlug,
      action: "list",
    });

    expect(listRes.totalVersions).toBe(3);
    expect(listRes.activeVersion).toBe("v3");
  });

  it("should restore a previous version (v1) and verify active code restoration", async () => {
    const restoreRes = await componentRegistryService.manageVersions({
      slug: testSlug,
      action: "restore",
      targetVersion: "v1",
    });

    expect(restoreRes.success).toBe(true);
    expect(restoreRes.restoredVersion).toBe("v1");
    expect(restoreRes.activeVersion).toBe("v4");

    const activeComp = await componentRegistryService.getComponent({ slug: testSlug });
    expect(activeComp.files["component.tsx"]).toContain("Version 1 Content");
  });

  it("should prune/delete older versions (v1, v2) when requested by user prompt", async () => {
    const deleteRes = await componentRegistryService.manageVersions({
      slug: testSlug,
      action: "delete",
      versionIds: ["v1", "v2"],
    });

    expect(deleteRes.success).toBe(true);
    expect(deleteRes.deletedVersions).toEqual(["v1", "v2"]);

    const listRes = await componentRegistryService.manageVersions({
      slug: testSlug,
      action: "list",
    });

    expect(listRes.versions?.some((v) => v.id === "v1")).toBe(false);
    expect(listRes.versions?.some((v) => v.id === "v2")).toBe(false);
    expect(listRes.totalVersions).toBe(2); // v3 and v4 remain
  });

  it("should apply surgical patches via patchComponent and generate unified diff via diffVersions", async () => {
    const patchRes = await componentRegistryService.patchComponent({
      slug: testSlug,
      patches: [
        {
          file: "component.tsx",
          search: "Version 1 Content",
          replace: "Version 5 Patched via MCP",
        },
      ],
      changeMessage: "Patched heading text via patch_component",
    });

    expect(patchRes.success).toBe(true);
    expect(patchRes.appliedPatches).toBe(1);
    expect(patchRes.shadcnCommand).toContain(`/api/registry/${testSlug}`);

    const diffRes = await componentRegistryService.diffVersions({
      slug: testSlug,
      fromVersion: "v4",
      toVersion: patchRes.version,
    });

    expect(diffRes.success).toBe(true);
    expect(diffRes.changedFiles).toContain("component.tsx");
    expect(diffRes.addedLines).toBeGreaterThan(0);
    expect(diffRes.unifiedDiff).toContain("+ export function VersionCard() { return <div>Version 5 Patched via MCP</div>; }");
  });

  it("should validate component syntax and auto-detect dependencies via validateComponent", async () => {
    const validRes = await componentRegistryService.validateComponent({
      componentCode: `"use client";\nimport React from "react";\nimport { Sparkles } from "lucide-react";\nexport function ValidBadge() { return <div className="dark:bg-zinc-900 w-full"><Sparkles /></div>; }`,
      dependencies: [],
    });

    expect(validRes.compilesCleanly).toBe(true);
    expect(validRes.detectedDependencies).toContain("lucide-react");
    expect(validRes.missingDependencies).toContain("lucide-react");
  });

  it("should NOT match v10 when matching/deleting v1 and should reject unknown version deletion", async () => {
    const { matchCheckpointVersion, computeLineDiff } = await import("@/lib/mcp/component-service");

    const cpV1 = {
      id: "v1",
      name: "v1: Initial",
      timestamp: "10:00 AM",
      createdAt: 1000,
      files: { "component.tsx": "", "default.tsx": "", "demo.tsx": "", "index.css": "" },
      dependencies: [],
    };
    const cpV10 = {
      id: "v10",
      name: "v10: Tenth release",
      timestamp: "10:10 AM",
      createdAt: 10000,
      files: { "component.tsx": "", "default.tsx": "", "demo.tsx": "", "index.css": "" },
      dependencies: [],
    };

    expect(matchCheckpointVersion(cpV1, "v1")).toBe(true);
    expect(matchCheckpointVersion(cpV1, "1")).toBe(true);
    expect(matchCheckpointVersion(cpV10, "v1")).toBe(false);
    expect(matchCheckpointVersion(cpV10, "1")).toBe(false);
    expect(matchCheckpointVersion(cpV1, "non-numeric-text")).toBe(false);

    // Reject deleting non-existent version ID
    await expect(
      componentRegistryService.manageVersions({
        slug: testSlug,
        action: "delete",
        versionIds: ["v999"],
      })
    ).rejects.toThrow("No matching versions found");

    // Multi-line block insertion should not corrupt all subsequent lines in diff
    const oldText = ["line 1", "line 2", "line 3", "line 4", "line 5"].join("\n");
    const newText = ["line 1", "inserted A", "inserted B", "inserted C", "line 2", "line 3", "line 4", "line 5"].join("\n");
    const diff = computeLineDiff(oldText, newText, "component.tsx");
    expect(diff.addedLines).toBe(3);
    expect(diff.removedLines).toBe(0);
  });

  it("should strip checkpoint files by default in getComponent and include them only when includeCheckpoints is true", async () => {
    const lean = await componentRegistryService.getComponent({ slug: testSlug });
    const leanCp = lean.manifest.variants?.[0]?.checkpoints?.[0];
    expect(leanCp).toBeDefined();
    expect("files" in leanCp! ? leanCp.files : undefined).toBeUndefined();
    expect(leanCp?.fileCount).toBeGreaterThan(0);
    expect(Array.isArray(leanCp?.fileNames)).toBe(true);

    const full = await componentRegistryService.getComponent({
      slug: testSlug,
      includeCheckpoints: true,
    });
    const fullCp = full.manifest.variants?.[0]?.checkpoints?.[0];
    expect(fullCp?.files).toBeDefined();
    expect(fullCp?.files?.["component.tsx"]).toBeDefined();
  });

  it("should return closed-loop validation feedback on updateComponent and patchComponent and reject duplicate patch matches", async () => {
    const updateRes = await componentRegistryService.updateComponent({
      slug: testSlug,
      componentCode: `export function VersionCard() { return <div><span>dup</span><span>dup</span></div>; }`,
      changeMessage: "Add duplicate spans for patch test",
    });
    expect(updateRes.validation).toBeDefined();
    expect(updateRes.validation?.compilesCleanly).toBe(true);
    expect(typeof updateRes.validation?.guidelineScore).toBe("number");
    expect(Array.isArray(updateRes.validation?.errors)).toBe(true);
    expect(Array.isArray(updateRes.validation?.warnings)).toBe(true);
    expect(Array.isArray(updateRes.validation?.fixSuggestions)).toBe(true);

    // Duplicate search match should be rejected with match count
    await expect(
      componentRegistryService.patchComponent({
        slug: testSlug,
        patches: [
          {
            file: "component.tsx",
            search: "<span>dup</span>",
            replace: "<span>unique</span>",
          },
        ],
      })
    ).rejects.toThrow("found 2 matches");

    // Unique search match should succeed and return validation feedback
    const patchRes = await componentRegistryService.patchComponent({
      slug: testSlug,
      patches: [
        {
          file: "component.tsx",
          search: "<span>dup</span><span>dup</span>",
          replace: "<span>one</span><span>two</span>",
        },
      ],
    });
    expect(patchRes.success).toBe(true);
    expect(patchRes.validation).toBeDefined();
    expect(patchRes.validation?.compilesCleanly).toBe(true);
    expect(typeof patchRes.validation?.guidelineScore).toBe("number");
  });
});

