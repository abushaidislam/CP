'use client';

import React from 'react';
import {
  FrostedPayWallet,
  type FrostedPayWalletAccent,
  type FrostedPayWalletSize,
  type FrostedPayWalletTheme,
} from '@/components/ui/component';

const settings = {
  label: 'PAY',
  cardLastFour: '4829',
  accentColor: 'cobalt',
  size: 'md',
  theme: 'auto',
  interactive: true,
};

const VALID_ACCENTS: ReadonlyArray<FrostedPayWalletAccent> = [
  'cobalt',
  'indigo',
  'emerald',
  'violet',
  'obsidian',
];

const VALID_SIZES: ReadonlyArray<FrostedPayWalletSize> = ['sm', 'md', 'lg'];

const VALID_THEMES: ReadonlyArray<FrostedPayWalletTheme> = [
  'auto',
  'light',
  'dark',
];

export interface DemoProps {
  label?: string;
  cardLastFour?: string;
  accentColor?: string;
  size?: string;
  theme?: string;
  interactive?: boolean;
}

export function Demo(props: DemoProps) {
  const merged = { ...settings, ...props };

  const safeAccent: FrostedPayWalletAccent = VALID_ACCENTS.includes(
    merged.accentColor as FrostedPayWalletAccent
  )
    ? (merged.accentColor as FrostedPayWalletAccent)
    : 'cobalt';

  const safeSize: FrostedPayWalletSize = VALID_SIZES.includes(
    merged.size as FrostedPayWalletSize
  )
    ? (merged.size as FrostedPayWalletSize)
    : 'md';

  const safeTheme: FrostedPayWalletTheme = VALID_THEMES.includes(
    merged.theme as FrostedPayWalletTheme
  )
    ? (merged.theme as FrostedPayWalletTheme)
    : 'auto';

  return (
    <div className="flex min-h-[340px] w-full items-center justify-center p-8">
      <FrostedPayWallet
        label={merged.label}
        cardLastFour={merged.cardLastFour}
        accentColor={safeAccent}
        size={safeSize}
        theme={safeTheme}
        interactive={merged.interactive}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;