"use client";

import * as React from "react";
import { CardFanShowcase } from "@/components/ui/component";

const settings = {
  eyebrow: "SELECTS",
  title: "View a selection of my best work",
  spread: 1,
  stiffness: 316,
  damping: 22,
  mass: 2,
  alwaysExpanded: false,
};

type DemoProps = Partial<typeof settings>;

export function Demo(props: DemoProps) {
  const merged = { ...settings, ...props };

  const safeSpread =
    typeof merged.spread === "number" && Number.isFinite(merged.spread)
      ? Math.min(1.5, Math.max(0.5, merged.spread))
      : settings.spread;

  const safeStiffness =
    typeof merged.stiffness === "number" && Number.isFinite(merged.stiffness)
      ? Math.min(800, Math.max(80, merged.stiffness))
      : settings.stiffness;

  const safeDamping =
    typeof merged.damping === "number" && Number.isFinite(merged.damping)
      ? Math.min(60, Math.max(8, merged.damping))
      : settings.damping;

  const safeMass =
    typeof merged.mass === "number" && Number.isFinite(merged.mass)
      ? Math.min(5, Math.max(0.5, merged.mass))
      : settings.mass;

  return (
    <div className="flex min-h-[520px] w-full items-center justify-center p-4 sm:p-8">
      <CardFanShowcase
        eyebrow={String(merged.eyebrow ?? settings.eyebrow)}
        title={String(merged.title ?? settings.title)}
        spread={safeSpread}
        stiffness={safeStiffness}
        damping={safeDamping}
        mass={safeMass}
        expanded={merged.alwaysExpanded ? true : undefined}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;