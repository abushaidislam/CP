# 02 — System Architecture & Infrastructure Blueprint

## 1. Architectural Overview

Component Studio transitions from a single-user Next.js 16 + Cloudflare Workers (OpenNext) + Upstash Redis app to a **multi-tenant, edge-first SaaS** split across four security and workload boundaries:

1. **Primary Application Plane (`app.componentstudio.dev`):** Next.js 16 (App Router) on Cloudflare Workers via `@opennextjs/cloudflare`, handling Studio UI, Design System Portals, Auth, Billing, and API routes.
2. **Isolated Preview Sandbox Plane (`sandbox.componentstudio.dev`):** A completely separate registrable domain serving `/preview` to isolate untrusted user TSX execution from session cookies and storage.
3. **Async Compute & AST Worker Plane:** Dedicated Cloudflare Worker service bindings and Cloudflare Queues for heavy AST repository scanning, static security linting, and Reference-to-Registry validation jobs (preventing primary Worker 128 MB isolate memory exhaustion).
4. **Data & Artifact Plane:** Neon Serverless Postgres (via Cloudflare Hyperdrive) for relational multi-tenant state, Cloudflare R2 for immutable component bundles and media, and Upstash Redis for edge rate limiting and hot caching.

---

## 2. High-Level Topology

```mermaid
flowchart LR
    User["Browser / Studio UI"] --> CFW["Cloudflare WAF + Rate Limit"]
    CLI["cstudio CLI / AI Agents (Cursor, Claude)"] --> CFW
    CFW -->|"app.componentstudio.dev"| AppWorker["Next.js 16 Worker (OpenNext)"]
    CFW -->|"sandbox.componentstudio.dev"| SandboxWorker["Isolated Preview Origin"]
    User -->|"postMessage (origin-checked)"| SandboxWorker

    AppWorker -->|"Better Auth + Drizzle"| Hyperdrive["Cloudflare Hyperdrive"]
    Hyperdrive --> Neon["Neon Serverless Postgres (+ pgvector)"]
    AppWorker -->|"Rate Limit & Cache"| Redis["Upstash Redis"]
    AppWorker -->|"Bundles & Media"| R2["Cloudflare R2 (Zero Egress)"]
    AppWorker -->|"OAuth 2.1 / KV"| OAuthKV["Cloudflare KV"]
    AppWorker -->|"Async Jobs"| Queue["Cloudflare Queues"]
    Queue --> ASTWorker["AST & Validation Worker (Oxc/Sucrase)"]
    AppWorker -->|"Tiered Routing"| Gemini["Google Gemini API"]
```

---

## 3. Runtime Constraints & Engineering Mitigations

Cloudflare Workers (OpenNext) imposes strict runtime limits that must be designed around:

| Constraint | Limit | Mitigation in Component Studio |
| :--- | :--- | :--- |
| **Worker Bundle Size** | 10 MB compressed | Keep primary Next.js Worker lean; do not bundle full `typescript` compiler. Offload heavy AST parsing to a dedicated AST Worker using lightweight Sucrase/Acorn/Oxc WASM. |
| **Isolate Memory** | 128 MB | Stream R2 uploads/downloads; paginate large repo scans via Cloudflare Queues; keep Zod schemas modular. |
| **No Native `.node` Addons** | Disallowed in `nodejs_compat` | Never use `sharp`, `bcrypt`, or `better-sqlite3`. Use Web Crypto (`scrypt`/`PBKDF2`) via Better Auth and Cloudflare Images/R2. |
| **No `runtime = 'edge'`** | Rejected by OpenNext CF | Use standard Node-compatible App Router handlers with `nodejs_compat` enabled in `wrangler.jsonc`. |
| **Next.js 16 Security** | Middleware bypass risk | Never rely solely on `proxy.ts` for auth. Enforce session and `org_id` checks inside every Server Action and API route handler. |

---

## 4. Storage Partitioning Strategy

- **Neon Postgres + Hyperdrive:** Source of truth for `organizations`, `workspaces`, `users`, `memberships`, `registries`, `components`, `component_versions`, `design_tokens`, `api_keys`, `usage_ledger`, and `pgvector` component embeddings. Hyperdrive connection pooling eliminates TCP/TLS cold-start overhead from Workers.
- **Cloudflare R2:** Stores immutable versioned component source files, compiled shadcn registry JSON payloads (`/r/{org}/{name}@{version}.json`), uploaded reference screenshots/videos, and rendered thumbnails with zero egress fees.
- **Upstash Redis:** Strictly scoped to `@upstash/ratelimit` token buckets, short-lived preview/OAuth state, and hot registry manifest caching.
- **Cloudflare KV (`OAUTH_KV`):** Dedicated backing store for `@cloudflare/workers-oauth-provider` tokens and Dynamic Client Registration metadata for `/api/mcp`.
