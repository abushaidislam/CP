# 01 — Product Requirements Document (PRD)

**Product Name:** Component Studio  
**Target Positioning:** AI-Native Design System Governance & Reference-to-Registry Platform for React/shadcn Teams & Agencies  
**Status:** Draft v1.0 (Transition from Single-User Tool to Multi-Tenant SaaS)

---

## 1. Executive Summary & Strategic Thesis

Modern React/Next.js frontend teams have converged on Tailwind CSS v4 and shadcn/ui's "open code" model, where components live directly inside consuming repositories. Simultaneously, AI coding agents (Cursor, Claude Code, Codex, Copilot) write a growing share of UI code. This has created an acute **AI UI Drift crisis**:
1. Coding agents treat `CLAUDE.md` and `.cursor/rules` as soft context rather than hard constraints, duplicating existing `components/ui` primitives and hardcoding arbitrary Tailwind values.
2. Small design-system teams (61% operate with 1–5 people) cannot maintain heavy Storybook setups across fast-moving repositories.
3. Boutiques and agencies delivering React/shadcn apps lack a white-labeled portal to hand off governed, AI-ready component systems to clients.

**Component Studio** solves this with a dual-engine strategy:
- **Core SaaS (Retention & High-Margin Revenue):** A zero-Storybook, AST-powered design system control plane, private `@org/name` shadcn + MCP registry, AI Drift Guard (MCP + GitHub PR checks), and white-label Agency Client Portals.
- **Top-of-Funnel Wedge (Acquisition):** **Reference-to-Registry** — convert any screenshot, 60fps UI video, or URL into validated, token-compliant React 19 + Tailwind v4 + Motion code, ready to install via `npx shadcn add` or MCP.

---

## 2. Target User Personas

| Persona | Profile | Core Pain Point | Willingness to Pay |
| :--- | :--- | :--- | :--- |
| **P1: Frontend / Design System Lead** | Staff UI Engineer or Design Lead at 10–150 person SaaS company | AI agents duplicate components and ignore tokens; Storybook stories rot; Figma Code Connect is enterprise-gated | **$99–$299/mo** (Team / Scale) |
| **P2: Boutique React/Next.js Agency** | 3–15 person studio building client SaaS products | Rebuilding shadcn patterns across clients; static Figma handoffs fail once client AI agents edit code | **$99–$249/mo** (Studio / Agency) |
| **P3: Design Engineer / Indie Builder** | Solo founder or creative developer using Cursor/Claude | Wants to capture an inspiring UI interaction ("Reference-to-Registry") and reuse it cleanly across projects | **$0 Free / $29/mo Pro** |

---

## 3. Core User Flows & Functional Requirements

### 3.1 Multi-Tenant Workspaces & Agency Portals
- **FR-1.1:** Users authenticate via GitHub/Google OAuth or email/passkey and belong to one or more **Organizations**.
- **FR-1.2:** Organizations contain multiple **Workspaces** (e.g., internal product lines or separate agency client projects) with RBAC (`owner`, `admin`, `editor`, `viewer`).
- **FR-1.3:** **Agency Portal Mode:** An Organization can expose a workspace as a read-only, white-labeled `/design-system` portal (custom domain or `org.componentstudio.dev`) and transfer ownership/MCP config to the client upon handoff.

### 3.2 Zero-Storybook Design System & Private Registry
- **FR-2.1:** Connect a GitHub repository via GitHub App (`/api/repo-sync`); automatically scan `components/ui` and Tailwind v4 `@theme` / `tokens.json` via AST analysis without requiring `*.stories.tsx` files.
- **FR-2.2:** Publish immutable semantic versions (`1.0.0`, `1.1.0`) to `@org/component` in the private registry, serving standard shadcn registry JSON (`/r/{org}/{name}@{version}.json`).
- **FR-2.3:** Interactive `/studio` and isolated `/preview` allow live prop editing, theme/token switching, and responsive viewport inspection.

### 3.3 AI Drift Guard (MCP + GitHub PR Gate)
- **FR-3.1:** Expose workspace-scoped MCP tools over OAuth 2.1 (`/api/mcp`) so Cursor/Claude/Codex discover canonical primitives before writing new UI.
- **FR-3.2:** Provide `check_design_compliance` (via MCP and GitHub Action) to detect hardcoded hex colors, arbitrary Tailwind spacing, missing accessibility/reduced-motion handling, and semantic duplication of existing registry components.

### 3.4 Reference-to-Registry Onboarding Wedge
- **FR-4.1:** Users upload a screenshot or short UI recording (capped at 15s / 20 MB) or paste a reference.
- **FR-4.2:** Tiered Gemini AI pipeline generates React 19 + Tailwind v4 + Motion code mapped to the active workspace's design tokens, runs AST prop/security validation, verifies sandbox rendering, and saves directly as a draft or published registry item.

---

## 4. Non-Functional Requirements

- **Security:** Untrusted user TSX must never execute on the primary app origin; `/preview` must run on a separate registrable domain with strict CSP. All MCP endpoints must enforce OAuth 2.1 + PKCE + audience validation.
- **Performance:** Edge APIs and registry reads `<100ms` p95 via Cloudflare Workers + Hyperdrive + R2. AST scanning of large repos offloaded asynchronously via Cloudflare Queues.
- **Reliability:** Zero data loss on published component versions (immutable R2 blobs + Neon Postgres ACID transactions).
- **Cost Control:** Atomic credit reservation before AI calls; tiered Gemini model routing to sustain >85–90% SaaS gross margins.

---

## 5. Packaging & Pricing Tiers (Polar.sh)

| Tier | Price | Target | Key Entitlements |
| :--- | :--- | :--- | :--- |
| **Free Personal** | $0/mo | Solo devs / evaluation | 1 personal workspace, public registry, 10 AI credits/mo, standard rate limits |
| **Pro** | $29/mo | Design engineers | 2 seats, 3 private registries, 100 AI credits/mo, `cstudio` CLI sync, BYOK option |
| **Team / Studio** | $99/mo | SaaS teams & small studios | 10 seats, 5 workspaces/portals, GitHub App sync, AI Drift Guard PR checks, 500 AI credits/mo |
| **Agency / Scale** | $249/mo | Agencies & growing orgs | 25 client portals, custom domains, white-label MCP/CLI handoff, SSO/audit logs, 1,500 AI credits/mo |

---

## 6. Success Metrics & 90-Day Exit Criteria

- **Day 45 Gate:** Reference-to-Registry validation pass rate >80%; average AI inference cost per component `<$0.15`.
- **Day 90 Exit Criteria:**
  - 30+ active multi-user workspaces
  - 10–15 paying Team/Agency accounts ($1,500–$3,500+ initial MRR)
  - >85% weekly active MCP/CLI install retention among paying teams
  - Zero cross-tenant data leaks or sandbox XSS regressions
