import { describe, expect, it } from "bun:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/mcp/route";
import { extractMcpApiKey } from "@/lib/auth/api-key-auth";
import {
  assertTenantWritePermission,
  bumpPatchVersion,
  executeTenantMcpTool,
  readTenantMcpResource,
  type McpTenantContext,
} from "@/lib/mcp/tenant-cloud-tools";

function createMockSupabase(options?: {
  components?: Array<Record<string, unknown>>;
  tokenRow?: Record<string, unknown> | null;
}): SupabaseClient {
  return {
    from(table: string) {
      if (table === "registries") {
        return {
          select() {
            return {
              eq() {
                return {
                  order: async () => ({
                    data: [
                      {
                        id: "reg-1",
                        workspace_id: "ws-1",
                        organization_id: "org-1",
                        namespace: "acme",
                        visibility: "private",
                      },
                    ],
                    error: null,
                  }),
                };
              },
            };
          },
        };
      }

      if (table === "components") {
        return {
          select() {
            return {
              in() {
                return {
                  is() {
                    return {
                      order: async () => ({
                        data: options?.components || [],
                        error: null,
                      }),
                    };
                  },
                };
              },
            };
          },
        };
      }

      if (table === "design_tokens") {
        return {
          select() {
            return {
              eq() {
                return {
                  order() {
                    return {
                      limit() {
                        return {
                          maybeSingle: async () => ({
                            data: options?.tokenRow ?? null,
                            error: null,
                          }),
                        };
                      },
                    };
                  },
                };
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    },
  } as unknown as SupabaseClient;
}

describe("Tenant Cloud MCP & Rate Limiting", () => {
  it("extracts cs_live_ keys from Bearer and x-mcp-key headers", () => {
    const bearerReq = new NextRequest("http://localhost:3000/api/mcp", {
      headers: { Authorization: "Bearer cs_live_abc123" },
    });
    expect(extractMcpApiKey(bearerReq)).toBe("cs_live_abc123");

    const customReq = new NextRequest("http://localhost:3000/api/mcp", {
      headers: { "x-mcp-key": "cs_live_custom999" },
    });
    expect(extractMcpApiKey(customReq)).toBe("cs_live_custom999");

    const legacyReq = new NextRequest("http://localhost:3000/api/mcp", {
      headers: { Authorization: "Bearer legacy-static-key" },
    });
    expect(extractMcpApiKey(legacyReq)).toBeNull();
  });

  it("increments semantic patch versions deterministically", () => {
    expect(bumpPatchVersion("1.0.0")).toBe("1.0.1");
    expect(bumpPatchVersion("v2.3.9")).toBe("2.3.10");
    expect(bumpPatchVersion("4")).toBe("1.0.4");
    expect(bumpPatchVersion(undefined)).toBe("1.0.0");
  });

  it("enforces registry:write scope and editor+ RBAC on mutations", () => {
    const baseTenant: McpTenantContext = {
      authMethod: "api_key",
      supabase: createMockSupabase(),
      organizationId: "org-1",
      organizationSlug: "acme",
      workspaceId: "ws-1",
      actorUserId: "user-1",
      planTier: "pro",
      scopes: ["mcp:tools", "registry:read"],
    };

    expect(() => assertTenantWritePermission(baseTenant)).toThrow(
      /registry:write/i
    );
    expect(() =>
      assertTenantWritePermission({
        ...baseTenant,
        scopes: ["mcp:tools", "registry:write"],
      })
    ).not.toThrow();

    expect(() =>
      assertTenantWritePermission({
        ...baseTenant,
        authMethod: "session",
        role: "viewer",
      })
    ).toThrow(/editor/i);

    expect(() =>
      assertTenantWritePermission({
        ...baseTenant,
        authMethod: "session",
        role: "editor",
      })
    ).not.toThrow();
  });

  it("lists workspace components with namespaced @org/slug install commands", async () => {
    const supabase = createMockSupabase({
      components: [
        {
          id: "c1",
          registry_id: "reg-1",
          organization_id: "org-1",
          slug: "hero-spotlight",
          title: "Hero Spotlight",
          description: "Editorial hero banner with spring sheen",
          category: "Hero",
          component_type: "Block",
          tags: ["hero", "spotlight"],
          dependencies: ["framer-motion"],
          latest_version: "1.2.0",
          thumbnail_url: null,
          updated_at: "2026-12-13T10:00:00.000Z",
        },
        {
          id: "c2",
          registry_id: "reg-1",
          organization_id: "org-1",
          slug: "pulse-button",
          title: "Pulse Button",
          description: "Tactile action trigger",
          category: "Buttons",
          component_type: "Button",
          tags: ["button", "pulse"],
          dependencies: ["lucide-react"],
          latest_version: "1.0.0",
          thumbnail_url: null,
          updated_at: "2026-12-13T09:00:00.000Z",
        },
      ],
    });

    const tenant: McpTenantContext = {
      authMethod: "api_key",
      supabase,
      organizationId: "org-1",
      organizationSlug: "acme",
      workspaceId: "ws-1",
      actorUserId: "user-1",
      planTier: "team",
      scopes: ["mcp:tools"],
    };

    const listRes = (await executeTenantMcpTool(tenant, "list_components", {
      component_type: "button",
    })) as {
      totalCount: number;
      filteredCount: number;
      components: Array<{ slug: string; registryUrl: string; shadcnCommand: string }>;
    };

    expect(listRes.totalCount).toBe(2);
    expect(listRes.filteredCount).toBe(1);
    expect(listRes.components[0]?.slug).toBe("pulse-button");
    expect(listRes.components[0]?.registryUrl).toBe("/r/acme/pulse-button.json");
    expect(listRes.components[0]?.shadcnCommand).toBe(
      "npx shadcn@latest add @acme/pulse-button"
    );
  });

  it("merges workspace design_tokens into design://tokens resource", async () => {
    const supabase = createMockSupabase({
      tokenRow: {
        name: "Acme Light",
        tokens_json: { accent: "#111827" },
        tailwind_theme: { borderRadius: { card: "0.75rem" } },
        updated_at: "2026-12-13T11:00:00.000Z",
      },
    });

    const tenant: McpTenantContext = {
      authMethod: "session",
      supabase,
      organizationId: "org-1",
      organizationSlug: "acme",
      workspaceId: "ws-1",
      actorUserId: "user-1",
      planTier: "pro",
      scopes: ["mcp:tools"],
      role: "editor",
    };

    const res = await readTenantMcpResource(tenant, "design://tokens");
    expect(res).not.toBeNull();
    const parsed = JSON.parse(res!.text) as {
      workspaceTokens?: { name: string; tokens: { accent: string } };
    };
    expect(parsed.workspaceTokens?.name).toBe("Acme Light");
    expect(parsed.workspaceTokens?.tokens.accent).toBe("#111827");
  });

  it("emits Upstash/sliding-window X-RateLimit headers on GET /api/mcp", async () => {
    const origKey = process.env.MCP_API_KEY;
    delete process.env.MCP_API_KEY;
    try {
      const req = new NextRequest("http://localhost:3000/api/mcp?mode=manifest");
      const res = await GET(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("X-RateLimit-Limit")).toBe("60");
      expect(res.headers.get("Access-Control-Expose-Headers")).toContain(
        "X-RateLimit-Limit"
      );
    } finally {
      if (origKey !== undefined) {
        process.env.MCP_API_KEY = origKey;
      }
    }
  });
});
