import React from 'react';
import { FlipClock } from '@/components/ui/component';
import type { FlipClockMode, FlipClockProps, FlipClockSize, FlipClockTheme } from '@/components/ui/component';

const settings = {
  mode: 'clock',
  defaultTime: '23:28:59',
  use24Hour: false,
  showSeconds: true,
  size: 'md',
  theme: 'dark',
  flipDurationMs: 540,
  paused: false,
  interactive: true,
};

const VALID_MODES: FlipClockMode[] = ['clock', 'countdown', 'static'];
const VALID_SIZES: FlipClockSize[] = ['sm', 'md', 'lg'];
const VALID_THEMES: FlipClockTheme[] = ['dark', 'light', 'auto'];

export function Demo(props: Partial<FlipClockProps> = {}) {
  const merged = { ...settings, ...props };
  const mode: FlipClockMode = VALID_MODES.includes(merged.mode as FlipClockMode)
    ? (merged.mode as FlipClockMode)
    : 'clock';
  const size: FlipClockSize = VALID_SIZES.includes(merged.size as FlipClockSize)
    ? (merged.size as FlipClockSize)
    : 'md';
  const theme: FlipClockTheme = VALID_THEMES.includes(merged.theme as FlipClockTheme)
    ? (merged.theme as FlipClockTheme)
    : 'dark';

  return (
    <div className="flex min-h-[340px] w-full items-center justify-center p-4">
      <FlipClock
        mode={mode}
        defaultTime={String(merged.defaultTime ?? '23:28:59')}
        use24Hour={Boolean(merged.use24Hour)}
        showSeconds={Boolean(merged.showSeconds)}
        size={size}
        theme={theme}
        flipDurationMs={Number(merged.flipDurationMs ?? 540)}
        paused={Boolean(merged.paused)}
        interactive={Boolean(merged.interactive)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
