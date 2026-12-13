'use client';

import * as React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  CircleDot,
  Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type ShadcnTaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';

export interface ShadcnTaskMember {
  id: string;
  name: string;
  initial: string;
  role?: string;
}

export interface ShadcnChecklistTask {
  id: string;
  title: string;
  done: boolean;
  assigneeId: string;
}

export interface ShadcnTaskCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Card title */
  title?: string;
  /** Due date metadata text */
  dueDate?: string;
  /** Controlled workflow status */
  status?: ShadcnTaskStatus;
  /** Uncontrolled initial workflow status */
  defaultStatus?: ShadcnTaskStatus;
  /** Fired when workflow status changes */
  onStatusChange?: (status: ShadcnTaskStatus) => void;
  /** Controlled checklist items */
  tasks?: ShadcnChecklistTask[];
  /** Uncontrolled initial checklist items */
  defaultTasks?: ShadcnChecklistTask[];
  /** Fired when any task is toggled */
  onTasksChange?: (tasks: ShadcnChecklistTask[]) => void;
  /** Team members shown in the avatar stack and row badges */
  members?: ShadcnTaskMember[];
  /** Controlled expanded state */
  expanded?: boolean;
  /** Uncontrolled initial expanded state */
  defaultExpanded?: boolean;
  /** Fired when expanded state changes */
  onExpandedChange?: (expanded: boolean) => void;
  /** Footer CTA label */
  openLabel?: string;
  /** Optional URL for the footer CTA (renders an anchor when provided) */
  openHref?: string;
  /** Fired when the footer CTA is clicked */
  onOpen?: () => void;
}

interface StatusOption {
  id: ShadcnTaskStatus;
  label: string;
}

const STATUS_OPTIONS: StatusOption[] = [
  { id: 'todo', label: 'To do' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'in_review', label: 'In review' },
  { id: 'done', label: 'Done' },
];

const MAX_STAGGER_INDEX = 6;

function AnimatedShadcnCheckbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-[var(--duration-quick,150ms)] ease-[var(--ease-in-out,ease-in-out)] motion-reduce:transition-none',
        checked
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-muted-foreground/45 bg-transparent text-transparent group-hover:border-foreground/75'
      )}
    >
      <svg
        width={12}
        height={12}
        viewBox="0 0 12 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <path
          d="M2.5 6.2L5 8.7L9.5 3.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={14}
          strokeDashoffset={checked ? 0 : 14}
          className={cn(
            'transition-[stroke-dashoffset] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] motion-reduce:transition-none',
            checked
              ? 'duration-[var(--duration-fast,250ms)] delay-[var(--duration-micro,80ms)]'
              : 'duration-[var(--duration-quick,150ms)] delay-0'
          )}
        />
      </svg>
    </span>
  );
}

function StatusGlyph({
  status,
  className,
}: {
  status: ShadcnTaskStatus;
  className?: string;
}) {
  const iconClass = cn('h-3.5 w-3.5 shrink-0', className);
  switch (status) {
    case 'todo':
      return <CircleDashed className={iconClass} aria-hidden="true" />;
    case 'in_progress':
      return <CircleDot className={iconClass} aria-hidden="true" />;
    case 'in_review':
      return <Eye className={iconClass} aria-hidden="true" />;
    case 'done':
      return <CheckCircle2 className={iconClass} aria-hidden="true" />;
  }
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`;
}

interface ProgressRingProps {
  tasks: ShadcnChecklistTask[];
  activeMemberId: string | null;
}

function ShadcnProgressRing({ tasks, activeMemberId }: ProgressRingProps) {
  const total = Math.max(tasks.length, 1);
  const completedCount = tasks.filter((t) => t.done).length;
  const cx = 18;
  const cy = 18;
  const r = 13.5;
  const slice = 360 / total;
  const gap = total === 1 ? 0 : Math.min(18, Math.max(11, slice * 0.25));

  return (
    <div
      className="relative flex h-9 w-9 shrink-0 select-none items-center justify-center"
      aria-label={`${completedCount} of ${tasks.length} tasks completed`}
    >
      <svg
        viewBox="0 0 36 36"
        className="h-9 w-9 overflow-visible"
        aria-hidden="true"
      >
        {tasks.length === 0 ? (
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="text-muted-foreground/25"
          />
        ) : (
          tasks.map((task, idx) => {
            const start = idx * slice + gap / 2;
            const end = (idx + 1) * slice - gap / 2;
            const d = describeArc(cx, cy, r, start, end);
            const matchesFilter =
              !activeMemberId || task.assigneeId === activeMemberId;
            const isLit = task.done && matchesFilter;
            const dimUnmatched = activeMemberId !== null && !matchesFilter;

            return (
              <path
                key={task.id}
                d={d}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                className={cn(
                  'transition-[color,opacity] duration-[var(--duration-quick,150ms)] ease-[var(--ease-in-out,ease-in-out)] motion-reduce:transition-none',
                  isLit ? 'text-primary' : 'text-muted-foreground/25',
                  dimUnmatched && 'opacity-30'
                )}
              />
            );
          })
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-semibold leading-none tracking-tight text-card-foreground tabular-nums">
          {completedCount}
        </span>
      </div>
    </div>
  );
}

export const ShadcnTaskCard = React.forwardRef<HTMLDivElement, ShadcnTaskCardProps>(
  function ShadcnTaskCard(
    {
      title = 'Task checklist',
      dueDate,
      status: controlledStatus,
      defaultStatus = 'in_progress',
      onStatusChange,
      tasks: controlledTasks,
      defaultTasks = [],
      onTasksChange,
      members = [],
      expanded: controlledExpanded,
      defaultExpanded = true,
      onExpandedChange,
      openLabel = 'Open',
      openHref,
      onOpen,
      className,
      ...rest
    },
    ref
  ) {
    const rawId = React.useId();
    const uid = rawId.replace(/:/g, '');

    const [uncontrolledExpanded, setUncontrolledExpanded] =
      React.useState(defaultExpanded);
    const isExpanded = controlledExpanded ?? uncontrolledExpanded;

    const [uncontrolledStatus, setUncontrolledStatus] =
      React.useState<ShadcnTaskStatus>(defaultStatus);
    const currentStatus = controlledStatus ?? uncontrolledStatus;

    const [uncontrolledTasks, setUncontrolledTasks] =
      React.useState<ShadcnChecklistTask[]>(defaultTasks);
    const currentTasks = controlledTasks ?? uncontrolledTasks;

    const [isStatusPickerOpen, setIsStatusPickerOpen] = React.useState(false);
    const [hoveredTaskId, setHoveredTaskId] = React.useState<string | null>(null);
    const [hoveredMemberId, setHoveredMemberId] = React.useState<string | null>(null);
    const [pinnedMemberId, setPinnedMemberId] = React.useState<string | null>(null);

    const activeMemberId = hoveredMemberId ?? pinnedMemberId;

    const memberMap = React.useMemo(() => {
      const map = new Map<string, ShadcnTaskMember>();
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
      (next: ShadcnTaskStatus) => {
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

    const footerState = React.useMemo(() => {
      if (activeMemberId) {
        const member = memberMap.get(activeMemberId);
        if (member) {
          const memberTasks = currentTasks.filter(
            (t) => t.assigneeId === member.id
          );
          const doneByMember = memberTasks.filter((t) => t.done).length;
          return {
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
              kind: 'task' as const,
              prefix: task.done ? 'Done by ' : 'Assigned to ',
              primary: member.name,
            };
          }
        }
      }

      if (currentTasks.length === 0) {
        return {
          kind: 'summary' as const,
          text: 'No tasks',
        };
      }

      if (remainingCount === 0) {
        return {
          kind: 'summary' as const,
          text: 'All done',
        };
      }

      return {
        kind: 'summary' as const,
        text: `${remainingCount} left`,
      };
    }, [activeMemberId, hoveredTaskId, currentTasks, memberMap, remainingCount]);

    const showStatusPicker = isExpanded && isStatusPickerOpen;

    return (
      <div
        ref={ref}
        onKeyDown={handleKeyDown}
        className={cn(
          'w-full max-w-sm rounded-2xl border border-border bg-muted/60 p-1 font-sans text-foreground shadow-sm antialiased dark:bg-muted/40 dark:shadow-none',
          className
        )}
        {...rest}
      >
        {/* Elevated Inner Card */}
        <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          {/* Header Row */}
          <div className="flex items-center gap-3 px-4 py-3.5">
            <button
              type="button"
              onClick={() => setExpanded(!isExpanded)}
              aria-expanded={isExpanded}
              aria-controls={`stc-body-${uid}`}
              aria-label={isExpanded ? `Collapse ${title}` : `Expand ${title}`}
              className="shrink-0 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              <ShadcnProgressRing
                tasks={currentTasks}
                activeMemberId={activeMemberId}
              />
            </button>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setExpanded(!isExpanded)}
                aria-expanded={isExpanded}
                aria-controls={`stc-body-${uid}`}
                className="group/title flex max-w-full cursor-pointer items-center gap-1 rounded text-left text-sm font-semibold leading-snug tracking-tight text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                <span className="truncate">{title}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-[var(--duration-fast,250ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] motion-reduce:transition-none',
                    isExpanded && 'rotate-180'
                  )}
                />
              </button>

              <div className="mt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-expanded={showStatusPicker}
                  aria-controls={`stc-status-${uid}`}
                  aria-label={`Status: ${currentStatusConfig.label}. Click to change status.`}
                  onClick={() => {
                    if (!isExpanded) {
                      setExpanded(true);
                      setIsStatusPickerOpen(true);
                    } else {
                      setIsStatusPickerOpen((prev) => !prev);
                    }
                  }}
                  className={cn(
                    'inline-flex cursor-pointer select-none items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight transition-colors duration-[var(--duration-quick,150ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none',
                    currentStatus === 'done'
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  <StatusGlyph status={currentStatus} className="h-3 w-3" />
                  <span>{currentStatusConfig.label}</span>
                </button>

                {dueDate && (
                  <span className="whitespace-nowrap text-xs font-normal tracking-tight text-muted-foreground">
                    {dueDate}
                  </span>
                )}
              </div>
            </div>

            {/* Monochrome Shadcn Avatar Stack — quick hover-in, bouncy avatar return on hover-out */}
            {members.length > 0 && (
              <div
                className="flex shrink-0 items-center -space-x-1.5"
                role="group"
                aria-label="Filter tasks by team member"
                onMouseLeave={() => setHoveredMemberId(null)}
              >
                {members.map((member) => {
                  const isActive = activeMemberId === member.id;
                  const isDimmed = activeMemberId !== null && !isActive;

                  return (
                    <button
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
                        setPinnedMemberId((prev) =>
                          prev === member.id ? null : member.id
                        );
                      }}
                      className={cn(
                        'relative flex h-6 w-6 cursor-pointer select-none items-center justify-center rounded-full border text-xs font-medium leading-none ring-2 ring-card transition-[transform,opacity,background-color,color,border-color] delay-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
                        isActive
                          ? 'z-20 scale-105 border-primary bg-primary text-primary-foreground duration-[var(--duration-quick,150ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))]'
                          : 'z-10 scale-100 border-border bg-secondary text-secondary-foreground duration-[var(--duration-fast,250ms)] ease-[var(--ease-bounce-strong,cubic-bezier(0.34,3.85,0.64,1))] hover:bg-accent hover:text-accent-foreground',
                        isDimmed && 'opacity-35'
                      )}
                    >
                      {member.initial}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Expandable Inline Status Picker Tray — open 250ms, close 150ms (dropdown asymmetry) */}
          <div
            id={`stc-status-${uid}`}
            aria-hidden={!showStatusPicker}
            className={cn(
              'grid transition-[grid-template-rows,opacity] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] delay-0 motion-reduce:transition-none',
              showStatusPicker
                ? 'grid-rows-[1fr] opacity-100 duration-[var(--duration-fast,250ms)]'
                : 'grid-rows-[0fr] opacity-0 duration-[var(--duration-quick,150ms)]'
            )}
          >
            <div className="overflow-hidden">
              <div
                role="radiogroup"
                aria-label="Select workflow status"
                className={cn(
                  'flex origin-top flex-wrap items-center gap-1.5 px-4 pb-3.5 pt-0.5 transition-transform ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] motion-reduce:transition-none',
                  showStatusPicker
                    ? 'scale-100 duration-[var(--duration-fast,250ms)]'
                    : 'scale-[var(--scale-medium,0.97)] duration-[var(--duration-quick,150ms)]'
                )}
              >
                {STATUS_OPTIONS.map((option) => {
                  const isSelected = currentStatus === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      tabIndex={showStatusPicker ? 0 : -1}
                      aria-checked={isSelected}
                      onClick={() => handleStatusSelect(option.id)}
                      className={cn(
                        'inline-flex cursor-pointer select-none items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium leading-none transition-colors duration-[var(--duration-quick,150ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none',
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground'
                      )}
                    >
                      <StatusGlyph status={option.id} className="h-3 w-3" />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Expandable Checklist Body — symmetric 250ms accordion */}
          <div
            id={`stc-body-${uid}`}
            aria-hidden={!isExpanded}
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-[var(--duration-fast,250ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] delay-0 motion-reduce:transition-none',
              isExpanded
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0'
            )}
          >
            <div className="overflow-hidden">
              <div className="mx-4 h-px bg-border" />

              {currentTasks.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                  No tasks in this checklist yet.
                </p>
              ) : (
                <ul
                  className="flex flex-col gap-0.5 p-2"
                  role="list"
                  onMouseLeave={() => setHoveredTaskId(null)}
                >
                  {currentTasks.map((task, idx) => {
                    const member = memberMap.get(task.assigneeId);
                    const isHovered = hoveredTaskId === task.id;
                    const isDimmedByFilter =
                      activeMemberId !== null && task.assigneeId !== activeMemberId;
                    const staggerStep = Math.min(idx, MAX_STAGGER_INDEX);

                    return (
                      <li
                        key={task.id}
                        style={{
                          transitionDelay: isExpanded
                            ? `calc(${staggerStep} * var(--duration-stagger, 40ms))`
                            : '0ms',
                        }}
                        className={cn(
                          'transition-[opacity,transform] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] motion-reduce:transition-none',
                          isExpanded
                            ? 'translate-y-0 opacity-100 duration-[var(--duration-fast,250ms)]'
                            : 'translate-y-[var(--distance-micro,4px)] opacity-0 duration-[var(--duration-quick,150ms)]'
                        )}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          tabIndex={isExpanded ? 0 : -1}
                          aria-checked={task.done}
                          onMouseEnter={() => setHoveredTaskId(task.id)}
                          onFocus={() => setHoveredTaskId(task.id)}
                          onBlur={() => setHoveredTaskId(null)}
                          onClick={() => handleToggleTask(task.id)}
                          className={cn(
                            'group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-[background-color,opacity] duration-[var(--duration-quick,150ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card motion-reduce:transition-none',
                            isHovered ? 'bg-accent/70' : 'bg-transparent',
                            isDimmedByFilter && 'opacity-30'
                          )}
                        >
                          <AnimatedShadcnCheckbox checked={task.done} />

                          <span
                            className={cn(
                              'flex-1 truncate text-sm leading-snug tracking-tight transition-colors duration-[var(--duration-quick,150ms)] ease-[var(--ease-in-out,ease-in-out)] motion-reduce:transition-none',
                              task.done
                                ? 'text-muted-foreground line-through decoration-muted-foreground/40'
                                : 'text-card-foreground'
                            )}
                          >
                            {task.title}
                          </span>

                          {member && (
                            <span
                              aria-hidden="true"
                              className={cn(
                                'flex h-5 w-5 shrink-0 select-none items-center justify-center rounded-full border border-border bg-secondary text-xs font-medium leading-none text-secondary-foreground transition-[opacity,transform] delay-0 motion-reduce:transition-none',
                                isHovered
                                  ? 'translate-x-0 scale-100 opacity-100 duration-[var(--duration-fast,250ms)] ease-[var(--ease-bounce,cubic-bezier(0.34,1.36,0.64,1))]'
                                  : 'translate-x-[var(--distance-base,8px)] scale-95 opacity-0 duration-[var(--duration-quick,150ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))]'
                              )}
                            >
                              {member.initial}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Recessed Contextual Footer Tray — symmetric 250ms accordion */}
        <div
          aria-hidden={!isExpanded}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-[var(--duration-fast,250ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] delay-0 motion-reduce:transition-none',
            isExpanded
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0'
          )}
        >
          <div className="overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs leading-none">
              <div className="min-w-0 flex-1 overflow-hidden" aria-live="polite">
                <div className="truncate tracking-tight tabular-nums">
                  {footerState.kind === 'member' && (
                    <>
                      <span className="font-medium text-foreground">
                        {footerState.primary}
                      </span>
                      <span className="text-muted-foreground">
                        {footerState.secondary}
                      </span>
                    </>
                  )}
                  {footerState.kind === 'task' && (
                    <>
                      <span className="text-muted-foreground">
                        {footerState.prefix}
                      </span>
                      <span className="font-medium text-foreground">
                        {footerState.primary}
                      </span>
                    </>
                  )}
                  {footerState.kind === 'summary' && (
                    <span className="text-muted-foreground">
                      {footerState.text}
                    </span>
                  )}
                </div>
              </div>

              {openHref ? (
                <a
                  href={openHref}
                  tabIndex={isExpanded ? 0 : -1}
                  onClick={onOpen}
                  className="group ml-3 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded text-xs font-medium tracking-tight text-foreground transition-colors duration-[var(--duration-quick,150ms)] hover:text-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted"
                >
                  <span>{openLabel}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-3.5 w-3.5 transition-transform duration-[var(--duration-quick,150ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </a>
              ) : (
                <button
                  type="button"
                  tabIndex={isExpanded ? 0 : -1}
                  onClick={onOpen}
                  className="group ml-3 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded text-xs font-medium tracking-tight text-foreground transition-colors duration-[var(--duration-quick,150ms)] hover:text-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted"
                >
                  <span>{openLabel}</span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-3.5 w-3.5 transition-transform duration-[var(--duration-quick,150ms)] ease-[var(--ease-smooth-out,cubic-bezier(0.22,1,0.36,1))] group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
);

ShadcnTaskCard.displayName = 'ShadcnTaskCard';

export const component = ShadcnTaskCard;
export const Component = ShadcnTaskCard;
export default ShadcnTaskCard;
