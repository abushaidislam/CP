import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { GET, POST, DELETE as DELETE_HANDLER, OPTIONS } from "@/app/api/mcp/route";
import { NextRequest } from "next/server";

describe("HTTP / SSE MCP & Gemini Connector Endpoint (/api/mcp)", () => {
  const originalKey = process.env.MCP_API_KEY;

  beforeEach(() => {
    delete process.env.MCP_API_KEY;
  });

  afterEach(() => {
    if (originalKey !== undefined) {
      process.env.MCP_API_KEY = originalKey;
    } else {
      delete process.env.MCP_API_KEY;
    }
  });

  it("should return MCP server info and tools on GET /api/mcp", async () => {
    const req = new NextRequest("http://localhost:3000/api/mcp");
    const res = await GET(req);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.server.name).toBe("component-studio-mcp");
    expect(body.tools.length).toBe(9);
    expect(body.tools.some((t: { name: string }) => t.name === "create_component")).toBe(true);
    expect(body.tools.some((t: { name: string }) => t.name === "manage_versions")).toBe(true);
    expect(body.tools.some((t: { name: string }) => t.name === "patch_component")).toBe(true);
    expect(body.tools.some((t: { name: string }) => t.name === "diff_versions")).toBe(true);
    expect(body.tools.some((t: { name: string }) => t.name === "validate_component")).toBe(true);
  });

  it("should return Gemini-compatible function declarations on GET /api/mcp?format=gemini", async () => {
    const req = new NextRequest("http://localhost:3000/api/mcp?format=gemini");
    const res = await GET(req);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.functionDeclarations)).toBe(true);
    expect(body.functionDeclarations.length).toBe(9);
    expect(body.functionDeclarations[0].parameters).toBeDefined();
  });

  it("should handle MCP JSON-RPC initialize and tools/list on POST /api/mcp", async () => {
    const initReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 10,
        method: "initialize",
        params: {},
      }),
    });

    const initRes = await POST(initReq);
    expect(initRes.status).toBe(200);
    const initBody = await initRes.json();
    expect(initBody.id).toBe(10);
    expect(initBody.result.serverInfo.name).toBe("component-studio-mcp");

    const toolsReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 11,
        method: "tools/list",
        params: {},
      }),
    });

    const toolsRes = await POST(toolsReq);
    expect(toolsRes.status).toBe(200);
    const toolsBody = await toolsRes.json();
    expect(toolsBody.result.tools.length).toBe(9);
    expect(toolsBody.result.tools.some((t: { name: string }) => t.name === "manage_versions")).toBe(true);
    expect(toolsBody.result.tools.some((t: { name: string }) => t.name === "patch_component")).toBe(true);
  });

  it("should handle direct Gemini functionCall format on POST /api/mcp", async () => {
    const req = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        functionCall: {
          name: "list_components",
          args: { limit: 5, component_type: "button", tags: "button, shimmer" },
        },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.functionResponse).toBeDefined();
    expect(body.functionResponse.name).toBe("list_components");
    expect(body.functionResponse.response.components).toBeDefined();
    expect(body.functionResponse.response.availableTypes).toBeDefined();
    expect(Array.isArray(body.functionResponse.response.availableTags)).toBe(true);
    for (const comp of body.functionResponse.response.components) {
      expect(comp.componentType).toBe("Button");
    }
  });

  it("should enforce authentication when MCP_API_KEY is configured", async () => {
    process.env.MCP_API_KEY = "test-secret-key-123";

    // Unauthorized request
    const unauthReq = new NextRequest("http://localhost:3000/api/mcp");
    const unauthRes = await GET(unauthReq);
    expect(unauthRes.status).toBe(401);

    // Authorized request with Bearer token
    const authReq = new NextRequest("http://localhost:3000/api/mcp", {
      headers: { Authorization: "Bearer test-secret-key-123" },
    });
    const authRes = await GET(authReq);
    expect(authRes.status).toBe(200);

    // Authorized request with custom header x-mcp-key
    const headerReq = new NextRequest("http://localhost:3000/api/mcp", {
      headers: { "x-mcp-key": "test-secret-key-123" },
    });
    const headerRes = await GET(headerReq);
    expect(headerRes.status).toBe(200);
  });

  it("should negotiate Streamable HTTP 2025-03-26, return session headers, handle ping, 202 notifications, and DELETE termination", async () => {
    const initReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-03-26" },
      }),
    });

    const initRes = await POST(initReq);
    expect(initRes.status).toBe(200);
    const sessionId = initRes.headers.get("Mcp-Session-Id");
    expect(sessionId).toBeTruthy();
    expect(initRes.headers.get("MCP-Protocol-Version")).toBe("2025-03-26");
    const initBody = await initRes.json();
    expect(initBody.result.protocolVersion).toBe("2025-03-26");

    // Legacy 2024-11-05 fallback negotiation
    const legacyInitReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "initialize",
        params: { protocolVersion: "2024-11-05" },
      }),
    });
    const legacyRes = await POST(legacyInitReq);
    expect(legacyRes.status).toBe(200);
    const legacyBody = await legacyRes.json();
    expect(legacyBody.result.protocolVersion).toBe("2024-11-05");

    // notifications/initialized -> 202 Accepted with empty body
    const notifReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Mcp-Session-Id": sessionId!,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "notifications/initialized",
      }),
    });
    const notifRes = await POST(notifReq);
    expect(notifRes.status).toBe(202);
    expect(await notifRes.text()).toBe("");

    // ping -> {}
    const pingReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Mcp-Session-Id": sessionId!,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "ping",
      }),
    });
    const pingRes = await POST(pingReq);
    expect(pingRes.status).toBe(200);
    const pingBody = await pingRes.json();
    expect(pingBody.result).toEqual({});

    // DELETE session termination -> 200, then reusing session returns 404
    const delReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "DELETE",
      headers: { "Mcp-Session-Id": sessionId! },
    });
    const delRes = await DELETE_HANDLER(delReq);
    expect(delRes.status).toBe(200);
    const delBody = await delRes.json();
    expect(delBody.terminated).toBe(true);

    const reuseReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Mcp-Session-Id": sessionId!,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 4, method: "ping" }),
    });
    const reuseRes = await POST(reuseReq);
    expect(reuseRes.status).toBe(404);
  });

  it("should expose Streamable HTTP CORS headers and handle JSON-RPC batch requests", async () => {
    const optRes = await OPTIONS();
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get("Access-Control-Allow-Methods")).toContain("DELETE");
    expect(optRes.headers.get("Access-Control-Allow-Headers")).toContain("Mcp-Session-Id");
    expect(optRes.headers.get("Access-Control-Allow-Headers")).toContain("MCP-Protocol-Version");
    expect(optRes.headers.get("Access-Control-Expose-Headers")).toContain("Mcp-Session-Id");

    const batchReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([
        { jsonrpc: "2.0", id: 100, method: "ping" },
        { jsonrpc: "2.0", method: "notifications/initialized" },
        { jsonrpc: "2.0", id: 101, method: "resources/templates/list" },
      ]),
    });
    const batchRes = await POST(batchReq);
    expect(batchRes.status).toBe(200);
    const batchBody = await batchRes.json();
    expect(Array.isArray(batchBody)).toBe(true);
    expect(batchBody.length).toBe(2);
    expect(batchBody[0].id).toBe(100);
    expect(batchBody[0].result).toEqual({});
    expect(batchBody[1].id).toBe(101);
    expect(batchBody[1].result.resourceTemplates[0].uriTemplate).toBe("component://{slug}");
  });

  it("should expose design://guidelines, design://tokens, rich prompts/get, and return HTTP 200 on JSON-RPC errors", async () => {
    const listRes = await POST(
      new NextRequest("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 20, method: "resources/list" }),
      })
    );
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    const uris = listBody.result.resources.map((r: { uri: string }) => r.uri);
    expect(uris).toContain("registry://index");
    expect(uris).toContain("design://guidelines");
    expect(uris).toContain("design://tokens");

    const guidelinesRes = await POST(
      new NextRequest("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 21,
          method: "resources/read",
          params: { uri: "design://guidelines" },
        }),
      })
    );
    expect(guidelinesRes.status).toBe(200);
    const guidelinesBody = await guidelinesRes.json();
    expect(guidelinesBody.result.contents[0].mimeType).toBe("text/markdown");
    expect(guidelinesBody.result.contents[0].text).toContain("use client");

    const tokensRes = await POST(
      new NextRequest("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 22,
          method: "resources/read",
          params: { uri: "design://tokens" },
        }),
      })
    );
    expect(tokensRes.status).toBe(200);
    const tokensBody = await tokensRes.json();
    expect(tokensBody.result.contents[0].mimeType).toBe("application/json");
    expect(JSON.parse(tokensBody.result.contents[0].text).tailwindVersion).toContain("3.x");

    const promptRes = await POST(
      new NextRequest("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 23,
          method: "prompts/get",
          params: { name: "create-component-guidelines" },
        }),
      })
    );
    expect(promptRes.status).toBe(200);
    const promptBody = await promptRes.json();
    const promptText = promptBody.result.messages[0].content.text;
    expect(promptText).toContain("cn(");
    expect(promptText).not.toContain("Tailwind CSS v4");

    // Unknown method returns HTTP 200 with JSON-RPC -32601 error
    const errRes = await POST(
      new NextRequest("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 24, method: "nonexistent/method" }),
      })
    );
    expect(errRes.status).toBe(200);
    const errBody = await errRes.json();
    expect(errBody.error.code).toBe(-32601);
  });

  it("should require explicit confirm on delete_component and explicit name on create_component", async () => {
    const delRes = await POST(
      new NextRequest("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 30,
          method: "tools/call",
          params: {
            name: "delete_component",
            arguments: { slug: "some-nonexistent-slug" },
          },
        }),
      })
    );
    expect(delRes.status).toBe(200);
    const delBody = await delRes.json();
    expect(delBody.result.isError).toBe(true);
    expect(delBody.result.content[0].text).toContain("confirm");

    const createRes = await POST(
      new NextRequest("http://localhost:3000/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 31,
          method: "tools/call",
          params: {
            name: "create_component",
            arguments: { componentCode: "export function X() { return <div />; }" },
          },
        }),
      })
    );
    expect(createRes.status).toBe(200);
    const createBody = await createRes.json();
    expect(createBody.result.isError).toBe(true);
    expect(createBody.result.content[0].text).toContain("name");
  });
});
