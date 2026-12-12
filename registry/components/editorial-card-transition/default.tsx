'use client';

import React from 'react';
import { EditorialCardTransition } from '@/components/ui/component';
import type { EditorialCardTransitionProps } from '@/components/ui/component';

const settings = {
  brandLabel: 'MORNING, MOSTLY',
  headlinePrimary: 'Five small rituals',
  headlineAccent: 'before',
  headlineSecondary: 'nine a.m.',
  transitionDuration: 0.62,
  showPaperGrain: true,
  theme: 'auto',
};

const VALID_THEMES = ['auto', 'light', 'dark'] as const;

export function Demo(props: Partial<EditorialCardTransitionProps> = {}) {
  const merged = { ...settings, ...props };
  const resolvedTheme = VALID_THEMES.includes(merged.theme as (typeof VALID_THEMES)[number])
    ? (merged.theme as 'auto' | 'light' | 'dark')
    : 'auto';

  return (
    <div className="w-full">
      <EditorialCardTransition
        brandLabel={merged.brandLabel}
        headlinePrimary={merged.headlinePrimary}
        headlineAccent={merged.headlineAccent}
        headlineSecondary={merged.headlineSecondary}
        transitionDuration={Number(merged.transitionDuration) || 0.62}
        showPaperGrain={Boolean(merged.showPaperGrain)}
        theme={resolvedTheme}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;