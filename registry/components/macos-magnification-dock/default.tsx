'use client';

import * as React from 'react';
import { MacosMagnificationDock } from '@/components/ui/component';

const settings = {
  showPreviewWindow: true,
  magnification: 1.56,
  magnificationDistance: 145,
  baseItemSize: 54,
  showTooltips: true,
  showRunningIndicators: true,
  bounceOnClick: true,
  theme: 'auto',
};

type DemoProps = Partial<typeof settings>;

export function Demo(props: DemoProps) {
  const merged = { ...settings, ...props };
  const resolvedTheme =
    merged.theme === 'light' || merged.theme === 'dark'
      ? merged.theme
      : 'auto';

  return (
    <div className="flex min-h-[460px] w-full items-center justify-center p-4">
      <MacosMagnificationDock
        showPreviewWindow={Boolean(merged.showPreviewWindow)}
        magnification={Number(merged.magnification)}
        magnificationDistance={Number(merged.magnificationDistance)}
        baseItemSize={Number(merged.baseItemSize)}
        showTooltips={Boolean(merged.showTooltips)}
        showRunningIndicators={Boolean(merged.showRunningIndicators)}
        bounceOnClick={Boolean(merged.bounceOnClick)}
        theme={resolvedTheme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
