"use client";

import React from "react";
import {
  NewsletterBanner,
  NEWSLETTER_ACCENT_PRESETS,
  type NewsletterAccentPreset,
} from "@/components/ui/component";

const settings = {
  accentPreset: "electric-violet",
  borderRadius: 7,
  interactiveForm: true,
};

const FALLBACK_PRESET: NewsletterAccentPreset = "electric-violet";

export default function NewsletterBannerDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const accentPreset: NewsletterAccentPreset = (
    NEWSLETTER_ACCENT_PRESETS as readonly string[]
  ).includes(config.accentPreset)
    ? (config.accentPreset as NewsletterAccentPreset)
    : FALLBACK_PRESET;

  const borderRadius =
    typeof config.borderRadius === "number" && Number.isFinite(config.borderRadius)
      ? config.borderRadius
      : settings.borderRadius;

  // Simulates a real request. Type an address containing "fail" to see the
  // error state (shake + message), e.g. fail@example.com
  const handleDemoSubscribe = React.useCallback(async (email: string) => {
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    if (/fail/i.test(email)) {
      throw new Error("Demo error: that address was rejected. Try another one.");
    }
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