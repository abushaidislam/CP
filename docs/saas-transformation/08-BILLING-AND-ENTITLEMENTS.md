# 08 — Billing, Quotas & Entitlements Architecture

## 1. Merchant of Record: Polar.sh Pro

For B2B SaaS (Team & Agency tiers) and metered AI credits, **Polar.sh** serves as the Merchant of Record (MoR):
- **Global Tax Compliance:** Automatically handles VAT, GST, and US sales tax remittance.
- **Declarative Configuration:** Products, seats, subscriptions, and AI credit meters modeled in `polar.config.ts`.
- **Unit Economics:** Pro plan ($20/mo + 3.8% + $0.40/tx) preserves >91% modeled gross margins on $99–$249/mo contracts.
- **Operational Caveat:** Account for Polar's 7-day settlement hold on new organizations and ensure acceptable-use policies align with MoR terms. *(Reserve Stripe Connect strictly if a future third-party creator payout tier is ever added.)*

---

## 2. Entitlements & Quota Enforcement Matrix

| Resource / Limit | Free Personal | Pro ($29/mo) | Team / Studio ($99/mo) | Agency ($249/mo) |
| :--- | :--- | :--- | :--- | :--- |
| **Seats per Org** | 1 | 2 | 10 | 25 |
| **Workspaces / Client Portals** | 1 | 3 | 5 | 25 |
| **Private Registries** | 0 (Public only) | 3 | Unlimited | Unlimited |
| **Custom Portal Domain** | No | No | No | Yes |
| **Monthly AI Credits** | 10 | 100 | 500 | 1,500 |
| **BYOK (Gemini)** | No | Yes | Yes | Yes |
| **GitHub App & PR Drift Guard** | No | No | Yes | Yes |
| **Agency White-Label Handoff** | No | No | Partial | Full |

---

## 3. Webhook Synchronization & Lifecycle

- **Endpoint:** `POST /api/webhooks/polar` (verified via Polar webhook signature).
- **Events Handled:**
  - `subscription.created` / `subscription.updated` → Updates `organizations.plan_tier`, resets/grants monthly AI credit allowance in `usage_ledger`.
  - `subscription.canceled` / `subscription.revoked` → Schedules downgrade to `free` at period end; **never deletes** private components, instead switching excess private registries to read-only until upgraded or pruned.
  - `order.paid` (Top-up credit packs) → Atomically credits `usage_ledger`.

---

## 4. Dual-Layer Rate Limiting

1. **Edge Layer (Cloudflare WAF):** Drops unauthenticated IP floods and credential-stuffing bursts before Workers CPU bills.
2. **Application Layer (`@upstash/ratelimit`):**
   - Module-scoped Upstash Redis client using `ctx.waitUntil(pending)` on Cloudflare Workers.
   - Plan-aware sliding-window limits:
     - `/api/mcp` & `/r/*`: 60 req/min (Free), 300 req/min (Pro), 1,200 req/min (Team/Agency).
     - `/api/v1/.../ai-assistant`: 5 req/min (Free), 20 req/min (Pro), 60 req/min (Team/Agency).
