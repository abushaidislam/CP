'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import { LoaderIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const DEFAULT_SANDBOX_STEPS = [
  'Initializing sandbox environment',
  'Hydrating sandbox ESM dependencies',
  'Rendering live component preview',
] as const;

export type SandboxStepLoaderSize = 'sm' | 'md' | 'lg';
export type SandboxStepLoaderVariant = 'minimal' | 'card';
export type SandboxStepLoaderOrientation = 'vertical' | 'horizontal';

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
  /** Ordered loading messages displayed alongside or beneath the spinner. */
  steps?: readonly string[];
  /** Controlled active step index. Omit to cycle automatically. */
  activeStep?: number;
  /** Initial step index in uncontrolled mode. */
  defaultStep?: number;
  /** Duration in milliseconds before advancing to the next step. */
  intervalMs?: number;
  /** Whether automatic cycling loops back to the first step. */
  loop?: boolean;
  /** Pauses automatic step progression when true. */
  paused?: boolean;
  /** Visual scale for the spinner and step label. */
  size?: SandboxStepLoaderSize;
  /** Surface presentation style using official shadcn/ui tokens. */
  variant?: SandboxStepLoaderVariant;
  /** Layout direction for the spinner and animated step text. */
  orientation?: SandboxStepLoaderOrientation;
  /** Enables subtle optical blur during word flip transitions. */
  blur?: boolean;
  /** Stagger delay in milliseconds between animated words. */
  staggerMs?: number;
  /** Enter animation duration in milliseconds per word. */
  durationMs?: number;
  /** Optional custom spinner or icon element replacing the default Spinner. */
  icon?: React.ReactNode;
  /** Callback fired whenever the active step changes. */
  onStepChange?: (index: number, label: string) => void;
  /** Callback fired once when non-looping playback reaches the final step. */
  onComplete?: () => void;
  /** Additional classes applied to the default Spinner icon. */
  spinnerClassName?: string;
  /** Additional classes applied to the step text row. */
  textClassName?: string;
}

const SIZE_STYLES: Record<
  SandboxStepLoaderSize,
  {
    verticalGap: string;
    horizontalGap: string;
    spinner: string;
    text: string;
    slotHeight: string;
  }
> = {
  sm: {
    verticalGap: 'gap-2.5',
    horizontalGap: 'gap-2',
    spinner: 'size-4',
    text: 'text-xs',
    slotHeight: 'h-5',
  },
  md: {
    verticalGap: 'gap-3',
    horizontalGap: 'gap-2.5',
    spinner: 'size-4',
    text: 'text-sm',
    slotHeight: 'h-6',
  },
  lg: {
    verticalGap: 'gap-3.5',
    horizontalGap: 'gap-3',
    spinner: 'size-5',
    text: 'text-base',
    slotHeight: 'h-7',
  },
};

const ENTER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EXIT_EASE: [number, number, number, number] = [0.4, 0, 1, 1];

const REDUCED_WORD_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.16 } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};

export const SandboxStepLoader = React.forwardRef<
  HTMLDivElement,
  SandboxStepLoaderProps
>(function SandboxStepLoader(
  {
    steps = DEFAULT_SANDBOX_STEPS,
    activeStep,
    defaultStep = 0,
    intervalMs = 2200,
    loop = true,
    paused = false,
    size = 'md',
    variant = 'minimal',
    orientation = 'vertical',
    blur = true,
    staggerMs = 45,
    durationMs = 340,
    icon,
    onStepChange,
    onComplete,
    spinnerClassName,
    textClassName,
    className,
    ...props
  },
  ref,
) {
  const prefersReducedMotion = useReducedMotion();
  const safeSteps = steps.length > 0 ? steps : DEFAULT_SANDBOX_STEPS;
  const isControlled = typeof activeStep === 'number';
  const [internalIndex, setInternalIndex] = React.useState(() =>
    Math.max(0, Math.min(defaultStep, Math.max(0, safeSteps.length - 1))),
  );

  const onStepChangeRef = React.useRef(onStepChange);
  const onCompleteRef = React.useRef(onComplete);
  const hasCompletedRef = React.useRef(false);

  React.useEffect(() => {
    onStepChangeRef.current = onStepChange;
  }, [onStepChange]);

  React.useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const clampedIndex = React.useMemo(() => {
    const raw = isControlled ? activeStep : internalIndex;
    if (safeSteps.length === 0) return 0;
    return ((raw % safeSteps.length) + safeSteps.length) % safeSteps.length;
  }, [activeStep, internalIndex, isControlled, safeSteps.length]);

  React.useEffect(() => {
    if (loop) {
      hasCompletedRef.current = false;
    }
  }, [loop, safeSteps]);

  React.useEffect(() => {
    if (isControlled || paused || safeSteps.length <= 1) return;
    const clampedDelay = Math.max(600, intervalMs);

    const timer = window.setInterval(() => {
      setInternalIndex((prev) => {
        if (prev >= safeSteps.length - 1) {
          if (!loop) {
            if (!hasCompletedRef.current) {
              hasCompletedRef.current = true;
              onCompleteRef.current?.();
            }
            return prev;
          }
          return 0;
        }
        return prev + 1;
      });
    }, clampedDelay);

    return () => window.clearInterval(timer);
  }, [isControlled, paused, intervalMs, loop, safeSteps.length]);

  React.useEffect(() => {
    onStepChangeRef.current?.(clampedIndex, safeSteps[clampedIndex] ?? '');
  }, [clampedIndex, safeSteps]);

  const scale = SIZE_STYLES[size];
  const currentMessage = safeSteps[clampedIndex] ?? '';
  const words = React.useMemo(
    () => currentMessage.trim().split(/\s+/).filter(Boolean),
    [currentMessage],
  );

  const lineVariants = React.useMemo<Variants>(() => {
    const enterStagger = Math.max(0.015, staggerMs / 1000);
    const exitStagger = Math.max(0.01, enterStagger * 0.65);
    return {
      hidden: {},
      visible: {
        transition: {
          staggerChildren: enterStagger,
          delayChildren: 0.14,
        },
      },
      exit: {
        transition: {
          staggerChildren: exitStagger,
          staggerDirection: 1,
        },
      },
    };
  }, [staggerMs]);

  const wordVariants = React.useMemo<Variants>(() => {
    const enterDuration = Math.max(0.15, durationMs / 1000);
    const exitDuration = Math.max(0.12, enterDuration * 0.6);
    const blurValue = blur ? 'blur(4px)' : 'blur(0px)';
    return {
      hidden: {
        opacity: 0,
        y: 8,
        rotateX: -28,
        filter: blurValue,
      },
      visible: {
        opacity: 1,
        y: 0,
        rotateX: 0,
        filter: 'blur(0px)',
        transition: {
          duration: enterDuration,
          ease: ENTER_EASE,
        },
      },
      exit: {
        opacity: 0,
        y: -8,
        rotateX: 28,
        filter: blurValue,
        transition: {
          duration: exitDuration,
          ease: EXIT_EASE,
        },
      },
    };
  }, [blur, durationMs]);

  const isHorizontal = orientation === 'horizontal';

  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        'inline-flex items-center justify-center select-none',
        isHorizontal
          ? cn('flex-row text-left', scale.horizontalGap)
          : cn('flex-col text-center', scale.verticalGap),
        variant === 'card' &&
          'rounded-xl border border-border bg-card px-8 py-7 text-card-foreground shadow-sm dark:border-border dark:bg-card dark:shadow-none',
        className,
      )}
      {...props}
    >
      <span className="sr-only">{currentMessage}</span>

      <div className="flex shrink-0 items-center justify-center">
        {icon ?? (
          <Spinner
            aria-hidden="true"
            className={cn(
              scale.spinner,
              'text-foreground dark:text-foreground',
              paused && 'animate-none',
              spinnerClassName,
            )}
          />
        )}
      </div>

      <div
        aria-hidden="true"
        className={cn(
          'relative overflow-hidden [perspective:800px]',
          isHorizontal
            ? 'min-w-[240px] sm:min-w-[270px]'
            : 'w-full min-w-[260px] max-w-full sm:min-w-[300px]',
          scale.slotHeight,
        )}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={`${clampedIndex}-${currentMessage}`}
            variants={prefersReducedMotion ? undefined : lineVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              'absolute inset-0 flex items-center gap-[0.28em] font-sans font-medium tracking-tight tabular-nums text-muted-foreground dark:text-muted-foreground whitespace-nowrap',
              isHorizontal ? 'justify-start' : 'justify-center',
              scale.text,
              textClassName,
            )}
          >
            {words.map((word, wordIndex) => (
              <motion.span
                key={`${clampedIndex}-${wordIndex}-${word}`}
                variants={
                  prefersReducedMotion ? REDUCED_WORD_VARIANTS : wordVariants
                }
                style={{
                  transformOrigin: '50% 50%',
                  backfaceVisibility: 'hidden',
                }}
                className="inline-block"
              >
                {word}
              </motion.span>
            ))}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
});

SandboxStepLoader.displayName = 'SandboxStepLoader';

export { SandboxStepLoader as component, SandboxStepLoader as Component };
export default SandboxStepLoader;
