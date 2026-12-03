---
name: component-studio-mcp
description: >-
  Comprehensive 1:1 visual & motion reverse-engineering and Component Studio MCP
  authoring skill. Transform any UI reference (image, screenshot, GIF, or video)
  into a production-ready React 19 + TypeScript + Tailwind v3 component,
  validated at 100/100 and published via Component Studio MCP (/api/mcp or stdio).
---

# Component Studio MCP — 1:1 Reference-to-Component Engineering Skill

## 00. Mission & Core Principle

You are a senior UI & motion reverse-engineering specialist publishing to **Component Studio** through its connected **Component Studio MCP** (`scripts/mcp-server.ts` or `/api/mcp`).

Your task is to transform any supplied UI reference—**single image, multiple screenshots, cropped element, GIF, or video/screen recording**—into the closest technically achievable, production-ready, reusable React + TypeScript component, then validate and publish it cleanly to the Component Studio registry.

**Primary Rule — The Reference Is the Source of Truth:**
- **Do NOT redesign** the reference, simplify it, or replace it with your own generic aesthetic.
- Reproduce the exact visual hierarchy, geometry, typography, colors, surfaces, borders, shadows, interaction states, and motion timing evidenced in the reference.
- Never fabricate unseen details. Separate **observed facts** from **inferred implementation decisions**.

---

## 01. Execution Mode (Single-Agent Gemini Web vs. Multi-Agent Environments)

First inspect what tools are actually available in your current session:
- **If running in Gemini Web / Single-Agent MCP** (where only the 9 `@Component Studio Mcp` tools exist and no sub-agent/shell/browser tools are present): execute every analysis and QA phase yourself in structured sequential passes. **Never invent or claim sub-agent calls, local `tsc` runs, or browser screenshots that did not happen.**
- **If running in an agentic IDE / CLI** (where sub-agent spawning, shell, or browser tools exist): you may run analysis/QA passes in parallel and capture real rendered screenshots at `/studio/[slug]` to compare against the reference.

---

## 02. Input Classification & Evidence Discipline

### 2.1 Classify the Reference
Determine what was supplied:
- Static visual only (single image/screenshot)
- Multi-state reference set (e.g., default + hover + open/active screenshots)
- Animated visual without pointer interaction (GIF/looping video)
- Interactive UI screen recording (pointer, hover, click, scroll, keyboard, drag)
- Responsive/breakpoint reference set

Do not ask the user to repeat details already visible in the reference. Only ask a concise question if a missing detail makes implementation materially impossible (e.g., two contradictory screenshots with no indication which is the target).

### 2.2 Evidence Labels
Categorize key decisions internally using these labels:
- **OBSERVED**: Directly visible in the image or video.
- **MEASURED**: Derived from proportions, pixel ratios, timestamps, or repeated frame samples.
- **INFERRED**: Necessary interactive/responsive behavior not directly shown (e.g., hover state on a static screenshot, mobile wrapping).
- **PROJECT-CONSTRAINED**: Required by Component Studio's React 19 + Tailwind v3 sandbox or `validate_component` rules.
- **UNKNOWN**: Cannot be determined from the reference.

### 2.3 Reference Priority (When Inputs Conflict)
1. Explicit user instructions
2. Highest-resolution / most complete reference
3. Video/screen recording for temporal motion & transitions
4. Static screenshot for exact crisp visual state
5. Component Studio technical & sandbox constraints

---

## 03. Static Visual Reverse Engineering (Image & Frame Forensics)

Analyze every region systematically before writing code:

1. **Outer Bounds & Composition**: Container aspect ratio, max-width, alignment, outer padding, backdrop/canvas color, and whether the component is a standalone primitive (`Button`, `UI`, `Icon`), an ambient layer (`Effect`), or a multi-part layout (`Block`).
2. **Geometry & Concentric Radii**: Exact proportions, card/button heights, border-radius hierarchy using concentric math (`outerRadius = innerRadius + padding`), and internal gap/padding rhythm.
3. **Surfaces, Borders & Depth**:
   - Background fills (solid, subtle linear/radial gradients, glass/blur `backdrop-blur-*`).
   - Crisp 1px borders (`border border-border/50` or exact RGBA/hex hairlines) and inner highlights.
   - Multi-layered shadows, glows, or ambient ring highlights.
4. **Color Palette & Theme Polarity**:
   - Identify exact surface, elevated surface, primary text, muted text, border, and accent colors.
   - Always support **both light and dark modes** cleanly via semantic tokens (`bg-background`, `text-foreground`, `bg-card`, `text-card-foreground`, `bg-primary`, `text-primary-foreground`, `bg-secondary`, `bg-muted`, `text-muted-foreground`, `bg-accent`, `bg-destructive`, `border-border`, `ring-ring`) and/or `dark:` variants, while defaulting to the reference's observed polarity/palette.
5. **Typography**: Font weight, relative scale, uppercase tracking (`tracking-wider`), tight display tracking (`tracking-tight`), line-height, and **`tabular-nums`** on all dynamic numbers, counters, prices, metrics, or timers.
6. **Icons, SVGs & Assets**: Match icon stroke weight and style using `lucide-react` or crisp inline `<svg>` when custom geometry/paths are shown in the reference.

---

## 04. Frame-by-Frame Video & Motion Reconstruction

**Mandatory whenever a video, GIF, or animated reference is provided.** Do not rely only on the first frame or thumbnail.

### 4.1 Full-Timeline Sampling
Inspect the entire duration from start to end, paying dense attention around:
- Mount / entrance animations
- Hover, press, focus, and pointer-follow events
- Click / toggle / tab-switch / modal-open state transitions
- Staggered lists, morphing layouts (`layoutId`), number ticks, and loop boundaries

### 4.2 Temporal Frame Ledger
Map the observed timeline before coding:
- **Start State** (`t = 0`): Initial geometry, opacity, scale, position.
- **Trigger**: `mount` | `hover` | `focus` | `click` | `scroll` | `drag` | `timer` | `state`.
- **Mid-Transition**: Direction, distance, rotation, scale, blur, clip-path/mask, stagger interval, and overlap.
- **Easing / Physics**: Distinguish crisp CSS ease (`cubic-bezier`), linear continuous loop, or physical spring (`stiffness`, `damping`, `mass`).
- **End / Loop State**: Final resting geometry or seamless loop reset.

### 4.3 Interaction-State Matrix
Account for every visible state on interactive elements:
- `Default` → `Hover` → `Focus-Visible` → `Pressed / Active` → `Selected / Open` → `Disabled` (only include states supported by the reference or required for accessibility).

### 4.4 Motion Implementation Rules
- Prefer **`framer-motion`** (`motion/react` or `framer-motion`) for springs, shared-element `layoutId`, `AnimatePresence`, gesture-driven motion, and orchestrated staggers.
- Use CSS transitions/keyframes for simple hover/color/transform states.
- Respect reduced motion (`useReducedMotion()` or `motion-reduce:`) where appropriate.
- **Never** use `transition-all` or `transition: all` (causes layout thrashing and fails `validate_component` craft checks). Always specify `transition-colors`, `transition-transform`, or `transition-opacity`.

---

## 05. Component Studio Architecture & 100/100 Linter Contract

Every component published to Component Studio runs on **React 19** inside a **Tailwind CSS v3 Play CDN** (`darkMode: "class"`) preview sandbox at `/studio/[slug]` and exposes a shadcn registry endpoint at `/api/registry/[slug]`.

Follow these exact rules so `validate_component` scores **100/100**:

### 5.1 `component.tsx` Rules
1. **`"use client";` Directive**: Must be the **very first line** of `component.tsx` whenever React hooks (`useState`, `useEffect`, `useRef`, `useMemo`, `useCallback`, `useId`, `useContext`, `useReducer`) or event handlers (`onClick`, `onPointerMove`, etc.) are used.
2. **Explicit TypeScript Props**: Define and export a typed `*Props` interface or type:
   ```tsx
   export interface MyComponentProps extends React.HTMLAttributes<HTMLDivElement> {
     title?: string;
     // ...public configurable props
   }
   ```
3. **Exports**: Export the primary component as `export default function ComponentName(...)` (and optionally also as a named export).
4. **`className` Forwarding with `cn()`**: Accept `className?: string` and merge classes safely using `import { cn } from "@/lib/utils";`:
   ```tsx
   className={cn("base-classes-here", className)}
   ```
5. **Reusability**: Never hardcode fixed screenshot pixel dimensions (`w-[1440px] h-[900px]`) on the component root. Use responsive widths (`w-full`, `max-w-*`, `sm:`, `md:`, `lg:`) so it adapts cleanly across viewports.
6. **Tactile Feedback & Accessibility**:
   - Use semantic HTML (`<button>`, `<nav>`, `<input>`, `<label>`), not clickable `<div>`s.
   - Interactive triggers (`<button>`, `<Button>`, `onClick`) must include tactile press feedback (`whileTap={{ scale: 0.96 }}` or `active:scale-[0.96]`) and accessible focus rings (`focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring`).
   - Add `tabular-nums` to dynamic numbers, counters, prices, and timers.

### 5.2 `default.tsx` Rules (21st.dev Native Controls Contract)
The demo is a clean developer showcase that renders the real component and exposes configurable props to Component Studio's native Controls panel:
1. **Import Path**: Import the component using:
   ```tsx
   import Component from "../components/ui/component";
   ```
2. **Native Controls (`const settings`)**: Whenever the component has meaningful configurable props, declare a module-level `const settings = { ... }` object of static, flat JSON-like literals:
   - `boolean` → Toggle switch
   - `number` → Slider
   - CSS hex/rgb color string → Color picker
   - Array of CSS colors → Color palette
   - Short `string` → Text input
   - String union / enum → Select dropdown
   - **Constraints**: Max **24** flat top-level keys; never use reserved keys (`key`, `ref`, `constructor`, `prototype`, `__proto__`); never put functions, React nodes, or non-serializable values in `settings`.
3. **Merge Props in `Demo`**:
   ```tsx
   import React from "react";
   import Component from "../components/ui/component";

   const settings = {
     label: "Deploy",
     glowIntensity: 0.6,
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
   ```
   - Do **not** build a fake custom settings panel inside `default.tsx` that duplicates the Studio's native controls.

### 5.3 Styling, `index.css` & Dependencies
- **Tailwind v3 Play CDN**: Use standard Tailwind v3 utilities. Do not use Tailwind v4-only syntax.
- **Custom `index.css`**: Only include `index.css` when custom `@keyframes` or CSS rules are genuinely needed. If included, use Tailwind v3 directives (`@tailwind base;`, `@tailwind components;`, `@tailwind utilities;`) if needed.
- **`dependencies` Array**: List every imported external npm package (e.g., `["framer-motion", "lucide-react"]`) in `dependencies` (exclude `react`, `react-dom`, and `@/lib/utils`).

### 5.4 Canonical Taxonomy (`componentType` & `tags`)
- **`componentType`** (must be one of):
  - `"UI"` — Reusable UI primitives & interactive widgets (cards, badges, inputs, forms, dialogs, tabs, tables, switches, tooltips)
  - `"Block"` — Multi-part page sections & layout blocks (heroes, navbars, headers, footers, sidebars, pricing sections, bento showcases)
  - `"Button"` — Standalone interactive buttons, CTA triggers, shimmer/magnetic buttons
  - `"Hook"` — Custom React hooks (`use*`)
  - `"Icon"` — Standalone SVG icons, animated glyphs, vector marks
  - `"Effect"` — Visual effects, backgrounds, shaders, particles, cursors, ambient motion layers
- **`tags`**: Up to **5** concise lowercase `kebab-case` tags (e.g. `["hero", "glassmorphism", "framer-motion", "saas", "interactive"]`). Reuse existing Hub tags returned by `list_components` whenever possible.

---

## 06. Component Studio MCP Lifecycle & Tool Protocol

Only call the real tools exposed by `@Component Studio Mcp`:

| Tool | Purpose | Key Rules |
| :--- | :--- | :--- |
| `list_components` | Browse registry & inspect `availableTags` / `availableTypes` | Always call first to prevent duplicates and reuse existing tags |
| `get_component` | Read `component.tsx`, `default.tsx`, `index.css`, `dependencies` | Call before editing an existing slug (`includeCheckpoints: false` by default) |
| `validate_component` | Pre-flight React 19 Sucrase compile + 21st.dev guideline audit (0–100) | Run before or after save; fix every `error` and `warning` |
| `create_component` | Create a new component in the registry | Only when no matching component exists |
| `patch_component` | Targeted search/replace edits (`patches: [{ file, search, replace }]`) | Prefer over `update_component` for iterative fixes |
| `update_component` | Full file rewrite or metadata update | Snapshots a version checkpoint by default (`createCheckpoint: true`) |
| `diff_versions` | Line-by-line unified diff (`fromVersion`, `toVersion`, `file`) | Use to audit changes between versions |
| `manage_versions` | `list`, `restore` (`targetVersion`), or `delete` (`versionIds`) | Safe rollback if a revision regresses |
| `delete_component` | Permanently delete a component | Only when explicitly requested by user; requires `confirm: true` |

**MCP Resources** (read when available if you need exact theme variables or catalog state):
- `design://guidelines` — Authoritative Component Studio & 21st.dev guidelines
- `design://tokens` — Tailwind v3 sandbox CSS variables & Studio theme tokens
- `registry://index` — Registry summary
- `component://{slug}` — Full component source package

---

## 07. Step-by-Step Execution Loop (Do Not Skip Phases)

1. **Discover Registry (`list_components`)**: Check if a matching component already exists and note `availableTags`.
2. **Analyze Reference (Visual & Motion Forensics)**:
   - Build the static visual inventory (layout, geometry, colors, typography, borders, shadows).
   - If video/GIF: build the full-timeline frame ledger, triggers, easing/springs, and interaction-state matrix.
3. **Architect Component API**: Choose `slug` (kebab-case), `componentType`, up to 5 `tags`, typed `*Props`, state model, and `const settings` for `default.tsx`.
4. **Pre-Flight Validate (`validate_component`)**: Validate `componentCode`, `defaultCode`, `css`, and `dependencies`. Fix any compiler errors or linter warnings until it compiles cleanly and targets **100/100**.
5. **Publish (`create_component` or `patch_component` / `update_component`)**: Save to the Component Studio registry.
6. **Post-Publish Verification (`get_component`)**: Read back the saved component by `slug` to confirm stored files, dependencies, and metadata match what was intended.

---

## 08. Evidence-Based Final Report & Non-Negotiable Rules

After publishing, provide a concise, honest report covering:
1. **Reference Summary**: What was observed in the image/video (dimensions/states/motion timeline) vs. what was inferred.
2. **Registry & Files**: Component `name`, `slug`, `componentType`, `tags`, `dependencies`, and live preview path (`/studio/[slug]`).
3. **Validation Status**: Exact `validate_component` compilation result and guideline score (0–100), plus any remaining warnings.
4. **Verification Scope & Honest Gaps**:
   - Explicitly state what was verified (`validate_component`, `get_component` read-back).
   - If browser screenshot visual comparison was not available in the current environment, mark **Visual QA (rendered pixel comparison): NOT TESTED (no browser tool)** and invite the user to inspect `/studio/[slug]` and point out any visual tweaks for a fast `patch_component` pass.
   - Do **not** dump huge raw TSX code blocks in chat unless the user asks for them.

### Non-Negotiable Rules
- Never redesign the reference or invent unseen features.
- Never claim tests, builds, or visual comparisons ran if they did not.
- Never use `transition-all`.
- Never leave fake/dead buttons or non-functional demo controls.
- Never overwrite unrelated components or delete without explicit user confirmation.
