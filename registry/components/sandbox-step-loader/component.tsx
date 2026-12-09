'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LoaderIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const DEFAULT_SANDBOX_STEPS = [
  'Initializing sandbox environment',
  'Hydrating sandbox ESM dependencies',
  'Rendering live component preview',
] as const;

export type SandboxStepLoaderSize = 'sm' | 'md' | 'lg';
export type SandboxStepLoaderVariant = 'minimal' | 'card';

export interface SpinnerProps extends React.ComponentProps<'svg'> {}

export function Spinner({ className, ...props }: SpinnerProps) {
  return (
    <LoaderIcon
      role="status"
      aria-label="Loading"
      className={cn('size-4 animate-spin motion-reduce:animate-none', className)}
      {...props}
    />
  );
}

export interface SandboxStepLoaderProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Ordered loading messages displayed beneath the spinner. */
  steps?: readonly string[];
  /** Optional controlled step index. Omit to cycle automatically. */
  activeStep?: number;
  /** Duration in milliseconds before advancing to the next step. */
  intervalMs?: number;
  /** Whether automatic cycling loops back to the first step. */
  loop?: boolean;
  /** Visual scale for the spinner and step label. */
  size?: SandboxStepLoaderSize;
  /** Surface presentation style using official shadcn/ui tokens. */
  variant?: SandboxStepLoaderVariant;
  /** Displays subtle monochrome step indicator bars beneath the label. */
  showProgress?: boolean;
  /** Callback fired whenever the visible step changes. */
  onStepChange?: (index: number, label: string) => void;
  /** Additional classes applied to the Spinner icon. */
  spinnerClassName?: string;
}

const SIZE_STYLES: Record<
  SandboxStepLoaderSize,
  {
    gap: string;
    spinner: string;
    text: string;
    slotHeight: string;
    bar: string;
  }
> = {
  sm: {
    gap: 'gap-2.5',
    spinner: 'size-4',
    text: 'text-xs',
    slotHeight: 'min-h-5',
    bar: 'h-0.5 w-4',
  },
  md: {
    gap: 'gap-3',
    spinner: 'size-5',
    text: 'text-sm',
    slotHeight: 'min-h-6',
    bar: 'h-1 w-5',
  },
  lg: {
    gap: 'gap-3.5',
    spinner: 'size-6',
    text: 'text-base',
    slotHeight: 'min-h-7',
    bar: 'h-1 w-6',
  },
};

const FLIP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SandboxStepLoader = React.forwardRef<
  HTMLDivElement,
  SandboxStepLoaderProps
>(function SandboxStepLoader(
  {
    steps = DEFAULT_SANDBOX_STEPS,
    activeStep,
    intervalMs = 2200,
    loop = true,
    size = 'md',
    variant = 'minimal',
    showProgress = true,
    onStepChange,
    spinnerClassName,
    className,
    ...props
  },
  ref,
) {
  const prefersReducedMotion = useReducedMotion();
  const safeSteps = steps.length > 0 ? steps : DEFAULT_SANDBOX_STEPS;
  const isControlled = typeof activeStep === 'number';
  const [internalIndex, setInternalIndex] = React.useState(0);

  const clampedIndex = React.useMemo(() => {
    const raw = isControlled ? activeStep : internalIndex;
    if (safeSteps.length === 0) return 0;
    return ((raw % safeSteps.length) + safeSteps.length) % safeSteps.length;
  }, [activeStep, internalIndex, isControlled, safeSteps.length]);

  React.useEffect(() => {
    if (isControlled || safeSteps.length <= 1) return;
    const clampedDelay = Math.max(600, intervalMs);

    const timer = window.setInterval(() => {
      setInternalIndex((prev) => {
        if (prev >= safeSteps.length - 1) {
          return loop ? 0 : prev;
        }
        return prev + 1;
      });
    }, clampedDelay);

    return () => window.clearInterval(timer);
  }, [isControlled, intervalMs, loop, safeSteps.length]);

  React.useEffect(() => {
    onStepChange?.(clampedIndex, safeSteps[clampedIndex] ?? '');
  }, [clampedIndex, onStepChange, safeSteps]);

  const scale = SIZE_STYLES[size];
  const currentMessage = safeSteps[clampedIndex] ?? '';

  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        'inline-flex flex-col items-center justify-center text-center select-none',
        scale.gap,
        variant === 'card' &&
          'rounded-xl border border-border bg-card px-8 py-7 text-card-foreground shadow-sm dark:border-border dark:bg-card dark:shadow-none',
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-center">
        <Spinner
          aria-hidden="true"
          className={cn(
            scale.spinner,
            'text-foreground dark:text-foreground',
            spinnerClassName,
          )}
        />
      </div>

      <div
        className={cn(
          'relative flex w-full min-w-[240px] max-w-full items-center justify-center overflow-hidden sm:min-w-[280px] [perspective:600px]',
          scale.slotHeight,
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={`${clampedIndex}-${currentMessage}`}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, rotateX: -72, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, rotateX: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -10, rotateX: 72, scale: 0.96 }
            }
            transition={{
              duration: prefersReducedMotion ? 0.16 : 0.36,
              ease: FLIP_EASE,
            }}
            style={{
              transformOrigin: '50% 50%',
              backfaceVisibility: 'hidden',
            }}
            className={cn(
              'inline-block font-sans font-medium tracking-tight tabular-nums text-muted-foreground dark:text-muted-foreground',
              scale.text,
            )}
          >
            {currentMessage}
          </motion.span>
        </AnimatePresence>
      </div>

      {showProgress && safeSteps.length > 1 ? (
        <div
          aria-hidden="true"
          className="mt-0.5 flex items-center justify-center gap-1.5"
        >
          {safeSteps.map((step, index) => {
            const isActive = index === clampedIndex;
            const isCompleted = index < clampedIndex;
            return (
              <span
                key={`${index}-${step}`}
                className={cn(
                  'rounded-full transition-opacity duration-300',
                  scale.bar,
                  isActive
                    ? 'bg-foreground opacity-100'
                    : isCompleted
                      ? 'bg-foreground opacity-40'
                      : 'bg-muted opacity-100',
                )}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
});

SandboxStepLoader.displayName = 'SandboxStepLoader';

export { SandboxStepLoader as component, SandboxStepLoader as Component };
export default SandboxStepLoader;