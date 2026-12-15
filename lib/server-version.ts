import fs from "node:fs/promises";
import path from "node:path";
import { APP_VERSION } from "@/lib/app-version";

/**
 * Resolves the authoritative running app version on the server.
 * During local `next dev`, `NEXT_PUBLIC_APP_VERSION` in `next.config.ts` stays
 * frozen at the version from server boot; reading `package.json` dynamically on
 * the server ensures reloads and `/api/version` always observe bumped versions.
 */
export async function resolveServerAppVersion(): Promise<string> {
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
