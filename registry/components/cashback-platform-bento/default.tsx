'use client';

import * as React from 'react';
import CashbackPlatformBento, {
  type CashbackThemeMode,
  type CashbackAccentPreset,
} from '@/components/ui/component';

const settings = {
  theme: 'auto',
  accentPreset: 'cobalt',
  showIndices: true,
  interactive: true,
};

function isThemeMode(value: unknown): value is CashbackThemeMode {
  return value === 'auto' || value === 'light' || value === 'dark';
}

function isAccentPreset(value: unknown): value is CashbackAccentPreset {
  return value === 'cobalt' || value === 'indigo' || value === 'emerald';
}

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };
  const theme: CashbackThemeMode = isThemeMode(merged.theme)
    ? merged.theme
    : 'auto';
  const accentPreset: CashbackAccentPreset = isAccentPreset(merged.accentPreset)
    ? merged.accentPreset
    : 'cobalt';

  return (
    <div className="w-full p-4 sm:p-6">
      <CashbackPlatformBento
        theme={theme}
        accentPreset={accentPreset}
        showIndices={Boolean(merged.showIndices)}
        interactive={Boolean(merged.interactive)}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;