import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  isOriginAllowed,
  verifyPairingCode,
} from "../src/config.js";
import {
  buildMinimalPackageJson,
  buildTwentyFirstPublishArgs,
  normalizeDemoImports,
  parseTwentyFirstOutput,
  runPublishJob,
} from "../src/publish-runner.js";
import { validatePublishPayload } from "../src/types.js";

describe("validatePublishPayload", () => {
  it("rejects path traversal or invalid slug", () => {
    expect(() =>
      validatePublishPayload({
        name: "Bad",
        slug: "../etc/passwd",
        componentCode: "export function Bad() { return null; }",
      })
    ).toThrow(/slug/i);
  });

  it("normalizes tags and pads short descriptions to >= 10 chars", () => {
    const payload = validatePublishPayload({
      name: "Glow Button",
      slug: "glow-button",
      title: "Glow Button",
      description: "short",
      tags: [" Button ", "ANIMATION", "button", "UI Kit"],
      visibility: "private",
      componentCode: "export function GlowButton() { return <button />; }",
      demoCode: "",
    });

    expect(payload.description.length).toBeGreaterThanOrEqual(10);
    expect(payload.tags).toEqual(["button", "animation", "ui-kit"]);
    expect(payload.visibility).toBe("private");
    expect(payload.mode).toBe("draft");

    const autoPayload = validatePublishPayload({
      name: "Glow Button",
      slug: "glow-button",
      mode: "auto",
      componentCode: "export function GlowButton() { return <button />; }",
    });
    expect(autoPayload.mode).toBe("auto");
  });
});

describe("normalizeDemoImports", () => {
  it("rewrites Component Studio component imports to sibling slug without touching other ui primitives", () => {
    const input = [
      `import { Button } from "@/components/ui/button";`,
      `import { GlowCard } from "@/components/ui/component";`,
      `import { Helper } from "./component";`,
    ].join("\n");

    const output = normalizeDemoImports(input, "glow-card");
    expect(output).toContain(`import { Button } from "@/components/ui/button";`);
    expect(output).toContain(`import { GlowCard } from "./glow-card";`);
    expect(output).toContain(`import { Helper } from "./glow-card";`);
  });
});

describe("buildMinimalPackageJson & buildTwentyFirstPublishArgs", () => {
  it("includes detected dependencies and exact 21st publish flags", () => {
    const pkg = JSON.parse(
      buildMinimalPackageJson("glow-card", { "framer-motion": "^12.0.0" })
    ) as { dependencies: Record<string, string> };
    expect(pkg.dependencies["framer-motion"]).toBe("^12.0.0");
    expect(pkg.dependencies.react).toBeDefined();

    const payload = validatePublishPayload({
      name: "Glow Card",
      slug: "glow-card",
      description: "Animated glassmorphic card component",
      tags: ["card", "glass"],
      visibility: "published",
      librarySlug: "acme-ui",
      componentRef: "42",
      websiteUrl: "https://example.com/glow",
      mode: "auto",
      submitToCatalog: true,
      componentCode: "export function GlowCard() {}",
      demoCode: "export default function Demo() {}",
    });

    const args = buildTwentyFirstPublishArgs({
      payload,
      compFilePath: "/tmp/glow-card.tsx",
      demoFilePath: "/tmp/glow-card-demo.tsx",
    });

    expect(args).toContain("publish");
    expect(args).toContain("--auto");
    expect(args).not.toContain("--prepare");
    expect(args).toContain("--no-open");
    expect(args).toContain("--json");
    expect(args).toContain("--tags");
    expect(args).toContain("card,glass");
    expect(args).toContain("--to");
    expect(args).toContain("acme-ui");
    expect(args).toContain("--component");
    expect(args).toContain("component:42");
    expect(args).toContain("--website");
    expect(args).toContain("https://example.com/glow");
    expect(args).toContain("--demo");
    expect(args).toContain("/tmp/glow-card-demo.tsx");

    const draftArgs = buildTwentyFirstPublishArgs({
      payload: { ...payload, mode: "draft" },
      compFilePath: "/tmp/glow-card.tsx",
    });
    expect(draftArgs).toContain("--prepare");
    expect(draftArgs).not.toContain("--auto");
  });
});

describe("parseTwentyFirstOutput", () => {
  it("extracts published URL and install ref from --json output", () => {
    const stdout = [
      "Preparing media...",
      JSON.stringify({
        state: "published",
        component_id: 42,
        url: "https://21st.dev/user/glow-card",
        install_ref: "user/glow-card",
      }),
    ].join("\n");

    const parsed = parseTwentyFirstOutput(stdout, "", 0);
    expect(parsed.state).toBe("published");
    expect(parsed.url).toBe("https://21st.dev/user/glow-card");
    expect(parsed.componentId).toBe(42);
    expect(parsed.installRef).toBe("user/glow-card");
  });

  it("extracts draft URLs when state is draft", () => {
    const stdout = JSON.stringify({
      state: "draft",
      draft_id: "12345678-1234-4234-8234-1234567890ab",
      editor_url: "https://21st.dev/studio/draft/1234",
      review_url: "https://21st.dev/review/1234",
    });

    const parsed = parseTwentyFirstOutput(stdout, "", 0);
    expect(parsed.state).toBe("draft");
    expect(parsed.url).toBe("https://21st.dev/review/1234");
    expect(parsed.editorUrl).toBe("https://21st.dev/studio/draft/1234");
  });

  it("formats helpful login message on exit code 3", () => {
    const parsed = parseTwentyFirstOutput("", "Unauthorized", 3);
    expect(parsed.state).toBe("failed");
    expect(parsed.message).toContain("21st login");
  });
});

describe("security helpers", () => {
  it("verifies pairing code in constant time", () => {
    expect(verifyPairingCode("CS-1234-5678-ABCD-EF01", "CS-1234-5678-ABCD-EF01")).toBe(true);
    expect(verifyPairingCode("CS-1234-5678-ABCD-EF01", "CS-0000-0000-0000-0000")).toBe(false);
    expect(verifyPairingCode("CS-1234", "")).toBe(false);
  });

  it("validates origin allowlist", () => {
    expect(isOriginAllowed("http://localhost:3000")).toBe(true);
    expect(isOriginAllowed("http://127.0.0.1:3000")).toBe(true);
    expect(isOriginAllowed("https://cp-studio.workers.dev")).toBe(true);
    expect(isOriginAllowed("https://evil.example.com")).toBe(false);
    expect(isOriginAllowed("https://studio.example.com", ["https://studio.example.com"])).toBe(true);
  });
});

describe("runPublishJob end-to-end with mock 21st CLI", () => {
  it("writes files, invokes mock 21st CLI, parses result, and cleans up temp dir", async () => {
    const mockDir = fs.mkdtempSync(path.join(os.tmpdir(), "cstudio-mock-21st-"));
    const mockBin = path.join(mockDir, "mock-21st.mjs");
    fs.writeFileSync(
      mockBin,
      `
import fs from "node:fs";
import path from "node:path";
const args = process.argv.slice(2);
if (args[0] === "submit") {
  console.log(args[1] + ": pending review");
  process.exit(0);
}
const compPath = args[1];
const demoIdx = args.indexOf("--demo");
const demoPath = demoIdx >= 0 ? args[demoIdx + 1] : null;
const compExists = fs.existsSync(compPath);
const demoContent = demoPath ? fs.readFileSync(demoPath, "utf8") : "";
const pkgExists = fs.existsSync(path.join(process.cwd(), "package.json"));
if (!compExists || !pkgExists || !demoContent.includes("./test-pill")) {
  console.error("Missing expected files or import rewrite");
  process.exit(5);
}
console.log(JSON.stringify({
  state: "published",
  component_id: 99,
  url: "https://21st.dev/demo/test-pill",
  install_ref: "demo/test-pill"
}));
`,
      "utf8"
    );

    const prevEnv = process.env["21ST_CLI_BIN"];
    process.env["21ST_CLI_BIN"] = mockBin;

    try {
      const payload = validatePublishPayload({
        name: "Test Pill",
        slug: "test-pill",
        description: "Interactive pill badge for testing publish",
        tags: ["badge", "pill"],
        visibility: "published",
        mode: "auto",
        submitToCatalog: true,
        componentCode: "export function TestPill() { return <span />; }",
        demoCode: `import { TestPill } from "@/components/ui/component"; export default function Demo() { return <TestPill />; }`,
        dependencies: { "lucide-react": "^1.0.0" },
      });

      const { result, workDir, cleanedUp } = await runPublishJob(payload);
      expect(result.state).toBe("published");
      expect(result.url).toBe("https://21st.dev/demo/test-pill");
      expect(result.installRef).toBe("demo/test-pill");
      expect(result.catalogSubmitted).toBe(true);
      expect(result.catalogMessage).toContain("test-pill: pending review");
      expect(cleanedUp).toBe(true);
      expect(fs.existsSync(workDir)).toBe(false);
    } finally {
      if (prevEnv === undefined) delete process.env["21ST_CLI_BIN"];
      else process.env["21ST_CLI_BIN"] = prevEnv;
      fs.rmSync(mockDir, { recursive: true, force: true });
    }
  });
});
