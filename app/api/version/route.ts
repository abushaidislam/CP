import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { APP_VERSION } from "@/lib/app-version";
import { formatVersionLabel, type AppVersionResponse } from "@/lib/version-check";

export const dynamic = "force-dynamic";

const DEFAULT_RELEASE_HIGHLIGHTS: string[] = [
  "Multi-page Workspace & Organization Settings portal",
  "Bottom-docked workspace card with unified Studio tools menu",
  "Day & Dark adaptive release showcase with smart Studio pill mode",
];

async function resolveServerVersion(): Promise<string> {
  if (process.env.NODE_ENV === "development") {
    try {
      const pkgRaw = await fs.readFile(
        path.join(process.cwd(), "package.json"),
        "utf8"
      );
      const parsed = JSON.parse(pkgRaw) as { version?: unknown };
      if (typeof parsed.version === "string" && parsed.version.trim()) {
        return parsed.version.trim();
      }
    } catch {
      // Fall back to build-time APP_VERSION if package.json cannot be read.
    }
  }

  return APP_VERSION;
}

export async function GET() {
  const version = await resolveServerVersion();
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
