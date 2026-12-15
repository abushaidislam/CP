import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { compileSandboxHtml } from "../sandbox-compiler";
import {
  buildStandalonePreviewHref,
  getConfiguredSandboxOrigin,
  getSandboxPostMessageTargetOrigin,
  isTrustedSandboxEventOrigin,
  parseSandboxInboundMessage,
  PREVIEW_ROUTE_CSP,
  SANDBOX_CSP_META,
} from "../sandbox-security";

describe("Isolated Preview Sandbox Security & Hardened Bridge", () => {
  const originalSandboxOrigin = process.env.NEXT_PUBLIC_SANDBOX_ORIGIN;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SANDBOX_ORIGIN;
  });

  afterEach(() => {
    if (originalSandboxOrigin !== undefined) {
      process.env.NEXT_PUBLIC_SANDBOX_ORIGIN = originalSandboxOrigin;
    } else {
      delete process.env.NEXT_PUBLIC_SANDBOX_ORIGIN;
    }
  });

  it("embeds strict Content-Security-Policy meta tag in compiled sandbox HTML", () => {
    expect(SANDBOX_CSP_META).toContain("object-src 'none'");
    expect(SANDBOX_CSP_META).toContain("base-uri 'none'");
    expect(SANDBOX_CSP_META).toContain("form-action 'none'");
    expect(PREVIEW_ROUTE_CSP).toContain("frame-ancestors 'self'");

    const compiled = compileSandboxHtml(
      `export default function DemoCard() { return <div>Hello</div>; }`,
      `import DemoCard from "../components/ui/component"; export default function Demo() { return <DemoCard />; }`,
      "",
      [],
      "dark",
      "dark"
    );

    expect(compiled.error).toBeNull();
    expect(compiled.html).toContain(
      `<meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP_META}" />`
    );
    expect(compiled.html).toContain("window.parent && window.parent !== window");
  });

  it("resolves standalone preview hrefs for single-origin and isolated sandbox domains", () => {
    expect(getConfiguredSandboxOrigin()).toBeNull();
    expect(buildStandalonePreviewHref("hero-card", "dark")).toBe(
      "/preview/hero-card?theme=dark"
    );
    expect(getSandboxPostMessageTargetOrigin()).toBe("*");

    process.env.NEXT_PUBLIC_SANDBOX_ORIGIN = "https://sandbox.flinkeo.online/";
    expect(getConfiguredSandboxOrigin()).toBe("https://sandbox.flinkeo.online");
    expect(buildStandalonePreviewHref("hero-card", "light")).toBe(
      "https://sandbox.flinkeo.online/preview/hero-card?theme=light"
    );
    expect(
      getSandboxPostMessageTargetOrigin(
        "https://sandbox.flinkeo.online/preview/hero-card"
      )
    ).toBe("https://sandbox.flinkeo.online");
  });

  it("validates inbound postMessage origins cleanly", () => {
    expect(isTrustedSandboxEventOrigin("null", "https://cp.flinkeo.online")).toBe(
      true
    );
    expect(
      isTrustedSandboxEventOrigin(
        "https://cp.flinkeo.online",
        "https://cp.flinkeo.online"
      )
    ).toBe(true);
    expect(
      isTrustedSandboxEventOrigin(
        "https://evil.attacker",
        "https://cp.flinkeo.online"
      )
    ).toBe(false);

    process.env.NEXT_PUBLIC_SANDBOX_ORIGIN = "https://sandbox.flinkeo.online";
    expect(
      isTrustedSandboxEventOrigin(
        "https://sandbox.flinkeo.online",
        "https://cp.flinkeo.online"
      )
    ).toBe(true);
  });

  it("enforces strict Zod schema validation and rejects XSS dataUrls in PREVIEW_CAPTURED", () => {
    const validCapture = parseSandboxInboundMessage({
      type: "PREVIEW_CAPTURED",
      componentId: "hero-card",
      dataUrl: "data:image/png;base64,iVBORw0KGgo=",
    });
    expect(validCapture).not.toBeNull();

    const failedCapture = parseSandboxInboundMessage({
      type: "PREVIEW_CAPTURED",
      componentId: "hero-card",
      dataUrl: null,
      error: "Skipped\x00 capture",
    });
    expect(failedCapture).toEqual({
      type: "PREVIEW_CAPTURED",
      componentId: "hero-card",
      dataUrl: null,
      error: "Skipped capture",
    });

    // Reject javascript:, text/html, and SVG data URIs
    expect(
      parseSandboxInboundMessage({
        type: "PREVIEW_CAPTURED",
        componentId: "hero-card",
        dataUrl: "javascript:alert(document.cookie)",
      })
    ).toBeNull();
    expect(
      parseSandboxInboundMessage({
        type: "PREVIEW_CAPTURED",
        componentId: "hero-card",
        dataUrl: "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
      })
    ).toBeNull();
    expect(
      parseSandboxInboundMessage({
        type: "PREVIEW_CAPTURED",
        componentId: "hero-card",
        dataUrl: "data:image/svg+xml;base64,PHN2Zz4=",
      })
    ).toBeNull();

    // Strip control chars on console logs
    const consoleMsg = parseSandboxInboundMessage({
      type: "SANDBOX_CONSOLE",
      level: "log",
      message: "Rendered\x00 cleanly",
    });
    expect(consoleMsg).toEqual({
      type: "SANDBOX_CONSOLE",
      level: "log",
      message: "Rendered cleanly",
    });

    // Allow RESOLVE_CAPTURE_IMAGES bridge requests within bounds
    const resolveReq = parseSandboxInboundMessage({
      type: "RESOLVE_CAPTURE_IMAGES",
      requestId: "imgreq_123",
      urls: ["https://images.unsplash.com/photo-1.jpg"],
    });
    expect(resolveReq).toEqual({
      type: "RESOLVE_CAPTURE_IMAGES",
      requestId: "imgreq_123",
      urls: ["https://images.unsplash.com/photo-1.jpg"],
    });

    // Reject unknown message types
    expect(
      parseSandboxInboundMessage({
        type: "STEAL_COOKIE",
        payload: "x",
      })
    ).toBeNull();
  });
});
