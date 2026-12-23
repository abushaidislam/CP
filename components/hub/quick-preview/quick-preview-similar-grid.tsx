"use client";

import React from "react";
import type { UserComponent } from "@/lib/store/studio-store";
import type { ComponentVariant } from "@/lib/store/types";
import { ComponentCard } from "@/components/hub/component-card";

export interface QuickPreviewSimilarGridProps {
  sectionRef: React.RefObject<HTMLDivElement | null>;
  shouldRenderGrid: boolean;
  similarComponents: UserComponent[];
  variantsByTemplate?: Record<string, ComponentVariant[]>;
  recentComponentIds?: string[];
  onSelectTag?: (tag: string) => void;
  onPreview: (componentId: string) => void;
  onOpenStudio: (componentId: string) => void;
}

/**
 * Below-the-fold 4-column Similar Components grid that stays unmounted until
 * scrolled near the fold to keep initial preview iframe boot fast.
 */
export function QuickPreviewSimilarGrid({
  sectionRef,
  shouldRenderGrid,
  similarComponents,
  variantsByTemplate,
  recentComponentIds,
  onSelectTag,
  onPreview,
  onOpenStudio,
}: QuickPreviewSimilarGridProps) {
  if (similarComponents.length === 0) return null;

  if (!shouldRenderGrid) {
    return (
      <section
        ref={sectionRef}
        aria-label="Similar components"
        className="relative z-30 w-full h-0 overflow-hidden"
      />
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Similar components"
      className="relative z-30 w-full border-t border-border bg-background [contain:layout_style]"
    >
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 pb-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {similarComponents.map((sim) => {
            const variants = variantsByTemplate?.[sim.id] || [];
            const variantsCount = variants.length || 1;
            const checkpointsCount = variants.reduce(
              (acc, v) => acc + (v.checkpoints?.length || 0),
              0
            );
            const isRecent = (recentComponentIds || []).includes(sim.id);

            return (
              <ComponentCard
                key={sim.id}
                component={sim}
                variantsCount={variantsCount}
                checkpointsCount={checkpointsCount}
                isRecent={isRecent}
                priority={false}
                onTagClick={onSelectTag}
                onPreview={onPreview}
                onOpenStudio={onOpenStudio}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
