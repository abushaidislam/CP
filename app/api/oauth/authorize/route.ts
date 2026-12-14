import { NextRequest, NextResponse } from "next/server";
import {
  isAllowedOAuthRedirectUri,
  issueOAuthAuthorizationCode,
  normalizeOAuthScopes,
} from "@/lib/auth/oauth-pkce";
import { getAuthenticatedTenantContext } from "@/lib/auth/tenant-context";

/**
 * GET /api/oauth/authorize
 * OAuth 2.1 Authorization Endpoint enforcing PKCE (S256) and authenticated Supabase session.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const responseType = sp.get("response_type")?.trim();
  const clientId = sp.get("client_id")?.trim();
  const redirectUri = sp.get("redirect_uri")?.trim();
  const codeChallenge = sp.get("code_challenge")?.trim();
  const codeChallengeMethod = sp.get("code_challenge_method")?.trim();
  const state = sp.get("state")?.trim() || undefined;
  const resource = sp.get("resource")?.trim() || `${req.nextUrl.origin}/api/mcp`;
  const scopes = normalizeOAuthScopes(sp.get("scope"));

  if (!redirectUri || !isAllowedOAuthRedirectUri(redirectUri)) {
    return NextResponse.json(
      {
        error: "invalid_request",
        error_description:
          "Missing or disallowed redirect_uri (must be HTTPS or localhost/127.0.0.1).",
      },
      { status: 400 }
    );
  }

  const redirectWithError = (error: string, description: string) => {
    const dest = new URL(redirectUri);
    dest.searchParams.set("error", error);
    dest.searchParams.set("error_description", description);
    if (state) dest.searchParams.set("state", state);
    return NextResponse.redirect(dest, 302);
  };

  if (responseType !== "code") {
    return redirectWithError(
      "unsupported_response_type",
      'Only response_type="code" is supported.'
    );
  }
  if (!clientId || clientId.length < 3) {
    return redirectWithError("invalid_request", "Missing valid client_id.");
  }
  if (codeChallengeMethod !== "S256" || !codeChallenge || codeChallenge.length < 43) {
    return redirectWithError(
      "invalid_request",
      'OAuth 2.1 requires PKCE with code_challenge_method="S256".'
    );
  }

  const snapshot = await getAuthenticatedTenantContext();
  if (!snapshot.authenticated || !snapshot.user) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set(
      "next",
      `${req.nextUrl.pathname}${req.nextUrl.search}`
    );
    return NextResponse.redirect(loginUrl, 302);
  }

  if (!snapshot.activeOrganization || !snapshot.activeWorkspace) {
    return redirectWithError(
      "access_denied",
      "No active organization or workspace found for this user account."
    );
  }

  const code = issueOAuthAuthorizationCode({
    userId: snapshot.user.id,
    organizationId: snapshot.activeOrganization.id,
    workspaceId: snapshot.activeWorkspace.id,
    clientId,
    redirectUri,
    codeChallenge,
    audience: resource,
    scopes,
  });

  const target = new URL(redirectUri);
  target.searchParams.set("code", code);
  if (state) target.searchParams.set("state", state);
  return NextResponse.redirect(target, 302);
}
