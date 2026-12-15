export interface AppVersionResponse {
  version: string;
  label: string;
  highlights?: string[];
}

export interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
}

/**
 * Formats a raw semver string with a leading `v` prefix (e.g. `0.22.0` -> `v0.22.0`).
 */
export function formatVersionLabel(version: string): string {
  const trimmed = version.trim();
  if (!trimmed) return "v0.0.0";
  return trimmed.startsWith("v") ? trimmed : `v${trimmed}`;
}

/**
 * Parses a semver string (`major.minor.patch`, optional leading `v` and prerelease suffix).
 * Returns null if the string does not start with valid `major.minor.patch` integers.
 */
export function parseSemver(version: string): ParsedSemver | null {
  const cleaned = version.trim().replace(/^v/i, "");
  const match = /^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(cleaned);
  if (!match) return null;

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

/**
 * Compares two semver strings. Returns `1` if `a > b`, `-1` if `a < b`, `0` if equal,
 * or `null` when either version cannot be parsed.
 */
export function compareSemver(a: string, b: string): -1 | 0 | 1 | null {
  const parsedA = parseSemver(a);
  const parsedB = parseSemver(b);
  if (!parsedA || !parsedB) return null;

  if (parsedA.major !== parsedB.major) {
    return parsedA.major > parsedB.major ? 1 : -1;
  }
  if (parsedA.minor !== parsedB.minor) {
    return parsedA.minor > parsedB.minor ? 1 : -1;
  }
  if (parsedA.patch !== parsedB.patch) {
    return parsedA.patch > parsedB.patch ? 1 : -1;
  }
  return 0;
}

/**
 * Returns true when `remoteVersion` is strictly newer than `currentVersion`.
 */
export function isNewerVersion(
  currentVersion: string,
  remoteVersion: string
): boolean {
  const comparison = compareSemver(remoteVersion, currentVersion);
  return comparison === 1;
}
