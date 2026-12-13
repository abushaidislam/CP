# 04 — Security, Sandboxing & Compliance Guidelines

## 1. Threat Model Summary

Moving from a single-user app to a multi-tenant SaaS introduces four critical attack surfaces:
1. **Cross-Tenant XSS via Untrusted TSX (`/preview`):** Malicious JSX reading `document.cookie` or calling authenticated APIs on the primary origin.
2. **MCP Authentication & Prompt Injection:** Weak token validation or malicious component descriptions hijacking connected AI coding agents.
3. **Supply-Chain Poisoning via Registry/CLI:** Malicious dependencies or `eval`/exfiltration patterns published into shared `@org` or public registries.
4. **Authorization Bypass:** Relying on Next.js middleware (`proxy.ts`) alone without route-level tenant checks.

---

## 2. Three-Layer `/preview` Sandbox Isolation (Mandatory)

Untrusted TSX compiled with Sucrase must **never** run on `app.componentstudio.dev`:

1. **Separate Registrable Origin:**
   - Host `/preview` exclusively on `sandbox.componentstudio.dev`.
   - Zero cookies, `localStorage`, or `IndexedDB` shared with `app.componentstudio.dev`.
   - All primary auth cookies must be `HttpOnly; Secure; SameSite=Lax`.
2. **Restrictive Iframe & Dual CSP:**
   - Embed previews with `<iframe sandbox="allow-scripts allow-forms">` — **strictly omit** `allow-same-origin`, `allow-top-navigation`, and `allow-popups-to-escape-sandbox`.
   - Deliver CSP via **both** HTTP response headers and `<meta http-equiv="Content-Security-Policy">` (Firefox ignores the iframe `csp` attribute):
     ```text
     default-src 'none';
     script-src 'self' 'unsafe-inline' blob:;
     style-src 'self' 'unsafe-inline';
     img-src data: blob:;
     connect-src 'none';
     ```
3. **Hardened `postMessage` Bridge:**
   - Specify exact target origin (`https://sandbox.componentstudio.dev`), never `'*'`.
   - Validate `event.origin`, `event.source`, and a strict Zod schema on every inbound message. Never pass message strings to `innerHTML` or `dangerouslySetInnerHTML`.

---

## 3. Authentication, RBAC & Route-Level Enforcement

- **Better Auth (`v1.7.x`):** Use GitHub/Google OAuth + Organizations plugin backed by Neon Postgres.
- **No Middleware-Only Auth:** Following Next.js middleware bypass lessons (CVE-2025-29927), every API route handler (`/api/v1/*`) and Server Action must explicitly call `requireWorkspaceAccess(session, orgId, requiredRole)` before reading or mutating data.
- **PostgreSQL RLS:** Enable Row-Level Security on all tenant tables as a secondary barrier.

---

## 4. MCP Server OAuth 2.1 & Prompt-Injection Defense

- **OAuth 2.1 + PKCE (`S256`):** Implement on `/api/mcp` using a patched release of `@cloudflare/workers-oauth-provider` (past CVE-2025-4144), bound to `OAUTH_KV`, with `global_fetch_strictly_public` enabled in `wrangler.jsonc` to prevent CIMD SSRF.
- **Discovery & Audience Validation:** Serve RFC 9728 Protected Resource Metadata (`/.well-known/oauth-protected-resource`) and RFC 8414 Authorization Server Metadata; strictly validate the `aud` claim on every MCP request.
- **Prompt-Injection Sanitization:** Before returning component `description`, `title`, or `usage` fields over MCP to Cursor/Claude, strip control characters, XML/HTML tags, and instruction-like override patterns, and wrap untrusted text in explicit data delimiters.

---

## 5. Static AST Security Scanner on Publish

Every component version submitted to `/api/v1/registries/.../publish` must pass an automated AST scan before persistence:
- **Blocked APIs:** `eval`, `new Function`, `document.cookie`, `window.parent`, `window.top`, `localStorage`, `sessionStorage`, `child_process`, `fs`.
- **Dependency Allowlist:** Validate `imports` against workspace-approved npm packages (e.g., `react`, `lucide-react`, `framer-motion`/`motion`, `@radix-ui/*`, `clsx`, `tailwind-merge`, `class-variance-authority`).
- **Immutability & Integrity:** Store SHA-256 `content_hash` for every published version; disallow silent overwrites of existing semver tags.

---

## 6. Legal, Privacy & Content Moderation

- **Terms of Service & DMCA:** Include a clear DMCA takedown workflow and copyright/trademark disclaimer for Reference-to-Registry uploads (users must attest they have rights to convert uploaded references; block hotlinking of third-party brand assets).
- **GDPR & Data Deletion:** Provide self-serve organization/account deletion cascading across Neon Postgres and Cloudflare R2, plus 30-day auto-expiry on temporary reference uploads.
