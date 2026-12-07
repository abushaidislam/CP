'use client';

import * as React from 'react';
import {
  KineticDotMascot,
  type KineticDotMascotProps,
  type LoadingStatus,
  type LoadingVariant,
  type MascotTheme,
} from '@/components/ui/component';

const settings = {
  status: 'auto',
  variant: 'card',
  size: 160,
  speed: 1,
  loop: true,
  playing: true,
  showStatus: true,
  showProgress: true,
  dotRadius: 7.75,
  theme: 'auto',
};

const VALID_STATUSES: readonly LoadingStatus[] = [
  'auto',
  'loading',
  'ready',
  'greeting',
  'preparing',
  'success',
];
const VALID_VARIANTS: readonly LoadingVariant[] = ['card', 'inline', 'overlay'];
const VALID_THEMES: readonly MascotTheme[] = ['auto', 'light', 'dark'];

export function Demo(props: Partial<KineticDotMascotProps>) {
  const merged = { ...settings, ...props };
  const status: LoadingStatus = VALID_STATUSES.includes(merged.status as LoadingStatus)
    ? (merged.status as LoadingStatus)
    : 'auto';
  const variant: LoadingVariant = VALID_VARIANTS.includes(merged.variant as LoadingVariant)
    ? (merged.variant as LoadingVariant)
    : 'card';
  const theme: MascotTheme = VALID_THEMES.includes(merged.theme as MascotTheme)
    ? (merged.theme as MascotTheme)
    : 'auto';

  return (
    <div className="flex min-h-[480px] w-full items-center justify-center p-6">
      <KineticDotMascot
        status={status}
        variant={variant}
        size={Number(merged.size)}
        speed={Number(merged.speed)}
        loop={Boolean(merged.loop)}
        playing={Boolean(merged.playing)}
        showStatus={Boolean(merged.showStatus)}
        showProgress={Boolean(merged.showProgress)}
        dotRadius={Number(merged.dotRadius)}
        theme={theme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
