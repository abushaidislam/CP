'use client';

import * as React from 'react';
import WorkflowFrameworkCards, {
  type WorkflowCardRadius,
  type WorkflowThemeMode,
} from '@/components/ui/component';

const settings = {
  theme: 'auto',
  cardRadius: 'lg',
  animatePulses: true,
  showConnectorGrid: true,
};

function resolveTheme(value: unknown): WorkflowThemeMode {
  return value === 'light' || value === 'dark' || value === 'auto'
    ? value
    : 'auto';
}

function resolveRadius(value: unknown): WorkflowCardRadius {
  return value === 'md' || value === 'lg' || value === 'xl' ? value : 'lg';
}

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <WorkflowFrameworkCards
        theme={resolveTheme(merged.theme)}
        cardRadius={resolveRadius(merged.cardRadius)}
        animatePulses={Boolean(merged.animatePulses)}
        showConnectorGrid={Boolean(merged.showConnectorGrid)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;