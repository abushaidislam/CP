'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type InlineDurationInputSize = 'sm' | 'md' | 'lg';

export interface DurationValue {
  hours: number;
  minutes: number;
}

export interface InlineDurationInputProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'onChange' | 'defaultValue' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  /** Controlled hours value */
  hours?: number;
  /** Controlled minutes value */
  minutes?: number;
  /** Uncontrolled initial hours value */
  defaultHours?: number;
  /** Uncontrolled initial minutes value */
  defaultMinutes?: number;
  /** Called when the user confirms an updated duration */
  onChange?: (value: DurationValue) => void;
  /** Controlled editing state */
  editing?: boolean;
  /** Uncontrolled initial editing state */
  defaultEditing?: boolean;
  /** Called when editing mode toggles */
  onEditingChange?: (editing: boolean) => void;
  /** Minimum allowed hours */
  minHours?: number;
  /** Maximum allowed hours */
  maxHours?: number;
  /** Minimum allowed minutes */
  minMinutes?: number;
  /** Maximum allowed minutes */
  maxMinutes?: number;
  /** Unit label for hours */
  hoursLabel?: string;
  /** Unit label for minutes */
  minutesLabel?: string;
  /** Visual size preset */
  size?: InlineDurationInputSize;
  /** Disables editing and interaction */
  disabled?: boolean;
}

interface SizeMetrics {
  height: number;
  radius: number;
  gap: number;
  expandedFieldWidth: number;
  buttonWidth: number;
  fontSizeClass: string;
  iconSize: number;
  collapsedPadLeft: number;
  collapsedPadRight: number;
  expandedPadX: number;
  collapsedInnerGap: number;
  collapsedMiddlePadLeft: number;
  collapsedMiddlePadRight: number;
}

const SIZE_METRICS: Record<InlineDurationInputSize, SizeMetrics> = {
  sm: {
    height: 44,
    radius: 9,
    gap: 8,
    expandedFieldWidth: 88,
    buttonWidth: 44,
    fontSizeClass: 'text-base',
    iconSize: 16,
    collapsedPadLeft: 13,
    collapsedPadRight: 4,
    expandedPadX: 12,
    collapsedInnerGap: 4,
    collapsedMiddlePadLeft: 4,
    collapsedMiddlePadRight: 13,
  },
  md: {
    height: 54,
    radius: 10,
    gap: 10,
    expandedFieldWidth: 104,
    buttonWidth: 54,
    fontSizeClass: 'text-[19px]',
    iconSize: 18,
    collapsedPadLeft: 15,
    collapsedPadRight: 5,
    expandedPadX: 15,
    collapsedInnerGap: 5,
    collapsedMiddlePadLeft: 5,
    collapsedMiddlePadRight: 16,
  },
  lg: {
    height: 64,
    radius: 12,
    gap: 12,
    expandedFieldWidth: 122,
    buttonWidth: 64,
    fontSizeClass: 'text-[22px]',
    iconSize: 21,
    collapsedPadLeft: 18,
    collapsedPadRight: 6,
    expandedPadX: 18,
    collapsedInnerGap: 6,
    collapsedMiddlePadLeft: 6,
    collapsedMiddlePadRight: 19,
  },
};

function clampNumber(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

function SolidPencilIcon({ size, className }: { size: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.862 3.487a2.1 2.1 0 0 1 2.97 0l.681.681a2.1 2.1 0 0 1 0 2.97l-1.56 1.56-3.651-3.651 1.56-1.56ZM14.084 6.265 4.35 16a1.5 1.5 0 0 0-.38.65l-.91 3.318a.75.75 0 0 0 .922.922l3.318-.91a1.5 1.5 0 0 0 .65-.38l9.735-9.734-3.601-3.601Z" />
    </svg>
  );
}

function CheckmarkIcon({ size, className }: { size: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4.5 12.75 9.75 18 19.5 6.75" />
    </svg>
  );
}

export const InlineDurationInput = React.forwardRef<HTMLDivElement, InlineDurationInputProps>(
  function InlineDurationInput(
    {
      hours: controlledHours,
      minutes: controlledMinutes,
      defaultHours = 2,
      defaultMinutes = 30,
      onChange,
      editing: controlledEditing,
      defaultEditing = false,
      onEditingChange,
      minHours = 0,
      maxHours = 99,
      minMinutes = 0,
      maxMinutes = 59,
      hoursLabel = 'Hr.',
      minutesLabel = 'Min.',
      size = 'md',
      disabled = false,
      className,
      'aria-label': ariaLabel = 'Duration editor',
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = useReducedMotion();
    const rawId = React.useId();
    const baseId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

    const safeMinHours = Math.max(0, Math.trunc(minHours));
    const safeMaxHours = Math.max(safeMinHours, Math.trunc(maxHours));
    const safeMinMinutes = Math.max(0, Math.trunc(minMinutes));
    const safeMaxMinutes = Math.max(safeMinMinutes, Math.trunc(maxMinutes));

    const [internalHours, setInternalHours] = React.useState<number>(() =>
      clampNumber(defaultHours, safeMinHours, safeMaxHours)
    );
    const [internalMinutes, setInternalMinutes] = React.useState<number>(() =>
      clampNumber(defaultMinutes, safeMinMinutes, safeMaxMinutes)
    );
    const [internalEditing, setInternalEditing] = React.useState<boolean>(defaultEditing);

    const isHoursControlled = controlledHours !== undefined;
    const isMinutesControlled = controlledMinutes !== undefined;
    const isEditingControlled = controlledEditing !== undefined;

    const committedHours = clampNumber(
      isHoursControlled ? controlledHours : internalHours,
      safeMinHours,
      safeMaxHours
    );
    const committedMinutes = clampNumber(
      isMinutesControlled ? controlledMinutes : internalMinutes,
      safeMinMinutes,
      safeMaxMinutes
    );
    const isEditing = !disabled && (isEditingControlled ? controlledEditing : internalEditing);

    const [draftHours, setDraftHours] = React.useState<string>(String(committedHours));
    const [draftMinutes, setDraftMinutes] = React.useState<string>(String(committedMinutes));

    const hoursInputRef = React.useRef<HTMLInputElement>(null);
    const minutesInputRef = React.useRef<HTMLInputElement>(null);
    const actionButtonRef = React.useRef<HTMLButtonElement>(null);

    React.useEffect(() => {
      if (!isEditing) {
        setDraftHours(String(committedHours));
        setDraftMinutes(String(committedMinutes));
      }
    }, [committedHours, committedMinutes, isEditing]);

    const metrics = SIZE_METRICS[size] ?? SIZE_METRICS.md;

    const springTransition = prefersReducedMotion
      ? { duration: 0.01 }
      : {
          type: 'spring' as const,
          stiffness: 330,
          damping: 23,
          mass: 0.9,
        };

    const iconTransition = prefersReducedMotion
      ? { duration: 0.01 }
      : {
          duration: 0.18,
          ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
        };

    const setEditingState = React.useCallback(
      (next: boolean) => {
        if (!isEditingControlled) {
          setInternalEditing(next);
        }
        onEditingChange?.(next);
      },
      [isEditingControlled, onEditingChange]
    );

    const openEditor = React.useCallback(
      (focusTarget?: 'hours' | 'minutes') => {
        if (disabled) return;
        setDraftHours(String(committedHours));
        setDraftMinutes(String(committedMinutes));
        setEditingState(true);
        if (focusTarget) {
          requestAnimationFrame(() => {
            const target =
              focusTarget === 'hours' ? hoursInputRef.current : minutesInputRef.current;
            if (target) {
              target.focus();
              const len = target.value.length;
              target.setSelectionRange(len, len);
            }
          });
        }
      },
      [committedHours, committedMinutes, disabled, setEditingState]
    );

    const commitEdits = React.useCallback(
      (restoreButtonFocus = false) => {
        const parsedHours =
          draftHours.trim() === ''
            ? safeMinHours
            : clampNumber(Number.parseInt(draftHours, 10), safeMinHours, safeMaxHours);
        const parsedMinutes =
          draftMinutes.trim() === ''
            ? safeMinMinutes
            : clampNumber(Number.parseInt(draftMinutes, 10), safeMinMinutes, safeMaxMinutes);

        if (!isHoursControlled) {
          setInternalHours(parsedHours);
        }
        if (!isMinutesControlled) {
          setInternalMinutes(parsedMinutes);
        }

        setDraftHours(String(parsedHours));
        setDraftMinutes(String(parsedMinutes));

        if (parsedHours !== committedHours || parsedMinutes !== committedMinutes) {
          onChange?.({ hours: parsedHours, minutes: parsedMinutes });
        }

        setEditingState(false);

        if (restoreButtonFocus) {
          requestAnimationFrame(() => {
            actionButtonRef.current?.focus();
          });
        }
      },
      [
        committedHours,
        committedMinutes,
        draftHours,
        draftMinutes,
        isHoursControlled,
        isMinutesControlled,
        onChange,
        safeMaxHours,
        safeMaxMinutes,
        safeMinHours,
        safeMinMinutes,
        setEditingState,
      ]
    );

    const cancelEdits = React.useCallback(() => {
      setDraftHours(String(committedHours));
      setDraftMinutes(String(committedMinutes));
      setEditingState(false);
      requestAnimationFrame(() => {
        actionButtonRef.current?.focus();
      });
    }, [committedHours, committedMinutes, setEditingState]);

    const handleNumericChange = (
      raw: string,
      maxVal: number,
      setter: React.Dispatch<React.SetStateAction<string>>
    ) => {
      const digitsOnly = raw.replace(/\D/g, '');
      if (digitsOnly === '') {
        setter('');
        return;
      }
      const maxDigits = Math.max(2, String(maxVal).length);
      const trimmed = digitsOnly.slice(0, maxDigits);
      const numeric = Number.parseInt(trimmed, 10);
      if (numeric > maxVal) {
        setter(String(maxVal));
      } else {
        setter(String(numeric));
      }
    };

    const handleFieldKeyDown = (
      e: React.KeyboardEvent<HTMLInputElement>,
      field: 'hours' | 'minutes'
    ) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitEdits(true);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelEdits();
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const delta = e.key === 'ArrowUp' ? 1 : -1;
        if (field === 'hours') {
          const current = draftHours === '' ? safeMinHours : Number.parseInt(draftHours, 10);
          setDraftHours(String(clampNumber(current + delta, safeMinHours, safeMaxHours)));
        } else {
          const current = draftMinutes === '' ? safeMinMinutes : Number.parseInt(draftMinutes, 10);
          setDraftMinutes(String(clampNumber(current + delta, safeMinMinutes, safeMaxMinutes)));
        }
      }
    };

    const maxHoursChars = Math.max(1, String(committedHours).length);
    const maxMinutesChars = Math.max(1, String(committedMinutes).length);

    return (
      <motion.div
        ref={ref}
        role="group"
        aria-label={ariaLabel}
        animate={{ gap: isEditing ? metrics.gap : 0 }}
        transition={springTransition}
        className={cn(
          'inline-flex items-center select-none font-sans',
          disabled && 'opacity-50 pointer-events-none',
          className
        )}
        {...rest}
      >
        {/* Hours Segment */}
        <motion.div
          animate={{
            width: isEditing ? metrics.expandedFieldWidth : 'auto',
            borderTopLeftRadius: metrics.radius,
            borderBottomLeftRadius: metrics.radius,
            borderTopRightRadius: isEditing ? metrics.radius : 0,
            borderBottomRightRadius: isEditing ? metrics.radius : 0,
            paddingLeft: isEditing ? metrics.expandedPadX : metrics.collapsedPadLeft,
            paddingRight: isEditing ? metrics.expandedPadX : metrics.collapsedPadRight,
          }}
          transition={springTransition}
          style={{ height: metrics.height }}
          onClick={() => {
            if (!isEditing) {
              openEditor('hours');
            } else {
              hoursInputRef.current?.focus();
            }
          }}
          className={cn(
            'relative flex items-center justify-between overflow-hidden bg-muted dark:bg-muted',
            isEditing ? 'cursor-text' : 'cursor-pointer',
            'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-1 has-[:focus-visible]:ring-offset-background'
          )}
        >
          <div
            className="relative flex items-center min-w-0 flex-1"
            style={{ marginRight: isEditing ? 6 : metrics.collapsedInnerGap }}
          >
            {isEditing ? (
              <input
                ref={hoursInputRef}
                id={`${baseId}-hours`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="Hours"
                value={draftHours}
                disabled={disabled}
                onChange={(e) => handleNumericChange(e.target.value, safeMaxHours, setDraftHours)}
                onKeyDown={(e) => handleFieldKeyDown(e, 'hours')}
                className={cn(
                  'w-full min-w-0 bg-transparent font-semibold tracking-tight text-foreground dark:text-foreground tabular-nums outline-none caret-foreground',
                  metrics.fontSizeClass
                )}
              />
            ) : (
              <span
                className={cn(
                  'font-semibold tracking-tight text-foreground dark:text-foreground tabular-nums whitespace-nowrap',
                  metrics.fontSizeClass
                )}
                style={{ minWidth: `${maxHoursChars}ch` }}
              >
                {committedHours}
              </span>
            )}
          </div>
          <span
            className={cn(
              'shrink-0 font-medium tracking-tight text-muted-foreground dark:text-muted-foreground opacity-75 pointer-events-none whitespace-nowrap',
              metrics.fontSizeClass
            )}
          >
            {hoursLabel}
          </span>
        </motion.div>

        {/* Minutes Segment */}
        <motion.div
          animate={{
            width: isEditing ? metrics.expandedFieldWidth : 'auto',
            borderRadius: isEditing ? metrics.radius : 0,
            paddingLeft: isEditing ? metrics.expandedPadX : metrics.collapsedMiddlePadLeft,
            paddingRight: isEditing ? metrics.expandedPadX : metrics.collapsedMiddlePadRight,
          }}
          transition={springTransition}
          style={{ height: metrics.height }}
          onClick={() => {
            if (!isEditing) {
              openEditor('minutes');
            } else {
              minutesInputRef.current?.focus();
            }
          }}
          className={cn(
            'relative flex items-center justify-between overflow-hidden bg-muted dark:bg-muted',
            isEditing ? 'cursor-text' : 'cursor-pointer',
            'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-1 has-[:focus-visible]:ring-offset-background'
          )}
        >
          <div
            className="relative flex items-center min-w-0 flex-1"
            style={{ marginRight: isEditing ? 6 : metrics.collapsedInnerGap }}
          >
            {isEditing ? (
              <input
                ref={minutesInputRef}
                id={`${baseId}-minutes`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="Minutes"
                value={draftMinutes}
                disabled={disabled}
                onChange={(e) =>
                  handleNumericChange(e.target.value, safeMaxMinutes, setDraftMinutes)
                }
                onKeyDown={(e) => handleFieldKeyDown(e, 'minutes')}
                className={cn(
                  'w-full min-w-0 bg-transparent font-semibold tracking-tight text-foreground dark:text-foreground tabular-nums outline-none caret-foreground',
                  metrics.fontSizeClass
                )}
              />
            ) : (
              <span
                className={cn(
                  'font-semibold tracking-tight text-foreground dark:text-foreground tabular-nums whitespace-nowrap',
                  metrics.fontSizeClass
                )}
                style={{ minWidth: `${maxMinutesChars}ch` }}
              >
                {committedMinutes}
              </span>
            )}
          </div>
          <span
            className={cn(
              'shrink-0 font-medium tracking-tight text-muted-foreground dark:text-muted-foreground opacity-75 pointer-events-none whitespace-nowrap',
              metrics.fontSizeClass
            )}
          >
            {minutesLabel}
          </span>
        </motion.div>

        {/* Action Segment (Edit / Confirm) */}
        <motion.button
          ref={actionButtonRef}
          type="button"
          disabled={disabled}
          aria-label={isEditing ? 'Save duration' : 'Edit duration'}
          aria-pressed={isEditing}
          onClick={() => {
            if (isEditing) {
              commitEdits(false);
            } else {
              openEditor();
            }
          }}
          animate={{
            borderTopLeftRadius: isEditing ? metrics.radius : 0,
            borderBottomLeftRadius: isEditing ? metrics.radius : 0,
            borderTopRightRadius: metrics.radius,
            borderBottomRightRadius: metrics.radius,
          }}
          transition={springTransition}
          style={{ width: metrics.buttonWidth, height: metrics.height }}
          className={cn(
            'group relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-muted dark:bg-muted cursor-pointer outline-none',
            'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background'
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {isEditing ? (
              <motion.span
                key="check"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.65, filter: 'blur(4px)' }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, filter: 'blur(0px)' }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.65, filter: 'blur(4px)' }
                }
                whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                transition={iconTransition}
                className="inline-flex items-center justify-center text-foreground dark:text-foreground"
              >
                <CheckmarkIcon size={metrics.iconSize} />
              </motion.span>
            ) : (
              <motion.span
                key="pencil"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.65, filter: 'blur(4px)' }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, filter: 'blur(0px)' }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.65, filter: 'blur(4px)' }
                }
                whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                transition={iconTransition}
                className="inline-flex items-center justify-center text-muted-foreground dark:text-muted-foreground group-hover:text-foreground dark:group-hover:text-foreground"
              >
                <SolidPencilIcon size={metrics.iconSize} />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </motion.div>
    );
  }
);

export const component = InlineDurationInput;
export const Component = InlineDurationInput;
export default InlineDurationInput;