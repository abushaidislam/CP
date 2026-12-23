"use client";

import React from "react";
import type { AiChatRole } from "@/lib/store/studio-store";
import type { AiDepthMode, RegistryReferenceMode } from "@/lib/ai/types";
import type { GuidelineCheckItem } from "@/lib/sandbox/guideline-linter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Code2,
  Layers,
  Palette,
  ShieldCheck,
  SunMoon,
  Wand2,
  Zap,
} from "lucide-react";
import { ROLE_OPTIONS, type AiRoleOption } from "./ai-copilot-constants";

export interface AiWelcomeScreenProps {
  aiRole: AiChatRole;
  aiDepthMode: AiDepthMode;
  registryRefMode: RegistryReferenceMode;
  currentRoleObj: AiRoleOption;
  compLinesCount: number;
  hasCompilerError: boolean;
  compilerError: string | null;
  allPassed: boolean;
  passPercentage: number;
  failingChecks: GuidelineCheckItem[];
  onSelectRole: (role: AiChatRole) => void;
  onOpenRegistryPicker: () => void;
  onSubmitPrompt: (
    customPrompt: string,
    action?: "chat" | "autofix" | "audit"
  ) => void;
}

export function AiWelcomeScreen({
  aiRole,
  aiDepthMode,
  registryRefMode,
  currentRoleObj,
  compLinesCount,
  hasCompilerError,
  compilerError,
  allPassed,
  passPercentage,
  failingChecks,
  onSelectRole,
  onOpenRegistryPicker,
  onSubmitPrompt,
}: AiWelcomeScreenProps) {
  return (
    <div className="py-2 @[420px]:py-3 flex flex-col space-y-3.5 select-none animate-in fade-in duration-200">
      {/* Architectural Identity & Telemetry Banner */}
      <div className="rounded-md border border-border bg-card/60 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-foreground text-background">
              <Code2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-xs @[420px]:text-sm font-semibold tracking-tight text-foreground font-sans">
                  Copilot Intelligence
                </h3>
                <Badge
                  variant="eyebrow"
                  className="rounded-md text-[10px] py-0 px-1.5"
                >
                  {currentRoleObj.name.toUpperCase()}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed font-sans mt-0.5">
                Multi-stage engineering copilot with AST analysis, Sucrase compile verification, and selective registry visual grounding. Type{" "}
                <kbd className="font-mono text-[10px] px-1 py-0.5 border border-border bg-muted/60">
                  /
                </kbd>{" "}
                for commands.
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[10px] text-muted-foreground font-sans">
                <span>
                  {aiDepthMode === "deep" ? "Deep Architecture" : "Standard Fast"}
                </span>
                <span aria-hidden="true">·</span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={onOpenRegistryPicker}
                  className="h-auto p-0 text-[10px] text-foreground/85 hover:text-foreground font-sans underline-offset-2"
                >
                  Registry Visuals:{" "}
                  {registryRefMode === "auto"
                    ? "Smart Auto"
                    : registryRefMode === "always"
                    ? "Always"
                    : "Off"}
                </Button>
                <span aria-hidden="true">·</span>
                <span>Auto-Verify Build</span>
              </div>
            </div>
          </div>
        </div>

        {/* Specialist Persona Quick Strip */}
        <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-border/60">
          {ROLE_OPTIONS.map((role) => {
            const Icon = role.icon;
            const isActive = aiRole === role.id;
            return (
              <Button
                key={role.id}
                type="button"
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={isActive}
                onClick={() => onSelectRole(role.id)}
                className={cn(
                  "h-6 gap-1 px-2 text-[10px] rounded-md font-sans",
                  isActive
                    ? "bg-foreground text-background hover:bg-foreground/90 font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span aria-hidden="true" className="inline-flex shrink-0">
                  <Icon className="size-2.5 shrink-0" />
                </span>
                <span>{role.name}</span>
              </Button>
            );
          })}
        </div>

        {/* Live Component Telemetry Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/60 text-[11px] font-sans text-muted-foreground">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full shrink-0",
                hasCompilerError
                  ? "bg-destructive animate-pulse"
                  : allPassed
                  ? "bg-emerald-500"
                  : "bg-amber-500"
              )}
            />
            <span className="font-mono text-foreground text-[10px] truncate">
              component.tsx
            </span>
            <span className="text-border" aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{compLinesCount} lines</span>
          </div>
          <span
            className={cn(
              "font-medium tabular-nums shrink-0 text-[11px]",
              hasCompilerError
                ? "text-destructive font-semibold"
                : allPassed
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-600 dark:text-amber-400"
            )}
          >
            {hasCompilerError
              ? "Syntax / Compile Error"
              : `${passPercentage}% 21st.dev Ready`}
          </span>
        </div>
      </div>

      {/* Responsive Quick Action Grid (2 cols on compact, 4 cols on wide) */}
      <div className="grid grid-cols-2 @[480px]:grid-cols-4 gap-1.5 w-full">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onSubmitPrompt(
              "Audit component.tsx against 21st.dev standards and fix all missing requirements (className forwarding, cn(), props interface, use client) while keeping the existing UI design, layout, and styling 100% unchanged.",
              "autofix"
            )
          }
          className="h-7 text-[11px] justify-start @[480px]:justify-center gap-1.5 px-2.5 font-sans rounded-md border-border/80 bg-card/40 hover:border-foreground/30 hover:bg-muted/60 transition-colors"
        >
          <ShieldCheck className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">Audit Standards</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onSubmitPrompt(
              "Add smooth Framer Motion spring entry, hover scaling, and tap micro-interactions to component.tsx while preserving the existing UI layout and visual design.",
              "chat"
            )
          }
          className="h-7 text-[11px] justify-start @[480px]:justify-center gap-1.5 px-2.5 font-sans rounded-md border-border/80 bg-card/40 hover:border-foreground/30 hover:bg-muted/60 transition-colors"
        >
          <Zap className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">Spring Motion</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onSubmitPrompt(
              "Add complete dark and light mode support with Tailwind dark: classes while preserving the existing component layout and design structure.",
              "chat"
            )
          }
          className="h-7 text-[11px] justify-start @[480px]:justify-center gap-1.5 px-2.5 font-sans rounded-md border-border/80 bg-card/40 hover:border-foreground/30 hover:bg-muted/60 transition-colors"
        >
          <SunMoon className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">Dark &amp; Light</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onSubmitPrompt(
              "Refactor component.tsx to optimize performance, clean up types, and ensure modularity while keeping the existing UI design, layout, and visual styling 100% unchanged.",
              "chat"
            )
          }
          className="h-7 text-[11px] justify-start @[480px]:justify-center gap-1.5 px-2.5 font-sans rounded-md border-border/80 bg-card/40 hover:border-foreground/30 hover:bg-muted/60 transition-colors"
        >
          <Wand2 className="size-3.5 text-muted-foreground shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">Refactor</span>
        </Button>
      </div>

      {/* Dynamic Priority Alerts (Full Width) */}
      {(hasCompilerError || failingChecks.length > 0) && (
        <div className="grid grid-cols-1 gap-2 w-full">
          {/* Dynamic Priority Card: If Compiler Error */}
          {hasCompilerError && (
            <Button
              variant="outline"
              onClick={() =>
                onSubmitPrompt(
                  `Fix the compiler error in component.tsx:\n${compilerError}\nResolve all syntax, import, and type issues cleanly without affecting existing styling.`,
                  "chat"
                )
              }
              className="h-auto w-full flex items-start justify-start gap-3 p-3 rounded-lg border-destructive/40 bg-destructive/5 hover:bg-destructive/10 hover:border-destructive/60 text-left transition-[color,background-color,border-color] group whitespace-normal font-sans shadow-none"
            >
              <div className="size-7 rounded-md bg-destructive/15 border border-destructive/30 flex items-center justify-center text-destructive shrink-0 mt-0.5">
                <AlertTriangle className="size-3.5 animate-pulse" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-destructive">
                    Fix Runtime / Compiler Error
                  </span>
                  <Badge
                    variant="destructive"
                    className="rounded-sm text-[10px] py-0 px-1.5 font-sans font-medium uppercase"
                  >
                    CRITICAL
                  </Badge>
                </div>
                <div className="text-[11px] font-normal text-muted-foreground leading-normal mt-0.5 line-clamp-2">
                  {compilerError}
                </div>
              </div>
              <ArrowRight className="size-3.5 text-destructive opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-[transform,opacity] shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          )}

          {/* Dynamic Priority Card: If Failing Standards */}
          {!hasCompilerError && failingChecks.length > 0 && (
            <Button
              variant="outline"
              onClick={() =>
                onSubmitPrompt(
                  `Audit component.tsx against 21st.dev standards and fix all failing requirements: ${failingChecks.map((c) => c.title).join(", ")}. Ensure className forwarding with cn(), typed props, and clean structure while keeping the existing UI design, layout, and styling 100% unchanged.`,
                  "autofix"
                )
              }
              className="h-auto w-full flex items-start justify-start gap-3 p-3 rounded-lg border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/10 hover:border-amber-500/60 text-left transition-[color,background-color,border-color] group whitespace-normal font-sans shadow-none"
            >
              <div className="size-7 rounded-md bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                <ShieldCheck className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    Fix {failingChecks.length} Missing Standard
                    {failingChecks.length > 1 ? "s" : ""}
                  </span>
                  <Badge
                    variant="warning"
                    className="rounded-sm text-[10px] py-0 px-1.5 font-sans font-medium uppercase tabular-nums"
                  >
                    {failingChecks.length}{" "}
                    {failingChecks.length === 1 ? "ISSUE" : "ISSUES"}
                  </Badge>
                </div>
                <div className="text-[11px] font-normal text-muted-foreground leading-normal mt-0.5 line-clamp-1">
                  {failingChecks.map((c) => c.title).join(" · ")}
                </div>
              </div>
              <ArrowRight className="size-3.5 text-amber-600 dark:text-amber-400 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-[transform,opacity] shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {/* Container-Responsive Smart Cards Grid (1 col on compact, 2 cols on >= 520px panel width) */}
      <div className="grid grid-cols-1 @[520px]:grid-cols-2 gap-2 w-full">
        {/* Smart Card 0: Registry-Grounded Visual Craft */}
        <Button
          variant="outline"
          onClick={() =>
            onSubmitPrompt(
              "Elevate the visual design, surface depth, typography hierarchy, and interactive polish of component.tsx inspired by the strongest matching visual references in our component registry, and add native const settings demo controls in default.tsx.",
              "chat"
            )
          }
          className="h-auto w-full @[520px]:col-span-2 flex items-start justify-start gap-2.5 p-3 rounded-lg border-border bg-card/60 hover:bg-card hover:border-foreground/35 transition-[color,background-color,border-color] duration-150 group text-left whitespace-normal font-sans shadow-none"
        >
          <div className="size-7 rounded-md bg-muted/60 border border-border flex items-center justify-center text-foreground shrink-0 mt-0.5">
            <Palette className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-semibold text-foreground transition-colors truncate">
                Elevate Visual Craft with Registry References
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
                MULTIMODAL
              </span>
            </div>
            <div className="text-[11px] font-normal text-muted-foreground leading-normal mt-0.5">
              Selectively inspects preview images &amp; tokens from registered components to craft a cohesive, production-grade upgrade.
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-[transform,color] shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
        </Button>

        {/* Smart Card 1: Spring Motion & Micro-interactions */}
        <Button
          variant="outline"
          onClick={() =>
            onSubmitPrompt(
              "Add smooth Framer Motion spring entry, hover scaling, and tap micro-interactions to component.tsx while keeping the existing UI layout and visual design intact.",
              "chat"
            )
          }
          className="h-auto w-full flex items-start justify-start gap-2.5 p-3 rounded-lg border-border/80 bg-card/50 hover:bg-card hover:border-foreground/35 transition-[color,background-color,border-color] duration-150 group text-left whitespace-normal font-sans shadow-none"
        >
          <div className="size-7 rounded-md bg-muted/60 border border-border flex items-center justify-center text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5 transition-colors">
            <Zap className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-foreground transition-colors truncate">
                Spring Motion &amp; Physics
              </span>
              <Badge
                variant="secondary"
                className="rounded-sm text-[10px] py-0 px-1.5 font-sans font-medium uppercase text-muted-foreground shrink-0"
              >
                MOTION
              </Badge>
            </div>
            <div className="text-[11px] font-normal text-muted-foreground leading-normal mt-0.5">
              Integrate natural Framer Motion gestures &amp; hover springs.
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-[transform,color] shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
        </Button>

        {/* Smart Card 2: Dark & Light Mode Polish */}
        <Button
          variant="outline"
          onClick={() =>
            onSubmitPrompt(
              "Add complete dark and light mode support with Tailwind dark: classes while preserving the existing component layout and design structure.",
              "chat"
            )
          }
          className="h-auto w-full flex items-start justify-start gap-2.5 p-3 rounded-lg border-border/80 bg-card/50 hover:bg-card hover:border-foreground/35 transition-[color,background-color,border-color] duration-150 group text-left whitespace-normal font-sans shadow-none"
        >
          <div className="size-7 rounded-md bg-muted/60 border border-border flex items-center justify-center text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5 transition-colors">
            <SunMoon className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-foreground transition-colors truncate">
                Dark &amp; Light Theme Polish
              </span>
              <Badge
                variant="secondary"
                className="rounded-sm text-[10px] py-0 px-1.5 font-sans font-medium uppercase text-muted-foreground shrink-0"
              >
                THEMING
              </Badge>
            </div>
            <div className="text-[11px] font-normal text-muted-foreground leading-normal mt-0.5">
              Verify high-contrast Tailwind dark: tokens &amp; balance.
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-[transform,color] shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
        </Button>

        {/* Smart Card 3: A11y & ARIA Standards */}
        <Button
          variant="outline"
          onClick={() =>
            onSubmitPrompt(
              "Audit component.tsx for web accessibility (a11y), add ARIA labels, role attributes, and keyboard focus states while keeping the existing UI design and layout 100% unchanged.",
              "chat"
            )
          }
          className="h-auto w-full flex items-start justify-start gap-2.5 p-3 rounded-lg border-border/80 bg-card/50 hover:bg-card hover:border-foreground/35 transition-[color,background-color,border-color] duration-150 group text-left whitespace-normal font-sans shadow-none"
        >
          <div className="size-7 rounded-md bg-muted/60 border border-border flex items-center justify-center text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5 transition-colors">
            <CheckCircle2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-foreground transition-colors truncate">
                Accessibility &amp; ARIA
              </span>
              <Badge
                variant="secondary"
                className="rounded-sm text-[10px] py-0 px-1.5 font-sans font-medium uppercase text-muted-foreground shrink-0"
              >
                A11Y
              </Badge>
            </div>
            <div className="text-[11px] font-normal text-muted-foreground leading-normal mt-0.5">
              Ensure keyboard focus rings, roles, and screen-reader tags.
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-[transform,color] shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
        </Button>

        {/* Smart Card 4: Architecture & Clean Code */}
        <Button
          variant="outline"
          onClick={() =>
            onSubmitPrompt(
              "Refactor component.tsx to extract reusable subcomponents, streamline TypeScript props, and memoize callbacks while keeping the existing UI design, layout, and visual styling 100% unchanged.",
              "chat"
            )
          }
          className="h-auto w-full flex items-start justify-start gap-2.5 p-3 rounded-lg border-border/80 bg-card/50 hover:bg-card hover:border-foreground/35 transition-[color,background-color,border-color] duration-150 group text-left whitespace-normal font-sans shadow-none"
        >
          <div className="size-7 rounded-md bg-muted/60 border border-border flex items-center justify-center text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5 transition-colors">
            <Layers className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-foreground transition-colors truncate">
                Architecture &amp; Props
              </span>
              <Badge
                variant="secondary"
                className="rounded-sm text-[10px] py-0 px-1.5 font-sans font-medium uppercase text-muted-foreground shrink-0"
              >
                CLEAN CODE
              </Badge>
            </div>
            <div className="text-[11px] font-normal text-muted-foreground leading-normal mt-0.5">
              Streamlined props interface, memoized handlers &amp; exports.
            </div>
          </div>
          <ArrowRight className="size-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-[transform,color] shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
