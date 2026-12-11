import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  CLI_PUBLISH_JOB_TTL_SECONDS,
  cliPublishJobPayloadSchema,
  type CliPublishJobRecord,
} from "@/lib/cli/publish-job";
import {
  checkRateLimit,
  getClientIp,
  readJsonWithLimit,
  verifySameOriginRequest,
} from "@/lib/security/api-guard";
import {
  isDistributedRedisConfigured,
  saveCliPublishJob,
} from "@/lib/storage/redis-client";

const MAX_JOB_PAYLOAD_BYTES = 512 * 1024;

export async function POST(req: NextRequest) {
  try {
    const originCheck = verifySameOriginRequest(req);
    if (!originCheck.valid) {
      return NextResponse.json(
        { success: false, error: originCheck.reason || "Forbidden" },
        { status: 403 }
      );
    }

    const rateCheck = checkRateLimit(
      getClientIp(req),
      "cli-publish-create",
      30,
      60_000
    );
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    const bodyResult = await readJsonWithLimit<unknown>(req, MAX_JOB_PAYLOAD_BYTES);
    if (!bodyResult.ok) {
      return bodyResult.errorResponse;
    }

    const parsed = cliPublishJobPayloadSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        {
          success: false,
          error: issue?.message || "Invalid publish job payload.",
        },
        { status: 400 }
      );
    }

    const token = randomBytes(24).toString("base64url");
    const now = Date.now();
    const expiresAt = now + CLI_PUBLISH_JOB_TTL_SECONDS * 1000;
    const record: CliPublishJobRecord = {
      token,
      createdAt: now,
      expiresAt,
      payload: parsed.data,
    };

    const saved = await saveCliPublishJob(
      token,
      record,
      CLI_PUBLISH_JOB_TTL_SECONDS
    );
    if (!saved) {
      return NextResponse.json(
        { success: false, error: "Failed to persist publish job." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        token,
        expiresAt,
        ttlSeconds: CLI_PUBLISH_JOB_TTL_SECONDS,
        distributed: isDistributedRedisConfigured(),
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to create publish job";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
