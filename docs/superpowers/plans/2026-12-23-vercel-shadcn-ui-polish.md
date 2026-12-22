# Unified Design System & Multi-Page UI Polish Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify Component Studio's own design system and eliminate visual clutter/inconsistency so **every page** (`/`, `/studio/[id]`, `/preview/[id]`, `/login`, `/settings/*`, `/design-system`) feels like one cohesive, polished, production-grade web product.

**Architecture:** Establish one strict set of design rules in `app/globals.css` (surface contrast, crisp borders, elevation, typography scale) and `@/components/ui/*` primitives first, then systematically apply those rules across the Hub, Sidebar, Studio workspace, Auth, Preview, Settings, and Design System showcase. This keeps Component Studio's own identity (clean neutral canvas that lets user components shine) without copying any single brand verbatim.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Radix UI, shadcn/ui, Geist Sans / Geist Mono, Framer Motion, Bun test runner.

**Spec:** User UI audit & clarification (2026-12-23):
1. Fix collapsed typography (`1,268` uses of `<=12px`, `560` below `12px` vs only `58` uses of `text-sm`).
2. Eliminate border-soup (`variant="outline"` boxed icon rows and double-bordered filter buttons containing nested `<Badge>` pills).
3. Remove static rainbow color noise (`410` hardcoded palette classes on idle chrome so real semantic states stand out).
4. Replace muddy surface jumps + `263+` opacity hacks (`bg-card/60`, `bg-muted/60`, `border-border/80`, `dark:bg-black/85`) with crisp, predictable surface tokens.
5. Lock one border-radius hierarchy (`rounded-md` / `rounded-lg` / `rounded-xl`) and restore subtle light-mode elevation (remove unnecessary `shadow-none` overrides).
6. De-clutter headers and standardize top bar height (`h-14`) across **every** route (`/`, `/studio/[id]`, `/settings/*`, `/login`).
7. Flatten dated toolbar gradients/heavy blur sheens and soften bouncy `active:scale-[0.96]` press feel to `0.98`.
8. Audit and harmonize all secondary routes (`/login`, `/preview/[id]`, `/settings/*`, `/design-system`) so no page looks like a separate app.

## Design System Contract (Single Source of Truth)

| Rule | Locked Standard |
| --- | --- |
| **Typography Scale** | Page title: `text-lg`/`text-xl font-semibold tracking-tight` · Body & default controls: `text-[13px]`/`text-sm` · Secondary labels/counts: `text-xs` · Eyebrows & `<kbd>` only: `text-[10px]`–`text-[11px]`. Zero `text-[9px]` UI chrome. |
| **Control Heights** | Primary header bars: `h-14` · Sub-toolbars: `h-11` · Standard buttons/inputs: `h-9` · Compact toolbar buttons: `h-8` · Icon buttons: `size-8` (`icon-sm`: `size-7`). No fractional `h-6.5` / `size-5.5`. |
| **Radius Scale** | Small controls/inputs/tooltips/badges: `rounded-md` · Menus/tabs/popovers/segmented groups: `rounded-lg` · Cards/dialogs/panels: `rounded-xl` · Avatars/status dots/explicit pill buttons: `rounded-full`. |
| **Surface Layers** | `background` (page canvas) → `sidebar` (calm rail) → `card` (content container) → `popover` (elevated menu/modal). Stop mixing random `/40`, `/60`, `/70`, `black/85` overrides. |
| **Color Discipline** | UI chrome stays calm and neutral so user-built components remain the focal point. Saturated colors (`destructive`, `amber`, `emerald`, `sky`) appear **only** for real semantic states (errors, warnings, active recording/sync dots, pending invites). |
| **Button Hierarchy** | Max 1 solid `default` Primary CTA per header/section · Secondary actions: `outline` (with text) or borderless `ghost` (for icon-only toolbar actions). Never put bordered icon walls in headers. |

## Global Constraints

- **Typography (`AGENTS.md`)**: Keep `font-sans` (Geist Sans) on all UI chrome; use `font-mono` strictly for uppercase eyebrows (10–12px), code/AST, CLI strings, terminal log streams/REPL prompt, slugs/paths, and `<kbd>`.
- **Primitives (`AGENTS.md`)**: Always use official `@/components/ui/*` primitives (`Button`, `Badge`, `Input`, `Dialog`, `Tabs`, etc.) — no raw HTML buttons or manual fake pill spans.
- **Modals (`AGENTS.md`)**: Preserve centered `fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2`, `w-[calc(100vw-2rem)]`, `max-h-[90vh]`, `overflow-y-auto overflow-x-hidden`, and `flex flex-col`.
- **Zero regressions**: Preserve all existing `aria-label`s and text asserted by tests (`Library`, `Edit details`, `Save`, `History`, `Capture`, `AppVersionProvider` output in `HubSidebar`, `href="/"`).
- **Web App scope only**: Do not modify `cli/`. Bump **only** the Web App version (`bun run version:minor`) once at the end of execution.
- **Verification**: Run `bun x tsc --noEmit` and affected `bun test` suites after each task.

## Review Focus

- Light mode surface separation and focus rings remain clearly legible (no pure-white-on-pure-white cards or vanished borders when cleaning up `shadow-none` and opacity hacks).
- Mobile/tablet breakpoints (`< sm`, `< md`) in `StudioHeader`, `CanvasToolbar`, `ComponentHub`, and `SettingsShell` do not overflow horizontally after bumping heights (`h-12` → `h-14`) and font sizes (`text-xs` → `text-[13px]`/`text-sm`).
- `ComponentCard` thumbnails with portrait, landscape, or transparent aspect ratios look clean and balanced without clipping essential content or collapsing blank placeholders.
- `HubSidebar` collapsed icon mode (`group-data-[collapsible=icon]`) centers icons cleanly, hides labels/version text, and passes `hub-sidebar.test.tsx`.
- Every route (`/`, `/studio/[id]`, `/preview/[id]`, `/login`, `/settings/*`, `/design-system`) shares the same header rhythm, spacing, button hierarchy, and radius/type tokens in both light and dark modes.

---

### Task 1: Design Tokens & Flat Hairline Surface System

**Files:**
- Modify: `app/globals.css:150-217` (light & dark semantic tokens)
- Modify: `app/globals.css:331-364` (`.studio-glass-header`, `.studio-toolbar-surface`, `.studio-grid-backdrop`)
- Modify: `app/globals.css:405-415` (elevation shadow utilities)

**Interfaces:**
- Produces balanced neutral surface tokens consumed by all primitives and routes:
  - Light: crisp `--background` (`oklch(1 0 0)`), soft `--sidebar` (`oklch(0.985 0 0)`), quiet `--muted`/`--secondary`/`--accent` (`oklch(0.962 0 0)`), `--border`/`--input` (`oklch(0.905 0 0)`), `--muted-foreground` (`oklch(0.5 0 0)`).
  - Dark: deep cohesive ramp — `--background` (`oklch(0.115 0 0)`), `--sidebar` (`oklch(0.13 0 0)`), `--card` (`oklch(0.145 0 0)`), `--popover` (`oklch(0.175 0 0)`), `--muted`/`--secondary` (`oklch(0.205 0 0)`), `--accent` (`oklch(0.23 0 0)`), `--border` (`oklch(1 0 0 / 9%)`), `--input` (`oklch(1 0 0 / 13%)`), `--muted-foreground` (`oklch(0.65 0 0)`).
  - Flat utilities: `.studio-glass-header` uses `color-mix(in oklab, var(--background) 86%, transparent)` with `backdrop-filter: blur(12px)` and a single bottom hairline `inset 0 -1px 0 0 var(--border)` (no `saturate(160%)` or top sheen). `.studio-toolbar-surface` uses solid `var(--background)` (no 180deg gradient).

- [ ] **Step 1: Verify baseline tests**

Run: `bun test components/hub/__tests__/hub-sidebar.test.tsx components/settings/__tests__/settings-shell.test.tsx`
Expected: PASS

- [ ] **Step 2: Update `:root` and `.dark` color tokens in `app/globals.css:150-217`**

Replace the wide-jump neutral ramp with the cohesive token scale above while preserving `--destructive`, `--chart-*`, and motion tokens.

- [ ] **Step 3: Flatten `.studio-glass-header`, `.studio-toolbar-surface`, and refine elevation shadows in `app/globals.css:331-348,405-415`**

Remove `saturate(160%)`, top inset highlight, and toolbar vertical gradient. Keep `.shadow-vercel-whisper` and `.shadow-vercel-floating` clean across light and dark modes.

- [ ] **Step 4: Run typecheck**

Run: `bun x tsc --noEmit`
Expected: Exit code 0, zero errors.

- [ ] **Step 5: Commit**

```bash
git add app/globals.css
git commit -m "style: unify surface tokens and flatten header/toolbar hairlines"
```

---

### Task 2: Core UI Primitives — Typography, Heights, Radii & Tactile Feel

**Files:**
- Modify: `components/ui/button.tsx`
- Modify: `components/ui/badge.tsx`
- Modify: `components/ui/input.tsx`
- Modify: `components/ui/tabs.tsx`
- Modify: `components/ui/card.tsx`
- Modify: `components/ui/dialog.tsx`
- Modify: `components/ui/dropdown-menu.tsx`
- Modify: `components/ui/tooltip.tsx`

**Interfaces:**
- Produces standardized primitive defaults matching the Design System Contract:
  - `Button`: base `text-[13px] font-medium`, `motion-safe:active:not-disabled:scale-[0.98]`, `focus-visible:ring-2 focus-visible:ring-ring/40`; subtle `shadow-xs` on `default`/`outline`; sizes `default: h-9 px-3.5 [&_svg]:size-4`, `sm: h-8 px-3 text-xs [&_svg]:size-3.5`, `lg: h-10 px-5 text-sm [&_svg]:size-4`, `icon: size-8 p-0 [&_svg]:size-4`, `icon-sm: size-7 p-0 [&_svg]:size-3.5`.
  - `Badge`: consistent `rounded-md px-2 py-0.5 text-xs font-medium`; `eyebrow` stays uppercase `text-[10px]` muted pill.
  - `Input`: `h-9 text-sm md:text-[13px] shadow-xs`.
  - `TabsList` / `TabsTrigger`: `h-9 rounded-lg bg-muted p-1`, triggers `rounded-md text-[13px] data-[state=active]:bg-background data-[state=active]:shadow-xs`.
  - `Card`: `rounded-xl border border-border bg-card shadow-xs`.
  - `DialogContent` / `DialogDescription`: `rounded-xl border border-border bg-popover shadow-xl`, description `text-sm text-muted-foreground`.
  - `DropdownMenuContent` / `DropdownMenuSubContent` / `DropdownMenuItem`: `rounded-lg border border-border bg-popover shadow-lg`, items `rounded-md text-[13px] py-1.5`.
  - `TooltipContent`: `rounded-md px-2.5 py-1.5 text-xs`.

- [ ] **Step 1: Update `button.tsx`, `input.tsx`, and `badge.tsx`**

Apply the typography, height, whisper shadow, and `active:scale-[0.98]` specs. Preserve `pill` and `pill-secondary` variants and all `Badge` semantic variants.

- [ ] **Step 2: Update `tabs.tsx`, `card.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, and `tooltip.tsx`**

Apply unified radius (`rounded-lg` menus/tabs, `rounded-xl` cards/dialogs), readable sizing (`text-[13px]`/`text-sm`), and crisp borders. Keep `DialogContent` centering/overflow rules from `AGENTS.md` untouched.

- [ ] **Step 3: Run typecheck and UI tests**

Run: `bun x tsc --noEmit; bun test components/studio/__tests__/dialogs.test.tsx components/settings/__tests__/settings-shell.test.tsx components/hub/__tests__/create-component-dialog.test.tsx components/hub/__tests__/edit-component-dialog.test.tsx`
Expected: TypeScript exit 0, all tests PASS.

- [ ] **Step 4: Commit**

```bash
git add components/ui/button.tsx components/ui/badge.tsx components/ui/input.tsx components/ui/tabs.tsx components/ui/card.tsx components/ui/dialog.tsx components/ui/dropdown-menu.tsx components/ui/tooltip.tsx
git commit -m "style: standardize UI primitive typography, heights, radii, and elevation"
```

---

### Task 3: Component Hub Filter Bar & Card Redesign

**Files:**
- Modify: `components/hub/component-hub.tsx:834-1065`
- Modify: `components/hub/component-card.tsx:196-272`
- Test: `components/hub/__tests__/component-hub.test.tsx`

**Interfaces:**
- Consumes: Updated `Button`, `Badge`, `Card` from Task 2 and surface tokens from Task 1.
- Keeps all `ComponentCardProps` and `ComponentHubProps` unchanged.

- [ ] **Step 1: Add assertions in `components/hub/__tests__/component-hub.test.tsx`**

Verify `ComponentCard` preserves `aria-label="Preview ..."` and renders the component name alongside quiet version metadata, and `ComponentHub` renders `All Types` and each `COMPONENT_TYPES` filter button with `aria-pressed` and count.

- [ ] **Step 2: Run Hub test baseline**

Run: `bun test components/hub/__tests__/component-hub.test.tsx`
Expected: PASS (or note new assertions failing prior to refactor).

- [ ] **Step 3: Redesign header spacing & Type Filter Bar in `components/hub/component-hub.tsx:834-1065`**

- Top header (`h-14`): clean `text-lg font-semibold tracking-tight` title, subtle count indicator, balanced horizontal padding (`px-4 sm:px-6 lg:px-8`).
- Main content wrapper: `flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6`, card grid `gap-5`.
- Replace double-bordered `outline` button + nested `<Badge>` filter pills with calm **underline tabs**: `variant="ghost"`, `size="sm"`, active `border-b-2 border-foreground rounded-none text-foreground`, inactive `text-muted-foreground hover:text-foreground`, and quiet inline count `<span className="text-xs text-muted-foreground tabular-nums">`.
- Remove redundant `shadow-none` overrides on primary CTA (`New Component`).

- [ ] **Step 4: Redesign `ComponentCard` in `components/hub/component-card.tsx:196-272`**

- Replace double-nested `rounded-2xl` → `p-2 bg-muted/60` → `rounded-lg bg-black/85` → leading `rounded-full` pill with a single clean frame: `rounded-xl overflow-hidden border border-border bg-card p-0 gap-0 transition-[border-color,box-shadow] duration-200 hover:border-foreground/25 hover:shadow-sm`.
- Top full-bleed preview canvas: `aspect-[16/10] w-full bg-muted/40 dark:bg-background/60 border-b border-border overflow-hidden relative flex items-center justify-center`.
- Thumbnail image: `object-cover object-top transition-transform duration-300 ease-smooth-out group-hover:scale-[1.015]` without harsh inner `outline-1`.
- Bottom footer row: `flex items-center justify-between gap-3 px-3.5 py-3 min-w-0` — **title first** (`text-sm font-medium text-foreground truncate`) and **quiet version metadata on the right** (`text-xs text-muted-foreground tabular-nums shrink-0`).

- [ ] **Step 5: Run typecheck and Hub tests**

Run: `bun x tsc --noEmit; bun test components/hub/__tests__/component-hub.test.tsx components/hub/__tests__/quick-preview-modal.test.tsx`
Expected: TypeScript exit 0, all tests PASS.

- [ ] **Step 6: Commit**

```bash
git add components/hub/component-hub.tsx components/hub/component-card.tsx components/hub/__tests__/component-hub.test.tsx
git commit -m "style(hub): simplify filter bar to underline tabs and refine component cards"
```

---

### Task 4: Hub Sidebar & Workspace Switcher Polish

**Files:**
- Modify: `components/hub/hub-sidebar.tsx`
- Modify: `components/account/workspace-switcher.tsx`
- Test: `components/hub/__tests__/hub-sidebar.test.tsx`

**Interfaces:**
- Consumes: `AppVersionProvider` (`useAppVersionLabel`) and updated primitives from Task 2.
- Preserves `hub-sidebar.test.tsx` assertions (`Search...`, `⌘K`, `Component Library`, `Views` excluding `All`, collapsible `Tags` capped at 10, `Show all (14)`, `data-slot="sidebar-footer"`, and `v9.8.7`).

- [ ] **Step 1: Verify sidebar & switcher test baseline**

Run: `bun test components/hub/__tests__/hub-sidebar.test.tsx components/account/__tests__/workspace-switcher.test.tsx`
Expected: PASS

- [ ] **Step 2: Refine `components/hub/hub-sidebar.tsx`**

- Keep header `h-14`.
- Demote the bordered `eyebrow` version badge next to `Comp` to quiet muted inline text (`text-[11px] font-normal text-muted-foreground/70 tabular-nums`) in the header or subtle footer line (preserving `AppVersionProvider` output for `hub-sidebar.test.tsx`).
- Bump nav labels to `text-[13px]` and replace noisy `bg-primary/15` tag count chips with quiet muted `text-xs tabular-nums` text.
- Clean search trigger to crisp flat `bg-background border-border text-[13px] text-muted-foreground`.

- [ ] **Step 3: Refine `components/account/workspace-switcher.tsx`**

- Soften footer trigger chrome (`border border-transparent hover:border-border hover:bg-accent bg-transparent`) so it doesn't add another boxed frame inside the footer.
- Bump title to `text-[13px] font-medium` and subtitle to `text-xs text-muted-foreground`.
- Replace idle colored avatar dot with subtle neutral dot (reserve `bg-sky-500` strictly for `pendingCount > 0`).

- [ ] **Step 4: Run typecheck and sidebar/switcher tests**

Run: `bun x tsc --noEmit; bun test components/hub/__tests__/hub-sidebar.test.tsx components/account/__tests__/workspace-switcher.test.tsx`
Expected: TypeScript exit 0, all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add components/hub/hub-sidebar.tsx components/account/workspace-switcher.tsx
git commit -m "style(sidebar): calm sidebar chrome, demote version badge, and lift typography"
```

---

### Task 5: Studio Header & Workspace Layout Rhythm

**Files:**
- Modify: `components/studio/studio-header.tsx`
- Modify: `components/studio/studio-container.tsx:206-310`
- Test: `components/studio/__tests__/studio-header-navigation.test.tsx`
- Test: `components/studio/__tests__/studio-header-version-control.test.tsx`

**Interfaces:**
- Consumes: Updated primitives from Task 2 and flat `.studio-glass-header` from Task 1.
- Preserves ALL test-checked hooks & strings: `href="/"`, `"Library"`, `"Edit details"`, `aria-label="Edit active component title and description"`, `"Save"`, `"History"`, `"Capture"`, `aria-label="Capture preview snapshot"`, fallback `/Comp|Interactive Button/`.

- [ ] **Step 1: Verify Studio header test baseline**

Run: `bun test components/studio/__tests__/studio-header-navigation.test.tsx components/studio/__tests__/studio-header-version-control.test.tsx`
Expected: PASS

- [ ] **Step 2: De-clutter `StudioHeader` (`components/studio/studio-header.tsx`)**

- Standardize header height from `h-12` to `h-14` (matching Hub, Settings, and Login).
- **Left cluster**: Change Back button to borderless `variant="ghost" size="icon"`. Remove the `v0.25.10` eyebrow `<Badge>` from the header bar. Set breadcrumb links/selectors to `text-[13px]` with quiet `/` separators.
- **Center cluster**: Clean neutral segmented layout switcher (`bg-muted p-0.5 rounded-lg`, active sliding pill `bg-background shadow-xs rounded-md`, no outer heavy border).
- **Right cluster**:
  - Convert secondary icon controls (`Capture`, `History`, `Terminal`, `Copilot`, `Sound`, `Theme`, `More`) from boxed `variant="outline"` to borderless `variant="ghost"` monochrome icons (`text-muted-foreground hover:text-foreground hover:bg-accent`).
  - Active toggles use neutral pill (`bg-accent text-foreground`) instead of `bg-sky-500/15 text-sky-400 border-sky-500/40`.
  - Strip static `text-primary`, `text-emerald-500`, `text-sky-400` from idle toolbar icons (keep color strictly for live error/warning counts and dirty sync dot).
  - Show clear text-labeled actions on desktop: secondary `Save` (`variant="outline" size="sm"`, icon + `"Save"` on `lg:inline`) and single solid Primary CTA `Publish` (`variant="default" size="sm"`, icon + `"Publish"` on `sm:inline`). Keep `sr-only` labels for screen readers and tests.
  - Inside the overflow menu, upgrade items to `text-[13px]` and remove unnecessary colored static icons/badges.

- [ ] **Step 3: Polish mobile tab bar & desktop splitter in `components/studio/studio-container.tsx:211-308`**

- Clean `px-3 py-2 border-b border-border bg-background` mobile tabs (`h-9 text-[13px]`).
- Quiet hairline desktop splitter (`w-px bg-border` inside `w-2` hit target, subtle `bg-foreground/30` on hover/drag).

- [ ] **Step 4: Run typecheck and Studio header tests**

Run: `bun x tsc --noEmit; bun test components/studio/__tests__/studio-header-navigation.test.tsx components/studio/__tests__/studio-header-version-control.test.tsx`
Expected: TypeScript exit 0, all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add components/studio/studio-header.tsx components/studio/studio-container.tsx
git commit -m "style(studio): unify h-14 header with ghost icon chrome and clear primary CTA"
```

---

### Task 6: Studio Sub-Toolbars Harmonization

**Files:**
- Modify: `components/studio/canvas/canvas-toolbar.tsx`
- Modify: `components/studio/editor-panel.tsx:188-260`
- Modify: `components/studio/ai/ai-panel-header.tsx`
- Modify: `components/studio/terminal-panel.tsx:376-435`

**Interfaces:**
- Consumes: Flat `.studio-toolbar-surface` (Task 1) and updated primitives (Task 2).

- [ ] **Step 1: Harmonize `CanvasToolbar` (`components/studio/canvas/canvas-toolbar.tsx`)**

- Flat `h-11 bg-background border-b border-border` toolbar.
- Convert right-side icon actions from boxed `variant="outline"` to borderless `variant="ghost" size="icon-sm"`.
- Remove static `text-amber-500` on `Sun` and `text-sky-400` on `Moon` — keep neutral icons (reserve semantic dots strictly for capture-saved/recording state).
- Clean viewport `TabsList` (flat `bg-muted p-0.5 rounded-lg`, no harsh `border-border/80`).

- [ ] **Step 2: Harmonize `EditorPanel`, `AiPanelHeader`, and `TerminalPanel`**

- `editor-panel.tsx`: flat file tab strip (`bg-muted p-0.5 rounded-lg`, neutral icons, `text-xs font-mono` filenames allowed per `AGENTS.md`), ghost icon actions.
- `ai-panel-header.tsx`: replace fractional `h-6.5`/`size-5.5` with standard `h-7`/`size-6`, bump model selector text to `text-xs`, clean dropdown section headers (`text-[11px]`).
- `terminal-panel.tsx`: remove idle `text-emerald-500` from the `Terminal` header icon (keep strictly neutral header chrome per `AGENTS.md`; color reserved for error/warning counters and log stream).

- [ ] **Step 3: Run typecheck**

Run: `bun x tsc --noEmit`
Expected: Exit code 0, zero errors.

- [ ] **Step 4: Commit**

```bash
git add components/studio/canvas/canvas-toolbar.tsx components/studio/editor-panel.tsx components/studio/ai/ai-panel-header.tsx components/studio/terminal-panel.tsx
git commit -m "style(workspace): harmonize sub-toolbars with flat neutral ghost chrome"
```

---

### Task 7: Secondary Pages Consistency Sweep (`/login`, `/preview`, `/settings`, `/design-system`) & Final Verification

**Files:**
- Modify: `app/login/page.tsx`
- Modify: `components/auth/auth-card.tsx`
- Modify: `components/hub/quick-preview/quick-preview-header.tsx`
- Modify: `components/hub/standalone-preview-client.tsx` (top floating controls & header alignment)
- Modify: `components/settings/settings-shell.tsx` (minor spacing/type alignment with updated tokens)
- Modify: `components/design-system/design-system-showcase.tsx` (ensure showcase reflects updated tokens, heights, and cards)
- Modify: `package.json` (Web App version bump via `bun run version:minor`)

**Interfaces:**
- Consumes: Complete Design System Contract from Tasks 1–6 so **every route** feels crafted by the same team.

- [ ] **Step 1: Align `/login` & `AuthCard` (`app/login/page.tsx`, `components/auth/auth-card.tsx`)**

- Give `LoginPage` header `h-14` rhythm, switch `ThemeToggle` to borderless `ghost`, bump `AuthCard` body copy/labels/inputs from `text-xs` to `text-[13px]`/`text-sm`, footer from `text-[11px]` to `text-xs`.
- Clean card container padding & shadow (`rounded-xl border border-border bg-card p-8 shadow-sm`).

- [ ] **Step 2: Align Quick Preview Header & Standalone Preview (`quick-preview-header.tsx`, `standalone-preview-client.tsx`)**

- Unify `QuickPreviewHeader` height to `h-14` (`px-4 sm:px-5`) with crisp borderless `ghost` secondary icon actions and clear `Open in Studio` primary CTA.
- Ensure `StandalonePreviewClient` controls pill and typography match the updated radius/type scale with no stray hardcoded color icons.

- [ ] **Step 3: Audit `SettingsShell` & `DesignSystemShowcase`**

- Verify `SettingsShell` matches `h-14`, `rounded-xl` cards, `text-sm` body, `text-[13px]` nav links, and consistent header breadcrumb chrome.
- Verify `DesignSystemShowcase` reflects the exact new button sizes, radii, badge styles, and surface tokens so the internal reference page never contradicts the live app.

- [ ] **Step 4: Bump Web App version and run full verification suite**

Run:
```bash
bun run version:minor
bun x tsc --noEmit
bun test components/
```
Expected: Web App `package.json` minor bumped (`0.25.10` → `0.26.0`), `tsc --noEmit` exit 0, all component tests PASS.

- [ ] **Step 5: Run quantitative pattern audit & visual check across ALL routes**

Confirm drastic reduction in `text-[9px]`/`text-[10px]`, hardcoded palette colors on idle chrome, `border-border/` opacity hacks, and `shadow-none`. Visually inspect every page in both light and dark modes:
- `/` (Hub)
- `/studio/[id]` (Split, Editor, Preview)
- `/preview/[id]`
- `/login`
- `/settings/profile` (and other settings tabs)
- `/design-system`

```bash
git add app/login/page.tsx components/auth/auth-card.tsx components/hub/quick-preview/quick-preview-header.tsx components/hub/standalone-preview-client.tsx components/settings/settings-shell.tsx components/design-system/design-system-showcase.tsx package.json
git commit -m "style: harmonize auth, preview, settings, and design-system pages and bump web version"
```

---

## Success Criteria (Before vs After)

| Metric | Before | Target After Plan |
| --- | --- | --- |
| Default UI body/button text | `12px` / `11px` | `13px–14px` |
| Static rainbow palette icons in chrome | `410` occurrences | Strictly semantic only (errors/warnings/live dots) |
| Header bar heights across routes | Mixed (`h-12` / `h-14` / custom) | Unified `h-14` on every page |
| Toolbar secondary icons | Boxed `outline` buttons | Borderless neutral `ghost` buttons |
| Hub filter bar | Solid buttons + nested bordered badges | Clean underline tabs + quiet tabular counts |
| `ComponentCard` framing | Double-nested `rounded-2xl` → `rounded-lg` + leading pill | Single-border `rounded-xl` + edge-to-edge preview + title first |
| Version badge visibility | Loud bordered eyebrow pill in Hub & Studio headers | Quiet muted label in sidebar |
| Cross-page consistency | Settings felt separate from Hub/Studio | All 6 routes share one coherent design contract |
