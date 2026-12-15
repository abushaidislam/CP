"use client";

import React from "react";
import {
  NewsletterBanner,
  type NewsletterAccentPreset,
} from "@/components/ui/component";

const settings = {
  accentPreset: "electric-violet",
  borderRadius: 10,
  interactiveForm: true,
};

const VALID_PRESETS: NewsletterAccentPreset[] = [
  "electric-violet",
  "cobalt-sky",
  "obsidian-indigo",
  "emerald-aurora",
  "sunset-coral",
  "crimson-rose",
  "midnight-noir",
];

export default function NewsletterBannerDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const accentPreset: NewsletterAccentPreset = VALID_PRESETS.includes(
    config.accentPreset as NewsletterAccentPreset
  )
    ? (config.accentPreset as NewsletterAccentPreset)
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
        onSubscribe={handleDemoSubscribe}
      />
    </div>
  );
}

export { NewsletterBannerDemo as Demo, NewsletterBannerDemo as demo };