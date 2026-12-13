# Component Studio — Multi-User SaaS Transformation Suite

This documentation suite defines the end-to-end product, architectural, security, and operational blueprint for transitioning **Component Studio** from a single-user personal tool into a production-level, multi-tenant SaaS platform: **AI-Native Design System Governance & Reference-to-Registry Platform** for React/shadcn teams and agencies.

## Document Index

| # | Document | Purpose |
| :--- | :--- | :--- |
| **01** | [Product Requirements Document (PRD)](./01-PRD.md) | Vision, target personas, core workflows, functional/non-functional requirements, pricing tiers, and KPIs. |
| **02** | [System Architecture & Infrastructure](./02-SYSTEM-ARCHITECTURE.md) | Multi-tenant Cloudflare Workers (OpenNext) topology, Neon Postgres + Hyperdrive, R2, Redis, and isolated preview origin. |
| **03** | [Database Schema & Data Model](./03-DATABASE-SCHEMA.md) | PostgreSQL / Drizzle ORM schema, multi-tenant RLS isolation, pgvector deduplication, and R2 storage layout. |
| **04** | [Security, Sandboxing & Compliance](./04-SECURITY-GUIDELINES.md) | Cross-origin TSX sandboxing, Better Auth + route-level RBAC, MCP OAuth 2.1 + PKCE, AST security scanning, and legal/compliance. |
| **05** | [API & MCP Protocol Specifications](./05-API-AND-MCP-SPEC.md) | Multi-tenant REST endpoints, shadcn registry JSON compatibility, MCP tools, and OAuth 2.1 discovery metadata. |
| **06** | [AI Gateway, Cost Control & Reference-to-Registry](./06-AI-COST-AND-ROUTING.md) | Tiered Gemini routing, Reference-to-Registry validation pipeline, atomic credit ledger, and media caps. |
| **07** | [CLI (`cstudio`) & GitHub Governance](./07-CLI-AND-GITHUB-SYNC.md) | Multi-tenant `cstudio` CLI, GitHub App repo-sync, AI Drift Guard PR Action, and Agency White-Label Handoff. |
| **08** | [Billing, Quotas & Entitlements](./08-BILLING-AND-ENTITLEMENTS.md) | Polar.sh Merchant of Record integration, subscription/credit entitlements, and dual-layer rate limiting. |
| **09** | [CI/CD Pipeline, Testing & Observability](./09-CICD-AND-TESTING.md) | Automated build/test/deploy workflows, Drizzle migrations, security regression suites, and monitoring. |
| **10** | [Migration Strategy & 90-Day Roadmap](./10-MIGRATION-AND-ROADMAP.md) | Redis-to-Postgres/R2 data migration plan and phased 90-day execution roadmap with exit criteria. |

---

## Current Codebase Baseline Mapped to Target SaaS

| Existing Module | Current Role | Target Multi-Tenant SaaS Role |
| :--- | :--- | :--- |
| `app/studio` | Personal UI playground | Multi-tenant workspace studio & token-aware editor |
| `app/preview` | Same-origin Sucrase live preview | Cross-origin isolated sandbox (`sandbox.componentstudio.dev`) |
| `app/design-system` | Personal design system viewer | Zero-Storybook team & white-label agency client portals |
| `app/api/ast-analyze` | Prop/import/export AST extraction | Dedicated AST Worker + AI Drift Guard & compliance linter |
| `app/api/registry` | Personal Redis-backed registry | Org/workspace-scoped versioned shadcn + MCP registry (Postgres + R2) |
| `app/api/repo-sync` | Personal GitHub sync | GitHub App multi-repo semantic diff & PR sync engine |
| `app/api/mcp` & `scripts/mcp-server.ts` | Single-user MCP server | OAuth 2.1 + PKCE multi-tenant MCP server with `check_design_compliance` |
| `app/api/ai-assistant` | Gemini UI generation | Tiered Reference-to-Registry onboarding & token-compliant generator |
| `cli/` (`cstudio`) | Local CLI & 21st.dev publisher | Authenticated multi-tenant CLI for CI/CD, sync, and agency handoff |
