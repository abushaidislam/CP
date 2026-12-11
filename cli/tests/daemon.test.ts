import { afterEach, describe, expect, it } from "bun:test";
import fs from "node:fs";
import type http from "node:http";
import os from "node:os";
import path from "node:path";
import { startDaemonServer } from "../src/daemon.js";

describe("cstudio daemon server", () => {
  const servers: http.Server[] = [];
  const tempDirs: string[] = [];

  afterEach(async () => {
    for (const s of servers.splice(0)) {
      await new Promise<void>((resolve) => s.close(() => resolve()));
    }
    for (const d of tempDirs.splice(0)) {
      fs.rmSync(d, { recursive: true, force: true });
    }
  });

  function setupTempConfig(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cstudio-cfg-"));
    tempDirs.push(dir);
    process.env.CSTUDIO_CONFIG_DIR = dir;
    return dir;
  }

  async function waitListening(server: http.Server): Promise<number> {
    await new Promise<void>((resolve) => {
      if (server.listening) return resolve();
      server.once("listening", () => resolve());
    });
    const addr = server.address();
    if (!addr || typeof addr === "string") throw new Error("Expected TCP port");
    return addr.port;
  }

  it("responds to OPTIONS with Private Network Access header and GET /health", async () => {
    setupTempConfig();
    const { server } = startDaemonServer({ port: 0 });
    servers.push(server);
    const port = await waitListening(server);

    const optRes = await fetch(`http://127.0.0.1:${port}/publish`, {
      method: "OPTIONS",
      headers: { Origin: "http://localhost:3000" },
    });
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get("access-control-allow-private-network")).toBe("true");
    expect(optRes.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");

    const healthRes = await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Origin: "http://localhost:3000" },
    });
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as { ok: boolean; originAllowed: boolean };
    expect(health.ok).toBe(true);
    expect(health.originAllowed).toBe(true);
  });

  it("rejects invalid pairing code (401) and disallowed origin (403)", async () => {
    setupTempConfig();
    const { server, pairingCode } = startDaemonServer({ port: 0 });
    servers.push(server);
    const port = await waitListening(server);

    const badOrigin = await fetch(`http://127.0.0.1:${port}/publish`, {
      method: "POST",
      headers: {
        Origin: "https://evil.example.com",
        "Content-Type": "application/json",
        "X-CStudio-Pairing-Code": pairingCode,
      },
      body: JSON.stringify({}),
    });
    expect(badOrigin.status).toBe(403);

    const badCode = await fetch(`http://127.0.0.1:${port}/publish`, {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        "X-CStudio-Pairing-Code": "CS-WRONG-CODE",
      },
      body: JSON.stringify({}),
    });
    expect(badCode.status).toBe(401);
  });

  it("streams NDJSON events and final published URL with valid pairing code", async () => {
    const dir = setupTempConfig();
    const mockBin = path.join(dir, "mock-21st.mjs");
    fs.writeFileSync(
      mockBin,
      `
console.log("Uploading component...");
console.log(JSON.stringify({
  state: "published",
  component_id: 77,
  url: "https://21st.dev/abushaid/aurora-pill",
  install_ref: "abushaid/aurora-pill"
}));
`,
      "utf8"
    );
    const prevEnv = process.env["21ST_CLI_BIN"];
    process.env["21ST_CLI_BIN"] = mockBin;

    try {
      const { server, pairingCode } = startDaemonServer({ port: 0 });
      servers.push(server);
      const port = await waitListening(server);

      const res = await fetch(`http://127.0.0.1:${port}/publish`, {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          "X-CStudio-Pairing-Code": pairingCode,
        },
        body: JSON.stringify({
          name: "Aurora Pill",
          slug: "aurora-pill",
          title: "Aurora Pill",
          description: "Animated aurora pill badge component",
          tags: ["badge", "aurora"],
          visibility: "published",
          mode: "auto",
          componentCode: "export function AuroraPill() { return <div />; }",
          demoCode: "",
        }),
      });

      expect(res.status).toBe(200);
      const text = await res.text();
      const events = text
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line) as { type: string; result?: { state: string; url: string } });

      const finalEvent = events.find((e) => e.type === "result");
      expect(finalEvent?.result?.state).toBe("published");
      expect(finalEvent?.result?.url).toBe("https://21st.dev/abushaid/aurora-pill");
    } finally {
      if (prevEnv === undefined) delete process.env["21ST_CLI_BIN"];
      else process.env["21ST_CLI_BIN"] = prevEnv;
      delete process.env.CSTUDIO_CONFIG_DIR;
    }
  });
});
