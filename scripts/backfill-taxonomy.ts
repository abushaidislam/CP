import fs from "node:fs";
import path from "node:path";
import {
  COMPONENT_TYPES,
  MAX_TAGS_PER_COMPONENT,
  generateComponentTags,
  inferComponentType,
  normalizeTags,
  type ComponentType,
} from "../lib/registry/taxonomy";

interface RegistryVariant {
  id?: string;
  files?: Record<string, string>;
  [key: string]: unknown;
}

interface ComponentManifest {
  id: string;
  slug: string;
  name: string;
  description?: string;
  category?: string;
  componentType?: ComponentType;
  tags?: string[];
  dependencies?: string[];
  activeVariantId?: string;
  variants?: RegistryVariant[];
  [key: string]: unknown;
}

interface RegistryIndexEntry {
  id: string;
  slug: string;
  name: string;
  description?: string;
  category?: string;
  componentType?: ComponentType;
  tags?: string[];
  dependencies?: string[];
  [key: string]: unknown;
}

interface RegistryIndex {
  schemaVersion?: string;
  updatedAt?: string;
  totalComponents?: number;
  components: RegistryIndexEntry[];
  [key: string]: unknown;
}

const VALID_COMPONENT_TYPES = new Set<string>(COMPONENT_TYPES);

function isValidComponentType(value: unknown): value is ComponentType {
  return typeof value === "string" && VALID_COMPONENT_TYPES.has(value);
}

/**
 * Inserts or updates `componentType` and `tags` cleanly right after `category`
 * while preserving all existing fields and property ordering.
 */
function withTaxonomyFields<T extends Record<string, unknown>>(
  record: T,
  componentType: ComponentType,
  tags: string[]
): T & { componentType: ComponentType; tags: string[] } {
  const result: Record<string, unknown> = {};
  let inserted = false;

  for (const [key, value] of Object.entries(record)) {
    if (key === "componentType" || key === "tags") {
      continue;
    }
    result[key] = value;
    if (key === "category") {
      result.componentType = componentType;
      result.tags = tags;
      inserted = true;
    }
  }

  if (!inserted) {
    result.componentType = componentType;
    result.tags = tags;
  }

  return result as T & { componentType: ComponentType; tags: string[] };
}

function readComponentCode(componentDir: string, manifest: ComponentManifest): string {
  const diskCodePath = path.join(componentDir, "component.tsx");
  if (fs.existsSync(diskCodePath)) {
    return fs.readFileSync(diskCodePath, "utf8");
  }

  if (Array.isArray(manifest.variants) && manifest.variants.length > 0) {
    const active =
      manifest.variants.find((v) => v.id === manifest.activeVariantId) ??
      manifest.variants[0];
    const variantCode = active?.files?.["component.tsx"];
    if (typeof variantCode === "string") {
      return variantCode;
    }
  }

  return "";
}

function arraysEqual(a?: unknown, b?: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

function main() {
  const rootDir = process.cwd();
  const indexPath = path.join(rootDir, "registry", "index.json");
  const componentsRoot = path.join(rootDir, "registry", "components");

  if (!fs.existsSync(indexPath)) {
    console.error(`Registry index not found at ${indexPath}`);
    process.exit(1);
  }

  const indexRaw = fs.readFileSync(indexPath, "utf8");
  const indexData = JSON.parse(indexRaw) as RegistryIndex;

  if (!Array.isArray(indexData.components)) {
    console.error("Invalid registry/index.json: missing components array");
    process.exit(1);
  }

  let manifestsUpdated = 0;
  let indexEntriesUpdated = 0;

  const updatedComponents: RegistryIndexEntry[] = [];

  for (const entry of indexData.components) {
    const slug = entry.slug || entry.id;
    const componentDir = path.join(componentsRoot, slug);
    const manifestPath = path.join(componentDir, "manifest.json");

    let manifest: ComponentManifest | null = null;
    if (fs.existsSync(manifestPath)) {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ComponentManifest;
    }

    const name = manifest?.name || entry.name;
    const description = manifest?.description ?? entry.description ?? "";
    const category = manifest?.category ?? entry.category ?? "Custom";
    const dependencies = Array.isArray(manifest?.dependencies)
      ? manifest.dependencies
      : Array.isArray(entry.dependencies)
        ? entry.dependencies
        : [];
    const existingTags = Array.isArray(manifest?.tags)
      ? manifest.tags
      : Array.isArray(entry.tags)
        ? entry.tags
        : undefined;
    const code = manifest ? readComponentCode(componentDir, manifest) : "";

    const existingType = manifest?.componentType ?? entry.componentType;
    const componentType: ComponentType = isValidComponentType(existingType)
      ? existingType
      : inferComponentType({
          name,
          description,
          category,
          code,
          tags: existingTags,
        });

    const tags = normalizeTags(
      generateComponentTags({
        name,
        description,
        category,
        componentType,
        dependencies,
        code,
        existingTags,
      }),
      MAX_TAGS_PER_COMPONENT
    );

    if (manifest) {
      const nextManifest = withTaxonomyFields(manifest, componentType, tags);
      const manifestChanged =
        manifest.componentType !== componentType ||
        !arraysEqual(manifest.tags, tags);

      if (manifestChanged) {
        fs.writeFileSync(
          manifestPath,
          `${JSON.stringify(nextManifest, null, 2)}\n`,
          "utf8"
        );
        manifestsUpdated += 1;
      }
    } else {
      console.warn(`Warning: missing manifest.json for "${slug}"`);
    }

    const nextEntry = withTaxonomyFields(entry, componentType, tags);
    const entryChanged =
      entry.componentType !== componentType || !arraysEqual(entry.tags, tags);
    if (entryChanged) {
      indexEntriesUpdated += 1;
    }
    updatedComponents.push(nextEntry);
  }

  if (indexEntriesUpdated > 0) {
    const nextIndex: RegistryIndex = {
      ...indexData,
      updatedAt: new Date().toISOString(),
      totalComponents: updatedComponents.length,
      components: updatedComponents,
    };
    fs.writeFileSync(
      indexPath,
      `${JSON.stringify(nextIndex, null, 2)}\n`,
      "utf8"
    );
  }

  // Verify final state directly from disk
  const verifiedIndex = JSON.parse(
    fs.readFileSync(indexPath, "utf8")
  ) as RegistryIndex;

  const typeCounts = new Map<ComponentType, number>(
    COMPONENT_TYPES.map((t) => [t, 0])
  );
  const tagCounts = new Map<string, number>();
  const errors: string[] = [];

  for (const entry of verifiedIndex.components) {
    if (!isValidComponentType(entry.componentType)) {
      errors.push(`${entry.slug}: invalid index componentType "${String(entry.componentType)}"`);
    } else {
      typeCounts.set(entry.componentType, (typeCounts.get(entry.componentType) ?? 0) + 1);
    }

    if (!Array.isArray(entry.tags) || entry.tags.length < 1 || entry.tags.length > MAX_TAGS_PER_COMPONENT) {
      errors.push(`${entry.slug}: invalid index tags length (${Array.isArray(entry.tags) ? entry.tags.length : "non-array"})`);
    } else {
      for (const tag of entry.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }

    const manifestPath = path.join(componentsRoot, entry.slug, "manifest.json");
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(
        fs.readFileSync(manifestPath, "utf8")
      ) as ComponentManifest;
      if (!isValidComponentType(manifest.componentType)) {
        errors.push(`${entry.slug}: invalid manifest componentType`);
      }
      if (
        !Array.isArray(manifest.tags) ||
        manifest.tags.length < 1 ||
        manifest.tags.length > MAX_TAGS_PER_COMPONENT
      ) {
        errors.push(`${entry.slug}: invalid manifest tags`);
      }
    }
  }

  if (errors.length > 0) {
    console.error("Verification failed:");
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 15);

  console.log(
    `Taxonomy backfill complete: ${verifiedIndex.components.length} components verified (${manifestsUpdated} manifests updated, ${indexEntriesUpdated} index entries updated).`
  );
  console.log("\ncomponentType distribution:");
  for (const type of COMPONENT_TYPES) {
    console.log(`  ${type.padEnd(8)} ${typeCounts.get(type) ?? 0}`);
  }

  console.log(`\nTop 15 tags (out of ${tagCounts.size} unique tags):`);
  for (const [tag, count] of topTags) {
    console.log(`  ${tag.padEnd(20)} ${count}`);
  }
}

main();
