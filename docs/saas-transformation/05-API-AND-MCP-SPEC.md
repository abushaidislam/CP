# 05 — API & MCP Protocol Specifications

## 1. Multi-Tenant REST API (`/api/v1/*`)

All `/api/v1/*` routes require either a **Better Auth session cookie** (browser) or a **scoped Bearer API key** (`Authorization: Bearer cs_live_...` for CLI/CI).

### 1.1 Workspaces & Design Tokens
- `GET /api/v1/orgs/:orgSlug/workspaces` — List workspaces & client portals.
- `POST /api/v1/orgs/:orgSlug/workspaces` — Create workspace (requires `admin` or `owner`).
- `GET /api/v1/workspaces/:workspaceId/tokens` — Fetch active `tokens_json` & Tailwind v4 `@theme` CSS.
- `PUT /api/v1/workspaces/:workspaceId/tokens` — Update design tokens and trigger `version_hash` bump.

### 1.2 Private & Public Registries (shadcn-Compatible)
- `GET /r/:namespace/:slug.json` (and `/r/:namespace/:slug@:version.json`)
  - Serves standard **shadcn registry-item JSON** directly from Cloudflare R2.
  - Private namespaces require `Authorization: Bearer <token>` or OAuth 2.1 token (compatible with `shadcn` CLI 3.0 namespaced registries).
- `POST /api/v1/workspaces/:workspaceId/registries/:registryId/publish`
  - **Input:** `{ slug, version, source, dependencies, registryDependencies, description, category }`
  - **Pipeline:** AST prop extraction → AST static security scan → pgvector embedding → R2 bundle write → Postgres `component_versions` insert.
  - **Response:** `201 Created` with `{ version, contentHash, r2Url }`. Rejects duplicate immutable semver tags with `409 Conflict`.

### 1.3 AST Analysis & AI Drift Guard
- `POST /api/v1/workspaces/:workspaceId/ast-analyze`
  - Proxies to the dedicated AST Worker (Oxc/Sucrase) to extract props, TypeScript interfaces, imports, and Tailwind class usage.
- `POST /api/v1/workspaces/:workspaceId/compliance-check`
  - **Input:** `{ files: [{ path, content }] }`
  - **Output:** `{ passed: boolean, violations: [{ file, line, rule, message, suggestedComponent }] }`
  - Checks: hardcoded hex/arbitrary Tailwind classes, missing `aria-*` / `prefers-reduced-motion`, and semantic duplication of existing registry components.

### 1.4 Reference-to-Registry AI Assistant
- `POST /api/v1/workspaces/:workspaceId/ai-assistant`
  - **Input:** Multipart/JSON with prompt, screenshot/video R2 key, and target `modelTier` (`lite` | `flash` | `argon`).
  - **Flow:** Atomic credit reservation → Gemini generation with workspace tokens injected → AST validation → Sandbox render check → Returns code + optional draft save.

---

## 2. MCP Server Specification (`/api/mcp`)

### 2.1 Discovery & Auth Endpoints
- `GET /.well-known/oauth-protected-resource` (RFC 9728) — Points MCP clients to the OAuth 2.1 authorization server and supported scopes (`mcp:read`, `mcp:write`, `mcp:compliance`).
- `GET /.well-known/oauth-authorization-server` (RFC 8414) — Served by `@cloudflare/workers-oauth-provider`.

### 2.2 Workspace-Scoped MCP Tools

| Tool Name | Scope | Description |
| :--- | :--- | :--- |
| `search_components` | `mcp:read` | Semantic + keyword search across the workspace's private registry (returns sanitized metadata, props, and install URI). |
| `get_component` | `mcp:read` | Fetches exact source, dependencies, and design token bindings for `@org/slug@version`. |
| `get_design_tokens` | `mcp:read` | Returns the workspace's canonical Tailwind v4 `@theme` variables and color/spacing rules. |
| `check_design_compliance` | `mcp:compliance` | Runs AI Drift Guard on proposed TSX code before the agent writes it to disk; returns violations and canonical replacements. |
| `publish_component` | `mcp:write` | Publishes a validated component version into the workspace registry (subject to AST security scan). |
