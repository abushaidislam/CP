'use client';

import React from 'react';
import { BrandValueCards } from '@/components/ui/component';

const settings = {
  headingMuted: 'Why Brands Keep',
  headingPrimary: 'Coming Back.',
  theme: 'auto',
  interactive: true,
};

type DemoProps = Partial<typeof settings>;

export default function Demo(props: DemoProps) {
  const merged = { ...settings, ...props };
  const resolvedTheme =
    merged.theme === 'light' || merged.theme === 'dark' || merged.theme === 'auto'
      ? merged.theme
      : 'auto';

  return (
    <div className="flex w-full items-center justify-center">
      <BrandValueCards
        headingMuted={String(merged.headingMuted ?? settings.headingMuted)}
        headingPrimary={String(merged.headingPrimary ?? settings.headingPrimary)}
        theme={resolvedTheme}
        interactive={Boolean(merged.interactive)}
      />
    </div>
  );
}

export { Demo };
export const demo = Demo;