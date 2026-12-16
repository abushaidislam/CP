"use client";

import React from "react";
import {
  NewsletterBanner,
  type NewsletterAccentPreset,
} from "./newsletter-banner";

export interface NewsletterBannerDemoProps {
  accentPreset?: NewsletterAccentPreset;
  borderRadius?: number;
  interactiveForm?: boolean;
  defaultOpen?: boolean;
}

const DEFAULT_SETTINGS: Required<NewsletterBannerDemoProps> = {
  accentPreset: "electric-violet",
  borderRadius: 26,
  interactiveForm: true,
  defaultOpen: false,
};

const VALID_PRESETS: readonly NewsletterAccentPreset[] = [
  "electric-violet",
  "cobalt-sky",
  "obsidian-indigo",
  "emerald-aurora",
  "sunset-coral",
  "crimson-rose",
  "midnight-noir",
];

export default function NewsletterBannerDemo(props: NewsletterBannerDemoProps) {
  const config = { ...DEFAULT_SETTINGS, ...props };

  const accentPreset: NewsletterAccentPreset = VALID_PRESETS.includes(
    config.accentPreset
  )
    ? config.accentPreset
    : "electric-violet";

  const borderRadius =
    typeof config.borderRadius === "number" && Number.isFinite(config.borderRadius)
      ? config.borderRadius
      : 26;

  const handleDemoSubscribe = React.useCallback(async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 650));
  }, []);

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-4 sm:p-8">
      <NewsletterBanner
        accentPreset={accentPreset}
        borderRadius={borderRadius}
        interactiveForm={Boolean(config.interactiveForm)}
        defaultOpen={Boolean(config.defaultOpen)}
        onSubscribe={handleDemoSubscribe}
      />
    </div>
  );
}

export { NewsletterBannerDemo as Demo, NewsletterBannerDemo as demo };
