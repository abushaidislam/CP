import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAllowedOAuthRedirectUri } from "@/lib/auth/oauth-pkce";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * POST /api/oauth/register
 * RFC 7591 Dynamic Client Registration for public OAuth 2.1 + PKCE MCP clients.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "invalid_client_metadata", error_description: "Invalid JSON body." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const rawRedirectUris = Array.isArray(body.redirect_uris)
    ? body.redirect_uris.filter((u): u is string => typeof u === "string")
    : [];

  if (
    rawRedirectUris.length === 0 ||
    !rawRedirectUris.every((u) => isAllowedOAuthRedirectUri(u))
  ) {
    return NextResponse.json(
      {
        error: "invalid_redirect_uri",
        error_description:
          "All redirect_uris must use HTTPS or loopback HTTP (localhost/127.0.0.1).",
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const clientName =
    typeof body.client_name === "string" && body.client_name.trim()
      ? body.client_name.trim().slice(0, 80)
      : "MCP Client";

  const clientId =
    "cs_client_" +
    createHash("sha256")
      .update(`${clientName}:${rawRedirectUris.join(",")}`)
      .digest("hex")
      .slice(0, 16);

  return NextResponse.json(
    {
      client_id: clientId,
      client_name: clientName,
      redirect_uris: rawRedirectUris,
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201, headers: CORS_HEADERS }
  );
}
