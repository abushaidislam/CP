'use client';

import * as React from 'react';
import {
  EditorialColumnShowcase,
  type EditorialColumnShowcaseProps,
} from '@/components/ui/component';

const settings = {
  brandName: 'Formera',
  taglineTop: 'Where Form',
  taglineBottom: 'Meets Quiet Craft',
  headlineTop: 'SCULPTING COMFORT',
  headlineBottom: 'WITH EVERY CURVE',
  ctaLabel: 'EXPLORE COLLECTION',
  scrollHintLabel: 'Scroll down to explore',
  showCustomCursor: true,
  glassEffect: true,
  rippleGlow: true,
  theme: 'auto',
};

export function Demo(props: Partial<EditorialColumnShowcaseProps>) {
  const merged = { ...settings, ...props };
  const resolvedTheme =
    merged.theme === 'light' || merged.theme === 'dark' || merged.theme === 'auto'
      ? merged.theme
      : 'auto';

  return (
    <div className="w-full max-w-6xl mx-auto">
      <EditorialColumnShowcase
        brandName={String(merged.brandName)}
        taglineTop={String(merged.taglineTop)}
        taglineBottom={String(merged.taglineBottom)}
        headlineTop={String(merged.headlineTop)}
        headlineBottom={String(merged.headlineBottom)}
        ctaLabel={String(merged.ctaLabel)}
        scrollHintLabel={String(merged.scrollHintLabel)}
        showCustomCursor={Boolean(merged.showCustomCursor)}
        glassEffect={Boolean(merged.glassEffect)}
        rippleGlow={Boolean(merged.rippleGlow)}
        theme={resolvedTheme}
        className="rounded-sm border border-zinc-200 dark:border-zinc-800"
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
