import { COMPONENT_TYPES } from "@/lib/registry/taxonomy";

function normalizeOptionalComponentTypeArg(rawVal: unknown): unknown {
  if (typeof rawVal !== "string") return rawVal;
  const trimmed = rawVal.trim();
  if (!trimmed) return undefined;
  const matched = COMPONENT_TYPES.find(
    (t) => t.toLowerCase() === trimmed.toLowerCase()
  );
  return matched ?? trimmed;
}

function normalizeOptionalTagsArg(rawVal: unknown): unknown {
  if (rawVal === undefined || rawVal === null) return undefined;
  if (Array.isArray(rawVal)) {
    return rawVal.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof rawVal === "string") {
    return rawVal
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return rawVal;
}

/**
 * Normalizes incoming MCP/Gemini tool arguments (snake_case aliases, stringified tags,
 * case-insensitive componentType) before Zod schema validation.
 */
export function normalizeMcpToolArgs(
  toolName: string,
  raw: Record<string, unknown>
): Record<string, unknown> {
  if (toolName === "create_component") {
    const compCode =
      raw.componentCode ||
      raw.component_code ||
      raw.code ||
      raw.component ||
      "";

    const defCode =
      raw.defaultCode ||
      raw.default_code ||
      raw.demoCode ||
      raw.demo_code ||
      raw.previewCode ||
      raw.preview_code ||
      raw.demo ||
      "";

    const rawName = raw.name ?? raw.title;
    const normalizedName =
      typeof rawName === "string"
        ? rawName.trim()
        : rawName !== undefined && rawName !== null
          ? String(rawName).trim()
          : undefined;

    const componentType = normalizeOptionalComponentTypeArg(
      raw.componentType ?? raw.component_type
    );
    const tags = normalizeOptionalTagsArg(raw.tags);

    return {
      ...raw,
      ...(normalizedName !== undefined ? { name: normalizedName } : {}),
      componentCode: String(compCode).trim(),
      defaultCode: String(defCode).trim(),
      slug: raw.slug || raw.id || undefined,
      category: raw.category || "Custom",
      ...(componentType !== undefined ? { componentType } : {}),
      ...(tags !== undefined ? { tags } : {}),
      description: raw.description || "",
      dependencies: raw.dependencies || [],
      css: raw.css || "",
    };
  }

  if (toolName === "get_component") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      ...(raw.includeCheckpoints !== undefined || raw.include_checkpoints !== undefined
        ? { includeCheckpoints: raw.includeCheckpoints ?? raw.include_checkpoints }
        : {}),
    };
  }

  if (toolName === "delete_component") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
    };
  }

  if (toolName === "update_component") {
    const componentType = normalizeOptionalComponentTypeArg(
      raw.componentType ?? raw.component_type
    );
    const tags = normalizeOptionalTagsArg(raw.tags);

    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      name: raw.name || raw.title || undefined,
      ...(componentType !== undefined ? { componentType } : {}),
      ...(tags !== undefined ? { tags } : {}),
      componentCode: raw.componentCode || raw.component_code || raw.code || undefined,
      defaultCode:
        raw.defaultCode || raw.default_code || raw.demoCode || raw.previewCode || undefined,
      changeMessage:
        raw.changeMessage || raw.change_message || raw.message || raw.versionMessage || undefined,
      baseVersion:
        raw.baseVersion || raw.base_version || raw.targetVersion || raw.target_version || undefined,
      ...(raw.createCheckpoint !== undefined || raw.create_checkpoint !== undefined
        ? { createCheckpoint: raw.createCheckpoint ?? raw.create_checkpoint }
        : {}),
    };
  }

  if (toolName === "list_components") {
    const componentType = normalizeOptionalComponentTypeArg(
      raw.componentType ?? raw.component_type
    );
    const tags = normalizeOptionalTagsArg(raw.tags);
    const tag = typeof raw.tag === "string" ? raw.tag.trim() || undefined : undefined;

    return {
      ...raw,
      ...(componentType !== undefined ? { componentType } : {}),
      ...(tag !== undefined ? { tag } : {}),
      ...(tags !== undefined ? { tags } : {}),
    };
  }

  if (toolName === "manage_versions") {
    let vIds = raw.versionIds || raw.version_ids || raw.versions || [];
    if (typeof vIds === "string") {
      vIds = vIds
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      action: raw.action || "list",
      targetVersion: raw.targetVersion || raw.target_version || raw.version || undefined,
      versionIds: Array.isArray(vIds) ? vIds : [],
    };
  }

  if (toolName === "validate_component") {
    return {
      ...raw,
      componentCode:
        raw.componentCode || raw.component_code || raw.code || raw.component || "",
      defaultCode:
        raw.defaultCode || raw.default_code || raw.demoCode || raw.previewCode || "",
      css: raw.css || "",
      dependencies: raw.dependencies || [],
    };
  }

  if (toolName === "patch_component") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      patches: Array.isArray(raw.patches) ? raw.patches : [],
      changeMessage: raw.changeMessage || raw.change_message || raw.message || undefined,
      baseVersion: raw.baseVersion || raw.base_version || undefined,
    };
  }

  if (toolName === "diff_versions") {
    return {
      ...raw,
      slug: raw.slug || raw.id || "",
      fromVersion: raw.fromVersion || raw.from_version || raw.from || undefined,
      toVersion: raw.toVersion || raw.to_version || raw.to || undefined,
      file: raw.file || "all",
    };
  }

  return raw;
}
