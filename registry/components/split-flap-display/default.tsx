import React from 'react';
import { SplitFlapDisplay } from '@/components/ui/component';
import type { SplitFlapDisplayProps, SplitFlapMode, SplitFlapSize } from '@/components/ui/component';

const settings = {
  defaultValue: '37',
  digits: 2,
  mode: 'counter',
  size: 'md',
  autoPlay: false,
  intervalMs: 1200,
  flipDurationMs: 520,
  showHousing: true,
  showSideFlaps: true,
  interactive: true,
};

const VALID_MODES: SplitFlapMode[] = ['counter', 'clock', 'countdown', 'static'];
const VALID_SIZES: SplitFlapSize[] = ['sm', 'md', 'lg'];

export function Demo(props: Partial<SplitFlapDisplayProps> = {}) {
  const merged = { ...settings, ...props };
  const mode: SplitFlapMode = VALID_MODES.includes(merged.mode as SplitFlapMode)
    ? (merged.mode as SplitFlapMode)
    : 'counter';
  const size: SplitFlapSize = VALID_SIZES.includes(merged.size as SplitFlapSize)
    ? (merged.size as SplitFlapSize)
    : 'md';

  return (
    <div className="flex min-h-[360px] w-full items-center justify-center p-4">
      <SplitFlapDisplay
        defaultValue={String(merged.defaultValue ?? '37')}
        digits={Number(merged.digits ?? 2)}
        mode={mode}
        size={size}
        autoPlay={Boolean(merged.autoPlay)}
        intervalMs={Number(merged.intervalMs ?? 1200)}
        flipDurationMs={Number(merged.flipDurationMs ?? 520)}
        showHousing={Boolean(merged.showHousing)}
        showSideFlaps={Boolean(merged.showSideFlaps)}
        interactive={Boolean(merged.interactive)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;