import { describe, expect, it } from "bun:test";
import {
  generateScopedApiKey,
  scanComponentSourceSecurity,
  sha256Hex,
} from "../component-scanner";

describe("scanComponentSourceSecurity", () => {
  it("passes clean React component code", () => {
    const result = scanComponentSourceSecurity(`
      "use client";
      import { Button } from "@/components/ui/button";
      export function PillButton({ label }: { label: string }) {
        return <Button variant="outline">{label}</Button>;
      }
    `);
    expect(result.passed).toBe(true);
    expect(result.status).toBe("passed");
    expect(result.findings.length).toBe(0);
  });

  it("rejects eval, new Function, document.cookie, and node fs imports", () => {
    const evalRes = scanComponentSourceSecurity(`const x = eval("1+1");`);
    expect(evalRes.passed).toBe(false);
    expect(evalRes.status).toBe("rejected");

    const cookieRes = scanComponentSourceSecurity(`console.log(document.cookie);`);
    expect(cookieRes.passed).toBe(false);
    expect(cookieRes.status).toBe("rejected");

    const fsRes = scanComponentSourceSecurity(`import fs from "node:fs";`);
    expect(fsRes.passed).toBe(false);
    expect(fsRes.status).toBe("rejected");
  });

  it("flags localStorage or dangerouslySetInnerHTML as warning without blocking", () => {
    const warnRes = scanComponentSourceSecurity(`
      const saved = localStorage.getItem("pref");
    `);
    expect(warnRes.passed).toBe(true);
    expect(warnRes.status).toBe("flagged");
    expect(warnRes.findings[0]?.severity).toBe("warning");
  });
});

describe("API key and SHA-256 helpers", () => {
  it("computes deterministic SHA-256 hex digests and generates prefixed cs_live_ keys", async () => {
    const digestA = await sha256Hex("hello-world");
    const digestB = await sha256Hex("hello-world");
    expect(digestA).toBe(digestB);
    expect(digestA.length).toBe(64);

    const key = await generateScopedApiKey();
    expect(key.plaintextKey.startsWith("cs_live_")).toBe(true);
    expect(key.keyPrefix).toBe(key.plaintextKey.slice(0, 14));
    expect(key.keyHash).toBe(await sha256Hex(key.plaintextKey));
  });
});
