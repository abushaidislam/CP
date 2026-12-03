import {
  COMPONENT_TYPES,
  MAX_TAGS_PER_COMPONENT,
} from "@/lib/registry/taxonomy";
import { COPILOT_PREMIUM_DESIGN_MANIFESTO } from "@/lib/sandbox/copilot-design-knowledge";

export const DESIGN_GUIDELINES_RESOURCE_URI = "design://guidelines";
export const DESIGN_TOKENS_RESOURCE_URI = "design://tokens";

export interface McpPromptMessage {
  role: "user" | "assistant";
  content: {
    type: "text";
    text: string;
  };
}

/**
 * Returns authoritative Component Studio & 21st.dev component authoring guidelines
 * aligned with `guideline-linter.ts`, `sandbox-compiler.ts`, and `COPILOT_PREMIUM_DESIGN_MANIFESTO`.
 */
export function getDesignGuidelinesMarkdown(): string {
  return `# Component Studio & 21st.dev Authoring Guidelines

Follow these conventions when creating or updating components via MCP so every component compiles cleanly on React 19, renders accurately in the Tailwind v3 Play CDN sandbox, and scores 100/100 in \`validate_component\`.

## 1. File Architecture & TypeScript Contract (\`component.tsx\`)
- **Client Directive**: Place \`"use client";\` as the very first line of \`component.tsx\` whenever React hooks (\`useState\`, \`useEffect\`, \`useRef\`, \`useMemo\`, \`useCallback\`, \`useId\`, etc.) or interactive event handlers (\`onClick\`, etc.) are used.
- **Explicit Props Interface**: Define and export a typed \`*Props\` interface or type (e.g., \`export interface CardProps extends React.HTMLAttributes<HTMLDivElement> { ... }\`).
- **Default & Named Exports**: Export the primary component as \`export default function ComponentName(...)\` (or both default and named export) for 100% 21st.dev parity.
- **\`className\` Forwarding with \`cn()\`**: Accept \`className?: string\` and merge it with base classes using \`import { cn } from "@/lib/utils"\`:
  \`\`\`tsx
  className={cn("base-classes-here", className)}
  \`\`\`

## 2. Demo Showcase & Native Controls (\`default.tsx\` / \`demos/default.tsx\`)
- **Import Path**: Import the component using \`import Component from "../components/ui/component";\` (or \`"./component"\`; both resolve in the Component Studio sandbox, while \`"../components/ui/component"\` matches 21st.dev's registry layout).
- **21st.dev Native Demo Controls Contract**: Whenever the component has configurable props, declare a module-level \`const settings = { ... }\` object of static JSON-like literals (booleans -> toggles, numbers -> sliders, CSS colors -> color pickers, color arrays -> palettes, short strings -> inputs, string unions -> selects; max 24 flat top-level keys; avoid reserved keys \`key\`, \`ref\`, \`constructor\`, \`prototype\`, \`__proto__\`) and accept \`props: Partial<typeof settings>\` in \`Demo\`:
  \`\`\`tsx
  import React from "react";
  import Component from "../components/ui/component";

  const settings = {
    title: "Latency",
    value: 42,
    accentColor: "#6366f1",
    compact: false,
  };

  export default function Demo(props: Partial<typeof settings>) {
    const s = { ...settings, ...props };
    return (
      <div className="flex min-h-[350px] w-full items-center justify-center p-6 bg-background">
        <Component {...s} />
      </div>
    );
  }
  \`\`\`

## 3. Tailwind v3 Sandbox, CSS Variables & Dark Mode
- **Tailwind Version**: The live preview sandbox runs **Tailwind CSS v3 Play CDN** (\`cdn.tailwindcss.com\`) with \`darkMode: "class"\`. Custom \`index.css\` should use Tailwind v3 directives (\`@tailwind base;\`, \`@tailwind components;\`, \`@tailwind utilities;\`) if customized.
- **Semantic CSS Variables & \`dark:\` Support**: Always support both light and dark modes using semantic tokens (\`bg-background\`, \`text-foreground\`, \`bg-card\`, \`text-card-foreground\`, \`bg-primary\`, \`text-primary-foreground\`, \`bg-secondary\`, \`bg-muted\`, \`text-muted-foreground\`, \`bg-accent\`, \`bg-destructive\`, \`border-border\`, \`ring-ring\`) and/or explicit \`dark:\` utility classes.
- **Responsive Layout**: Include responsive utilities (\`w-full\`, \`max-w-*\`, \`sm:\`, \`md:\`, \`lg:\`) so components adapt cleanly across desktop, tablet, and mobile viewports.

## 4. Visual Craft & Linter Guardrails
- **No \`transition-all\`**: Never use \`transition-all\` or \`transition: all\`. Use specific properties such as \`transition-colors\`, \`transition-transform\`, or \`transition-opacity\`.
- **Tactile Feedback & Focus States**: Interactive buttons/triggers should include \`whileTap={{ scale: 0.96 }}\` or \`active:scale-[0.96]\` and accessible focus rings (\`focus-visible:ring-1 focus-visible:ring-ring\`).
- **Tabular Numbers**: Apply \`tabular-nums\` to dynamic numerical counters, metrics, prices, or timers to eliminate layout jitter.
- **Optical Craft & Anti-Slop Aesthetics**: Use concentric radii (\`outerRadius = innerRadius + padding\`), subtle 1px borders (\`border border-border/50\`), refined neutral surfaces, and avoid gratuitous neon \`from-purple-* to-pink-*\` gradient blobs.
- **Dependencies**: List all imported npm packages (e.g., \`framer-motion\`, \`lucide-react\`) in \`dependencies\`.

## 5. Component Taxonomy (\`componentType\`, \`tags\`, & \`list_components\` Discovery)
Component Studio organizes the Hub using a canonical **Type + ${MAX_TAGS_PER_COMPONENT}-Tag** taxonomy:
- **\`componentType\`** (must be one of \`${COMPONENT_TYPES.join("` | `")}\`):
  - \`"UI"\`: Reusable UI primitives & interactive widgets (cards, badges, inputs, forms, dialogs, tabs, tables, switches, tooltips).
  - \`"Block"\`: Multi-part page sections & layout blocks (heroes, navbars, headers, footers, sidebars, pricing sections, bento showcases).
  - \`"Button"\`: Standalone interactive buttons, CTA triggers, and shimmer/magnetic button variants.
  - \`"Hook"\`: Custom React hooks (\`use*\` utilities, state, sensor, or animation hooks).
  - \`"Icon"\`: Standalone SVG icons, animated icon glyphs, and vector marks.
  - \`"Effect"\`: Visual effects, backgrounds, shaders, particles, cursors, and ambient motion layers.
  - If \`componentType\` is omitted, Component Studio automatically infers the best canonical type from the component name, description, legacy \`category\`, tags, and source code.
- **\`tags\`** (up to \`${MAX_TAGS_PER_COMPONENT}\` concise lowercase kebab-case tags):
  - Choose up to ${MAX_TAGS_PER_COMPONENT} descriptive tags covering style, interaction, layout, and domain (e.g., \`["hero", "glassmorphism", "framer-motion", "waitlist", "saas"]\`).
  - The Hub sidebar is **dynamically tag-wise** (populated directly from component tags with live counts).
  - If \`tags\` is omitted, Component Studio deterministically auto-fills up to ${MAX_TAGS_PER_COMPONENT} relevant tags from metadata, dependencies, and code; explicitly provided tags are normalized to lowercase kebab-case, deduplicated, and capped at ${MAX_TAGS_PER_COMPONENT}.
- **\`list_components\` Discovery & Tag Reuse**:
  - Call \`list_components\` with optional \`componentType\`, \`tag\`, \`tags\`, and \`search\` filters to browse existing components.
  - Inspect \`availableTags\` and \`availableTypes\` returned by \`list_components\` before authoring so new components reuse established sidebar tags rather than introducing fragmented synonyms.

## 6. Premium Design Engineering Manifesto Reference
${COPILOT_PREMIUM_DESIGN_MANIFESTO.trim()}
`;
}

export interface DesignTokensPayload {
  tailwindVersion: string;
  darkMode: "class";
  cssDirectives: string[];
  tailwindExtendColors: Record<string, string | Record<string, string>>;
  sandboxCssVariables: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
  studioThemeTokens: {
    light: Record<string, string>;
    dark: Record<string, string>;
    radius: Record<string, string>;
    fonts: Record<string, string>;
    motionEasings: Record<string, string>;
  };
  sandboxImportAliases: string[];
}

/**
 * Returns Tailwind v3 Play CDN CSS variables & Studio theme tokens matching
 * `lib/sandbox/sandbox-compiler.ts` and `app/globals.css`.
 */
export function getDesignTokensJson(): DesignTokensPayload {
  return {
    tailwindVersion: "3.x (Tailwind Play CDN in preview sandbox)",
    darkMode: "class",
    cssDirectives: [
      "@tailwind base;",
      "@tailwind components;",
      "@tailwind utilities;",
    ],
    tailwindExtendColors: {
      border: "var(--border)",
      input: "var(--input)",
      ring: "var(--ring)",
      background: "var(--background)",
      foreground: "var(--foreground)",
      primary: {
        DEFAULT: "var(--primary)",
        foreground: "var(--primary-foreground)",
      },
      secondary: {
        DEFAULT: "var(--secondary)",
        foreground: "var(--secondary-foreground)",
      },
      destructive: {
        DEFAULT: "var(--destructive)",
        foreground: "var(--destructive-foreground)",
      },
      muted: {
        DEFAULT: "var(--muted)",
        foreground: "var(--muted-foreground)",
      },
      accent: {
        DEFAULT: "var(--accent)",
        foreground: "var(--accent-foreground)",
      },
      popover: {
        DEFAULT: "var(--popover)",
        foreground: "var(--popover-foreground)",
      },
      card: {
        DEFAULT: "var(--card)",
        foreground: "var(--card-foreground)",
      },
      zinc: {
        950: "#09090b",
        900: "#18181b",
        800: "#27272a",
        700: "#3f3f46",
      },
    },
    sandboxCssVariables: {
      light: {
        "--background": "#ffffff",
        "--foreground": "#09090b",
        "--card": "#ffffff",
        "--card-foreground": "#09090b",
        "--popover": "#ffffff",
        "--popover-foreground": "#09090b",
        "--primary": "#18181b",
        "--primary-foreground": "#fafafa",
        "--secondary": "#f4f4f5",
        "--secondary-foreground": "#18181b",
        "--muted": "#f4f4f5",
        "--muted-foreground": "#71717a",
        "--accent": "#f4f4f5",
        "--accent-foreground": "#18181b",
        "--destructive": "#ef4444",
        "--destructive-foreground": "#fafafa",
        "--border": "#e4e4e7",
        "--input": "#e4e4e7",
        "--ring": "#18181b",
        "--radius": "0.5rem",
      },
      dark: {
        "--background": "#09090b",
        "--foreground": "#fafafa",
        "--card": "#09090b",
        "--card-foreground": "#fafafa",
        "--popover": "#09090b",
        "--popover-foreground": "#fafafa",
        "--primary": "#fafafa",
        "--primary-foreground": "#18181b",
        "--secondary": "#27272a",
        "--secondary-foreground": "#fafafa",
        "--muted": "#27272a",
        "--muted-foreground": "#a1a1aa",
        "--accent": "#27272a",
        "--accent-foreground": "#fafafa",
        "--destructive": "#7f1d1d",
        "--destructive-foreground": "#fafafa",
        "--border": "#27272a",
        "--input": "#27272a",
        "--ring": "#d4d4d8",
      },
    },
    studioThemeTokens: {
      light: {
        "--radius": "0.5rem",
        "--background": "oklch(1 0 0)",
        "--foreground": "oklch(0.145 0 0)",
        "--card": "oklch(1 0 0)",
        "--card-foreground": "oklch(0.145 0 0)",
        "--popover": "oklch(1 0 0)",
        "--popover-foreground": "oklch(0.145 0 0)",
        "--primary": "oklch(0.205 0 0)",
        "--primary-foreground": "oklch(0.985 0 0)",
        "--secondary": "oklch(0.97 0 0)",
        "--secondary-foreground": "oklch(0.205 0 0)",
        "--muted": "oklch(0.97 0 0)",
        "--muted-foreground": "oklch(0.556 0 0)",
        "--accent": "oklch(0.97 0 0)",
        "--accent-foreground": "oklch(0.205 0 0)",
        "--destructive": "oklch(0.577 0.245 27.325)",
        "--destructive-foreground": "oklch(0.985 0 0)",
        "--border": "oklch(0.922 0 0)",
        "--input": "oklch(0.922 0 0)",
        "--ring": "oklch(0.708 0 0)",
        "--chart-1": "oklch(0.646 0.222 41.116)",
        "--chart-2": "oklch(0.6 0.118 184.704)",
        "--chart-3": "oklch(0.398 0.07 227.392)",
        "--chart-4": "oklch(0.828 0.189 84.429)",
        "--chart-5": "oklch(0.769 0.188 70.08)",
        "--sidebar": "oklch(0.985 0 0)",
        "--sidebar-foreground": "oklch(0.145 0 0)",
        "--sidebar-primary": "oklch(0.205 0 0)",
        "--sidebar-primary-foreground": "oklch(0.985 0 0)",
        "--sidebar-accent": "oklch(0.97 0 0)",
        "--sidebar-accent-foreground": "oklch(0.205 0 0)",
        "--sidebar-border": "oklch(0.922 0 0)",
        "--sidebar-ring": "oklch(0.708 0 0)",
      },
      dark: {
        "--background": "oklch(0.145 0 0)",
        "--foreground": "oklch(0.985 0 0)",
        "--card": "oklch(0.205 0 0)",
        "--card-foreground": "oklch(0.985 0 0)",
        "--popover": "oklch(0.205 0 0)",
        "--popover-foreground": "oklch(0.985 0 0)",
        "--primary": "oklch(0.922 0 0)",
        "--primary-foreground": "oklch(0.205 0 0)",
        "--secondary": "oklch(0.269 0 0)",
        "--secondary-foreground": "oklch(0.985 0 0)",
        "--muted": "oklch(0.269 0 0)",
        "--muted-foreground": "oklch(0.708 0 0)",
        "--accent": "oklch(0.269 0 0)",
        "--accent-foreground": "oklch(0.985 0 0)",
        "--destructive": "oklch(0.704 0.191 22.216)",
        "--destructive-foreground": "oklch(0.985 0 0)",
        "--border": "oklch(1 0 0 / 10%)",
        "--input": "oklch(1 0 0 / 15%)",
        "--ring": "oklch(0.556 0 0)",
        "--chart-1": "oklch(0.488 0.243 264.376)",
        "--chart-2": "oklch(0.696 0.17 162.48)",
        "--chart-3": "oklch(0.769 0.188 70.08)",
        "--chart-4": "oklch(0.627 0.265 303.9)",
        "--chart-5": "oklch(0.645 0.246 16.439)",
        "--sidebar": "oklch(0.205 0 0)",
        "--sidebar-foreground": "oklch(0.985 0 0)",
        "--sidebar-primary": "oklch(0.488 0.243 264.376)",
        "--sidebar-primary-foreground": "oklch(0.985 0 0)",
        "--sidebar-accent": "oklch(0.269 0 0)",
        "--sidebar-accent-foreground": "oklch(0.985 0 0)",
        "--sidebar-border": "oklch(1 0 0 / 10%)",
        "--sidebar-ring": "oklch(0.556 0 0)",
      },
      radius: {
        "--radius-sm": "calc(var(--radius) - 4px)",
        "--radius-md": "calc(var(--radius) - 2px)",
        "--radius-lg": "var(--radius)",
        "--radius-xl": "calc(var(--radius) + 4px)",
      },
      fonts: {
        "--font-sans":
          'var(--font-geist-sans), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        "--font-mono":
          "var(--font-geist-mono), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      },
      motionEasings: {
        "--ease-smooth-out": "cubic-bezier(0.22, 1, 0.36, 1)",
        "--ease-bounce": "cubic-bezier(0.34, 1.36, 0.64, 1)",
        "--ease-bounce-strong": "cubic-bezier(0.34, 3.85, 0.64, 1)",
      },
    },
    sandboxImportAliases: [
      "@/lib/utils",
      "../components/ui/component",
      "./component",
      "react",
      "react-dom",
      "lucide-react",
      "framer-motion",
      "motion/react",
      "clsx",
      "tailwind-merge",
      "canvas-confetti",
    ],
  };
}

/**
 * Returns rich prompt messages for MCP `prompts/get` (`create-component-guidelines`).
 */
export function getCreateComponentPromptMessages(): McpPromptMessage[] {
  return [
    {
      role: "user",
      content: {
        type: "text",
        text: `You are creating or refining a React 19 UI component in Component Studio (with 100% 21st.dev parity).

${getDesignGuidelinesMarkdown()}

Workflow Tips:
- Read \`design://guidelines\` and \`design://tokens\` before authoring when you need exact CSS variable names or sandbox rules.
- Inspect \`list_components\` (\`availableTags\`, \`availableTypes\`, and filters \`componentType\`, \`tag\`, \`tags\`, \`search\`) before creating a new component so you can reuse existing sidebar tags.
- Set \`componentType\` to one of ${COMPONENT_TYPES.map((t) => `\`"${t}"\``).join(", ")} (auto-inferred if omitted) and include up to ${MAX_TAGS_PER_COMPONENT} concise lowercase kebab-case \`tags\` (e.g. \`["hero", "glassmorphism", "framer-motion", "waitlist", "saas"]\`)—the Hub sidebar is dynamically tag-wise and auto-fills up to ${MAX_TAGS_PER_COMPONENT} tags if omitted.
- Call \`create_component\`, \`update_component\`, or \`patch_component\` — each returns a \`validation\` object (\`compilesCleanly\`, \`guidelineScore\`, \`errors\`, \`warnings\`, \`fixSuggestions\`). If \`compilesCleanly\` is false or \`fixSuggestions\` is non-empty, immediately iterate with \`patch_component\` until clean.
- Use \`patch_component\` for targeted edits instead of resending entire files, and include enough surrounding context lines so each \`search\` block matches uniquely.`,
      },
    },
  ];
}
