export type CliPublishMode = "auto" | "draft";
export type CliPublishVisibility = "published" | "private";
export type CliPublishRegistry = "ui" | "hooks" | "blocks" | "icons";

export interface CliPublishJobPayload {
  name: string;
  slug: string;
  title: string;
  description: string;
  tags: string[];
  visibility: CliPublishVisibility;
  registry?: CliPublishRegistry;
  librarySlug?: string;
  mode: CliPublishMode;
  submitToCatalog?: boolean;
  componentRef?: string;
  websiteUrl?: string;
  componentCode: string;
  demoCode: string;
  cssCode?: string;
  dependencies?: Record<string, string>;
}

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
  catalogSubmitted?: boolean;
  catalogMessage?: string;
  message?: string;
  exitCode?: number;
}

export interface CliConfig {
  pairingCode: string;
  allowedOrigins: string[];
  defaultStudioUrl?: string;
}

export type DaemonStreamEvent =
  | { type: "status"; stage: string; message: string }
  | { type: "log"; stream: "stdout" | "stderr"; line: string }
  | { type: "result"; result: CliPublishResult };

const SLUG_RE = /^[a-z0-9-]+$/;
const LIBRARY_SLUG_RE = /^[a-z0-9-]+$/;
const VALID_REGISTRIES = new Set<CliPublishRegistry>([
  "ui",
  "hooks",
  "blocks",
  "icons",
]);

/**
 * Validates and normalizes an incoming publish payload from either the API or local daemon.
 */
export function validatePublishPayload(input: unknown): CliPublishJobPayload {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid publish payload: expected an object.");
  }

  const raw = input as Record<string, unknown>;
  const componentCode =
    typeof raw.componentCode === "string" ? raw.componentCode : "";
  if (!componentCode.trim()) {
    throw new Error("componentCode is required.");
  }

  const rawSlug = typeof raw.slug === "string" ? raw.slug.trim() : "";
  if (!rawSlug || !SLUG_RE.test(rawSlug)) {
    throw new Error(
      "slug must be lowercase alphanumeric with hyphens only (e.g. my-button)."
    );
  }

  const name =
    typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : rawSlug;
  const title =
    typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : name;

  const rawDescription =
    typeof raw.description === "string"
      ? raw.description.trim().replace(/\s+/g, " ")
      : "";
  const description =
    rawDescription.length >= 10
      ? rawDescription
      : `Interactive ${name} component built in Component Studio.`;

  const rawTags = Array.isArray(raw.tags)
    ? raw.tags
    : typeof raw.tags === "string"
    ? raw.tags.split(",")
    : [];
  const tags: string[] = [];
  const seenTags = new Set<string>();
  for (const tag of rawTags) {
    if (typeof tag !== "string") continue;
    const clean = tag
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    if (clean && !seenTags.has(clean)) {
      seenTags.add(clean);
      tags.push(clean);
      if (tags.length >= 12) break;
    }
  }

  const visibility: CliPublishVisibility =
    raw.visibility === "private" ? "private" : "published";

  const registry: CliPublishRegistry =
    typeof raw.registry === "string" &&
    VALID_REGISTRIES.has(raw.registry as CliPublishRegistry)
      ? (raw.registry as CliPublishRegistry)
      : "ui";

  let librarySlug: string | undefined;
  if (typeof raw.librarySlug === "string" && raw.librarySlug.trim()) {
    const cleanLib = raw.librarySlug.trim();
    if (!LIBRARY_SLUG_RE.test(cleanLib)) {
      throw new Error(
        "librarySlug must be lowercase alphanumeric with hyphens only."
      );
    }
    librarySlug = cleanLib;
  }

  const mode: CliPublishMode = raw.mode === "auto" ? "auto" : "draft";
  const submitToCatalog = raw.submitToCatalog === true;

  let componentRef: string | undefined;
  if (typeof raw.componentRef === "string" && raw.componentRef.trim()) {
    const compMatch = /^(?:component:)?([1-9]\d*)$/i.exec(raw.componentRef.trim());
    if (!compMatch) {
      throw new Error("componentRef must be a positive integer or component:<id>.");
    }
    componentRef = `component:${compMatch[1]}`;
  }

  let websiteUrl: string | undefined;
  if (typeof raw.websiteUrl === "string" && raw.websiteUrl.trim()) {
    try {
      const parsedUrl = new URL(raw.websiteUrl.trim());
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        throw new Error("invalid protocol");
      }
      websiteUrl = parsedUrl.toString();
    } catch {
      throw new Error("websiteUrl must be a valid http(s) URL.");
    }
  }

  const demoCode = typeof raw.demoCode === "string" ? raw.demoCode : "";
  const cssCode = typeof raw.cssCode === "string" ? raw.cssCode : "";

  const dependencies: Record<string, string> = {};
  if (
    raw.dependencies &&
    typeof raw.dependencies === "object" &&
    !Array.isArray(raw.dependencies)
  ) {
    for (const [pkg, ver] of Object.entries(
      raw.dependencies as Record<string, unknown>
    )) {
      if (
        typeof pkg === "string" &&
        typeof ver === "string" &&
        /^[a-z0-9@._/-]+$/i.test(pkg) &&
        ver.trim().length > 0
      ) {
        dependencies[pkg] = ver.trim();
      }
    }
  }

  return {
    name,
    slug: rawSlug,
    title,
    description,
    tags,
    visibility,
    registry,
    librarySlug,
    mode,
    submitToCatalog,
    componentRef,
    websiteUrl,
    componentCode,
    demoCode,
    cssCode,
    dependencies,
  };
}
