import { createHash, createHmac, randomUUID, timingSafeEqual } from "crypto";
import type { ApiKeyScope } from "@/lib/auth/api-key-auth";

const DEFAULT_OAUTH_TTL_SEC = 3600;
const AUTH_CODE_TTL_SEC = 300;
const SAFE_SCOPE_LIST: ApiKeyScope[] = [
  "mcp:tools",
  "registry:read",
  "registry:write",
  "cli:sync",
];

const globalForOAuth = globalThis as unknown as {
  __cpOAuthUsedCodes?: Map<string, number>;
  __cpOAuthEphemeralSecret?: string;
};

function getOAuthSigningSecret(): string {
  const configured =
    process.env.OAUTH_SIGNING_SECRET?.trim() ||
    process.env.STUDIO_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();
  if (configured) return configured;

  if (!globalForOAuth.__cpOAuthEphemeralSecret) {
    globalForOAuth.__cpOAuthEphemeralSecret = randomUUID() + randomUUID();
  }
  return globalForOAuth.__cpOAuthEphemeralSecret;
}

function getUsedCodesMap(): Map<string, number> {
  if (!globalForOAuth.__cpOAuthUsedCodes) {
    globalForOAuth.__cpOAuthUsedCodes = new Map();
  }
  const now = Date.now();
  for (const [key, exp] of globalForOAuth.__cpOAuthUsedCodes.entries()) {
    if (exp <= now) {
      globalForOAuth.__cpOAuthUsedCodes.delete(key);
    }
  }
  return globalForOAuth.__cpOAuthUsedCodes;
}

/**
 * Validates that an OAuth redirect_uri uses HTTPS or loopback HTTP (`localhost`/`127.0.0.1`).
 */
export function isAllowedOAuthRedirectUri(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname === "[::1]")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Computes `BASE64URL(SHA256(verifier))` and performs timing-safe PKCE `S256` comparison.
 */
export function verifyPkceS256(
  codeVerifier: string,
  expectedChallenge: string
): boolean {
  if (
    !codeVerifier ||
    !expectedChallenge ||
    codeVerifier.length < 43 ||
    codeVerifier.length > 128
  ) {
    return false;
  }
  const digest = createHash("sha256")
    .update(codeVerifier, "ascii")
    .digest("base64url");
  const a = Buffer.from(digest, "utf8");
  const b = Buffer.from(expectedChallenge, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Filters requested OAuth scopes down to known valid Component Studio API scopes.
 */
export function normalizeOAuthScopes(rawScope?: string | null): ApiKeyScope[] {
  if (!rawScope || !rawScope.trim()) {
    return ["mcp:tools", "registry:read"];
  }
  const requested = rawScope
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s): s is ApiKeyScope =>
      SAFE_SCOPE_LIST.includes(s as ApiKeyScope)
    );
  const deduped = Array.from(new Set(requested));
  if (!deduped.includes("mcp:tools")) {
    deduped.unshift("mcp:tools");
  }
  return deduped;
}

function signPayload(payloadObj: Record<string, unknown>, prefix: string): string {
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", getOAuthSigningSecret())
    .update(`${prefix}${payloadB64}`, "utf8")
    .digest("base64url");
  return `${prefix}${payloadB64}.${sig}`;
}

function verifySignedToken<T>(token: string, prefix: string): T | null {
  if (!token.startsWith(prefix)) return null;
  const raw = token.slice(prefix.length);
  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0) return null;

  const payloadB64 = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = createHmac("sha256", getOAuthSigningSecret())
    .update(`${prefix}${payloadB64}`, "utf8")
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    return JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as T;
  } catch {
    return null;
  }
}

export interface OAuthAuthCodeClaims {
  typ: "auth_code";
  jti: string;
  sub: string;
  orgId: string;
  wsId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  aud: string;
  scopes: ApiKeyScope[];
  iat: number;
  exp: number;
}

export interface OAuthAccessTokenClaims {
  typ: "oauth_access";
  sub: string;
  orgId: string;
  wsId: string;
  clientId: string;
  aud: string;
  iss: string;
  scopes: ApiKeyScope[];
  iat: number;
  exp: number;
}

/**
 * Issues a short-lived HMAC-signed PKCE authorization code bound to client + redirect URI.
 */
export function issueOAuthAuthorizationCode(params: {
  userId: string;
  organizationId: string;
  workspaceId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  audience: string;
  scopes: ApiKeyScope[];
}): string {
  const now = Math.floor(Date.now() / 1000);
  const claims: OAuthAuthCodeClaims = {
    typ: "auth_code",
    jti: randomUUID(),
    sub: params.userId,
    orgId: params.organizationId,
    wsId: params.workspaceId,
    clientId: params.clientId,
    redirectUri: params.redirectUri,
    codeChallenge: params.codeChallenge,
    aud: params.audience,
    scopes: params.scopes,
    iat: now,
    exp: now + AUTH_CODE_TTL_SEC,
  };
  return signPayload(
    claims as unknown as Record<string, unknown>,
    "cs_code_"
  );
}

/**
 * Verifies, consumes (single-use), and exchanges an OAuth 2.1 PKCE authorization code.
 */
export function exchangeOAuthAuthorizationCode(params: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
  expectedOrigin: string;
  requestedResource?: string;
}):
  | { ok: true; accessToken: string; expiresIn: number; scope: string; claims: OAuthAccessTokenClaims }
  | { ok: false; error: string; errorDescription: string } {
  const claims = verifySignedToken<OAuthAuthCodeClaims>(params.code, "cs_code_");
  const now = Math.floor(Date.now() / 1000);

  if (!claims || claims.typ !== "auth_code") {
    return {
      ok: false,
      error: "invalid_grant",
      errorDescription: "Authorization code is invalid or malformed.",
    };
  }
  if (claims.exp <= now) {
    return {
      ok: false,
      error: "invalid_grant",
      errorDescription: "Authorization code has expired.",
    };
  }
  const used = getUsedCodesMap();
  if (used.has(claims.jti)) {
    return {
      ok: false,
      error: "invalid_grant",
      errorDescription: "Authorization code has already been used.",
    };
  }
  if (claims.clientId !== params.clientId) {
    return {
      ok: false,
      error: "invalid_grant",
      errorDescription: "client_id does not match authorization request.",
    };
  }
  if (claims.redirectUri !== params.redirectUri) {
    return {
      ok: false,
      error: "invalid_grant",
      errorDescription: "redirect_uri does not match authorization request.",
    };
  }
  if (!verifyPkceS256(params.codeVerifier, claims.codeChallenge)) {
    return {
      ok: false,
      error: "invalid_grant",
      errorDescription: "PKCE code_verifier verification failed.",
    };
  }
  if (
    params.requestedResource &&
    params.requestedResource.replace(/\/$/, "") !== claims.aud.replace(/\/$/, "")
  ) {
    return {
      ok: false,
      error: "invalid_target",
      errorDescription: "Requested resource does not match bound audience.",
    };
  }

  used.set(claims.jti, claims.exp * 1000);

  const accessClaims: OAuthAccessTokenClaims = {
    typ: "oauth_access",
    sub: claims.sub,
    orgId: claims.orgId,
    wsId: claims.wsId,
    clientId: claims.clientId,
    aud: claims.aud,
    iss: params.expectedOrigin,
    scopes: claims.scopes,
    iat: now,
    exp: now + DEFAULT_OAUTH_TTL_SEC,
  };

  const accessToken = signPayload(
    accessClaims as unknown as Record<string, unknown>,
    "cs_oauth_"
  );
  return {
    ok: true,
    accessToken,
    expiresIn: DEFAULT_OAUTH_TTL_SEC,
    scope: claims.scopes.join(" "),
    claims: accessClaims,
  };
}

/**
 * Verifies an OAuth 2.1 `cs_oauth_...` Bearer token including strict `aud` validation.
 */
export function verifyOAuthAccessToken(
  token: string,
  expectedAudience: string
):
  | { ok: true; claims: OAuthAccessTokenClaims }
  | { ok: false; reason: string } {
  const claims = verifySignedToken<OAuthAccessTokenClaims>(token, "cs_oauth_");
  if (!claims || claims.typ !== "oauth_access") {
    return { ok: false, reason: "Invalid OAuth 2.1 access token." };
  }
  const now = Math.floor(Date.now() / 1000);
  if (claims.exp <= now) {
    return { ok: false, reason: "OAuth 2.1 access token has expired." };
  }
  if (
    claims.aud.replace(/\/$/, "") !== expectedAudience.replace(/\/$/, "")
  ) {
    return {
      ok: false,
      reason: `Token audience mismatch (expected ${expectedAudience}).`,
    };
  }
  return { ok: true, claims };
}

/**
 * Builds RFC 9728 OAuth 2.0 Protected Resource Metadata for `/api/mcp`.
 */
export function buildProtectedResourceMetadata(origin: string) {
  const cleanOrigin = origin.replace(/\/$/, "");
  return {
    resource: `${cleanOrigin}/api/mcp`,
    authorization_servers: [cleanOrigin],
    bearer_methods_supported: ["header"],
    scopes_supported: [...SAFE_SCOPE_LIST],
    resource_name: "Component Studio MCP Server",
    resource_documentation: `${cleanOrigin}/account`,
  };
}

/**
 * Builds RFC 8414 OAuth 2.0 Authorization Server Metadata with PKCE S256 support.
 */
export function buildAuthorizationServerMetadata(origin: string) {
  const cleanOrigin = origin.replace(/\/$/, "");
  return {
    issuer: cleanOrigin,
    authorization_endpoint: `${cleanOrigin}/api/oauth/authorize`,
    token_endpoint: `${cleanOrigin}/api/oauth/token`,
    registration_endpoint: `${cleanOrigin}/api/oauth/register`,
    scopes_supported: [...SAFE_SCOPE_LIST],
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    service_documentation: `${cleanOrigin}/account`,
  };
}

/**
 * Builds RFC 9728 `WWW-Authenticate` challenge header for 401 MCP responses.
 */
export function buildMcpOAuthChallengeHeader(origin: string): string {
  const cleanOrigin = origin.replace(/\/$/, "");
  return `Bearer resource_metadata="${cleanOrigin}/.well-known/oauth-protected-resource"`;
}
