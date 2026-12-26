'use client';

import * as React from 'react';
import {
  WorkflowFrameworkCards,
  type WorkflowCardRadius,
  type WorkflowThemeMode,
} from '@/components/ui/component';
import { cn } from '@/lib/utils';

const settings = {
  frameworkTitle: 'Designer Framework',
  frameworkDescription:
    'Optimize your work with all the best resources available to assist designers on the go.',
  exportTitle: 'Easy export',
  exportDescription:
    'Easily streamline all your existing and new data from popular applications instantly without any added hidden fee.',
  theme: 'auto' as WorkflowThemeMode,
  cardRadius: 'lg' as WorkflowCardRadius,
  animatePulses: true,
  showConnectorGrid: true,
};

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };
  const [lastSelected, setLastSelected] = React.useState<string | null>(null);

  const stageThemeClass =
    s.theme === 'light'
      ? 'bg-zinc-50 text-zinc-900'
      : s.theme === 'dark'
        ? 'bg-zinc-950 text-zinc-50'
        : 'bg-background text-foreground';

  return (
    <div
      className={cn(
        'flex min-h-[600px] w-full flex-col items-center justify-center p-6 transition-colors duration-200 sm:p-10',
        stageThemeClass
      )}
    >
      <div className="w-full max-w-5xl space-y-4">
        <WorkflowFrameworkCards
          frameworkTitle={s.frameworkTitle}
          frameworkDescription={s.frameworkDescription}
          exportTitle={s.exportTitle}
          exportDescription={s.exportDescription}
          theme={s.theme}
          cardRadius={s.cardRadius}
          animatePulses={s.animatePulses}
          showConnectorGrid={s.showConnectorGrid}
          onSelectTool={(id) => setLastSelected(`Tool: ${id}`)}
          onSelectSource={(id) => setLastSelected(`Source: ${id}`)}
        />

        <div className="flex h-6 items-center justify-end text-xs text-muted-foreground">
          {lastSelected ? (
            <span>Last interaction — {lastSelected}</span>
          ) : (
            <span>Click any tool tile, source pill, or hub to trigger signal pulses.</span>
          )}
        </div>
      </div>
    </div>
  );
}