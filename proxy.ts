import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSupabaseSession(request);
}

export const config = {
  matcher: [
    /*
     * Refresh Supabase Auth tokens on page/API requests, excluding static assets,
     * binary preview images, and isolated /preview pages so preview sandboxes
     * never receive or refresh primary auth cookies.
     */
    "/((?!_next/static|_next/image|favicon.ico|preview/|\\.well-known/|api/version|api/repo-sync/preview/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
