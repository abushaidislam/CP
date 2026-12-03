'use client';

import * as React from 'react';
import {
  BentoMorphLogo,
  type BentoMorphLogoTheme,
  type BentoMorphLogoVariant,
} from '@/components/ui/component';

const settings = {
  variant: 'morph',
  size: 112,
  speed: 1,
  theme: 'auto',
  showFrame: false,
  paused: false,
  interactive: true,
};

const VALID_VARIANTS: ReadonlyArray<BentoMorphLogoVariant> = [
  'morph',
  'pulse',
  'assemble',
  'interactive',
];

const VALID_THEMES: ReadonlyArray<BentoMorphLogoTheme> = ['auto', 'light', 'dark'];

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };

  const variant: BentoMorphLogoVariant = VALID_VARIANTS.includes(
    merged.variant as BentoMorphLogoVariant
  )
    ? (merged.variant as BentoMorphLogoVariant)
    : 'morph';

  const theme: BentoMorphLogoTheme = VALID_THEMES.includes(
    merged.theme as BentoMorphLogoTheme
  )
    ? (merged.theme as BentoMorphLogoTheme)
    : 'auto';

  return (
    <div className="flex min-h-[260px] w-full items-center justify-center p-8">
      <BentoMorphLogo
        variant={variant}
        size={merged.size}
        speed={merged.speed}
        theme={theme}
        showFrame={merged.showFrame}
        paused={merged.paused}
        interactive={merged.interactive}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;