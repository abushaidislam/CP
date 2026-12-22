'use client';

import React, { useEffect, useId, useState } from 'react';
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
    ordersCount: 136,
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

/** Card 1: E-Commerce Systems */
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!autoPlay || reducedMotion || isPaused || products.length < 2) return;
    const intervalMs = Math.max(900, Math.round(2200 / speed));
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % products.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion, isPaused, speed, products.length]);

  const activeProduct = products[activeIndex] ?? products[0];

  const getSlot = (index: number): 'center' | 'left' | 'right' => {
    const total = products.length;
    if (index === activeIndex) return 'center';
    if ((index + 1) % total === activeIndex) return 'left';
    return 'right';
  };

  return (
    <div
      className="relative h-56 w-full overflow-hidden select-none sm:h-64"
      style={{
        background:
          'linear-gradient(180deg, #8bc1f4 0%, #a9d2f9 58%, #cde6fd 100%)',
      }}
      onMouseEnter={() => {
        if (interactive) setIsPaused(true);
      }}
      onMouseLeave={() => {
        if (interactive) setIsPaused(false);
      }}
    >
      {/* Ambient bottom glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
        style={{
          background:
            'radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 75%)',
        }}
      />

      {/* Floating orders pill anchored above center card */}
      <motion.div
        key={activeProduct.ordersCount}
        initial={reducedMotion ? false : { opacity: 0.7, y: -3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 / speed, ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-2.5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-800 shadow-md ring-1 ring-slate-200"
      >
        <span className="font-semibold tabular-nums text-slate-950">
          {activeProduct.ordersCount}
        </span>
        <span className="text-slate-500">Orders Today</span>
      </motion.div>

      {/* 3-card fan carousel */}
      <div className="relative flex h-full w-full items-center justify-center pt-5">
        {products.map((item, idx) => {
          const slot = getSlot(idx);
          const isCenter = slot === 'center';
          const targetX = slot === 'center' ? 0 : slot === 'left' ? -156 : 156;
          const targetY = isCenter ? 6 : 36;
          const targetRotate = slot === 'center' ? 0 : slot === 'left' ? -20 : 20;
          const targetScale = isCenter ? 1 : 0.86;
          const targetOpacity = isCenter ? 1 : 0.86;

          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => {
                if (interactive) setActiveIndex(idx);
              }}
              aria-label={`Select ${item.name} product card`}
              aria-pressed={isCenter}
              initial={false}
              animate={{
                x: targetX,
                y: targetY,
                rotate: targetRotate,
                scale: targetScale,
                opacity: targetOpacity,
              }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : {
                      type: 'spring',
                      stiffness: 220 * speed,
                      damping: 26,
                      mass: 0.9,
                    }
              }
              style={{ zIndex: isCenter ? 20 : 10 }}
              className={cn(
                'absolute w-44 rounded-2xl bg-white p-2 text-left shadow-xl ring-1 ring-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 sm:w-48',
                interactive ? 'cursor-pointer' : 'cursor-default'
              )}
            >
              <div
                className="flex h-24 w-full items-center justify-center rounded-xl sm:h-28"
                style={{ background: PRODUCT_BACKDROPS[item.backdrop] }}
              >
                <ProductArt kind={item.illustration} uid={`${uid}-${item.id}`} />
              </div>
              <div className="px-1.5 pt-2.5 pb-1">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {item.name}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {item.subtitle}
                </p>
                <p className="mt-1.5 text-xs font-semibold tabular-nums text-slate-900">
                  {item.price}
                </p>
                <div className="mt-2 flex items-center gap-1">
                  {products.map((dot, dotIdx) => (
                    <span
                      key={dot.id}
                      className={cn(
                        'h-1.5 w-1.5 rounded-full transition-colors duration-200',
                        dotIdx === idx ? 'bg-slate-800' : 'bg-slate-300'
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

/** Card 2: Enterprise SLA */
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
  const [isOpen, setIsOpen] = useState(true);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!autoPlay || reducedMotion || hovered) return;
    const cycleMs = Math.max(1200, Math.round(2400 / speed));
    const timer = window.setInterval(() => {
      setIsOpen((prev) => !prev);
    }, cycleMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion, hovered, speed]);

  const active = hovered ? true : isOpen;

  const pills = [
    {
      id: 'support',
      metric: '24/7',
      label: 'Support',
      openX: 0,
      openY: -66,
      delay: 0.12,
    },
    {
      id: 'uptime',
      metric: '99.9%',
      label: 'Uptime',
      openX: -84,
      openY: -12,
      delay: 0.2,
    },
    {
      id: 'response',
      metric: '<1m',
      label: 'Response',
      openX: 84,
      openY: -12,
      delay: 0.26,
    },
  ];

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
        if (interactive) setHovered(false);
      }}
    >
      {/* Luminous floor aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-0 h-14"
        style={{
          background:
            'radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 78%)',
        }}
      />

      {/* Interactive envelope button */}
      <button
        type="button"
        onClick={() => {
          if (interactive) setIsOpen((prev) => !prev);
        }}
        aria-label={
          active
            ? 'Close SLA guarantee envelope'
            : 'Open SLA guarantee envelope'
        }
        aria-expanded={active}
        className={cn(
          'relative mb-0 flex h-44 w-60 items-end justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
          interactive ? 'cursor-pointer' : 'cursor-default'
        )}
      >
        {/* Envelope back & open flap */}
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            y: active ? -42 : 0,
            opacity: active ? 1 : 0,
            scaleY: active ? 1 : 0.35,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.45 / speed, ease: [0.22, 1, 0.36, 1] }
          }
          className="absolute bottom-16 h-24 w-56 origin-bottom"
        >
          <svg viewBox="0 0 224 96" fill="none" className="h-full w-full">
            <path
              d="M6 94L103 14C108 10 116 10 121 14L218 94H6Z"
              fill="#eef6ff"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </svg>
        </motion.div>

        {/* Rising glossy checkmark tile */}
        <motion.div
          initial={false}
          animate={{
            y: active ? -44 : 18,
            scale: active ? 1 : 0.72,
            opacity: active ? 1 : 0,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  type: 'spring',
                  stiffness: 240 * speed,
                  damping: 22,
                  delay: active ? 0.08 / speed : 0,
                }
          }
          className="relative z-20 mb-8 flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg ring-1 ring-white"
          style={{
            background:
              'linear-gradient(155deg, #4b9bff 0%, #7ec0ff 55%, #b2dcff 100%)',
            boxShadow:
              '0 10px 24px rgba(37, 132, 245, 0.35), inset 0 2px 3px rgba(255,255,255,0.65)',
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
              animate={{ pathLength: active ? 1 : 0 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.36 / speed, delay: active ? 0.16 / speed : 0 }
              }
            />
          </svg>
        </motion.div>

        {/* Envelope front pocket */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 bottom-0 z-10 h-28 overflow-hidden rounded-t-2xl shadow-sm"
          style={{
            background: 'linear-gradient(180deg, #f7fbff 0%, #e4f0fb 100%)',
            border: '1px solid rgba(255,255,255,0.9)',
          }}
        >
          <svg
            viewBox="0 0 224 112"
            fill="none"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <path
              d="M0 0L112 66L224 0"
              stroke="#d4e6f8"
              strokeWidth="2"
              fill={
                active ? 'rgba(220,237,253,0.4)' : 'rgba(244,249,255,0.92)'
              }
            />
            <path
              d="M0 112L92 52M224 112L132 52"
              stroke="#dcebfb"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* Floating SLA metric pills */}
        {pills.map((pill) => (
          <motion.div
            key={pill.id}
            initial={false}
            animate={{
              x: active ? pill.openX : 0,
              y: active ? pill.openY : 12,
              scale: active ? 1 : 0.55,
              opacity: active ? 1 : 0,
            }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    type: 'spring',
                    stiffness: 260 * speed,
                    damping: 22,
                    delay: active ? pill.delay / speed : 0,
                  }
            }
            className="pointer-events-none absolute bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-xs font-medium shadow-md ring-1 ring-sky-100"
          >
            <span className="font-semibold tabular-nums text-sky-600">
              {pill.metric}
            </span>
            <span className="text-slate-600">{pill.label}</span>
          </motion.div>
        ))}
      </button>
    </div>
  );
}

/** Card 3: Custom Development (Counter-clockwise 90-deg orbital node swap) */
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

  useEffect(() => {
    if (!autoPlay || reducedMotion) return;
    const intervalMs = Math.max(700, Math.round(1350 / speed));
    const timer = window.setInterval(() => {
      setStep((prev) => prev + 1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion, speed]);

  const nodes = [
    { id: 'framework', baseIndex: 0, label: 'Framework Runtime' },
    { id: 'database', baseIndex: 3, label: 'Data Layer' },
    { id: 'frontend', baseIndex: 2, label: 'Component Engine' },
    { id: 'runtime', baseIndex: 1, label: 'Edge Runtime' },
  ];

  const getPosition = (slotIndex: number) => {
    const mod = ((slotIndex % 4) + 4) % 4;
    if (mod === 0) return { x: 0, y: -66 };
    if (mod === 1) return { x: -74, y: 0 };
    if (mod === 2) return { x: 0, y: 66 };
    return { x: 74, y: 0 };
  };

  return (
    <div
      className="relative flex h-52 w-full items-center justify-center overflow-hidden select-none sm:h-56"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, #e5f3ff 0%, #b7d7f8 58%, #95c2f2 100%)',
      }}
    >
      {/* Spoke connectors */}
      <svg
        viewBox="0 0 220 200"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute h-48 w-52"
      >
        <line
          x1="110"
          y1="34"
          x2="110"
          y2="166"
          stroke="#ffffff"
          strokeOpacity="0.85"
          strokeWidth="1.5"
        />
        <line
          x1="36"
          y1="100"
          x2="184"
          y2="100"
          stroke="#ffffff"
          strokeOpacity="0.85"
          strokeWidth="1.5"
        />
        <circle cx="110" cy="63" r="2.5" fill="#ffffff" />
        <circle cx="110" cy="137" r="2.5" fill="#ffffff" />
        <circle cx="71" cy="100" r="2.5" fill="#ffffff" />
        <circle cx="149" cy="100" r="2.5" fill="#ffffff" />
      </svg>

      {/* Center studio monogram hub */}
      <motion.button
        type="button"
        onClick={() => {
          if (interactive) setStep((prev) => prev + 1);
        }}
        whileHover={interactive && !reducedMotion ? { scale: 1.05 } : undefined}
        whileTap={interactive && !reducedMotion ? { scale: 0.96 } : undefined}
        aria-label="Rotate custom development architecture stack"
        className={cn(
          'relative z-20 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-lg ring-1 ring-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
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

      {/* 4 orbiting tech tiles */}
      {nodes.map((node) => {
        const pos = getPosition(node.baseIndex + step);
        return (
          <motion.div
            key={node.id}
            initial={false}
            animate={{ x: pos.x, y: pos.y }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    type: 'spring',
                    stiffness: 200 * speed,
                    damping: 22,
                    mass: 0.85,
                  }
            }
            aria-label={node.label}
            className="absolute z-10 flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-100"
          >
            {node.id === 'framework' && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="h-6 w-6"
              >
                <circle cx="12" cy="12" r="9" fill="#0f172a" />
                <path
                  d="M9 15.5V8.5L15.5 15.5V8.5"
                  stroke="#ffffff"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {node.id === 'database' && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="h-6 w-6"
              >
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
            )}
            {node.id === 'frontend' && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="h-6 w-6"
              >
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
            )}
            {node.id === 'runtime' && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="h-6 w-6"
              >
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
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

/** Card 4: UI/UX Design (Glass inspector + continuous tool carousel + floating cursor tags) */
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
  const [depthHigh, setDepthHigh] = useState(false);
  const [selectedSwatch, setSelectedSwatch] = useState(0);

  useEffect(() => {
    if (!autoPlay || reducedMotion) return;
    const intervalMs = Math.max(900, Math.round(1800 / speed));
    const timer = window.setInterval(() => {
      setDepthHigh((prev) => !prev);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion, speed]);

  const swatches = ['#4f46e5', '#2563eb', '#f59e0b', '#f97316'];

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
    >
      {/* Glass inspector panel */}
      <div className="relative flex h-44 w-44 flex-col justify-between rounded-2xl bg-white p-3 shadow-lg ring-1 ring-white">
        {/* Top sliders */}
        <div className="space-y-2.5 pt-0.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium text-slate-700">Depth</span>
              <span className="tabular-nums text-slate-500">
                {depthHigh ? '8.0' : '5.0'}
              </span>
            </div>
            <div className="relative h-1 w-full rounded-full bg-slate-200">
              <motion.div
                initial={false}
                animate={{ width: depthHigh ? '74%' : '48%' }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.7 / speed, ease: [0.22, 1, 0.36, 1] }
                }
                className="h-full rounded-full bg-slate-800"
              />
              <motion.span
                initial={false}
                animate={{ left: depthHigh ? '74%' : '48%' }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.7 / speed, ease: [0.22, 1, 0.36, 1] }
                }
                className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900 ring-2 ring-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium text-slate-700">Glow</span>
              <span className="tabular-nums text-slate-500">88</span>
            </div>
            <div className="relative h-1 w-full rounded-full bg-slate-200">
              <div className="h-full w-4/5 rounded-full bg-slate-700" />
              <span className="absolute top-1/2 left-4/5 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-900 ring-2 ring-white" />
            </div>
          </div>
        </div>

        {/* Bottom color swatch + zoom bar */}
        <div className="flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-1.5">
            {swatches.map((hex, i) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  if (interactive) setSelectedSwatch(i);
                }}
                aria-label={`Select accent swatch ${i + 1}`}
                className={cn(
                  'h-3.5 w-3.5 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
                  interactive
                    ? 'cursor-pointer hover:scale-110'
                    : 'cursor-default',
                  selectedSwatch === i
                    ? 'ring-2 ring-slate-800 ring-offset-1'
                    : ''
                )}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
            <span>−</span>
            <span>+</span>
          </div>
        </div>
      </div>

      {/* Horizontal scrolling design app tile strip */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 -translate-y-1/2 overflow-hidden py-3">
        <motion.div
          className="flex w-max items-center gap-3 px-2"
          animate={
            autoPlay && !reducedMotion ? { x: ['0%', '-50%'] } : { x: '0%' }
          }
          transition={
            autoPlay && !reducedMotion
              ? {
                  duration: 9 / speed,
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

      {/* Floating collaborator cursor tags with pointer arrows */}
      <motion.div
        aria-hidden="true"
        animate={
          autoPlay && !reducedMotion
            ? { x: [-14, 14, -14], y: [-3, 2, -3] }
            : { x: 0, y: 0 }
        }
        transition={{
          duration: 4.2 / speed,
          ease: 'easeInOut',
          repeat: Infinity,
        }}
        className="pointer-events-none absolute top-11 left-7 z-30 flex items-center"
      >
        <span className="rounded-full bg-pink-600 px-2.5 py-0.5 text-xs font-medium text-white shadow-md">
          Web Design
        </span>
        <svg
          viewBox="0 0 12 12"
          fill="none"
          className="-ml-1 -mt-4 h-3 w-3 text-pink-600"
        >
          <path d="M1 1L11 4.5L5.8 6.4L4 11L1 1Z" fill="currentColor" />
        </svg>
      </motion.div>

      <motion.div
        aria-hidden="true"
        animate={
          autoPlay && !reducedMotion
            ? { x: [12, -12, 12], y: [2, -3, 2] }
            : { x: 0, y: 0 }
        }
        transition={{
          duration: 3.8 / speed,
          ease: 'easeInOut',
          repeat: Infinity,
        }}
        className="pointer-events-none absolute right-6 bottom-11 z-30 flex items-center"
      >
        <svg
          viewBox="0 0 12 12"
          fill="none"
          className="-mr-1 -mt-4 h-3 w-3 text-sky-500"
        >
          <path d="M1 1L11 4.5L5.8 6.4L4 11L1 1Z" fill="currentColor" />
        </svg>
        <span className="rounded-full bg-sky-500 px-2.5 py-0.5 text-xs font-medium text-white shadow-md">
          UI/UX Design
        </span>
      </motion.div>
    </div>
  );
}

/** Card 5: Lightning Fast Hosting */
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
      {/* Subtle circuit trace lines with traveling energy pulses */}
      <svg
        viewBox="0 0 260 210"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M0 105H44L62 123H90"
          stroke="#ffffff"
          strokeOpacity="0.6"
          strokeWidth="1.5"
        />
        <path
          d="M260 105H216L198 123H170"
          stroke="#ffffff"
          strokeOpacity="0.6"
          strokeWidth="1.5"
        />
        <path
          d="M130 0V36"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <path
          d="M130 210V174"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {autoPlay && !reducedMotion && (
          <>
            <motion.circle
              r="2.5"
              fill="#ffffff"
              initial={{ cx: 4, cy: 105, opacity: 0 }}
              animate={{
                cx: [4, 44, 88],
                cy: [105, 105, 123],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 2.2 / speed,
                ease: 'easeInOut',
                repeat: Infinity,
              }}
            />
            <motion.circle
              r="2.5"
              fill="#ffffff"
              initial={{ cx: 256, cy: 105, opacity: 0 }}
              animate={{
                cx: [256, 216, 172],
                cy: [105, 105, 123],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 2.2 / speed,
                ease: 'easeInOut',
                repeat: Infinity,
                delay: 0.4 / speed,
              }}
            />
          </>
        )}
      </svg>

      {/* Outer translucent frosted halo */}
      <motion.div
        animate={
          autoPlay && !reducedMotion
            ? {
                scale: energized ? 1.07 : [1, 1.035, 1],
                opacity: energized ? 1 : [0.78, 1, 0.78],
              }
            : { scale: 1, opacity: 0.9 }
        }
        transition={{
          duration: 2.8 / speed,
          ease: 'easeInOut',
          repeat: energized ? 0 : Infinity,
        }}
        className="relative flex h-32 w-32 items-center justify-center rounded-3xl p-2"
        style={{
          background: 'rgba(255, 255, 255, 0.36)',
          boxShadow: '0 14px 36px rgba(37, 132, 245, 0.2)',
        }}
      >
        {/* Main glossy white medallion */}
        <motion.button
          type="button"
          onClick={() => {
            if (interactive) setEnergized((prev) => !prev);
          }}
          whileTap={interactive && !reducedMotion ? { scale: 0.95 } : undefined}
          aria-label="Trigger lightning hosting pulse"
          className={cn(
            'relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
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
                ? { scale: energized ? 1.1 : [1, 1.06, 1] }
                : { scale: 1 }
            }
            transition={{
              duration: 2.2 / speed,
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
      </motion.div>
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
    ? 'text-slate-500'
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
      aria-label="Performance agency capabilities bento grid"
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
          <h2 className="max-w-lg text-2xl font-normal leading-tight tracking-tight sm:text-3xl">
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
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg px-4 py-2 text-xs font-medium text-white shadow-md transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 sm:text-sm"
            style={{
              background: 'linear-gradient(180deg, #4ba6ff 0%, #2488ff 100%)',
              boxShadow:
                '0 4px 14px rgba(36, 136, 255, 0.35), inset 0 1px 1px rgba(255,255,255,0.45)',
            }}
          >
            {ctaLabel}
          </motion.button>
        </div>

        {/* 5-Card Asymmetric Bento Grid (2-col mobile, 12-col desktop: 7+5 over 4+4+4) */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-12">
          {/* Card 1: E-Commerce Systems */}
          <article
            className={cn(
              'col-span-2 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md md:col-span-7',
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
              'col-span-2 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md md:col-span-5',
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
              'col-span-2 flex flex-col overflow-hidden rounded-2xl border shadow-sm transition-shadow hover:shadow-md md:col-span-4',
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