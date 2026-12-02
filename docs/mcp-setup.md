# Component Studio MCP & Gemini Connector Setup Guide

Welcome to the **Component Studio Model Context Protocol (MCP)** integration. This enterprise-grade MCP server allows AI assistants—such as **Google Gemini**, **Google Antigravity**, **Claude Desktop**, and **Cursor**—to generate, validate, patch, inspect, and manage React 19 / Tailwind CSS v3 components directly inside your Component Studio registry.

---

## 1. Quick Overview

Component Studio exposes a **Dual-Transport MCP Server** implementing **Streamable HTTP (`2025-03-26`)** (with `2024-11-05` legacy fallback) and **Stdio**:

| Transport | Endpoint / Command | Best Suited For |
| :--- | :--- | :--- |
| **Streamable HTTP / SSE (Live Production)** | `https://cp.flinkeo.online/api/mcp` | Google Gemini Custom Apps, Web Connectors, Remote Agents, Webhooks |
| **Streamable HTTP / SSE (Local Dev)** | `http://localhost:3000/api/mcp` | Local web agents and development testing |
| **Stdio** | `bun run mcp` (`bun run scripts/mcp-server.ts`) | Google Antigravity, Claude Desktop, Cursor, Local CLIs |

### HTTP Endpoint Capabilities (`/api/mcp`)
- **`POST /api/mcp`**: JSON-RPC 2.0 requests (single or batch arrays up to 50 items), notifications (`202 Accepted` empty body), `ping`, `initialize` (issues `Mcp-Session-Id` and `MCP-Protocol-Version`), `tools/*`, `resources/*`, `prompts/*`, and direct Gemini `{ functionCall }` payloads.
- **`GET /api/mcp`**:
  - Default / `?mode=manifest`: Server info, 9 tools, static resources, `component://{slug}` resource template, and prompts.
  - `?format=gemini`: Gemini-compatible `functionDeclarations` (sanitized JSON Schema without `$schema` or `additionalProperties`).
  - `?mode=events&since=<ms>&slug=<slug>`: Redis-backed distributed live-sync event feed consumed by Component Studio's `useMcpLiveSync` hook.
  - `Accept: text/event-stream` or `?transport=sse`: SSE stream with keep-alive pings and a 50s serverless-safe lifetime (`maxDuration = 60`).
- **`DELETE /api/mcp`**: Terminates an active session by `Mcp-Session-Id` header (or `?sessionId=`). Subsequent requests using a terminated session ID return `404`.
- **`OPTIONS /api/mcp`**: CORS preflight exposing `Mcp-Session-Id` and `MCP-Protocol-Version`.

---

## 2. Connecting with Google Gemini

### Option A: Gemini Custom App / Web Connector
Point your Gemini custom connector or agent to your live Streamable HTTP MCP URL:
```
https://cp.flinkeo.online/api/mcp
```
*(or `http://localhost:3000/api/mcp` during local testing)*

### Option B: Gemini SDK / Function Calling (`@google/genai`)
To retrieve tool declarations pre-formatted for Google Gemini's `functionDeclarations` API:
```
https://cp.flinkeo.online/api/mcp?format=gemini
```

In your Gemini code:
```typescript
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// 1. Fetch function declarations from Component Studio
const mcpRes = await fetch("http://localhost:3000/api/mcp?format=gemini");
const { functionDeclarations } = await mcpRes.json();

// 2. Pass tools to Gemini model
const response = await ai.models.generateContent({
  model: "gemini-2.5-flash",
  contents: "Create an Aurora Shimmer Card for Component Studio",
  config: {
    tools: [{ functionDeclarations }],
  },
});

// 3. Forward function calls back to http://localhost:3000/api/mcp
if (response.functionCalls && response.functionCalls.length > 0) {
  for (const call of response.functionCalls) {
    const execRes = await fetch("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        functionCall: {
          name: call.name,
          args: call.args,
        },
      }),
    });
    const result = await execRes.json();
    console.log("Component Studio Result:", result);
  }
}
```

---

## 3. Connecting with Google Antigravity IDE

In Antigravity or your agent configuration file, add the Stdio server under `mcpServers`:

```json
{
  "mcpServers": {
    "component-studio": {
      "command": "bun",
      "args": ["run", "scripts/mcp-server.ts"]
    }
  }
}
```

---

## 4. Connecting with Claude Desktop

Add this configuration to `%APPDATA%\Claude\claude_desktop_config.json` (Windows) or `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

```json
{
  "mcpServers": {
    "component-studio": {
      "command": "bun",
      "args": ["run", "C:\\Users\\ASUS\\Desktop\\CP\\scripts\\mcp-server.ts"]
    }
  }
}
```

---

## 5. Connecting with Cursor / Windsurf

Add this configuration to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "component-studio": {
      "type": "stdio",
      "command": "bun",
      "args": ["run", "scripts/mcp-server.ts"]
    }
  }
}
```

---

## 6. Available MCP Tools Reference (9 Tools)

All tool schemas are defined in `lib/mcp/schemas.ts` as the single source of truth, and invalid arguments return concise field-level hints (`formatZodErrorForLlm`).

### 1. `create_component`
Creates a new component in the registry (saved to Cloud Storage / Redis and/or local `registry/components/<slug>/`), emits a live-sync event, and returns closed-loop `validation` feedback.
- **Arguments:**
  - `name` (string, required): Human-readable component display name (e.g. `"Aurora Glow Card"`). Must be explicitly provided.
  - `componentCode` (string, required): Complete React TSX source code for `component.tsx`.
  - `slug` (string, optional): Kebab-case URL slug. Derived from `name` if omitted.
  - `category` (string, optional, default `"Custom"`): Component category (e.g. `"Cards"`, `"Buttons"`, `"Navigation"`, `"Hero"`, `"Effects"`).
  - `description` (string, optional): Short description of functionality and aesthetics.
  - `defaultCode` (string, optional): Complete TSX code for `default.tsx` importing and rendering the component. Auto-generated if omitted.
  - `dependencies` (array of strings, optional): Required npm packages (e.g. `["framer-motion", "lucide-react"]`).
  - `css` (string, optional): Optional custom CSS rules for `index.css`.

### 2. `get_component`
Fetches source code, manifest metadata, dependencies, and the `npx shadcn@latest add` command for a component.
- **Arguments:**
  - `slug` (string, required): Component slug or ID.
  - `includeCheckpoints` (boolean, optional, default `false`): When `false`, strips heavy `files` snapshots from `manifest.variants[].checkpoints[]` (keeping lightweight metadata, `fileCount`, and `fileNames`) for token efficiency. Set `true` to include full historical snapshots.

### 3. `list_components`
Returns a summary catalog of components in the registry.
- **Arguments:**
  - `category` (string, optional): Filter by category (case-insensitive).
  - `search` (string, optional): Substring search matching name, slug, or description.
  - `limit` (integer, optional, `1`–`1000`, default `50`): Maximum items to return.

### 4. `update_component`
Updates an existing component's code files or manifest metadata, snapshots a version checkpoint (unless `createCheckpoint: false`), runs closed-loop `validation`, and emits a live-sync event.
- **Arguments:**
  - `slug` (string, required): Component slug to update.
  - `componentCode`, `defaultCode`, `css`, `name`, `description`, `category`, `dependencies`, `changeMessage`, `baseVersion` (all optional).
  - `createCheckpoint` (boolean, optional, default `true`): Whether to snapshot current state into version history before applying new changes.

### 5. `patch_component`
Applies fast, targeted search/replace code patches atomically inside the write lock without resending entire files, snapshots a new version checkpoint, and returns closed-loop `validation` feedback. Rejects ambiguous `search` blocks that match more than once.
- **Arguments:**
  - `slug` (string, required): Component slug to patch.
  - `patches` (array, required, min 1): Ordered `{ file?: "component.tsx" | "default.tsx" | "index.css", search: string, replace: string }` operations.
  - `changeMessage` (string, optional): Description of what changed in this patched version.
  - `baseVersion` (string, optional): Optional past version identifier (e.g. `"v1"`) to base the patch on.

### 6. `diff_versions`
Computes a line-by-line unified diff and change statistics between two versions of a component.
- **Arguments:**
  - `slug` (string, required): Component slug.
  - `fromVersion` (string, optional): Base version ID (e.g. `"v1"`). Defaults to previous version.
  - `toVersion` (string, optional): Target version ID (e.g. `"v2"`). Defaults to current active version.
  - `file` (`"component.tsx" | "default.tsx" | "index.css" | "all"`, optional, default `"all"`): File scope to diff.

### 7. `validate_component`
Pre-flight compiler and guideline validator. Checks React 19 TSX syntax via Sucrase, auto-detects imported npm dependencies, and scores 21st.dev / Component Studio guideline compliance (`0`–`100`).
- **Arguments:**
  - `componentCode` (string, required): React TSX source code for `component.tsx`.
  - `defaultCode` (string, optional): Demo code for `default.tsx`.
  - `css` (string, optional): Custom rules for `index.css`.
  - `dependencies` (array of strings, optional): Declared npm packages.

### 8. `delete_component`
Removes a component from the registry and cleans its entry from `registry/index.json`.
- **Arguments:**
  - `slug` (string, required): Component slug to delete.
  - `confirm` (boolean, required): Must be explicitly set to `true` to permanently delete the component.

### 9. `manage_versions`
Manages version history, checkpoints, and revisions for a component.
- **Arguments:**
  - `slug` (string, required): Component slug.
  - `action` (`"list" | "restore" | "delete"`, required): Version history action.
  - `targetVersion` (string, optional): Version ID to restore (required when `action: "restore"`).
  - `versionIds` (array of strings, optional): Version IDs to delete (required when `action: "delete"`).

---

## 7. Closed-Loop Validation Feedback

Every write mutation (`create_component`, `update_component`, and `patch_component`) automatically runs `validateComponent` and embeds a structured `validation` object in the tool result:

- `valid` (boolean): Overall pass status.
- `compilesCleanly` (boolean): Whether `component.tsx` and `default.tsx` compile cleanly via Sucrase.
- `componentSyntaxError` / `demoSyntaxError`: Exact compiler error if syntax fails.
- `guidelineScore` (number, `0`–`100`): Compliance score against Component Studio & 21st.dev authoring rules.
- `autoMergedDependencies` (string[]): Detected npm packages automatically merged.
- `errors`, `warnings`, `fixSuggestions`: Actionable diagnostics so AI clients can self-correct in a single turn.

---

## 8. Resources, Templates & Prompts

### Static Resources (`resources/list` & `resources/read`)
- **`registry://index`** (`application/json`): Summary catalog of all components in the registry.
- **`design://guidelines`** (`text/markdown`): Authoritative Component Studio & 21st.dev authoring guidelines (`"use client"`, `*Props`, `cn()`, `const settings` + `Demo(props: Partial<typeof settings>)`, `../components/ui/component`, Tailwind v3 Play CDN + `dark:` + semantic CSS variables, `tabular-nums`, no `transition-all`, and `COPILOT_PREMIUM_DESIGN_MANIFESTO`).
- **`design://tokens`** (`application/json`): Tailwind v3 Play CDN CSS variables (`light` / `dark`), `tailwindExtendColors`, `studioThemeTokens`, `cssDirectives`, and `sandboxImportAliases`.

### Resource Templates (`resources/templates/list`)
- **`component://{slug}`** (`application/json`): Dynamic template returning the complete source package (`component.tsx`, `default.tsx`, `index.css`) and manifest for any component by slug.

### Prompts (`prompts/list` & `prompts/get`)
- **`create-component-guidelines`**: Guided system/user prompt messages sourced from `lib/mcp/design-context.ts` detailing React 19, Tailwind v3 Play CDN, shadcn/ui tokens, and 21st.dev Demo Controls rules.

---

## 9. Live Sync & Security (`MCP_API_KEY`)

### Real-Time Studio Sync
Tool writes emit events to the Redis-backed distributed event log (`cp:mcp:events`, with in-memory fallback when Redis is unconfigured). Component Studio (`useMcpLiveSync`) polls `/api/mcp?mode=events` with an in-flight guard and clock-skew calibration. If the user has unsaved local edits (`repoSyncStatus === "dirty"`), Studio preserves local work and surfaces a non-destructive warning toast with a **Reload** action.

### Optional Authentication & Guardrails
By default, local requests require no authentication. To secure the HTTP endpoint when exposing it over a tunnel or public deployment:
1. Set `MCP_API_KEY="your-secret-token"` in your `.env.local`.
2. Clients must then include:
   - Header: `Authorization: Bearer your-secret-token`
   - Or header: `x-mcp-key: your-secret-token`

Secret verification uses SHA-256 + `crypto.timingSafeEqual`, alongside IP rate limiting (`120` requests/minute) and a `2 MB` JSON request body limit.
