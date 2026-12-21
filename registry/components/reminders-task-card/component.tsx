'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export type RemindersTheme = 'auto' | 'light' | 'dark';
export type RemindersAccentPreset = 'amber' | 'rose' | 'sage' | 'cobalt';

export interface ReminderTaskItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface RemindersTaskCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Top-left header title (default: "Reminders") */
  headerTitle?: string;
  /** Timestamp or subtitle shown under the header title (default: "14:17") */
  time?: string;
  /** Whether to show the timestamp below the header title (default: true) */
  showTimestamp?: boolean;
  /** Top-right action pill label (default: "Done") */
  doneLabel?: string;
  /** Main sheet heading (default: "Tasks for Today") */
  heading?: string;
  /** Controlled task list */
  tasks?: ReminderTaskItem[];
  /** Initial tasks for uncontrolled usage */
  defaultTasks?: ReminderTaskItem[];
  /** Called whenever the task list changes (toggle or add) */
  onTasksChange?: (tasks: ReminderTaskItem[]) => void;
  /** Called when a single task is toggled */
  onToggleTask?: (task: ReminderTaskItem) => void;
  /** Called when a new task is added */
  onAddTask?: (task: ReminderTaskItem) => void;
  /** Called when the Done pill button is pressed */
  onDone?: (tasks: ReminderTaskItem[]) => void;
  /** Enable or disable the floating add-task button (default: true) */
  allowAdd?: boolean;
  /** Placeholder text for the inline new-task input */
  addPlaceholder?: string;
  /** Header gradient accent preset (default: "amber") */
  accentPreset?: RemindersAccentPreset;
  /** Surface color theme (default: "auto") */
  theme?: RemindersTheme;
}

export const DEFAULT_REMINDER_TASKS: ReminderTaskItem[] = [
  { id: 'task-1', label: 'Update portfolio website.', completed: true },
  { id: 'task-2', label: 'Reply to client feedback.', completed: true },
  { id: 'task-3', label: 'Schedule X posts.', completed: true },
  { id: 'task-4', label: 'Export assets for dev handoff.', completed: false },
  { id: 'task-5', label: 'Boost top-performing post.', completed: false },
];

const SCOPED_STYLES = `
[data-rtc-root] {
  --rtc-shadow: 0 24px 48px -18px rgba(38, 24, 10, 0.11), 0 6px 18px -6px rgba(38, 24, 10, 0.05);
  --rtc-sheet-bg: #FEF7ED;
  --rtc-sheet-border: rgba(255, 255, 255, 0.72);
  --rtc-header-title: #1F160C;
  --rtc-header-sub: #744B1A;
  --rtc-pill-bg: rgba(255, 236, 184, 0.36);
  --rtc-pill-bg-hover: rgba(255, 242, 204, 0.56);
  --rtc-pill-border: rgba(255, 246, 218, 0.42);
  --rtc-pill-text: #1F160C;
  --rtc-heading: #1F160C;
  --rtc-text-checked: #1F160C;
  --rtc-text-unchecked: #857D72;
  --rtc-circle-checked-bg: #1E150C;
  --rtc-circle-checked-fg: #FEF7ED;
  --rtc-circle-unchecked-border: #9E968B;
  --rtc-circle-unchecked-hover: #6E655A;
  --rtc-fab-bg: #FEF9F2;
  --rtc-fab-bg-hover: #FFFDF8;
  --rtc-fab-border: #F2DAC0;
  --rtc-fab-shadow: 0 4px 14px -2px rgba(214, 152, 72, 0.16), 0 1px 3px rgba(38, 24, 10, 0.04);
  --rtc-fab-icon: #1F160C;
  --rtc-input-bg: #FAF0E2;
  --rtc-input-border: #E8D5BC;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #FDD096 0%, rgba(253, 208, 150, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #FED33B 0%, rgba(254, 211, 59, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #FDE042 0%, rgba(253, 224, 66, 0) 68%),
    linear-gradient(112deg, #FBC26B 0%, #FCB436 42%, #FA9F2B 74%, #FBC235 100%);
}

[data-rtc-root][data-rtc-accent="rose"] {
  --rtc-header-sub: #752B3B;
  --rtc-fab-border: #F3D0D6;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #FDC5B8 0%, rgba(253, 197, 184, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #FFAFBF 0%, rgba(255, 175, 191, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #FFD2B8 0%, rgba(255, 210, 184, 0) 68%),
    linear-gradient(112deg, #F9A89B 0%, #F48696 44%, #EC7388 74%, #F8A4AE 100%);
}

[data-rtc-root][data-rtc-accent="sage"] {
  --rtc-header-sub: #2B5939;
  --rtc-fab-border: #CFE5D5;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #D4F0C0 0%, rgba(212, 240, 192, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #B4E8A4 0%, rgba(180, 232, 164, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #DCF5A8 0%, rgba(220, 245, 168, 0) 68%),
    linear-gradient(112deg, #B6E3A6 0%, #8FD488 44%, #73C27A 74%, #A9DE96 100%);
}

[data-rtc-root][data-rtc-accent="cobalt"] {
  --rtc-header-sub: #1E4478;
  --rtc-fab-border: #CBDDF5;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #C4E2FF 0%, rgba(196, 226, 255, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #9ECBFF 0%, rgba(158, 203, 255, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #B8E7FF 0%, rgba(184, 231, 255, 0) 68%),
    linear-gradient(112deg, #A3CFFF 0%, #7BB4FA 44%, #649EF5 74%, #8FC6FC 100%);
}

.dark [data-rtc-root][data-rtc-theme="auto"],
[data-rtc-root][data-rtc-theme="dark"] {
  --rtc-shadow: 0 28px 56px -18px rgba(0, 0, 0, 0.56), 0 6px 20px -6px rgba(0, 0, 0, 0.36);
  --rtc-sheet-bg: #1B1713;
  --rtc-sheet-border: rgba(255, 240, 215, 0.08);
  --rtc-header-title: #1B130A;
  --rtc-header-sub: #5E3A12;
  --rtc-pill-bg: rgba(28, 20, 12, 0.16);
  --rtc-pill-bg-hover: rgba(28, 20, 12, 0.25);
  --rtc-pill-border: rgba(255, 240, 200, 0.26);
  --rtc-pill-text: #1B130A;
  --rtc-heading: #FAF3E8;
  --rtc-text-checked: #F4ECE0;
  --rtc-text-unchecked: #8C8277;
  --rtc-circle-checked-bg: #F6A93B;
  --rtc-circle-checked-fg: #1B140C;
  --rtc-circle-unchecked-border: #5E554B;
  --rtc-circle-unchecked-hover: #9C9184;
  --rtc-fab-bg: #251F19;
  --rtc-fab-bg-hover: #2E261E;
  --rtc-fab-border: #3D3226;
  --rtc-fab-shadow: 0 6px 18px -2px rgba(0, 0, 0, 0.42);
  --rtc-fab-icon: #FAF3E8;
  --rtc-input-bg: #251F19;
  --rtc-input-border: #3D3226;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #E6A95C 0%, rgba(230, 169, 92, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #F0BC2E 0%, rgba(240, 188, 46, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #EDC634 0%, rgba(237, 198, 52, 0) 68%),
    linear-gradient(112deg, #D99B45 0%, #E09826 42%, #D47E1E 74%, #E3AA29 100%);
}

.dark [data-rtc-root][data-rtc-theme="auto"][data-rtc-accent="rose"],
[data-rtc-root][data-rtc-theme="dark"][data-rtc-accent="rose"] {
  --rtc-circle-checked-bg: #F28B9C;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #E59B8E 0%, rgba(229, 155, 142, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #EB8FA3 0%, rgba(235, 143, 163, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #EBB196 0%, rgba(235, 177, 150, 0) 68%),
    linear-gradient(112deg, #D9847A 0%, #D96C7E 44%, #CC5A70 74%, #E08794 100%);
}

.dark [data-rtc-root][data-rtc-theme="auto"][data-rtc-accent="sage"],
[data-rtc-root][data-rtc-theme="dark"][data-rtc-accent="sage"] {
  --rtc-circle-checked-bg: #88D18B;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #AED49A 0%, rgba(174, 212, 154, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #93CC84 0%, rgba(147, 204, 132, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #B8D989 0%, rgba(184, 217, 137, 0) 68%),
    linear-gradient(112deg, #95C486 0%, #72B56C 44%, #5CA362 74%, #89BF79 100%);
}

.dark [data-rtc-root][data-rtc-theme="auto"][data-rtc-accent="cobalt"],
[data-rtc-root][data-rtc-theme="dark"][data-rtc-accent="cobalt"] {
  --rtc-circle-checked-bg: #7BB4FA;
  --rtc-header-gradient:
    radial-gradient(62% 115% at 4% 58%, #9BC4EB 0%, rgba(155, 196, 235, 0) 68%),
    radial-gradient(58% 95% at 38% 8%, #7DB0EB 0%, rgba(125, 176, 235, 0) 70%),
    radial-gradient(52% 90% at 96% 92%, #92CBEB 0%, rgba(146, 203, 235, 0) 68%),
    linear-gradient(112deg, #82B0E6 0%, #5F96DE 44%, #4D83D6 74%, #75AAE6 100%);
}

[data-rtc-pill] {
  background-color: var(--rtc-pill-bg);
}
[data-rtc-pill]:hover {
  background-color: var(--rtc-pill-bg-hover);
}
[data-rtc-fab] {
  background-color: var(--rtc-fab-bg);
}
[data-rtc-fab]:hover {
  background-color: var(--rtc-fab-bg-hover);
}
[data-rtc-row]:hover [data-rtc-circle="unchecked"] {
  border-color: var(--rtc-circle-unchecked-hover);
}
`;

export const RemindersTaskCard = React.forwardRef<
  HTMLDivElement,
  RemindersTaskCardProps
>(function RemindersTaskCard(
  {
    headerTitle = 'Reminders',
    time = '14:17',
    showTimestamp = true,
    doneLabel = 'Done',
    heading = 'Tasks for Today',
    tasks: controlledTasks,
    defaultTasks = DEFAULT_REMINDER_TASKS,
    onTasksChange,
    onToggleTask,
    onAddTask,
    onDone,
    allowAdd = true,
    addPlaceholder = 'Add a new task...',
    accentPreset = 'amber',
    theme = 'auto',
    className,
    style,
    ...props
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const headingId = React.useId();
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [internalTasks, setInternalTasks] = React.useState<ReminderTaskItem[]>(
    () => defaultTasks
  );
  const [isAdding, setIsAdding] = React.useState(false);
  const [draftLabel, setDraftLabel] = React.useState('');
  const [hideCompleted, setHideCompleted] = React.useState(false);

  const isControlled = controlledTasks !== undefined;
  const tasks = isControlled ? controlledTasks : internalTasks;

  const commitTasks = React.useCallback(
    (next: ReminderTaskItem[]) => {
      if (!isControlled) {
        setInternalTasks(next);
      }
      onTasksChange?.(next);
    },
    [isControlled, onTasksChange]
  );

  const handleToggle = React.useCallback(
    (taskId: string) => {
      let toggledItem: ReminderTaskItem | undefined;
      const next = tasks.map((item) => {
        if (item.id !== taskId) return item;
        toggledItem = { ...item, completed: !item.completed };
        return toggledItem;
      });
      commitTasks(next);
      if (toggledItem) {
        onToggleTask?.(toggledItem);
      }
    },
    [tasks, commitTasks, onToggleTask]
  );

  const handleSubmitNewTask = React.useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      const trimmed = draftLabel.trim();
      if (!trimmed) {
        setIsAdding(false);
        return;
      }
      const newTask: ReminderTaskItem = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: trimmed,
        completed: false,
      };
      commitTasks([...tasks, newTask]);
      onAddTask?.(newTask);
      setDraftLabel('');
      setIsAdding(false);
    },
    [draftLabel, tasks, commitTasks, onAddTask]
  );

  const handleDoneClick = React.useCallback(() => {
    if (isAdding) {
      if (draftLabel.trim()) {
        handleSubmitNewTask();
      } else {
        setIsAdding(false);
      }
      return;
    }
    onDone?.(tasks);
    setHideCompleted((prev) => !prev);
  }, [isAdding, draftLabel, handleSubmitNewTask, onDone, tasks]);

  const handleFabClick = React.useCallback(() => {
    setIsAdding((prev) => {
      const next = !prev;
      if (!next) {
        setDraftLabel('');
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    if (isAdding) {
      const frame = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [isAdding]);

  const visibleTasks = React.useMemo(
    () => (hideCompleted ? tasks.filter((t) => !t.completed) : tasks),
    [tasks, hideCompleted]
  );

  const springTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 520, damping: 34, mass: 0.8 };

  const softEase = prefersReducedMotion
    ? { duration: 0.01 }
    : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      ref={ref}
      data-rtc-root=""
      data-rtc-theme={theme}
      data-rtc-accent={accentPreset}
      aria-labelledby={headingId}
      className={cn(
        'relative w-full max-w-[400px] overflow-hidden rounded-[46px] font-sans antialiased select-none',
        className
      )}
      style={{
        background: 'var(--rtc-header-gradient)',
        boxShadow: 'var(--rtc-shadow)',
        ...style,
      }}
      {...props}
    >
      <style>{SCOPED_STYLES}</style>

      {/* Top warm gradient header */}
      <div className="relative z-10 flex items-center justify-between px-8 pt-7 pb-10">
        <div className="min-w-0 pr-3">
          <div
            className="truncate text-base font-medium leading-tight tracking-tight"
            style={{ color: 'var(--rtc-header-title)' }}
          >
            {headerTitle}
          </div>
          {showTimestamp && time ? (
            <div
              className="mt-0.5 text-xs font-medium tabular-nums tracking-tight"
              style={{ color: 'var(--rtc-header-sub)' }}
            >
              {time}
            </div>
          ) : null}
        </div>

        <motion.button
          type="button"
          data-rtc-pill=""
          onClick={handleDoneClick}
          aria-pressed={!isAdding && hideCompleted}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          transition={springTransition}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full px-4 py-1.5 text-xs font-medium tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
          style={{
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: 'var(--rtc-pill-border)',
            color: 'var(--rtc-pill-text)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        >
          {!isAdding && hideCompleted ? 'Show all' : doneLabel}
        </motion.button>
      </div>

      {/* Overlapping cream task sheet */}
      <div
        className="relative z-20 -mt-4 min-h-[296px] rounded-t-[32px] px-8 pt-7 pb-8"
        style={{
          backgroundColor: 'var(--rtc-sheet-bg)',
          boxShadow: 'inset 0 1px 0 var(--rtc-sheet-border)',
        }}
      >
        <h2
          id={headingId}
          className="text-2xl font-bold leading-tight tracking-tight"
          style={{ color: 'var(--rtc-heading)' }}
        >
          {heading}
        </h2>

        <ul className="mt-5 flex flex-col gap-3.5 pr-12" aria-label={heading}>
          <AnimatePresence initial={false}>
            {visibleTasks.map((task) => (
              <motion.li
                key={task.id}
                layout={!prefersReducedMotion}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                }
                transition={softEase}
              >
                <button
                  type="button"
                  role="checkbox"
                  data-rtc-row=""
                  aria-checked={task.completed}
                  onClick={() => handleToggle(task.id)}
                  className="group flex w-full cursor-pointer items-center gap-3.5 rounded-lg py-0.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <motion.span
                    aria-hidden="true"
                    data-rtc-circle={task.completed ? 'checked' : 'unchecked'}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.86 }}
                    transition={springTransition}
                    className="relative flex size-[18px] shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: task.completed
                        ? 'var(--rtc-circle-checked-bg)'
                        : 'transparent',
                      borderWidth: '1.5px',
                      borderStyle: 'solid',
                      borderColor: task.completed
                        ? 'var(--rtc-circle-checked-bg)'
                        : 'var(--rtc-circle-unchecked-border)',
                    }}
                  >
                    <AnimatePresence initial={false}>
                      {task.completed ? (
                        <motion.svg
                          key="check"
                          viewBox="0 0 12 12"
                          fill="none"
                          className="size-2.5"
                          initial={
                            prefersReducedMotion
                              ? false
                              : { scale: 0.45, opacity: 0 }
                          }
                          animate={{ scale: 1, opacity: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { scale: 0.45, opacity: 0 }
                          }
                          transition={springTransition}
                        >
                          <path
                            d="M2.4 6.2L4.9 8.6L9.6 3.6"
                            stroke="var(--rtc-circle-checked-fg)"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </motion.svg>
                      ) : null}
                    </AnimatePresence>
                  </motion.span>

                  <span
                    className="text-sm font-normal leading-snug tracking-tight"
                    style={{
                      color: task.completed
                        ? 'var(--rtc-text-checked)'
                        : 'var(--rtc-text-unchecked)',
                    }}
                  >
                    {task.label}
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>

          {visibleTasks.length === 0 ? (
            <li
              className="py-2 text-sm"
              style={{ color: 'var(--rtc-text-unchecked)' }}
            >
              All tasks completed.
            </li>
          ) : null}
        </ul>

        {/* Inline add-task input */}
        <AnimatePresence initial={false}>
          {allowAdd && isAdding ? (
            <motion.form
              onSubmit={handleSubmitNewTask}
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, height: 0, marginTop: 0 }
              }
              animate={{ opacity: 1, height: 'auto', marginTop: 14 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, height: 0, marginTop: 0 }
              }
              transition={softEase}
              className="overflow-hidden pr-16"
            >
              <label htmlFor={inputId} className="sr-only">
                New task
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setDraftLabel('');
                    setIsAdding(false);
                  }
                }}
                placeholder={addPlaceholder}
                className="w-full rounded-xl px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{
                  backgroundColor: 'var(--rtc-input-bg)',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: 'var(--rtc-input-border)',
                  color: 'var(--rtc-heading)',
                }}
              />
            </motion.form>
          ) : null}
        </AnimatePresence>

        {/* Bottom-right floating add button */}
        {allowAdd ? (
          <motion.button
            type="button"
            data-rtc-fab=""
            onClick={handleFabClick}
            aria-label={isAdding ? 'Close new task input' : 'Add a new task'}
            aria-expanded={isAdding}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            transition={springTransition}
            className="absolute right-6 bottom-6 flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{
              borderWidth: '1.5px',
              borderStyle: 'solid',
              borderColor: 'var(--rtc-fab-border)',
              boxShadow: 'var(--rtc-fab-shadow)',
              color: 'var(--rtc-fab-icon)',
            }}
          >
            <motion.span
              animate={{ rotate: isAdding ? 45 : 0 }}
              transition={springTransition}
              className="flex items-center justify-center"
            >
              <Plus className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </motion.span>
          </motion.button>
        ) : null}
      </div>
    </div>
  );
});

RemindersTaskCard.displayName = 'RemindersTaskCard';

export { RemindersTaskCard as component, RemindersTaskCard as Component };
export default RemindersTaskCard;