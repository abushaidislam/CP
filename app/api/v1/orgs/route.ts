import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAuthenticatedTenantContext,
  requireAuthenticatedUser,
} from "@/lib/auth/tenant-context";
import { toTenantSlug } from "@/lib/auth/types";

const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(40).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = createOrgSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid organization input.",
      },
      { status: 400 }
    );
  }

  const slug = toTenantSlug(parsed.data.slug || parsed.data.name);
  if (slug.length < 2) {
    return NextResponse.json(
      {
        success: false,
        error: "Organization slug must contain at least 2 alphanumeric characters.",
      },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase.rpc(
    "create_organization_workspace",
    {
      org_name: parsed.data.name,
      org_slug: slug,
    }
  );

  if (error) {
    const isDuplicate =
      error.code === "23505" ||
      error.message.toLowerCase().includes("duplicate");
    return NextResponse.json(
      {
        success: false,
        error: isDuplicate
          ? `The slug "@${slug}" is already taken.`
          : error.message,
      },
      { status: isDuplicate ? 409 : 400 }
    );
  }

  const snapshot = await getAuthenticatedTenantContext();
  return NextResponse.json(
    { success: true, created: data, ...snapshot },
    { status: 201 }
  );
}
