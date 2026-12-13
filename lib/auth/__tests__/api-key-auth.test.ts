import { describe, expect, it } from "bun:test";
import type { NextRequest } from "next/server";
import { extractBearerApiKey } from "../api-key-auth";

function mockRequestWithAuth(authHeader?: string): NextRequest {
  const headers = new Headers();
  if (authHeader) {
    headers.set("authorization", authHeader);
  }
  return { headers } as unknown as NextRequest;
}

describe("extractBearerApiKey", () => {
  it("extracts valid cs_live_ bearer tokens", () => {
    const req = mockRequestWithAuth("Bearer cs_live_abcdef123456");
    expect(extractBearerApiKey(req)).toBe("cs_live_abcdef123456");
  });

  it("ignores non-cs_live_ tokens and missing headers", () => {
    expect(extractBearerApiKey(mockRequestWithAuth())).toBeNull();
    expect(
      extractBearerApiKey(mockRequestWithAuth("Bearer eyJhbGciOiJIUzI1NiJ9"))
    ).toBeNull();
    expect(
      extractBearerApiKey(mockRequestWithAuth("Basic abcdef"))
    ).toBeNull();
  });
});
