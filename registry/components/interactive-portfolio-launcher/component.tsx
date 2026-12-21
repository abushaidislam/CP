'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'framer-motion';
import {
  Code2,
  ExternalLink,
  FileText,
  Layers,
  MessageCircle,
  Send,
  Smartphone,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type ProjectVisualVariant = 'forma' | 'droply' | 'stackly' | 'collab';

export interface PortfolioProjectItem {
  id: string;
  label: string;
  title: string;
  description: string;
  ctaLabel: string;
  href?: string;
  variant: ProjectVisualVariant;
  titleStyle?: 'serif' | 'sans' | 'handwritten';
}

export interface PortfolioSocialLink {
  id: string;
  label: string;
  href?: string;
  icon: 'message' | 'x' | 'threads';
}

export interface InteractivePortfolioLauncherProps
  extends React.HTMLAttributes<HTMLElement> {
  greeting?: string;
  bio?: string;
  copyrightText?: string;
  projects?: PortfolioProjectItem[];
  socialLinks?: PortfolioSocialLink[];
  activeProjectId?: string | null;
  defaultActiveProjectId?: string | null;
  onActiveProjectChange?: (id: string | null) => void;
  dockOpen?: boolean;
  defaultDockOpen?: boolean;
  onDockOpenChange?: (open: boolean) => void;
  onProjectAction?: (project: PortfolioProjectItem) => void;
  onSocialAction?: (social: PortfolioSocialLink) => void;
  blurStrength?: number;
  showGreeting?: boolean;
  showBio?: boolean;
  showDock?: boolean;
}

const DEFAULT_PROJECTS: PortfolioProjectItem[] = [
  {
    id: 'forma',
    label: 'Forma',
    title: 'Forma',
    description: 'A new way for creative freelancers to sell their services with finesse',
    ctaLabel: 'View Forma',
    href: '#forma',
    variant: 'forma',
    titleStyle: 'serif',
  },
  {
    id: 'droply',
    label: 'Droply',
    title: 'Droply',
    description: 'Native macOS app for sharing large files effortlessly',
    ctaLabel: 'View Droply',
    href: '#droply',
    variant: 'droply',
    titleStyle: 'sans',
  },
  {
    id: 'stackly',
    label: 'Stackly',
    title: 'Stackly',
    description: 'Directory of the best designed apps, their tech stacks and makers behind them',
    ctaLabel: 'View Stackly',
    href: '#stackly',
    variant: 'stackly',
    titleStyle: 'sans',
  },
  {
    id: 'collab',
    label: 'Collab with Alex',
    title:
      'Design is my bread and butter. Each idea deserves a unique design solution, and I am here to help you with that.',
    description: '',
    ctaLabel: 'View Design Services',
    href: '#collab',
    variant: 'collab',
    titleStyle: 'handwritten',
  },
];

const DEFAULT_SOCIAL_LINKS: PortfolioSocialLink[] = [
  { id: 'reach-out', label: 'Reach out', href: '#contact', icon: 'message' },
  { id: 'twitter', label: 'Twitter (X)', href: '#x', icon: 'x' },
  { id: 'threads', label: 'Threads', href: '#threads', icon: 'threads' },
];

const SPRING_POP = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 24,
  mass: 0.85,
};

const SPRING_DOCK = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 28,
  mass: 0.8,
};

const FormaIcon = React.memo(function FormaIcon({ uid }: { uid: string }) {
  const gradId = `${uid}-forma-ring`;
  return (
    <svg
      viewBox="0 0 80 80"
      className="h-16 w-16 select-none drop-shadow-sm"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="72"
        height="72"
        rx="22"
        fill="#FFF3D6"
        stroke={`url(#${gradId})`}
        strokeWidth="6"
      />
      <rect
        x="11"
        y="11"
        width="58"
        height="58"
        rx="16"
        fill="#FDECC8"
        stroke="#93C5FD"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <g transform="rotate(-26 40 40)">
        <ellipse cx="40" cy="40" rx="22" ry="12" fill="#2563EB" />
        <path
          d="M40 31 L42.4 37.6 L49 40 L42.4 42.4 L40 49 L37.6 42.4 L31 40 L37.6 37.6 Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
});

const DroplyIcon = React.memo(function DroplyIcon({ uid }: { uid: string }) {
  const leftGrad = `${uid}-droply-left`;
  const rightGrad = `${uid}-droply-right`;
  const clipId = `${uid}-droply-clip`;
  return (
    <svg
      viewBox="0 0 80 80"
      className="h-16 w-16 select-none drop-shadow-sm"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="40" cy="40" r="35" />
        </clipPath>
        <linearGradient id={leftGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E4E4E7" />
        </linearGradient>
        <linearGradient id={rightGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="40" height="80" fill={`url(#${leftGrad})`} />
        <rect x="40" y="0" width="40" height="80" fill={`url(#${rightGrad})`} />
      </g>
      <circle
        cx="40"
        cy="40"
        r="34.5"
        fill="none"
        stroke="#000000"
        strokeOpacity="0.06"
        strokeWidth="1"
      />
      <rect x="27" y="26" width="6" height="12" rx="3" fill="#18181B" />
      <rect x="47" y="26" width="6" height="12" rx="3" fill="#18181B" />
      <path
        d="M23 47 C29 59, 51 59, 57 47"
        fill="none"
        stroke="#18181B"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
});

const StacklyIcon = React.memo(function StacklyIcon() {
  const cubes = [
    { x: 40, y: 18, top: '#F0ABFC', left: '#C084FC', right: '#A855F7' },
    { x: 25, y: 27, top: '#A3E635', left: '#65A30D', right: '#84CC16' },
    { x: 55, y: 27, top: '#7DD3FC', left: '#0EA5E9', right: '#38BDF8' },
    { x: 40, y: 36, top: '#67E8F9', left: '#06B6D4', right: '#22D3EE' },
    { x: 25, y: 45, top: '#86EFAC', left: '#22C55E', right: '#16A34A' },
    { x: 55, y: 45, top: '#FDE047', left: '#F59E0B', right: '#EAB308' },
  ];
  return (
    <svg
      viewBox="0 0 80 80"
      className="h-16 w-16 select-none drop-shadow-sm"
      aria-hidden="true"
    >
      {cubes.map((c, idx) => (
        <g key={idx}>
          <polygon
            points={`${c.x},${c.y - 10} ${c.x + 12},${c.y - 3} ${c.x},${c.y + 4} ${c.x - 12},${c.y - 3}`}
            fill={c.top}
            stroke="#18181B"
            strokeOpacity="0.16"
            strokeWidth="0.9"
          />
          <polygon
            points={`${c.x - 12},${c.y - 3} ${c.x},${c.y + 4} ${c.x},${c.y + 18} ${c.x - 12},${c.y + 11}`}
            fill={c.left}
            stroke="#18181B"
            strokeOpacity="0.16"
            strokeWidth="0.9"
          />
          <polygon
            points={`${c.x},${c.y + 4} ${c.x + 12},${c.y - 3} ${c.x + 12},${c.y + 11} ${c.x},${c.y + 18}`}
            fill={c.right}
            stroke="#18181B"
            strokeOpacity="0.16"
            strokeWidth="0.9"
          />
        </g>
      ))}
    </svg>
  );
});

const CollabAvatar = React.memo(function CollabAvatar({
  expanded,
}: {
  expanded?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative flex items-end justify-center overflow-hidden rounded-full bg-muted',
        expanded ? 'h-32 w-28 rounded-3xl bg-transparent' : 'h-16 w-16',
      )}
    >
      <svg
        viewBox="0 0 120 128"
        className={cn(
          'select-none',
          expanded ? 'h-full w-full drop-shadow-md' : 'h-14 w-14',
        )}
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="40"
          r="20"
          fill="#27272A"
          stroke={expanded ? '#FFFFFF' : 'none'}
          strokeWidth={expanded ? '5' : '0'}
        />
        <path
          d="M22 122 C22 86, 36 68, 60 68 C84 68, 98 86, 98 122 Z"
          fill="#18181B"
          stroke={expanded ? '#FFFFFF' : 'none'}
          strokeWidth={expanded ? '6' : '0'}
          strokeLinejoin="round"
        />
        <path
          d="M48 88 L56 88 L52 94 Z"
          fill="#FFFFFF"
          fillOpacity="0.7"
        />
      </svg>
    </div>
  );
});

function ProjectIcon({
  variant,
  uid,
}: {
  variant: ProjectVisualVariant;
  uid: string;
}) {
  if (variant === 'forma') return <FormaIcon uid={uid} />;
  if (variant === 'droply') return <DroplyIcon uid={uid} />;
  if (variant === 'stackly') return <StacklyIcon />;
  return <CollabAvatar />;
}

function ProjectPreviewCollage({
  variant,
  reduceMotion,
}: {
  variant: ProjectVisualVariant;
  reduceMotion: boolean;
}) {
  const easeOut = reduceMotion ? { duration: 0.12 } : SPRING_POP;

  if (variant === 'forma') {
    return (
      <div className="pointer-events-none absolute -top-36 left-1/2 z-20 flex h-40 w-64 -translate-x-1/2 items-end justify-center">
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 36, rotate: -4, scale: 0.78 }}
          animate={{ opacity: 1, y: -14, rotate: -10, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.85, transition: { duration: 0.15 } }}
          transition={easeOut}
          style={{ position: 'relative', left: '-12px' }}
          className="w-32 rounded-2xl border border-border bg-card p-2.5 shadow-lg"
        >
          <div className="mb-2 h-2 w-14 rounded-full bg-rose-400" />
          <p className="mb-2 text-xs font-semibold leading-tight text-foreground">
            Select project
          </p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 rounded-lg bg-muted p-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-1.5 w-14 rounded-full bg-foreground opacity-25" />
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-muted p-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-1.5 w-12 rounded-full bg-foreground opacity-25" />
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-muted p-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
              <span className="h-1.5 w-10 rounded-full bg-foreground opacity-25" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, rotate: 2, scale: 0.78 }}
          animate={{ opacity: 1, y: -22, rotate: 7, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.85, transition: { duration: 0.15 } }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.04 }}
          style={{ position: 'relative', left: '-24px' }}
          className="w-36 rounded-2xl border border-blue-400 bg-blue-500 p-2 shadow-xl dark:border-blue-500 dark:bg-blue-600"
        >
          <div className="rounded-xl bg-card p-2.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="h-1.5 w-16 rounded-full bg-foreground opacity-30" />
              <span className="h-2 w-2 rounded-full bg-blue-500" />
            </div>
            <div className="mb-2.5 space-y-1">
              <div className="h-1.5 w-full rounded-full bg-muted" />
              <div className="h-1.5 w-4/5 rounded-full bg-muted" />
            </div>
            <div className="flex h-5 items-center justify-center rounded-md bg-blue-600 text-xs font-medium text-white dark:bg-blue-500">
              Accept
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.6 }}
          animate={{ opacity: 1, y: -4, rotate: 6, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.7, transition: { duration: 0.14 } }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.08 }}
          className="absolute bottom-2 right-6 rounded-xl border border-blue-400 bg-blue-600 px-3 py-1 text-xs font-semibold text-white shadow-md dark:border-blue-500 dark:bg-blue-500"
        >
          Pay
        </motion.div>
      </div>
    );
  }

  if (variant === 'droply') {
    return (
      <div className="pointer-events-none absolute -top-36 left-1/2 z-20 flex h-40 w-64 -translate-x-1/2 items-end justify-center">
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 36, rotate: -3, scale: 0.78 }}
          animate={{ opacity: 1, y: -12, rotate: -8, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.85, transition: { duration: 0.15 } }}
          transition={easeOut}
          className="relative w-32 rounded-2xl border border-zinc-700 bg-zinc-900 p-2.5 text-zinc-100 shadow-xl dark:border-zinc-600"
        >
          <div className="mb-2 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
          </div>
          <div className="space-y-1.5">
            {['assets.zip', 'cover.png', 'reel.mp4'].map((file) => (
              <div
                key={file}
                className="flex items-center justify-between rounded-md bg-zinc-800 px-1.5 py-1 text-xs"
              >
                <span className="flex items-center gap-1 truncate text-zinc-300">
                  <FileText className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
                  {file}
                </span>
              </div>
            ))}
          </div>
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.7 }}
            animate={{ opacity: 1, y: -18, scale: 1 }}
            transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.1 }}
            className="absolute -top-3 left-3 flex items-center gap-1 rounded-md border border-emerald-400 bg-emerald-500 px-1.5 py-0.5 text-xs font-medium text-white shadow-sm"
          >
            <Upload className="h-2.5 w-2.5" />
            Drop
          </motion.div>
        </motion.div>

        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, rotate: 4, scale: 0.78 }}
          animate={{ opacity: 1, y: -20, rotate: 9, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.85, transition: { duration: 0.15 } }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.05 }}
          style={{ position: 'relative', left: '-14px' }}
          className="w-32 rounded-2xl border border-zinc-700 bg-zinc-800 p-2.5 text-zinc-100 shadow-2xl dark:border-zinc-600"
        >
          <div className="mb-2 flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-zinc-950">
              <Upload className="h-3 w-3" />
            </span>
            <span className="text-xs font-semibold">Send files</span>
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-4/5 rounded-full bg-zinc-600" />
            <div className="h-2 w-3/5 rounded-full bg-zinc-700" />
            <div className="h-2 w-full rounded-full bg-emerald-500 opacity-70" />
          </div>
        </motion.div>
      </div>
    );
  }

  if (variant === 'stackly') {
    const badges = [
      { icon: Send, bg: 'bg-sky-500', pos: 'right-0 top-1', delay: 0.06 },
      { icon: Smartphone, bg: 'bg-blue-600', pos: '-right-3 top-12', delay: 0.1 },
      { icon: Code2, bg: 'bg-amber-500', pos: 'right-4 bottom-8', delay: 0.14 },
      { icon: Wand2, bg: 'bg-violet-500', pos: 'right-12 bottom-3', delay: 0.17 },
    ];
    return (
      <div className="pointer-events-none absolute -top-36 left-1/2 z-20 flex h-40 w-72 -translate-x-1/2 items-end justify-center">
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 34, rotate: -4, scale: 0.8 }}
          animate={{ opacity: 1, y: -14, rotate: -7, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.85, transition: { duration: 0.15 } }}
          transition={easeOut}
          className="w-24 rounded-xl border border-border bg-card p-2 shadow-lg"
        >
          <div className="mb-1.5 h-1.5 w-10 rounded-full bg-muted" />
          <div className="h-16 rounded-lg bg-muted" />
        </motion.div>

        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, rotate: 2, scale: 0.8 }}
          animate={{ opacity: 1, y: -22, rotate: -2, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.85, transition: { duration: 0.15 } }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.04 }}
          style={{ position: 'relative', left: '-14px' }}
          className="w-40 rounded-xl border border-border bg-card p-2.5 shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="h-1.5 w-14 rounded-full bg-foreground opacity-25" />
            <Layers className="h-3 w-3 text-muted-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-10 rounded-md bg-sky-100 dark:bg-sky-900" />
            <div className="h-10 rounded-md bg-violet-100 dark:bg-violet-900" />
            <div className="h-7 rounded-md bg-amber-100 dark:bg-amber-900" />
            <div className="h-7 rounded-md bg-emerald-100 dark:bg-emerald-900" />
          </div>
        </motion.div>

        {badges.map(({ icon: Icon, bg, pos, delay }, idx) => (
          <motion.span
            key={idx}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.4, x: -12 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, transition: { duration: 0.12 } }}
            transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay }}
            className={cn(
              'absolute flex h-7 w-7 items-center justify-center rounded-full text-white shadow-md',
              bg,
              pos,
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </motion.span>
        ))}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute -top-36 left-1/2 z-20 flex h-40 w-64 -translate-x-1/2 items-end justify-center">
      <motion.div
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.8 }}
        animate={{ opacity: 1, y: -4, scale: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.85, transition: { duration: 0.15 } }}
        transition={easeOut}
        className="relative"
      >
        <CollabAvatar expanded />

        <motion.span
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: -14 }}
          animate={{ opacity: 1, scale: 1, rotate: -8 }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.06 }}
          className="absolute -left-14 top-1 rounded-lg bg-indigo-600 px-2 py-1 text-xs font-medium text-white shadow-md"
        >
          Export SVG
        </motion.span>

        <motion.span
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: 10 }}
          animate={{ opacity: 1, scale: 1, rotate: 6 }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.1 }}
          className="absolute -right-16 top-2 rounded-full bg-violet-600 px-2.5 py-1 text-xs font-medium text-white shadow-md"
        >
          Ship fast?
        </motion.span>

        <motion.span
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5, rotate: -6 }}
          animate={{ opacity: 1, scale: 1, rotate: -3 }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.13 }}
          className="absolute -left-10 bottom-3 rounded-md border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground shadow-sm"
        >
          Detach
        </motion.span>

        <motion.span
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_POP, delay: 0.16 }}
          className="absolute -right-4 bottom-2 flex h-7 w-7 items-center justify-center rounded-full bg-amber-300 text-zinc-900 shadow-md"
        >
          <Sparkles className="h-3.5 w-3.5" />
        </motion.span>
      </motion.div>
    </div>
  );
}

function SocialGlyph({ icon }: { icon: PortfolioSocialLink['icon'] }) {
  if (icon === 'message') {
    return (
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 text-white shadow-sm">
        <MessageCircle className="h-5 w-5 fill-current" />
      </span>
    );
  }
  if (icon === 'x') {
    return (
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background shadow-sm">
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background shadow-sm">
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 fill-none stroke-current"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 12c0 4.5-3 7.5-7 7.5S5 16.5 5 12s3-7.5 7-7.5c2.8 0 5.1 1.4 6.2 3.8" />
        <path d="M15.5 11.5c0-2-1.4-3.3-3.5-3.3-1.9 0-3.2 1.2-3.2 2.9 0 1.7 1.3 2.8 3.1 2.8 2 0 3.6-1 3.6-2.4z" />
      </svg>
    </span>
  );
}

export const InteractivePortfolioLauncher = React.forwardRef<
  HTMLElement,
  InteractivePortfolioLauncherProps
>(function InteractivePortfolioLauncher(
  {
    greeting = 'Welcome to my corner\non the internet :)',
    bio = "Hey there! I'm Alex — a Product Designer with a passion for building cool stuff. Currently, I craft tools for creatives with Forma and Droply, share stories through Stackly, and collab with visionaries to bring ideas to life.",
    copyrightText = 'All Rights Reserved',
    projects = DEFAULT_PROJECTS,
    socialLinks = DEFAULT_SOCIAL_LINKS,
    activeProjectId: controlledActiveId,
    defaultActiveProjectId = null,
    onActiveProjectChange,
    dockOpen: controlledDockOpen,
    defaultDockOpen = false,
    onDockOpenChange,
    onProjectAction,
    onSocialAction,
    blurStrength = 6,
    showGreeting = true,
    showBio = true,
    showDock = true,
    className,
    ...rest
  },
  ref,
) {
  const rawId = React.useId();
  const uid = rawId.replace(/:/g, '');
  const prefersReduced = useReducedMotion() ?? false;

  const [internalActiveId, setInternalActiveId] = React.useState<string | null>(
    defaultActiveProjectId,
  );
  const [internalDockOpen, setInternalDockOpen] = React.useState(defaultDockOpen);

  const activeId =
    controlledActiveId !== undefined ? controlledActiveId : internalActiveId;
  const isDockOpen =
    controlledDockOpen !== undefined ? controlledDockOpen : internalDockOpen;

  const setActiveId = React.useCallback(
    (next: string | null) => {
      if (controlledActiveId === undefined) setInternalActiveId(next);
      onActiveProjectChange?.(next);
    },
    [controlledActiveId, onActiveProjectChange],
  );

  const setDockOpen = React.useCallback(
    (next: boolean) => {
      if (controlledDockOpen === undefined) setInternalDockOpen(next);
      onDockOpenChange?.(next);
    },
    [controlledDockOpen, onDockOpenChange],
  );

  React.useEffect(() => {
    if (!activeId && !isDockOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveId(null);
        setDockOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeId, isDockOpen, setActiveId, setDockOpen]);

  const hasActive = Boolean(activeId);
  const blurFilter = hasActive && blurStrength > 0 ? `blur(${blurStrength}px)` : 'blur(0px)';

  return (
    <section
      ref={ref}
      aria-label="Interactive portfolio showcase"
      className={cn(
        'relative flex min-h-[540px] w-full flex-col items-center justify-between overflow-hidden rounded-3xl bg-background px-6 py-12 text-foreground sm:px-10 sm:py-16',
        className,
      )}
      {...rest}
    >
      {/* Top tilted greeting */}
      {showGreeting ? (
        <motion.div
          animate={{
            filter: blurFilter,
            opacity: hasActive ? 0.35 : 1,
            scale: hasActive ? 0.96 : 1,
          }}
          transition={{ duration: prefersReduced ? 0.1 : 0.32 }}
          className="relative z-10 text-center"
        >
          <h2 className="whitespace-pre-line font-sans text-2xl font-medium tracking-tight text-muted-foreground sm:text-3xl -rotate-3">
            {greeting}
          </h2>
        </motion.div>
      ) : (
        <div className="h-6" />
      )}

      {/* Main 4-item interactive showcase row */}
      <div className="relative my-20 grid w-full max-w-3xl grid-cols-2 items-center justify-items-center gap-x-6 gap-y-12 sm:grid-cols-4 sm:gap-x-8">
        {projects.map((project) => {
          const isActive = activeId === project.id;
          const isDimmed = hasActive && !isActive;

          return (
            <motion.div
              key={project.id}
              onMouseEnter={() => setActiveId(project.id)}
              onMouseLeave={() => {
                if (activeId === project.id) setActiveId(null);
              }}
              animate={{
                filter: isDimmed ? blurFilter : 'blur(0px)',
                opacity: isDimmed ? 0.45 : 1,
                scale: isDimmed ? 0.94 : isActive ? 1.02 : 1,
              }}
              transition={{ duration: prefersReduced ? 0.1 : 0.28 }}
              className={cn(
                'relative flex flex-col items-center justify-center',
                isActive ? 'z-30' : 'z-10',
              )}
            >
              {/* Pop-out mockup collage above active icon */}
              <AnimatePresence>
                {isActive && (
                  <ProjectPreviewCollage
                    variant={project.variant}
                    reduceMotion={prefersReduced}
                  />
                )}
              </AnimatePresence>

              {/* Trigger button (Icon + resting label pill) */}
              <button
                type="button"
                aria-expanded={isActive}
                onClick={() => setActiveId(isActive ? null : project.id)}
                className="group relative flex flex-col items-center gap-3 rounded-2xl p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <motion.div
                  animate={{
                    scale: isActive ? 0.88 : 1,
                    y: isActive ? -6 : 0,
                  }}
                  transition={prefersReduced ? { duration: 0.1 } : SPRING_POP}
                  className="flex h-16 w-16 items-center justify-center"
                >
                  <ProjectIcon variant={project.variant} uid={`${uid}-${project.id}`} />
                </motion.div>

                {!isActive && (
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground shadow-sm transition-transform group-hover:scale-105">
                    {project.label}
                  </span>
                )}
              </button>

              {/* Expanded detail card beneath active icon */}
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReduced
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, scale: 0.94, transition: { duration: 0.14 } }
                    }
                    transition={prefersReduced ? { duration: 0.1 } : SPRING_POP}
                    className="absolute top-16 flex w-56 flex-col items-center text-center"
                  >
                    {project.titleStyle === 'handwritten' ? (
                      <p className="mb-3 text-xs font-medium italic leading-relaxed text-foreground">
                        {project.title}
                      </p>
                    ) : (
                      <>
                        <h3
                          className={cn(
                            'mb-1 text-2xl font-semibold tracking-tight text-foreground',
                            project.titleStyle === 'serif' ? 'font-serif' : 'font-sans',
                          )}
                        >
                          {project.title}
                        </h3>
                        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
                          {project.description}
                        </p>
                      </>
                    )}

                    <a
                      href={project.href ?? '#'}
                      onClick={(e) => {
                        if (onProjectAction) {
                          e.preventDefault();
                          onProjectAction(project);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-muted px-4 py-1.5 text-xs font-medium text-foreground shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {project.ctaLabel}
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom bio & expanding social dock */}
      <div className="relative flex w-full flex-col items-center gap-8">
        {showBio && (
          <motion.p
            animate={{
              filter: blurFilter,
              opacity: hasActive ? 0.35 : 1,
              scale: hasActive ? 0.97 : 1,
            }}
            transition={{ duration: prefersReduced ? 0.1 : 0.32 }}
            className="max-w-sm text-center text-xs leading-relaxed text-muted-foreground"
          >
            {bio}
          </motion.p>
        )}

        {showDock && (
          <div
            onMouseEnter={() => setDockOpen(true)}
            onMouseLeave={() => setDockOpen(false)}
            className="relative flex min-h-[28px] items-end justify-center"
          >
            <AnimatePresence mode="wait" initial={false}>
              {!isDockOpen ? (
                <motion.button
                  key="dock-pill"
                  type="button"
                  aria-label="Open social links"
                  aria-expanded={false}
                  onClick={() => setDockOpen(true)}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
                  transition={prefersReduced ? { duration: 0.1 } : SPRING_DOCK}
                  className="flex h-7 items-center gap-1 rounded-full border border-border bg-muted px-3 shadow-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="h-1 w-1 rounded-full bg-muted-foreground" />
                  <span className="h-1 w-1 rounded-full bg-muted-foreground" />
                  <span className="h-1 w-1 rounded-full bg-muted-foreground" />
                </motion.button>
              ) : (
                <motion.div
                  key="dock-expanded"
                  role="menu"
                  aria-label="Social links"
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.88 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, y: 10, scale: 0.9, transition: { duration: 0.15 } }
                  }
                  transition={prefersReduced ? { duration: 0.1 } : SPRING_DOCK}
                  className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-card px-6 py-4 shadow-xl"
                >
                  <div className="flex items-center gap-6">
                    {socialLinks.map((item) => (
                      <a
                        key={item.id}
                        role="menuitem"
                        href={item.href ?? '#'}
                        onClick={(e) => {
                          if (onSocialAction) {
                            e.preventDefault();
                            onSocialAction(item);
                          }
                        }}
                        className="group flex flex-col items-center gap-1.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="transition-transform group-hover:-translate-y-0.5 group-hover:scale-105">
                          <SocialGlyph icon={item.icon} />
                        </span>
                        <span className="text-xs font-medium text-foreground">
                          {item.label}
                        </span>
                      </a>
                    ))}
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {copyrightText}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
});

export const component = InteractivePortfolioLauncher;
export const Component = InteractivePortfolioLauncher;
export default InteractivePortfolioLauncher;