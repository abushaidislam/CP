export const COMPONENT_TYPES = [
  "UI",
  "Block",
  "Button",
  "Hook",
  "Icon",
  "Effect",
] as const;

export type ComponentType = (typeof COMPONENT_TYPES)[number];

export const MAX_TAGS_PER_COMPONENT = 5;

const LEGACY_CATEGORY_TO_TYPE: Record<string, ComponentType> = {
  ui: "UI",
  card: "UI",
  cards: "UI",
  badge: "UI",
  badges: "UI",
  input: "UI",
  inputs: "UI",
  form: "UI",
  forms: "UI",
  widget: "UI",
  widgets: "UI",
  modal: "UI",
  modals: "UI",
  dialog: "UI",
  dialogs: "UI",
  tooltip: "UI",
  tooltips: "UI",
  dropdown: "UI",
  dropdowns: "UI",
  table: "UI",
  tables: "UI",
  control: "UI",
  controls: "UI",
  feedback: "UI",
  overlay: "UI",
  overlays: "UI",
  custom: "UI",

  block: "Block",
  blocks: "Block",
  hero: "Block",
  heroes: "Block",
  navigation: "Block",
  nav: "Block",
  navbar: "Block",
  header: "Block",
  headers: "Block",
  footer: "Block",
  footers: "Block",
  sidebar: "Block",
  sidebars: "Block",
  section: "Block",
  sections: "Block",
  layout: "Block",
  layouts: "Block",
  pricing: "Block",
  landing: "Block",
  showcase: "Block",

  button: "Button",
  buttons: "Button",
  btn: "Button",
  cta: "Button",

  hook: "Hook",
  hooks: "Hook",

  icon: "Icon",
  icons: "Icon",
  svg: "Icon",
  glyph: "Icon",
  glyphs: "Icon",

  effect: "Effect",
  effects: "Effect",
  animation: "Effect",
  animations: "Effect",
  shader: "Effect",
  shaders: "Effect",
  background: "Effect",
  backgrounds: "Effect",
  particle: "Effect",
  particles: "Effect",
};

const GENERIC_CATEGORIES = new Set([
  "",
  "custom",
  "general",
  "other",
  "misc",
  "untitled",
  "ui",
]);

const GENERIC_CATEGORY_TAGS = new Set([
  "custom",
  "general",
  "other",
  "misc",
  "untitled",
  "test",
]);

const CATEGORY_TAG_SINGULAR: Record<string, string> = {
  buttons: "button",
  cards: "card",
  badges: "badge",
  inputs: "input",
  forms: "form",
  widgets: "widget",
  effects: "effect",
  heroes: "hero",
  blocks: "block",
  hooks: "hook",
  icons: "icon",
  modals: "modal",
  dialogs: "dialog",
};

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "into",
  "that",
  "this",
  "your",
  "you",
  "are",
  "was",
  "has",
  "have",
  "can",
  "will",
  "not",
  "all",
  "new",
  "my",
  "our",
  "out",
  "use",
  "component",
  "components",
  "untitled",
  "custom",
  "copy",
  "default",
  "demo",
  "tsx",
  "jsx",
  "props",
  "section",
  "item",
  "items",
  "built",
  "ready",
  "modern",
  "production",
]);

const DOMAIN_KEYWORD_RULES: Array<{ pattern: RegExp; tag: string }> = [
  { pattern: /\b(framer[- ]motion|motion\.)\b/i, tag: "framer-motion" },
  { pattern: /\b(animat\w*|@keyframes|transition|spring|physics)\b/i, tag: "animation" },
  { pattern: /\b(tailwind|classname=)\b/i, tag: "tailwind" },
  { pattern: /\b(hover|whilehover)\b/i, tag: "hover" },
  { pattern: /\b(glow|luminous|neon)\b/i, tag: "glow" },
  { pattern: /\bshimmer\b/i, tag: "shimmer" },
  { pattern: /\bspotlight\b/i, tag: "spotlight" },
  { pattern: /\bgradient\b/i, tag: "gradient" },
  { pattern: /\b(glass|glassmorphism|backdrop-blur)\b/i, tag: "glassmorphism" },
  { pattern: /\bparallax\b/i, tag: "parallax" },
  { pattern: /\bbento\b/i, tag: "bento" },
  { pattern: /\b(3d|webgl|perspective)\b/i, tag: "3d" },
  { pattern: /\b(canvas|<canvas)\b/i, tag: "canvas" },
  { pattern: /\b(interactive|onclick|onpointermove|drag)\b/i, tag: "interactive" },
  { pattern: /\b(dialog|modal)\b/i, tag: "dialog" },
  { pattern: /\b(dropdown|popover|menu)\b/i, tag: "dropdown" },
  { pattern: /\btooltip\b/i, tag: "tooltip" },
  { pattern: /\b(tabs|tablist)\b/i, tag: "tabs" },
  { pattern: /\b(carousel|slider)\b/i, tag: "carousel" },
  { pattern: /\b(form|input|waitlist)\b/i, tag: "form" },
  { pattern: /\b(badge|pill|status|telemetry)\b/i, tag: "badge" },
  { pattern: /\bcard\b/i, tag: "card" },
  { pattern: /\b(button|cta)\b/i, tag: "button" },
  { pattern: /\bhero\b/i, tag: "hero" },
  { pattern: /\b(navbar|navigation|sidebar|header|footer)\b/i, tag: "navigation" },
  { pattern: /\bpricing\b/i, tag: "pricing" },
  { pattern: /\b(chart|sparkline|metric|kpi|analytics)\b/i, tag: "analytics" },
  { pattern: /\b(dark[- ]mode|data-theme)\b/i, tag: "dark-mode" },
  { pattern: /\bresponsive\b/i, tag: "responsive" },
  { pattern: /\b(accessible|aria-)\b/i, tag: "accessible" },
  { pattern: /\bsvg\b/i, tag: "svg" },
];

const TYPE_FALLBACK_TAGS: Record<ComponentType, string[]> = {
  Button: ["button", "interactive", "cta", "tailwind", "ui"],
  Block: ["block", "layout", "responsive", "tailwind", "ui"],
  Hook: ["hook", "react", "typescript", "state", "utility"],
  Icon: ["icon", "svg", "vector", "tailwind", "ui"],
  Effect: ["effect", "animation", "interactive", "tailwind", "ui"],
  UI: ["ui", "tailwind", "react", "interactive", "responsive"],
};

const GENERAL_FALLBACK_TAGS = [
  "react",
  "tailwind",
  "typescript",
  "ui",
  "interactive",
];

/**
 * Normalizes a raw component type or legacy category label into one of the 6 canonical ComponentType values.
 */
export function normalizeComponentType(raw?: string | null): ComponentType {
  if (typeof raw !== "string") return "UI";
  const key = raw.trim().toLowerCase();
  if (!key) return "UI";

  const exact = COMPONENT_TYPES.find((t) => t.toLowerCase() === key);
  if (exact) return exact;

  return LEGACY_CATEGORY_TO_TYPE[key] ?? "UI";
}

function isHookName(rawName: string): boolean {
  const trimmed = rawName.trim();
  if (!trimmed) return false;
  return /^(?:use[A-Z][A-Za-z0-9]*|use[-_][a-z0-9-]+)$/.test(trimmed);
}

/**
 * Infers a canonical ComponentType from component metadata, source code, and legacy categories.
 */
export function inferComponentType(input: {
  name?: string;
  description?: string;
  category?: string;
  code?: string;
  tags?: string[];
}): ComponentType {
  const rawCategory = (input.category || "").trim();
  const categoryKey = rawCategory.toLowerCase();

  // 1. Trust explicit non-generic legacy categories first
  if (categoryKey && !GENERIC_CATEGORIES.has(categoryKey)) {
    const mapped = LEGACY_CATEGORY_TO_TYPE[categoryKey];
    if (mapped) return mapped;
  }

  const rawName = (input.name || "").trim();
  const normalizedTags = new Set(
    Array.isArray(input.tags) ? input.tags.map((t) => normalizeTag(t)) : []
  );
  const codeSample = (input.code || "").slice(0, 8000);
  const description = (input.description || "").trim();

  // 2. Hook detection (use* naming convention, tags, or exported hook in code)
  if (
    isHookName(rawName) ||
    normalizedTags.has("hook") ||
    normalizedTags.has("hooks") ||
    /\bexport\s+(?:default\s+)?(?:function|const)\s+use[A-Z][A-Za-z0-9]*\b/.test(
      codeSample
    )
  ) {
    return "Hook";
  }

  // 3. Button detection (check before Icon so "Icon Button" -> "Button")
  if (
    /\b(button|btn|cta)\b/i.test(rawName) ||
    /Button$/.test(rawName) ||
    normalizedTags.has("button") ||
    normalizedTags.has("buttons")
  ) {
    return "Button";
  }

  // 4. Icon detection
  if (
    /\b(icon|icons|glyph)\b/i.test(rawName) ||
    /Icon$/.test(rawName) ||
    normalizedTags.has("icon") ||
    normalizedTags.has("icons")
  ) {
    return "Icon";
  }

  // 5. Block detection (heroes, navigation, layouts, sections)
  if (
    /\b(hero|navbar|navigation|header|footer|sidebar|pricing|section|landing|testimonial|faq|block)\b/i.test(
      rawName
    ) ||
    normalizedTags.has("block") ||
    normalizedTags.has("hero") ||
    normalizedTags.has("navigation")
  ) {
    return "Block";
  }

  // 6. Standard UI primitives take precedence over visual effect words in name
  // (e.g., "Spotlight Card" or "Shimmer Badge" is UI, whereas "Aurora Effect" is Effect)
  if (
    /\b(card|badge|pill|input|form|switch|toggle|modal|dialog|tabs?|tooltip|dropdown|select|slider|avatar|accordion|table|widget)\b/i.test(
      rawName
    )
  ) {
    return "UI";
  }

  // 7. Effect detection
  if (
    /\b(effect|effects|particles?|aurora|shimmer|confetti|spotlight|shader|ripples?|matrix|trail|background|mesh)\b/i.test(
      rawName
    ) ||
    normalizedTags.has("effect") ||
    normalizedTags.has("effects") ||
    normalizedTags.has("shader")
  ) {
    return "Effect";
  }

  // 8. Secondary checks on description
  if (/\b(react hook|custom hook)\b/i.test(description)) return "Hook";
  if (/\b(svg icon|icon component)\b/i.test(description)) return "Icon";
  if (
    /\b(hero section|navigation bar|landing section|page block)\b/i.test(
      description
    )
  ) {
    return "Block";
  }
  if (
    /\b(visual effect|canvas effect|webgl|shader|particle effect)\b/i.test(
      description
    )
  ) {
    return "Effect";
  }

  return "UI";
}

/**
 * Normalizes a single tag into lowercase kebab-case slug format, trimmed and stripped of leading '#'.
 */
export function normalizeTag(tag: string): string {
  if (typeof tag !== "string") return "";
  return tag
    .trim()
    .replace(/^#+/, "")
    .replace(/([a-z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Normalizes, deduplicates, and caps a list of tags at MAX_TAGS_PER_COMPONENT (5).
 */
export function normalizeTags(
  tags?: string[],
  max: number = MAX_TAGS_PER_COMPONENT
): string[] {
  if (!Array.isArray(tags)) return [];
  const parsedMax = Number.isFinite(max) ? Math.floor(max) : MAX_TAGS_PER_COMPONENT;
  const limit = Math.max(0, Math.min(parsedMax, MAX_TAGS_PER_COMPONENT));
  if (limit === 0) return [];

  const result: string[] = [];
  const seen = new Set<string>();

  for (const raw of tags) {
    const clean = normalizeTag(raw);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= limit) break;
  }

  return result;
}

function mapDependencyToTags(dep: string): string[] {
  const lower = dep.trim().toLowerCase();
  if (!lower) return [];
  if (lower === "framer-motion" || lower === "motion") {
    return ["framer-motion", "animation"];
  }
  if (lower === "lucide-react") return ["icons"];
  if (lower.includes("radix")) return ["radix"];
  if (lower === "three" || lower.includes("@react-three")) return ["3d", "webgl"];
  if (lower === "recharts" || lower.includes("chart")) return ["charts"];
  if (lower === "gsap") return ["gsap", "animation"];
  if (
    lower === "clsx" ||
    lower === "tailwind-merge" ||
    lower === "class-variance-authority"
  ) {
    return ["tailwind"];
  }
  if (lower === "zod" || lower === "react-hook-form") {
    return ["validation", "form"];
  }
  if (lower === "sonner") return ["toast"];
  if (lower === "cmdk") return ["command-menu"];

  const normalized = normalizeTag(lower.replace(/^@[^/]+\//, ""));
  return normalized ? [normalized] : [];
}

function extractNameTokens(name?: string): string[] {
  if (!name) return [];
  const spaced = name
    .replace(/([a-z])([A-Z][a-z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
  const rawParts = spaced.split(/[^a-zA-Z0-9]+/);
  const tokens: string[] = [];
  for (const part of rawParts) {
    const clean = normalizeTag(part);
    if (!clean || STOP_WORDS.has(clean)) continue;
    if (clean.length < 2 && clean !== "x") continue;
    if (/^\d+$/.test(clean)) continue;
    tokens.push(clean);
  }
  return tokens;
}

/**
 * Deterministically generates up to 5 meaningful, normalized tags from component metadata and code.
 * Prioritizes `existingTags`, then category/type/dependencies/keywords, then pads from domain defaults.
 */
export function generateComponentTags(input: {
  name?: string;
  description?: string;
  category?: string;
  componentType?: ComponentType;
  dependencies?: string[];
  code?: string;
  existingTags?: string[];
}): string[] {
  const collected: string[] = [];
  const seen = new Set<string>();

  const pushTag = (raw: string): boolean => {
    const clean = normalizeTag(raw);
    if (!clean || seen.has(clean)) return false;
    seen.add(clean);
    collected.push(clean);
    return collected.length >= MAX_TAGS_PER_COMPONENT;
  };

  // 1. Combine existingTags first
  if (Array.isArray(input.existingTags)) {
    for (const tag of input.existingTags) {
      if (pushTag(tag)) return collected;
    }
  }

  const resolvedType = input.componentType
    ? normalizeComponentType(input.componentType)
    : inferComponentType({
        name: input.name,
        description: input.description,
        category: input.category,
        code: input.code,
        tags: input.existingTags,
      });

  // 2. Category signal (normalized & singularized where helpful)
  const rawCategory = normalizeTag(input.category || "");
  if (rawCategory && !GENERIC_CATEGORY_TAGS.has(rawCategory)) {
    const catTag = CATEGORY_TAG_SINGULAR[rawCategory] || rawCategory;
    if (pushTag(catTag)) return collected;
  }

  // 3. Specific non-generic ComponentType signal
  if (resolvedType !== "UI") {
    if (pushTag(resolvedType.toLowerCase())) return collected;
  }

  // 4. Dependency signals
  if (Array.isArray(input.dependencies)) {
    for (const dep of input.dependencies) {
      for (const tag of mapDependencyToTags(dep)) {
        if (pushTag(tag)) return collected;
      }
    }
  }

  // 5. Domain keyword extraction from name, description, and code
  const codeSample = (input.code || "").slice(0, 8000);
  const combinedText = `${input.name || ""}\n${input.description || ""}\n${codeSample}`;

  for (const rule of DOMAIN_KEYWORD_RULES) {
    if (rule.pattern.test(combinedText)) {
      if (pushTag(rule.tag)) return collected;
    }
  }

  // 6. Meaningful tokens from component name
  for (const token of extractNameTokens(input.name)) {
    if (pushTag(token)) return collected;
  }

  // 7. Pad with sensible type-specific and general domain tags up to MAX_TAGS_PER_COMPONENT
  for (const fallbackTag of TYPE_FALLBACK_TAGS[resolvedType]) {
    if (pushTag(fallbackTag)) return collected;
  }

  for (const generalTag of GENERAL_FALLBACK_TAGS) {
    if (pushTag(generalTag)) return collected;
  }

  return collected.slice(0, MAX_TAGS_PER_COMPONENT);
}
