# 07 — CLI (`cstudio`) & GitHub Governance Specification

## 1. Upgrading `cstudio` CLI for Multi-Tenancy

Currently located in `cli/src/` (`index.ts`, `config.ts`, `daemon.ts`, `publish-runner.ts`), `cstudio` will evolve from a personal 21st.dev publisher into a multi-tenant team and agency CLI:

### 1.1 New CLI Commands & Auth
- `cstudio login` — Initiates OAuth 2.1 Device Authorization flow (or accepts `--token cs_live_...` for CI/CD) and stores scoped credentials in `~/.cstudio/config.json`.
- `cstudio workspace use <org>/<workspace>` — Sets active tenant context.
- `cstudio sync` — Pulls/pushes components between local `components/ui` and the workspace registry using semantic AST diffing (preserving local customizations via 3-way merge prompts).
- `cstudio check [paths...]` — Runs AI Drift Guard locally or in CI against the active workspace's tokens and registry.
- `cstudio handoff --client <workspace>` — *(Agency Tier)* Generates a client-ready `.mcp.json`, `components.json` (`@client/ui` namespace), and scoped read-only API token for seamless client handover.

*Note per `AGENTS.md`:* Any modifications to `cli/src/` must bump `cli/package.json` independently (`bun run cli:version:patch|minor|major`) and rebuild `cli/dist/index.js` (`bun run cli:build`).

---

## 2. GitHub App & Multi-Repo Sync (`/api/repo-sync`)

1. **Installation & Discovery:** Teams install the Component Studio GitHub App on selected repositories. On installation or push to `main`, a signed webhook (`X-Hub-Signature-256`) enqueues a job to Cloudflare Queues.
2. **Zero-Storybook Scanning:** The AST Worker scans `components/ui/**` and `app/globals.css` (`@theme` block) or `tokens.json`, extracting prop interfaces and live dependencies to populate `/design-system` automatically.
3. **PR-Based Upstream Sync (Never Direct Push to `main`):** When a canonical component in `@org/ui` is updated, `/api/repo-sync` opens a reviewable Pull Request in subscribed consuming repositories with a semantic changelog and prop diff.

---

## 3. AI Drift Guard GitHub Action

Teams add a lightweight workflow (`.github/workflows/component-studio-guard.yml`) to gate AI-generated Pull Requests:
- **Step 1:** Collects changed `*.tsx` / `*.jsx` files in the PR.
- **Step 2:** Calls `POST /api/v1/workspaces/:workspaceId/compliance-check` with a CI-scoped API key.
- **Step 3:** Posts inline PR review annotations and optionally blocks merge if:
  - Hardcoded hex colors (`#3b82f6`) or arbitrary spacing (`p-[13px]`) violate `design_tokens`.
  - A new component duplicates >80% structural/semantic similarity (via `pgvector` + AST props) of an existing `@org/ui` primitive.
  - Interactive elements lack accessible labels or `prefers-reduced-motion` support.
