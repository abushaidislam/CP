'use client';

import React from 'react';
import {
  DotMatrixEditorialTriptych,
  type DotMatrixEditorialTriptychProps,
  type TriptychTheme,
} from '@/components/ui/component';

const settings = {
  indexCode: '04',
  brandCode: 'N/04',
  versionCode: 'V01',
  startLabel: 'START',
  brandName: 'Nuvora',
  accentColor: '#FA4616',
  animated: true,
  theme: 'auto',
};

const VALID_THEMES: TriptychTheme[] = ['auto', 'light', 'dark'];

export function Demo(props: Partial<DotMatrixEditorialTriptychProps>) {
  const merged = { ...settings, ...props };
  const resolvedTheme: TriptychTheme = VALID_THEMES.includes(
    merged.theme as TriptychTheme
  )
    ? (merged.theme as TriptychTheme)
    : 'auto';

  return (
    <div className="flex w-full items-center justify-center p-4 sm:p-8">
      <DotMatrixEditorialTriptych
        indexCode={merged.indexCode}
        brandCode={merged.brandCode}
        versionCode={merged.versionCode}
        startLabel={merged.startLabel}
        brandName={merged.brandName}
        accentColor={merged.accentColor}
        animated={Boolean(merged.animated)}
        theme={resolvedTheme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;