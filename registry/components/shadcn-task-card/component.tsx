'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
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
  /** Theme mode: 'auto' syncs with host .dark / [data-theme="dark"], 'light' and 'dark' force isolated shadcn Zinc palettes */
  theme?: 'auto' | 'light' | 'dark';
}

export const DEFAULT_SHADCN_MEMBERS: ShadcnTaskMember[] = [
  { id: 'mara', name: 'Mara', initial: 'M', role: 'Design' },
  { id: 'jonas', name: 'Jonas', initial: 'J', role: 'Engineering' },
  { id: 'priya', name: 'Priya', initial: 'P', role: 'Product' },
];

export const DEFAULT_SHADCN_TASKS: ShadcnChecklistTask[] = [
  { id: 'welcome', title: 'Welcome screen', done: true, assigneeId: 'mara' },
  { id: 'workspace', title: 'Workspace setup', done: true, assigneeId: 'jonas' },
  { id: 'invite', title: 'Invite teammates', done: true, assigneeId: 'mara' },
  { id: 'checklist', title: 'First-run checklist', done: false, assigneeId: 'priya' },
  { id: 'emails', title: 'Lifecycle emails', done: false, assigneeId: 'jonas' },
];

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

/**
 * Isolated official shadcn/ui Zinc tokens for light, dark, and auto modes.
 * Uses dedicated --stc-* custom properties so it never conflicts with Tailwind v3 HSL
 * vs Tailwind v4 OKLCH host token formats and switches atomically without bleed.
 */
const SHADCN_SCOPED_THEME_CSS = `
.stc-root {
  --stc-shell-bg: #f4f4f5;
  --stc-shell-border: #e4e4e7;
  --stc-shell-shadow: 0 2px 10px -2px rgba(9, 9, 11, 0.06), 0 1px 3px rgba(9, 9, 11, 0.04);
  --stc-card-bg: #ffffff;
  --stc-card-border: #e4e4e7;
  --stc-card-shadow: 0 1px 2px rgba(9, 9, 11, 0.04);
  --stc-divider: #e4e4e7;
  --stc-fg: #09090b;
  --stc-muted-fg: #71717a;
  --stc-primary-bg: #18181b;
  --stc-primary-fg: #fafafa;
  --stc-secondary-bg: #f4f4f5;
  --stc-secondary-fg: #18181b;
  --stc-accent-bg: #f4f4f5;
  --stc-accent-hover: #e4e4e7;
  --stc-border: #e4e4e7;
  --stc-border-hover: #a1a1aa;
  --stc-ring-track: #d4d4d8;
  color-scheme: light;
}

.dark .stc-root[data-stc-theme="auto"],
[data-theme="dark"] .stc-root[data-stc-theme="auto"],
.stc-root[data-stc-theme="dark"] {
  --stc-shell-bg: #09090b;
  --stc-shell-border: #27272a;
  --stc-shell-shadow: 0 12px 32px -8px rgba(0, 0, 0, 0.7), 0 1px 2px rgba(0, 0, 0, 0.45);
  --stc-card-bg: #131316;
  --stc-card-border: #27272a;
  --stc-card-shadow: 0 1px 0 rgba(255, 255, 255, 0.04) inset;
  --stc-divider: #27272a;
  --stc-fg: #fafafa;
  --stc-muted-fg: #a1a1aa;
  --stc-primary-bg: #fafafa;
  --stc-primary-fg: #09090b;
  --stc-secondary-bg: #1d1d21;
  --stc-secondary-fg: #e4e4e7;
  --stc-accent-bg: #1c1c20;
  --stc-accent-hover: #27272a;
  --stc-border: #27272a;
  --stc-border-hover: #52525b;
  --stc-ring-track: #3f3f46;
  color-scheme: dark;
}

.stc-pill-idle {
  background-color: var(--stc-secondary-bg);
  color: var(--stc-secondary-fg);
  border-color: var(--stc-border);
}

.stc-pill-idle:hover {
  background-color: var(--stc-accent-hover);
  color: var(--stc-fg);
}

.stc-pill-active {
  background-color: var(--stc-primary-bg);
  color: var(--stc-primary-fg);
  border-color: var(--stc-primary-bg);
}
`;

const SHADCN_EASE = [0.2, 0, 0, 1] as const;

interface AnimatedCheckboxProps {
  checked: boolean;
  hovered: boolean;
  reducedMotion: boolean;
}

function AnimatedShadcnCheckbox({ checked, hovered, reducedMotion }: AnimatedCheckboxProps) {
  const rawMaskId = React.useId();
  const maskId = `stc-chk-${rawMaskId.replace(/:/g, '')}`;

  return (
    <span
      className="relative flex h-[20px] w-[20px] shrink-0 items-center justify-center"
      style={{
        color: checked
          ? 'var(--stc-primary-bg)'
          : hovered
            ? 'var(--stc-fg)'
            : 'var(--stc-muted-fg)',
      }}
    >
      {checked ? (
        <motion.svg
          key="checked-icon"
          width={20}
          height={20}
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          initial={reducedMotion ? false : { scale: 0.88 }}
          animate={{ scale: 1 }}
          transition={
            reducedMotion ? { duration: 0 } : { duration: 0.18, ease: SHADCN_EASE }
          }
        >
          <defs>
            <mask id={maskId}>
              <g strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
                <path
                  fill="#fff"
                  stroke="#fff"
                  d="M3 12c0 -4.97 4.03 -9 9 -9c4.97 0 9 4.03 9 9c0 4.97 -4.03 9 -9 9c-4.97 0 -9 -4.03 -9 -9Z"
                />
                <motion.path
                  fill="none"
                  stroke="#000"
                  strokeDasharray="14"
                  d="M8 12l3 3l5 -5"
                  initial={reducedMotion ? { strokeDashoffset: 0 } : { strokeDashoffset: 14 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.24, delay: 0.04, ease: [0.16, 1, 0.3, 1] }
                  }
                />
              </g>
            </mask>
          </defs>
          <path fill="currentColor" d="M0 0h24v24H0z" mask={`url(#${maskId})`} />
        </motion.svg>
      ) : (
        <svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M3 12c0 -4.97 4.03 -9 9 -9c4.97 0 9 4.03 9 9c0 4.97 -4.03 9 -9 9c-4.97 0 -9 -4.03 -9 -9Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeOpacity={hovered ? 0.85 : 0.45}
          />
        </svg>
      )}
    </span>
  );
}

function StatusGlyph({ status, className }: { status: ShadcnTaskStatus; className?: string }) {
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

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`;
}

interface ProgressRingProps {
  tasks: ShadcnChecklistTask[];
  activeMemberId: string | null;
  reducedMotion: boolean;
}

function ShadcnProgressRing({ tasks, activeMemberId, reducedMotion }: ProgressRingProps) {
  const total = Math.max(tasks.length, 1);
  const completedCount = tasks.filter((t) => t.done).length;
  const cx = 18;
  const cy = 18;
  const r = 13.5;
  const slice = 360 / total;
  const gap = total === 1 ? 0 : Math.min(18, Math.max(11, slice * 0.25));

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
          const dimUnmatched = activeMemberId !== null && !matchesFilter;

          return (
            <path
              key={task.id}
              d={d}
              fill="none"
              stroke={isLit ? 'var(--stc-fg)' : 'var(--stc-ring-track)'}
              strokeOpacity={dimUnmatched ? 0.3 : 1}
              strokeWidth="2.5"
              strokeLinecap="round"
              style={{
                transition: reducedMotion
                  ? 'none'
                  : 'stroke-opacity 150ms cubic-bezier(0.2, 0, 0, 1)',
              }}
            />
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={completedCount}
            initial={reducedMotion ? { opacity: 1 } : { y: -5, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: 5, opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.16, ease: SHADCN_EASE }}
            className="text-xs font-semibold leading-none tracking-tight tabular-nums"
            style={{ color: 'var(--stc-fg)' }}
          >
            {completedCount}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

export const ShadcnTaskCard = React.forwardRef<HTMLDivElement, ShadcnTaskCardProps>(
  function ShadcnTaskCard(
    {
      title = 'Onboarding flow',
      dueDate = 'Due Oct 24',
      status: controlledStatus,
      defaultStatus = 'in_progress',
      onStatusChange,
      tasks: controlledTasks,
      defaultTasks = DEFAULT_SHADCN_TASKS,
      onTasksChange,
      members = DEFAULT_SHADCN_MEMBERS,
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

    const panelTransition = prefersReducedMotion
      ? { duration: 0 }
      : { duration: 0.2, ease: SHADCN_EASE };

    return (
      <div
        ref={ref}
        data-stc-theme={theme}
        onKeyDown={handleKeyDown}
        className={cn(
          'stc-root font-sans antialiased w-full max-w-[356px] rounded-2xl border p-1',
          theme === 'auto' && 'dark:shadow-none',
          className
        )}
        style={{
          backgroundColor: 'var(--stc-shell-bg)',
          borderColor: 'var(--stc-shell-border)',
          color: 'var(--stc-fg)',
          boxShadow: 'var(--stc-shell-shadow)',
        }}
        {...rest}
      >
        <style>{SHADCN_SCOPED_THEME_CSS}</style>

        {/* Elevated Inner Card */}
        <div
          className="overflow-hidden rounded-xl border"
          style={{
            backgroundColor: 'var(--stc-card-bg)',
            borderColor: 'var(--stc-card-border)',
            boxShadow: 'var(--stc-card-shadow)',
          }}
        >
          {/* Header Row */}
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
              aria-controls={`stc-body-${uid}`}
              aria-label={isExpanded ? `Collapse ${title}` : `Expand ${title}`}
              className="shrink-0 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ShadcnProgressRing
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
                aria-controls={`stc-body-${uid}`}
                className="block max-w-full truncate text-left text-sm font-semibold tracking-tight leading-snug rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{ color: 'var(--stc-fg)' }}
              >
                {title}
              </button>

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
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    currentStatus === 'done' ? 'stc-pill-active' : 'stc-pill-idle'
                  )}
                >
                  <StatusGlyph status={currentStatus} className="h-3 w-3" />
                  <span>{currentStatusConfig.label}</span>
                </button>

                <span
                  className="text-xs font-normal tracking-tight whitespace-nowrap"
                  style={{ color: 'var(--stc-muted-fg)' }}
                >
                  {dueDate}
                </span>
              </div>
            </div>

            {/* Monochrome Shadcn Avatar Stack */}
            <div
              className="flex items-center -space-x-1.5 shrink-0"
              role="group"
              aria-label="Filter tasks by team member"
              onMouseLeave={() => setHoveredMemberId(null)}
              onClick={(e) => e.stopPropagation()}
            >
              {members.map((member) => {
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
                      opacity: isDimmed ? 0.35 : 1,
                      scale: isActive ? 1.06 : 1,
                    }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.16, ease: SHADCN_EASE }
                    }
                    className={cn(
                      'relative flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-medium leading-none select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isActive ? 'z-20' : 'z-10'
                    )}
                    style={{
                      backgroundColor: isActive
                        ? 'var(--stc-primary-bg)'
                        : 'var(--stc-secondary-bg)',
                      color: isActive ? 'var(--stc-primary-fg)' : 'var(--stc-secondary-fg)',
                      borderColor: isActive ? 'var(--stc-primary-bg)' : 'var(--stc-border)',
                      boxShadow: '0 0 0 2px var(--stc-card-bg)',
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
                transition={panelTransition}
                className="overflow-hidden"
              >
                <div
                  role="radiogroup"
                  aria-label="Select workflow status"
                  className="flex flex-wrap items-center gap-1.5 px-4 pb-3.5 pt-0.5"
                >
                  {STATUS_OPTIONS.map((option) => {
                    const isSelected = currentStatus === option.id;

                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleStatusSelect(option.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium leading-none cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isSelected ? 'stc-pill-active shadow-sm' : 'stc-pill-idle'
                        )}
                      >
                        <StatusGlyph status={option.id} className="h-3 w-3" />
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
                id={`stc-body-${uid}`}
                key="task-list"
                initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={panelTransition}
                className="overflow-hidden"
              >
                <div
                  className="mx-4 h-px"
                  style={{ backgroundColor: 'var(--stc-divider)' }}
                />

                <ul
                  className="flex flex-col gap-0.5 p-2"
                  role="list"
                  onMouseLeave={() => setHoveredTaskId(null)}
                >
                  {currentTasks.map((task) => {
                    const member = memberMap.get(task.assigneeId);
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
                          className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          style={{
                            backgroundColor: isHovered ? 'var(--stc-accent-bg)' : 'transparent',
                            opacity: isDimmedByFilter ? 0.32 : 1,
                            transition: prefersReducedMotion
                              ? 'none'
                              : 'opacity 150ms cubic-bezier(0.2, 0, 0, 1)',
                          }}
                        >
                          {/* Click-Only Masked Cutout Checkmark */}
                          <AnimatedShadcnCheckbox
                            checked={task.done}
                            hovered={isHovered}
                            reducedMotion={prefersReducedMotion}
                          />

                          {/* Task Label */}
                          <motion.span
                            initial={false}
                            animate={
                              prefersReducedMotion
                                ? undefined
                                : { x: task.done ? [0, 1.5, 0] : 0 }
                            }
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : { duration: 0.22, ease: SHADCN_EASE }
                            }
                            className="flex-1 truncate text-sm leading-snug tracking-tight"
                            style={{
                              color: task.done ? 'var(--stc-muted-fg)' : 'var(--stc-fg)',
                            }}
                          >
                            {task.title}
                          </motion.span>

                          {/* Hover-revealed Monochrome Assignee Badge */}
                          {member && (
                            <motion.span
                              aria-hidden="true"
                              initial={false}
                              animate={{
                                opacity: isHovered ? 1 : 0,
                                x: isHovered ? 0 : 4,
                              }}
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : { duration: 0.14, ease: SHADCN_EASE }
                              }
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-medium leading-none select-none"
                              style={{
                                backgroundColor: 'var(--stc-secondary-bg)',
                                color: 'var(--stc-secondary-fg)',
                                borderColor: 'var(--stc-border)',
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
              transition={panelTransition}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between px-3.5 py-2.5 text-xs leading-none">
                <div className="min-w-0 flex-1 overflow-hidden" aria-live="polite">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={footerState.key}
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 2 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -2 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.12, ease: SHADCN_EASE }
                      }
                      className="truncate tracking-tight tabular-nums"
                    >
                      {footerState.kind === 'member' && (
                        <>
                          <span className="font-medium" style={{ color: 'var(--stc-fg)' }}>
                            {footerState.primary}
                          </span>
                          <span style={{ color: 'var(--stc-muted-fg)' }}>
                            {footerState.secondary}
                          </span>
                        </>
                      )}
                      {footerState.kind === 'task' && (
                        <>
                          <span style={{ color: 'var(--stc-muted-fg)' }}>{footerState.prefix}</span>
                          <span className="font-medium" style={{ color: 'var(--stc-fg)' }}>
                            {footerState.primary}
                          </span>
                        </>
                      )}
                      {footerState.kind === 'summary' && (
                        <span style={{ color: 'var(--stc-muted-fg)' }}>{footerState.text}</span>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {openHref ? (
                  <a
                    href={openHref}
                    onClick={onOpen}
                    className="group ml-3 inline-flex shrink-0 items-center gap-1 rounded text-xs font-medium tracking-tight cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ color: 'var(--stc-fg)' }}
                  >
                    <span>{openLabel}</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpen}
                    className="group ml-3 inline-flex shrink-0 items-center gap-1 rounded text-xs font-medium tracking-tight cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ color: 'var(--stc-fg)' }}
                  >
                    <span>{openLabel}</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    />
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

ShadcnTaskCard.displayName = 'ShadcnTaskCard';

export const component = ShadcnTaskCard;
export const Component = ShadcnTaskCard;
export default ShadcnTaskCard;
