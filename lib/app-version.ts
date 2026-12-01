import packageJson from "@/package.json";

/**
 * Single source of truth for the running application version.
 * In Next.js builds/dev, `NEXT_PUBLIC_APP_VERSION` is injected from `package.json`
 * via `next.config.ts`. Falling back to `packageJson.version` ensures unit tests
 * and server utilities always resolve the exact same version.
 */
export const APP_VERSION: string =
  process.env.NEXT_PUBLIC_APP_VERSION || packageJson.version || "0.1.0";

/** Formatted version tag for UI display (e.g. `v0.1.0`). */
export const APP_VERSION_LABEL: string = APP_VERSION.startsWith("v")
  ? APP_VERSION
  : `v${APP_VERSION}`;
