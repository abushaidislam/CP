#!/usr/bin/env bun
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { ZodError } from "zod";
import { APP_VERSION } from "../lib/app-version";
import { componentRegistryService } from "../lib/mcp/component-service";
import { normalizeMcpToolArgs } from "../lib/mcp/normalize-args";
import {
  DESIGN_GUIDELINES_RESOURCE_URI,
  DESIGN_TOKENS_RESOURCE_URI,
  getCreateComponentPromptMessages,
  getDesignGuidelinesMarkdown,
  getDesignTokensJson,
} from "../lib/mcp/design-context";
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
} from "../lib/mcp/schemas";

const TOOL_DESCRIPTIONS = new Map(
  getMcpToolsMetadata().map((tool) => [tool.name, tool.description])
);

function getToolDescription(name: string, fallback: string): string {
  return TOOL_DESCRIPTIONS.get(name) ?? fallback;
}

function formatToolErrorMessage(prefix: string, err: unknown): string {
  if (err instanceof ZodError) {
    return `${prefix}: ${formatZodErrorForLlm(err)}`;
  }
  return `${prefix}: ${err instanceof Error ? err.message : String(err)}`;
}

export function createComponentStudioMcpServer(): McpServer {
  const server = new McpServer({
    name: "component-studio-mcp",
    version: APP_VERSION,
  });

  // Normalize incoming stdio tool arguments (e.g. component_type, comma-separated tags)
  // before McpServer runs Zod schema validation on CallToolRequestSchema.
  const originalSetRequestHandler = server.server.setRequestHandler.bind(server.server);
  server.server.setRequestHandler = (<
    T extends Parameters<typeof server.server.setRequestHandler>[0],
  >(
    requestSchema: T,
    handler: Parameters<typeof server.server.setRequestHandler<T>>[1]
  ) => {
    if ((requestSchema as unknown) === CallToolRequestSchema) {
      type CallToolHandler = Parameters<
        typeof server.server.setRequestHandler<typeof CallToolRequestSchema>
      >[1];
      const typedHandler = handler as unknown as CallToolHandler;
      const wrappedHandler: CallToolHandler = (request, extra) => {
        const params = request.params;
        if (params && typeof params.name === "string") {
          const rawArgs =
            params.arguments &&
            typeof params.arguments === "object" &&
            !Array.isArray(params.arguments)
              ? (params.arguments as Record<string, unknown>)
              : {};
          return typedHandler(
            {
              ...request,
              params: {
                ...params,
                arguments: normalizeMcpToolArgs(params.name, rawArgs),
              },
            },
            extra
          );
        }
        return typedHandler(request, extra);
      };
      return originalSetRequestHandler(
        CallToolRequestSchema,
        wrappedHandler
      );
    }
    return originalSetRequestHandler(requestSchema, handler);
  }) as typeof server.server.setRequestHandler;

  // Tool: create_component
  server.tool(
    "create_component",
    getToolDescription(
      "create_component",
      "Creates a new component in the Component Studio registry and saves it instantly to Cloud Storage (Upstash Redis) for live preview at /studio/[slug]. Also exposes a shadcn registry endpoint at /api/registry/[slug]."
    ),
    createComponentSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.createComponent(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            { type: "text", text: formatToolErrorMessage("Failed to create component", err) },
          ],
        };
      }
    }
  );

  // Tool: get_component
  server.tool(
    "get_component",
    getToolDescription(
      "get_component",
      "Fetches code files, manifest, metadata, and npx shadcn@latest add command for a component by slug or ID. Historical checkpoint snapshots are omitted by default unless includeCheckpoints is true."
    ),
    getComponentSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.getComponent(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            { type: "text", text: formatToolErrorMessage("Failed to fetch component", err) },
          ],
        };
      }
    }
  );

  // Tool: list_components
  server.tool(
    "list_components",
    getToolDescription(
      "list_components",
      "Lists components in the Component Studio registry with optional category, componentType, tag, and search filters."
    ),
    listComponentsSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.listComponents(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            { type: "text", text: formatToolErrorMessage("Failed to list components", err) },
          ],
        };
      }
    }
  );

  // Tool: update_component
  server.tool(
    "update_component",
    getToolDescription(
      "update_component",
      "Updates files or metadata of an existing component in the registry, runs validation feedback, and preserves a version checkpoint in history unless createCheckpoint is false."
    ),
    updateComponentSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.updateComponent(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            { type: "text", text: formatToolErrorMessage("Failed to update component", err) },
          ],
        };
      }
    }
  );

  // Tool: delete_component
  server.tool(
    "delete_component",
    getToolDescription(
      "delete_component",
      "Deletes a component from the registry and removes its entry from registry/index.json. Requires confirm: true."
    ),
    deleteComponentSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.deleteComponent(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            { type: "text", text: formatToolErrorMessage("Failed to delete component", err) },
          ],
        };
      }
    }
  );

  // Tool: manage_versions
  server.tool(
    "manage_versions",
    getToolDescription(
      "manage_versions",
      "Manages version history, checkpoints, and revisions of a component. Supports 'list' (view all version snapshots), 'restore' (rollback/switch to a past version), and 'delete' (prune/delete specific versions)."
    ),
    manageVersionsSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.manageVersions(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: formatToolErrorMessage("Failed to manage component versions", err),
            },
          ],
        };
      }
    }
  );

  // Tool: patch_component
  server.tool(
    "patch_component",
    getToolDescription(
      "patch_component",
      "Applies fast, targeted search/replace code patches to an existing component without resending the entire file, validates the result, and snapshots a new version checkpoint (e.g. v2, v3)."
    ),
    patchComponentSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.patchComponent(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            { type: "text", text: formatToolErrorMessage("Failed to patch component", err) },
          ],
        };
      }
    }
  );

  // Tool: diff_versions
  server.tool(
    "diff_versions",
    getToolDescription(
      "diff_versions",
      "Computes a line-by-line unified diff and change statistics between two versions of a component (e.g. 'v1' vs 'v2')."
    ),
    diffVersionsSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.diffVersions(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: formatToolErrorMessage("Failed to diff component versions", err),
            },
          ],
        };
      }
    }
  );

  // Tool: validate_component
  server.tool(
    "validate_component",
    getToolDescription(
      "validate_component",
      "Pre-flight compiler and guideline validator. Checks React 19 TSX syntax via Sucrase, auto-detects imported npm dependencies, and scores 21st.dev guideline compliance (0-100) before or after saving."
    ),
    validateComponentSchema.shape,
    async (args) => {
      try {
        const result = await componentRegistryService.validateComponent(args);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (err: unknown) {
        return {
          isError: true,
          content: [
            { type: "text", text: formatToolErrorMessage("Failed to validate component", err) },
          ],
        };
      }
    }
  );

  // Resource: registry://index
  server.resource(
    "registry-index",
    "registry://index",
    {
      description: "Summary list of all components in the Component Studio registry.",
      mimeType: "application/json",
    },
    async (uri) => {
      const list = await componentRegistryService.listComponents({ limit: 1000 });
      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify(list, null, 2),
            mimeType: "application/json",
          },
        ],
      };
    }
  );

  // Resource: design://guidelines
  server.resource(
    "design-guidelines",
    DESIGN_GUIDELINES_RESOURCE_URI,
    {
      description:
        "Authoritative TSX, demo controls, Tailwind v3 sandbox, and visual craft guidelines.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          text: getDesignGuidelinesMarkdown(),
          mimeType: "text/markdown",
        },
      ],
    })
  );

  // Resource: design://tokens
  server.resource(
    "design-tokens",
    DESIGN_TOKENS_RESOURCE_URI,
    {
      description:
        "Tailwind v3 Play CDN CSS variables, Studio theme tokens, and sandbox import aliases.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          text: JSON.stringify(getDesignTokensJson(), null, 2),
          mimeType: "application/json",
        },
      ],
    })
  );

  // Resource Template: component://{slug}
  server.resource(
    "component-source",
    new ResourceTemplate("component://{slug}", { list: undefined }),
    {
      description:
        "Full source code (component.tsx, default.tsx, index.css) and manifest for a component by slug.",
      mimeType: "application/json",
    },
    async (uri, { slug }) => {
      const comp = await componentRegistryService.getComponent({ slug: String(slug) });
      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify(comp, null, 2),
            mimeType: "application/json",
          },
        ],
      };
    }
  );

  // Prompt: create-component-guidelines
  server.prompt(
    "create-component-guidelines",
    "Guidelines and best practices for creating components for Component Studio",
    {},
    () => ({
      description: "Guidelines and best practices for creating components for Component Studio",
      messages: getCreateComponentPromptMessages(),
    })
  );

  return server;
}

export async function runStdioServer() {
  const server = createComponentStudioMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[Component Studio MCP] Server successfully running on stdio");
}

const isEntryFile =
  Boolean((import.meta as { main?: boolean }).main) ||
  (typeof process !== "undefined" && Boolean(process.argv[1]?.includes("mcp-server")));

if (isEntryFile) {
  runStdioServer().catch((err) => {
    console.error("[Component Studio MCP] Fatal error:", err);
    process.exit(1);
  });
}
