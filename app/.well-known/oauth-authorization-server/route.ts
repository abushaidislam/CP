import { NextRequest, NextResponse } from "next/server";
import { buildAuthorizationServerMetadata } from "@/lib/auth/oauth-pkce";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version",
  "Cache-Control": "public, max-age=300",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  return NextResponse.json(buildAuthorizationServerMetadata(origin), {
    status: 200,
    headers: CORS_HEADERS,
  });
}
