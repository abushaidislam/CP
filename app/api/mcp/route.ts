import { createHash, randomUUID, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  componentRegistryService,
  getRecentMcpSyncEvents,
} from "@/lib/mcp/component-service";
import {
  DESIGN_GUIDELINES_RESOURCE_URI,
  DESIGN_TOKENS_RESOURCE_URI,
  getCreateComponentPromptMessages,
  getDesignGuidelinesMarkdown,
  getDesignTokensJson,
} from "@/lib/mcp/design-context";
import {
  createComponentSchema,
  updateComponentSchema,
  getComponentSchema,
  listComponentsSchema,
  deleteComponentSchema,
  manageVersionsSchema,
  validateComponentSchema,
  patchComponentSchema,
  diffVersionsSchema,
  getMcpToolsMetadata,
  formatZodErrorForLlm,
} from "@/lib/mcp/schemas";
import { COMPONENT_TYPES } from "@/lib/registry/taxonomy";
import {
  checkRateLimit,
  getClientIp,
  readJsonWithLimit,
  recordBlockedRequest,
} from "@/lib/security/api-guard";

export const maxDuration = 60;

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-03-26", "2024-11-05"] as const;
const DEFAULT_PROTOCOL_VERSION = "2025-03-26";
const MCP_MAX_BODY_BYTES = 2 * 1024 * 1024;
const MCP_RATE_LIMIT_MAX_PER_MIN = 120;
const MCP_SSE_MAX_LIFETIME_MS = 50_000;
const MCP_MAX_BATCH_SIZE = 50;
const MAX_TERMINATED_SESSIONS = 1000;

const MCP_SERVER_INFO = {
  name: "component-studio-mcp",
  version: "1.1.0",
  protocolVersion: DEFAULT_PROTOCOL_VERSION,
  supportedProtocolVersions: [...SUPPORTED_PROTOCOL_VERSIONS],
  capabilities: {
    tools: { listChanged: false },
    resources: { subscribe: false, listChanged: false },
    prompts: { listChanged: false },
  },
};

const MCP_RESOURCES_METADATA = [
  {
    uri: "registry://index",
    name: "Component Catalog Index",
    description: "Summary list of all components in the Component Studio registry.",
    mimeType: "application/json",
  },
  {
    uri: DESIGN_GUIDELINES_RESOURCE_URI,
    name: "Component Studio & 21st.dev Authoring Guidelines",
    description:
      "Authoritative TSX, demo controls, Tailwind v3 sandbox, and visual craft guidelines.",
    mimeType: "text/markdown",
  },
  {
    uri: DESIGN_TOKENS_RESOURCE_URI,
    name: "Design Tokens & Tailwind v3 Sandbox Theme",
    description:
      "Tailwind v3 Play CDN CSS variables, Studio theme tokens, and sandbox import aliases.",
    mimeType: "application/json",
  },
];

const MCP_RESOURCE_TEMPLATES_METADATA = [
  {
    uriTemplate: "component://{slug}",
    name: "Component Source Package",
    description:
      "Full source code (component.tsx, default.tsx, index.css) and manifest for a component by slug.",
    mimeType: "application/json",
  },
];

const MCP_PROMPTS_METADATA = [
  {
    name: "create-component-guidelines",
    description: "Guidelines and best practices for creating components for Component Studio",
  },
];

const terminatedSessions = new Set<string>();

function markSessionTerminated(sessionId: string): void {
  if (terminatedSessions.size >= MAX_TERMINATED_SESSIONS) {
    const oldest = terminatedSessions.values().next().value;
    if (oldest) {
      terminatedSessions.delete(oldest);
    }
  }
  terminatedSessions.add(sessionId);
}

function timingSafeSecretMatch(candidate: string, expected: string): boolean {
  if (!candidate || !expected) return false;
  const candidateDigest = createHash("sha256").update(candidate, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(candidateDigest, expectedDigest);
}

function checkAuth(req: NextRequest): { authorized: boolean; reason?: string } {
  const configuredKey = process.env.MCP_API_KEY?.trim();
  if (!configuredKey) {
    return { authorized: true }; // No auth required if MCP_API_KEY is unset (standard for local dev)
  }

  const authHeader = req.headers.get("authorization") || "";
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = bearerMatch ? bearerMatch[1].trim() : "";
  const customHeader = req.headers.get("x-mcp-key")?.trim() || "";

  if (
    timingSafeSecretMatch(token, configuredKey) ||
    timingSafeSecretMatch(customHeader, configuredKey)
  ) {
    return { authorized: true };
  }

  recordBlockedRequest();
  return { authorized: false, reason: "Unauthorized: Invalid or missing MCP API Key." };
}

function corsHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, x-mcp-key, Mcp-Session-Id, MCP-Protocol-Version, Accept, Last-Event-ID",
    "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
    ...extra,
  };
}

function enforceMcpRateLimit(req: NextRequest): NextResponse | null {
  const clientIp = getClientIp(req);
  const rateCheck = checkRateLimit(
    clientIp,
    "mcp-api",
    MCP_RATE_LIMIT_MAX_PER_MIN,
    60_000
  );
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please retry shortly." },
      {
        status: 429,
        headers: corsHeaders({
          "Retry-After": String(rateCheck.retryAfterSeconds),
        }),
      }
    );
  }
  return null;
}

function negotiateProtocolVersion(requested?: unknown): string {
  if (typeof requested === "string") {
    const trimmed = requested.trim();
    if (
      SUPPORTED_PROTOCOL_VERSIONS.includes(
        trimmed as (typeof SUPPORTED_PROTOCOL_VERSIONS)[number]
      )
    ) {
      return trimmed;
    }
  }
  return DEFAULT_PROTOCOL_VERSION;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(),
  });
}

/**
 * DELETE /api/mcp
 * Terminates an MCP Streamable HTTP session identified by `Mcp-Session-Id`.
 */
export async function DELETE(req: NextRequest) {
  const rateLimited = enforceMcpRateLimit(req);
  if (rateLimited) return rateLimited;

  const auth = checkAuth(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: 401, headers: corsHeaders() });
  }

  const { searchParams } = new URL(req.url);
  const sessionId =
    req.headers.get("mcp-session-id")?.trim() ||
    searchParams.get("sessionId")?.trim() ||
    "";

  if (!sessionId) {
    return NextResponse.json(
      { error: "Missing Mcp-Session-Id header." },
      { status: 400, headers: corsHeaders() }
    );
  }

  markSessionTerminated(sessionId);

  return NextResponse.json(
    { terminated: true, sessionId },
    {
      status: 200,
      headers: corsHeaders({
        "Mcp-Session-Id": sessionId,
        "MCP-Protocol-Version": negotiateProtocolVersion(
          req.headers.get("mcp-protocol-version")
        ),
      }),
    }
  );
}

/**
 * GET /api/mcp
 * - If ?mode=events: Returns recent MCP live sync events.
 * - If ?format=gemini: Returns Gemini-compatible Function Declarations.
 * - If ?mode=manifest: Returns MCP Server Manifest and available tools/resources metadata.
 * - If Accept header includes text/event-stream or ?transport=sse: Establishes SSE stream.
 * - Otherwise: Returns MCP Server Manifest and available tools/resources metadata.
 */
export async function GET(req: NextRequest) {
  const rateLimited = enforceMcpRateLimit(req);
  if (rateLimited) return rateLimited;

  const auth = checkAuth(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: 401, headers: corsHeaders() });
  }

  const incomingSessionId = req.headers.get("mcp-session-id")?.trim();
  if (incomingSessionId && terminatedSessions.has(incomingSessionId)) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Session terminated." } },
      { status: 404, headers: corsHeaders() }
    );
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format");
  const mode = searchParams.get("mode");
  const transport = searchParams.get("transport");
  const acceptHeader = req.headers.get("accept") || "";

  // 0. Live Sync Events query for Studio & Hub auto-reload (?mode=events&since=...&slug=...)
  if (mode === "events") {
    const since = Number(searchParams.get("since") || "0") || 0;
    const slugFilter = searchParams.get("slug")?.trim() || undefined;
    const events = await getRecentMcpSyncEvents(since, slugFilter);
    return NextResponse.json(
      {
        events,
        serverTime: Date.now(),
      },
      { headers: corsHeaders() }
    );
  }

  const toolsMetadata = getMcpToolsMetadata();

  // 1. Gemini Function Declarations format (?format=gemini)
  if (format === "gemini") {
    const functionDeclarations = toolsMetadata.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
    }));

    return NextResponse.json(
      {
        server: MCP_SERVER_INFO,
        functionDeclarations,
      },
      { headers: corsHeaders() }
    );
  }

  // 2. Explicit JSON manifest (?mode=manifest)
  if (mode === "manifest") {
    return NextResponse.json(
      {
        server: MCP_SERVER_INFO,
        tools: toolsMetadata,
        resources: MCP_RESOURCES_METADATA,
        resourceTemplates: MCP_RESOURCE_TEMPLATES_METADATA,
        prompts: MCP_PROMPTS_METADATA,
      },
      { headers: corsHeaders() }
    );
  }

  // 3. SSE Stream for MCP SSE / Streamable HTTP Clients
  if (transport === "sse" || acceptHeader.includes("text/event-stream")) {
    const sessionId = incomingSessionId || `mcp_sess_${randomUUID()}`;
    const protocolVersion = negotiateProtocolVersion(
      req.headers.get("mcp-protocol-version")
    );
    const encoder = new TextEncoder();

    let pingInterval: ReturnType<typeof setInterval> | null = null;
    let lifetimeTimer: ReturnType<typeof setTimeout> | null = null;
    let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;
    let closed = false;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      if (pingInterval) {
        clearInterval(pingInterval);
        pingInterval = null;
      }
      if (lifetimeTimer) {
        clearTimeout(lifetimeTimer);
        lifetimeTimer = null;
      }
      req.signal.removeEventListener("abort", onAbort);
      if (streamController) {
        try {
          streamController.close();
        } catch {
          // Stream already closed
        }
        streamController = null;
      }
    };

    const onAbort = () => {
      cleanup();
    };

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        streamController = controller;

        // Send initial endpoint announcement per legacy MCP SSE spec
        const postEndpoint = `/api/mcp?sessionId=${encodeURIComponent(sessionId)}`;
        controller.enqueue(encoder.encode(`event: endpoint\ndata: ${postEndpoint}\n\n`));

        // Periodic keep-alive ping
        pingInterval = setInterval(() => {
          if (closed) return;
          try {
            controller.enqueue(encoder.encode(`: ping\n\n`));
          } catch {
            cleanup();
          }
        }, 15_000);

        // Close cleanly before Vercel serverless maxDuration (60s)
        lifetimeTimer = setTimeout(() => {
          cleanup();
        }, MCP_SSE_MAX_LIFETIME_MS);

        if (req.signal.aborted) {
          cleanup();
        } else {
          req.signal.addEventListener("abort", onAbort, { once: true });
        }
      },
      cancel() {
        cleanup();
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders({
          "Mcp-Session-Id": sessionId,
          "MCP-Protocol-Version": protocolVersion,
        }),
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  // 4. Default JSON Server Info & Tool Catalog
  return NextResponse.json(
    {
      server: MCP_SERVER_INFO,
      tools: toolsMetadata,
      resources: MCP_RESOURCES_METADATA,
      resourceTemplates: MCP_RESOURCE_TEMPLATES_METADATA,
      prompts: MCP_PROMPTS_METADATA,
    },
    { headers: corsHeaders() }
  );
}

interface JsonRpcResultPayload {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

interface ProcessedJsonRpcMessage {
  response: JsonRpcResultPayload | null;
  headers?: Record<string, string>;
}

async function processJsonRpcMessage(
  rawMsg: unknown,
  req: NextRequest
): Promise<ProcessedJsonRpcMessage> {
  if (!rawMsg || typeof rawMsg !== "object" || Array.isArray(rawMsg)) {
    return {
      response: {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid Request." },
      },
    };
  }

  const payload = rawMsg as Record<string, unknown>;
  const hasExplicitId =
    Object.prototype.hasOwnProperty.call(payload, "id") && payload.id !== undefined;
  const id = (hasExplicitId ? payload.id : null) as string | number | null;
  const method = typeof payload.method === "string" ? payload.method : "";
  const params =
    payload.params && typeof payload.params === "object" && !Array.isArray(payload.params)
      ? (payload.params as Record<string, unknown>)
      : {};

  // JSON-RPC 2.0 notifications have no `id` (or `id: null` for `notifications/*`)
  const isNotification =
    !hasExplicitId || (payload.id === null && method.startsWith("notifications/"));
  if (isNotification) {
    return { response: null };
  }

  if (!method) {
    return {
      response: {
        jsonrpc: "2.0",
        id,
        error: { code: -32600, message: "Invalid Request: Missing method." },
      },
    };
  }

  try {
    switch (method) {
      case "initialize": {
        const negotiatedVersion = negotiateProtocolVersion(params.protocolVersion);
        const existingSessionId = req.headers.get("mcp-session-id")?.trim();
        const sessionId = existingSessionId || `mcp_sess_${randomUUID()}`;

        return {
          response: {
            jsonrpc: "2.0",
            id,
            result: {
              protocolVersion: negotiatedVersion,
              capabilities: MCP_SERVER_INFO.capabilities,
              serverInfo: {
                name: MCP_SERVER_INFO.name,
                version: MCP_SERVER_INFO.version,
              },
            },
          },
          headers: {
            "Mcp-Session-Id": sessionId,
            "MCP-Protocol-Version": negotiatedVersion,
          },
        };
      }

      case "ping": {
        return {
          response: {
            jsonrpc: "2.0",
            id,
            result: {},
          },
        };
      }

      case "notifications/initialized":
      case "notifications/cancelled": {
        return {
          response: {
            jsonrpc: "2.0",
            id,
            result: {},
          },
        };
      }

      case "tools/list": {
        return {
          response: {
            jsonrpc: "2.0",
            id,
            result: {
              tools: getMcpToolsMetadata(),
            },
          },
        };
      }

      case "tools/call": {
        const toolName = String(params.name || "");
        const rawToolArgs = params.arguments || params.args || params.input || {};
        const toolArgs =
          rawToolArgs && typeof rawToolArgs === "object" && !Array.isArray(rawToolArgs)
            ? (rawToolArgs as Record<string, unknown>)
            : {};

        try {
          const toolResult = await executeTool(toolName, toolArgs);
          return {
            response: {
              jsonrpc: "2.0",
              id,
              result: {
                content: [
                  {
                    type: "text",
                    text:
                      typeof toolResult === "string"
                        ? toolResult
                        : JSON.stringify(toolResult, null, 2),
                  },
                ],
                isError: false,
              },
            },
          };
        } catch (toolErr: unknown) {
          const msg = toolErr instanceof Error ? toolErr.message : String(toolErr);
          return {
            response: {
              jsonrpc: "2.0",
              id,
              result: {
                content: [
                  {
                    type: "text",
                    text: `Error executing tool "${toolName}": ${msg}`,
                  },
                ],
                isError: true,
              },
            },
          };
        }
      }

      case "resources/list": {
        return {
          response: {
            jsonrpc: "2.0",
            id,
            result: {
              resources: MCP_RESOURCES_METADATA,
            },
          },
        };
      }

      case "resources/templates/list": {
        return {
          response: {
            jsonrpc: "2.0",
            id,
            result: {
              resourceTemplates: MCP_RESOURCE_TEMPLATES_METADATA,
            },
          },
        };
      }

      case "resources/read": {
        const uri = String(params.uri || "").trim();
        if (uri === "registry://index") {
          const list = await componentRegistryService.listComponents({ limit: 1000 });
          return {
            response: {
              jsonrpc: "2.0",
              id,
              result: {
                contents: [
                  {
                    uri,
                    text: JSON.stringify(list, null, 2),
                    mimeType: "application/json",
                  },
                ],
              },
            },
          };
        }

        if (uri === DESIGN_GUIDELINES_RESOURCE_URI) {
          return {
            response: {
              jsonrpc: "2.0",
              id,
              result: {
                contents: [
                  {
                    uri,
                    text: getDesignGuidelinesMarkdown(),
                    mimeType: "text/markdown",
                  },
                ],
              },
            },
          };
        }

        if (uri === DESIGN_TOKENS_RESOURCE_URI) {
          return {
            response: {
              jsonrpc: "2.0",
              id,
              result: {
                contents: [
                  {
                    uri,
                    text: JSON.stringify(getDesignTokensJson(), null, 2),
                    mimeType: "application/json",
                  },
                ],
              },
            },
          };
        }

        if (uri.startsWith("component://")) {
          const slug = uri.replace(/^component:\/\//, "").trim();
          if (!slug) {
            return {
              response: {
                jsonrpc: "2.0",
                id,
                error: { code: -32602, message: "Invalid component URI: missing slug." },
              },
            };
          }
          try {
            const comp = await componentRegistryService.getComponent({ slug });
            return {
              response: {
                jsonrpc: "2.0",
                id,
                result: {
                  contents: [
                    {
                      uri,
                      text: JSON.stringify(comp, null, 2),
                      mimeType: "application/json",
                    },
                  ],
                },
              },
            };
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            return {
              response: {
                jsonrpc: "2.0",
                id,
                error: { code: -32602, message: msg },
              },
            };
          }
        }

        return {
          response: {
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Resource not found: ${uri}` },
          },
        };
      }

      case "prompts/list": {
        return {
          response: {
            jsonrpc: "2.0",
            id,
            result: {
              prompts: MCP_PROMPTS_METADATA,
            },
          },
        };
      }

      case "prompts/get": {
        const promptName = String(params.name || "").trim();
        if (promptName === "create-component-guidelines") {
          return {
            response: {
              jsonrpc: "2.0",
              id,
              result: {
                description:
                  "Guidelines and best practices for creating components for Component Studio",
                messages: getCreateComponentPromptMessages(),
              },
            },
          };
        }

        return {
          response: {
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Prompt not found: ${promptName}` },
          },
        };
      }

      default: {
        return {
          response: {
            jsonrpc: "2.0",
            id,
            error: { code: -32601, message: `Method not found: ${method}` },
          },
        };
      }
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      response: {
        jsonrpc: "2.0",
        id,
        error: { code: -32603, message: msg },
      },
    };
  }
}

/**
 * POST /api/mcp
 * Handles:
 * 1. Standard MCP Streamable HTTP / JSON-RPC 2.0 requests and batch arrays.
 * 2. Direct Gemini function call payloads ({ functionCall: { name, args } }).
 */
export async function POST(req: NextRequest) {
  const rateLimited = enforceMcpRateLimit(req);
  if (rateLimited) return rateLimited;

  const auth = checkAuth(req);
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: 401, headers: corsHeaders() });
  }

  const incomingSessionId = req.headers.get("mcp-session-id")?.trim();
  if (incomingSessionId && terminatedSessions.has(incomingSessionId)) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Session terminated." } },
      { status: 404, headers: corsHeaders() }
    );
  }

  const parsed = await readJsonWithLimit<unknown>(req, MCP_MAX_BODY_BYTES);
  if (!parsed.ok) {
    if (parsed.errorResponse.status === 413) {
      for (const [k, v] of Object.entries(corsHeaders())) {
        parsed.errorResponse.headers.set(k, v);
      }
      return parsed.errorResponse;
    }
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: Invalid JSON." } },
      { status: 400, headers: corsHeaders() }
    );
  }

  const body = parsed.data;

  // A. JSON-RPC 2.0 Batch Array Support
  if (Array.isArray(body)) {
    if (body.length === 0) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32600, message: "Invalid Request: Empty batch." },
        },
        { status: 400, headers: corsHeaders() }
      );
    }

    if (body.length > MCP_MAX_BATCH_SIZE) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32600,
            message: `Invalid Request: Batch size exceeds maximum (${MCP_MAX_BATCH_SIZE}).`,
          },
        },
        { status: 400, headers: corsHeaders() }
      );
    }

    const responses: JsonRpcResultPayload[] = [];
    const extraHeaders: Record<string, string> = {};
    if (incomingSessionId) {
      extraHeaders["Mcp-Session-Id"] = incomingSessionId;
    }
    if (req.headers.get("mcp-protocol-version")) {
      extraHeaders["MCP-Protocol-Version"] = negotiateProtocolVersion(
        req.headers.get("mcp-protocol-version")
      );
    }

    for (const item of body) {
      const processed = await processJsonRpcMessage(item, req);
      if (processed.headers) {
        Object.assign(extraHeaders, processed.headers);
      }
      if (processed.response !== null) {
        responses.push(processed.response);
      }
    }

    if (responses.length === 0) {
      return new NextResponse(null, {
        status: 202,
        headers: corsHeaders(extraHeaders),
      });
    }

    return NextResponse.json(responses, {
      status: 200,
      headers: corsHeaders(extraHeaders),
    });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request." } },
      { status: 400, headers: corsHeaders() }
    );
  }

  const payload = body as Record<string, unknown>;

  // B. Direct Gemini Function Call format: { functionCall: { name: string, args: Record<string, unknown> } }
  if (payload.functionCall && typeof payload.functionCall === "object") {
    const fc = payload.functionCall as { name: string; args?: Record<string, unknown> };
    try {
      const toolName = fc.name;
      const toolArgs = fc.args || {};
      const result = await executeTool(toolName, toolArgs);
      return NextResponse.json(
        {
          functionResponse: {
            name: toolName,
            response: result,
          },
        },
        { headers: corsHeaders() }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        {
          functionResponse: {
            name: fc.name,
            response: { success: false, error: msg },
          },
        },
        { headers: corsHeaders() }
      );
    }
  }

  // C. Standard MCP Streamable HTTP / JSON-RPC 2.0 Single Message
  const extraHeaders: Record<string, string> = {};
  if (incomingSessionId) {
    extraHeaders["Mcp-Session-Id"] = incomingSessionId;
  }
  if (req.headers.get("mcp-protocol-version")) {
    extraHeaders["MCP-Protocol-Version"] = negotiateProtocolVersion(
      req.headers.get("mcp-protocol-version")
    );
  }

  const processed = await processJsonRpcMessage(payload, req);
  if (processed.headers) {
    Object.assign(extraHeaders, processed.headers);
  }

  if (processed.response === null) {
    return new NextResponse(null, {
      status: 202,
      headers: corsHeaders(extraHeaders),
    });
  }

  return NextResponse.json(processed.response, {
    status: 200,
    headers: corsHeaders(extraHeaders),
  });
}

function normalizeOptionalComponentTypeArg(rawVal: unknown): unknown {
  if (typeof rawVal !== "string") return rawVal;
  const trimmed = rawVal.trim();
  if (!trimmed) return undefined;
  const matched = COMPONENT_TYPES.find(
    (t) => t.toLowerCase() === trimmed.toLowerCase()
  );
  return matched ?? trimmed;
}

function normalizeOptionalTagsArg(rawVal: unknown): unknown {
  if (rawVal === undefined || rawVal === null) return undefined;
  if (Array.isArray(rawVal)) {
    return rawVal.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof rawVal === "string") {
    return rawVal
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return rawVal;
}

function normalizeArgs(toolName: string, raw: Record<string, unknown>): Record<string, unknown> {
  if (toolName === "create_component") {
    const compCode =
      raw.componentCode ||
      raw.component_code ||
      raw.code ||
      raw.component ||
      "";

    const defCode =
      raw.defaultCode ||
      raw.default_code ||
      raw.demoCode ||
      raw.demo_code ||
      raw.previewCode ||
      raw.preview_code ||
      raw.demo ||
      "";

    const rawName = raw.name ?? raw.title;
    const normalizedName =
      typeof rawName === "string"
        ? rawName.trim()
        : rawName !== undefined && rawName !== null
          ? String(rawName).trim()
          : undefined;

    const componentType = normalizeOptionalComponentTypeArg(
      raw.componentType ?? raw.component_type
    );
    const tags = normalizeOptionalTagsArg(raw.tags);

    return {
      ...raw,
      ...(normalizedName !== undefined ? { name: normalizedName } : {}),
      componentCode: String(compCode).trim(),
      defaultCode: String(defCode).trim(),
      slug: raw.slug || raw.id || undefined,
      category: raw.category || "Custom",
      ...(componentType !== undefined ? { componentType } : {}),
      ...(tags !== undefined ? { tags } : {}),
      description: raw.description || "",
      dependencies: raw.dependencies || [],
      css: raw.css || "",
    };
  }

  if (toolName === "get_component") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      ...(raw.includeCheckpoints !== undefined || raw.include_checkpoints !== undefined
        ? { includeCheckpoints: raw.includeCheckpoints ?? raw.include_checkpoints }
        : {}),
    };
  }

  if (toolName === "delete_component") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
    };
  }

  if (toolName === "update_component") {
    const componentType = normalizeOptionalComponentTypeArg(
      raw.componentType ?? raw.component_type
    );
    const tags = normalizeOptionalTagsArg(raw.tags);

    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      name: raw.name || raw.title || undefined,
      ...(componentType !== undefined ? { componentType } : {}),
      ...(tags !== undefined ? { tags } : {}),
      componentCode: raw.componentCode || raw.component_code || raw.code || undefined,
      defaultCode:
        raw.defaultCode || raw.default_code || raw.demoCode || raw.previewCode || undefined,
      changeMessage:
        raw.changeMessage || raw.change_message || raw.message || raw.versionMessage || undefined,
      baseVersion:
        raw.baseVersion || raw.base_version || raw.targetVersion || raw.target_version || undefined,
      ...(raw.createCheckpoint !== undefined || raw.create_checkpoint !== undefined
        ? { createCheckpoint: raw.createCheckpoint ?? raw.create_checkpoint }
        : {}),
    };
  }

  if (toolName === "list_components") {
    const componentType = normalizeOptionalComponentTypeArg(
      raw.componentType ?? raw.component_type
    );
    const tags = normalizeOptionalTagsArg(raw.tags);
    const tag = typeof raw.tag === "string" ? raw.tag.trim() || undefined : undefined;

    return {
      ...raw,
      ...(componentType !== undefined ? { componentType } : {}),
      ...(tag !== undefined ? { tag } : {}),
      ...(tags !== undefined ? { tags } : {}),
    };
  }

  if (toolName === "manage_versions") {
    let vIds = raw.versionIds || raw.version_ids || raw.versions || [];
    if (typeof vIds === "string") {
      vIds = vIds
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      action: raw.action || "list",
      targetVersion: raw.targetVersion || raw.target_version || raw.version || undefined,
      versionIds: Array.isArray(vIds) ? vIds : [],
    };
  }

  if (toolName === "validate_component") {
    return {
      ...raw,
      componentCode:
        raw.componentCode || raw.component_code || raw.code || raw.component || "",
      defaultCode:
        raw.defaultCode || raw.default_code || raw.demoCode || raw.previewCode || "",
      css: raw.css || "",
      dependencies: raw.dependencies || [],
    };
  }

  if (toolName === "patch_component") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      patches: Array.isArray(raw.patches) ? raw.patches : [],
      changeMessage: raw.changeMessage || raw.change_message || raw.message || undefined,
      baseVersion: raw.baseVersion || raw.base_version || undefined,
    };
  }

  if (toolName === "diff_versions") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      fromVersion: raw.fromVersion || raw.from_version || raw.from || undefined,
      toVersion: raw.toVersion || raw.to_version || raw.to || undefined,
      file: raw.file || "all",
    };
  }

  return raw;
}

async function executeTool(name: string, rawArgs: Record<string, unknown>): Promise<unknown> {
  const normalized = normalizeArgs(name, rawArgs);
  try {
    switch (name) {
      case "create_component": {
        const parsed = createComponentSchema.parse(normalized);
        return await componentRegistryService.createComponent(parsed);
      }
      case "get_component": {
        const parsed = getComponentSchema.parse(normalized);
        return await componentRegistryService.getComponent(parsed);
      }
      case "list_components": {
        const parsed = listComponentsSchema.parse(normalized);
        return await componentRegistryService.listComponents(parsed);
      }
      case "update_component": {
        const parsed = updateComponentSchema.parse(normalized);
        return await componentRegistryService.updateComponent(parsed);
      }
      case "patch_component": {
        const parsed = patchComponentSchema.parse(normalized);
        return await componentRegistryService.patchComponent(parsed);
      }
      case "diff_versions": {
        const parsed = diffVersionsSchema.parse(normalized);
        return await componentRegistryService.diffVersions(parsed);
      }
      case "validate_component": {
        const parsed = validateComponentSchema.parse(normalized);
        return await componentRegistryService.validateComponent(parsed);
      }
      case "delete_component": {
        const parsed = deleteComponentSchema.parse(normalized);
        return await componentRegistryService.deleteComponent(parsed);
      }
      case "manage_versions": {
        const parsed = manageVersionsSchema.parse(normalized);
        return await componentRegistryService.manageVersions(parsed);
      }
      default:
        throw new Error(
          `Unknown tool "${name}". Available tools: ${getMcpToolsMetadata()
            .map((t) => t.name)
            .join(", ")}`
        );
    }
  } catch (err: unknown) {
    if (err instanceof ZodError) {
      throw new Error(`Invalid arguments for "${name}": ${formatZodErrorForLlm(err)}`);
    }
    throw err;
  }
}
