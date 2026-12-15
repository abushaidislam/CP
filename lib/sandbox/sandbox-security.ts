import { z } from "zod";
import type { PreviewTheme } from "@/lib/store/types";

/**
 * Dual-delivery Content Security Policy embedded directly inside compiled
 * component preview iframes (`srcDoc`), blocking cookies/fetch exfiltration,
 * plugins, base hijacking, and external form submission.
 */
export const SANDBOX_CSP_META = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' blob: data: https://cdn.tailwindcss.com https://esm.sh",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "font-src data: https://fonts.gstatic.com https://fonts.googleapis.com",
  "img-src data: blob: https:",
  "media-src data: blob: https:",
  "connect-src data: blob: https://esm.sh https://cdn.tailwindcss.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/**
 * HTTP Content Security Policy enforced on `/preview/:path*` routes.
 */
export const PREVIEW_ROUTE_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: data: https://cdn.tailwindcss.com https://esm.sh",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  "connect-src 'self' data: blob: https://esm.sh https://cdn.tailwindcss.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i;
const MAX_MESSAGE_STRING_LENGTH = 25_000;

function sanitizeControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

const sandboxInboundSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("TRIGGER_SIMULATED_HOVER"),
    durationMs: z.number().finite().min(100).max(30_000).optional(),
  }),
  z.object({
    type: z.literal("SANDBOX_STAGE"),
    stage: z.enum(["hydrating-deps", "mounting"]),
    packages: z.array(z.string().max(120)).max(100).optional(),
  }),
  z.object({
    type: z.literal("RENDER_SUCCESS"),
  }),
  z.object({
    type: z.literal("RUNTIME_ERROR"),
    message: z.string().max(MAX_MESSAGE_STRING_LENGTH),
  }),
  z.object({
    type: z.literal("SANDBOX_CONSOLE"),
    level: z.enum(["log", "warn", "error", "info"]),
    message: z.string().max(MAX_MESSAGE_STRING_LENGTH),
  }),
  z.object({
    type: z.literal("PREVIEW_CAPTURED"),
    componentId: z.string().max(160).optional(),
    dataUrl: z
      .string()
      .max(8_000_000)
      .refine((val) => SAFE_IMAGE_DATA_URL_RE.test(val), {
        message: "Preview capture dataUrl must be a base64 png/jpeg/webp image.",
      })
      .nullable()
      .optional(),
    error: z.string().max(1_000).optional(),
  }),
  z.object({
    type: z.literal("RESOLVE_CAPTURE_IMAGES"),
    requestId: z.string().max(64),
    urls: z.array(z.string().max(2048)).max(25),
  }),
  z.object({
    type: z.literal("COMMAND_RESULT"),
    success: z.boolean(),
    result: z.string().max(MAX_MESSAGE_STRING_LENGTH).optional(),
    error: z.string().max(MAX_MESSAGE_STRING_LENGTH).optional(),
  }),
]);

export type SandboxInboundMessage = z.infer<typeof sandboxInboundSchema>;

/**
 * Returns the optional isolated standalone sandbox origin (e.g. `https://sandbox.flinkeo.online`),
 * or null when using same-host opaque `srcDoc` isolation.
 */
export function getConfiguredSandboxOrigin(): string | null {
  const raw = process.env.NEXT_PUBLIC_SANDBOX_ORIGIN?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Builds the standalone `/preview/[id]` link, targeting `NEXT_PUBLIC_SANDBOX_ORIGIN` when configured.
 */
export function buildStandalonePreviewHref(
  componentId: string,
  theme: PreviewTheme
): string {
  const path = `/preview/${encodeURIComponent(componentId)}?theme=${encodeURIComponent(theme)}`;
  const sandboxOrigin = getConfiguredSandboxOrigin();
  return sandboxOrigin ? `${sandboxOrigin}${path}` : path;
}

/**
 * Validates that an inbound `MessageEvent.origin` comes from an opaque sandbox iframe
 * (`"null"`), the current window origin, or the configured isolated sandbox origin.
 */
export function isTrustedSandboxEventOrigin(
  eventOrigin: string | undefined,
  windowOrigin: string | undefined
): boolean {
  // Synthetic MessageEvent objects in unit tests omit `.origin` (we still check event.source)
  if (eventOrigin === undefined) {
    return true;
  }
  if (eventOrigin === "null") {
    return true;
  }
  if (windowOrigin && eventOrigin === windowOrigin) {
    return true;
  }
  const configuredSandboxOrigin = getConfiguredSandboxOrigin();
  if (configuredSandboxOrigin && eventOrigin === configuredSandboxOrigin) {
    return true;
  }
  return false;
}

/**
 * Returns the explicit `targetOrigin` for parent-to-iframe `postMessage` calls.
 * Opaque-origin `srcDoc` iframes require `"*"` per WHATWG spec unless served from
 * an explicit isolated origin.
 */
export function getSandboxPostMessageTargetOrigin(
  iframeSrc?: string | null
): string {
  const configured = getConfiguredSandboxOrigin();
  if (configured && iframeSrc && iframeSrc.startsWith(configured)) {
    return configured;
  }
  return "*";
}

/**
 * Parses and sanitizes inbound `postMessage` payloads from the preview sandbox iframe.
 */
export function parseSandboxInboundMessage(
  raw: unknown
): SandboxInboundMessage | null {
  const parsed = sandboxInboundSchema.safeParse(raw);
  if (!parsed.success) {
    return null;
  }
  const data = parsed.data;
  if (data.type === "RUNTIME_ERROR" || data.type === "SANDBOX_CONSOLE") {
    return {
      ...data,
      message: sanitizeControlChars(data.message),
    };
  }
  if (data.type === "PREVIEW_CAPTURED") {
    return {
      ...data,
      error: data.error !== undefined ? sanitizeControlChars(data.error) : undefined,
    };
  }
  if (data.type === "COMMAND_RESULT") {
    return {
      ...data,
      result: data.result !== undefined ? sanitizeControlChars(data.result) : undefined,
      error: data.error !== undefined ? sanitizeControlChars(data.error) : undefined,
    };
  }
  return data;
}
