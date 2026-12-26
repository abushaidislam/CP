'use client';

import * as React from 'react';
import { TearableBoardingPass } from '@/components/ui/component';

const settings = {
  tearThreshold: 64,
  autoResetDelay: 900,
  enableSound: true,
  disabled: false,
};

export function Demo(props: Partial<typeof settings> = {}) {
  const merged = { ...settings, ...props };
  const tearThreshold =
    typeof merged.tearThreshold === 'number' && Number.isFinite(merged.tearThreshold)
      ? Math.max(24, Math.min(160, merged.tearThreshold))
      : settings.tearThreshold;
  const autoResetDelay =
    typeof merged.autoResetDelay === 'number' && Number.isFinite(merged.autoResetDelay)
      ? Math.max(0, Math.min(5000, merged.autoResetDelay))
      : settings.autoResetDelay;

  return (
    <div className="flex min-h-[340px] w-full items-center justify-center p-8">
      <TearableBoardingPass
        tearThreshold={tearThreshold}
        autoResetDelay={autoResetDelay}
        enableSound={Boolean(merged.enableSound)}
        disabled={Boolean(merged.disabled)}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;