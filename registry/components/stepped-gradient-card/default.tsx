'use client';

import React from 'react';
import {
  SteppedGradientSection,
  type SteppedGradientSectionProps,
} from '@/components/ui/component';

const settings = {
  eyebrow: 'Gradients',
  heading: 'Expert Shorts',
  autoPlay: true,
  speed: 1,
  bands: 10,
  showEmblem: true,
  showControls: true,
  theme: 'auto',
};

export function Demo(props: Partial<SteppedGradientSectionProps>) {
  const merged = { ...settings, ...props };
  const safeTheme =
    merged.theme === 'light' || merged.theme === 'dark' || merged.theme === 'auto'
      ? merged.theme
      : 'auto';

  return (
    <div className="w-full py-2 px-1 sm:px-2">
      <SteppedGradientSection
        eyebrow={String(merged.eyebrow)}
        heading={String(merged.heading)}
        autoPlay={Boolean(merged.autoPlay)}
        speed={Number(merged.speed)}
        bands={Number(merged.bands)}
        showEmblem={Boolean(merged.showEmblem)}
        showControls={Boolean(merged.showControls)}
        theme={safeTheme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
