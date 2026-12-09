"use client";

import React from "react";
import type { PreviewTheme } from "@/lib/store/studio-store";
import type { SandboxHydrationStage } from "../canvas-preview";
import { Button } from "@/components/ui/button";
import { SandboxStepLoader } from "@/components/ui/sandbox-step-loader";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface SandboxHydrationOverlayProps {
  previewTheme: PreviewTheme;
  previewImage?: string;
  hydrationStage: SandboxHydrationStage;
  activeHydrationPackages?: string[];
  isHydrationSlow: boolean;
  onRetryHydration: () => void;
}

export function SandboxHydrationOverlay({
  previewTheme,
  previewImage,
  hydrationStage,
  isHydrationSlow,
  onRetryHydration,
}: SandboxHydrationOverlayProps) {
  const activeStep =
    hydrationStage === "compiling"
      ? 0
      : hydrationStage === "hydrating-deps"
        ? 1
        : 2;

  return (
    <div
      aria-busy="true"
      aria-label="Initializing component sandbox environment"
      data-testid="canvas-progressive-skeleton"
      className={cn(
        "absolute inset-0 z-10 flex flex-col items-center justify-center overflow-hidden select-none font-sans transition-opacity duration-200 bg-background/90 backdrop-blur-xs text-foreground p-6",
        previewTheme === "dark" && "dark"
      )}
    >
      {/* Optional Component Preview Silhouette Underlay */}
      {previewImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-contain p-10 opacity-10 select-none"
        />
      )}

      <div className="relative z-20 flex flex-col items-center gap-3">
        <SandboxStepLoader
          activeStep={activeStep}
          variant="minimal"
          size="md"
        />

        {isHydrationSlow && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetryHydration}
            className="h-7 rounded-md font-sans text-xs gap-1.5"
          >
            <RefreshCw className="size-3" strokeWidth={1.75} />
            <span>Retry Hydration</span>
          </Button>
        )}
      </div>
    </div>
  );
}
