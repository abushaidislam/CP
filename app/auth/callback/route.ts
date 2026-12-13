import { NextResponse, type NextRequest } from "next/server";
import {
  createSupabaseServerClient,
  isServerSupabaseAuthConfigured,
} from "@/lib/supabase/server";

/**
 * Resolves a safe relative redirect target to prevent open-redirect attacks.
 */
function resolveSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  return trimmed;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = resolveSafeNextPath(searchParams.get("next"));

  if (code && isServerSupabaseAuthConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
