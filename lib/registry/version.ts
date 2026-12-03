import type { ComponentVariant } from "@/lib/store/types";

/**
 * Formats a raw version string into a consistent short version tag (e.g. "v1", "v3", "v1.2.0").
 */
export function normalizeVersionLabel(raw?: string | null): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^v/i.test(trimmed)) {
    return `v${trimmed.slice(1)}`;
  }
  if (/^\d/.test(trimmed)) {
    return `v${trimmed}`;
  }
  return trimmed;
}

/**
 * Resolves the display version label for a component from explicit manifest/component version,
 * variant checkpoint history, or checkpoint count. Falls back to "v1".
 */
export function resolveComponentVersion(input: {
  version?: string | null;
  variants?: ComponentVariant[];
  checkpointsCount?: number;
}): string {
  const explicit = normalizeVersionLabel(input.version);
  if (explicit) return explicit;

  if (Array.isArray(input.variants) && input.variants.length > 0) {
    const allCheckpoints = input.variants.flatMap((v) =>
      Array.isArray(v.checkpoints) ? v.checkpoints : []
    );
    if (allCheckpoints.length > 0) {
      const latest = allCheckpoints.reduce((acc, cp) =>
        (cp.createdAt || 0) >= (acc.createdAt || 0) ? cp : acc
      );
      if (latest?.id && /^v\d+(\.\d+)*$/i.test(latest.id.trim())) {
        return normalizeVersionLabel(latest.id) || `v${allCheckpoints.length}`;
      }
      return `v${allCheckpoints.length}`;
    }
  }

  if (
    typeof input.checkpointsCount === "number" &&
    Number.isFinite(input.checkpointsCount) &&
    input.checkpointsCount > 0
  ) {
    return `v${Math.floor(input.checkpointsCount)}`;
  }

  return "v1";
}
