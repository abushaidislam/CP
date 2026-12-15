import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  checkRateLimit,
  getClientIp,
  verifyPayloadSize,
  verifySameOriginRequest,
} from "@/lib/security/api-guard";

const requestSchema = z.object({
  urls: z.array(z.string().trim().min(1).max(2048)).min(1).max(20),
});

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 4500;
const MAX_REDIRECT_HOPS = 3;

const ALLOWED_IMAGE_MIME_RE =
  /^image\/(?:png|jpeg|jpg|webp|gif|avif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/i;

function isPrivateOrReservedIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedHostname(rawHost: string): boolean {
  const host = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host) return true;

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".arpa") ||
    host === "metadata.google.internal"
  ) {
    return true;
  }

  if (/^(?:\d+|0x[0-9a-f]+)$/i.test(host)) {
    return true;
  }

  if (isPrivateOrReservedIpv4(host)) {
    return true;
  }

  // IPv6 loopback, unspecified, ULA (fc00::/7), link-local (fe80::/10), IPv4-mapped (hex or dotted)
  if (host.includes(":")) {
    if (
      host === "::" ||
      host === "::1" ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe8") ||
      host.startsWith("fe9") ||
      host.startsWith("fea") ||
      host.startsWith("feb")
    ) {
      return true;
    }
    const v4Dotted = host.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (v4Dotted && isPrivateOrReservedIpv4(v4Dotted[1])) {
      return true;
    }
    const v4Hex = host.match(/::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
    if (v4Hex) {
      const hi = parseInt(v4Hex[1], 16);
      const lo = parseInt(v4Hex[2], 16);
      const mappedIp = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      if (isPrivateOrReservedIpv4(mappedIp)) {
        return true;
      }
    }
  }

  return false;
}

export function validateExternalImageUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (isBlockedHostname(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function fetchImageAsDataUrl(rawUrl: string): Promise<string | null> {
  let currentUrl = validateExternalImageUrl(rawUrl);
  if (!currentUrl) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
      const res = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: "image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*;q=0.8",
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc || hop === MAX_REDIRECT_HOPS) return null;
        const nextUrl = validateExternalImageUrl(
          new URL(loc, currentUrl).toString()
        );
        if (!nextUrl) return null;
        currentUrl = nextUrl;
        continue;
      }

      if (!res.ok) return null;

      const rawCt = (res.headers.get("content-type") || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      if (!ALLOWED_IMAGE_MIME_RE.test(rawCt)) {
        return null;
      }

      const contentLen = Number(res.headers.get("content-length") || "0");
      if (Number.isFinite(contentLen) && contentLen > MAX_IMAGE_BYTES) {
        return null;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
        return null;
      }

      const normalizedMime = rawCt === "image/jpg" ? "image/jpeg" : rawCt;
      return `data:${normalizedMime};base64,${buf.toString("base64")}`;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  const originCheck = verifySameOriginRequest(req);
  if (!originCheck.valid) {
    return NextResponse.json(
      { success: false, error: originCheck.reason || "Forbidden." },
      { status: 403 }
    );
  }

  const rateLimit = checkRateLimit(
    getClientIp(req),
    "preview-image-proxy",
    40,
    60_000
  );
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: "Too many image proxy requests." },
      { status: 429 }
    );
  }

  const sizeCheck = verifyPayloadSize(req, 64 * 1024);
  if (!sizeCheck.valid && sizeCheck.errorResponse) {
    return sizeCheck.errorResponse;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Invalid image URL list." },
      { status: 400 }
    );
  }

  const uniqueUrls = Array.from(new Set(parsed.data.urls));
  const resolved: Record<string, string> = {};

  await Promise.all(
    uniqueUrls.map(async (url) => {
      const dataUrl = await fetchImageAsDataUrl(url);
      if (dataUrl) {
        resolved[url] = dataUrl;
      }
    })
  );

  return NextResponse.json({
    success: true,
    resolved,
  });
}
