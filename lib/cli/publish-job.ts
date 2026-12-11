import { z } from "zod";
import {
  CURATED_PACKAGES,
  extractCodeImports,
} from "@/lib/sandbox/package-utils";

export const CLI_PUBLISH_JOB_TTL_SECONDS = 600;
export const CLI_MIN_DESCRIPTION_LENGTH = 10;

export const cliPublishModeSchema = z.enum(["auto", "draft"]);
export type CliPublishMode = z.infer<typeof cliPublishModeSchema>;

export const cliPublishVisibilitySchema = z.enum(["published", "private"]);
export type CliPublishVisibility = z.infer<typeof cliPublishVisibilitySchema>;

export const cliPublishRegistrySchema = z.enum(["ui", "hooks", "blocks", "icons"]);
export type CliPublishRegistry = z.infer<typeof cliPublishRegistrySchema>;

export const cliPublishJobPayloadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(CLI_MIN_DESCRIPTION_LENGTH).max(600),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  visibility: cliPublishVisibilitySchema.default("published"),
  registry: cliPublishRegistrySchema.default("ui"),
  librarySlug: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9-]*$/, "Library slug must be lowercase alphanumeric with hyphens")
    .optional(),
  mode: cliPublishModeSchema.default("draft"),
  componentCode: z.string().min(1).max(300_000),
  demoCode: z.string().max(200_000).default(""),
  cssCode: z.string().max(100_000).default(""),
  dependencies: z.record(z.string(), z.string()).default({}),
});

export type CliPublishJobPayload = z.infer<typeof cliPublishJobPayloadSchema>;

export interface CliPublishJobRecord {
  token: string;
  createdAt: number;
  expiresAt: number;
  payload: CliPublishJobPayload;
}

export interface CliPublishResult {
  state: "published" | "draft" | "failed";
  url?: string;
  editorUrl?: string;
  reviewUrl?: string;
  draftId?: string;
  componentId?: number;
  installRef?: string;
  message?: string;
  exitCode?: number;
}

/**
 * Ensures a valid component slug for 21st.dev publishing.
 */
export function toPublishSlug(raw: string): string {
  return (
    raw
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "custom-component"
  );
}

/**
 * Guarantees a >= 10 character description required by `@21st-dev/cli`.
 */
export function ensurePublishDescription(raw: string | undefined, componentName: string): string {
  const trimmed = (raw || "").trim().replace(/\s+/g, " ");
  if (trimmed.length >= CLI_MIN_DESCRIPTION_LENGTH) {
    return trimmed;
  }
  const fallback = `Interactive ${componentName.trim() || "UI"} component built in Component Studio.`;
  return fallback.length >= CLI_MIN_DESCRIPTION_LENGTH
    ? fallback
    : `${fallback} Ready for React.`;
}

/**
 * Normalizes comma-separated or array tags into unique lowercase slugs.
 */
export function normalizePublishTags(input: string | string[] | undefined): string[] {
  const rawList = Array.isArray(input)
    ? input
    : typeof input === "string"
    ? input.split(",")
    : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawList) {
    const clean = item
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= 12) break;
    }
  }
  return out;
}

/**
 * Resolves a dependency version map from detected component/demo imports and studio dependencies.
 */
export function buildPublishDependencyMap(
  componentCode: string,
  demoCode: string,
  storeDependencies: string[] = []
): Record<string, string> {
  const curatedMap = new Map<string, string>();
  for (const pkg of CURATED_PACKAGES) {
    if (pkg.recommendedVersion) {
      curatedMap.set(pkg.name, `^${pkg.recommendedVersion}`);
    }
  }

  const out: Record<string, string> = {};
  const addPkg = (rawSpec: string) => {
    const trimmed = rawSpec.trim();
    if (!trimmed) return;
    let name = trimmed;
    let version: string | undefined;

    const lastAt = trimmed.lastIndexOf("@");
    if (lastAt > 0) {
      name = trimmed.slice(0, lastAt);
      version = trimmed.slice(lastAt + 1);
    }

    if (!name || name === "react" || name === "react-dom") return;
    if (!out[name] || version) {
      out[name] = version || curatedMap.get(name) || "latest";
    }
  };

  for (const dep of storeDependencies) {
    addPkg(dep);
  }
  for (const imp of extractCodeImports(`${componentCode}\n${demoCode}`)) {
    if (!out[imp]) {
      addPkg(imp);
    }
  }

  return out;
}
