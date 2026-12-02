# Enterprise MCP Server Architecture & Gemini Connector Specification

**Spec ID:** `2026-11-21-enterprise-mcp-server-design`  
**Status:** Implemented & Upgraded  
**Author:** Antigravity  
**Target:** Component Studio (`C:\Users\ASUS\Desktop\CP`)

---

## 1. Executive Summary

Component Studio provides a production-grade, enterprise-ready **Model Context Protocol (MCP)** server architecture. This allows AI assistants (including Google Gemini, Claude Desktop, Antigravity IDE, Cursor, and custom Gemini agent connectors) to generate, validate, patch, inspect, and manage React 19 / Tailwind CSS v3 sandbox components directly within the project's registry and Cloud Storage (Upstash Redis).

The integration provides **Dual Transports**:
1. **Stdio Transport (`scripts/mcp-server.ts`)**: For desktop IDEs, CLI runners, and agent harnesses like Antigravity, Claude Desktop, and Cursor.
2. **Streamable HTTP / SSE Transport (`app/api/mcp/route.ts`)**: Implements MCP **`2025-03-26`** (with `2024-11-05` legacy negotiation) for remote web agents, Gemini Custom App Connectors, and `@google/genai` function calling.

Both transports connect to a **Unified MCP Service (`lib/mcp/component-service.ts`)**, **Single-Source-of-Truth Schemas (`lib/mcp/schemas.ts`)**, and **Design Context (`lib/mcp/design-context.ts`)** encapsulating registry operations, closed-loop validation, file I/O security, distributed Redis event sync, and optional Git commits.

---

## 2. Core Principles & Enterprise Standards

To match the standards of industry leaders (Anthropic, Figma, Vercel, Google):
1. **Streamable HTTP (`2025-03-26`) & Protocol Adherence**: Supports `initialize` session headers (`Mcp-Session-Id`, `MCP-Protocol-Version`), `ping`, `202 Accepted` for notifications, JSON-RPC batching (up to 50 requests), `DELETE /api/mcp` session termination, SSE keep-alive streams, and HTTP `200` JSON-RPC error payloads.
2. **Single-Source-of-Truth Schemas**: `lib/mcp/schemas.ts` generates sanitized JSON Schemas (`getMcpToolsMetadata()`) and concise field-level Zod errors (`formatZodErrorForLlm`) shared across MCP `tools/list`, `?format=gemini`, and Stdio.
3. **Strict Security & Path Sanitization**: Zero directory traversal risk (`resolveSafeComponentDir`); SHA-256 + `crypto.timingSafeEqual` for `MCP_API_KEY`; IP rate limiting (`checkRateLimit`); and `2 MB` body limits (`readJsonWithLimit`).
4. **Atomic Writes & Write Locks**: Serialized write mutex (`withWriteLock`) prevents concurrent index corruption and TOCTOU races (including atomic read-modify-write in `patch_component`).
5. **Closed-Loop Contract & Compile Validation**: `create_component`, `update_component`, and `patch_component` automatically run `validateComponent` (Sucrase JSX/TSX compiler + dependency auto-detection + 0–100 guideline linter) and return structured `validation` feedback.
6. **Distributed Live-Sync & Conflict Safety**: Tool mutations append to Redis list `cp:mcp:events` (`lib/storage/redis-client.ts`, with in-memory fallback). Studio's `useMcpLiveSync` polls `?mode=events` with an in-flight guard, server-clock calibration, and a non-destructive conflict toast when local unsaved edits exist.
7. **Typography & Styling Adherence**: Studio UI conforms strictly to `AGENTS.md` rules (`font-sans` for UI chrome, `font-mono` exclusively for code, slugs, commands, and AST).

---

## 3. System Architecture

```mermaid
flowchart TD
    subgraph Clients["AI Clients & Connectors"]
        GeminiWeb["Gemini Custom App / Web Connector"]
        AntigravityApp["Google Antigravity IDE"]
        ClaudeDesktop["Claude Desktop"]
        CursorEditor["Cursor / Windsurf"]
    end

    subgraph TransportLayer["Transport Layer"]
        HttpRoute["Next.js Route Handler: /api/mcp (Streamable HTTP 2025-03-26 / SSE)"]
        StdioScript["Stdio CLI Server: scripts/mcp-server.ts"]
    end

    subgraph CoreService["Unified MCP Core (lib/mcp/)"]
        Schemas["Zod Schemas & Metadata (schemas.ts)"]
        DesignCtx["Design Guidelines & Tokens (design-context.ts)"]
        Service["ComponentRegistryService (component-service.ts)"]
        Validation["Sucrase & Guideline Validator"]
        WriteLock["Repo Write Mutex"]
    end

    subgraph Storage["Storage, Events & Studio UI"]
        RedisStore["Upstash Redis (components + cp:mcp:events)"]
        ComponentFiles["registry/components/[slug]/
├── component.tsx
├── default.tsx
├── manifest.json
└── index.css"]
        IndexJson["registry/index.json"]
        StudioUI["Studio UI & useMcpLiveSync (/studio/[slug])"]
    end

    GeminiWeb -->|"POST / GET / DELETE"| HttpRoute
    AntigravityApp -->|"stdio JSON-RPC"| StdioScript
    ClaudeDesktop -->|"stdio JSON-RPC"| StdioScript
    CursorEditor -->|"stdio JSON-RPC"| StdioScript

    HttpRoute & StdioScript --> Schemas
    HttpRoute & StdioScript --> DesignCtx
    HttpRoute & StdioScript --> Service

    Service --> WriteLock
    WriteLock --> Validation
    Validation --> RedisStore
    Validation --> ComponentFiles
    Validation --> IndexJson
    RedisStore -.->|"GET ?mode=events"| StudioUI
    ComponentFiles & IndexJson --> StudioUI
```

---

## 4. MCP Primitives Specification

### 4.1 Tools (9 Total)

#### 1. `create_component`
Creates a brand-new component in the registry, saves it to Cloud Storage (Upstash Redis) / local files, emits a live-sync event, and returns closed-loop `validation` feedback.
- **Input Schema:**
  - `name` (string, required): Human-readable component name (must be explicitly provided; no silent fallback).
  - `componentCode` (string, required): Complete source code for `component.tsx`.
  - `slug` (string, optional): Kebab-case URL-safe slug. Derived from `name` if omitted.
  - `category` (string, optional, default `"Custom"`): Category (e.g., `"Cards"`, `"Buttons"`, `"Navigation"`, `"Hero"`, `"Effects"`).
  - `description` (string, optional): Concise explanation of functionality and aesthetics.
  - `defaultCode` (string, optional): Complete source code for `default.tsx` rendering the preview. Auto-generated if omitted.
  - `dependencies` (array of strings, optional): Required npm packages (e.g. `["framer-motion", "lucide-react"]`).
  - `css` (string, optional): Custom CSS for `index.css`.
- **Execution Output:** `success`, `slug`, `studioUrl`, `shadcnAddCommand`, `filesCreated`, `validation` (`McpValidationFeedback`), `message`.

#### 2. `get_component`
Retrieves the active source code, manifest, dependencies, and `npx shadcn@latest add` command for an existing component.
- **Input Schema:**
  - `slug` (string, required): Slug or ID of the component.
  - `includeCheckpoints` (boolean, optional, default `false`): Omits heavy historical `checkpoints[].files` payloads by default (keeping metadata, `fileCount`, and `fileNames`) to prevent token bloat; set `true` for full historical snapshots.

#### 3. `list_components`
Returns a filtered or complete summary list of components in the registry.
- **Input Schema:**
  - `category` (string, optional): Filter by category (case-insensitive).
  - `search` (string, optional): Substring search across name, slug, or description.
  - `limit` (integer, optional, `1`–`1000`, default `50`): Maximum items to return.

#### 4. `update_component`
Updates code files, metadata, or dependencies for an existing component, runs closed-loop `validation`, and snapshots a version checkpoint unless `createCheckpoint: false`.
- **Input Schema:**
  - `slug` (string, required): Slug of the component to update.
  - `name`, `description`, `category`, `componentCode`, `defaultCode`, `css`, `dependencies`, `changeMessage`, `baseVersion` (all optional).
  - `createCheckpoint` (boolean, optional, default `true`): Whether to snapshot current state into version history before saving.
- **Execution Output:** `success`, `slug`, `version`, `updatedAt`, `validation` (`McpValidationFeedback`), `message`.

#### 5. `patch_component`
Applies targeted search/replace blocks atomically inside `withWriteLock`, snapshots a new version checkpoint, and returns closed-loop `validation` feedback. Rejects ambiguous `search` strings matching `> 1` occurrence with a clear count hint.
- **Input Schema:**
  - `slug` (string, required): Slug of the component to patch.
  - `patches` (array, required, min 1): `{ file?: "component.tsx" | "default.tsx" | "index.css", search: string, replace: string }`.
  - `changeMessage` (string, optional): Description of what changed.
  - `baseVersion` (string, optional): Past version ID to base the patch on.
- **Execution Output:** `success`, `slug`, `version`, `updatedAt`, `appliedPatches`, `validation` (`McpValidationFeedback`), `message`.

#### 6. `diff_versions`
Computes a line-by-line unified diff and change statistics between two versions of a component.
- **Input Schema:**
  - `slug` (string, required): Component slug.
  - `fromVersion` (string, optional): Base version ID (defaults to previous version).
  - `toVersion` (string, optional): Target version ID (defaults to current active version).
  - `file` (`"component.tsx" | "default.tsx" | "index.css" | "all"`, optional, default `"all"`): File scope.

#### 7. `validate_component`
Pre-flight compiler and guideline validator checking React 19 TSX syntax via Sucrase, auto-detecting imported npm dependencies, and scoring Component Studio / 21st.dev guideline compliance (`0`–`100`).
- **Input Schema:**
  - `componentCode` (string, required): TSX source code for `component.tsx`.
  - `defaultCode` (string, optional): Demo TSX for `default.tsx`.
  - `css` (string, optional): Custom CSS for `index.css`.
  - `dependencies` (array of strings, optional): Declared npm packages.

#### 8. `delete_component`
Deletes a component from Redis/disk and updates `registry/index.json`.
- **Input Schema:**
  - `slug` (string, required): Component slug.
  - `confirm` (boolean, required): Must be explicitly passed as `true` (no silent default).

#### 9. `manage_versions`
Lists, restores, or prunes version checkpoints for a component.
- **Input Schema:**
  - `slug` (string, required): Component slug.
  - `action` (`"list" | "restore" | "delete"`, required): Action to perform.
  - `targetVersion` (string, optional): Required for `action: "restore"`.
  - `versionIds` (array of strings, optional): Required for `action: "delete"`.

---

### 4.2 Resources & Resource Templates

#### Static Resources (`resources/list` & `resources/read`)
- `registry://index` (`application/json`): The summary catalog of all components in the registry.
- `design://guidelines` (`text/markdown`): Authoritative Component Studio & 21st.dev authoring rules (`"use client"`, `*Props`, `cn()`, `const settings` + `Demo(props: Partial<typeof settings>)`, `../components/ui/component`, Tailwind v3 Play CDN + `dark:` + semantic CSS variables, `tabular-nums`, no `transition-all`, `COPILOT_PREMIUM_DESIGN_MANIFESTO`).
- `design://tokens` (`application/json`): Tailwind v3 Play CDN CSS variables (`light` / `dark`), `tailwindExtendColors`, `studioThemeTokens`, `cssDirectives`, and `sandboxImportAliases` matching `lib/sandbox/sandbox-compiler.ts` and `app/globals.css`.

#### Resource Templates (`resources/templates/list`)
- `component://{slug}` (`application/json`): Dynamic resource template providing the complete code package and manifest for any component by slug.

---

### 4.3 Prompts

- `create-component-guidelines`: Enriched prompt messages generated by `getCreateComponentPromptMessages()` in `lib/mcp/design-context.ts`, detailing React 19 rules, Tailwind v3 Play CDN + semantic CSS variables, `default` + named exports, and 21st.dev native Demo Controls.

---

## 5. Security, Guardrails & Quality Assurance

1. **Path Traversal Protection**: Enforce `resolveSafeComponentDir(cwd, slug)` which verifies that paths never escape `registry/components/`.
2. **Authentication, Rate Limiting & Body Caps**:
   - HTTP transport supports optional `MCP_API_KEY` verification (`Authorization: Bearer <token>` or `x-mcp-key`) using SHA-256 + `crypto.timingSafeEqual`.
   - Protected by IP-based rate limiting (`checkRateLimit`, 120 req/min) and `readJsonWithLimit` (`2 MB` max body).
3. **TypeScript Verification**: All MCP code and transports pass `bun x tsc --noEmit`.
4. **Automated Test Coverage**: Test suites under `tests/mcp/` (`component-service.test.ts`, `http-mcp.test.ts`, `stdio-mcp.test.ts`, `version-control.test.ts`, `redis-integration.test.ts`, `e2e-mcp.test.ts`) verify protocol compliance, tools, resources, prompts, validation feedback, atomic patching, and boundary conditions.
