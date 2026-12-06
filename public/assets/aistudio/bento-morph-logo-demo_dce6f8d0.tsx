'use client';

import * as React from 'react';
import {
  BentoMorphLogo,
  type BentoMorphLogoTheme,
  type BentoMorphLogoTrigger,
} from '@/components/ui/component';

const settings = {
  trigger: 'hover',
  size: 112,
  speed: 1,
  theme: 'auto',
  showFrame: false,
  brandName: '',
};

const VALID_TRIGGERS: ReadonlyArray<BentoMorphLogoTrigger> = [
  'hover',
  'loop',
  'pulse',
];

const VALID_THEMES: ReadonlyArray<BentoMorphLogoTheme> = [
  'auto',
  'light',
  'dark',
];

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };

  const trigger: BentoMorphLogoTrigger = VALID_TRIGGERS.includes(
    merged.trigger as BentoMorphLogoTrigger
  )
    ? (merged.trigger as BentoMorphLogoTrigger)
    : 'hover';

  const theme: BentoMorphLogoTheme = VALID_THEMES.includes(
    merged.theme as BentoMorphLogoTheme
  )
    ? (merged.theme as BentoMorphLogoTheme)
    : 'auto';

  return (
    <div className="flex min-h-[260px] w-full items-center justify-center p-8">
      <BentoMorphLogo
        trigger={trigger}
        size={merged.size}
        speed={merged.speed}
        theme={theme}
        showFrame={merged.showFrame}
        brandName={merged.brandName}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
