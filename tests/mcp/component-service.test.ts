import { describe, it, expect, afterAll } from "bun:test";
import { ComponentRegistryService } from "@/lib/mcp/component-service";
import fs from "fs/promises";
import path from "path";

describe("ComponentRegistryService (MCP Core Service)", () => {
  const service = new ComponentRegistryService();
  const testSlug = "mcp-test-aurora-card";

  afterAll(async () => {
    // Cleanup test component if left behind
    try {
      await service.deleteComponent({ slug: testSlug, confirm: true });
    } catch {
      // ignore
    }
  });

  it("should create a new component with valid files and index entry", async () => {
    const result = await service.createComponent({
      name: "MCP Test Aurora Card",
      slug: testSlug,
      category: "Cards",
      description: "A test card generated through MCP with gradient aura.",
      componentCode: `export function McpAuroraCard() { return <div className="p-4 bg-black text-white">Aurora</div>; }`,
      defaultCode: `import { McpAuroraCard } from "./component";\nexport default function Demo() { return <McpAuroraCard />; }`,
      dependencies: ["framer-motion"],
      css: ".mcp-aurora { backdrop-filter: blur(8px); }",
    });

    expect(result.success).toBe(true);
    expect(result.slug).toBe(testSlug);
    expect(result.studioUrl).toBe(`/studio/${testSlug}`);
    expect(result.filesCreated).toContain("component.tsx");
    expect(result.filesCreated).toContain("default.tsx");
    expect(result.filesCreated).toContain("manifest.json");

    // Verify files on disk
    const compDir = path.join(process.cwd(), "registry", "components", testSlug);
    const compExists = await fs.stat(path.join(compDir, "component.tsx")).then(() => true).catch(() => false);
    const defaultExists = await fs.stat(path.join(compDir, "default.tsx")).then(() => true).catch(() => false);
    const manifestExists = await fs.stat(path.join(compDir, "manifest.json")).then(() => true).catch(() => false);

    expect(compExists).toBe(true);
    expect(defaultExists).toBe(true);
    expect(manifestExists).toBe(true);
    expect(result.componentType).toBe("UI");
    expect(Array.isArray(result.tags)).toBe(true);
    expect(result.tags.length).toBeGreaterThan(0);
    expect(result.tags.length).toBeLessThanOrEqual(5);

    const manifestJson = JSON.parse(
      await fs.readFile(path.join(compDir, "manifest.json"), "utf-8")
    ) as { componentType?: string; tags?: string[] };
    expect(manifestJson.componentType).toBe("UI");
    expect(manifestJson.tags).toEqual(result.tags);

    const indexJson = JSON.parse(
      await fs.readFile(path.join(process.cwd(), "registry", "index.json"), "utf-8")
    ) as { components: Array<{ slug: string; componentType?: string; tags?: string[] }> };
    const indexEntry = indexJson.components.find((c) => c.slug === testSlug);
    expect(indexEntry?.componentType).toBe("UI");
    expect(indexEntry?.tags).toEqual(result.tags);
  });

  it("should fetch the newly created component via getComponent", async () => {
    const result = await service.getComponent({ slug: testSlug });

    expect(result).not.toBeNull();
    expect(result.slug).toBe(testSlug);
    expect(result.manifest.name).toBe("MCP Test Aurora Card");
    expect(result.manifest.componentType).toBe("UI");
    expect(Array.isArray(result.manifest.tags)).toBe(true);
    expect((result.manifest.tags || []).length).toBeLessThanOrEqual(5);
    expect(result.files["component.tsx"]).toContain("export function McpAuroraCard");
    expect(result.files["default.tsx"]).toContain("export default function Demo");
    expect(result.manifest.dependencies).toContain("framer-motion");
  });

  it("should list the component in listComponents with search, category, componentType, and tag filtering", async () => {
    const [listByCategory, listByType, listBySearch] = await Promise.all([
      service.listComponents({ category: "Cards", limit: 200 }),
      service.listComponents({ componentType: "UI", limit: 200 }),
      service.listComponents({ search: "Aurora Card", limit: 200 }),
    ]);

    const foundInCategory = listByCategory.components.find((c) => c.slug === testSlug);
    expect(foundInCategory).toBeDefined();
    expect(foundInCategory?.componentType).toBe("UI");
    expect(Array.isArray(foundInCategory?.tags)).toBe(true);

    expect(listByType.components.some((c) => c.slug === testSlug)).toBe(true);

    const firstTag = foundInCategory?.tags?.[0];
    if (firstTag) {
      const listByTag = await service.listComponents({ tag: firstTag, limit: 200 });
      expect(listByTag.components.some((c) => c.slug === testSlug)).toBe(true);
    }

    expect(listBySearch.components.some((c) => c.slug === testSlug)).toBe(true);
  });

  it("should return availableTypes and sorted availableTags across the full registry even when filtered", async () => {
    const listByOtherType = await service.listComponents({ componentType: "Hook" });
    expect(listByOtherType.components.some((c) => c.slug === testSlug)).toBe(false);
    expect(listByOtherType.availableTypes.UI).toBeGreaterThan(0);
    expect(typeof listByOtherType.availableTypes.Hook).toBe("number");
    expect(Array.isArray(listByOtherType.availableTags)).toBe(true);
    expect(listByOtherType.availableTags.length).toBeGreaterThan(0);
    for (let i = 1; i < listByOtherType.availableTags.length; i++) {
      const prev = listByOtherType.availableTags[i - 1];
      const curr = listByOtherType.availableTags[i];
      expect(
        prev.count > curr.count ||
          (prev.count === curr.count && prev.tag.localeCompare(curr.tag) <= 0)
      ).toBe(true);
    }
  });

  it("should safely update the component via updateComponent and persist updated taxonomy", async () => {
    const updateResult = await service.updateComponent({
      slug: testSlug,
      description: "Updated description via MCP",
      componentType: "Effect",
      tags: ["Aurora", "Framer Motion", "#Glow"],
      componentCode: `export function McpAuroraCard() { return <div className="p-6 bg-slate-900 text-white">Updated Aurora</div>; }`,
    });

    expect(updateResult.success).toBe(true);
    expect(updateResult.componentType).toBe("Effect");
    expect(updateResult.tags).toEqual(["aurora", "framer-motion", "glow"]);

    const fetched = await service.getComponent({ slug: testSlug });
    expect(fetched.manifest.description).toBe("Updated description via MCP");
    expect(fetched.manifest.componentType).toBe("Effect");
    expect(fetched.manifest.tags).toEqual(["aurora", "framer-motion", "glow"]);
    expect(fetched.files["component.tsx"]).toContain("Updated Aurora");

    const listByUpdatedType = await service.listComponents({ componentType: "Effect", tag: "glow", limit: 200 });
    expect(listByUpdatedType.components.some((c) => c.slug === testSlug)).toBe(true);
  });

  it("should reject more than 5 tags in schema validation", async () => {
    await expect(
      service.createComponent({
        name: "Too Many Tags",
        slug: "mcp-too-many-tags",
        componentCode: "export function X() { return <div />; }",
        tags: ["one", "two", "three", "four", "five", "six"],
      })
    ).rejects.toThrow();
  });

  it("should reject path traversal in slug", async () => {
    await expect(
      service.createComponent({
        name: "Malicious Traversal",
        slug: "../../escaped-dir",
        category: "Exploit",
        description: "Bad",
        componentCode: "code",
        defaultCode: "demo",
      })
    ).rejects.toThrow();
  });

  it("should delete the component and clean up index via deleteComponent", async () => {
    const deleteResult = await service.deleteComponent({
      slug: testSlug,
      confirm: true,
    });

    expect(deleteResult.success).toBe(true);
    expect(deleteResult.deleted).toBe(true);

    // Verify directory is removed
    const compDir = path.join(process.cwd(), "registry", "components", testSlug);
    const compExists = await fs.stat(compDir).then(() => true).catch(() => false);
    expect(compExists).toBe(false);

    // Verify index no longer contains slug
    const listAfter = await service.listComponents({ search: testSlug });
    expect(listAfter.components.some((c) => c.slug === testSlug)).toBe(false);
  });
});
