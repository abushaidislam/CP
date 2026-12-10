'use client';

import * as React from 'react';
import { FlightPathToc } from '@/components/ui/component';

const settings = {
  title: 'On This Page',
  showHeader: true,
  showContrail: true,
  rotateAlongPath: false,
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
    <div className="flex min-h-[420px] w-full items-center justify-center p-6">
      <FlightPathToc
        title={String(merged.title)}
        showHeader={Boolean(merged.showHeader)}
        showContrail={Boolean(merged.showContrail)}
        rotateAlongPath={Boolean(merged.rotateAlongPath)}
        theme={resolvedTheme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;