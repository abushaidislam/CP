'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';

export type MemberTone = 'emerald' | 'violet' | 'blue' | 'amber' | 'rose';

export interface TaskMember {
  id: string;
  name: string;
  initial: string;
  tone: MemberTone;
}

export interface ChecklistTask {
  id: string;
  title: string;
  done: boolean;
  assigneeId: string;
}

export interface OnboardingTaskCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Card heading title */
  title?: string;
  /** Due date label shown beside the status pill */
  dueDate?: string;
  /** Controlled workflow status */
  status?: TaskStatus;
  /** Uncontrolled initial workflow status */
  defaultStatus?: TaskStatus;
  /** Fired when user selects a status from the inline picker */
  onStatusChange?: (status: TaskStatus) => void;
  /** Controlled checklist tasks */
  tasks?: ChecklistTask[];
  /** Uncontrolled initial checklist tasks */
  defaultTasks?: ChecklistTask[];
  /** Fired whenever a checklist item is toggled */
  onTasksChange?: (tasks: ChecklistTask[]) => void;
  /** Team members shown in the header avatar stack and row badges */
  members?: TaskMember[];
  /** Controlled expanded state */
  expanded?: boolean;
  /** Uncontrolled initial expanded state */
  defaultExpanded?: boolean;
  /** Fired when expanded state toggles */
  onExpandedChange?: (expanded: boolean) => void;
  /** Footer action label */
  openLabel?: string;
  /** Optional URL for the footer Open action (renders an anchor when provided) */
  openHref?: string;
  /** Fired when clicking the footer Open button */
  onOpen?: () => void;
  /** Color theme override; defaults to 'auto' to follow app dark/light mode */
  theme?: 'auto' | 'light' | 'dark';
}

export const DEFAULT_MEMBERS: TaskMember[] = [
  { id: 'mara', name: 'Mara', initial: 'M', tone: 'emerald' },
  { id: 'jonas', name: 'Jonas', initial: 'J', tone: 'violet' },
  { id: 'priya', name: 'Priya', initial: 'P', tone: 'blue' },
];

export const DEFAULT_TASKS: ChecklistTask[] = [
  { id: 'welcome', title: 'Welcome screen', done: true, assigneeId: 'mara' },
  { id: 'workspace', title: 'Workspace setup', done: true, assigneeId: 'jonas' },
  { id: 'invite', title: 'Invite teammates', done: true, assigneeId: 'mara' },
  { id: 'checklist', title: 'First-run checklist', done: false, assigneeId: 'priya' },
  { id: 'emails', title: 'Lifecycle emails', done: false, assigneeId: 'jonas' },
];

interface StatusConfig {
  id: TaskStatus;
  label: string;
}

const STATUS_OPTIONS: StatusConfig[] = [
  { id: 'todo', label: 'To do' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'in_review', label: 'In review' },
  { id: 'done', label: 'Done' },
];

const SCOPED_STYLES = `
.otc-root {
  --otc-shell-bg: #ededed;
  --otc-shell-border: rgba(0, 0, 0, 0.04);
  --otc-shell-shadow: 0 2px 10px -2px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.04);
  --otc-card-bg: #ffffff;
  --otc-card-border: rgba(0, 0, 0, 0.06);
  --otc-card-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  --otc-divider: #f0f0f2;
  --otc-ink: #18181b;
  --otc-ink-secondary: #27272a;
  --otc-muted: #8a8a91;
  --otc-row-hover: #f4f4f6;
  --otc-ring-active: #18181b;
  --otc-ring-track: #d4d4d8;
  --otc-check-border: #c4c4ca;
  --otc-check-border-hover: #9f9fa8;
  --otc-check-bg: #18181b;
  --otc-check-fg: #ffffff;

  --otc-st-todo-bg: #f3ecfe;
  --otc-st-todo-fg: #6d3fd4;
  --otc-st-todo-bd: #cdb6fb;

  --otc-st-progress-bg: #fdf0dc;
  --otc-st-progress-fg: #9a5d17;
  --otc-st-progress-bd: #dfb06d;

  --otc-st-review-bg: #ebf1fe;
  --otc-st-review-fg: #345cc7;
  --otc-st-review-bd: #a9c0f8;

  --otc-st-done-bg: #e5f5ec;
  --otc-st-done-fg: #1d7348;
  --otc-st-done-bd: #8bd4ad;

  --otc-av-emerald-bg: #cff5d8;
  --otc-av-emerald-fg: #1b6b37;
  --otc-av-violet-bg: #dcd4fa;
  --otc-av-violet-fg: #4a359e;
  --otc-av-blue-bg: #d1defa;
  --otc-av-blue-fg: #2b4c9b;
  --otc-av-amber-bg: #fde7c2;
  --otc-av-amber-fg: #8c5210;
  --otc-av-rose-bg: #fad7e1;
  --otc-av-rose-fg: #9c2b50;
}

.dark .otc-root[data-otc-theme="auto"],
.otc-root[data-otc-theme="dark"] {
  --otc-shell-bg: #111013;
  --otc-shell-border: rgba(255, 255, 255, 0.06);
  --otc-shell-shadow: 0 10px 28px -8px rgba(0, 0, 0, 0.55), 0 1px 3px rgba(0, 0, 0, 0.35);
  --otc-card-bg: #18171b;
  --otc-card-border: rgba(255, 255, 255, 0.07);
  --otc-card-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  --otc-divider: rgba(255, 255, 255, 0.07);
  --otc-ink: #f4f4f5;
  --otc-ink-secondary: #d4d4d8;
  --otc-muted: #7e7d86;
  --otc-row-hover: #212026;
  --otc-ring-active: #f4f4f5;
  --otc-ring-track: #35343b;
  --otc-check-border: #494852;
  --otc-check-border-hover: #71707c;
  --otc-check-bg: #f4f4f5;
  --otc-check-fg: #141417;

  --otc-st-todo-bg: #241d36;
  --otc-st-todo-fg: #a98bfa;
  --otc-st-todo-bd: #5e449e;

  --otc-st-progress-bg: #2f2317;
  --otc-st-progress-fg: #e2a44c;
  --otc-st-progress-bd: #7d5824;

  --otc-st-review-bg: #1c243a;
  --otc-st-review-fg: #7ea3f5;
  --otc-st-review-bd: #3c599e;

  --otc-st-done-bg: #182b22;
  --otc-st-done-fg: #5ec98b;
  --otc-st-done-bd: #2e6b4a;

  --otc-av-emerald-bg: #254d32;
  --otc-av-emerald-fg: #9ce6b3;
  --otc-av-violet-bg: #312954;
  --otc-av-violet-fg: #c0b4f8;
  --otc-av-blue-bg: #253454;
  --otc-av-blue-fg: #a5c0f8;
  --otc-av-amber-bg: #4d351a;
  --otc-av-amber-fg: #f5c984;
  --otc-av-rose-bg: #4d2232;
  --otc-av-rose-fg: #f4a4be;
}
`;

function StatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  switch (status) {
    case 'todo':
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={cn('h-3.5 w-3.5 shrink-0', className)}
        >
          <circle
            cx="8"
            cy="8"
            r="5.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2.3 2.1"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'in_progress':
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={cn('h-3.5 w-3.5 shrink-0', className)}
        >
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 2.5A5.5 5.5 0 0 1 8 13.5V2.5Z" fill="currentColor" />
        </svg>
      );
    case 'in_review':
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={cn('h-3.5 w-3.5 shrink-0', className)}
        >
          <path
            d="M1.75 8C2.95 5.5 5.25 4.25 8 4.25C10.75 4.25 13.05 5.5 14.25 8C13.05 10.5 10.75 11.75 8 11.75C5.25 11.75 2.95 10.5 1.75 8Z"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="8" r="1.75" fill="currentColor" />
        </svg>
      );
    case 'done':
      return (
        <svg
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={cn('h-3.5 w-3.5 shrink-0', className)}
        >
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M5.6 8.15L7.25 9.8L10.5 6.45"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

function getStatusVars(status: TaskStatus) {
  switch (status) {
    case 'todo':
      return {
        bg: 'var(--otc-st-todo-bg)',
        fg: 'var(--otc-st-todo-fg)',
        bd: 'var(--otc-st-todo-bd)',
      };
    case 'in_progress':
      return {
        bg: 'var(--otc-st-progress-bg)',
        fg: 'var(--otc-st-progress-fg)',
        bd: 'var(--otc-st-progress-bd)',
      };
    case 'in_review':
      return {
        bg: 'var(--otc-st-review-bg)',
        fg: 'var(--otc-st-review-fg)',
        bd: 'var(--otc-st-review-bd)',
      };
    case 'done':
      return {
        bg: 'var(--otc-st-done-bg)',
        fg: 'var(--otc-st-done-fg)',
        bd: 'var(--otc-st-done-bd)',
      };
  }
}

function getMemberVars(tone: MemberTone) {
  switch (tone) {
    case 'emerald':
      return { bg: 'var(--otc-av-emerald-bg)', fg: 'var(--otc-av-emerald-fg)' };
    case 'violet':
      return { bg: 'var(--otc-av-violet-bg)', fg: 'var(--otc-av-violet-fg)' };
    case 'blue':
      return { bg: 'var(--otc-av-blue-bg)', fg: 'var(--otc-av-blue-fg)' };
    case 'amber':
      return { bg: 'var(--otc-av-amber-bg)', fg: 'var(--otc-av-amber-fg)' };
    case 'rose':
      return { bg: 'var(--otc-av-rose-bg)', fg: 'var(--otc-av-rose-fg)' };
  }
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`;
}

interface SegmentedProgressRingProps {
  tasks: ChecklistTask[];
  activeMemberId: string | null;
  reducedMotion: boolean;
}

function SegmentedProgressRing({
  tasks,
  activeMemberId,
  reducedMotion,
}: SegmentedProgressRingProps) {
  const total = Math.max(tasks.length, 1);
  const completedCount = tasks.filter((t) => t.done).length;
  const cx = 18;
  const cy = 18;
  const r = 13.5;
  const slice = 360 / total;
  const gap = total === 1 ? 0 : Math.min(18, Math.max(10, slice * 0.24));

  return (
    <div
      className="relative flex h-9 w-9 shrink-0 items-center justify-center select-none"
      aria-label={`${completedCount} of ${tasks.length} tasks completed`}
    >
      <svg viewBox="0 0 36 36" className="h-9 w-9 overflow-visible" aria-hidden="true">
        {tasks.map((task, idx) => {
          const start = idx * slice + gap / 2;
          const end = (idx + 1) * slice - gap / 2;
          const d = describeArc(cx, cy, r, start, end);
          const matchesFilter = !activeMemberId || task.assigneeId === activeMemberId;
          const isLit = task.done && matchesFilter;
          const segOpacity = activeMemberId && !matchesFilter ? 0.35 : 1;

          return (
            <path
              key={task.id}
              d={d}
              fill="none"
              stroke={isLit ? 'var(--otc-ring-active)' : 'var(--otc-ring-track)'}
              strokeOpacity={segOpacity}
              strokeWidth="2.6"
              strokeLinecap="round"
              style={{
                transition: reducedMotion ? 'none' : 'stroke-opacity 180ms ease',
              }}
            />
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={completedCount}
            initial={reducedMotion ? { opacity: 1 } : { y: -7, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: 7, opacity: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }
            }
            className="text-[12.5px] font-semibold leading-none tabular-nums"
            style={{ color: 'var(--otc-ink)' }}
          >
            {completedCount}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

export const OnboardingTaskCard = React.forwardRef<HTMLDivElement, OnboardingTaskCardProps>(
  function OnboardingTaskCard(
    {
      title = 'Onboarding flow',
      dueDate = 'Due Oct 24',
      status: controlledStatus,
      defaultStatus = 'in_progress',
      onStatusChange,
      tasks: controlledTasks,
      defaultTasks = DEFAULT_TASKS,
      onTasksChange,
      members = DEFAULT_MEMBERS,
      expanded: controlledExpanded,
      defaultExpanded = true,
      onExpandedChange,
      openLabel = 'Open',
      openHref,
      onOpen,
      theme = 'auto',
      className,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = useReducedMotion() ?? false;
    const rawId = React.useId();
    const uid = rawId.replace(/:/g, '');

    const [uncontrolledExpanded, setUncontrolledExpanded] = React.useState(defaultExpanded);
    const isExpanded = controlledExpanded ?? uncontrolledExpanded;

    const [uncontrolledStatus, setUncontrolledStatus] = React.useState<TaskStatus>(defaultStatus);
    const currentStatus = controlledStatus ?? uncontrolledStatus;

    const [uncontrolledTasks, setUncontrolledTasks] = React.useState<ChecklistTask[]>(defaultTasks);
    const currentTasks = controlledTasks ?? uncontrolledTasks;

    const [isStatusPickerOpen, setIsStatusPickerOpen] = React.useState(false);
    const [hoveredTaskId, setHoveredTaskId] = React.useState<string | null>(null);
    const [hoveredMemberId, setHoveredMemberId] = React.useState<string | null>(null);
    const [pinnedMemberId, setPinnedMemberId] = React.useState<string | null>(null);

    const activeMemberId = hoveredMemberId ?? pinnedMemberId;

    const memberMap = React.useMemo(() => {
      const map = new Map<string, TaskMember>();
      for (const m of members) {
        map.set(m.id, m);
      }
      return map;
    }, [members]);

    const setExpanded = React.useCallback(
      (next: boolean) => {
        if (controlledExpanded === undefined) {
          setUncontrolledExpanded(next);
        }
        onExpandedChange?.(next);
        if (!next) {
          setIsStatusPickerOpen(false);
          setHoveredTaskId(null);
          setPinnedMemberId(null);
        }
      },
      [controlledExpanded, onExpandedChange]
    );

    const handleStatusSelect = React.useCallback(
      (next: TaskStatus) => {
        if (controlledStatus === undefined) {
          setUncontrolledStatus(next);
        }
        onStatusChange?.(next);
        setIsStatusPickerOpen(false);
      },
      [controlledStatus, onStatusChange]
    );

    const handleToggleTask = React.useCallback(
      (taskId: string) => {
        const nextTasks = currentTasks.map((t) =>
          t.id === taskId ? { ...t, done: !t.done } : t
        );
        if (controlledTasks === undefined) {
          setUncontrolledTasks(nextTasks);
        }
        onTasksChange?.(nextTasks);
      },
      [currentTasks, controlledTasks, onTasksChange]
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Escape') {
        if (isStatusPickerOpen) {
          setIsStatusPickerOpen(false);
        } else if (pinnedMemberId) {
          setPinnedMemberId(null);
        }
      }
    };

    const remainingCount = React.useMemo(
      () => currentTasks.filter((t) => !t.done).length,
      [currentTasks]
    );

    const currentStatusConfig =
      STATUS_OPTIONS.find((s) => s.id === currentStatus) ?? STATUS_OPTIONS[1];
    const currentStatusVars = getStatusVars(currentStatus);

    const footerState = React.useMemo(() => {
      if (activeMemberId) {
        const member = memberMap.get(activeMemberId);
        if (member) {
          const memberTasks = currentTasks.filter((t) => t.assigneeId === member.id);
          const doneByMember = memberTasks.filter((t) => t.done).length;
          return {
            key: `member-${member.id}-${doneByMember}-${memberTasks.length}`,
            kind: 'member' as const,
            primary: member.name,
            secondary: ` · ${doneByMember} of ${memberTasks.length} done`,
          };
        }
      }

      if (hoveredTaskId) {
        const task = currentTasks.find((t) => t.id === hoveredTaskId);
        if (task) {
          const member = memberMap.get(task.assigneeId);
          if (member) {
            return {
              key: `task-${task.id}-${task.done ? 'done' : 'assigned'}`,
              kind: 'task' as const,
              prefix: task.done ? 'Done by ' : 'Assigned to ',
              primary: member.name,
            };
          }
        }
      }

      if (remainingCount === 0 && currentTasks.length > 0) {
        return {
          key: 'all-done',
          kind: 'summary' as const,
          text: 'All done',
        };
      }

      return {
        key: `left-${remainingCount}`,
        kind: 'summary' as const,
        text: `${remainingCount} left`,
      };
    }, [activeMemberId, hoveredTaskId, currentTasks, memberMap, remainingCount]);

    const expandTransition = prefersReducedMotion
      ? { duration: 0 }
      : { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const };

    return (
      <div
        ref={ref}
        data-otc-theme={theme}
        onKeyDown={handleKeyDown}
        className={cn(
          'otc-root font-sans antialiased w-full max-w-[344px] rounded-[22px] p-[4px]',
          className
        )}
        style={{
          backgroundColor: 'var(--otc-shell-bg)',
          border: '1px solid var(--otc-shell-border)',
          boxShadow: 'var(--otc-shell-shadow)',
        }}
        {...rest}
      >
        <style>{SCOPED_STYLES}</style>

        {/* Elevated Inner Card */}
        <div
          className="overflow-hidden rounded-[18px]"
          style={{
            backgroundColor: 'var(--otc-card-bg)',
            border: '1px solid var(--otc-card-border)',
            boxShadow: 'var(--otc-card-shadow)',
          }}
        >
          {/* Header Row — clicking non-control header surface toggles expand/collapse */}
          <div
            onClick={() => setExpanded(!isExpanded)}
            className="flex items-center gap-3 px-4 py-3.5 cursor-pointer"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!isExpanded);
              }}
              aria-expanded={isExpanded}
              aria-controls={`otc-body-${uid}`}
              aria-label={isExpanded ? `Collapse ${title}` : `Expand ${title}`}
              className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <SegmentedProgressRing
                tasks={currentTasks}
                activeMemberId={activeMemberId}
                reducedMotion={prefersReducedMotion}
              />
            </button>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(!isExpanded);
                }}
                aria-expanded={isExpanded}
                aria-controls={`otc-body-${uid}`}
                className="block max-w-full truncate text-left text-[14.5px] font-semibold tracking-[-0.015em] leading-[1.3] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                style={{ color: 'var(--otc-ink)' }}
              >
                {title}
              </button>

              {/* Status pill + Due date row */}
              <div className="mt-1 flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  aria-expanded={isStatusPickerOpen}
                  aria-label={`Status: ${currentStatusConfig.label}. Click to change status.`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isExpanded) {
                      setExpanded(true);
                      setIsStatusPickerOpen(true);
                    } else {
                      setIsStatusPickerOpen((prev) => !prev);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-[6px] px-[7px] py-[2.5px] text-[12px] font-medium leading-[1.3] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    backgroundColor: currentStatusVars.bg,
                    color: currentStatusVars.fg,
                  }}
                >
                  <StatusIcon status={currentStatus} />
                  <span>{currentStatusConfig.label}</span>
                </button>

                <span
                  className="text-[12px] font-normal leading-none whitespace-nowrap"
                  style={{ color: 'var(--otc-muted)' }}
                >
                  {dueDate}
                </span>
              </div>
            </div>

            {/* Overlapping Avatar Stack */}
            <div
              className="flex items-center -space-x-1.5 shrink-0"
              role="group"
              aria-label="Filter tasks by team member"
              onMouseLeave={() => setHoveredMemberId(null)}
              onClick={(e) => e.stopPropagation()}
            >
              {members.map((member) => {
                const vars = getMemberVars(member.tone);
                const isActive = activeMemberId === member.id;
                const isDimmed = activeMemberId !== null && !isActive;

                return (
                  <motion.button
                    key={member.id}
                    type="button"
                    aria-label={`Filter by ${member.name}`}
                    aria-pressed={pinnedMemberId === member.id}
                    onMouseEnter={() => {
                      if (isExpanded) {
                        setHoveredMemberId(member.id);
                      }
                    }}
                    onFocus={() => {
                      if (isExpanded) {
                        setHoveredMemberId(member.id);
                      }
                    }}
                    onBlur={() => setHoveredMemberId(null)}
                    onClick={() => {
                      if (!isExpanded) {
                        setExpanded(true);
                      }
                      setPinnedMemberId((prev) => (prev === member.id ? null : member.id));
                    }}
                    animate={{
                      opacity: isDimmed ? 0.32 : 1,
                      scale: isActive ? 1.08 : 1,
                    }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 28 }
                    }
                    className={cn(
                      'relative flex h-[25px] w-[25px] items-center justify-center rounded-full text-[11px] font-semibold leading-none select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isActive ? 'z-20' : 'z-10'
                    )}
                    style={{
                      backgroundColor: vars.bg,
                      color: vars.fg,
                      boxShadow: '0 0 0 2px var(--otc-card-bg)',
                    }}
                  >
                    {member.initial}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Expandable Inline Status Picker Tray */}
          <AnimatePresence initial={false}>
            {isExpanded && isStatusPickerOpen && (
              <motion.div
                key="status-picker"
                initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={expandTransition}
                className="overflow-hidden"
              >
                <div
                  role="radiogroup"
                  aria-label="Select workflow status"
                  className="flex flex-wrap items-center gap-1.5 px-4 pb-3.5 pt-0.5"
                >
                  {STATUS_OPTIONS.map((option) => {
                    const vars = getStatusVars(option.id);
                    const isSelected = currentStatus === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleStatusSelect(option.id)}
                        className="inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-[5px] text-[12.5px] font-medium leading-none cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor: vars.bg,
                          color: vars.fg,
                          boxShadow: isSelected ? `inset 0 0 0 1px ${vars.bd}` : 'none',
                        }}
                      >
                        <StatusIcon status={option.id} />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expandable Checklist Body */}
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.div
                id={`otc-body-${uid}`}
                key="task-list"
                initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={expandTransition}
                className="overflow-hidden"
              >
                <div
                  className="mx-4 h-px"
                  style={{ backgroundColor: 'var(--otc-divider)' }}
                />

                <ul
                  className="flex flex-col gap-0.5 px-2 py-2.5"
                  role="list"
                  onMouseLeave={() => setHoveredTaskId(null)}
                >
                  {currentTasks.map((task) => {
                    const member = memberMap.get(task.assigneeId);
                    const memberVars = member ? getMemberVars(member.tone) : null;
                    const isHovered = hoveredTaskId === task.id;
                    const isDimmedByFilter =
                      activeMemberId !== null && task.assigneeId !== activeMemberId;

                    return (
                      <li key={task.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={task.done}
                          onMouseEnter={() => setHoveredTaskId(task.id)}
                          onFocus={() => setHoveredTaskId(task.id)}
                          onBlur={() => setHoveredTaskId(null)}
                          onClick={() => handleToggleTask(task.id)}
                          className="group flex w-full items-center gap-2.5 rounded-[10px] px-2 py-[7px] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          style={{
                            backgroundColor: isHovered ? 'var(--otc-row-hover)' : 'transparent',
                            opacity: isDimmedByFilter ? 0.3 : 1,
                            transition: prefersReducedMotion ? 'none' : 'opacity 180ms ease',
                          }}
                        >
                          {/* Circular Checkbox */}
                          <span className="relative flex h-[17px] w-[17px] shrink-0 items-center justify-center">
                            {task.done ? (
                              <motion.span
                                key="checked"
                                initial={prefersReducedMotion ? false : { scale: 0.72 }}
                                animate={{ scale: 1 }}
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 520, damping: 28 }
                                }
                                className="flex h-[17px] w-[17px] items-center justify-center rounded-full"
                                style={{
                                  backgroundColor: 'var(--otc-check-bg)',
                                  color: 'var(--otc-check-fg)',
                                }}
                              >
                                <svg
                                  viewBox="0 0 12 12"
                                  fill="none"
                                  aria-hidden="true"
                                  className="h-[10px] w-[10px]"
                                >
                                  <path
                                    d="M2.5 6.2L4.85 8.55L9.5 3.85"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </motion.span>
                            ) : (
                              <span
                                className="h-[17px] w-[17px] rounded-full"
                                style={{
                                  border: `1.5px solid ${
                                    isHovered
                                      ? 'var(--otc-check-border-hover)'
                                      : 'var(--otc-check-border)'
                                  }`,
                                }}
                              />
                            )}
                          </span>

                          {/* Task Label (muted when done, no strikethrough per reference) */}
                          <span
                            className="flex-1 truncate text-[13.5px] leading-[1.35]"
                            style={{
                              color: task.done ? 'var(--otc-muted)' : 'var(--otc-ink-secondary)',
                            }}
                          >
                            {task.title}
                          </span>

                          {/* Hover-revealed Assignee Mini Avatar */}
                          {member && memberVars && (
                            <motion.span
                              aria-hidden="true"
                              initial={false}
                              animate={{
                                opacity: isHovered ? 1 : 0,
                                x: isHovered ? 0 : 4,
                                scale: isHovered ? 1 : 0.9,
                              }}
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }
                              }
                              className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full text-[10px] font-semibold leading-none select-none"
                              style={{
                                backgroundColor: memberVars.bg,
                                color: memberVars.fg,
                              }}
                            >
                              {member.initial}
                            </motion.span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Recessed Contextual Footer Tray */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              key="footer-tray"
              initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={expandTransition}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px] leading-none">
                <div className="min-w-0 flex-1 overflow-hidden" aria-live="polite">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={footerState.key}
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.14, ease: 'easeOut' }
                      }
                      className="truncate tabular-nums"
                    >
                      {footerState.kind === 'member' && (
                        <>
                          <span className="font-medium" style={{ color: 'var(--otc-ink)' }}>
                            {footerState.primary}
                          </span>
                          <span style={{ color: 'var(--otc-muted)' }}>{footerState.secondary}</span>
                        </>
                      )}
                      {footerState.kind === 'task' && (
                        <>
                          <span style={{ color: 'var(--otc-muted)' }}>{footerState.prefix}</span>
                          <span className="font-medium" style={{ color: 'var(--otc-ink)' }}>
                            {footerState.primary}
                          </span>
                        </>
                      )}
                      {footerState.kind === 'summary' && (
                        <span style={{ color: 'var(--otc-muted)' }}>{footerState.text}</span>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {openHref ? (
                  <a
                    href={openHref}
                    onClick={onOpen}
                    className="group ml-3 inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                    style={{ color: 'var(--otc-ink)' }}
                  >
                    <span>{openLabel}</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-150 group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpen}
                    className="group ml-3 inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                    style={{ color: 'var(--otc-ink)' }}
                  >
                    <span>{openLabel}</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-150 group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

OnboardingTaskCard.displayName = 'OnboardingTaskCard';

export const component = OnboardingTaskCard;
export const Component = OnboardingTaskCard;
export default OnboardingTaskCard;