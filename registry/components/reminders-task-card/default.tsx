'use client';

import * as React from 'react';
import {
  RemindersTaskCard,
  type RemindersAccentPreset,
  type RemindersTheme,
} from '@/components/ui/component';

const settings = {
  theme: 'auto',
  accentPreset: 'amber',
  allowAdd: true,
  allowReorder: true,
  soundEnabled: false,
};

const VALID_THEMES: readonly RemindersTheme[] = ['auto', 'light', 'dark'];
const VALID_ACCENTS: readonly RemindersAccentPreset[] = [
  'amber',
  'rose',
  'sage',
  'cobalt',
];

export interface RemindersTaskCardDemoProps {
  theme?: string;
  accentPreset?: string;
  allowAdd?: boolean;
  allowReorder?: boolean;
  soundEnabled?: boolean;
}

export function Demo(props: RemindersTaskCardDemoProps) {
  const merged = { ...settings, ...props };

  const safeTheme: RemindersTheme = VALID_THEMES.includes(
    merged.theme as RemindersTheme
  )
    ? (merged.theme as RemindersTheme)
    : 'auto';

  const safeAccent: RemindersAccentPreset = VALID_ACCENTS.includes(
    merged.accentPreset as RemindersAccentPreset
  )
    ? (merged.accentPreset as RemindersAccentPreset)
    : 'amber';

  return (
    <div className="flex min-h-[460px] w-full items-center justify-center p-6">
      <RemindersTaskCard
        theme={safeTheme}
        accentPreset={safeAccent}
        allowAdd={Boolean(merged.allowAdd)}
        allowReorder={Boolean(merged.allowReorder)}
        soundEnabled={Boolean(merged.soundEnabled)}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;
