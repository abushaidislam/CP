'use client';

import * as React from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type MorphingCreateMenuSize = 'sm' | 'md' | 'lg';
export type MorphingCreateMenuVariant = 'obsidian' | 'adaptive';

export interface CreateMenuItem {
  /** Unique identifier for the action */
  id: string;
  /** Visible label displayed beneath the icon */
  label: string;
  /** Custom icon node; falls back to built-in icon if omitted */
  icon?: React.ReactNode;
  /** Optional disabled state for individual action */
  disabled?: boolean;
}

export interface MorphingCreateMenuProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'onSelect' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  /** Action items rendered in the 3-column grid */
  items?: CreateMenuItem[];
  /** Label shown on the collapsed pill and expanded header */
  triggerLabel?: string;
  /** Controlled open state */
  open?: boolean;
  /** Uncontrolled initial open state */
  defaultOpen?: boolean;
  /** Called whenever open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Called when an action tile is clicked */
  onSelect?: (item: CreateMenuItem) => void;
  /** Automatically collapse after selecting an item */
  closeOnSelect?: boolean;
  /** Collapse when clicking outside the expanded card */
  closeOnOutsideClick?: boolean;
  /** Visual scale preset */
  size?: MorphingCreateMenuSize;
  /** Color surface preset: 'obsidian' matches the dark slate reference, 'adaptive' follows shadcn/ui light/dark tokens */
  variant?: MorphingCreateMenuVariant;
  /** Disables opening and interaction */
  disabled?: boolean;
}

interface SizeSpec {
  pillWidth: number;
  pillHeight: number;
  pillRadius: number;
  cardWidth: number;
  cardRadius: number;
  headerHeight: number;
  headerPadX: number;
  titleClass: string;
  plusSize: number;
  closeSize: number;
  closeIconSize: number;
  trayPad: number;
  tileHeight: number;
  tileRadius: number;
  iconSize: number;
  labelClass: string;
  gridGap: number;
}

const SIZE_SPECS: Record<MorphingCreateMenuSize, SizeSpec> = {
  sm: {
    pillWidth: 158,
    pillHeight: 50,
    pillRadius: 25,
    cardWidth: 308,
    cardRadius: 18,
    headerHeight: 46,
    headerPadX: 16,
    titleClass: 'text-[15px]',
    plusSize: 15,
    closeSize: 26,
    closeIconSize: 13,
    trayPad: 10,
    tileHeight: 68,
    tileRadius: 12,
    iconSize: 20,
    labelClass: 'text-[12.5px]',
    gridGap: 4,
  },
  md: {
    pillWidth: 184,
    pillHeight: 58,
    pillRadius: 29,
    cardWidth: 356,
    cardRadius: 20,
    headerHeight: 52,
    headerPadX: 20,
    titleClass: 'text-[17px]',
    plusSize: 17,
    closeSize: 28,
    closeIconSize: 14,
    trayPad: 12,
    tileHeight: 78,
    tileRadius: 13,
    iconSize: 23,
    labelClass: 'text-[13.5px]',
    gridGap: 6,
  },
  lg: {
    pillWidth: 212,
    pillHeight: 66,
    pillRadius: 33,
    cardWidth: 404,
    cardRadius: 24,
    headerHeight: 58,
    headerPadX: 24,
    titleClass: 'text-[19px]',
    plusSize: 19,
    closeSize: 32,
    closeIconSize: 15,
    trayPad: 14,
    tileHeight: 88,
    tileRadius: 15,
    iconSize: 26,
    labelClass: 'text-[15px]',
    gridGap: 8,
  },
};

function PlusIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function CloseIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function FolderActionIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.4a2 2 0 0 1 1.5.68l1.1 1.24a2 2 0 0 0 1.5.68H18a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 18 19.6H6A2.5 2.5 0 0 1 3.5 17.1V7.5Z" />
    </svg>
  );
}

function TasksActionIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="8.5" y="3" width="7" height="3.2" rx="1.2" />
      <path d="M8.5 4.8H7a2 2 0 0 0-2 2v12.2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.8a2 2 0 0 0-2-2h-1.5" />
      <path d="M9 11h.01M12.2 11H16M9 14.5h.01M12.2 14.5H16M9 18h.01M12.2 18H16" />
    </svg>
  );
}

function NoteActionIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 20h10a2 2 0 0 0 2-2v-1H10v1a2 2 0 0 1-2 2Z" />
      <path d="M18 17V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v1a1 1 0 0 0 1 1h2" />
      <path d="M7 4v14a2 2 0 0 0 2 2" />
      <path d="M10.5 8.5h4.5M10.5 12h4.5" />
    </svg>
  );
}

function GoalActionIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 4.5h10v5.5a5 5 0 0 1-10 0V4.5Z" />
      <path d="M7 6.5H4.8a1.3 1.3 0 0 0-1.3 1.3v.9a3.3 3.3 0 0 0 3.3 3.3H7" />
      <path d="M17 6.5h2.2a1.3 1.3 0 0 1 1.3 1.3v.9a3.3 3.3 0 0 1-3.3 3.3H17" />
      <path d="M12 15v4M8.5 19.5h7" />
    </svg>
  );
}

function MilestoneActionIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5.5 20.5V4.5" />
      <path d="M5.5 5.2c2.2-1.1 4.5-1.1 6.5 0s4.3 1.1 6.5 0v8.6c-2.2 1.1-4.5 1.1-6.5 0s-4.3-1.1-6.5 0" />
    </svg>
  );
}

function ReminderActionIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3.5v3M16 3.5v3M4.5 9.2h15" />
      <path d="M11 19.5H6.5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3.5" />
      <path d="M13.5 15.5a3.5 3.5 0 0 1 5.8-1.4l.7.7M20.5 12.5v2.3h-2.3" />
      <path d="M20.5 17.5a3.5 3.5 0 0 1-5.8 1.4l-.7-.7M13.5 20.5v-2.3h2.3" />
    </svg>
  );
}

function renderDefaultIcon(id: string, size: number): React.ReactNode {
  switch (id) {
    case 'project':
      return <FolderActionIcon size={size} />;
    case 'tasks':
      return <TasksActionIcon size={size} />;
    case 'note':
      return <NoteActionIcon size={size} />;
    case 'goal':
      return <GoalActionIcon size={size} />;
    case 'milestone':
      return <MilestoneActionIcon size={size} />;
    case 'reminder':
      return <ReminderActionIcon size={size} />;
    default:
      return <FolderActionIcon size={size} />;
  }
}

export const DEFAULT_CREATE_MENU_ITEMS: CreateMenuItem[] = [
  { id: 'project', label: 'Project' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'note', label: 'Note' },
  { id: 'goal', label: 'Goal' },
  { id: 'milestone', label: 'Milestone' },
  { id: 'reminder', label: 'Reminder' },
];

export const MorphingCreateMenu = React.forwardRef<HTMLDivElement, MorphingCreateMenuProps>(
  function MorphingCreateMenu(
    {
      items = DEFAULT_CREATE_MENU_ITEMS,
      triggerLabel = 'Create New',
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      onSelect,
      closeOnSelect = true,
      closeOnOutsideClick = true,
      size = 'md',
      variant = 'obsidian',
      disabled = false,
      className,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = useReducedMotion();
    const rawId = React.useId();
    const baseId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

    const [internalOpen, setInternalOpen] = React.useState<boolean>(defaultOpen);
    const isControlled = controlledOpen !== undefined;
    const isOpen = !disabled && (isControlled ? controlledOpen : internalOpen);

    const containerRef = React.useRef<HTMLDivElement>(null);
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

    const spec = SIZE_SPECS[size] ?? SIZE_SPECS.md;
    const isAdaptive = variant === 'adaptive';

    const rowCount = Math.max(1, Math.ceil(items.length / 3));
    const computedCardHeight =
      spec.headerHeight +
      spec.trayPad * 2 +
      rowCount * spec.tileHeight +
      Math.max(0, rowCount - 1) * spec.gridGap;

    const setOpenState = React.useCallback(
      (next: boolean, restoreFocus = false) => {
        if (disabled && next) return;
        if (!isControlled) {
          setInternalOpen(next);
        }
        onOpenChange?.(next);
        if (!next && restoreFocus) {
          requestAnimationFrame(() => {
            triggerRef.current?.focus();
          });
        }
      },
      [disabled, isControlled, onOpenChange]
    );

    React.useImperativeHandle(ref, () => containerRef.current as HTMLDivElement, []);

    React.useEffect(() => {
      if (!isOpen) return;

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          setOpenState(false, true);
        }
      };

      const handlePointerDown = (event: PointerEvent) => {
        if (!closeOnOutsideClick) return;
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
          setOpenState(false, false);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('pointerdown', handlePointerDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('pointerdown', handlePointerDown);
      };
    }, [closeOnOutsideClick, isOpen, setOpenState]);

    const morphSpring = prefersReducedMotion
      ? { duration: 0.01 }
      : {
          type: 'spring' as const,
          stiffness: 350,
          damping: 24,
          mass: 0.9,
        };

    const trayTransition = prefersReducedMotion
      ? { duration: 0.01 }
      : {
          type: 'spring' as const,
          stiffness: 370,
          damping: 28,
          mass: 0.85,
        };

    const closeBtnTransition = prefersReducedMotion
      ? { duration: 0.01 }
      : {
          duration: 0.18,
          delay: isOpen ? 0.04 : 0,
          ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
        };

    const handleGridKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      const cols = 3;
      const total = items.length;
      let nextIndex = -1;

      if (event.key === 'ArrowRight') nextIndex = (index + 1) % total;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + total) % total;
      else if (event.key === 'ArrowDown') nextIndex = (index + cols) % total;
      else if (event.key === 'ArrowUp') nextIndex = (index - cols + total) % total;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = total - 1;

      if (nextIndex >= 0) {
        event.preventDefault();
        itemRefs.current[nextIndex]?.focus();
      }
    };

    const shellSurfaceClass = isAdaptive
      ? 'bg-card text-card-foreground border border-border shadow-sm'
      : 'bg-[#383942] text-[#f5f5f8] border border-transparent dark:border-border';

    const traySurfaceClass = isAdaptive
      ? 'bg-muted text-foreground border-t border-border'
      : 'bg-[#4c4c58] text-[#e8e8f0] border-t border-[#5b5b69]';

    const closeBtnClass = isAdaptive
      ? 'bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground'
      : 'bg-[#4d4d59] text-[#dcdce6] hover:bg-[#5a5a68] hover:text-white';

    const tileHoverClass = isAdaptive
      ? 'hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground'
      : 'hover:bg-[#41414d] hover:text-white focus-visible:bg-[#41414d] focus-visible:text-white';

    return (
      <LayoutGroup id={`${baseId}-morph-group`}>
        <div
          ref={containerRef}
          className={cn(
            'relative inline-flex items-center justify-center font-sans tabular-nums select-none',
            disabled && 'opacity-50 pointer-events-none',
            className
          )}
          {...rest}
        >
          <motion.div
            initial={false}
            animate={{
              width: isOpen ? spec.cardWidth : spec.pillWidth,
              height: isOpen ? computedCardHeight : spec.pillHeight,
              borderRadius: isOpen ? spec.cardRadius : spec.pillRadius,
            }}
            transition={morphSpring}
            className={cn(
              'relative flex max-w-[calc(100vw-2rem)] flex-col overflow-hidden',
              shellSurfaceClass
            )}
          >
            {/* Unified Header / Collapsed Trigger */}
            <div
              style={{
                height: isOpen ? spec.headerHeight : spec.pillHeight,
                paddingLeft: isOpen ? spec.headerPadX : 0,
                paddingRight: isOpen ? spec.headerPadX : 0,
              }}
              className={cn(
                'relative flex w-full shrink-0 items-center',
                isOpen ? 'justify-start' : 'justify-center'
              )}
            >
              {!isOpen && (
                <button
                  ref={triggerRef}
                  type="button"
                  disabled={disabled}
                  aria-expanded={false}
                  aria-controls={`${baseId}-panel`}
                  aria-label={triggerLabel}
                  onClick={() => setOpenState(true)}
                  className={cn(
                    'absolute inset-0 z-10 cursor-pointer rounded-full outline-none',
                    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset'
                  )}
                />
              )}

              <motion.span
                layout="position"
                transition={morphSpring}
                className={cn(
                  'pointer-events-none inline-flex items-center gap-2 font-normal tracking-[-0.01em] whitespace-nowrap',
                  spec.titleClass
                )}
              >
                <PlusIcon size={spec.plusSize} />
                <span>{triggerLabel}</span>
              </motion.span>

              <div
                style={{ right: spec.headerPadX - 4 }}
                className="pointer-events-none absolute inset-y-0 flex items-center"
              >
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.button
                      key="close-btn"
                      type="button"
                      aria-label="Close create menu"
                      onClick={() => setOpenState(false, true)}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
                      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                      transition={closeBtnTransition}
                      style={{ width: spec.closeSize, height: spec.closeSize }}
                      className={cn(
                        'pointer-events-auto inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-150 outline-none',
                        'focus-visible:ring-2 focus-visible:ring-ring',
                        closeBtnClass
                      )}
                    >
                      <CloseIcon size={spec.closeIconSize} />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Nested Inner Action Tray */}
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key="action-tray"
                  id={`${baseId}-panel`}
                  role="region"
                  aria-label={`${triggerLabel} options`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 12, scale: 0.96 }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 1, y: 0, scale: 1 }
                  }
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 8, scale: 0.96 }
                  }
                  transition={trayTransition}
                  style={{
                    borderRadius: spec.cardRadius,
                    padding: spec.trayPad,
                  }}
                  className={cn('w-full flex-1', traySurfaceClass)}
                >
                  <div
                    role="menu"
                    aria-label={triggerLabel}
                    style={{ gap: spec.gridGap }}
                    className="grid grid-cols-3"
                  >
                    {items.map((item, idx) => (
                      <motion.button
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        whileTap={
                          prefersReducedMotion || item.disabled ? undefined : { scale: 0.96 }
                        }
                        onKeyDown={(e) => handleGridKeyDown(e, idx)}
                        onClick={() => {
                          if (item.disabled) return;
                          onSelect?.(item);
                          if (closeOnSelect) {
                            setOpenState(false, true);
                          }
                        }}
                        style={{
                          height: spec.tileHeight,
                          borderRadius: spec.tileRadius,
                        }}
                        className={cn(
                          'flex cursor-pointer flex-col items-center justify-center gap-2 px-2 outline-none transition-colors duration-150 ease-out',
                          'focus-visible:ring-2 focus-visible:ring-ring',
                          tileHoverClass,
                          item.disabled && 'opacity-40 pointer-events-none'
                        )}
                      >
                        <span className="flex items-center justify-center">
                          {item.icon ?? renderDefaultIcon(item.id, spec.iconSize)}
                        </span>
                        <span
                          className={cn(
                            'font-normal leading-none tracking-[-0.01em] whitespace-nowrap',
                            spec.labelClass
                          )}
                        >
                          {item.label}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </LayoutGroup>
    );
  }
);

export const component = MorphingCreateMenu;
export const Component = MorphingCreateMenu;
export default MorphingCreateMenu;