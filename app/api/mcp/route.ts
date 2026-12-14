import { createHash, randomUUID, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  extractMcpApiKey,
  verifyScopedApiKeyRequest,
} from "@/lib/auth/api-key-auth";
import {
  buildMcpOAuthChallengeHeader,
  verifyOAuthAccessToken,
} from "@/lib/auth/oauth-pkce";
import type { OrganizationRole, PlanTier } from "@/lib/auth/types";
import { getAuthenticatedTenantContext } from "@/lib/auth/tenant-context";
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
  executeTenantMcpTool,
  readTenantMcpResource,
  type McpTenantContext,
} from "@/lib/mcp/tenant-cloud-tools";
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
import { normalizeMcpToolArgs } from "@/lib/mcp/normalize-args";
import {
  getClientIp,
  readJsonWithLimit,
  recordBlockedRequest,
} from "@/lib/security/api-guard";
import {
  buildRateLimitHeaders,
  checkWorkspaceRateLimit,
  type RateLimitCheckResult,
} from "@/lib/security/rate-limiter";
import {
  getSupabaseAdminClient,
  isSupabaseStorageConfigured,
} from "@/lib/storage/supabase-client";
import {
  createSupabaseServerClient,
  isServerSupabaseAuthConfigured,
} from "@/lib/supabase/server";

export const maxDuration = 60;

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-03-26", "2024-11-05"] as const;
const DEFAULT_PROTOCOL_VERSION = "2025-03-26";
const MCP_MAX_BODY_BYTES = 2 * 1024 * 1024;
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
      "Content-Type, Authorization, x-mcp-key, X-Workspace-Id, Mcp-Session-Id, MCP-Protocol-Version, Accept, Last-Event-ID",
    "Access-Control-Expose-Headers":
      "Mcp-Session-Id, MCP-Protocol-Version, WWW-Authenticate, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After",
    ...extra,
  };
}

function extractOAuthBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.startsWith("cs_oauth_") ? token : null;
}

function getWorkspaceHint(req: NextRequest): string | undefined {
  const fromHeader = req.headers.get("x-workspace-id")?.trim();
  if (fromHeader) return fromHeader;
  const fromQuery = req.nextUrl.searchParams.get("workspaceId")?.trim();
  return fromQuery || undefined;
}

type McpAuthResolution =
  | {
      ok: true;
      tenant: McpTenantContext | null;
      rateLimit: RateLimitCheckResult;
      rlHeaders: Record<string, string>;
    }
  | { ok: false; response: NextResponse };

function attachCorsToResponse(
  res: NextResponse,
  extra?: Record<string, string>
): NextResponse {
  const headers = corsHeaders(extra);
  for (const [k, v] of Object.entries(headers)) {
    res.headers.set(k, v);
  }
  return res;
}

async function resolveMcpAuthAndRateLimit(
  req: NextRequest
): Promise<McpAuthResolution> {
  let tenant: McpTenantContext | null = null;
  const workspaceHint = getWorkspaceHint(req);
  const csLiveKey = extractMcpApiKey(req);
  const oauthToken = !csLiveKey ? extractOAuthBearerToken(req) : null;
  const challengeHeader = {
    "WWW-Authenticate": buildMcpOAuthChallengeHeader(req.nextUrl.origin),
  };

  if (oauthToken) {
    const expectedAudience = `${req.nextUrl.origin}/api/mcp`;
    const verified = verifyOAuthAccessToken(oauthToken, expectedAudience);
    if (!verified.ok) {
      recordBlockedRequest();
      return {
        ok: false,
        response: NextResponse.json(
          { error: verified.reason },
          { status: 401, headers: corsHeaders(challengeHeader) }
        ),
      };
    }
    if (!verified.claims.scopes.includes("mcp:tools")) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'OAuth token missing required "mcp:tools" scope.' },
          { status: 403, headers: corsHeaders() }
        ),
      };
    }
    if (!isSupabaseStorageConfigured()) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Server storage key missing for OAuth workspace lookup." },
          { status: 503, headers: corsHeaders() }
        ),
      };
    }

    const adminClient = getSupabaseAdminClient();
    const resolvedWorkspaceId = workspaceHint || verified.claims.wsId;
    const { data: memberRow } = await adminClient
      .from("organization_members")
      .select("role, organizations ( slug, plan_tier )")
      .eq("organization_id", verified.claims.orgId)
      .eq("user_id", verified.claims.sub)
      .maybeSingle();

    if (!memberRow) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "OAuth user is no longer a member of this organization." },
          { status: 403, headers: corsHeaders() }
        ),
      };
    }

    const { data: wsRow } = await adminClient
      .from("workspaces")
      .select("id")
      .eq("id", resolvedWorkspaceId)
      .eq("organization_id", verified.claims.orgId)
      .maybeSingle();

    if (!wsRow) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Workspace not found in authorized organization." },
          { status: 404, headers: corsHeaders() }
        ),
      };
    }

    const orgRel = Array.isArray(memberRow.organizations)
      ? memberRow.organizations[0]
      : memberRow.organizations;

    tenant = {
      authMethod: "api_key",
      supabase: adminClient,
      organizationId: verified.claims.orgId,
      organizationSlug: (orgRel?.slug as string | undefined) ?? null,
      workspaceId: wsRow.id,
      actorUserId: verified.claims.sub,
      planTier: (orgRel?.plan_tier as PlanTier | undefined) ?? "free",
      scopes: verified.claims.scopes,
      role: memberRow.role as OrganizationRole,
    };
  } else if (csLiveKey) {
    const keyResult = await verifyScopedApiKeyRequest(
      req,
      "mcp:tools",
      workspaceHint,
      csLiveKey
    );
    if (!keyResult.ok) {
      const failedRes = attachCorsToResponse(
        keyResult.response,
        keyResult.response.status === 401 ? challengeHeader : undefined
      );
      return { ok: false, response: failedRes };
    }

    let resolvedWorkspaceId = workspaceHint || keyResult.key.workspaceId;
    if (resolvedWorkspaceId) {
      const { data: wsRow } = await keyResult.supabase
        .from("workspaces")
        .select("id")
        .eq("id", resolvedWorkspaceId)
        .eq("organization_id", keyResult.key.organizationId)
        .maybeSingle();

      if (!wsRow) {
        return {
          ok: false,
          response: NextResponse.json(
            { error: "Workspace not found for this API key." },
            { status: 404, headers: corsHeaders() }
          ),
        };
      }
    } else {
      const { data: defaultWs } = await keyResult.supabase
        .from("workspaces")
        .select("id")
        .eq("organization_id", keyResult.key.organizationId)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      resolvedWorkspaceId = defaultWs?.id ?? null;
    }

    if (!resolvedWorkspaceId) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "No workspace found in this organization for the API key." },
          { status: 404, headers: corsHeaders() }
        ),
      };
    }

    const { data: orgRow } = await keyResult.supabase
      .from("organizations")
      .select("slug")
      .eq("id", keyResult.key.organizationId)
      .maybeSingle();

    tenant = {
      authMethod: "api_key",
      supabase: keyResult.supabase,
      organizationId: keyResult.key.organizationId,
      organizationSlug: orgRow?.slug ?? null,
      workspaceId: resolvedWorkspaceId,
      actorUserId: keyResult.key.createdBy ?? null,
      planTier: keyResult.key.planTier,
      scopes: keyResult.key.scopes,
    };
  } else {
    const auth = checkAuth(req);
    if (!auth.authorized) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: auth.reason },
          { status: 401, headers: corsHeaders(challengeHeader) }
        ),
      };
    }

    // Optional browser SSR session resolution when Supabase cookie is present
    const cookieHeader = req.headers.get("cookie") || "";
    if (cookieHeader.includes("sb-") && isServerSupabaseAuthConfigured()) {
      try {
        const snapshot = await getAuthenticatedTenantContext();
        if (snapshot.authenticated && snapshot.user) {
          const targetWs = workspaceHint
            ? snapshot.workspaces.find((w) => w.id === workspaceHint)
            : snapshot.activeWorkspace;
          if (workspaceHint && !targetWs) {
            return {
              ok: false,
              response: NextResponse.json(
                { error: "Workspace not found or access denied." },
                { status: 403, headers: corsHeaders() }
              ),
            };
          }
          const targetOrg =
            (targetWs
              ? snapshot.organizations.find(
                  (o) => o.id === targetWs.organizationId
                )
              : snapshot.activeOrganization) ?? snapshot.organizations[0];

          if (targetWs && targetOrg) {
            const dbClient = isSupabaseStorageConfigured()
              ? getSupabaseAdminClient()
              : await createSupabaseServerClient();

            tenant = {
              authMethod: "session",
              supabase: dbClient,
              organizationId: targetOrg.id,
              organizationSlug: targetOrg.slug,
              workspaceId: targetWs.id,
              actorUserId: snapshot.user.id,
              planTier: targetOrg.planTier,
              scopes: ["mcp:tools", "registry:read", "registry:write"],
              role: targetOrg.role,
            };
          }
        }
      } catch {
        // Ignore cookie lookup failures in non-browser/test contexts
      }
    }
  }

  const rateLimit = await checkWorkspaceRateLimit({
    identifier: tenant
      ? `org:${tenant.organizationId}`
      : `ip:${getClientIp(req)}`,
    bucket: "mcp",
    planTier: tenant?.planTier ?? "free",
  });
  const rlHeaders = buildRateLimitHeaders(rateLimit);

  if (!rateLimit.allowed) {
    recordBlockedRequest();
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `MCP rate limit exceeded (${rateLimit.limit} req/min). Please retry shortly.`,
          rateLimited: true,
        },
        {
          status: 429,
          headers: corsHeaders(rlHeaders),
        }
      ),
    };
  }

  return { ok: true, tenant, rateLimit, rlHeaders };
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
  const resolved = await resolveMcpAuthAndRateLimit(req);
  if (!resolved.ok) return resolved.response;

  const { searchParams } = new URL(req.url);
  const sessionId =
    req.headers.get("mcp-session-id")?.trim() ||
    searchParams.get("sessionId")?.trim() ||
    "";

  if (!sessionId) {
    return NextResponse.json(
      { error: "Missing Mcp-Session-Id header." },
      { status: 400, headers: corsHeaders(resolved.rlHeaders) }
    );
  }

  markSessionTerminated(sessionId);

  return NextResponse.json(
    { terminated: true, sessionId },
    {
      status: 200,
      headers: corsHeaders({
        ...resolved.rlHeaders,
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
  const resolved = await resolveMcpAuthAndRateLimit(req);
  if (!resolved.ok) return resolved.response;
  const { rlHeaders, tenant } = resolved;

  const incomingSessionId = req.headers.get("mcp-session-id")?.trim();
  if (incomingSessionId && terminatedSessions.has(incomingSessionId)) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Session terminated." } },
      { status: 404, headers: corsHeaders(rlHeaders) }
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
      { headers: corsHeaders(rlHeaders) }
    );
  }

  const toolsMetadata = getMcpToolsMetadata();
  const tenantPayload = tenant
    ? {
        tenant: {
          authMethod: tenant.authMethod,
          organizationId: tenant.organizationId,
          namespace: tenant.organizationSlug,
          workspaceId: tenant.workspaceId,
          planTier: tenant.planTier,
        },
      }
    : {};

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
        ...tenantPayload,
        functionDeclarations,
      },
      { headers: corsHeaders(rlHeaders) }
    );
  }

  // 2. Explicit JSON manifest (?mode=manifest)
  if (mode === "manifest") {
    return NextResponse.json(
      {
        server: MCP_SERVER_INFO,
        ...tenantPayload,
        tools: toolsMetadata,
        resources: MCP_RESOURCES_METADATA,
        resourceTemplates: MCP_RESOURCE_TEMPLATES_METADATA,
        prompts: MCP_PROMPTS_METADATA,
      },
      { headers: corsHeaders(rlHeaders) }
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
          ...rlHeaders,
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
      ...tenantPayload,
      tools: toolsMetadata,
      resources: MCP_RESOURCES_METADATA,
      resourceTemplates: MCP_RESOURCE_TEMPLATES_METADATA,
      prompts: MCP_PROMPTS_METADATA,
    },
    { headers: corsHeaders(rlHeaders) }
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
  req: NextRequest,
  tenant: McpTenantContext | null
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
          const toolResult = await executeTool(toolName, toolArgs, tenant);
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
        if (tenant) {
          try {
            const tenantResource = await readTenantMcpResource(tenant, uri);
            if (tenantResource) {
              return {
                response: {
                  jsonrpc: "2.0",
                  id,
                  result: {
                    contents: [
                      {
                        uri,
                        text: tenantResource.text,
                        mimeType: tenantResource.mimeType,
                      },
                    ],
                  },
                },
              };
            }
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
  const resolved = await resolveMcpAuthAndRateLimit(req);
  if (!resolved.ok) return resolved.response;
  const { rlHeaders, tenant } = resolved;

  const incomingSessionId = req.headers.get("mcp-session-id")?.trim();
  if (incomingSessionId && terminatedSessions.has(incomingSessionId)) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Session terminated." } },
      { status: 404, headers: corsHeaders(rlHeaders) }
    );
  }

  const parsed = await readJsonWithLimit<unknown>(req, MCP_MAX_BODY_BYTES);
  if (!parsed.ok) {
    if (parsed.errorResponse.status === 413) {
      for (const [k, v] of Object.entries(corsHeaders(rlHeaders))) {
        parsed.errorResponse.headers.set(k, v);
      }
      return parsed.errorResponse;
    }
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: Invalid JSON." } },
      { status: 400, headers: corsHeaders(rlHeaders) }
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
        { status: 400, headers: corsHeaders(rlHeaders) }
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
        { status: 400, headers: corsHeaders(rlHeaders) }
      );
    }

    const responses: JsonRpcResultPayload[] = [];
    const extraHeaders: Record<string, string> = { ...rlHeaders };
    if (incomingSessionId) {
      extraHeaders["Mcp-Session-Id"] = incomingSessionId;
    }
    if (req.headers.get("mcp-protocol-version")) {
      extraHeaders["MCP-Protocol-Version"] = negotiateProtocolVersion(
        req.headers.get("mcp-protocol-version")
      );
    }

    for (const item of body) {
      const processed = await processJsonRpcMessage(item, req, tenant);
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
      { status: 400, headers: corsHeaders(rlHeaders) }
    );
  }

  const payload = body as Record<string, unknown>;

  // B. Direct Gemini Function Call format: { functionCall: { name: string, args: Record<string, unknown> } }
  if (payload.functionCall && typeof payload.functionCall === "object") {
    const fc = payload.functionCall as { name: string; args?: Record<string, unknown> };
    try {
      const toolName = fc.name;
      const toolArgs = fc.args || {};
      const result = await executeTool(toolName, toolArgs, tenant);
      return NextResponse.json(
        {
          functionResponse: {
            name: toolName,
            response: result,
          },
        },
        { headers: corsHeaders(rlHeaders) }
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
        { headers: corsHeaders(rlHeaders) }
      );
    }
  }

  // C. Standard MCP Streamable HTTP / JSON-RPC 2.0 Single Message
  const extraHeaders: Record<string, string> = { ...rlHeaders };
  if (incomingSessionId) {
    extraHeaders["Mcp-Session-Id"] = incomingSessionId;
  }
  if (req.headers.get("mcp-protocol-version")) {
    extraHeaders["MCP-Protocol-Version"] = negotiateProtocolVersion(
      req.headers.get("mcp-protocol-version")
    );
  }

  const processed = await processJsonRpcMessage(payload, req, tenant);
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

async function executeTool(
  name: string,
  rawArgs: Record<string, unknown>,
  tenant: McpTenantContext | null
): Promise<unknown> {
  if (tenant) {
    try {
      return await executeTenantMcpTool(tenant, name, rawArgs);
    } catch (err: unknown) {
      if (err instanceof ZodError) {
        throw new Error(`Invalid arguments for "${name}": ${formatZodErrorForLlm(err)}`);
      }
      throw err;
    }
  }

  const normalized = normalizeMcpToolArgs(name, rawArgs);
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
