# 10 — Migration Strategy & 90-Day Execution Roadmap

## 1. Data & Codebase Migration Strategy

### 1.1 Migrating from Upstash Redis to Neon Postgres + R2
Currently, `scripts/sync-registry-to-redis.ts` and `app/api/registry` persist component data in Upstash Redis. To transition without breaking existing components:
1. **Dual-Read Fallback (Phase 1):** Update `/api/registry` to read from Neon Postgres + R2 first, falling back to legacy Redis keys for the default/founder workspace during cutover.
2. **Idempotent Backfill Script:** Write `scripts/migrate-redis-to-neon-r2.ts` to read all existing `registry/` items from Redis, upload immutable `1.0.0` bundles to Cloudflare R2, generate AST metadata + `pgvector` embeddings, and insert into Neon Postgres under the founder's initial Organization.
3. **Cutover & Redis Cleanup:** Verify 100% parity between legacy Redis counts and Neon/R2 records, then switch Redis strictly to rate limiting and hot manifest caching.

### 1.2 Backward Compatibility for `/preview` & `cstudio`
- Redirect legacy same-origin `/preview` embeds to `sandbox.componentstudio.dev` via `postMessage` handshake.
- Keep `cstudio` CLI compatible with local `registry/` workflows while adding `cstudio login` and `@org/slug` remote publishing.

---

## 2. 90-Day Execution Roadmap

### Phase 1: Days 1–30 — Multi-Tenant Foundation & Security Hardening
- [ ] Provision **Neon Serverless Postgres + Cloudflare Hyperdrive** and **Cloudflare R2** buckets.
- [ ] Implement Drizzle ORM schema (`organizations`, `workspaces`, `registries`, `components`, `component_versions`, `design_tokens`, `api_keys`, `usage_ledger`).
- [ ] Integrate **Better Auth** (GitHub/Google OAuth + Organizations/RBAC) and enforce route-handler tenant checks across all `/api/*` endpoints.
- [ ] Deploy `/preview` to **separate isolated origin** (`sandbox.componentstudio.dev`) with strict dual CSP and schema-validated `postMessage`.
- [ ] Upgrade `/api/mcp` to **OAuth 2.1 + PKCE + RFC 9728 metadata + `aud` validation** via `@cloudflare/workers-oauth-provider` + `OAUTH_KV`.
- [ ] Deploy `@upstash/ratelimit` per-workspace quotas and **tiered Gemini routing** (Flash-Lite default, Flash metered, Argon paid/BYOK).

### Phase 2: Days 31–60 — Design-System Governance, GitHub Sync & Agency Portals
- [ ] Offload `/api/ast-analyze` to dedicated **AST Worker + Cloudflare Queues**; add static AST security scanner on publish.
- [ ] Upgrade `/api/repo-sync` into a **GitHub App** scanning `components/ui` and Tailwind v4 `@theme` tokens to auto-populate `/design-system`.
- [ ] Ship **AI Drift Guard**: `check_design_compliance` MCP tool + **GitHub Action** PR gate (token violations, accessibility, `pgvector` duplicate detection).
- [ ] Launch **Agency Portal Mode** (multi-workspace client portals, custom domains, `cstudio handoff`).
- [ ] Wire **Polar.sh Pro** subscriptions, webhooks, and AI credit meters in `polar.config.ts`.

### Phase 3: Days 61–90 — Wedge Launch, Design Partners & Initial MRR
- [ ] **Founding Agency Partners (Weeks 9–10):** Onboard 10 boutique React/Next.js agencies (50% founding discount in exchange for 2+ live client portals and weekly feedback).
- [ ] **Public Wedge Launch (Week 11):** Release the free, rate-limited **"Reference-to-Registry + Anti-Slop Audit Sandbox"** on Product Hunt, Hacker News, and X.
- [ ] **Day 90 Exit Criteria:**
  - 30+ active multi-user workspaces
  - 10–15 paying Team/Agency accounts ($1,500–$3,500+ MRR)
  - >85% weekly active MCP/CLI retention
  - Zero cross-tenant or sandbox security regressions
