import { z } from "zod";
import {
  COMPONENT_TYPES,
  MAX_TAGS_PER_COMPONENT,
} from "@/lib/registry/taxonomy";

function normalizeDependencies(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeOptionalDependencies(val: unknown): string[] | undefined {
  if (val === undefined || val === null) {
    return undefined;
  }
  return normalizeDependencies(val);
}

export const createComponentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Component name is required")
    .describe("Human-readable component display name (e.g. 'Aurora Glow Card')"),
  slug: z
    .string()
    .trim()
    .optional()
    .describe("URL-safe kebab-case slug (e.g. 'aurora-glow-card'). If omitted, generated automatically from name"),
  category: z
    .string()
    .default("Custom")
    .describe("Component category (e.g. 'Buttons', 'Cards', 'Navigation', 'Hero', 'Effects')"),
  componentType: z
    .enum(COMPONENT_TYPES)
    .optional()
    .describe("Canonical component type ('UI', 'Block', 'Button', 'Hook', 'Icon', 'Effect'). Auto-inferred from metadata and code if omitted."),
  tags: z
    .array(z.string())
    .max(MAX_TAGS_PER_COMPONENT, `At most ${MAX_TAGS_PER_COMPONENT} tags are allowed`)
    .optional()
    .describe("Up to 5 descriptive tags (lowercase kebab-case). Auto-generated up to 5 tags if omitted."),
  description: z
    .string()
    .default("")
    .describe("Short description of what the component does and its design style"),
  componentCode: z
    .string()
    .min(1, "component.tsx code is required")
    .describe("Complete React TSX source code for component.tsx. Export the primary component (named or default export)."),
  defaultCode: z
    .string()
    .optional()
    .default("")
    .describe("Optional React TSX code for default.tsx demonstrating and rendering the component. If omitted, generated automatically."),
  dependencies: z
    .preprocess(normalizeDependencies, z.array(z.string()).default([]))
    .describe("Required npm packages, e.g. ['framer-motion', 'lucide-react']"),
  css: z
    .string()
    .optional()
    .describe("Optional custom CSS rules for index.css"),
});

export type CreateComponentInput = z.input<typeof createComponentSchema>;
export type CreateComponentOutput = z.infer<typeof createComponentSchema>;

export const updateComponentSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Component slug is required")
    .describe("The slug of the component to update"),
  name: z
    .string()
    .optional()
    .describe("Updated human-readable display name"),
  description: z
    .string()
    .optional()
    .describe("Updated description"),
  category: z
    .string()
    .optional()
    .describe("Updated category"),
  componentType: z
    .enum(COMPONENT_TYPES)
    .optional()
    .describe("Updated canonical component type ('UI', 'Block', 'Button', 'Hook', 'Icon', 'Effect')"),
  tags: z
    .array(z.string())
    .max(MAX_TAGS_PER_COMPONENT, `At most ${MAX_TAGS_PER_COMPONENT} tags are allowed`)
    .optional()
    .describe("Updated list of up to 5 descriptive tags (replaces existing tags when provided)"),
  componentCode: z
    .string()
    .optional()
    .describe("Updated complete React TSX code for component.tsx"),
  defaultCode: z
    .string()
    .optional()
    .describe("Updated complete React TSX code for default.tsx"),
  css: z
    .string()
    .optional()
    .describe("Updated custom CSS rules for index.css"),
  dependencies: z
    .preprocess(normalizeOptionalDependencies, z.array(z.string()).optional())
    .describe("Updated npm dependencies list (replaces existing list when provided)"),
  changeMessage: z
    .string()
    .optional()
    .describe("Description of what was changed in this version (e.g. 'Added spring animation')"),
  baseVersion: z
    .string()
    .optional()
    .describe("Optional past version identifier (e.g. 'v1' or 'v2') to base this update on"),
  createCheckpoint: z
    .boolean()
    .optional()
    .default(true)
    .describe("Whether to snapshot the updated state into version history before saving (default: true)"),
});

export type UpdateComponentInput = z.input<typeof updateComponentSchema>;
export type UpdateComponentOutput = z.infer<typeof updateComponentSchema>;

export const manageVersionsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Component slug is required")
    .describe("The slug of the component"),
  action: z
    .enum(["list", "restore", "delete"])
    .describe("Version action to perform: 'list', 'restore', or 'delete'"),
  targetVersion: z
    .string()
    .optional()
    .describe("Version identifier to restore (e.g. 'v2' or 'v1') - required when action is 'restore'"),
  versionIds: z
    .array(z.string())
    .optional()
    .describe("Array of version identifiers to delete (e.g. ['v1', 'v2']) - required when action is 'delete'"),
});

export type ManageVersionsInput = z.input<typeof manageVersionsSchema>;
export type ManageVersionsOutput = z.infer<typeof manageVersionsSchema>;

export const getComponentSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Component slug or ID is required")
    .describe("Slug or ID of the component to fetch"),
  includeCheckpoints: z
    .boolean()
    .optional()
    .default(false)
    .describe("When true, includes full historical checkpoint file snapshots in manifest variants (default: false for lean responses)"),
});

export type GetComponentInput = z.input<typeof getComponentSchema>;
export type GetComponentOutput = z.infer<typeof getComponentSchema>;

export const listComponentsSchema = z.object({
  category: z
    .string()
    .optional()
    .describe("Filter components by category (case-insensitive)"),
  componentType: z
    .enum(COMPONENT_TYPES)
    .optional()
    .describe("Filter components by canonical componentType ('UI', 'Block', 'Button', 'Hook', 'Icon', 'Effect')"),
  tag: z
    .string()
    .trim()
    .optional()
    .describe("Filter components that include this tag (case-insensitive)"),
  tags: z
    .array(z.string())
    .max(MAX_TAGS_PER_COMPONENT, `At most ${MAX_TAGS_PER_COMPONENT} tags are allowed`)
    .optional()
    .describe("Filter components matching any of the specified tags"),
  search: z
    .string()
    .optional()
    .describe("Search query matching name, slug, description, or tags"),
  limit: z
    .number()
    .int("Limit must be an integer")
    .min(1, "Limit must be at least 1")
    .max(1000, "Limit cannot exceed 1000")
    .optional()
    .default(50)
    .describe("Maximum number of components to return (integer 1-1000, default: 50)"),
});

export type ListComponentsInput = z.input<typeof listComponentsSchema>;
export type ListComponentsOutput = z.infer<typeof listComponentsSchema>;

export const deleteComponentSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Component slug is required")
    .describe("Slug of the component to delete"),
  confirm: z
    .boolean()
    .describe("Explicit confirmation flag. Must be set to true to permanently delete the component"),
});

export type DeleteComponentInput = z.input<typeof deleteComponentSchema>;
export type DeleteComponentOutput = z.infer<typeof deleteComponentSchema>;

export const validateComponentSchema = z.object({
  componentCode: z
    .string()
    .min(1, "component.tsx code is required")
    .describe("React TSX source code for component.tsx to validate"),
  defaultCode: z
    .string()
    .optional()
    .default("")
    .describe("Optional default.tsx demo code to validate"),
  css: z
    .string()
    .optional()
    .default("")
    .describe("Optional index.css rules to validate"),
  dependencies: z
    .preprocess(normalizeDependencies, z.array(z.string()).default([]))
    .describe("Declared npm dependencies"),
});

export type ValidateComponentInput = z.input<typeof validateComponentSchema>;
export type ValidateComponentOutput = z.infer<typeof validateComponentSchema>;

export const patchOperationSchema = z.object({
  file: z
    .enum(["component.tsx", "default.tsx", "index.css"])
    .default("component.tsx")
    .describe("Target file to patch (default: 'component.tsx')"),
  search: z
    .string()
    .min(1, "Search block is required")
    .describe("Exact unique substring to find in the target file (include surrounding lines if needed)"),
  replace: z
    .string()
    .describe("Replacement string to substitute in place of the search block"),
});

export type PatchOperationInput = z.input<typeof patchOperationSchema>;
export type PatchOperationOutput = z.infer<typeof patchOperationSchema>;

export const patchComponentSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Component slug is required")
    .describe("The slug of the component to patch"),
  patches: z
    .array(patchOperationSchema)
    .min(1, "At least one patch operation is required")
    .describe("Ordered list of search/replace patch blocks to apply"),
  changeMessage: z
    .string()
    .optional()
    .describe("Description of what was changed in this patched version"),
  baseVersion: z
    .string()
    .optional()
    .describe("Optional past version identifier (e.g. 'v1') to base this patch on"),
});

export type PatchComponentInput = z.input<typeof patchComponentSchema>;
export type PatchComponentOutput = z.infer<typeof patchComponentSchema>;

export const diffVersionsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Component slug is required")
    .describe("The slug of the component"),
  fromVersion: z
    .string()
    .optional()
    .describe("Base version ID to compare from (e.g. 'v1'). Defaults to previous version"),
  toVersion: z
    .string()
    .optional()
    .describe("Target version ID to compare to (e.g. 'v2'). Defaults to current active version"),
  file: z
    .enum(["component.tsx", "default.tsx", "index.css", "all"])
    .optional()
    .default("all")
    .describe("Which file to diff ('component.tsx', 'default.tsx', 'index.css', or 'all'; default: 'all')"),
});

export type DiffVersionsInput = z.input<typeof diffVersionsSchema>;
export type DiffVersionsOutput = z.infer<typeof diffVersionsSchema>;

export interface McpToolJsonSchema {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
  [key: string]: unknown;
}

export interface McpToolMetadata {
  name: string;
  description: string;
  inputSchema: McpToolJsonSchema;
}

interface McpToolSpec {
  name: string;
  description: string;
  schema: z.ZodType;
}

const MCP_TOOL_SPECS: McpToolSpec[] = [
  {
    name: "create_component",
    description:
      "Creates a new component in the Component Studio registry and saves it instantly to Cloud Storage (Upstash Redis) for live preview at /studio/[slug]. Also exposes a shadcn registry endpoint at /api/registry/[slug].",
    schema: createComponentSchema,
  },
  {
    name: "get_component",
    description:
      "Fetches code files, manifest, metadata, and npx shadcn@latest add command for a component by slug or ID. Historical checkpoint snapshots are omitted by default unless includeCheckpoints is true.",
    schema: getComponentSchema,
  },
  {
    name: "list_components",
    description:
      "Lists components in the Component Studio registry with optional category, componentType, tag, and search filters.",
    schema: listComponentsSchema,
  },
  {
    name: "update_component",
    description:
      "Updates files or metadata of an existing component in the registry, runs validation feedback, and preserves a version checkpoint in history unless createCheckpoint is false.",
    schema: updateComponentSchema,
  },
  {
    name: "patch_component",
    description:
      "Applies fast, targeted search/replace code patches to an existing component without resending the entire file, validates the result, and snapshots a new version checkpoint (e.g. v2, v3).",
    schema: patchComponentSchema,
  },
  {
    name: "diff_versions",
    description:
      "Computes a line-by-line unified diff and change statistics between two versions of a component (e.g. 'v1' vs 'v2').",
    schema: diffVersionsSchema,
  },
  {
    name: "validate_component",
    description:
      "Pre-flight compiler and guideline validator. Checks React 19 TSX syntax via Sucrase, auto-detects imported npm dependencies, and scores 21st.dev guideline compliance (0-100) before or after saving.",
    schema: validateComponentSchema,
  },
  {
    name: "delete_component",
    description:
      "Deletes a component from the registry and removes its entry from registry/index.json. Requires confirm: true.",
    schema: deleteComponentSchema,
  },
  {
    name: "manage_versions",
    description:
      "Manages version history, checkpoints, and revisions of a component. Supports 'list' (view all version snapshots), 'restore' (rollback/switch to a past version), and 'delete' (prune/delete specific versions).",
    schema: manageVersionsSchema,
  },
];

/**
 * Strips JSON Schema keywords not accepted by Gemini FunctionDeclarations / OpenAPI 3.0
 * (such as `$schema` and `additionalProperties`) recursively while keeping MCP compatibility.
 */
function sanitizeJsonSchema(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(sanitizeJsonSchema);
  }
  if (!node || typeof node !== "object") {
    return node;
  }

  const record = node as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(record)) {
    if (key === "$schema" || key === "additionalProperties") {
      continue;
    }
    cleaned[key] = sanitizeJsonSchema(value);
  }

  return cleaned;
}

function buildInputJsonSchema(schema: z.ZodType): McpToolJsonSchema {
  const rawJsonSchema = z.toJSONSchema(schema, { io: "input" });
  const cleaned = sanitizeJsonSchema(rawJsonSchema) as McpToolJsonSchema;
  return {
    type: "object",
    properties: cleaned.properties ?? {},
    ...(Array.isArray(cleaned.required) && cleaned.required.length > 0
      ? { required: cleaned.required }
      : {}),
  };
}

let cachedToolsMetadata: McpToolMetadata[] | null = null;

/**
 * Single-source-of-truth MCP tool metadata generated directly from the Zod schemas.
 * Safe for both MCP `tools/list` and Gemini `functionDeclarations` (`?format=gemini`).
 */
export function getMcpToolsMetadata(): McpToolMetadata[] {
  if (!cachedToolsMetadata) {
    cachedToolsMetadata = MCP_TOOL_SPECS.map((spec) => ({
      name: spec.name,
      description: spec.description,
      inputSchema: buildInputJsonSchema(spec.schema),
    }));
  }
  return cachedToolsMetadata;
}

export const MCP_TOOLS_METADATA: McpToolMetadata[] = getMcpToolsMetadata();

function formatIssuePath(path: PropertyKey[]): string {
  if (path.length === 0) return "input";
  return path.reduce<string>((acc, segment) => {
    if (typeof segment === "number") {
      return `${acc}[${segment}]`;
    }
    const key = String(segment);
    return acc ? `${acc}.${key}` : key;
  }, "");
}

/**
 * Formats Zod validation issues into short, actionable field-level hints for LLM tool callers.
 * Example: `slug: Required (expected string); patches[0].search: Search block is required`
 */
export function formatZodErrorForLlm(error: z.ZodError): string {
  const hints: string[] = [];
  const seen = new Set<string>();

  for (const issue of error.issues) {
    const field = formatIssuePath(issue.path);
    let reason = issue.message;

    if (issue.code === "invalid_type") {
      const expected = "expected" in issue ? String(issue.expected) : "valid value";
      if (reason.includes("received undefined")) {
        reason = `Required (expected ${expected})`;
      }
    }

    const hint = `${field}: ${reason}`;
    if (!seen.has(hint)) {
      seen.add(hint);
      hints.push(hint);
    }
  }

  return hints.join("; ") || "Invalid tool arguments";
}
