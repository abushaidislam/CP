'use client';

import React from 'react';
import {
  SteppedGradientCard,
  type SteppedGradientCardProps,
} from '@/components/ui/component';

const settings = {
  brand: 'Nuvora',
  title: 'Expert Shorts',
  authorName: 'Soren Lindqvist',
  authorRole: 'CTO, Nuvora',
  autoPlay: true,
  speed: 1,
  bands: 10,
  showEmblem: true,
  theme: 'auto',
};

export function Demo(props: Partial<SteppedGradientCardProps>) {
  const merged = { ...settings, ...props };
  const safeTheme =
    merged.theme === 'light' || merged.theme === 'dark' || merged.theme === 'auto'
      ? merged.theme
      : 'auto';

  return (
    <div className="flex min-h-[460px] w-full items-center justify-center p-4 sm:p-8">
      <SteppedGradientCard
        brand={String(merged.brand)}
        title={String(merged.title)}
        authorName={String(merged.authorName)}
        authorRole={String(merged.authorRole)}
        autoPlay={Boolean(merged.autoPlay)}
        speed={Number(merged.speed)}
        bands={Number(merged.bands)}
        showEmblem={Boolean(merged.showEmblem)}
        theme={safeTheme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;