"use client";

import React from "react";
import {
  NewsletterBanner,
  type NewsletterAccentPreset,
} from "@/components/ui/component";

const settings = {
  headlineTop: "Join Our Newsletter",
  headlineLead: "and",
  headlineItalic: "Stay",
  headlineSuffix: "Updated",
  description:
    "Get the latest insights, updates, and strategies delivered to your inbox.",
  ctaLabel: "Join Newsletter",
  accentPreset: "electric-violet",
  interactiveForm: true,
};

const VALID_PRESETS: NewsletterAccentPreset[] = [
  "electric-violet",
  "cobalt-sky",
  "obsidian-indigo",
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

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-4 sm:p-8">
      <NewsletterBanner
        headlineTop={config.headlineTop}
        headlineLead={config.headlineLead}
        headlineItalic={config.headlineItalic}
        headlineSuffix={config.headlineSuffix}
        description={config.description}
        ctaLabel={config.ctaLabel}
        accentPreset={accentPreset}
        interactiveForm={Boolean(config.interactiveForm)}
      />
    </div>
  );
}

export { NewsletterBannerDemo as Demo, NewsletterBannerDemo as demo };