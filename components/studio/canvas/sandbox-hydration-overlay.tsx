"use client";

import React from "react";
import { motion } from "motion/react";
import type { PreviewTheme } from "@/lib/store/studio-store";
import type { SandboxHydrationStage } from "../canvas-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface SandboxHydrationOverlayProps {
  previewTheme: PreviewTheme;
  previewImage?: string;
  hydrationStage: SandboxHydrationStage;
  activeHydrationPackages: string[];
  isHydrationSlow: boolean;
  onRetryHydration: () => void;
}

const MAX_VISIBLE_PACKAGES = 4;

const STAGE_META: Record<
  "compiling" | "hydrating-deps" | "mounting",
  {
    progress: number;
    title: string;
    subtitle: string;
    stepIndex: number;
  }
> = {
  compiling: {
    progress: 35,
    title: "Initializing sandbox...",
    subtitle: "Transpiling TypeScript AST and assembling import map",
    stepIndex: 0,
  },
  "hydrating-deps": {
    progress: 68,
    title: "Hydrating ESM dependencies...",
    subtitle: "Streaming browser ES modules and Tailwind runtime",
    stepIndex: 1,
  },
  mounting: {
    progress: 92,
    title: "Mounting React 19 tree...",
    subtitle: "Executing component module and hydrating live DOM",
    stepIndex: 2,
  },
};

const HYDRATION_STEPS = [
  { id: "compile", label: "1. Compile" },
  { id: "hydrate", label: "2. Hydrate" },
  { id: "mount", label: "3. Mount" },
] as const;

export function SandboxHydrationOverlay({
  previewTheme,
  previewImage,
  hydrationStage,
  activeHydrationPackages,
  isHydrationSlow,
  onRetryHydration,
}: SandboxHydrationOverlayProps) {
  const stageKey =
    hydrationStage === "compiling" || hydrationStage === "hydrating-deps"
      ? hydrationStage
      : "mounting";
  const stage = STAGE_META[stageKey];

  const visiblePackages = activeHydrationPackages.slice(0, MAX_VISIBLE_PACKAGES);
  const remainingPackagesCount = Math.max(
    0,
    activeHydrationPackages.length - MAX_VISIBLE_PACKAGES
  );

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Initializing component sandbox environment"
      data-testid="canvas-progressive-skeleton"
      className={cn(
        "absolute inset-0 z-10 flex flex-col justify-between overflow-hidden select-none font-sans transition-opacity duration-200 bg-background text-foreground",
        previewTheme === "dark" && "dark"
      )}
    >
      {/* Subtle Architectural Dot/Grid Underlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25 bg-[size:24px_24px] bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)]"
      />

      {/* Optional Component Preview Silhouette Underlay */}
      {previewImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-contain p-10 opacity-10 blur-[2px] select-none"
        />
      )}

      {/* Restrained Skeleton Canvas Preview Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 sm:p-8 opacity-45"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border/50 pb-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-6 rounded-md" />
            <Skeleton className="h-3.5 w-28 rounded-md" />
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Skeleton className="h-6 w-16 rounded-md" />
            <Skeleton className="h-6 w-20 rounded-md" />
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-4 my-auto">
          <div className="rounded-lg border border-border/50 bg-card/30 p-4 space-y-3">
            <Skeleton className="h-3 w-16 rounded-md" />
            <Skeleton className="h-5 w-4/5 rounded-md" />
            <Skeleton className="h-3 w-2/3 rounded-md" />
            <div className="pt-2 flex items-center gap-2">
              <Skeleton className="h-7 w-20 rounded-md" />
              <Skeleton className="h-7 w-16 rounded-md" />
            </div>
          </div>
          <div className="hidden sm:flex flex-col justify-between rounded-lg border border-border/50 bg-card/30 p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="size-5 rounded-md" />
            </div>
            <Skeleton className="h-16 w-full rounded-md" />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border/50 pt-3">
          <Skeleton className="h-2.5 w-28 rounded-md" />
          <Skeleton className="h-2.5 w-16 rounded-md" />
        </div>
      </div>

      {/* Centered Progressive Hydration Card */}
      <div className="relative z-20 flex-1 flex items-center justify-center p-4">
        <Card className="w-[calc(100%-2rem)] max-w-sm rounded-lg border-border/80 bg-card/95 text-card-foreground p-5 shadow-lg backdrop-blur-md gap-4">
          {/* Header: Mono Eyebrow + Tabular Percentage Badge */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              SANDBOX HYDRATION
            </span>
            <Badge
              variant="secondary"
              className="font-sans text-[11px] font-medium tabular-nums rounded-md px-2 py-0.5"
            >
              {stage.progress}%
            </Badge>
          </div>

          {/* Active Step Indicator */}
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-muted/50">
              <Loader2
                className="size-4 animate-spin text-primary"
                strokeWidth={1.75}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-sans text-sm font-semibold text-foreground leading-tight">
                {stage.title}
              </p>
              <p className="font-sans text-xs text-muted-foreground mt-1 leading-relaxed">
                {stage.subtitle}
              </p>
            </div>
          </div>

          {/* Single Smooth Progress Bar + 3-Step Inline Status Row */}
          <div className="flex flex-col gap-2.5">
            <div
              aria-hidden="true"
              className="h-1.5 w-full rounded-full bg-muted overflow-hidden"
            >
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={false}
                animate={{ width: `${stage.progress}%` }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px] font-sans">
              {HYDRATION_STEPS.map((step, index) => {
                const isCompleted = index < stage.stepIndex;
                const isActive = index === stage.stepIndex;

                return (
                  <div
                    key={step.id}
                    className={cn(
                      "flex items-center gap-1.5 truncate",
                      isCompleted || isActive
                        ? "text-foreground font-medium"
                        : "text-muted-foreground"
                    )}
                  >
                    {isCompleted ? (
                      <Check
                        className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0"
                        strokeWidth={1.75}
                      />
                    ) : isActive ? (
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-primary animate-pulse shrink-0"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-muted-foreground/30 shrink-0"
                      />
                    )}
                    <span className="truncate">{step.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact Hydrating Modules Section */}
          {activeHydrationPackages.length > 0 && (
            <div className="flex flex-col gap-2 pt-3 border-t border-border/70">
              <div className="flex items-center justify-between text-[11px] font-sans text-muted-foreground">
                <span className="font-medium">Hydrating Modules</span>
                <span className="tabular-nums">
                  {activeHydrationPackages.length}{" "}
                  {activeHydrationPackages.length === 1 ? "package" : "packages"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {visiblePackages.map((pkg) => (
                  <Badge
                    key={pkg}
                    variant="secondary"
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-mono font-normal"
                  >
                    {pkg}
                  </Badge>
                ))}
                {remainingPackagesCount > 0 && (
                  <Badge
                    variant="outline"
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-sans font-normal text-muted-foreground tabular-nums"
                  >
                    +{remainingPackagesCount} more
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Slow Hydration Retry Action */}
          {isHydrationSlow && (
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/70">
              <span className="font-sans text-[11px] text-muted-foreground">
                Fetching remote ESM modules...
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={onRetryHydration}
                className="h-7 rounded-md font-sans text-xs gap-1.5 shrink-0"
              >
                <RefreshCw className="size-3" strokeWidth={1.75} />
                <span>Retry Hydration</span>
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
