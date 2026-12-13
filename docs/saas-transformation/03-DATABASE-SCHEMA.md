# 03 — Database Schema & Multi-Tenant Data Model

## 1. Multi-Tenancy Hierarchy

All tenant data follows a strict ownership chain:
`Organization` → `Workspace (or Client Portal)` → `Registry` → `Component` → `ComponentVersion`

Every tenant-scoped table includes `organization_id` (and `workspace_id` where applicable) indexed for fast lookups and protected by PostgreSQL Row-Level Security (RLS) as a defense-in-depth layer alongside application-level Drizzle ORM filters.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ memberships : has
    organizations ||--o{ memberships : contains
    organizations ||--o{ workspaces : owns
    workspaces ||--o{ registries : hosts
    workspaces ||--o{ design_tokens : defines
    registries ||--o{ components : contains
    components ||--o{ component_versions : versions
    organizations ||--o{ api_keys : issues
    organizations ||--o{ usage_ledger : tracks
```

---

## 3. Core PostgreSQL Schema (Drizzle ORM)

### 3.1 Identity & Multi-Tenancy (Managed by Better Auth + Extensions)
- `users`: `id (uuid PK)`, `email (unique)`, `name`, `avatar_url`, `created_at`
- `sessions`: `id`, `user_id (FK)`, `token (unique)`, `expires_at`, `active_organization_id`
- `organizations`: `id (uuid PK)`, `name`, `slug (unique)`, `plan_tier` (`free` | `pro` | `team` | `agency`), `polar_customer_id`, `custom_domain (nullable)`, `created_at`
- `memberships`: `id (uuid PK)`, `organization_id (FK)`, `user_id (FK)`, `role` (`owner` | `admin` | `editor` | `viewer`), `created_at`

### 3.2 Workspaces, Design Tokens & Portals
- `workspaces`:
  - `id (uuid PK)`, `organization_id (FK)`, `name`, `slug`
  - `is_client_portal (boolean)`, `portal_public_read (boolean)`, `custom_domain (nullable)`
  - `github_installation_id (nullable)`, `github_repo_full_name (nullable)`, `default_branch`
  - `created_at`, `updated_at`
  - *Unique index:* `(organization_id, slug)`
- `design_tokens`:
  - `id (uuid PK)`, `workspace_id (FK)`, `organization_id (FK)`
  - `source` (`tailwind_v4` | `figma` | `manual`), `tokens_json (jsonb)`, `css_variables (text)`
  - `version_hash (text)`, `updated_at`

### 3.3 Registry & Versioned Components
- `registries`:
  - `id (uuid PK)`, `workspace_id (FK)`, `organization_id (FK)`
  - `namespace (text)` (e.g., `@acme`, `@client-ui` — unique per org/public)
  - `visibility` (`private` | `public` | `portal_shared`)
  - `created_at`
- `components`:
  - `id (uuid PK)`, `registry_id (FK)`, `organization_id (FK)`
  - `slug (text)`, `title (text)`, `description (text)`, `category (text)`
  - `latest_version (text)`, `deprecated_at (timestamp nullable)`
  - `embedding (vector(768))` — *pgvector embedding for semantic deduplication in AI Drift Guard*
  - `created_at`, `updated_at`
  - *Unique index:* `(registry_id, slug)`
- `component_versions`:
  - `id (uuid PK)`, `component_id (FK)`, `organization_id (FK)`
  - `version (text)` (immutable semver, e.g., `1.0.0`)
  - `r2_bundle_key (text)` (points to immutable R2 JSON/source bundle)
  - `content_hash (text)` (SHA-256 integrity check)
  - `ast_metadata (jsonb)` (extracted props, exports, dependencies, token usage)
  - `security_scan_status` (`passed` | `flagged` | `rejected`)
  - `published_by (FK -> users.id)`, `created_at`
  - *Unique index:* `(component_id, version)`

### 3.4 API Keys, Usage Ledger & Audit Logs
- `api_keys`:
  - `id (uuid PK)`, `organization_id (FK)`, `workspace_id (FK nullable)`
  - `name (text)`, `key_prefix (text)` (e.g., `cs_live_`), `key_hash (text)` (SHA-256)
  - `scopes (text[])` (`registry:read`, `registry:write`, `mcp:tools`, `cli:sync`)
  - `last_used_at`, `expires_at`, `revoked_at`
- `usage_ledger`:
  - `id (uuid PK)`, `organization_id (FK)`, `user_id (FK nullable)`
  - `action_type` (`ai_gen_lite` | `ai_gen_flash` | `ai_gen_argon` | `video_transcode` | `drift_check`)
  - `credits_delta (integer)`, `model_used (text)`, `tokens_in (integer)`, `tokens_out (integer)`
  - `created_at`
- `audit_logs`:
  - `id (uuid PK)`, `organization_id (FK)`, `actor_id (FK nullable)`, `event_type (text)`, `metadata (jsonb)`, `created_at`

---

## 4. Cloudflare R2 Object Layout

All immutable artifacts are stored in R2 under deterministic, tenant-prefixed paths:
- `registries/{organization_id}/{registry_id}/{slug}/{version}/registry-item.json` — Standard shadcn-compatible payload
- `registries/{organization_id}/{registry_id}/{slug}/{version}/source.tsx` — Raw component source
- `references/{organization_id}/{workspace_id}/{job_id}/{filename}` — Uploaded Reference-to-Registry screenshots/videos (subject to 30-day lifecycle expiry for temporary inputs)
- `thumbnails/{organization_id}/{component_id}/{version}.png` — Rendered preview snapshots
