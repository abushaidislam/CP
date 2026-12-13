import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceAccessOrApiKey } from "@/lib/auth/tenant-context";
import {
  getWorkspaceRegistries,
  publishComponentToCloudRegistry,
} from "@/lib/registry/cloud-registry";
import { buildRateLimitHeaders } from "@/lib/security/rate-limiter";

const publishSchema = z.object({
  registryId: z.string().uuid().optional(),
  slug: z.string().trim().min(1).max(80).optional(),
  title: z.string().trim().min(1).max(100),
  description: z.string().max(1000).optional(),
  category: z.string().trim().max(50).optional(),
  version: z.string().trim().min(1).max(32).default("1.0.0"),
  source: z.string().min(1).max(500_000),
  demoSource: z.string().max(500_000).optional(),
  cssSource: z.string().max(200_000).optional(),
  dependencies: z.array(z.string().trim().min(1)).max(50).optional(),
  registryDependencies: z.array(z.string().trim().min(1)).max(50).optional(),
  thumbnailBase64: z.string().max(3_000_000).optional(),
});

function decodeBase64Image(input?: string): Uint8Array | undefined {
  if (!input) return undefined;
  const cleaned = input.replace(/^data:image\/[a-zA-Z+]+;base64,/, "").trim();
  if (!cleaned) return undefined;
  const binary = Buffer.from(cleaned, "base64");
  return new Uint8Array(binary);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await context.params;
  const guard = await requireWorkspaceAccessOrApiKey(req, workspaceId, {
    requiredRole: "editor",
    requiredScope: "registry:write",
    rateLimitBucket: "registry",
  });
  if (!guard.ok) return guard.response;

  const rlHeaders = buildRateLimitHeaders(guard.rateLimit);

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400, headers: rlHeaders }
    );
  }

  const parsed = publishSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid publish payload.",
      },
      { status: 400, headers: rlHeaders }
    );
  }

  try {
    const registries = await getWorkspaceRegistries(guard.supabase, workspaceId);
    const targetRegistry = parsed.data.registryId
      ? registries.find((r) => r.id === parsed.data.registryId)
      : registries[0];

    if (!targetRegistry) {
      return NextResponse.json(
        {
          success: false,
          error: "No registry found in this workspace.",
        },
        { status: 404, headers: rlHeaders }
      );
    }

    const result = await publishComponentToCloudRegistry({
      supabase: guard.supabase,
      organizationId: guard.organizationId,
      workspaceId,
      registryId: targetRegistry.id,
      userId: guard.userId,
      input: {
        slug: parsed.data.slug,
        title: parsed.data.title,
        description: parsed.data.description,
        category: parsed.data.category,
        version: parsed.data.version,
        source: parsed.data.source,
        demoSource: parsed.data.demoSource,
        cssSource: parsed.data.cssSource,
        dependencies: parsed.data.dependencies,
        registryDependencies: parsed.data.registryDependencies,
        thumbnailPngBytes: decodeBase64Image(parsed.data.thumbnailBase64),
      },
    });

    return NextResponse.json(
      { success: true, ...result },
      { status: 201, headers: rlHeaders }
    );
  } catch (err) {
    const statusCode =
      (err as { statusCode?: number })?.statusCode ||
      (err instanceof Error && err.message.includes("not configured")
        ? 503
        : 400);
    const message =
      err instanceof Error ? err.message : "Failed to publish component.";
    return NextResponse.json(
      { success: false, error: message },
      { status: statusCode, headers: rlHeaders }
    );
  }
}
