import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSupabaseSession(request);
}

export const config = {
  matcher: [
    /*
     * Refresh Supabase Auth tokens on page/API requests, excluding static assets
     * and binary preview images so we avoid unnecessary auth lookups.
     */
    "/((?!_next/static|_next/image|favicon.ico|api/repo-sync/preview/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
