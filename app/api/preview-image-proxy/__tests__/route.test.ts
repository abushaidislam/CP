import { describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { POST, validateExternalImageUrl } from "../route";

describe("/api/preview-image-proxy", () => {
  it("accepts public https/http image URLs and rejects private/loopback/non-http SSRF targets", () => {
    expect(
      validateExternalImageUrl("https://images.unsplash.com/photo-1580489944761-15a19d654956?w=160")
    ).not.toBeNull();
    expect(validateExternalImageUrl("http://cdn.example.com/avatar.png")).not.toBeNull();

    expect(validateExternalImageUrl("http://localhost:3000/secret.png")).toBeNull();
    expect(validateExternalImageUrl("http://127.0.0.1/admin.png")).toBeNull();
    expect(validateExternalImageUrl("http://169.254.169.254/latest/meta-data/")).toBeNull();
    expect(validateExternalImageUrl("http://10.0.0.5/internal.png")).toBeNull();
    expect(validateExternalImageUrl("http://192.168.1.1/router.png")).toBeNull();
    expect(validateExternalImageUrl("http://172.16.0.10/intranet.png")).toBeNull();
    expect(validateExternalImageUrl("http://[::1]/loopback.png")).toBeNull();
    expect(validateExternalImageUrl("http://[::ffff:127.0.0.1]/mapped.png")).toBeNull();
    expect(validateExternalImageUrl("file:///etc/passwd")).toBeNull();
    expect(validateExternalImageUrl("https://user:pass@example.com/img.png")).toBeNull();
  });

  it("rejects cross-origin POST requests", async () => {
    const req = new NextRequest("https://cp.flinkeo.online/api/preview-image-proxy", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.attacker",
        host: "cp.flinkeo.online",
      },
      body: JSON.stringify({ urls: ["https://images.unsplash.com/photo-1.jpg"] }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("rejects empty or invalid URL arrays on same-origin POST", async () => {
    const req = new NextRequest("https://cp.flinkeo.online/api/preview-image-proxy", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://cp.flinkeo.online",
        host: "cp.flinkeo.online",
      },
      body: JSON.stringify({ urls: [] }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
