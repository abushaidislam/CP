import { describe, it, expect } from "bun:test";
import { spawn } from "child_process";
import { APP_VERSION } from "@/lib/app-version";

describe("Stdio MCP Server Protocol", () => {
  it("should initialize and respond to tools/list and normalized tools/call via JSON-RPC over stdio", async () => {
      const proc = spawn("bun", ["run", "scripts/mcp-server.ts"], {
        cwd: process.cwd(),
        env: process.env,
        stdio: ["pipe", "pipe", "pipe"],
      });

      let stdoutData = "";
      const listeners: Array<() => void> = [];
      proc.stdout.on("data", (chunk) => {
        stdoutData += chunk.toString("utf-8");
        listeners.forEach((fn) => fn());
      });

      const waitForStdout = (predicate: (text: string) => boolean, timeoutMs = 8000) =>
        new Promise<void>((resolve, reject) => {
          if (predicate(stdoutData)) {
            resolve();
            return;
          }
          const timer = setTimeout(() => {
            reject(new Error(`Timed out waiting for MCP stdio output. Got: ${stdoutData}`));
          }, timeoutMs);
          const check = () => {
            if (predicate(stdoutData)) {
              clearTimeout(timer);
              resolve();
            }
          };
          listeners.push(check);
        });

      try {
        // 1. Send JSON-RPC initialize request
        const initRequest = {
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2024-11-05",
            capabilities: {},
            clientInfo: {
              name: "test-client",
              version: "1.0.0",
            },
          },
        };

        proc.stdin.write(JSON.stringify(initRequest) + "\n");
        await waitForStdout((t) => t.includes('"jsonrpc":"2.0"') && t.includes("component-studio-mcp"));

        expect(stdoutData).toContain('"jsonrpc":"2.0"');
        expect(stdoutData).toContain("component-studio-mcp");
        expect(stdoutData).toContain(APP_VERSION);

        // 2. Send tools/list request
        const toolsRequest = {
          jsonrpc: "2.0",
          id: 2,
          method: "tools/list",
          params: {},
        };

        proc.stdin.write(JSON.stringify(toolsRequest) + "\n");
        await waitForStdout((t) => t.includes("validate_component"));

        expect(stdoutData).toContain("create_component");
        expect(stdoutData).toContain("get_component");
        expect(stdoutData).toContain("list_components");
        expect(stdoutData).toContain("componentType");
        expect(stdoutData).toContain("update_component");
        expect(stdoutData).toContain("delete_component");
        expect(stdoutData).toContain("manage_versions");
        expect(stdoutData).toContain("patch_component");
        expect(stdoutData).toContain("diff_versions");
        expect(stdoutData).toContain("validate_component");

        // 3. Send tools/call list_components with snake_case component_type and comma-separated tags
        const listCallRequest = {
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "list_components",
            arguments: {
              component_type: "button",
              tags: "button, shimmer",
              limit: 5,
            },
          },
        };

        proc.stdin.write(JSON.stringify(listCallRequest) + "\n");
        await waitForStdout((t) => t.includes('"id":3'));

        const callResponseLine = stdoutData
          .split(/\r?\n/)
          .find((line) => line.includes('"id":3'));
        expect(callResponseLine).toBeDefined();
        const callResponse = JSON.parse(callResponseLine!) as {
          result?: { isError?: boolean; content?: Array<{ text?: string }> };
        };
        expect(callResponse.result?.isError).not.toBe(true);
        const listPayload = JSON.parse(callResponse.result?.content?.[0]?.text || "{}") as {
          availableTypes?: Record<string, number>;
          availableTags?: Array<{ tag: string; count: number }>;
          components?: Array<{ componentType: string }>;
        };
        expect(listPayload.availableTypes).toBeDefined();
        expect(Array.isArray(listPayload.availableTags)).toBe(true);
        expect((listPayload.components || []).length).toBeGreaterThan(0);
        for (const comp of listPayload.components || []) {
          expect(comp.componentType).toBe("Button");
        }
      } finally {
        proc.kill();
      }
  }, { timeout: 15000 });
});
