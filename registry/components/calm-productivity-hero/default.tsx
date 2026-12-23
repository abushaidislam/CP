"use client";

import React from "react";
import {
  CalmProductivityHero,
  type CalmAccentPreset,
  type CalmHeroTheme,
} from "@/components/ui/component";

const settings = {
  theme: "auto",
  accentPreset: "mint",
  showNavbar: true,
  enableAnimations: true,
};

const VALID_THEMES: CalmHeroTheme[] = ["auto", "light", "dark"];
const VALID_ACCENTS: CalmAccentPreset[] = ["mint", "sky", "sage"];

export function CalmProductivityHeroDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const theme: CalmHeroTheme = VALID_THEMES.includes(
    config.theme as CalmHeroTheme
  )
    ? (config.theme as CalmHeroTheme)
    : "auto";

  const accentPreset: CalmAccentPreset = VALID_ACCENTS.includes(
    config.accentPreset as CalmAccentPreset
  )
    ? (config.accentPreset as CalmAccentPreset)
    : "mint";

  return (
    <div className="w-full">
      <CalmProductivityHero
        theme={theme}
        accentPreset={accentPreset}
        showNavbar={Boolean(config.showNavbar)}
        enableAnimations={Boolean(config.enableAnimations)}
      />
    </div>
  );
}

export {
  CalmProductivityHeroDemo as Demo,
  CalmProductivityHeroDemo as demo,
};
export default CalmProductivityHeroDemo;
