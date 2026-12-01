import { describe, it, expect } from "bun:test";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { NextRequest } from "next/server";
import { GET, POST, toComponentSlug } from "@/app/api/repo-sync/route";
import { GET as GET_PREVIEW } from "@/app/api/repo-sync/preview/[slug]/route";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import { DEFAULT_TEMPLATE_PREVIEWS, useStudioStore } from "@/lib/store/studio-store";
import { createOwnerSessionToken } from "@/lib/security/api-guard";

describe("Project Repository & GitHub Component Persistence (/api/repo-sync)", () => {
  it("normalizes component names and IDs into clean repository slugs", () => {
    expect(toComponentSlug("Interactive Neon Button")).toBe(
      "interactive-neon-button"
    );
    expect(toComponentSlug("InkOrbitHero")).toBe("ink-orbit-hero");
  });

  it("rejects cross-origin or unauthenticated POST writes to /api/repo-sync", async () => {
    const evilPostReq = new NextRequest("http://localhost:3000/api/repo-sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        host: "localhost:3000",
        origin: "https://evil-attacker.example.com",
      },
      body: JSON.stringify({ action: "sync_all", items: [] }),
    });

    const evilRes = await POST(evilPostReq);
    expect(evilRes.status).toBe(403);
  });

  it("saves workspace components into an isolated registry directory and reads them back via summary, single, and full GET modes", async () => {
      const activeTemplates = DEFAULT_TEMPLATES.filter((t) =>
        ["ink-orbit-hero", "spotlight-card"].includes(t.id)
      );
      const items = activeTemplates.map((t) => ({
        component: {
          id: t.id,
          name: t.name,
          description: t.description,
          category: t.category,
          isBuiltIn: true,
          createdAt: 1700000000000,
          updatedAt: 1700000000000,
          files: {
            "component.tsx": t.files["component.tsx"],
            "default.tsx": t.files["demo.tsx"],
            "demo.tsx": t.files["demo.tsx"],
            "index.css": t.files["index.css"],
          },
          dependencies: t.dependencies,
          previewImage: DEFAULT_TEMPLATE_PREVIEWS[t.id],
        },
        variants: [],
      }));

      const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "cp-repo-sync-"));
      const originalCwd = process.cwd;
      process.cwd = () => tmpDir;

      try {
        const ownerToken = createOwnerSessionToken();
        const postReq = new NextRequest("http://localhost:3000/api/repo-sync", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            host: "localhost:3000",
            origin: "http://localhost:3000",
            "x-studio-client": "component-studio",
            cookie: `studio_owner_session=${ownerToken}`,
          },
          body: JSON.stringify({
            action: "sync_all",
            items,
            commitMessage: "feat(registry): seed starter components in project repo",
            commitToGit: false,
            pushToGithub: false,
          }),
        });

        const postRes = await POST(postReq);
        const postJson = (await postRes.json()) as {
          success: boolean;
          savedCount: number;
          totalRepoComponents: number;
        };

        expect(postRes.status).toBe(200);
        expect(postJson.success).toBe(true);
        expect(postJson.savedCount).toBe(activeTemplates.length);
        expect(postJson.totalRepoComponents).toBeGreaterThanOrEqual(
          activeTemplates.length
        );

        // 1. Summary mode (lightweight hub payload)
        const summaryReq = new NextRequest(
          "http://localhost:3000/api/repo-sync?mode=summary"
        );
        const summaryRes = await GET(summaryReq);
        const summaryJson = (await summaryRes.json()) as {
          success: boolean;
          mode: string;
          totalComponents: number;
          summaries: Array<{ id: string; repoSlug: string; previewImage?: string }>;
        };
        expect(summaryRes.status).toBe(200);
        expect(summaryJson.success).toBe(true);
        expect(summaryJson.mode).toBe("summary");
        expect(summaryJson.totalComponents).toBeGreaterThanOrEqual(
          activeTemplates.length
        );
        const summaryInk = summaryJson.summaries.find(
          (s) => s.id === "ink-orbit-hero"
        );
        expect(summaryInk).toBeDefined();
        if (summaryInk?.previewImage) {
          expect(
            summaryInk.previewImage.startsWith("data:image/png;base64,")
          ).toBe(false);
        }

        // 2. Single-component mode (fast studio deep-link payload)
        const singleReq = new NextRequest(
          "http://localhost:3000/api/repo-sync?id=ink-orbit-hero"
        );
        const singleRes = await GET(singleReq);
        const singleJson = (await singleRes.json()) as {
          success: boolean;
          mode: string;
          component: {
            id: string;
            files: { "component.tsx": string; "default.tsx": string };
          };
        };
        expect(singleRes.status).toBe(200);
        expect(singleJson.success).toBe(true);
        expect(singleJson.mode).toBe("single");
        expect(singleJson.component.id).toBe("ink-orbit-hero");
        expect(
          singleJson.component.files["component.tsx"].length
        ).toBeGreaterThan(50);

        // 3. Legacy full mode
        const getRes = await GET(
          new NextRequest("http://localhost:3000/api/repo-sync")
        );
        const getJson = (await getRes.json()) as {
          success: boolean;
          totalComponents: number;
          components: Array<{
            manifest: { id: string; slug: string; name: string };
            files: { "component.tsx": string; "default.tsx": string };
          }>;
        };

        expect(getRes.status).toBe(200);
        expect(getJson.success).toBe(true);
        expect(getJson.totalComponents).toBeGreaterThanOrEqual(
          activeTemplates.length
        );
        const inkOrbit = getJson.components.find(
          (c) => c.manifest.id === "ink-orbit-hero"
        );
        expect(inkOrbit).toBeDefined();
        expect(inkOrbit?.files["component.tsx"].length).toBeGreaterThan(50);
      } finally {
        process.cwd = originalCwd;
        await fs.rm(tmpDir, { recursive: true, force: true });
      }
  });

  it("seedRepoSummaries ignores ./preview.png placeholders, upgrades synced previews, and preserves unsaved local captures", () => {
    const store = useStudioStore.getState();
    const prevComponents = store.userComponents;

    try {
      useStudioStore.setState({
        userComponents: {
          "existing-synced": {
            id: "existing-synced",
            name: "Existing Synced",
            description: "",
            category: "Cards",
            isBuiltIn: false,
            createdAt: 1000,
            updatedAt: 1000,
            files: { "component.tsx": "", "default.tsx": "", "demo.tsx": "", "index.css": "" },
            dependencies: [],
            previewImage: "/api/repo-sync/preview/existing-synced?v=1000",
            repoSlug: "existing-synced",
            savedInRepo: true,
          },
          "unsaved-local": {
            id: "unsaved-local",
            name: "Unsaved Local",
            description: "",
            category: "Buttons",
            isBuiltIn: false,
            createdAt: 1000,
            updatedAt: 2000,
            files: { "component.tsx": "", "default.tsx": "", "demo.tsx": "", "index.css": "" },
            dependencies: [],
            previewImage: "data:image/png;base64,LOCAL_CAPTURE",
            repoSlug: "unsaved-local",
            savedInRepo: false,
          },
        },
      });

      useStudioStore.getState().seedRepoSummaries([
        {
          id: "existing-synced",
          repoSlug: "existing-synced",
          repoPath: "registry/components/existing-synced",
          name: "Existing Synced",
          description: "",
          category: "Cards",
          isBuiltIn: false,
          createdAt: 1000,
          updatedAt: 2000,
          lastRepoSyncAt: 2000,
          dependencies: [],
          previewImage: "./preview.png",
        },
        {
          id: "unsaved-local",
          repoSlug: "unsaved-local",
          repoPath: "registry/components/unsaved-local",
          name: "Unsaved Local",
          description: "",
          category: "Buttons",
          isBuiltIn: false,
          createdAt: 1000,
          updatedAt: 1500,
          lastRepoSyncAt: 1500,
          dependencies: [],
          previewImage: "/api/repo-sync/preview/unsaved-local?v=1500",
        },
        {
          id: "new-repo-card",
          repoSlug: "new-repo-card",
          repoPath: "registry/components/new-repo-card",
          name: "New Repo Card",
          description: "",
          category: "Cards",
          isBuiltIn: false,
          createdAt: 1000,
          updatedAt: 3000,
          lastRepoSyncAt: 3000,
          dependencies: [],
          previewImage: "/api/repo-sync/preview/new-repo-card?v=3000",
        },
      ]);

      const next = useStudioStore.getState().userComponents;
      expect(next["existing-synced"].previewImage).toBe(
        "/api/repo-sync/preview/existing-synced?v=1000"
      );
      expect(next["unsaved-local"].previewImage).toBe(
        "data:image/png;base64,LOCAL_CAPTURE"
      );
      expect(next["new-repo-card"].previewImage).toBe(
        "/api/repo-sync/preview/new-repo-card?v=3000"
      );
    } finally {
      useStudioStore.setState({ userComponents: prevComponents });
    }
  });

  it("never downgrades a newer preview URL from stale summaries and marks updateComponentPreview as unsaved", () => {
    const store = useStudioStore.getState();
    const prevComponents = store.userComponents;

    try {
      useStudioStore.setState({
        userComponents: {
          "fresh-synced": {
            id: "fresh-synced",
            name: "Fresh Synced",
            description: "",
            category: "Cards",
            isBuiltIn: false,
            createdAt: 1000,
            updatedAt: 5000,
            lastRepoSyncAt: 5000,
            files: { "component.tsx": "", "default.tsx": "", "demo.tsx": "", "index.css": "" },
            dependencies: [],
            previewImage: "/api/repo-sync/preview/fresh-synced?v=5000",
            repoSlug: "fresh-synced",
            savedInRepo: true,
          },
        },
      });

      // Stale summary (e.g. from Next.js Router Cache) must NOT downgrade v=5000 to v=2000
      useStudioStore.getState().seedRepoSummaries([
        {
          id: "fresh-synced",
          repoSlug: "fresh-synced",
          repoPath: "registry/components/fresh-synced",
          name: "Fresh Synced",
          description: "",
          category: "Cards",
          isBuiltIn: false,
          createdAt: 1000,
          updatedAt: 2000,
          lastRepoSyncAt: 2000,
          dependencies: [],
          previewImage: "/api/repo-sync/preview/fresh-synced?v=2000",
        },
      ]);

      expect(useStudioStore.getState().userComponents["fresh-synced"].previewImage).toBe(
        "/api/repo-sync/preview/fresh-synced?v=5000"
      );

      // Capturing a new preview locally marks savedInRepo: false so hub refresh won't clobber it
      useStudioStore
        .getState()
        .updateComponentPreview("fresh-synced", "data:image/png;base64,NEW_LOCAL");
      const updated = useStudioStore.getState().userComponents["fresh-synced"];
      expect(updated.savedInRepo).toBe(false);
      expect(updated.previewImage).toBe("data:image/png;base64,NEW_LOCAL");
    } finally {
      useStudioStore.setState({ userComponents: prevComponents });
    }
  });

  it("serves preview route with safe Cache-Control headers for missing, stale, and matching versions", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "cp-preview-route-"));
    const originalCwd = process.cwd;
    process.cwd = () => tmpDir;

    try {
      const slug = "test-preview-widget";
      const compDir = path.join(tmpDir, "registry", "components", slug);
      await fs.mkdir(compDir, { recursive: true });
      const pngBytes = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]);
      await fs.writeFile(path.join(compDir, "preview.png"), pngBytes);
      await fs.writeFile(
        path.join(compDir, "manifest.json"),
        JSON.stringify({ id: slug, slug, lastRepoSyncAt: 1000, updatedAt: 1000 }),
        "utf-8"
      );

      // 1. Matching version => immutable
      const matchRes = await GET_PREVIEW(
        new NextRequest(`http://localhost:3000/api/repo-sync/preview/${slug}?v=1000`),
        { params: Promise.resolve({ slug }) }
      );
      expect(matchRes.status).toBe(200);
      expect(matchRes.headers.get("cache-control")).toContain("immutable");

      // 2. Requested version newer than disk version => never cache as immutable
      const staleRes = await GET_PREVIEW(
        new NextRequest(`http://localhost:3000/api/repo-sync/preview/${slug}?v=9999`),
        { params: Promise.resolve({ slug }) }
      );
      expect(staleRes.status).toBe(200);
      expect(staleRes.headers.get("cache-control")).not.toContain("immutable");

      // 3. Missing component preview => 404 with no-store
      const missingSlug = "nonexistent-preview-widget";
      const missingRes = await GET_PREVIEW(
        new NextRequest(`http://localhost:3000/api/repo-sync/preview/${missingSlug}?v=1000`),
        { params: Promise.resolve({ slug: missingSlug }) }
      );
      expect(missingRes.status).toBe(404);
      expect(missingRes.headers.get("cache-control")).toContain("no-store");
    } finally {
      process.cwd = originalCwd;
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
