"use client";

import React from "react";
import { DesignerPortfolioHero } from "@/components/ui/component";

const settings = {
  name: "Owen Mercer",
  headline:
    "I design products, brands\n& teams that solve category\ndefining problems.",
  snapshotsHeading: "Snapshots",
  showSnapshots: true,
};

export default function DesignerPortfolioHeroDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  return (
    <div className="w-full p-2 sm:p-4">
      <DesignerPortfolioHero
        name={config.name}
        headline={config.headline}
        snapshotsHeading={config.snapshotsHeading}
        showSnapshots={config.showSnapshots}
      />
    </div>
  );
}

export { DesignerPortfolioHeroDemo as Demo, DesignerPortfolioHeroDemo as demo };