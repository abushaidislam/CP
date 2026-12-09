'use client';

import * as React from 'react';
import { OnboardingTaskCard, type TaskStatus } from '@/components/ui/component';

const settings = {
  title: 'Onboarding flow',
  dueDate: 'Due Oct 24',
  initialStatus: 'in_progress',
  defaultExpanded: true,
  openLabel: 'Open',
  theme: 'auto',
};

const VALID_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'in_review', 'done'];
const VALID_THEMES = ['auto', 'light', 'dark'] as const;

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };

  const safeStatus: TaskStatus = VALID_STATUSES.includes(merged.initialStatus as TaskStatus)
    ? (merged.initialStatus as TaskStatus)
    : 'in_progress';

  const safeTheme = VALID_THEMES.includes(merged.theme as (typeof VALID_THEMES)[number])
    ? (merged.theme as 'auto' | 'light' | 'dark')
    : 'auto';

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-6">
      <OnboardingTaskCard
        key={`${safeStatus}-${String(merged.defaultExpanded)}`}
        title={merged.title}
        dueDate={merged.dueDate}
        defaultStatus={safeStatus}
        defaultExpanded={Boolean(merged.defaultExpanded)}
        openLabel={merged.openLabel}
        theme={safeTheme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;