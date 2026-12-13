"use client";

import * as React from "react";
import { CardFanShowcase } from "@/components/ui/component";

const settings = {
  eyebrow: "SELECTS",
  title: "View a selection of my best work",
  spread: 1,
  stiffness: 260,
  damping: 28,
  mass: 1,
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
      ? Math.min(600, Math.max(80, merged.stiffness))
      : settings.stiffness;

  const safeDamping =
    typeof merged.damping === "number" && Number.isFinite(merged.damping)
      ? Math.min(60, Math.max(12, merged.damping))
      : settings.damping;

  const safeMass =
    typeof merged.mass === "number" && Number.isFinite(merged.mass)
      ? Math.min(3, Math.max(0.5, merged.mass))
      : settings.mass;

  return (
    <div className="flex min-h-screen w-full items-stretch justify-center p-3 sm:p-5">
      <CardFanShowcase
        eyebrow={String(merged.eyebrow ?? settings.eyebrow)}
        title={String(merged.title ?? settings.title)}
        spread={safeSpread}
        stiffness={safeStiffness}
        damping={safeDamping}
        mass={safeMass}
        expanded={merged.alwaysExpanded ? true : undefined}
        className="min-h-[calc(100vh-2.5rem)]"
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;
