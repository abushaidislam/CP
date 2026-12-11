'use client';

import React, { useId, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export type FrostedPayWalletAccent =
  | 'cobalt'
  | 'indigo'
  | 'emerald'
  | 'violet'
  | 'obsidian';

export type FrostedPayWalletSize = 'sm' | 'md' | 'lg';

export type FrostedPayWalletTheme = 'auto' | 'light' | 'dark';

export interface FrostedPayWalletProps
  extends Omit<React.HTMLAttributes<HTMLButtonElement>, 'onChange'> {
  /** Primary display wordmark rendered inside the frosted glass shell. */
  label?: string;
  /** Last four digits subtly revealed on the inner card when pulled up. */
  cardLastFour?: string;
  /** Color theme of the tucked inner payment card and its optical frosted bloom. */
  accentColor?: FrostedPayWalletAccent;
  /** Proportional scale preset for the wallet. */
  size?: FrostedPayWalletSize;
  /** Surface theme mode; defaults to auto to respect light/dark mode seamlessly. */
  theme?: FrostedPayWalletTheme;
  /** Controlled active (card pulled-up / ready-to-pay) state. */
  active?: boolean;
  /** Initial active state when used uncontrolled. */
  defaultActive?: boolean;
  /** Callback fired whenever the active state toggles. */
  onActiveChange?: (active: boolean) => void;
  /** Optional callback fired when the user activates the wallet. */
  onPay?: () => void;
  /** Enables hover lift, pointer specular sheen, and click/keyboard toggle. */
  interactive?: boolean;
}

const ACCENT_STYLES: Record<
  FrostedPayWalletAccent,
  {
    cardGradient: string;
    bloomCore: string;
    bloomWide: string;
    ringColor: string;
  }
> = {
  cobalt: {
    cardGradient:
      'linear-gradient(155deg, #0075FF 0%, #0066FF 48%, #0054E6 100%)',
    bloomCore: '#0068FF',
    bloomWide: '#2B84FF',
    ringColor: 'rgba(0, 104, 255, 0.55)',
  },
  indigo: {
    cardGradient:
      'linear-gradient(155deg, #5B5BFF 0%, #4338CA 52%, #312E81 100%)',
    bloomCore: '#4F46E5',
    bloomWide: '#6366F1',
    ringColor: 'rgba(79, 70, 229, 0.55)',
  },
  emerald: {
    cardGradient:
      'linear-gradient(155deg, #10B981 0%, #059669 52%, #047857 100%)',
    bloomCore: '#059669',
    bloomWide: '#34D399',
    ringColor: 'rgba(5, 150, 105, 0.55)',
  },
  violet: {
    cardGradient:
      'linear-gradient(155deg, #9333EA 0%, #7C3AED 52%, #5B21B6 100%)',
    bloomCore: '#7C3AED',
    bloomWide: '#A855F7',
    ringColor: 'rgba(124, 58, 237, 0.55)',
  },
  obsidian: {
    cardGradient:
      'linear-gradient(155deg, #334155 0%, #1E293B 52%, #0F172A 100%)',
    bloomCore: '#1E293B',
    bloomWide: '#475569',
    ringColor: 'rgba(148, 163, 184, 0.55)',
  },
};

const SIZE_METRICS: Record<
  FrostedPayWalletSize,
  {
    width: number;
    shellHeight: number;
    stagePaddingTop: number;
    shellRadius: number;
    cardRadius: number;
    fontSize: number;
    dotSize: number;
    blurCore: number;
    blurWide: number;
    hoverLift: number;
    activeLift: number;
  }
> = {
  sm: {
    width: 240,
    shellHeight: 130,
    stagePaddingTop: 64,
    shellRadius: 31,
    cardRadius: 22,
    fontSize: 30,
    dotSize: 18,
    blurCore: 20,
    blurWide: 34,
    hoverLift: -9,
    activeLift: -20,
  },
  md: {
    width: 320,
    shellHeight: 174,
    stagePaddingTop: 84,
    shellRadius: 42,
    cardRadius: 30,
    fontSize: 40,
    dotSize: 25,
    blurCore: 28,
    blurWide: 44,
    hoverLift: -12,
    activeLift: -26,
  },
  lg: {
    width: 384,
    shellHeight: 208,
    stagePaddingTop: 100,
    shellRadius: 50,
    cardRadius: 36,
    fontSize: 48,
    dotSize: 30,
    blurCore: 34,
    blurWide: 52,
    hoverLift: -15,
    activeLift: -32,
  },
};

const CARD_SPRING = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 28,
  mass: 0.9,
};

export const FrostedPayWallet = React.forwardRef<
  HTMLButtonElement,
  FrostedPayWalletProps
>(
  (
    {
      label = 'PAY',
      cardLastFour = '4829',
      accentColor = 'cobalt',
      size = 'md',
      theme = 'auto',
      active: controlledActive,
      defaultActive = false,
      onActiveChange,
      onPay,
      interactive = true,
      className,
      onClick,
      onMouseEnter,
      onMouseLeave,
      onMouseMove,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const noiseFilterId = `frosted-pay-noise-${rawId.replace(/:/g, '')}`;
    const shouldReduceMotion = useReducedMotion();

    const [uncontrolledActive, setUncontrolledActive] =
      useState<boolean>(defaultActive);
    const [isHovered, setIsHovered] = useState<boolean>(false);

    const isControlled = controlledActive !== undefined;
    const isActive = isControlled ? controlledActive : uncontrolledActive;

    const shellRef = useRef<HTMLDivElement | null>(null);
    const pointerX = useMotionValue(50);
    const pointerY = useMotionValue(35);
    const smoothPointerX = useSpring(pointerX, { stiffness: 220, damping: 28 });
    const smoothPointerY = useSpring(pointerY, { stiffness: 220, damping: 28 });

    const specularGradient = useMotionTemplate`radial-gradient(circle at ${smoothPointerX}% ${smoothPointerY}%, rgba(255, 255, 255, 0.36) 0%, rgba(255, 255, 255, 0.08) 38%, rgba(255, 255, 255, 0) 70%)`;

    const accent = ACCENT_STYLES[accentColor] ?? ACCENT_STYLES.cobalt;
    const metrics = SIZE_METRICS[size] ?? SIZE_METRICS.md;

    const cardTargetY = !interactive
      ? 0
      : isActive
        ? metrics.activeLift
        : isHovered
          ? metrics.hoverLift
          : 0;

    const cardTargetRotate = !interactive
      ? -15.5
      : isActive
        ? -6.5
        : isHovered
          ? -11.5
          : -15.5;

    const motionTransition = shouldReduceMotion
      ? { duration: 0.01 }
      : CARD_SPRING;

    const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (!interactive || event.defaultPrevented) return;
      const next = !isActive;
      if (!isControlled) {
        setUncontrolledActive(next);
      }
      onActiveChange?.(next);
      if (next) {
        onPay?.();
      }
    };

    const handleMouseEnter = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (interactive) setIsHovered(true);
      onMouseEnter?.(event);
    };

    const handleMouseLeave = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (interactive) {
        setIsHovered(false);
        pointerX.set(50);
        pointerY.set(35);
      }
      onMouseLeave?.(event);
    };

    const handleMouseMove = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (interactive && !shouldReduceMotion && shellRef.current) {
        const rect = shellRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const xPct = ((event.clientX - rect.left) / rect.width) * 100;
          const yPct = ((event.clientY - rect.top) / rect.height) * 100;
          pointerX.set(Math.max(0, Math.min(100, xPct)));
          pointerY.set(Math.max(0, Math.min(100, yPct)));
        }
      }
      onMouseMove?.(event);
    };

    const themeAttr = theme === 'auto' ? undefined : theme;

    return (
      <button
        ref={ref}
        type="button"
        tabIndex={interactive ? 0 : -1}
        aria-disabled={!interactive || undefined}
        aria-pressed={interactive ? isActive : undefined}
        aria-label={
          interactive
            ? `${label} wallet card, ${isActive ? 'expanded and ready to pay' : 'tucked'}`
            : `${label} wallet card`
        }
        data-theme={themeAttr}
        onClick={handleToggle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        className={cn(
          'frosted-pay-wallet-root group relative inline-flex select-none flex-col items-center justify-end bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background',
          interactive ? 'cursor-pointer' : 'cursor-default',
          className
        )}
        style={{
          width: metrics.width,
          paddingTop: metrics.stagePaddingTop,
        }}
        {...rest}
      >
        <style>{`
          .frosted-pay-wallet-root {
            --fpw-glass-bg: linear-gradient(
              162deg,
              rgba(246, 248, 252, 0.56) 0%,
              rgba(236, 238, 242, 0.78) 54%,
              rgba(227, 229, 233, 0.90) 100%
            );
            --fpw-shell-shadow: 0 26px 46px -14px rgba(15, 23, 42, 0.16),
              0 10px 20px -8px rgba(15, 23, 42, 0.08);
            --fpw-rim-shadow: inset 0 1.25px 0 rgba(255, 255, 255, 0.88),
              inset 0 -1px 0 rgba(255, 255, 255, 0.42),
              inset 1px 0 0 rgba(255, 255, 255, 0.48),
              inset -1px 0 0 rgba(255, 255, 255, 0.30);
            --fpw-dot-bg: #B7B8BC;
            --fpw-dot-shadow: inset 0 1px 1.5px rgba(0, 0, 0, 0.10),
              0 1px 0 rgba(255, 255, 255, 0.55);
            --fpw-grain-opacity: 0.065;
          }
          .dark .frosted-pay-wallet-root:not([data-theme="light"]),
          .frosted-pay-wallet-root[data-theme="dark"] {
            --fpw-glass-bg: linear-gradient(
              162deg,
              rgba(44, 50, 64, 0.56) 0%,
              rgba(28, 32, 42, 0.78) 54%,
              rgba(20, 23, 30, 0.90) 100%
            );
            --fpw-shell-shadow: 0 28px 52px -14px rgba(0, 0, 0, 0.58),
              0 10px 22px -8px rgba(0, 0, 0, 0.36);
            --fpw-rim-shadow: inset 0 1.25px 0 rgba(255, 255, 255, 0.32),
              inset 0 -1px 0 rgba(255, 255, 255, 0.10),
              inset 1px 0 0 rgba(255, 255, 255, 0.16),
              inset -1px 0 0 rgba(255, 255, 255, 0.10);
            --fpw-dot-bg: #7A808D;
            --fpw-dot-shadow: inset 0 1px 1.5px rgba(0, 0, 0, 0.28),
              0 1px 0 rgba(255, 255, 255, 0.16);
            --fpw-grain-opacity: 0.055;
          }
        `}</style>

        {/* Back layer: tilted payment card peeking out behind top edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 z-10"
          style={{
            top: metrics.stagePaddingTop - metrics.shellHeight * 0.08,
            height: metrics.shellHeight * 0.86,
          }}
        >
          <motion.div
            initial={false}
            animate={{
              y: cardTargetY,
              rotate: cardTargetRotate,
            }}
            transition={motionTransition}
            className="relative overflow-hidden"
            style={{
              width: '72%',
              height: '100%',
              marginLeft: '13%',
              borderRadius: metrics.cardRadius,
              background: accent.cardGradient,
              transformOrigin: '15% 85%',
              boxShadow:
                '0 12px 24px -10px rgba(0, 82, 214, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
            }}
          >
            {/* Subtle card metadata revealed only when expanded */}
            <motion.div
              initial={false}
              animate={{
                opacity: isActive ? 0.92 : 0,
                y: isActive ? 0 : 4,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
              }
              className="flex items-center justify-between px-5 pt-3.5 text-white"
            >
              <span className="font-sans text-[11px] font-medium tracking-[0.14em] tabular-nums opacity-90">
                •••• {cardLastFour}
              </span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                className="opacity-85"
              >
                <path d="M8.5 16.5a5 5 0 0 1 0-9" />
                <path d="M12.5 19a9 9 0 0 1 0-14" />
                <path d="M16.5 21.5a13 13 0 0 1 0-19" />
              </svg>
            </motion.div>
          </motion.div>
        </div>

        {/* Front layer: frosted translucent glass wallet shell */}
        <motion.div
          ref={shellRef}
          initial={false}
          animate={{
            scale: interactive && isActive ? 1.01 : 1,
          }}
          whileTap={
            interactive && !shouldReduceMotion ? { scale: 0.985 } : undefined
          }
          transition={motionTransition}
          className="relative z-20 w-full overflow-hidden"
          style={{
            height: metrics.shellHeight,
            borderRadius: metrics.shellRadius,
            background: 'var(--fpw-glass-bg)',
            backdropFilter: 'blur(26px) saturate(145%)',
            WebkitBackdropFilter: 'blur(26px) saturate(145%)',
            boxShadow: 'var(--fpw-shell-shadow)',
          }}
        >
          {/* Synchronized optical diffusion of the rear card through frosted glass */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ borderRadius: metrics.shellRadius }}
          >
            <motion.div
              initial={false}
              animate={{
                y: cardTargetY,
                rotate: cardTargetRotate,
              }}
              transition={motionTransition}
              className="absolute"
              style={{
                width: '72%',
                height: '86%',
                left: '13%',
                top: '-8%',
                borderRadius: metrics.cardRadius,
                backgroundColor: accent.bloomCore,
                filter: `blur(${metrics.blurCore}px)`,
                opacity: 0.88,
                transformOrigin: '15% 85%',
              }}
            />
            <motion.div
              initial={false}
              animate={{
                y: cardTargetY * 0.65,
                rotate: cardTargetRotate,
              }}
              transition={motionTransition}
              className="absolute"
              style={{
                width: '76%',
                height: '90%',
                left: '10%',
                top: '-4%',
                borderRadius: metrics.cardRadius,
                backgroundColor: accent.bloomWide,
                filter: `blur(${metrics.blurWide}px)`,
                opacity: 0.44,
                transformOrigin: '15% 85%',
              }}
            />
          </div>

          {/* Pointer-tracking optical glass sheen */}
          {interactive && !shouldReduceMotion && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: specularGradient,
                opacity: isHovered ? 1 : 0,
                transition: 'opacity 240ms ease',
              }}
            />
          )}

          {/* Fine anodized frosted glass grain */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
            style={{
              opacity: 'var(--fpw-grain-opacity)',
              mixBlendMode: 'overlay',
            }}
          >
            <filter id={noiseFilterId}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.82"
                numOctaves="3"
                stitchTiles="stitch"
              />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${noiseFilterId})`} />
          </svg>

          {/* Crisp 1px specular glass edge rim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              borderRadius: metrics.shellRadius,
              boxShadow: 'var(--fpw-rim-shadow)',
            }}
          />

          {/* Foreground wordmark & right-side clasp dot */}
          <div className="relative z-10 h-full w-full">
            <span
              className="absolute font-sans font-normal leading-none tracking-[0.025em] text-white"
              style={{
                left: '21.5%',
                top: '43%',
                transform: 'translateY(-50%)',
                fontSize: metrics.fontSize,
              }}
            >
              {label}
            </span>

            <span
              aria-hidden="true"
              className="absolute rounded-full"
              style={{
                right: '11.5%',
                top: '50%',
                width: metrics.dotSize,
                height: metrics.dotSize,
                transform: 'translateY(-50%)',
                backgroundColor: 'var(--fpw-dot-bg)',
                boxShadow: isActive
                  ? `var(--fpw-dot-shadow), 0 0 0 3px ${accent.ringColor}`
                  : 'var(--fpw-dot-shadow)',
                transition: 'box-shadow 200ms ease',
              }}
            />
          </div>
        </motion.div>

        <span className="sr-only" aria-live="polite">
          {isActive ? `${label} card ready` : ''}
        </span>
      </button>
    );
  }
);

FrostedPayWallet.displayName = 'FrostedPayWallet';

export const component = FrostedPayWallet;
export const Component = FrostedPayWallet;
export default FrostedPayWallet;