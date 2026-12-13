# 06 — AI Gateway, Cost Control & Reference-to-Registry Pipeline

## 1. Margin-Protection Strategy

With multimodal Gemini API rates increasing (e.g., Gemini 3.8 Flash doubling on Jan 1, 2027 to $1.50/$7.50 per 1M tokens and Gemini 4 Argon at $4.00/$20.00 per 1M tokens, with thinking tokens billed at output rates), unmetered AI endpoints will destroy SaaS gross margins. Component Studio protects its **>90% target gross margin** through tiered model routing, atomic credit metering, and strict media caps.

---

## 2. Tiered Model Routing

| Task Type | Default Model | Est. Cost / 3-Pass Component | Credit Cost | Access Tier |
| :--- | :--- | :--- | :--- | :--- |
| **AST Doc Gen, Prop Inference, Token Refactor** | Gemini 3.5 Flash-Lite | ~$0.037 | 1 credit | All tiers |
| **Screenshot-to-Component & Standard UI Synthesis** | Gemini 3.8 Flash | ~$0.126 | 3 credits | Free (capped) / Pro+ |
| **60fps Video Motion Reverse-Engineering** | Gemini 4 Argon | ~$0.34–$0.74 | 10 credits | Paid tiers or Workspace **BYOK** |

- **Bring-Your-Own-Key (BYOK):** Pro, Team, and Agency workspaces can store an encrypted Gemini API key (AES-GCM via Web Crypto using a Worker secret) to bypass platform AI credit limits on Argon/Flash workloads while still using Component Studio's AST validation and registry pipeline.

---

## 3. Reference-to-Registry Closed-Loop Pipeline

Unlike generic prompt-to-code tools, Component Studio closes the loop into a governed registry item:

```mermaid
flowchart TD
    In["1. Ingest Reference (Screenshot / <=15s Video / URL)"] --> Quota["2. Atomic Credit Reserve (Redis + Postgres)"]
    Quota --> Gen["3. Gemini Generation (Inject Workspace Design Tokens)"]
    Gen --> AST["4. AST Worker: Parse Props, Imports & Security Scan"]
    AST -->|"Fail"| Repair["Auto-Repair Pass (Max 1 Retry on Flash-Lite)"]
    Repair --> AST
    AST -->|"Pass"| Preview["5. Verify Render in Isolated Sandbox"]
    Preview --> Save["6. Save as Draft or Publish @org/component"]
```

---

## 4. Operational Cost Controls

1. **Atomic Credit Reservation:** Before invoking Gemini, atomically decrement/reserve credits in Upstash Redis + `usage_ledger` in Neon Postgres so concurrent agent requests cannot race past workspace allowances. Refund unused delta if a job fails before inference.
2. **Strict Media Caps:**
   - Screenshots: Max 5 MB (`png`, `jpeg`, `webp`).
   - Video clips: Max **15 seconds** and **20 MB** (`mp4`, `webm`), validated via `/api/video-transcode` metadata before upload to R2.
3. **Hash-Based Result Caching:** Cache deterministic AST doc/prop inference outputs in Redis/R2 keyed by `SHA-256(source + tokens_version_hash)` to avoid repeat LLM calls on unchanged code.
4. **Abuse Gating:** Video-to-Registry requires authenticated sign-in + verified email (or active paid/trial method) to prevent free-tier burner-account farming.
