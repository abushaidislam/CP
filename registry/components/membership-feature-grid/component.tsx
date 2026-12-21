'use client';

import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { Check, Sparkles, UserPlus, X, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MembershipTheme = 'auto' | 'light' | 'dark';

export interface SubscriberAvatar {
  id: string;
  label: string;
  bg: string;
  skin: string;
  hair: string;
  shirt: string;
  accessory?: 'glasses' | 'hat' | 'cap' | 'none';
}

export interface PaymentEventItem {
  id: string;
  status: 'failed' | 'succeeded';
  amount: string;
}

export interface MembershipFeatureGridProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Brand wordmark displayed inside the center recovery bridge and funnel hub */
  brandName?: string;
  /** Currency amount displayed on payment event cards in the middle card */
  paymentAmount?: string;
  /** First card heading */
  revenueTitle?: string;
  /** First card description */
  revenueDescription?: string;
  /** Second card heading */
  recoveryTitle?: string;
  /** Second card description */
  recoveryDescription?: string;
  /** Third card heading */
  ctaTitle?: string;
  /** Third card description */
  ctaDescription?: string;
  /** CTA button label */
  ctaLabel?: string;
  /** Visual theme override */
  theme?: MembershipTheme;
  /** Enable interactive hover & click micro-interactions */
  interactive?: boolean;
  /** Optional callback triggered when clicking the CTA button */
  onGetStarted?: () => void;
  /** Optional callback triggered when clicking the revenue card hub */
  onSimulateSubscriber?: () => void;
  /** Optional callback triggered when clicking the recovery card */
  onTriggerRecovery?: () => void;
}

const DEFAULT_AVATARS: SubscriberAvatar[] = [
  {
    id: 'av-1',
    label: 'Alex',
    bg: '#D1FAE5',
    skin: '#F3C6A5',
    hair: '#4B2E1E',
    shirt: '#0D9488',
    accessory: 'none',
  },
  {
    id: 'av-2',
    label: 'Maya',
    bg: '#FEF3C7',
    skin: '#E8B896',
    hair: '#C27D2C',
    shirt: '#6366F1',
    accessory: 'glasses',
  },
  {
    id: 'av-3',
    label: 'Noah',
    bg: '#E0E7FF',
    skin: '#C89270',
    hair: '#1F2937',
    shirt: '#2563EB',
    accessory: 'none',
  },
  {
    id: 'av-4',
    label: 'Liam',
    bg: '#FCE7F3',
    skin: '#F1C7A8',
    hair: '#7C2D12',
    shirt: '#DC2626',
    accessory: 'glasses',
  },
  {
    id: 'av-5',
    label: 'Chloe',
    bg: '#FFE4E6',
    skin: '#F5D0B5',
    hair: '#111827',
    shirt: '#9333EA',
    accessory: 'hat',
  },
  {
    id: 'av-6',
    label: 'Ethan',
    bg: '#DCFCE7',
    skin: '#D6A482',
    hair: '#3F2D21',
    shirt: '#059669',
    accessory: 'cap',
  },
  {
    id: 'av-7',
    label: 'Sofia',
    bg: '#F3E8FF',
    skin: '#EAB89B',
    hair: '#2E1F18',
    shirt: '#0284C7',
    accessory: 'none',
  },
];

// Coordinates in 360x220 SVG space matching avatar anchor percentages 1:1
const FUNNEL_PATHS = [
  'M 34 8 C 34 86, 152 96, 180 128',
  'M 86 38 C 86 92, 160 100, 180 128',
  'M 122 6 C 122 80, 168 96, 180 128',
  'M 180 72 L 180 128',
  'M 230 20 C 230 82, 192 96, 180 128',
  'M 274 52 C 274 96, 200 102, 180 128',
  'M 322 12 C 322 88, 208 98, 180 128',
];

const AVATAR_POSITIONS = [
  { x: 34, y: 12, size: 30 },
  { x: 86, y: 38, size: 32 },
  { x: 122, y: 10, size: 28 },
  { x: 180, y: 72, size: 32 },
  { x: 230, y: 20, size: 30 },
  { x: 274, y: 52, size: 32 },
  { x: 322, y: 14, size: 30 },
];

/** Clean geometric double-loop brand mark (pure SVG paths, zero text elements) */
const LoopBrandMark = React.memo(function LoopBrandMark({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M11.5 15.5C8.18629 15.5 5.5 12.8137 5.5 9.5C5.5 6.18629 8.18629 3.5 11.5 3.5C15.2 3.5 17.1 7.3 18.8 9.5C20.5 11.7 22.4 15.5 26.1 15.5C29.4137 15.5 32.1 12.8137 32.1 9.5C32.1 6.18629 29.4137 3.5 26.1 3.5C23.5 3.5 21.8 5.2 20.5 7.1"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 11.8C16.8 13.7 15.1 15.5 12.5 15.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
});

/** Crisp minimalist vector avatar matching the pastel circular portrait style */
const MiniAvatar = React.memo(function MiniAvatar({
  avatar,
}: {
  avatar: SubscriberAvatar;
}) {
  return (
    <div
      className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-white shadow-sm"
      style={{ backgroundColor: avatar.bg }}
      aria-label={avatar.label}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
        <path
          d="M8 40 C8 31, 14 27, 20 27 C26 27, 32 31, 32 40 Z"
          fill={avatar.shirt}
        />
        <rect x="17" y="23" width="6" height="6" rx="3" fill={avatar.skin} />
        <circle cx="20" cy="18" r="8.2" fill={avatar.skin} />
        <path
          d="M11.6 17.5 C11.6 11.2, 15.5 8.5, 20 8.5 C24.5 8.5, 28.4 11.2, 28.4 17.5 C27.2 14, 24.4 12.2, 20 12.2 C15.6 12.2, 12.8 14, 11.6 17.5 Z"
          fill={avatar.hair}
        />
        {avatar.accessory === 'hat' && (
          <>
            <ellipse cx="20" cy="11.5" rx="11.5" ry="2.2" fill="#881337" />
            <path d="M13.5 11.5 L15 6.5 L25 6.5 L26.5 11.5 Z" fill="#9F1239" />
          </>
        )}
        {avatar.accessory === 'cap' && (
          <>
            <path
              d="M11.8 14 C11.8 9.2, 15.5 7.2, 20 7.2 C24.5 7.2, 28.2 9.2, 28.2 14 Z"
              fill="#78350F"
            />
            <ellipse cx="20" cy="13.8" rx="10.8" ry="1.8" fill="#5C280B" />
          </>
        )}
        <circle cx="17.2" cy="18.2" r="1" fill="#1F2937" />
        <circle cx="22.8" cy="18.2" r="1" fill="#1F2937" />
        {avatar.accessory === 'glasses' && (
          <g stroke="#1F2937" strokeWidth="1" fill="none">
            <circle cx="17.2" cy="18.2" r="2.6" />
            <circle cx="22.8" cy="18.2" r="2.6" />
            <line x1="19.8" y1="18.2" x2="20.2" y2="18.2" />
          </g>
        )}
        <path
          d="M17.8 21.6 Q20 23.2 22.2 21.6"
          stroke="#7C2D12"
          strokeWidth="1"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    </div>
  );
});

const getThemeVars = (theme: MembershipTheme): string => {
  if (theme === 'dark') {
    return `
      --mfg-card-bg: #111114;
      --mfg-card-border: rgba(255, 255, 255, 0.1);
      --mfg-card-shadow: 0 18px 42px -24px rgba(0, 0, 0, 0.72), 0 1px 0 0 rgba(255, 255, 255, 0.05) inset;
      --mfg-title: #F8FAFC;
      --mfg-desc: #94A3B8;
      --mfg-line: rgba(255, 255, 255, 0.1);
      --mfg-pill-bg: #1A1A20;
      --mfg-pill-border: rgba(255, 255, 255, 0.12);
      --mfg-pill-text: #F1F5F9;
      --mfg-pill-muted: #94A3B8;
      --mfg-fade: #111114;
      --mfg-btn-bg: #F8FAFC;
      --mfg-btn-text: #09090B;
      --mfg-tx-bg: #18181D;
      --mfg-tx-border: rgba(255, 255, 255, 0.09);
      --mfg-tx-title: #F1F5F9;
      --mfg-tx-sub: #94A3B8;
      --mfg-aurora-opacity: 0.92;
    `;
  }
  return `
    --mfg-card-bg: #FFFFFF;
    --mfg-card-border: rgba(15, 23, 42, 0.08);
    --mfg-card-shadow: 0 20px 45px -26px rgba(15, 23, 42, 0.14), 0 2px 6px -2px rgba(15, 23, 42, 0.05);
    --mfg-title: #111827;
    --mfg-desc: #6B7280;
    --mfg-line: rgba(15, 23, 42, 0.08);
    --mfg-pill-bg: #FFFFFF;
    --mfg-pill-border: rgba(15, 23, 42, 0.07);
    --mfg-pill-text: #111827;
    --mfg-pill-muted: #9CA3AF;
    --mfg-fade: #FFFFFF;
    --mfg-btn-bg: #18181B;
    --mfg-btn-text: #FFFFFF;
    --mfg-tx-bg: #FFFFFF;
    --mfg-tx-border: rgba(15, 23, 42, 0.07);
    --mfg-tx-title: #18181B;
    --mfg-tx-sub: #71717A;
    --mfg-aurora-opacity: 1;
  `;
};

export const MembershipFeatureGrid = React.forwardRef<
  HTMLElement,
  MembershipFeatureGridProps
>(
  (
    {
      className,
      brandName = 'looply',
      paymentAmount = '$99.59',
      revenueTitle = 'Predictable, Recurring Revenue',
      revenueDescription = 'Turn one-time buyers into loyal subscribers. We help you build steady income with minimal effort.',
      recoveryTitle = 'Fewer Failed Payments',
      recoveryDescription = 'We recover failed transactions automatically with smart retries and updates, helping you keep more revenue.',
      ctaTitle = 'Enhance Profits From Your Store Via Memberships',
      ctaDescription = 'Our platform is built for highly driven and focused entrepreneurs who want to achieve conversion & retention rates.',
      ctaLabel = 'Get Started',
      theme = 'auto',
      interactive = true,
      onGetStarted,
      onSimulateSubscriber,
      onTriggerRecovery,
      ...props
    },
    ref
  ) => {
    const rawId = useId();
    const scopeId = useMemo(
      () => `mfg-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
      [rawId]
    );
    const shouldReduceMotion = useReducedMotion();

    const [subscriberCount, setSubscriberCount] = useState(0);
    const [isRevenueHovered, setIsRevenueHovered] = useState(false);

    const [recovered, setRecovered] = useState(false);
    const [isRecoveryHovered, setIsRecoveryHovered] = useState(false);

    const [started, setStarted] = useState(false);
    const ctaCardRef = useRef<HTMLDivElement>(null);
    const pointerX = useMotionValue(78);
    const pointerY = useMotionValue(16);
    const smoothX = useSpring(pointerX, { stiffness: 120, damping: 24 });
    const smoothY = useSpring(pointerY, { stiffness: 120, damping: 24 });
    const dynamicAurora = useMotionTemplate`radial-gradient(95% 95% at ${smoothX}% ${smoothY}%, #0EC4FF 0%, #58B4FC 30%, rgba(142, 132, 247, 0.72) 58%, transparent 100%), radial-gradient(90% 90% at 14% 12%, #9A86FA 0%, rgba(154, 134, 250, 0.45) 50%, transparent 100%)`;

    const handleRevenueTrigger = useCallback(() => {
      if (!interactive) return;
      setSubscriberCount((prev) => prev + 1);
      onSimulateSubscriber?.();
    }, [interactive, onSimulateSubscriber]);

    const handleRecoveryTrigger = useCallback(() => {
      if (!interactive) return;
      setRecovered((prev) => !prev);
      onTriggerRecovery?.();
    }, [interactive, onTriggerRecovery]);

    const handleCtaMove = useCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        if (!interactive || shouldReduceMotion || !ctaCardRef.current) return;
        const rect = ctaCardRef.current.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        pointerX.set(Math.max(25, Math.min(95, x)));
        pointerY.set(Math.max(5, Math.min(48, y)));
      },
      [interactive, shouldReduceMotion, pointerX, pointerY]
    );

    const handleCtaLeave = useCallback(() => {
      pointerX.set(78);
      pointerY.set(16);
    }, [pointerX, pointerY]);

    const handleCtaClick = useCallback(() => {
      if (!interactive) return;
      setStarted(true);
      onGetStarted?.();
      window.setTimeout(() => setStarted(false), 1800);
    }, [interactive, onGetStarted]);

    const scopedCss = useMemo(() => {
      if (theme === 'auto') {
        return `
          .${scopeId} { ${getThemeVars('light')} }
          @media (prefers-color-scheme: dark) {
            .${scopeId} { ${getThemeVars('dark')} }
          }
          .dark .${scopeId} { ${getThemeVars('dark')} }
        `;
      }
      return `.${scopeId} { ${getThemeVars(theme)} }`;
    }, [scopeId, theme]);

    const cardSurfaceStyle: React.CSSProperties = {
      backgroundColor: 'var(--mfg-card-bg)',
      borderColor: 'var(--mfg-card-border)',
      boxShadow: 'var(--mfg-card-shadow)',
    };

    const paymentRows: PaymentEventItem[] = useMemo(
      () => [
        { id: 'tx-1', status: 'failed', amount: paymentAmount },
        {
          id: 'tx-2',
          status: recovered ? 'succeeded' : 'failed',
          amount: paymentAmount,
        },
        { id: 'tx-3', status: 'succeeded', amount: paymentAmount },
        { id: 'tx-4', status: 'succeeded', amount: paymentAmount },
      ],
      [paymentAmount, recovered]
    );

    return (
      <section
        ref={ref}
        aria-label="Membership platform features"
        className={cn(scopeId, 'w-full font-sans', className)}
        {...props}
      >
        <style>{scopedCss}</style>

        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
          {/* Card 1: Predictable, Recurring Revenue */}
          <motion.article
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={() => setIsRevenueHovered(true)}
            onMouseLeave={() => setIsRevenueHovered(false)}
            onClick={handleRevenueTrigger}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleRevenueTrigger();
              }
            }}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={
              interactive
                ? `${revenueTitle}. Press to simulate a new subscriber.`
                : undefined
            }
            style={cardSurfaceStyle}
            className={cn(
              'group relative flex min-h-96 flex-col justify-between overflow-hidden rounded-3xl border select-none',
              interactive &&
                'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2'
            )}
          >
            <div className="relative h-64 w-full overflow-hidden">
              <svg
                viewBox="0 0 360 220"
                className="h-full w-full"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={`${scopeId}-pulse`}
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                    <stop offset="50%" stopColor="#2563EB" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {FUNNEL_PATHS.map((d, idx) => (
                  <g key={`path-${idx}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke="var(--mfg-line)"
                      strokeWidth="1.5"
                    />
                    {!shouldReduceMotion &&
                      (isRevenueHovered || subscriberCount > 0) && (
                        <motion.path
                          key={`pulse-${idx}-${subscriberCount}`}
                          d={d}
                          fill="none"
                          stroke={`url(#${scopeId}-pulse)`}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          initial={{
                            pathLength: 0.25,
                            pathOffset: 0,
                            opacity: 0,
                          }}
                          animate={{
                            pathLength: 0.3,
                            pathOffset: 1,
                            opacity: [0, 1, 0],
                          }}
                          transition={{
                            duration: 0.9,
                            delay: idx * 0.06,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      )}
                  </g>
                ))}
              </svg>

              {DEFAULT_AVATARS.map((avatar, index) => {
                const pos = AVATAR_POSITIONS[index];
                return (
                  <motion.div
                    key={avatar.id}
                    className="absolute"
                    style={{
                      left: `${(pos.x / 360) * 100}%`,
                      top: `${(pos.y / 220) * 100}%`,
                      width: pos.size,
                      height: pos.size,
                      marginLeft: -pos.size / 2,
                      marginTop: -pos.size / 2,
                    }}
                    animate={
                      shouldReduceMotion
                        ? undefined
                        : isRevenueHovered
                          ? { y: 4, scale: 1.05 }
                          : { y: 0, scale: 1 }
                    }
                    transition={{
                      duration: 0.35,
                      delay: index * 0.025,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <MiniAvatar avatar={avatar} />
                  </motion.div>
                );
              })}

              <div className="absolute left-1/2 top-36 -translate-x-1/2 -translate-y-1/2">
                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : { scale: isRevenueHovered ? 1.06 : 1 }
                  }
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className="relative flex h-16 w-16 items-center justify-center rounded-full text-white"
                  style={{
                    background:
                      'linear-gradient(145deg, #2196F3 0%, #1D6DF2 55%, #3B5BDB 100%)',
                    boxShadow:
                      '0 12px 26px -6px rgba(37, 99, 235, 0.55), 0 0 0 1px rgba(255,255,255,0.28) inset',
                  }}
                >
                  <LoopBrandMark className="h-6 w-10 text-white" />
                </motion.div>
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-center justify-center">
                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          x: isRevenueHovered ? -88 : -78,
                          opacity: isRevenueHovered ? 0.72 : 0.5,
                        }
                  }
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    backgroundColor: 'var(--mfg-pill-bg)',
                    borderColor: 'var(--mfg-pill-border)',
                    color: 'var(--mfg-pill-muted)',
                  }}
                  className="absolute flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm whitespace-nowrap"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-100 text-sky-500">
                    <UserPlus className="h-3 w-3" />
                  </span>
                  New Subscriber
                </motion.div>

                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          x: isRevenueHovered ? 88 : 78,
                          opacity: isRevenueHovered ? 0.72 : 0.5,
                        }
                  }
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    backgroundColor: 'var(--mfg-pill-bg)',
                    borderColor: 'var(--mfg-pill-border)',
                    color: 'var(--mfg-pill-muted)',
                  }}
                  className="absolute flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-sm whitespace-nowrap"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-100 text-sky-500">
                    <UserPlus className="h-3 w-3" />
                  </span>
                  New Subscriber
                </motion.div>

                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={subscriberCount}
                    initial={
                      shouldReduceMotion || subscriberCount === 0
                        ? false
                        : { y: 8, scale: 0.94, opacity: 0 }
                    }
                    animate={{
                      y: isRevenueHovered ? -4 : 0,
                      scale: 1,
                      opacity: 1,
                    }}
                    transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                    style={{
                      backgroundColor: 'var(--mfg-pill-bg)',
                      borderColor: 'var(--mfg-pill-border)',
                      color: 'var(--mfg-pill-text)',
                    }}
                    className="relative z-10 flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-md whitespace-nowrap"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-50 text-sky-500">
                      <UserPlus className="h-3 w-3" />
                    </span>
                    {subscriberCount > 0
                      ? `New Subscriber +${subscriberCount}`
                      : 'New Subscriber'}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
                style={{
                  background:
                    'linear-gradient(to top, var(--mfg-fade) 0%, transparent 100%)',
                }}
              />
            </div>

            <div className="relative z-10 px-6 pb-6 pt-3">
              <h3
                style={{ color: 'var(--mfg-title)' }}
                className="text-base font-semibold leading-snug tracking-tight"
              >
                {revenueTitle}
              </h3>
              <p
                style={{ color: 'var(--mfg-desc)' }}
                className="mt-2 text-sm leading-relaxed"
              >
                {revenueDescription}
              </p>
            </div>
          </motion.article>

          {/* Card 2: Fewer Failed Payments */}
          <motion.article
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            onMouseEnter={() => setIsRecoveryHovered(true)}
            onMouseLeave={() => setIsRecoveryHovered(false)}
            onClick={handleRecoveryTrigger}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleRecoveryTrigger();
              }
            }}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={
              interactive
                ? `${recoveryTitle}. Press to toggle payment recovery preview.`
                : undefined
            }
            style={cardSurfaceStyle}
            className={cn(
              'group relative flex min-h-96 flex-col justify-between overflow-hidden rounded-3xl border select-none',
              interactive &&
                'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2'
            )}
          >
            <div className="relative h-64 w-full overflow-hidden">
              <div className="absolute inset-x-0 top-2 flex flex-col items-center gap-2 px-6">
                {paymentRows.map((row, idx) => {
                  const isSuccess = row.status === 'succeeded';
                  const isEdge = idx === 0 || idx === 3;
                  return (
                    <motion.div
                      key={row.id}
                      animate={
                        shouldReduceMotion
                          ? undefined
                          : {
                              y: isRecoveryHovered && idx === 1 ? 2 : 0,
                              opacity: isEdge ? 0.45 : 1,
                            }
                      }
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        backgroundColor: 'var(--mfg-tx-bg)',
                        borderColor: 'var(--mfg-tx-border)',
                      }}
                      className={cn(
                        'flex w-48 items-center gap-2.5 rounded-xl border px-3 py-2 shadow-sm',
                        idx === 1 && 'mb-11',
                        idx === 2 && 'mt-2'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-200',
                          isSuccess
                            ? 'bg-emerald-500 text-white'
                            : 'bg-rose-500 text-white'
                        )}
                      >
                        {isSuccess ? (
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        ) : (
                          <X className="h-3.5 w-3.5 stroke-[2.5]" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div
                          style={{ color: 'var(--mfg-tx-title)' }}
                          className="truncate text-xs font-medium leading-tight"
                        >
                          {isSuccess ? 'Payment Successful' : 'Payment Failed'}
                        </div>
                        <div
                          style={{ color: 'var(--mfg-tx-sub)' }}
                          className="text-xs leading-tight tabular-nums"
                        >
                          {row.amount}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2">
                <svg
                  viewBox="0 0 360 120"
                  className="w-full overflow-visible"
                  preserveAspectRatio="none"
                  style={{ height: 108 }}
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id={`${scopeId}-ribbon`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="15%"
                    >
                      <stop offset="0%" stopColor="#12B8FF" />
                      <stop offset="48%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#6D5BFF" />
                    </linearGradient>
                    <linearGradient
                      id={`${scopeId}-ribbon-sheen`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                      <stop
                        offset="50%"
                        stopColor="#FFFFFF"
                        stopOpacity="0.34"
                      />
                      <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  <path
                    d="M -4 4 C 24 28, 64 32, 180 32 C 296 32, 336 28, 364 4 L 364 116 C 336 92, 296 88, 180 88 C 64 88, 24 92, -4 116 Z"
                    fill={`url(#${scopeId}-ribbon)`}
                  />
                  <path
                    d="M -4 4 C 24 28, 64 32, 180 32 C 296 32, 336 28, 364 4"
                    fill="none"
                    stroke="rgba(255,255,255,0.42)"
                    strokeWidth="1.2"
                  />

                  {!shouldReduceMotion && isRecoveryHovered && (
                    <motion.rect
                      y="0"
                      width="110"
                      height="120"
                      fill={`url(#${scopeId}-ribbon-sheen)`}
                      initial={{ x: -120 }}
                      animate={{ x: 380 }}
                      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                </svg>

                <div className="absolute inset-0 flex items-center justify-center gap-1.5 text-white">
                  <LoopBrandMark className="h-5 w-8 text-white" />
                  <span className="text-xl font-semibold leading-none tracking-tight">
                    {brandName}
                  </span>
                </div>
              </div>

              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-10"
                style={{
                  background:
                    'linear-gradient(to bottom, var(--mfg-fade) 0%, transparent 100%)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-10"
                style={{
                  background:
                    'linear-gradient(to top, var(--mfg-fade) 0%, transparent 100%)',
                }}
              />
            </div>

            <div className="relative z-10 px-6 pb-6 pt-3">
              <h3
                style={{ color: 'var(--mfg-title)' }}
                className="text-base font-semibold leading-snug tracking-tight"
              >
                {recoveryTitle}
              </h3>
              <p
                style={{ color: 'var(--mfg-desc)' }}
                className="mt-2 text-sm leading-relaxed"
              >
                {recoveryDescription}
              </p>
            </div>
          </motion.article>

          {/* Card 3: Aurora Mesh Membership CTA Card */}
          <motion.article
            ref={ctaCardRef}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.16,
              ease: [0.22, 1, 0.36, 1],
            }}
            onMouseMove={handleCtaMove}
            onMouseLeave={handleCtaLeave}
            style={cardSurfaceStyle}
            className="relative flex min-h-96 flex-col justify-between overflow-hidden rounded-3xl border"
          >
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-56"
              style={{
                opacity: 'var(--mfg-aurora-opacity)',
                backgroundImage: shouldReduceMotion
                  ? 'radial-gradient(95% 95% at 78% 16%, #0EC4FF 0%, #58B4FC 30%, rgba(142, 132, 247, 0.72) 58%, transparent 100%), radial-gradient(90% 90% at 14% 12%, #9A86FA 0%, rgba(154, 134, 250, 0.45) 50%, transparent 100%)'
                  : dynamicAurora,
              }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-32 h-28"
              style={{
                background:
                  'linear-gradient(to bottom, transparent 0%, var(--mfg-card-bg) 100%)',
              }}
            />

            <div className="relative z-10 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-white/25 text-white backdrop-blur-sm">
                <Zap className="h-5 w-5 fill-white text-white" />
              </div>
            </div>

            <div className="relative z-10 px-6 pb-6 pt-10">
              <h3
                style={{ color: 'var(--mfg-title)' }}
                className="text-xl font-semibold leading-snug tracking-tight"
              >
                {ctaTitle}
              </h3>
              <p
                style={{ color: 'var(--mfg-desc)' }}
                className="mt-3 text-sm leading-relaxed"
              >
                {ctaDescription}
              </p>

              <div className="mt-6">
                <motion.button
                  type="button"
                  onClick={handleCtaClick}
                  whileHover={
                    interactive && !shouldReduceMotion
                      ? { y: -1, scale: 1.02 }
                      : undefined
                  }
                  whileTap={
                    interactive && !shouldReduceMotion
                      ? { scale: 0.97 }
                      : undefined
                  }
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  style={{
                    backgroundColor: 'var(--mfg-btn-bg)',
                    color: 'var(--mfg-btn-text)',
                  }}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium shadow-sm transition-opacity',
                    interactive
                      ? 'cursor-pointer hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2'
                      : 'cursor-default'
                  )}
                >
                  {started ? (
                    <>
                      <Check className="h-4 w-4" />
                      Ready to Launch
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      {ctaLabel}
                    </>
                  )}
                </motion.button>
              </div>
            </div>
          </motion.article>
        </div>
      </section>
    );
  }
);

MembershipFeatureGrid.displayName = 'MembershipFeatureGrid';

export const component = MembershipFeatureGrid;
export const Component = MembershipFeatureGrid;
export default MembershipFeatureGrid;