import { NextRequest, NextResponse } from "next/server";
import type { CliPublishJobRecord } from "@/lib/cli/publish-job";
import { checkRateLimit, getClientIp } from "@/lib/security/api-guard";
import { consumeCliPublishJob } from "@/lib/storage/redis-client";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const rateCheck = checkRateLimit(
      getClientIp(req),
      "cli-publish-consume",
      30,
      60_000
    );
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded." },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    const { token } = await context.params;
    if (!token || !TOKEN_PATTERN.test(token)) {
      return NextResponse.json(
        { success: false, error: "Invalid publish job token." },
        { status: 400 }
      );
    }

    const job = await consumeCliPublishJob<CliPublishJobRecord>(token);
    if (!job || job.expiresAt < Date.now()) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Publish job not found, expired, or already consumed. Generate a new publish job from Component Studio.",
        },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        success: true,
        job,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch publish job";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
