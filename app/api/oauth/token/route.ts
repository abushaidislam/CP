import { NextRequest, NextResponse } from "next/server";
import { exchangeOAuthAuthorizationCode } from "@/lib/auth/oauth-pkce";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

async function parseTokenBody(req: NextRequest): Promise<Record<string, string>> {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  if (contentType.includes("application/json")) {
    const raw = (await req.json()) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw || {})) {
      if (typeof v === "string") out[k] = v;
    }
    return out;
  }

  const text = await req.text();
  const params = new URLSearchParams(text);
  const out: Record<string, string> = {};
  params.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

/**
 * POST /api/oauth/token
 * Exchanges an OAuth 2.1 PKCE authorization code for an `aud`-scoped Bearer token.
 */
export async function POST(req: NextRequest) {
  let params: Record<string, string>;
  try {
    params = await parseTokenBody(req);
  } catch {
    return NextResponse.json(
      { error: "invalid_request", error_description: "Malformed token request body." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (params.grant_type !== "authorization_code") {
    return NextResponse.json(
      {
        error: "unsupported_grant_type",
        error_description: 'Only grant_type="authorization_code" is supported.',
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const result = exchangeOAuthAuthorizationCode({
    code: params.code || "",
    clientId: params.client_id || "",
    redirectUri: params.redirect_uri || "",
    codeVerifier: params.code_verifier || "",
    expectedOrigin: req.nextUrl.origin,
    requestedResource: params.resource || undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        error_description: result.errorDescription,
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    {
      access_token: result.accessToken,
      token_type: "Bearer",
      expires_in: result.expiresIn,
      scope: result.scope,
    },
    { status: 200, headers: CORS_HEADERS }
  );
}
