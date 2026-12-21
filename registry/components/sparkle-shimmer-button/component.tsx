'use client';

import * as React from 'react';
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useAnimationControls,
  useMotionValue,
  useSpring,
  useMotionTemplate,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export type SparkleShimmerTheme = 'auto' | 'light' | 'dark';
export type SparkleShimmerTrigger = 'hover' | 'loop' | 'press';
export type SparkleBlendMode = 'difference' | 'hard-light' | 'normal';
export type SparkleShimmerPreset = 'obsidian' | 'chrome' | 'champagne' | 'graphite-lime';
export type SparkleShimmerSize = 'sm' | 'md' | 'lg';
export type SparkleShimmerStatus = 'idle' | 'loading' | 'success';

export interface SparkleShimmerButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onClick'
  > {
  label?: string;
  loadingLabel?: string;
  successLabel?: string;
  preset?: SparkleShimmerPreset;
  size?: SparkleShimmerSize;
  status?: SparkleShimmerStatus;
  simulateAsync?: boolean;
  theme?: SparkleShimmerTheme;
  shimmerTrigger?: SparkleShimmerTrigger;
  showSparkles?: boolean;
  magnetic?: boolean;
  sweepDuration?: number;
  borderWidth?: number;
  blendMode?: SparkleBlendMode;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | Promise<unknown>;
}

const FOUR_POINT_STAR_PATH =
  'M12 0C12.35 8.1 15.9 11.65 24 12C15.9 12.35 12.35 15.9 12 24C11.65 15.9 8.1 12.35 0 12C8.1 11.65 11.65 8.1 12 0Z';

const MAGNETIC_SPRING = { stiffness: 320, damping: 24, mass: 0.5 };
const SPOTLIGHT_SPRING = { stiffness: 380, damping: 32, mass: 0.4 };

const SIZE_CONFIG: Record<
  SparkleShimmerSize,
  {
    buttonClass: string;
    outerPrimary: number;
    outerSecondary: number;
    innerPrimary: number;
    innerSecondary: number;
    outerTLClass: string;
    outerBRClass: string;
    innerTLClass: string;
    innerBRClass: string;
    iconSize: number;
  }
> = {
  sm: {
    buttonClass: 'h-[36px] min-w-[114px] px-5 py-2 text-xs',
    outerPrimary: 12,
    outerSecondary: 10,
    innerPrimary: 6,
    innerSecondary: 5,
    outerTLClass: 'top-[1px] left-[13px]',
    outerBRClass: 'right-[13px] bottom-[1px]',
    innerTLClass: 'top-[8px] left-[17px]',
    innerBRClass: 'right-[17px] bottom-[8px]',
    iconSize: 13,
  },
  md: {
    buttonClass: 'h-[44px] min-w-[132px] px-6 py-2.5 text-sm',
    outerPrimary: 14,
    outerSecondary: 12,
    innerPrimary: 7,
    innerSecondary: 6,
    outerTLClass: 'top-[1.5px] left-[15px]',
    outerBRClass: 'right-[15px] bottom-[1.5px]',
    innerTLClass: 'top-[9px] left-[20px]',
    innerBRClass: 'right-[20px] bottom-[9px]',
    iconSize: 15,
  },
  lg: {
    buttonClass: 'h-[52px] min-w-[158px] px-7 py-3 text-base',
    outerPrimary: 16,
    outerSecondary: 14,
    innerPrimary: 8,
    innerSecondary: 7,
    outerTLClass: 'top-[2px] left-[19px]',
    outerBRClass: 'right-[19px] bottom-[2px]',
    innerTLClass: 'top-[11px] left-[24px]',
    innerBRClass: 'right-[24px] bottom-[11px]',
    iconSize: 17,
  },
};

const SparkleStar = React.memo(function SparkleStar({
  className,
  size = 13,
  fillVar = 'var(--ssb-sparkle)',
  reducedMotion,
  sweepTick = 0,
  burstTick = 0,
  restingRotate = 0,
  delay = 0,
  opacity = 1,
}: {
  className?: string;
  size?: number;
  fillVar?: string;
  reducedMotion: boolean;
  sweepTick?: number;
  burstTick?: number;
  restingRotate?: number;
  delay?: number;
  opacity?: number;
}) {
  const starControls = useAnimationControls();
  const prevSweepRef = React.useRef(0);
  const prevBurstRef = React.useRef(0);

  React.useEffect(() => {
    if (reducedMotion) {
      starControls.set({ scale: 1, rotate: restingRotate, opacity: 1 });
      return;
    }

    const burstChanged = burstTick > 0 && burstTick !== prevBurstRef.current;
    const sweepChanged = sweepTick > 0 && sweepTick !== prevSweepRef.current;
    prevBurstRef.current = burstTick;
    prevSweepRef.current = sweepTick;

    if (burstChanged) {
      void starControls.start({
        scale: [1, 1.44, 0.88, 1],
        rotate: [restingRotate, restingRotate + 90, restingRotate + 90, restingRotate],
        opacity: [1, 1, 0.9, 1],
        transition: {
          duration: 0.54,
          delay,
          ease: [0.22, 1, 0.36, 1],
        },
      });
    } else if (sweepChanged) {
      void starControls.start({
        scale: [1, 1.26, 0.92, 1],
        rotate: [restingRotate, restingRotate + 90, restingRotate + 90, restingRotate],
        opacity: [1, 1, 0.88, 1],
        transition: {
          duration: 0.62,
          delay,
          ease: [0.22, 1, 0.36, 1],
        },
      });
    }
  }, [burstTick, delay, reducedMotion, restingRotate, starControls, sweepTick]);

  return (
    <span
      aria-hidden="true"
      className={cn('pointer-events-none block select-none', className)}
      style={{
        width: size,
        height: size,
        opacity,
      }}
    >
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        initial={{ scale: 1, rotate: restingRotate, opacity: 1 }}
        animate={starControls}
        className="block h-full w-full"
      >
        <path d={FOUR_POINT_STAR_PATH} fill={fillVar} />
      </motion.svg>
    </span>
  );
});

const StatusSpinner = React.memo(function StatusSpinner({
  size,
  reducedMotion,
}: {
  size: number;
  reducedMotion: boolean;
}) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      animate={reducedMotion ? { rotate: 0 } : { rotate: 360 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 0.85, ease: 'linear', repeat: Infinity }
      }
      className="shrink-0"
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeOpacity="0.24"
      />
      <path
        d="M8 2a6 6 0 0 1 6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </motion.svg>
  );
});

const StatusCheckmark = React.memo(function StatusCheckmark({
  size,
  reducedMotion,
}: {
  size: number;
  reducedMotion: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <motion.path
        d="M3.2 8.4L6.4 11.6L12.8 4.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
});

const SparkleShimmerButton = React.forwardRef<HTMLButtonElement, SparkleShimmerButtonProps>(
  function SparkleShimmerButton(
    {
      label = "Let's Party!",
      loadingLabel = 'Sparking...',
      successLabel = 'Ready!',
      children,
      preset = 'obsidian',
      size = 'md',
      status: controlledStatus,
      simulateAsync = false,
      theme = 'auto',
      shimmerTrigger = 'hover',
      showSparkles = true,
      magnetic = true,
      sweepDuration = 0.72,
      borderWidth = 1,
      blendMode,
      className,
      disabled = false,
      type = 'button',
      onClick,
      onMouseEnter,
      onMouseLeave,
      onMouseMove,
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
    const rippleControls = useAnimationControls();

    const [internalStatus, setInternalStatus] = React.useState<SparkleShimmerStatus>('idle');
    const [isHovered, setIsHovered] = React.useState(false);
    const [sweepTick, setSweepTick] = React.useState(0);
    const [burstTick, setBurstTick] = React.useState(0);

    const isMountedRef = React.useRef(true);
    const statusTimersRef = React.useRef<number[]>([]);
    const internalBtnRef = React.useRef<HTMLButtonElement | null>(null);
    const prevStatusRef = React.useRef<SparkleShimmerStatus>('idle');

    const resolvedStatus: SparkleShimmerStatus = controlledStatus ?? internalStatus;
    const isBusy = resolvedStatus === 'loading';
    const isInteractiveBlocked = disabled || isBusy;

    const sizeConfig = SIZE_CONFIG[size] ?? SIZE_CONFIG.md;
    const resolvedOuterBlend: SparkleBlendMode =
      blendMode ?? (preset === 'obsidian' ? 'difference' : 'normal');

    const setMergedRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        internalBtnRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    // Zero-rerender magnetic pull motion values
    const magBtnX = useMotionValue(0);
    const magBtnY = useMotionValue(0);
    const magLabelX = useMotionValue(0);
    const magLabelY = useMotionValue(0);
    const magStarX = useMotionValue(0);
    const magStarY = useMotionValue(0);

    const springBtnX = useSpring(magBtnX, MAGNETIC_SPRING);
    const springBtnY = useSpring(magBtnY, MAGNETIC_SPRING);
    const springLabelX = useSpring(magLabelX, MAGNETIC_SPRING);
    const springLabelY = useSpring(magLabelY, MAGNETIC_SPRING);
    const springStarX = useSpring(magStarX, MAGNETIC_SPRING);
    const springStarY = useSpring(magStarY, MAGNETIC_SPRING);

    // Zero-rerender pointer-tracking specular spotlight
    const pointerX = useMotionValue(66);
    const pointerY = useMotionValue(21.5);
    const smoothPointerX = useSpring(pointerX, SPOTLIGHT_SPRING);
    const smoothPointerY = useSpring(pointerY, SPOTLIGHT_SPRING);

    const rimSpotlight = useMotionTemplate`radial-gradient(66px circle at ${smoothPointerX}px ${smoothPointerY}px, var(--ssb-rim-hot), var(--ssb-rim-mid) 48%, transparent 74%)`;
    const surfaceSheen = useMotionTemplate`radial-gradient(92px circle at ${smoothPointerX}px ${smoothPointerY}px, var(--ssb-sheen), transparent 72%)`;

    const clampedDuration = Math.min(2, Math.max(0.25, Number(sweepDuration) || 0.72));
    const clampedBorder = Math.min(3, Math.max(1, Number(borderWidth) || 1));
    const useMagneticTransform = magnetic && !prefersReducedMotion;
    const enableMagneticTracking = useMagneticTransform && !isInteractiveBlocked;

    const clearStatusTimers = React.useCallback(() => {
      for (const timer of statusTimersRef.current) {
        window.clearTimeout(timer);
      }
      statusTimersRef.current = [];
    }, []);

    const resetMagnetic = React.useCallback(() => {
      magBtnX.set(0);
      magBtnY.set(0);
      magLabelX.set(0);
      magLabelY.set(0);
      magStarX.set(0);
      magStarY.set(0);
    }, [magBtnX, magBtnY, magLabelX, magLabelY, magStarX, magStarY]);

    React.useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
        clearStatusTimers();
      };
    }, [clearStatusTimers]);

    React.useEffect(() => {
      if (!enableMagneticTracking) {
        resetMagnetic();
      }
    }, [enableMagneticTracking, resetMagnetic]);

    const triggerSweep = React.useCallback(() => {
      if (disabled || prefersReducedMotion) return;
      setSweepTick((t) => t + 1);
      void sweepControls.start({
        x: ['-90%', '90%'],
        opacity: [0, 0.96, 0.96, 0],
        transition: {
          duration: clampedDuration,
          ease: [0.22, 1, 0.36, 1],
          times: [0, 0.14, 0.84, 1],
        },
      });
    }, [clampedDuration, disabled, prefersReducedMotion, sweepControls]);

    const triggerShockwave = React.useCallback(() => {
      if (disabled || prefersReducedMotion) return;
      setBurstTick((t) => t + 1);
      rippleControls.set({ scale: 1, opacity: 0.65 });
      void rippleControls.start({
        scale: 1.15,
        opacity: 0,
        transition: {
          duration: 0.48,
          ease: [0.16, 1, 0.3, 1],
        },
      });
    }, [disabled, prefersReducedMotion, rippleControls]);

    React.useEffect(() => {
      if (resolvedStatus === 'success' && prevStatusRef.current !== 'success') {
        triggerSweep();
        triggerShockwave();
      }
      prevStatusRef.current = resolvedStatus;
    }, [resolvedStatus, triggerShockwave, triggerSweep]);

    React.useEffect(() => {
      if (disabled || prefersReducedMotion || shimmerTrigger !== 'loop') return;
      const initial = window.setTimeout(() => {
        if (isMountedRef.current) triggerSweep();
      }, 280);
      const interval = window.setInterval(() => {
        if (isMountedRef.current) triggerSweep();
      }, Math.max(2200, Math.round(clampedDuration * 1000) + 1800));
      return () => {
        window.clearTimeout(initial);
        window.clearInterval(interval);
      };
    }, [clampedDuration, disabled, prefersReducedMotion, shimmerTrigger, triggerSweep]);

    const handleMouseMove = (event: React.MouseEvent<HTMLButtonElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      pointerX.set(localX);
      pointerY.set(localY);

      if (enableMagneticTracking) {
        const normX = (localX / Math.max(1, rect.width) - 0.5) * 2;
        const normY = (localY / Math.max(1, rect.height) - 0.5) * 2;
        magBtnX.set(normX * 3.5);
        magBtnY.set(normY * 2.5);
        magLabelX.set(normX * 1.6);
        magLabelY.set(normY * 1.1);
        magStarX.set(normX * 5.2);
        magStarY.set(normY * 3.6);
      }

      onMouseMove?.(event);
    };

    const handleMouseEnter = (event: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovered(true);
      const rect = event.currentTarget.getBoundingClientRect();
      pointerX.set(event.clientX - rect.left);
      pointerY.set(event.clientY - rect.top);
      if (shimmerTrigger === 'hover' || shimmerTrigger === 'loop') {
        triggerSweep();
      }
      onMouseEnter?.(event);
    };

    const handleMouseLeave = (event: React.MouseEvent<HTMLButtonElement>) => {
      setIsHovered(false);
      resetMagnetic();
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
      resetMagnetic();
      onBlur?.(event);
    };

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (isInteractiveBlocked) {
        event.preventDefault();
        return;
      }

      triggerSweep();
      triggerShockwave();

      const result = onClick?.(event);

      if (controlledStatus === undefined) {
        if (result && typeof (result as Promise<unknown>).then === 'function') {
          clearStatusTimers();
          setInternalStatus('loading');
          (result as Promise<unknown>)
            .then(() => {
              if (!isMountedRef.current) return;
              setInternalStatus('success');
              const t = window.setTimeout(() => {
                if (isMountedRef.current) setInternalStatus('idle');
              }, 1600);
              statusTimersRef.current.push(t);
            })
            .catch(() => {
              if (!isMountedRef.current) return;
              setInternalStatus('idle');
            });
        } else if (simulateAsync) {
          clearStatusTimers();
          setInternalStatus('loading');
          const t1 = window.setTimeout(() => {
            if (!isMountedRef.current) return;
            setInternalStatus('success');
            const t2 = window.setTimeout(() => {
              if (isMountedRef.current) setInternalStatus('idle');
            }, 1500);
            statusTimersRef.current.push(t2);
          }, 950);
          statusTimersRef.current.push(t1);
        }
      }
    };

    const idleContent = children ?? label;
    const hasAsyncLabels = simulateAsync || controlledStatus !== undefined;

    return (
      <div
        data-ssb-id={safeId}
        data-ssb-theme={theme}
        data-ssb-preset={preset}
        className="ssb-scope relative inline-flex items-center justify-center p-3"
      >
        <style>{`
          .ssb-scope {
            --ssb-bg: #020202;
            --ssb-fg: #ffffff;
            --ssb-border: rgba(255, 255, 255, 0.88);
            --ssb-gloss: #ffffff;
            --ssb-sparkle: #ffffff;
            --ssb-sparkle-inner: #ffffff;
            --ssb-rim-hot: rgba(255, 255, 255, 1);
            --ssb-rim-mid: rgba(255, 255, 255, 0.25);
            --ssb-sheen: rgba(255, 255, 255, 0.14);
            --ssb-top-highlight: rgba(255, 255, 255, 0.28);
            --ssb-ripple: rgba(255, 255, 255, 0.55);
            --ssb-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.42), 0 0 0 1px rgba(0, 0, 0, 0.12);
            --ssb-shadow-hover: 0 14px 30px -10px rgba(0, 0, 0, 0.58), 0 0 0 1px rgba(0, 0, 0, 0.22);
          }
          .ssb-scope[data-ssb-theme="dark"] {
            --ssb-ripple: rgba(255, 255, 255, 0.65);
            --ssb-shadow: 0 10px 26px -12px rgba(0, 0, 0, 0.88);
            --ssb-shadow-hover: 0 14px 34px -12px rgba(255, 255, 255, 0.24);
          }
          .ssb-scope[data-ssb-theme="light"] {
            --ssb-ripple: rgba(9, 9, 11, 0.35);
            --ssb-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.14);
            --ssb-shadow-hover: 0 12px 28px -8px rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(0, 0, 0, 0.24);
          }
          @media (prefers-color-scheme: dark) {
            .ssb-scope[data-ssb-theme="auto"] {
              --ssb-ripple: rgba(255, 255, 255, 0.65);
              --ssb-shadow: 0 10px 26px -12px rgba(0, 0, 0, 0.88);
              --ssb-shadow-hover: 0 14px 34px -12px rgba(255, 255, 255, 0.24);
            }
          }

          /* Preset: Chrome */
          .ssb-scope[data-ssb-preset="chrome"] {
            --ssb-bg: linear-gradient(180deg, #fafafa 0%, #e4e4e7 52%, #c4c4cc 100%);
            --ssb-fg: #09090b;
            --ssb-border: rgba(24, 24, 27, 0.24);
            --ssb-gloss: #ffffff;
            --ssb-sparkle: #18181b;
            --ssb-sparkle-inner: #27272a;
            --ssb-rim-hot: rgba(255, 255, 255, 1);
            --ssb-rim-mid: rgba(24, 24, 27, 0.32);
            --ssb-sheen: rgba(255, 255, 255, 0.52);
            --ssb-top-highlight: rgba(255, 255, 255, 0.9);
            --ssb-ripple: rgba(113, 113, 122, 0.55);
            --ssb-shadow: 0 10px 24px -10px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.85);
            --ssb-shadow-hover: 0 14px 30px -10px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.95);
          }
          .ssb-scope[data-ssb-preset="chrome"][data-ssb-theme="dark"] {
            --ssb-border: rgba(255, 255, 255, 0.58);
            --ssb-shadow: 0 10px 28px -10px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.92);
            --ssb-shadow-hover: 0 14px 34px -10px rgba(255, 255, 255, 0.28), inset 0 1px 0 rgba(255, 255, 255, 1);
          }
          @media (prefers-color-scheme: dark) {
            .ssb-scope[data-ssb-preset="chrome"][data-ssb-theme="auto"] {
              --ssb-border: rgba(255, 255, 255, 0.58);
              --ssb-shadow: 0 10px 28px -10px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.92);
              --ssb-shadow-hover: 0 14px 34px -10px rgba(255, 255, 255, 0.28), inset 0 1px 0 rgba(255, 255, 255, 1);
            }
          }

          /* Preset: Champagne */
          .ssb-scope[data-ssb-preset="champagne"] {
            --ssb-bg: linear-gradient(180deg, #1a140f 0%, #0e0a07 100%);
            --ssb-fg: #fef6e4;
            --ssb-border: rgba(243, 217, 164, 0.72);
            --ssb-gloss: #fdecc8;
            --ssb-sparkle: #f3d9a4;
            --ssb-sparkle-inner: #fdecc8;
            --ssb-rim-hot: rgba(254, 243, 199, 1);
            --ssb-rim-mid: rgba(243, 217, 164, 0.35);
            --ssb-sheen: rgba(243, 217, 164, 0.16);
            --ssb-top-highlight: rgba(253, 236, 200, 0.34);
            --ssb-ripple: rgba(243, 217, 164, 0.55);
            --ssb-shadow: 0 10px 26px -10px rgba(24, 16, 8, 0.65);
            --ssb-shadow-hover: 0 14px 34px -10px rgba(243, 217, 164, 0.28);
          }

          /* Preset: Graphite-Lime */
          .ssb-scope[data-ssb-preset="graphite-lime"] {
            --ssb-bg: linear-gradient(180deg, #131712 0%, #090b08 100%);
            --ssb-fg: #f7fee7;
            --ssb-border: rgba(190, 242, 100, 0.76);
            --ssb-gloss: #d9f99d;
            --ssb-sparkle: #bef264;
            --ssb-sparkle-inner: #d9f99d;
            --ssb-rim-hot: rgba(217, 249, 157, 1);
            --ssb-rim-mid: rgba(163, 230, 53, 0.34);
            --ssb-sheen: rgba(190, 242, 100, 0.14);
            --ssb-top-highlight: rgba(217, 249, 157, 0.32);
            --ssb-ripple: rgba(190, 242, 100, 0.58);
            --ssb-shadow: 0 10px 26px -10px rgba(6, 12, 4, 0.72);
            --ssb-shadow-hover: 0 14px 34px -10px rgba(190, 242, 100, 0.28);
          }

          .ssb-rim-mask {
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: xor;
            mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            mask-composite: exclude;
          }

          @media (forced-colors: active) {
            .ssb-scope .ssb-btn {
              background: ButtonFace !important;
              color: ButtonText !important;
              border-color: ButtonBorder !important;
              box-shadow: none !important;
            }
            .ssb-scope .ssb-deco {
              display: none !important;
            }
          }
        `}</style>

        {/* External polite live region avoids partial/duplicate button-role announcements */}
        <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {resolvedStatus === 'loading'
            ? loadingLabel
            : resolvedStatus === 'success'
              ? successLabel
              : ''}
        </span>

        <motion.div
          className="relative inline-flex items-center justify-center"
          style={useMagneticTransform ? { x: springBtnX, y: springBtnY } : undefined}
        >
          {/* Click optical shockwave ring */}
          <motion.span
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0 }}
            animate={rippleControls}
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'var(--ssb-ripple)',
            }}
          />

          <motion.button
            ref={setMergedRef}
            type={type}
            disabled={disabled}
            aria-disabled={isBusy || undefined}
            aria-busy={isBusy}
            onClick={handleClick}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onFocus={handleFocus}
            onBlur={handleBlur}
            whileHover={isInteractiveBlocked || prefersReducedMotion ? undefined : { scale: 1.02 }}
            whileTap={isInteractiveBlocked || prefersReducedMotion ? undefined : { scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 440, damping: 28, mass: 0.55 }}
            style={{
              background: 'var(--ssb-bg)',
              color: 'var(--ssb-fg)',
              borderColor: 'var(--ssb-border)',
              borderWidth: clampedBorder,
              borderStyle: 'solid',
              boxShadow: isHovered ? 'var(--ssb-shadow-hover)' : 'var(--ssb-shadow)',
            }}
            className={cn(
              'ssb-btn relative inline-flex items-center justify-center rounded-full font-medium tracking-tight tabular-nums whitespace-nowrap select-none outline-none',
              isBusy ? 'cursor-wait' : 'cursor-pointer',
              sizeConfig.buttonClass,
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              'disabled:cursor-not-allowed disabled:opacity-55',
              className
            )}
            {...rest}
          >
            {/* Pointer-tracking specular rim spotlight synced to borderWidth */}
            {!prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                className="ssb-deco ssb-rim-mask pointer-events-none absolute rounded-full"
                style={{
                  inset: -clampedBorder,
                  padding: clampedBorder + 0.5,
                  backgroundImage: rimSpotlight,
                  opacity: isHovered ? 1 : 0,
                  transition: 'opacity 180ms ease-out',
                }}
              />
            )}

            {/* Clipped inner layer: pointer sheen + diagonal gloss sweep + inner companion stars */}
            <span
              aria-hidden="true"
              className="ssb-deco pointer-events-none absolute inset-0 overflow-hidden rounded-full"
            >
              {/* Subtle pointer-tracking surface sheen */}
              {!prefersReducedMotion && (
                <motion.span
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    backgroundImage: surfaceSheen,
                    opacity: isHovered ? 1 : 0,
                    transition: 'opacity 200ms ease-out',
                  }}
                />
              )}

              {/* Crisp top inner micro-highlight */}
              <span
                className="pointer-events-none absolute inset-x-4 top-0 h-[1px]"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, var(--ssb-top-highlight) 50%, transparent 100%)',
                }}
              />

              {/* Diagonal dual-bar gloss shimmer sweep */}
              <motion.span
                initial={{ x: '-90%', opacity: 0 }}
                animate={sweepControls}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span
                  className="flex h-[84px] items-center gap-[3px]"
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

              {showSparkles && (
                <>
                  {/* Top-left companion micro-star cleanly inside the button frame */}
                  <span
                    className={cn(
                      'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2',
                      sizeConfig.innerTLClass
                    )}
                  >
                    <SparkleStar
                      size={sizeConfig.innerPrimary}
                      fillVar="var(--ssb-sparkle-inner)"
                      reducedMotion={prefersReducedMotion}
                      sweepTick={sweepTick}
                      burstTick={burstTick}
                      restingRotate={0}
                      delay={0.05}
                      opacity={0.92}
                    />
                  </span>
                  {/* Bottom-right companion micro-star cleanly inside the button frame */}
                  <span
                    className={cn(
                      'pointer-events-none absolute translate-x-1/2 translate-y-1/2',
                      sizeConfig.innerBRClass
                    )}
                  >
                    <SparkleStar
                      size={sizeConfig.innerSecondary}
                      fillVar="var(--ssb-sparkle-inner)"
                      reducedMotion={prefersReducedMotion}
                      sweepTick={sweepTick}
                      burstTick={burstTick}
                      restingRotate={0}
                      delay={0.12}
                      opacity={0.88}
                    />
                  </span>
                </>
              )}
            </span>

            {/* Parallax state-aware label layer with zero-jump inline-grid width lock */}
            <motion.span
              className="relative z-10 inline-grid place-items-center"
              style={useMagneticTransform ? { x: springLabelX, y: springLabelY } : undefined}
            >
              {/* Invisible width spacers lock pill width across idle/loading/success */}
              <span
                aria-hidden="true"
                className="invisible pointer-events-none [grid-area:1/1] inline-flex items-center justify-center"
              >
                {idleContent}
              </span>
              {hasAsyncLabels && (
                <>
                  <span
                    aria-hidden="true"
                    className="invisible pointer-events-none [grid-area:1/1] inline-flex items-center gap-1.5"
                  >
                    <StatusSpinner size={sizeConfig.iconSize} reducedMotion />
                    <span>{loadingLabel}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="invisible pointer-events-none [grid-area:1/1] inline-flex items-center gap-1.5"
                  >
                    <StatusCheckmark size={sizeConfig.iconSize} reducedMotion />
                    <span>{successLabel}</span>
                  </span>
                </>
              )}

              <AnimatePresence mode="popLayout" initial={false}>
                {resolvedStatus === 'loading' ? (
                  <motion.span
                    key="loading"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, filter: 'blur(2px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(2px)' }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="[grid-area:1/1] inline-flex items-center justify-center gap-1.5"
                  >
                    <StatusSpinner size={sizeConfig.iconSize} reducedMotion={prefersReducedMotion} />
                    <span>{loadingLabel}</span>
                  </motion.span>
                ) : resolvedStatus === 'success' ? (
                  <motion.span
                    key="success"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, filter: 'blur(2px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(2px)' }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="[grid-area:1/1] inline-flex items-center justify-center gap-1.5"
                  >
                    <StatusCheckmark size={sizeConfig.iconSize} reducedMotion={prefersReducedMotion} />
                    <span>{successLabel}</span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="idle"
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, filter: 'blur(2px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(2px)' }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="[grid-area:1/1] inline-flex items-center justify-center"
                  >
                    {idleContent}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.span>
          </motion.button>

          {showSparkles && (
            <>
              {/* Top-left primary star with blendMode on the outermost positioned layer */}
              <span
                style={{ mixBlendMode: resolvedOuterBlend }}
                className={cn(
                  'ssb-deco pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2',
                  sizeConfig.outerTLClass
                )}
              >
                <motion.span
                  className="block"
                  style={useMagneticTransform ? { x: springStarX, y: springStarY } : undefined}
                >
                  <SparkleStar
                    size={sizeConfig.outerPrimary}
                    reducedMotion={prefersReducedMotion}
                    sweepTick={sweepTick}
                    burstTick={burstTick}
                    restingRotate={0}
                    delay={0}
                  />
                </motion.span>
              </span>
              {/* Bottom-right primary star with blendMode on the outermost positioned layer */}
              <span
                style={{ mixBlendMode: resolvedOuterBlend }}
                className={cn(
                  'ssb-deco pointer-events-none absolute z-20 translate-x-1/2 translate-y-1/2',
                  sizeConfig.outerBRClass
                )}
              >
                <motion.span
                  className="block"
                  style={useMagneticTransform ? { x: springStarX, y: springStarY } : undefined}
                >
                  <SparkleStar
                    size={sizeConfig.outerSecondary}
                    reducedMotion={prefersReducedMotion}
                    sweepTick={sweepTick}
                    burstTick={burstTick}
                    restingRotate={0}
                    delay={0.08}
                  />
                </motion.span>
              </span>
            </>
          )}
        </motion.div>
      </div>
    );
  }
);

SparkleShimmerButton.displayName = 'SparkleShimmerButton';

export { SparkleShimmerButton };
export const component = SparkleShimmerButton;
export const Component = SparkleShimmerButton;
export default SparkleShimmerButton;
