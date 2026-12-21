'use client';

import * as React from 'react';
import { motion, useReducedMotion, useAnimationControls } from 'framer-motion';
import { cn } from '@/lib/utils';

export type SparkleShimmerTheme = 'auto' | 'light' | 'dark';
export type SparkleShimmerTrigger = 'hover' | 'loop' | 'press';
export type SparkleBlendMode = 'difference' | 'hard-light' | 'normal';

export interface SparkleShimmerButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  label?: string;
  theme?: SparkleShimmerTheme;
  shimmerTrigger?: SparkleShimmerTrigger;
  showSparkles?: boolean;
  sweepDuration?: number;
  borderWidth?: number;
  blendMode?: SparkleBlendMode;
}

const FOUR_POINT_STAR_PATH =
  'M12.5 0C13.3 7.6 17.4 11.7 25 12.5C17.4 13.3 13.3 17.4 12.5 25C11.7 17.4 7.6 13.3 0 12.5C7.6 11.7 11.7 7.6 12.5 0Z';

const SparkleStar = React.memo(function SparkleStar({
  className,
  size = 22,
  blendMode = 'difference',
  reducedMotion,
  active,
  restingRotate,
  delay = 0,
}: {
  className?: string;
  size?: number;
  blendMode?: SparkleBlendMode;
  reducedMotion: boolean;
  active: boolean;
  restingRotate: number;
  delay?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn('pointer-events-none select-none', className)}
      style={{
        width: size,
        height: size,
        mixBlendMode: blendMode,
      }}
    >
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 25 25"
        fill="none"
        initial={false}
        animate={
          reducedMotion
            ? { scale: 1, rotate: restingRotate, opacity: 1 }
            : active
              ? {
                  scale: [1, 1.24, 0.94, 1],
                  rotate: [restingRotate, restingRotate + 22, restingRotate - 6, restingRotate],
                  opacity: [1, 1, 0.92, 1],
                }
              : { scale: 1, rotate: restingRotate, opacity: 1 }
        }
        transition={{
          duration: 0.56,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="block h-full w-full"
      >
        <path d={FOUR_POINT_STAR_PATH} fill="var(--ssb-sparkle)" />
      </motion.svg>
    </span>
  );
});

const SparkleShimmerButton = React.forwardRef<HTMLButtonElement, SparkleShimmerButtonProps>(
  function SparkleShimmerButton(
    {
      label = "Let's Party!",
      children,
      theme = 'auto',
      shimmerTrigger = 'hover',
      showSparkles = true,
      sweepDuration = 0.72,
      borderWidth = 1,
      blendMode = 'difference',
      className,
      disabled = false,
      type = 'button',
      onClick,
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) {
    const rawId = React.useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const prefersReducedMotion = useReducedMotion() ?? false;
    const sweepControls = useAnimationControls();
    const [isActive, setIsActive] = React.useState(false);
    const [isHovered, setIsHovered] = React.useState(false);
    const pulseTimerRef = React.useRef<number | null>(null);

    const clampedDuration = Math.min(2, Math.max(0.25, Number(sweepDuration) || 0.72));
    const clampedBorder = Math.min(3, Math.max(1, Number(borderWidth) || 1));

    const triggerSweep = React.useCallback(() => {
      if (disabled || prefersReducedMotion) return;
      setIsActive(true);
      void sweepControls.start({
        x: ['-80%', '80%'],
        opacity: [0, 0.96, 0.96, 0],
        transition: {
          duration: clampedDuration,
          ease: [0.22, 1, 0.36, 1],
          times: [0, 0.14, 0.84, 1],
        },
      });
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      pulseTimerRef.current = window.setTimeout(() => {
        setIsActive(false);
      }, Math.round(clampedDuration * 1000));
    }, [clampedDuration, disabled, prefersReducedMotion, sweepControls]);

    React.useEffect(() => {
      return () => {
        if (pulseTimerRef.current !== null) {
          window.clearTimeout(pulseTimerRef.current);
        }
      };
    }, []);

    React.useEffect(() => {
      if (disabled || prefersReducedMotion || shimmerTrigger !== 'loop') return;
      const initial = window.setTimeout(() => {
        triggerSweep();
      }, 280);
      const interval = window.setInterval(() => {
        triggerSweep();
      }, Math.max(2200, Math.round(clampedDuration * 1000) + 1800));
      return () => {
        window.clearTimeout(initial);
        window.clearInterval(interval);
      };
    }, [clampedDuration, disabled, prefersReducedMotion, shimmerTrigger, triggerSweep]);

    const handleMouseEnter = (event: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovered(true);
      if (shimmerTrigger === 'hover' || shimmerTrigger === 'loop') {
        triggerSweep();
      }
      onMouseEnter?.(event);
    };

    const handleMouseLeave = (event: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovered(false);
      onMouseLeave?.(event);
    };

    const handleFocus = (event: React.FocusEvent<HTMLButtonElement>) => {
      setIsHovered(true);
      if (shimmerTrigger === 'hover' || shimmerTrigger === 'loop') {
        triggerSweep();
      }
      onFocus?.(event);
    };

    const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
      setIsHovered(false);
      onBlur?.(event);
    };

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      triggerSweep();
      onClick?.(event);
    };

    const resolvedContent = children ?? label;

    return (
      <div
        data-ssb-id={safeId}
        data-ssb-theme={theme}
        className="ssb-scope relative inline-flex items-center justify-center p-2"
      >
        <style>{`
          .ssb-scope {
            --ssb-bg: #020202;
            --ssb-fg: #ffffff;
            --ssb-border: #ffffff;
            --ssb-gloss: #ffffff;
            --ssb-sparkle: #ffffff;
            --ssb-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.42), 0 0 0 1px rgba(0, 0, 0, 0.12);
            --ssb-shadow-hover: 0 12px 28px -10px rgba(0, 0, 0, 0.54), 0 0 0 1px rgba(0, 0, 0, 0.2);
          }
          .ssb-scope[data-ssb-theme="dark"] {
            --ssb-shadow: 0 10px 26px -12px rgba(0, 0, 0, 0.85);
            --ssb-shadow-hover: 0 14px 32px -12px rgba(255, 255, 255, 0.22);
          }
          .ssb-scope[data-ssb-theme="light"] {
            --ssb-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.14);
            --ssb-shadow-hover: 0 12px 26px -8px rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(0, 0, 0, 0.22);
          }
          @media (prefers-color-scheme: dark) {
            .ssb-scope[data-ssb-theme="auto"] {
              --ssb-shadow: 0 10px 26px -12px rgba(0, 0, 0, 0.85);
              --ssb-shadow-hover: 0 14px 32px -12px rgba(255, 255, 255, 0.22);
            }
          }
        `}</style>

        <div className="relative inline-flex items-center justify-center">
          <motion.button
            ref={ref}
            type={type}
            disabled={disabled}
            onClick={handleClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onFocus={handleFocus}
            onBlur={handleBlur}
            whileHover={disabled || prefersReducedMotion ? undefined : { scale: 1.02 }}
            whileTap={disabled || prefersReducedMotion ? undefined : { scale: 0.965 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.6 }}
            style={{
              backgroundColor: 'var(--ssb-bg)',
              color: 'var(--ssb-fg)',
              borderColor: 'var(--ssb-border)',
              borderWidth: clampedBorder,
              borderStyle: 'solid',
              boxShadow: isHovered ? 'var(--ssb-shadow-hover)' : 'var(--ssb-shadow)',
            }}
            className={cn(
              'relative inline-flex h-[43px] min-w-[124px] cursor-pointer items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium tracking-tight tabular-nums whitespace-nowrap select-none outline-none',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              'disabled:cursor-not-allowed disabled:opacity-50',
              className
            )}
            {...rest}
          >
            {/* Clipped diagonal double-bar gloss shimmer */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
            >
              <motion.span
                initial={{ x: '-80%', opacity: 0 }}
                animate={sweepControls}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span
                  className="flex h-[74px] items-center gap-[3px]"
                  style={{ transform: 'rotate(26deg)' }}
                >
                  <span
                    className="block h-full w-[7px] rounded-[1px]"
                    style={{ backgroundColor: 'var(--ssb-gloss)', opacity: 0.9 }}
                  />
                  <span
                    className="block h-full w-[2px] rounded-[1px]"
                    style={{ backgroundColor: 'var(--ssb-gloss)', opacity: 0.7 }}
                  />
                </span>
              </motion.span>
            </span>

            <span className="relative z-10 inline-flex items-center justify-center">
              {resolvedContent}
            </span>
          </motion.button>

          {showSparkles && (
            <>
              <SparkleStar
                size={22}
                blendMode={blendMode}
                reducedMotion={prefersReducedMotion}
                active={isActive}
                restingRotate={-12}
                delay={0}
                className="absolute -top-2 -left-1.5 z-20"
              />
              <SparkleStar
                size={22}
                blendMode={blendMode}
                reducedMotion={prefersReducedMotion}
                active={isActive}
                restingRotate={12}
                delay={0.08}
                className="absolute -right-1.5 -bottom-2 z-20"
              />
            </>
          )}
        </div>
      </div>
    );
  }
);

SparkleShimmerButton.displayName = 'SparkleShimmerButton';

export { SparkleShimmerButton };
export const component = SparkleShimmerButton;
export const Component = SparkleShimmerButton;
export default SparkleShimmerButton;