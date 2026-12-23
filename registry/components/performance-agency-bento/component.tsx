'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface BentoProductItem {
  id: string;
  name: string;
  subtitle: string;
  price: string;
  ordersCount: number;
  backdrop: 'sky' | 'periwinkle' | 'peach';
  illustration: 'sneaker' | 'backpack' | 'headphone';
}

export interface PerformanceAgencyBentoProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Primary headline lead text (muted) */
  headlinePrefix?: string;
  /** Emphasized bold phrase inside the headline */
  headlineEmphasis?: string;
  /** Trailing headline text (muted) */
  headlineSuffix?: string;
  /** CTA button text */
  ctaLabel?: string;
  /** Optional click handler for the CTA button */
  onCtaClick?: () => void;
  /** Automatically cycle card animations */
  autoPlay?: boolean;
  /** Animation speed multiplier (0.5 to 2) */
  animationSpeed?: number;
  /** Allow hover/click interactions on cards */
  interactiveHover?: boolean;
  /** Color theme mode */
  theme?: 'auto' | 'light' | 'dark';
  /** Custom product cards for E-Commerce Systems */
  products?: BentoProductItem[];
}

const DEFAULT_PRODUCTS: BentoProductItem[] = [
  {
    id: 'cloudstrike-x1',
    name: 'Cloudstrike X1',
    subtitle: 'Lightweight. All day comfort',
    price: '$128',
    ordersCount: 135,
    backdrop: 'sky',
    illustration: 'sneaker',
  },
  {
    id: 'ufl-backpack',
    name: 'UFL Backpack',
    subtitle: 'Lightweight. All day comfort',
    price: '$200',
    ordersCount: 138,
    backdrop: 'periwinkle',
    illustration: 'backpack',
  },
  {
    id: 'smart-headphone',
    name: 'Smart Headphone',
    subtitle: 'Lightweight. All day comfort',
    price: '$128',
    ordersCount: 141,
    backdrop: 'peach',
    illustration: 'headphone',
  },
];

const PRODUCT_BACKDROPS: Record<BentoProductItem['backdrop'], string> = {
  sky: 'linear-gradient(180deg, #87ccf6 0%, #63b5ec 100%)',
  periwinkle: 'linear-gradient(180deg, #98ade6 0%, #7d94d6 100%)',
  peach: 'linear-gradient(180deg, #ebb092 0%, #de9371 100%)',
};

const SneakerIllustration = React.memo(function SneakerIllustration({
  uid,
}: {
  uid: string;
}) {
  return (
    <svg
      viewBox="0 0 160 96"
      fill="none"
      aria-hidden="true"
      className="h-20 w-32 drop-shadow-md"
    >
      <defs>
        <linearGradient id={`${uid}-sole`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbe4f0" />
        </linearGradient>
        <linearGradient id={`${uid}-upper`} x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="84" rx="58" ry="6" fill="#0f172a" fillOpacity="0.16" />
      <path
        d="M22 65C22 57 32 51 47 47L68 35C73 32 79 26 83 19C85 16 90 16 93 20C99 28 109 34 122 36C134 38 142 48 141 60C140 69 133 74 122 75H37C27 75 22 71 22 65Z"
        fill={`url(#${uid}-upper)`}
      />
      <path
        d="M24 64C24 69 29 73 39 73H124C135 73 141 68 141 61C133 65 120 66 103 65L55 62C41 61 30 62 24 64Z"
        fill={`url(#${uid}-sole)`}
      />
      <path
        d="M44 55C54 50 67 49 79 54C90 59 102 60 116 56C125 53 132 54 137 58"
        stroke="#0f172a"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M66 36L82 46M75 30L90 40M84 25L97 34"
        stroke="#f97316"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M34 62C44 56 59 55 72 60"
        stroke="#0ea5e9"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
});

const BackpackIllustration = React.memo(function BackpackIllustration({
  uid,
}: {
  uid: string;
}) {
  return (
    <svg
      viewBox="0 0 120 110"
      fill="none"
      aria-hidden="true"
      className="h-24 w-24 drop-shadow-md"
    >
      <defs>
        <linearGradient id={`${uid}-pack`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="99" rx="34" ry="5" fill="#0f172a" fillOpacity="0.18" />
      <path
        d="M48 22C48 14 53 10 60 10C67 10 72 14 72 22"
        stroke="#1e293b"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect
        x="28"
        y="22"
        width="64"
        height="72"
        rx="20"
        fill={`url(#${uid}-pack)`}
      />
      <path
        d="M35 45C35 37 42 32 50 32H70C78 32 85 37 85 45"
        stroke="#475569"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="36"
        y="54"
        width="48"
        height="32"
        rx="10"
        fill="#1e293b"
        stroke="#475569"
        strokeWidth="1.5"
      />
      <line
        x1="44"
        y1="62"
        x2="76"
        y2="62"
        stroke="#64748b"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="60" cy="76" r="2.5" fill="#94a3b8" />
    </svg>
  );
});

const HeadphoneIllustration = React.memo(function HeadphoneIllustration({
  uid,
}: {
  uid: string;
}) {
  return (
    <svg
      viewBox="0 0 120 110"
      fill="none"
      aria-hidden="true"
      className="h-24 w-24 drop-shadow-md"
    >
      <defs>
        <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3f3f46" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="96" rx="32" ry="5" fill="#0f172a" fillOpacity="0.16" />
      <path
        d="M27 56C27 33 41 18 60 18C79 18 93 33 93 56"
        stroke={`url(#${uid}-band)`}
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect
        x="20"
        y="52"
        width="20"
        height="34"
        rx="10"
        fill="#18181b"
        stroke="#52525b"
        strokeWidth="1.5"
      />
      <rect
        x="80"
        y="52"
        width="20"
        height="34"
        rx="10"
        fill="#18181b"
        stroke="#52525b"
        strokeWidth="1.5"
      />
      <rect x="34" y="56" width="8" height="26" rx="4" fill="#3f3f46" />
      <rect x="78" y="56" width="8" height="26" rx="4" fill="#3f3f46" />
    </svg>
  );
});

function ProductArt({
  kind,
  uid,
}: {
  kind: BentoProductItem['illustration'];
  uid: string;
}) {
  if (kind === 'sneaker') return <SneakerIllustration uid={uid} />;
  if (kind === 'backpack') return <BackpackIllustration uid={uid} />;
  return <HeadphoneIllustration uid={uid} />;
}

/**
 * Card 1: E-Commerce Systems
 * Continuous 5-slot circular arc wheel (-74 / -37 / 0 / +37 / +74 deg)
 * with tight bottom pivot (50% 192%), 1.45s step cadence, 0.82s silky glide easing,
 * keyboard arrow navigation, focus/hover pause, WCAG AA contrast, and dynamic Orders Today counter.
 */
function EcommerceStage({
  products,
  autoPlay,
  speed,
  interactive,
  reducedMotion,
  uid,
}: {
  products: BentoProductItem[];
  autoPlay: boolean;
  speed: number;
  interactive: boolean;
  reducedMotion: boolean;
  uid: string;
}) {
  const baseOrders = products[0]?.ordersCount ?? 135;
  const [step, setStep] = useState(0);
  const [ordersToday, setOrdersToday] = useState(baseOrders);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setOrdersToday(baseOrders);
  }, [baseOrders]);

  useEffect(() => {
    if (!autoPlay || reducedMotion || isPaused || products.length < 2) return;
    const stepMs = Math.max(700, Math.round(1450 / speed));
    const timer = window.setInterval(() => {
      setStep((prev) => prev + 1);
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion, isPaused, speed, products.length]);

  useEffect(() => {
    if (!autoPlay || reducedMotion || isPaused) return;
    const sequence = [0, 1, 2, 3, 4, 5, 6, 6, 6, 6].map((d) => baseOrders + d);
    let seqIdx = 0;
    const tickMs = Math.max(220, Math.round(433 / speed));
    const timer = window.setInterval(() => {
      seqIdx = (seqIdx + 1) % sequence.length;
      setOrdersToday(sequence[seqIdx]);
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion, isPaused, speed, baseOrders]);

  const total = Math.max(1, products.length);
  const visibleOffsets = [-2, -1, 0, 1, 2];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || products.length < 2) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setStep((prev) => prev + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setStep((prev) => prev - 1);
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="E-commerce product showcase"
      onKeyDown={handleKeyDown}
      onFocusCapture={() => {
        if (interactive) setIsPaused(true);
      }}
      onBlurCapture={(e) => {
        if (interactive && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      onMouseEnter={() => {
        if (interactive) setIsPaused(true);
      }}
      onMouseLeave={() => {
        if (interactive) setIsPaused(false);
      }}
      className="relative h-56 w-full overflow-hidden select-none sm:h-64"
      style={{
        background:
          'linear-gradient(180deg, #8bc1f4 0%, #a9d2f9 58%, #cde6fd 100%)',
      }}
    >
      {/* Ambient bottom glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
        style={{
          background:
            'radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0) 75%)',
        }}
      />

      {/* Soft atmospheric left & right sky-blue mist edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-14"
        style={{
          background:
            'linear-gradient(90deg, rgba(145, 195, 242, 0.72) 0%, rgba(145, 195, 242, 0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-14"
        style={{
          background:
            'linear-gradient(270deg, rgba(145, 195, 242, 0.72) 0%, rgba(145, 195, 242, 0) 100%)',
        }}
      />

      {/* Fixed top-center Orders Today pill */}
      <div
        aria-live="off"
        className="absolute top-2.5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-800 shadow-md ring-1 ring-slate-200"
      >
        <motion.span
          key={ordersToday}
          initial={reducedMotion ? false : { opacity: 0.45, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 / speed, ease: [0.22, 1, 0.36, 1] }}
          className="font-semibold tabular-nums text-slate-950"
        >
          {ordersToday}
        </motion.span>
        <span className="text-slate-600">Orders Today</span>
      </div>

      {/* Continuous 5-slot bottom-pivoted circular arc wheel */}
      <div className="relative flex h-full w-full items-center justify-center pt-5">
        {visibleOffsets.map((offset) => {
          const virtualIndex = step + offset;
          const productIndex = ((virtualIndex % total) + total) % total;
          const item = products[productIndex];
          const isCenter = offset === 0;
          const isSide = Math.abs(offset) === 1;
          const targetRotate = offset * 37;
          const targetY = isCenter ? 6 : isSide ? 14 : 26;
          const targetScale = isCenter ? 1 : isSide ? 0.94 : 0.88;
          const targetOpacity = isCenter ? 1 : isSide ? 0.72 : 0;

          return (
            <motion.button
              key={virtualIndex}
              type="button"
              onClick={() => {
                if (interactive && offset !== 0) {
                  setStep((prev) => prev + offset);
                  setOrdersToday(item.ordersCount);
                }
              }}
              aria-label={`Select ${item.name}, ${item.price}`}
              aria-pressed={isCenter}
              aria-hidden={Math.abs(offset) >= 2}
              tabIndex={Math.abs(offset) >= 2 ? -1 : 0}
              initial={false}
              animate={{
                rotate: targetRotate,
                y: targetY,
                scale: targetScale,
                opacity: targetOpacity,
              }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 0.82 / speed,
                      ease: [0.42, 0, 0.2, 1],
                    }
              }
              style={{
                zIndex: isCenter ? 20 : isSide ? 10 : 5,
                transformOrigin: '50% 192%',
                pointerEvents: Math.abs(offset) >= 2 ? 'none' : 'auto',
                boxShadow: isCenter
                  ? '0 14px 32px rgba(37, 117, 214, 0.22), 0 0 0 2.5px rgba(255,255,255,0.92), 0 0 18px rgba(255,255,255,0.52)'
                  : '0 8px 20px rgba(37, 117, 214, 0.12), 0 0 0 2px rgba(255,255,255,0.45)',
              }}
              className={cn(
                'absolute w-44 rounded-2xl bg-white p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 sm:w-48',
                interactive && !isCenter ? 'cursor-pointer' : 'cursor-default'
              )}
            >
              <div
                className="flex h-24 w-full items-center justify-center rounded-xl sm:h-28"
                style={{ background: PRODUCT_BACKDROPS[item.backdrop] }}
              >
                <ProductArt
                  kind={item.illustration}
                  uid={`${uid}-${item.id}-${virtualIndex}`}
                />
              </div>
              <div className="px-1.5 pt-2.5 pb-1">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {item.name}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {item.subtitle}
                </p>
                <p className="mt-1.5 text-xs font-semibold tabular-nums text-slate-900">
                  {item.price}
                </p>
                <div className="mt-2 flex items-center gap-1" aria-hidden="true">
                  {products.map((dot, dotIdx) => (
                    <span
                      key={dot.id}
                      className={cn(
                        'h-1.5 w-1.5 rounded-full transition-colors duration-200',
                        dotIdx === productIndex
                          ? 'bg-slate-800'
                          : 'bg-slate-300'
                      )}
                    />
                  ))}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Card 2: Enterprise SLA
 * Phased 3D envelope choreography with structurally nested flap hinge,
 * clean retract-before-close reset (zero flap-over-badge clipping),
 * and manual click override that works reliably even while hovering.
 */
function EnterpriseSlaStage({
  autoPlay,
  speed,
  interactive,
  reducedMotion,
}: {
  autoPlay: boolean;
  speed: number;
  interactive: boolean;
  reducedMotion: boolean;
}) {
  // Phases: 0=closed, 1=flap open, 2=badge up, 3=top pill, 4=all pills, 5=retracting badge before closing flap
  const [phase, setPhase] = useState<number>(reducedMotion ? 4 : 0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [manualOverride, setManualOverride] = useState<'open' | 'closed' | null>(null);

  const isInteracting = hovered || focused;

  useEffect(() => {
    if (reducedMotion) {
      setPhase(4);
      return;
    }
    if (!autoPlay || isInteracting || manualOverride !== null) return;

    let cancelled = false;
    const timeouts: number[] = [];

    const runCycle = () => {
      if (cancelled) return;
      setPhase(0);
      timeouts.push(window.setTimeout(() => !cancelled && setPhase(1), Math.round(360 / speed)));
      timeouts.push(window.setTimeout(() => !cancelled && setPhase(2), Math.round(860 / speed)));
      timeouts.push(window.setTimeout(() => !cancelled && setPhase(3), Math.round(1460 / speed)));
      timeouts.push(window.setTimeout(() => !cancelled && setPhase(4), Math.round(1820 / speed)));
      // Smoothly retract pills & badge while flap stays open before closing flap
      timeouts.push(window.setTimeout(() => !cancelled && setPhase(5), Math.round(3350 / speed)));
      timeouts.push(window.setTimeout(() => !cancelled && setPhase(0), Math.round(3750 / speed)));
      timeouts.push(window.setTimeout(() => !cancelled && runCycle(), Math.round(4200 / speed)));
    };

    runCycle();

    return () => {
      cancelled = true;
      timeouts.forEach((id) => window.clearTimeout(id));
    };
  }, [autoPlay, reducedMotion, isInteracting, manualOverride, speed]);

  const effectivePhase =
    manualOverride === 'open'
      ? 4
      : manualOverride === 'closed'
        ? 0
        : isInteracting
          ? 4
          : phase;

  const flapOpen = effectivePhase >= 1;
  const badgeUp = effectivePhase >= 2 && effectivePhase <= 4;
  const topPillVisible = effectivePhase >= 3 && effectivePhase <= 4;
  const sidePillsVisible = effectivePhase === 4;

  return (
    <div
      className="relative flex h-56 w-full items-end justify-center overflow-hidden select-none sm:h-64"
      style={{
        background:
          'linear-gradient(180deg, #8abef3 0%, #b4d8fa 62%, #def5fd 100%)',
      }}
      onMouseEnter={() => {
        if (interactive) setHovered(true);
      }}
      onMouseLeave={() => {
        if (interactive) {
          setHovered(false);
          setManualOverride(null);
        }
      }}
    >
      {/* Luminous floor aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-0 h-14"
        style={{
          background:
            'radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0) 78%)',
        }}
      />

      {/* Interactive envelope stage */}
      <button
        type="button"
        onClick={() => {
          if (interactive) {
            setManualOverride(flapOpen ? 'closed' : 'open');
          }
        }}
        onFocus={() => {
          if (interactive) setFocused(true);
        }}
        onBlur={() => {
          if (interactive) {
            setFocused(false);
            setManualOverride(null);
          }
        }}
        aria-label={
          flapOpen
            ? 'Close SLA guarantee envelope (24/7 Support, 99.9% Uptime, under 1 minute response)'
            : 'Open SLA guarantee envelope'
        }
        aria-expanded={flapOpen}
        style={{ perspective: '900px' }}
        className={cn(
          'relative mb-0 flex h-48 w-64 items-end justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2',
          interactive ? 'cursor-pointer' : 'cursor-default'
        )}
      >
        {/* Envelope body container (hinges flap directly at top-0 of h-28 body) */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative h-28 w-56"
        >
          {/* Inner pocket backdrop behind rising tile */}
          <div
            style={{
              zIndex: 10,
              background: 'linear-gradient(180deg, #ddecfb 0%, #eef6ff 100%)',
            }}
            className="absolute inset-0 rounded-t-2xl"
          />

          {/* 3D-hinged top flap anchored at top-0 of envelope body */}
          <motion.div
            initial={false}
            animate={{
              rotateX: flapOpen ? 180 : 0,
            }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.48 / speed, ease: [0.22, 1, 0.36, 1] }
            }
            style={{
              transformOrigin: '50% 0%',
              zIndex: flapOpen ? 8 : 25,
            }}
            className="absolute top-0 left-0 h-16 w-full"
          >
            <svg
              viewBox="0 0 224 68"
              fill="none"
              className="h-full w-full drop-shadow-sm"
              preserveAspectRatio="none"
            >
              <path
                d="M0 10C0 4.5 4.5 0 10 0H214C219.5 0 224 4.5 224 10L124 62C116.5 66 107.5 66 100 62L0 10Z"
                fill={flapOpen ? '#f6faff' : '#eef5fd'}
                stroke="#ffffff"
                strokeWidth="1.6"
              />
            </svg>
          </motion.div>

          {/* Rising glossy checkmark tile clipped cleanly at envelope base */}
          <div
            style={{ zIndex: 15 }}
            className="absolute inset-x-0 bottom-0 flex h-44 items-end justify-center overflow-hidden"
          >
            <motion.div
              initial={false}
              animate={{
                y: badgeUp ? -56 : 44,
                scale: badgeUp ? 1 : 0.85,
                opacity: badgeUp ? 1 : 0,
              }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : {
                      type: 'spring',
                      stiffness: 210 * speed,
                      damping: 22,
                      mass: 0.9,
                    }
              }
              className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg ring-1 ring-white"
              style={{
                background:
                  'linear-gradient(155deg, #4b9bff 0%, #7ec0ff 55%, #b2dcff 100%)',
                boxShadow:
                  '0 12px 26px rgba(37, 132, 245, 0.34), inset 0 2px 3px rgba(255,255,255,0.68)',
              }}
            >
              <svg
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="h-8 w-8"
              >
                <motion.path
                  d="M6.5 14.5L11.5 19.5L21.5 9"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={false}
                  animate={{ pathLength: badgeUp ? 1 : 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.4 / speed,
                          delay: badgeUp ? 0.08 / speed : 0,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                />
              </svg>
            </motion.div>
          </div>

          {/* Envelope front V-pocket overlay */}
          <div
            style={{ zIndex: 20 }}
            className="absolute inset-0 overflow-hidden rounded-t-2xl"
          >
            <svg
              viewBox="0 0 224 112"
              fill="none"
              className="h-full w-full"
              preserveAspectRatio="none"
            >
              <path d="M0 0L112 66L0 112V0Z" fill="#f2f8ff" />
              <path d="M224 0L112 66L224 112V0Z" fill="#ecf4fd" />
              <path d="M0 112L112 58L224 112H0Z" fill="#f7fbff" />
              <path d="M0 0L112 66L224 0" stroke="#ffffff" strokeWidth="1.6" />
              <path
                d="M0 112L94 60M224 112L130 60"
                stroke="#d5e7f9"
                strokeWidth="1.2"
              />
            </svg>
          </div>
        </div>

        {/* Top pill: 24/7 Support */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            y: topPillVisible ? -154 : -124,
            scale: topPillVisible ? 1 : 0.65,
            opacity: topPillVisible ? 1 : 0,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 280 * speed, damping: 22 }
          }
          style={{ zIndex: 30 }}
          className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-md ring-1 ring-sky-100"
        >
          <span className="font-semibold tabular-nums text-sky-600">24/7</span>
          <span className="text-slate-600">Support</span>
        </motion.div>

        {/* Left pill: 99.9% Uptime */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            x: sidePillsVisible ? -82 : -24,
            y: sidePillsVisible ? -96 : -82,
            scale: sidePillsVisible ? 1 : 0.6,
            opacity: sidePillsVisible ? 1 : 0,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 260 * speed, damping: 21 }
          }
          style={{ zIndex: 30 }}
          className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-md ring-1 ring-sky-100"
        >
          <span className="font-semibold tabular-nums text-sky-600">99.9%</span>
          <span className="text-slate-600">Uptime</span>
        </motion.div>

        {/* Right pill: <1 Response */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            x: sidePillsVisible ? 82 : 24,
            y: sidePillsVisible ? -96 : -82,
            scale: sidePillsVisible ? 1 : 0.6,
            opacity: sidePillsVisible ? 1 : 0,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 260 * speed, damping: 21 }
          }
          style={{ zIndex: 30 }}
          className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-md ring-1 ring-sky-100"
        >
          <span className="font-semibold tabular-nums text-sky-600">&lt;1</span>
          <span className="text-slate-600">Response</span>
        </motion.div>
      </button>
    </div>
  );
}

/**
 * Card 3: Custom Development
 * Rigid rotating cross-spoke orbital wheel around stationary studio hub
 * with hover/focus pause and valid role="img" ARIA semantics.
 */
function CustomDevStage({
  autoPlay,
  speed,
  interactive,
  reducedMotion,
}: {
  autoPlay: boolean;
  speed: number;
  interactive: boolean;
  reducedMotion: boolean;
}) {
  const [step, setStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!autoPlay || reducedMotion || isPaused) return;
    const intervalMs = Math.max(650, Math.round(1200 / speed));
    const timer = window.setInterval(() => {
      setStep((prev) => prev + 1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion, isPaused, speed]);

  return (
    <div
      className="relative flex h-52 w-full items-center justify-center overflow-hidden select-none sm:h-56"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, #e5f3ff 0%, #b7d7f8 58%, #95c2f2 100%)',
      }}
      onMouseEnter={() => {
        if (interactive) setIsPaused(true);
      }}
      onMouseLeave={() => {
        if (interactive) setIsPaused(false);
      }}
      onFocusCapture={() => {
        if (interactive) setIsPaused(true);
      }}
      onBlurCapture={(e) => {
        if (interactive && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
    >
      {/* Rigid rotating spoke-and-tile orbital wheel */}
      <motion.div
        initial={false}
        animate={{ rotate: -step * 90 }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : {
                duration: 0.52 / speed,
                ease: [0.34, 1.18, 0.64, 1],
              }
        }
        className="relative flex h-44 w-44 items-center justify-center"
      >
        {/* Rotating spoke lines & node dots */}
        <svg
          viewBox="0 0 180 180"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <line
            x1="90"
            y1="20"
            x2="90"
            y2="160"
            stroke="#ffffff"
            strokeOpacity="0.88"
            strokeWidth="1.5"
          />
          <line
            x1="20"
            y1="90"
            x2="160"
            y2="90"
            stroke="#ffffff"
            strokeOpacity="0.88"
            strokeWidth="1.5"
          />
          <circle cx="90" cy="48" r="2.2" fill="#ffffff" />
          <circle cx="90" cy="132" r="2.2" fill="#ffffff" />
          <circle cx="48" cy="90" r="2.2" fill="#ffffff" />
          <circle cx="132" cy="90" r="2.2" fill="#ffffff" />
        </svg>

        {/* Top (12 o'clock): Framework */}
        <div
          role="img"
          aria-label="Framework Runtime"
          className="absolute top-0 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-100"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6">
            <circle cx="12" cy="12" r="9" fill="#0f172a" />
            <path
              d="M9 15.5V8.5L15.5 15.5V8.5"
              stroke="#ffffff"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Right (3 o'clock): Database */}
        <div
          role="img"
          aria-label="Data Layer"
          className="absolute top-1/2 right-0 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-100"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6">
            <path
              d="M12 4C8.8 7.5 8 11.4 9.5 15.2C10.2 17 11.2 18.2 12 19.5C12.8 18.2 13.8 17 14.5 15.2C16 11.4 15.2 7.5 12 4Z"
              fill="#15803d"
            />
            <path
              d="M12 7V19"
              stroke="#86efac"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Bottom (6 o'clock): Frontend */}
        <div
          role="img"
          aria-label="Component Engine"
          className="absolute bottom-0 left-1/2 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-100"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6">
            <ellipse
              cx="12"
              cy="12"
              rx="8.5"
              ry="3.4"
              stroke="#0284c7"
              strokeWidth="1.4"
            />
            <ellipse
              cx="12"
              cy="12"
              rx="8.5"
              ry="3.4"
              transform="rotate(60 12 12)"
              stroke="#0284c7"
              strokeWidth="1.4"
            />
            <ellipse
              cx="12"
              cy="12"
              rx="8.5"
              ry="3.4"
              transform="rotate(120 12 12)"
              stroke="#0284c7"
              strokeWidth="1.4"
            />
            <circle cx="12" cy="12" r="1.8" fill="#0284c7" />
          </svg>
        </div>

        {/* Left (9 o'clock): Edge Runtime */}
        <div
          role="img"
          aria-label="Edge Runtime"
          className="absolute top-1/2 left-0 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-100"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-6 w-6">
            <path
              d="M12 3.5L19.5 7.8V16.2L12 20.5L4.5 16.2V7.8L12 3.5Z"
              fill="#22c55e"
              fillOpacity="0.2"
              stroke="#16a34a"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M12 8L15.5 10V14L12 16L8.5 14V10L12 8Z"
              fill="#16a34a"
            />
          </svg>
        </div>
      </motion.div>

      {/* Stationary center studio monogram hub */}
      <motion.button
        type="button"
        onClick={() => {
          if (interactive) setStep((prev) => prev + 1);
        }}
        whileHover={interactive && !reducedMotion ? { scale: 1.05 } : undefined}
        whileTap={interactive && !reducedMotion ? { scale: 0.96 } : undefined}
        aria-label="Rotate custom development architecture stack"
        className={cn(
          'absolute z-20 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg ring-1 ring-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2',
          interactive ? 'cursor-pointer' : 'cursor-default'
        )}
      >
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className="h-9 w-9">
          <circle cx="12" cy="12" r="3" fill="#0b84ff" />
          <path
            d="M12 18V29"
            stroke="#0b84ff"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M19 29V21.5C19 18.5 21.2 16.5 24 16.5C26.8 16.5 28.5 18.5 28.5 21.5V29"
            stroke="#0b84ff"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </motion.button>
    </div>
  );
}

/**
 * Card 4: UI/UX Design
 * Throttled rAF Depth slider (only re-renders on 0.1 value changes),
 * accessible 24px swatch targets with reactive accent color,
 * continuous tile marquee, and synchronized collaborator cursors.
 */
function UiUxDesignStage({
  autoPlay,
  speed,
  interactive,
  reducedMotion,
}: {
  autoPlay: boolean;
  speed: number;
  interactive: boolean;
  reducedMotion: boolean;
}) {
  const [depthVal, setDepthVal] = useState(5.0);
  const [selectedSwatch, setSelectedSwatch] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const lastDepthRef = useRef(5.0);

  useEffect(() => {
    if (!autoPlay || reducedMotion || isPaused) return;
    const cycleDuration = 4000 / speed;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = ((now - startTime) % cycleDuration) / cycleDuration;
      let nextDepth = 5.0;
      if (t >= 0.2 && t < 0.42) {
        const p = (t - 0.2) / 0.22;
        const eased = p * p * (3 - 2 * p);
        nextDepth = 5.0 + eased * 3.0;
      } else if (t >= 0.42 && t < 0.8) {
        nextDepth = 8.0;
      } else if (t >= 0.8 && t < 0.98) {
        const p = (t - 0.8) / 0.18;
        const eased = p * p * (3 - 2 * p);
        nextDepth = 8.0 - eased * 3.0;
      }
      const rounded = Math.round(nextDepth * 10) / 10;
      if (rounded !== lastDepthRef.current) {
        lastDepthRef.current = rounded;
        setDepthVal(rounded);
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [autoPlay, reducedMotion, isPaused, speed]);

  const depthPercent = 36 + ((depthVal - 5.0) / 3.0) * 40;
  const swatches = [
    { name: 'Indigo', hex: '#4f46e5' },
    { name: 'Violet', hex: '#6366f1' },
    { name: 'Amber', hex: '#f59e0b' },
    { name: 'Rose', hex: '#fb7185' },
  ];
  const activeAccent =
    selectedSwatch !== null ? swatches[selectedSwatch].hex : '#1e293b';

  const tiles = [
    { id: 'type', kind: 'type' as const },
    { id: 'wave', kind: 'wave' as const },
    { id: 'lens', kind: 'lens' as const },
    { id: 'motion', kind: 'motion' as const },
    { id: 'vector', kind: 'vector' as const },
  ];

  const track = [...tiles, ...tiles];

  return (
    <div
      className="relative flex h-52 w-full items-center justify-center overflow-hidden select-none sm:h-56"
      style={{
        background:
          'linear-gradient(180deg, #9ec9f5 0%, #c1defa 65%, #d6ebfe 100%)',
      }}
      onMouseEnter={() => {
        if (interactive) setIsPaused(true);
      }}
      onMouseLeave={() => {
        if (interactive) setIsPaused(false);
      }}
      onFocusCapture={() => {
        if (interactive) setIsPaused(true);
      }}
      onBlurCapture={(e) => {
        if (interactive && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
    >
      {/* Outer frosted glass shell */}
      <div
        className="relative flex h-44 w-48 flex-col justify-between rounded-2xl p-2 shadow-lg ring-1 ring-white"
        style={{ background: 'rgba(255, 255, 255, 0.42)' }}
      >
        {/* Inner crisp white inspector card */}
        <div className="relative flex flex-1 flex-col justify-start rounded-xl bg-white p-2.5 shadow-sm">
          {/* Depth slider driven directly by depthVal */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium text-slate-800">Depth</span>
              <span className="tabular-nums text-slate-600">
                {depthVal.toFixed(1)}
              </span>
            </div>
            <div className="relative h-1 w-full rounded-full bg-slate-200">
              <div
                className="h-full rounded-full transition-colors duration-200"
                style={{ width: `${depthPercent}%`, backgroundColor: activeAccent }}
              />
              <span
                className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white transition-colors duration-200"
                style={{ left: `${depthPercent}%`, backgroundColor: activeAccent }}
              />
            </div>
          </div>

          {/* Glow slider */}
          <div className="mt-2.5 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium text-slate-800">Glow</span>
              <span className="tabular-nums text-slate-600">88</span>
            </div>
            <div className="relative h-1 w-full rounded-full bg-slate-200">
              <div className="h-full w-3/5 rounded-full bg-slate-700" />
              <span className="absolute top-1/2 left-3/5 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900 ring-2 ring-white" />
            </div>
          </div>

          {/* Synchronized Pink "Web Design" cursor tracking the Depth slider thumb */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-7 z-30 flex items-center"
            style={{
              left: `${Math.max(4, depthPercent - 38)}%`,
            }}
          >
            <span className="whitespace-nowrap rounded-full bg-pink-600 px-2 py-0.5 text-xs font-medium text-white shadow-md">
              Web Design
            </span>
            <svg
              viewBox="0 0 12 12"
              fill="none"
              className="-ml-1 -mt-4 h-3 w-3 text-pink-600"
            >
              <path d="M1 1L11 4.5L5.8 6.4L4 11L1 1Z" fill="currentColor" />
            </svg>
          </div>
        </div>

        {/* Bottom frosted swatch + decorative zoom tray */}
        <div className="mt-1.5 flex items-center justify-between gap-2 px-0.5">
          <div
            role="group"
            aria-label="Accent color swatches"
            className="flex items-center rounded-full bg-white px-1 py-0.5 shadow-sm"
          >
            {swatches.map((swatch, i) => {
              const isSelected = (selectedSwatch ?? 0) === i;
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => {
                    if (interactive) setSelectedSwatch(i);
                  }}
                  aria-label={`Select ${swatch.name} accent swatch`}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600',
                    interactive ? 'cursor-pointer' : 'cursor-default'
                  )}
                >
                  <span
                    className={cn(
                      'h-3 w-3 rounded-full transition-transform',
                      interactive ? 'hover:scale-110' : '',
                      isSelected ? 'ring-2 ring-slate-800 ring-offset-1' : ''
                    )}
                    style={{ backgroundColor: swatch.hex }}
                  />
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="flex items-center gap-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 shadow-sm"
          >
            <span>−</span>
            <span>+</span>
          </div>
        </div>
      </div>

      {/* Horizontal scrolling design app tile strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-20 mt-1 -translate-y-1/2 overflow-hidden py-3"
      >
        <motion.div
          className="flex w-max items-center gap-3 px-2"
          animate={
            autoPlay && !reducedMotion ? { x: ['0%', '-50%'] } : { x: '0%' }
          }
          transition={
            autoPlay && !reducedMotion
              ? {
                  duration: 6.2 / speed,
                  ease: 'linear',
                  repeat: Infinity,
                }
              : { duration: 0 }
          }
        >
          {track.map((tile, idx) => (
            <div
              key={`${tile.id}-${idx}`}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-100"
            >
              {tile.kind === 'type' && (
                <span className="bg-gradient-to-br from-blue-600 to-fuchsia-500 bg-clip-text text-lg font-bold text-transparent">
                  Aa
                </span>
              )}
              {tile.kind === 'wave' && (
                <div
                  className="h-9 w-9 rounded-lg"
                  style={{
                    background:
                      'linear-gradient(135deg, #fde68a 0%, #fb7185 45%, #4f46e5 100%)',
                  }}
                />
              )}
              {tile.kind === 'lens' && (
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full"
                  style={{
                    background:
                      'conic-gradient(from 180deg, #93c5fd, #6366f1, #e0e7ff, #93c5fd)',
                  }}
                >
                  <div className="h-3 w-3 rounded-full bg-white" />
                </div>
              )}
              {tile.kind === 'motion' && (
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="h-5 w-5"
                  >
                    <path
                      d="M5 17L9 7H12L8 17H5ZM11 17L15 7H18L14 17H11Z"
                      fill="#18181b"
                    />
                  </svg>
                </div>
              )}
              {tile.kind === 'vector' && (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="h-6 w-6"
                >
                  <circle cx="9.5" cy="7.5" r="2.5" fill="#f43f5e" />
                  <circle cx="14.5" cy="7.5" r="2.5" fill="#fb923c" />
                  <circle cx="9.5" cy="12.5" r="2.5" fill="#a855f7" />
                  <circle cx="14.5" cy="12.5" r="2.5" fill="#38bdf8" />
                  <circle cx="9.5" cy="17.5" r="2.5" fill="#22c55e" />
                </svg>
              )}
            </div>
          ))}
        </motion.div>
      </div>

      {/* Sweeping blue "UI/UX Design" collaborator cursor */}
      <motion.div
        aria-hidden="true"
        animate={
          autoPlay && !reducedMotion
            ? {
                x: [24, 6, -24, -18, 24],
                y: [14, -4, 4, 8, 14],
              }
            : { x: 0, y: 0 }
        }
        transition={{
          duration: 4.0 / speed,
          ease: 'easeInOut',
          repeat: Infinity,
        }}
        className="pointer-events-none absolute right-6 bottom-12 z-30 flex items-center"
      >
        <svg
          viewBox="0 0 12 12"
          fill="none"
          className="-mr-1 -mt-4 h-3 w-3 text-sky-500"
        >
          <path d="M1 1L11 4.5L5.8 6.4L4 11L1 1Z" fill="currentColor" />
        </svg>
        <span className="whitespace-nowrap rounded-full bg-sky-600 px-2.5 py-0.5 text-xs font-medium text-white shadow-md">
          UI/UX Design
        </span>
      </motion.div>
    </div>
  );
}

/**
 * Card 5: Lightning Fast Hosting
 * Concentric rounded-square glass shockwave ripples expanding every 1.2s
 * from the stationary glossy white lightning medallion over subtle PCB traces.
 */
function LightningHostingStage({
  autoPlay,
  speed,
  interactive,
  reducedMotion,
  uid,
}: {
  autoPlay: boolean;
  speed: number;
  interactive: boolean;
  reducedMotion: boolean;
  uid: string;
}) {
  const [energized, setEnergized] = useState(false);

  return (
    <div
      className="relative flex h-52 w-full items-center justify-center overflow-hidden select-none sm:h-56"
      style={{
        background:
          'linear-gradient(180deg, #a6cef6 0%, #c1ddf9 58%, #cde4fb 100%)',
      }}
      onMouseEnter={() => {
        if (interactive) setEnergized(true);
      }}
      onMouseLeave={() => {
        if (interactive) setEnergized(false);
      }}
    >
      {/* Subtle PCB circuit trace lines */}
      <svg
        viewBox="0 0 260 210"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M0 105H44L62 123H90"
          stroke="#ffffff"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />
        <path
          d="M260 105H216L198 123H170"
          stroke="#ffffff"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />
        <path
          d="M130 0V36"
          stroke="#ffffff"
          strokeOpacity="0.48"
          strokeWidth="1.4"
        />
        <path
          d="M130 210V174"
          stroke="#ffffff"
          strokeOpacity="0.48"
          strokeWidth="1.4"
        />
      </svg>

      {/* Expanding concentric rounded-square glass shockwave ripples (1.2s cadence) */}
      {autoPlay && !reducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.96, opacity: 0.78 }}
            animate={{ scale: 1.24, opacity: 0 }}
            transition={{
              duration: 1.2 / speed,
              ease: [0.16, 1, 0.3, 1],
              repeat: Infinity,
              repeatDelay: 0,
            }}
            className="pointer-events-none absolute h-32 w-32 rounded-3xl"
            style={{
              border: '2px solid rgba(255, 255, 255, 0.85)',
              boxShadow: '0 0 18px rgba(255, 255, 255, 0.5)',
            }}
          />
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.96, opacity: 0.55 }}
            animate={{ scale: 1.32, opacity: 0 }}
            transition={{
              duration: 1.2 / speed,
              delay: 0.6 / speed,
              ease: [0.16, 1, 0.3, 1],
              repeat: Infinity,
              repeatDelay: 0,
            }}
            className="pointer-events-none absolute h-32 w-32 rounded-3xl"
            style={{
              border: '1.5px solid rgba(255, 255, 255, 0.7)',
            }}
          />
        </>
      )}

      {/* Outer translucent frosted bezel */}
      <div
        className="relative z-10 flex h-32 w-32 items-center justify-center rounded-3xl p-2"
        style={{
          background: 'rgba(255, 255, 255, 0.38)',
          boxShadow: '0 14px 36px rgba(37, 132, 245, 0.22)',
        }}
      >
        {/* Main glossy white medallion */}
        <motion.button
          type="button"
          onClick={() => {
            if (interactive) setEnergized((prev) => !prev);
          }}
          whileTap={interactive && !reducedMotion ? { scale: 0.95 } : undefined}
          aria-label="Toggle lightning hosting boost pulse"
          aria-pressed={energized}
          className={cn(
            'relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2',
            interactive ? 'cursor-pointer' : 'cursor-default'
          )}
        >
          <motion.svg
            viewBox="0 0 80 96"
            fill="none"
            aria-hidden="true"
            className="h-16 w-16 drop-shadow-md"
            animate={
              autoPlay && !reducedMotion
                ? { scale: energized ? 1.1 : [1, 1.045, 1] }
                : { scale: 1 }
            }
            transition={{
              duration: 1.2 / speed,
              ease: 'easeInOut',
              repeat: energized ? 0 : Infinity,
            }}
          >
            <defs>
              <linearGradient
                id={`${uid}-bolt`}
                x1="12"
                y1="6"
                x2="66"
                y2="90"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#63b8ff" />
                <stop offset="48%" stopColor="#1b84ff" />
                <stop offset="100%" stopColor="#a7dcff" />
              </linearGradient>
            </defs>
            <path
              d="M46.5 8.5C47.8 6.8 50.5 8.2 49.8 10.3L42.2 35.8H61.5C63.8 35.8 65.1 38.5 63.6 40.3L31.5 85.2C30.2 87 27.4 85.6 28.2 83.4L36.5 55.2H18.5C16.2 55.2 14.9 52.5 16.4 50.7L46.5 8.5Z"
              fill={`url(#${uid}-bolt)`}
            />
          </motion.svg>
        </motion.button>
      </div>
    </div>
  );
}

export const PerformanceAgencyBento = React.forwardRef<
  HTMLElement,
  PerformanceAgencyBentoProps
>(function PerformanceAgencyBento(
  {
    headlinePrefix = 'Not a generic agency. A studio with a ',
    headlineEmphasis = 'contractual commitment',
    headlineSuffix = ' to performance.',
    ctaLabel = 'Book a strategy call',
    onCtaClick,
    autoPlay = true,
    animationSpeed = 1,
    interactiveHover = true,
    theme = 'auto',
    products = DEFAULT_PRODUCTS,
    className,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const clampedSpeed = Math.min(2, Math.max(0.5, animationSpeed));

  const isForcedLight = theme === 'light';
  const isForcedDark = theme === 'dark';

  const containerSurface = isForcedLight
    ? 'bg-white text-slate-900'
    : isForcedDark
      ? 'bg-slate-950 text-slate-50'
      : 'bg-background text-foreground dark:bg-background dark:text-foreground';

  const cardSurface = isForcedLight
    ? 'bg-white border-slate-200 text-slate-900'
    : isForcedDark
      ? 'bg-slate-900 border-slate-800 text-slate-50'
      : 'bg-card border-border text-foreground dark:bg-card dark:border-border';

  const mutedText = isForcedLight
    ? 'text-slate-600'
    : isForcedDark
      ? 'text-slate-400'
      : 'text-muted-foreground dark:text-muted-foreground';

  const headingPrimary = isForcedLight
    ? 'text-slate-950'
    : isForcedDark
      ? 'text-white'
      : 'text-foreground dark:text-foreground';

  return (
    <section
      ref={ref}
      aria-labelledby={`${uid}-heading`}
      className={cn(
        'w-full px-4 py-8 sm:px-6 lg:px-8',
        containerSurface,
        className
      )}
      {...rest}
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* Header Row */}
        <div className="mb-7 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <h2
            id={`${uid}-heading`}
            className="max-w-lg text-2xl font-normal leading-tight tracking-tight sm:text-3xl"
          >
            <span className={mutedText}>{headlinePrefix}</span>
            <span className={cn('font-semibold', headingPrimary)}>
              {headlineEmphasis}
            </span>
            <span className={mutedText}>{headlineSuffix}</span>
          </h2>

          <motion.button
            type="button"
            onClick={onCtaClick}
            whileHover={
              !prefersReducedMotion ? { y: -1, scale: 1.02 } : undefined
            }
            whileTap={!prefersReducedMotion ? { scale: 0.98 } : undefined}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-xs font-medium text-white shadow-md transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 sm:text-sm"
            style={{
              background: 'linear-gradient(180deg, #4ba6ff 0%, #2488ff 100%)',
              boxShadow:
                '0 4px 14px rgba(36, 136, 255, 0.35), inset 0 1px 1px rgba(255,255,255,0.45)',
            }}
          >
            {ctaLabel}
          </motion.button>
        </div>

        {/* 5-Card Asymmetric Bento Grid (1-col mobile, 2-col sm, 12-col md+: 7+5 over 4+4+4) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-12">
          {/* Card 1: E-Commerce Systems */}
          <article
            className={cn(
              'col-span-1 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md sm:col-span-2 md:col-span-7',
              cardSurface
            )}
          >
            <EcommerceStage
              products={products}
              autoPlay={autoPlay}
              speed={clampedSpeed}
              interactive={interactiveHover}
              reducedMotion={prefersReducedMotion}
              uid={uid}
            />
            <div className="flex flex-1 flex-col justify-center p-5">
              <h3
                className={cn(
                  'text-base font-semibold tracking-tight',
                  headingPrimary
                )}
              >
                E-Commerce Systems
              </h3>
              <p
                className={cn(
                  'mt-1 text-xs leading-relaxed sm:text-sm',
                  mutedText
                )}
              >
                High-converting storefronts, real-time order pipelines, and
                unified merchandising workflows.
              </p>
            </div>
          </article>

          {/* Card 2: Enterprise SLA */}
          <article
            className={cn(
              'col-span-1 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md sm:col-span-2 md:col-span-5',
              cardSurface
            )}
          >
            <EnterpriseSlaStage
              autoPlay={autoPlay}
              speed={clampedSpeed}
              interactive={interactiveHover}
              reducedMotion={prefersReducedMotion}
            />
            <div className="flex flex-1 flex-col justify-center p-5">
              <h3
                className={cn(
                  'text-base font-semibold tracking-tight',
                  headingPrimary
                )}
              >
                Enterprise SLA
              </h3>
              <p
                className={cn(
                  'mt-1 text-xs leading-relaxed sm:text-sm',
                  mutedText
                )}
              >
                Contractually backed 99.9% uptime, 24/7 engineering support, and
                sub-minute incident response.
              </p>
            </div>
          </article>

          {/* Card 3: Custom Development */}
          <article
            className={cn(
              'col-span-1 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md md:col-span-4',
              cardSurface
            )}
          >
            <CustomDevStage
              autoPlay={autoPlay}
              speed={clampedSpeed}
              interactive={interactiveHover}
              reducedMotion={prefersReducedMotion}
            />
            <div className="flex flex-1 flex-col justify-center p-5">
              <h3
                className={cn(
                  'text-base font-semibold tracking-tight',
                  headingPrimary
                )}
              >
                Custom Development
              </h3>
              <p
                className={cn(
                  'mt-1 text-xs leading-relaxed sm:text-sm',
                  mutedText
                )}
              >
                Tailored systems engineered cleanly around your product
                architecture and workflow.
              </p>
            </div>
          </article>

          {/* Card 4: UI/UX Design */}
          <article
            className={cn(
              'col-span-1 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md md:col-span-4',
              cardSurface
            )}
          >
            <UiUxDesignStage
              autoPlay={autoPlay}
              speed={clampedSpeed}
              interactive={interactiveHover}
              reducedMotion={prefersReducedMotion}
            />
            <div className="flex flex-1 flex-col justify-center p-5">
              <h3
                className={cn(
                  'text-base font-semibold tracking-tight',
                  headingPrimary
                )}
              >
                UI/UX Design
              </h3>
              <p
                className={cn(
                  'mt-1 text-xs leading-relaxed sm:text-sm',
                  mutedText
                )}
              >
                Interactive design systems, component libraries, and
                conversion-tested interfaces.
              </p>
            </div>
          </article>

          {/* Card 5: Lightning Fast Hosting */}
          <article
            className={cn(
              'col-span-1 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md sm:col-span-2 md:col-span-4',
              cardSurface
            )}
          >
            <LightningHostingStage
              autoPlay={autoPlay}
              speed={clampedSpeed}
              interactive={interactiveHover}
              reducedMotion={prefersReducedMotion}
              uid={uid}
            />
            <div className="flex flex-1 flex-col justify-center p-5">
              <h3
                className={cn(
                  'text-base font-semibold tracking-tight',
                  headingPrimary
                )}
              >
                Lightning Fast Hosting
              </h3>
              <p
                className={cn(
                  'mt-1 text-xs leading-relaxed sm:text-sm',
                  mutedText
                )}
              >
                Edge-distributed global infrastructure built for instant page
                loads and peak traffic.
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
});

PerformanceAgencyBento.displayName = 'PerformanceAgencyBento';

export const component = PerformanceAgencyBento;
export const Component = PerformanceAgencyBento;
export default PerformanceAgencyBento;
