'use client';

import * as React from 'react';
import {
  ShadcnTaskCard,
  type ShadcnChecklistTask,
  type ShadcnTaskMember,
  type ShadcnTaskStatus,
} from '@/components/ui/component';

const DEMO_MEMBERS: ShadcnTaskMember[] = [
  { id: 'mara', name: 'Mara', initial: 'M', role: 'Design' },
  { id: 'jonas', name: 'Jonas', initial: 'J', role: 'Engineering' },
  { id: 'priya', name: 'Priya', initial: 'P', role: 'Product' },
];

const DEMO_TASKS: ShadcnChecklistTask[] = [
  { id: 'welcome', title: 'Welcome screen', done: true, assigneeId: 'mara' },
  { id: 'workspace', title: 'Workspace setup', done: true, assigneeId: 'jonas' },
  { id: 'invite', title: 'Invite teammates', done: true, assigneeId: 'mara' },
  { id: 'checklist', title: 'First-run checklist', done: false, assigneeId: 'priya' },
  { id: 'emails', title: 'Lifecycle emails', done: false, assigneeId: 'jonas' },
];

const settings = {
  title: 'Onboarding flow',
  dueDate: 'Due Oct 24',
  initialStatus: 'in_progress',
  defaultExpanded: true,
  openLabel: 'Open',
};

const VALID_STATUSES: ShadcnTaskStatus[] = [
  'todo',
  'in_progress',
  'in_review',
  'done',
];

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };
  const [openedNotice, setOpenedNotice] = React.useState(false);

  const safeStatus: ShadcnTaskStatus = VALID_STATUSES.includes(
    merged.initialStatus as ShadcnTaskStatus
  )
    ? (merged.initialStatus as ShadcnTaskStatus)
    : 'in_progress';

  React.useEffect(() => {
    if (!openedNotice) return;
    const timer = window.setTimeout(() => setOpenedNotice(false), 1800);
    return () => window.clearTimeout(timer);
  }, [openedNotice]);

  return (
    <div className="flex min-h-[420px] w-full flex-col items-center justify-center gap-3 p-6">
      <ShadcnTaskCard
        key={`${safeStatus}-${String(merged.defaultExpanded)}`}
        title={merged.title}
        dueDate={merged.dueDate}
        defaultStatus={safeStatus}
        defaultTasks={DEMO_TASKS}
        members={DEMO_MEMBERS}
        defaultExpanded={Boolean(merged.defaultExpanded)}
        openLabel={openedNotice ? 'Opened' : merged.openLabel}
        onOpen={() => setOpenedNotice(true)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
