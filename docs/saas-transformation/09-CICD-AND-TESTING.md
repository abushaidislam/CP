# 09 — CI/CD Pipeline, Testing & Observability

## 1. CI/CD Pipeline (GitHub Actions)

Every Pull Request and merge to `main` runs an automated verification pipeline:

1. **Static & Type Checks:**
   - `bun x tsc --noEmit` (Web App — must pass with 0 errors per `AGENTS.md`).
   - `bun run --cwd cli typecheck` (CLI package).
   - `bun run lint` (ESLint).
2. **Automated Test Suites:**
   - `bun test` (Unit & integration tests in `tests/` and `cli/test`).
   - **Multi-Tenant Security Regression Suite:** Automated tests verifying:
     - Cross-tenant isolation (Org A token cannot read/write Org B workspace or registry).
     - `/preview` sandbox headers (`CSP`, absence of `allow-same-origin`, origin-checked `postMessage`).
     - AST security scanner blocks `eval`, `document.cookie`, and unauthorized imports.
     - MCP OAuth 2.1 `aud` validation rejects mismatched tokens.
3. **Build & Bundle Budget Check:**
   - `bun run cli:build` (builds `cli/dist/index.js`).
   - `bun run cf:build` (`opennextjs-cloudflare build`) — asserts compressed Worker bundle remains safely under Cloudflare's 10 MB limit.
4. **Database Migrations & Deploy:**
   - Staging (`staging.componentstudio.dev`): Auto-deploys on merge to `main` after running Drizzle migrations against Neon staging branch.
   - Production (`app.componentstudio.dev` & `sandbox.componentstudio.dev`): Tag-triggered or manual-approval deploy via `wrangler deploy`, running `drizzle-kit migrate` against Neon production first.

---

## 2. Environments

| Environment | App Origin | Sandbox Origin | Database |
| :--- | :--- | :--- | :--- |
| **Local Dev** | `localhost:3000` | `localhost:3001` (or isolated port) | Neon dev branch + local R2/Redis |
| **Staging** | `staging.componentstudio.dev` | `sandbox-staging.componentstudio.dev` | Neon staging branch + staging R2 |
| **Production** | `app.componentstudio.dev` | `sandbox.componentstudio.dev` | Neon production + Hyperdrive + prod R2 |

---

## 3. Observability & Alerting

- **Cloudflare Workers Observability:** Enabled in `wrangler.jsonc` (`observability.enabled: true`) for real-time request logs, CPU time tracking (monitoring the 128 MB memory and CPU-ms ceilings), and error rate alerts.
- **Structured Audit & Error Tracking:** Emit structured JSON logs with `request_id`, `organization_id`, `workspace_id`, and `route` (never logging raw API keys, `FIREBASE_TOKEN`, or `GEMINI_API_KEY`). Forward exceptions to Sentry (`@sentry/cloudflare` / edge-compatible SDK).
- **Synthetic Health Checks:** Periodic probes on `/api/health` (verifying Hyperdrive → Neon connectivity, Upstash Redis ping, and R2 head check) plus `/preview` CSP header verification.
