import { describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/cli/publish-jobs/route";
import { GET } from "@/app/api/cli/publish-jobs/[token]/route";
import {
  buildPublishDependencyMap,
  ensurePublishDescription,
  normalizeComponentRef,
  normalizePublishTags,
  normalizeWebsiteUrl,
} from "@/lib/cli/publish-job";

describe("lib/cli/publish-job helpers", () => {
  it("ensures >= 10 char descriptions", () => {
    expect(ensurePublishDescription("", "Hero Card").length).toBeGreaterThanOrEqual(10);
    expect(ensurePublishDescription("Short", "Hero Card").length).toBeGreaterThanOrEqual(10);
    expect(
      ensurePublishDescription("Animated hero card with spotlight effect", "Hero Card")
    ).toBe("Animated hero card with spotlight effect");
  });

  it("normalizes tags and builds dependency map", () => {
    expect(normalizePublishTags(" Button, UI Kit, button, Animation ")).toEqual([
      "button",
      "ui-kit",
      "animation",
    ]);

    const deps = buildPublishDependencyMap(
      `import { motion } from "framer-motion"; import { Check } from "lucide-react";`,
      `import React from "react";`,
      ["clsx@2.1.1"]
    );
    expect(deps["framer-motion"]).toBe("^11.11.17");
    expect(deps["lucide-react"]).toBe("^0.475.0");
    expect(deps.clsx).toBe("2.1.1");
    expect(deps.react).toBeUndefined();
    expect(normalizeComponentRef("42")).toBe("component:42");
    expect(normalizeComponentRef("component:99")).toBe("component:99");
    expect(normalizeComponentRef("abc")).toBeUndefined();
    expect(normalizeWebsiteUrl("https://cp.flinkeo.online")).toBe("https://cp.flinkeo.online/");
    expect(normalizeWebsiteUrl("javascript:alert(1)")).toBeUndefined();
  });
});

describe("/api/cli/publish-jobs single-use flow", () => {
  it("creates a job via POST and consumes it once via GET", async () => {
    const postReq = new NextRequest("http://localhost:3000/api/cli/publish-jobs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
        Host: "localhost:3000",
      },
      body: JSON.stringify({
        name: "Magnetic Button",
        slug: "magnetic-button",
        title: "Magnetic Button",
        description: "Interactive magnetic button with spring physics.",
        tags: ["button", "animation"],
        visibility: "published",
        registry: "blocks",
        mode: "auto",
        submitToCatalog: true,
        componentRef: "component:15",
        websiteUrl: "https://cp.flinkeo.online",
        componentCode: "export function MagneticButton() { return <button />; }",
        demoCode: "",
      }),
    });

    const postRes = await POST(postReq);
    expect(postRes.status).toBe(201);
    const postBody = (await postRes.json()) as {
      success: boolean;
      token: string;
    };
    expect(postBody.success).toBe(true);
    expect(postBody.token.length).toBeGreaterThanOrEqual(16);

    const getReq1 = new NextRequest(
      `http://localhost:3000/api/cli/publish-jobs/${postBody.token}`
    );
    const getRes1 = await GET(getReq1, {
      params: Promise.resolve({ token: postBody.token }),
    });
    expect(getRes1.status).toBe(200);
    const getBody1 = (await getRes1.json()) as {
      success: boolean;
      job: {
        payload: {
          slug: string;
          tags: string[];
          registry: string;
          submitToCatalog: boolean;
          componentRef?: string;
          websiteUrl?: string;
        };
      };
    };
    expect(getBody1.success).toBe(true);
    expect(getBody1.job.payload.slug).toBe("magnetic-button");
    expect(getBody1.job.payload.tags).toEqual(["button", "animation"]);
    expect(getBody1.job.payload.registry).toBe("blocks");
    expect(getBody1.job.payload.submitToCatalog).toBe(true);
    expect(getBody1.job.payload.componentRef).toBe("component:15");
    expect(getBody1.job.payload.websiteUrl).toBe("https://cp.flinkeo.online");

    // Second consume attempt must return 404 (single-use)
    const getReq2 = new NextRequest(
      `http://localhost:3000/api/cli/publish-jobs/${postBody.token}`
    );
    const getRes2 = await GET(getReq2, {
      params: Promise.resolve({ token: postBody.token }),
    });
    expect(getRes2.status).toBe(404);
  });

  it("blocks cross-origin POST requests", async () => {
    const postReq = new NextRequest("http://localhost:3000/api/cli/publish-jobs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example.com",
        Host: "localhost:3000",
      },
      body: JSON.stringify({}),
    });
    const postRes = await POST(postReq);
    expect(postRes.status).toBe(403);
  });
});
