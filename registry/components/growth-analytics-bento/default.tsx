'use client';

import React from 'react';
import {
  GrowthAnalyticsBento,
  type GrowthBentoAccent,
  type GrowthBentoTheme,
} from '@/components/ui/component';

const settings = {
  theme: 'auto',
  accent: 'violet',
  interactive: true,
  showShadow: true,
};

const VALID_THEMES = ['auto', 'light', 'dark'];
const VALID_ACCENTS = ['violet', 'indigo', 'blue', 'emerald'];

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };

  const theme: GrowthBentoTheme = VALID_THEMES.includes(merged.theme)
    ? (merged.theme as GrowthBentoTheme)
    : 'auto';

  const accent: GrowthBentoAccent = VALID_ACCENTS.includes(merged.accent)
    ? (merged.accent as GrowthBentoAccent)
    : 'violet';

  return (
    <div className="w-full p-4 sm:p-6">
      <GrowthAnalyticsBento
        theme={theme}
        accent={accent}
        interactive={Boolean(merged.interactive)}
        showShadow={Boolean(merged.showShadow)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;