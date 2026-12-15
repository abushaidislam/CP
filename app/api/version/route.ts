import { NextResponse } from "next/server";
import { resolveServerAppVersion } from "@/lib/server-version";
import { formatVersionLabel, type AppVersionResponse } from "@/lib/version-check";

export const dynamic = "force-dynamic";

const DEFAULT_RELEASE_HIGHLIGHTS: string[] = [
  "Multi-page Workspace & Organization Settings portal",
  "Bottom-docked workspace card with unified Studio tools menu",
  "Day & Dark adaptive release showcase with smart Studio pill mode",
];

export async function GET() {
  const version = await resolveServerAppVersion();
  const payload: AppVersionResponse = {
    version,
    label: formatVersionLabel(version),
    highlights: DEFAULT_RELEASE_HIGHLIGHTS,
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}
