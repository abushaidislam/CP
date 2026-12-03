"use client";

import React from "react";
import { TaskWorkspaceHero, type HeroThemeMode } from "@/components/ui/component";

const settings = {
  brandName: "Planora",
  headlinePrimary: "Think, plan, and track",
  headlineSecondary: "all in one place",
  ctaLabel: "Get free demo",
  interactiveParallax: true,
  theme: "auto",
};

const VALID_THEMES: HeroThemeMode[] = ["auto", "light", "dark"];

export default function TaskWorkspaceHeroDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };
  const resolvedTheme: HeroThemeMode = VALID_THEMES.includes(
    config.theme as HeroThemeMode
  )
    ? (config.theme as HeroThemeMode)
    : "auto";

  return (
    <div className="w-full p-2 sm:p-4">
      <TaskWorkspaceHero
        brandName={config.brandName}
        headlinePrimary={config.headlinePrimary}
        headlineSecondary={config.headlineSecondary}
        ctaLabel={config.ctaLabel}
        interactiveParallax={Boolean(config.interactiveParallax)}
        theme={resolvedTheme}
      />
    </div>
  );
}

export { TaskWorkspaceHeroDemo as Demo, TaskWorkspaceHeroDemo as demo };