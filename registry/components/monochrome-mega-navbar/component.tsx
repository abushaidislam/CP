'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Menu,
  X,
} from 'lucide-react';

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type NavbarTheme = 'auto' | 'light' | 'dark';

export interface MegaMenuLinkItem {
  id: string;
  label: string;
  href?: string;
  external?: boolean;
  /** Concise Swiss editorial statement shown on the poster card. */
  posterHeadline?: string;
  description?: string;
  tag?: string;
}

export interface MegaMenuColumn {
  id: string;
  heading: string;
  items: MegaMenuLinkItem[];
}

export interface MegaNavItem {
  id: string;
  label: string;
  href?: string;
  columns?: MegaMenuColumn[];
}

export interface NavbarAction {
  id: string;
  label: string;
  href?: string;
  variant: 'secondary' | 'primary';
}

export interface MonochromeMegaNavbarProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** Color theme mode. Defaults to 'auto' to follow the host dark/light class. */
  theme?: NavbarTheme;
  /** Accessible brand name used for aria-labels and right-click Brand Kit copy. */
  brandName?: string;
  /** Custom brand logo node. Replaces the default kinetic Vektor mark. */
  brandLogo?: React.ReactNode;
  /** Brand link href. */
  brandHref?: string;
  /** Primary navigation items (with optional mega-menu columns). */
  navItems?: MegaNavItem[];
  /** Right-aligned CTA buttons. */
  actions?: NavbarAction[];
  /** Controlled active mega-menu ID. */
  activeMenuId?: string | null;
  /** Initial uncontrolled active mega-menu ID. */
  defaultActiveMenuId?: string | null;
  /** Callback fired when active mega-menu changes. */
  onActiveMenuChange?: (menuId: string | null) => void;
  /** Whether hovering a dropdown trigger opens the mega-menu on desktop. */
  openOnHover?: boolean;
  /** Show the live right-side Swiss Dot-Matrix Poster Card inside the mega-menu. */
  showSpotlightCard?: boolean;
  /** Use Swiss vermilion (#FD601D) accent for the dot-matrix cluster instead of pure monochrome. */
  vermilionAccent?: boolean;
  /** Whether the navbar sticks to the top of its scroll container. */
  sticky?: boolean;
  /** Callback fired when any nav item, mega-menu link, logo, or action is clicked. */
  onNavigate?: (payload: {
    id: string;
    label: string;
    href?: string;
    source: 'brand' | 'nav' | 'menu-item' | 'action';
  }) => void;
}

const BRAND_MARK_SVG_STRING = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 22" fill="none"><path d="M12 1.2L1.2 20.2H8.2L12 13.4V1.2Z" fill="currentColor"/><path d="M12 1.2L22.8 20.2H15.8L12 13.4V1.2Z" fill="currentColor"/></svg>`;

const DOT_GRID_DIM = 20;
const DOT_CELL_SIZE = 14;
const DOT_VIEWBOX_SIZE = DOT_GRID_DIM * DOT_CELL_SIZE;

const MOLECULE_DOTS: ReadonlyArray<readonly [number, number]> = [
  [3, 19],
  [4, 17],
  [5, 15],
  [6, 16], [6, 18],
  [7, 17],
  [8, 8], [8, 14], [8, 16], [8, 17], [8, 18], [8, 19],
  [9, 13], [9, 14], [9, 17], [9, 19],
  [10, 5], [10, 8], [10, 12], [10, 15], [10, 16], [10, 17], [10, 18],
  [11, 10], [11, 11], [11, 13], [11, 14], [11, 16], [11, 18], [11, 19],
  [12, 9], [12, 11], [12, 12], [12, 13], [12, 14], [12, 15], [12, 16], [12, 17], [12, 18], [12, 19],
  [13, 4], [13, 10], [13, 11], [13, 14], [13, 15], [13, 16], [13, 17], [13, 18], [13, 19],
  [14, 9], [14, 11], [14, 12], [14, 13], [14, 15], [14, 16], [14, 17], [14, 18], [14, 19],
  [15, 8], [15, 9], [15, 10], [15, 12], [15, 13], [15, 14], [15, 15], [15, 16], [15, 17], [15, 18], [15, 19],
  [16, 4], [16, 7], [16, 8], [16, 10], [16, 11], [16, 12], [16, 13], [16, 14], [16, 15], [16, 16], [16, 17], [16, 18], [16, 19],
  [17, 8], [17, 10], [17, 11], [17, 12], [17, 13], [17, 14], [17, 15], [17, 16], [17, 17], [17, 18], [17, 19],
  [18, 8], [18, 9], [18, 11], [18, 12], [18, 13], [18, 14], [18, 15], [18, 16], [18, 17], [18, 18], [18, 19],
  [19, 7], [19, 8], [19, 10], [19, 11], [19, 12], [19, 13], [19, 14], [19, 15], [19, 16], [19, 17], [19, 18], [19, 19],
];

const CONSTELLATION_DOTS: ReadonlyArray<readonly [number, number]> = [
  [4, 18],
  [5, 16], [5, 19],
  [6, 17], [6, 18],
  [7, 14], [7, 16], [7, 19],
  [8, 11], [8, 15], [8, 17], [8, 18],
  [9, 13], [9, 14], [9, 16], [9, 18], [9, 19],
  [10, 9], [10, 12], [10, 14], [10, 15], [10, 17], [10, 19],
  [11, 7], [11, 11], [11, 13], [11, 15], [11, 16], [11, 17], [11, 18],
  [12, 10], [12, 12], [12, 13], [12, 14], [12, 16], [12, 17], [12, 18], [12, 19],
  [13, 8], [13, 11], [13, 12], [13, 14], [13, 15], [13, 16], [13, 17], [13, 18], [13, 19],
  [14, 10], [14, 11], [14, 13], [14, 14], [14, 15], [14, 16], [14, 17], [14, 18], [14, 19],
  [15, 7], [15, 9], [15, 11], [15, 12], [15, 13], [15, 14], [15, 15], [15, 16], [15, 17], [15, 18], [15, 19],
  [16, 9], [16, 10], [16, 11], [16, 12], [16, 13], [16, 14], [16, 15], [16, 16], [16, 17], [16, 18], [16, 19],
  [17, 8], [17, 10], [17, 11], [17, 12], [17, 13], [17, 14], [17, 15], [17, 16], [17, 17], [17, 18], [17, 19],
  [18, 9], [18, 10], [18, 11], [18, 12], [18, 13], [18, 14], [18, 15], [18, 16], [18, 17], [18, 18], [18, 19],
  [19, 8], [19, 9], [19, 10], [19, 11], [19, 12], [19, 13], [19, 14], [19, 15], [19, 16], [19, 17], [19, 18], [19, 19],
];

export const DEFAULT_NAV_ITEMS: MegaNavItem[] = [
  {
    id: 'products',
    label: 'Products',
    columns: [
      {
        id: 'agent-stack',
        heading: 'Agent Stack',
        items: [
          {
            id: 'ai-sdk',
            label: 'AI SDK',
            href: '#ai-sdk',
            tag: 'vektor',
            posterHeadline: 'AI SDK — streaming primitives for agents',
          },
          {
            id: 'ai-gateway',
            label: 'AI Gateway',
            href: '#ai-gateway',
            tag: 'routing',
            posterHeadline: 'AI Gateway — one resilient model endpoint',
          },
          {
            id: 'sandbox',
            label: 'Sandbox',
            href: '#sandbox',
            tag: 'compute',
            posterHeadline: 'Sandbox — ephemeral VMs in milliseconds',
          },
          {
            id: 'passport',
            label: 'Passport',
            href: '#passport',
            tag: 'identity',
            posterHeadline: 'Passport — scoped trust for every agent',
          },
          {
            id: 'connect',
            label: 'Connect',
            href: '#connect',
            tag: 'integrations',
            posterHeadline: 'Connect — managed OAuth and webhooks',
          },
          {
            id: 'pulse',
            label: 'Pulse',
            href: '#pulse',
            tag: 'telemetry',
            posterHeadline: 'Pulse — real-time traces and evals',
          },
        ],
      },
      {
        id: 'core-platform',
        heading: 'Core Platform',
        items: [
          {
            id: 'build-and-deploy',
            label: 'Build and deploy',
            href: '#build-and-deploy',
            tag: 'shipping',
            posterHeadline: 'Zero-config deploys — built for velocity',
          },
          {
            id: 'vektor-ci',
            label: 'Vektor CI',
            href: '#vektor-ci',
            tag: 'pipelines',
            posterHeadline: 'Vektor CI — remote-cached monorepo builds',
          },
          {
            id: 'fluid-compute',
            label: 'Fluid Compute',
            href: '#fluid-compute',
            tag: 'serverless',
            posterHeadline: 'Fluid Compute — elastic AI concurrency',
          },
          {
            id: 'content-delivery',
            label: 'Content Delivery',
            href: '#content-delivery',
            tag: 'edge',
            posterHeadline: 'Global anycast — instant cache invalidation',
          },
          {
            id: 'observability',
            label: 'Observability',
            href: '#observability',
            tag: 'monitoring',
            posterHeadline: 'Observability — structured logs and p99 alerts',
          },
          {
            id: 'workflows',
            label: 'Workflows',
            href: '#workflows',
            tag: 'durable',
            posterHeadline: 'Workflows — deterministic durable jobs',
          },
          {
            id: 'security',
            label: 'Security',
            href: '#security',
            tag: 'firewall',
            posterHeadline: 'Managed WAF — security on every deploy',
          },
        ],
      },
      {
        id: 'tools',
        heading: 'Tools',
        items: [
          {
            id: 'edgekit',
            label: 'EdgeKit',
            href: '#edgekit',
            tag: 'framework',
            posterHeadline: 'EdgeKit — full-stack React at the edge',
          },
          {
            id: 'vektor-agent',
            label: 'Vektor Agent',
            href: '#vektor-agent',
            tag: 'assistant',
            posterHeadline: 'Vektor Agent — automated PR diagnostics',
          },
          {
            id: 'vektor-plugin',
            label: 'Vektor Plugin',
            href: '#vektor-plugin',
            tag: 'extensibility',
            posterHeadline: 'Vektor Plugin — custom checks in one click',
          },
          {
            id: 'open-source',
            label: 'Open Source',
            href: '#open-source',
            tag: 'community',
            posterHeadline: 'Open Source — primitives built in the open',
          },
          {
            id: 'domains',
            label: 'Domains',
            href: '#domains',
            external: true,
            tag: 'dns',
            posterHeadline: 'Domains — instant SSL and global DNS',
          },
          {
            id: 'studio',
            label: 'Studio',
            href: '#studio',
            external: true,
            tag: 'design',
            posterHeadline: 'Studio — ship UI directly from previews',
          },
        ],
      },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    columns: [
      {
        id: 'learn',
        heading: 'Learn',
        items: [
          {
            id: 'docs',
            label: 'Docs',
            href: '#docs',
            tag: 'reference',
            posterHeadline: 'Documentation — architecture & API guides',
          },
          {
            id: 'about',
            label: 'About',
            href: '#about',
            tag: 'company',
            posterHeadline: 'Our team — building the modern web cloud',
          },
          {
            id: 'blog',
            label: 'Blog',
            href: '#blog',
            tag: 'engineering',
            posterHeadline: 'Engineering — deep dives on edge systems',
          },
          {
            id: 'changelog',
            label: 'Changelog',
            href: '#changelog',
            tag: 'releases',
            posterHeadline: 'Changelog — weekly platform upgrades',
          },
          {
            id: 'knowledge-base',
            label: 'Knowledge Base',
            href: '#knowledge-base',
            tag: 'support',
            posterHeadline: 'Knowledge Base — migration blueprints',
          },
        ],
      },
      {
        id: 'build',
        heading: 'Build',
        items: [
          {
            id: 'ai-apps',
            label: 'AI Apps',
            href: '#ai-apps',
            tag: 'solution',
            posterHeadline: 'AI Apps — responsive agentic interfaces',
          },
          {
            id: 'web-apps',
            label: 'Web Apps',
            href: '#web-apps',
            tag: 'solution',
            posterHeadline: 'Web Apps — instant transitions at scale',
          },
          {
            id: 'marketing-sites',
            label: 'Marketing Sites',
            href: '#marketing-sites',
            tag: 'solution',
            posterHeadline: 'Marketing sites — built for sub-100ms edge',
          },
          {
            id: 'platforms',
            label: 'Platforms',
            href: '#platforms',
            tag: 'multi-tenant',
            posterHeadline: 'Platforms — custom domains from one repo',
          },
          {
            id: 'commerce',
            label: 'Commerce',
            href: '#commerce',
            tag: 'storefront',
            posterHeadline: 'Commerce — composable global storefronts',
          },
        ],
      },
      {
        id: 'explore',
        heading: 'Explore',
        items: [
          {
            id: 'customers',
            label: 'Customers',
            href: '#customers',
            tag: 'stories',
            posterHeadline: 'Customers — teams shipping at global scale',
          },
          {
            id: 'marketplace',
            label: 'Marketplace',
            href: '#marketplace',
            tag: 'ecosystem',
            posterHeadline: 'Marketplace — one-click storage and auth',
          },
          {
            id: 'partner-finder',
            label: 'Partner Finder',
            href: '#partner-finder',
            tag: 'agencies',
            posterHeadline: 'Partners — vetted design studios worldwide',
          },
          {
            id: 'cloud-partners',
            label: 'Cloud Partners',
            href: '#cloud-partners',
            tag: 'infrastructure',
            posterHeadline: 'Cloud Partners — private peering & regions',
          },
          {
            id: 'community',
            label: 'Community',
            href: '#community',
            external: true,
            tag: 'forum',
            posterHeadline: 'Community — templates, ideas, benchmarks',
          },
        ],
      },
    ],
  },
  {
    id: 'enterprise',
    label: 'Enterprise',
    href: '#enterprise',
  },
  {
    id: 'pricing',
    label: 'Pricing',
    href: '#pricing',
  },
];

export const DEFAULT_ACTIONS: NavbarAction[] = [
  { id: 'get-a-demo', label: 'Get a Demo', href: '#demo', variant: 'secondary' },
  { id: 'log-in', label: 'Log In', href: '#login', variant: 'secondary' },
  { id: 'sign-up', label: 'Sign Up', href: '#signup', variant: 'primary' },
];

const THEME_TOKENS: Record<
  NavbarTheme,
  {
    surface: string;
    surfaceElevated: string;
    border: string;
    logo: string;
    navIdle: string;
    navActive: string;
    navPill: string;
    menuItemHoverBg: string;
    colHeading: string;
    menuLink: string;
    menuLinkUnderline: string;
    secondaryBtn: string;
    primaryBtn: string;
    mobileDivider: string;
    focusRing: string;
    posterSurface: string;
    posterRingClass: string;
    posterDotMonoClass: string;
    posterTitle: string;
    posterTag: string;
  }
> = {
  auto: {
    surface: 'bg-white dark:bg-black text-zinc-950 dark:text-zinc-100',
    surfaceElevated: 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-100',
    border: 'border-zinc-200 dark:border-zinc-800',
    logo: 'text-zinc-950 dark:text-zinc-100',
    navIdle: 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white',
    navActive: 'text-zinc-950 dark:text-white',
    navPill: 'bg-zinc-100 dark:bg-zinc-900',
    menuItemHoverBg: 'hover:bg-zinc-100 dark:hover:bg-zinc-900',
    colHeading: 'text-zinc-500 dark:text-zinc-400',
    menuLink: 'text-zinc-900 hover:text-zinc-950 dark:text-zinc-100 dark:hover:text-white',
    menuLinkUnderline: 'decoration-zinc-900/60 dark:decoration-white/60',
    secondaryBtn:
      'bg-transparent border border-zinc-200 dark:border-white/[0.14] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100/80 dark:hover:bg-white/[0.06] hover:text-zinc-950 dark:hover:text-white transition-colors duration-150',
    primaryBtn:
      'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white transition-colors duration-150',
    mobileDivider: 'border-zinc-200/80 dark:border-zinc-800/80',
    focusRing:
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-zinc-100/50',
    posterSurface: 'border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/85 dark:bg-[#141414]',
    posterRingClass: 'text-zinc-950/[0.09] dark:text-white/[0.085]',
    posterDotMonoClass: 'text-zinc-900 dark:text-zinc-200',
    posterTitle: 'text-zinc-950 dark:text-white',
    posterTag: 'text-zinc-600 dark:text-zinc-300',
  },
  light: {
    surface: 'bg-white text-zinc-950',
    surfaceElevated: 'bg-white text-zinc-950',
    border: 'border-zinc-200',
    logo: 'text-zinc-950',
    navIdle: 'text-zinc-600 hover:text-zinc-950',
    navActive: 'text-zinc-950',
    navPill: 'bg-zinc-100',
    menuItemHoverBg: 'hover:bg-zinc-100',
    colHeading: 'text-zinc-500',
    menuLink: 'text-zinc-900 hover:text-zinc-950',
    menuLinkUnderline: 'decoration-zinc-900/60',
    secondaryBtn:
      'bg-transparent border border-zinc-200 text-zinc-800 hover:bg-zinc-100/80 hover:text-zinc-950 transition-colors duration-150',
    primaryBtn: 'bg-zinc-950 text-white hover:bg-zinc-800 transition-colors duration-150',
    mobileDivider: 'border-zinc-200/80',
    focusRing: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40',
    posterSurface: 'border-zinc-200 bg-zinc-100/85',
    posterRingClass: 'text-zinc-950/[0.09]',
    posterDotMonoClass: 'text-zinc-900',
    posterTitle: 'text-zinc-950',
    posterTag: 'text-zinc-600',
  },
  dark: {
    surface: 'bg-black text-zinc-100',
    surfaceElevated: 'bg-zinc-950 text-zinc-100',
    border: 'border-zinc-800',
    logo: 'text-zinc-100',
    navIdle: 'text-zinc-400 hover:text-white',
    navActive: 'text-white',
    navPill: 'bg-zinc-900',
    menuItemHoverBg: 'hover:bg-zinc-900',
    colHeading: 'text-zinc-400',
    menuLink: 'text-zinc-100 hover:text-white',
    menuLinkUnderline: 'decoration-white/60',
    secondaryBtn:
      'bg-transparent border border-white/[0.14] text-zinc-200 hover:bg-white/[0.06] hover:text-white transition-colors duration-150',
    primaryBtn: 'bg-zinc-100 text-zinc-950 hover:bg-white transition-colors duration-150',
    mobileDivider: 'border-zinc-800/80',
    focusRing: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-100/50',
    posterSurface: 'border-zinc-800/80 bg-[#141414]',
    posterRingClass: 'text-white/[0.085]',
    posterDotMonoClass: 'text-zinc-200',
    posterTitle: 'text-white',
    posterTag: 'text-zinc-300',
  },
};

const EASE_SNAPPY: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Kinetic split-facet geometric mark with first-hover spring separation
 * and a one-shot diagonal specular sheen sweep.
 */
function KineticBrandMark({
  clipId,
  hovered,
  sheenKey,
  reducedMotion,
  className,
}: {
  clipId: string;
  hovered: boolean;
  sheenKey: number;
  reducedMotion: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 22"
      fill="none"
      aria-hidden="true"
      className={cn('h-[20px] w-[23px] shrink-0 overflow-visible', className)}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M12 1.2L22.8 20.2H15.8L12 13.4L8.2 20.2H1.2L12 1.2Z" />
        </clipPath>
        <linearGradient id={`${clipId}-grad`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0" />
          <stop offset="48%" stopColor="white" stopOpacity="0.85" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>

      <motion.path
        d="M12 1.2L1.2 20.2H8.2L12 13.4V1.2Z"
        fill="currentColor"
        animate={
          reducedMotion
            ? undefined
            : hovered
              ? { x: -0.9, y: 0.45 }
              : { x: 0, y: 0 }
        }
        transition={{ type: 'spring', stiffness: 440, damping: 28 }}
      />

      <motion.path
        d="M12 1.2L22.8 20.2H15.8L12 13.4V1.2Z"
        fill="currentColor"
        animate={
          reducedMotion
            ? undefined
            : hovered
              ? { x: 0.9, y: -0.45 }
              : { x: 0, y: 0 }
        }
        transition={{ type: 'spring', stiffness: 440, damping: 28 }}
      />

      {!reducedMotion && sheenKey > 0 && (
        <g clipPath={`url(#${clipId})`} style={{ mixBlendMode: 'overlay' }}>
          <motion.rect
            key={sheenKey}
            x={-16}
            y={-4}
            width={11}
            height={30}
            fill={`url(#${clipId}-grad)`}
            initial={{ x: -16, opacity: 0.95 }}
            animate={{ x: 32, opacity: 0 }}
            transition={{ duration: 0.52, ease: EASE_SNAPPY }}
            transform="skewX(-22)"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Crisp 20x20 Swiss dot-matrix backdrop (scrim-free) with pointer-proximity scaling
 * and atomic light/dark monochrome or vermilion dot coloring.
 */
function SwissDotMatrixBackdrop({
  patternId,
  activeDots,
  ringClass,
  dotClass,
  vermilionAccent,
  hoverCell,
  reducedMotion,
}: {
  patternId: string;
  activeDots: ReadonlyArray<readonly [number, number]>;
  ringClass: string;
  dotClass: string;
  vermilionAccent: boolean;
  hoverCell: { row: number; col: number } | null;
  reducedMotion: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${DOT_VIEWBOX_SIZE} ${DOT_VIEWBOX_SIZE}`}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <pattern
          id={patternId}
          width={DOT_CELL_SIZE}
          height={DOT_CELL_SIZE}
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx={DOT_CELL_SIZE / 2}
            cy={DOT_CELL_SIZE / 2}
            r={DOT_CELL_SIZE * 0.455}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.85"
            className={ringClass}
          />
        </pattern>
      </defs>

      <rect width={DOT_VIEWBOX_SIZE} height={DOT_VIEWBOX_SIZE} fill={`url(#${patternId})`} />

      <g className={vermilionAccent ? undefined : dotClass}>
        {activeDots.map(([r, c]) => {
          const cx = c * DOT_CELL_SIZE + DOT_CELL_SIZE / 2;
          const cy = r * DOT_CELL_SIZE + DOT_CELL_SIZE / 2;
          let scale = 1;
          if (hoverCell && !reducedMotion) {
            const dist = Math.hypot(r - hoverCell.row, c - hoverCell.col);
            if (dist < 3.6) {
              scale = 1 + (1 - dist / 3.6) * 0.16;
            }
          }
          return (
            <circle
              key={`${r}-${c}`}
              cx={cx}
              cy={cy}
              r={DOT_CELL_SIZE * 0.465 * scale}
              fill={vermilionAccent ? '#FD601D' : 'currentColor'}
              style={
                reducedMotion
                  ? undefined
                  : {
                      transition: 'r 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }
              }
            />
          );
        })}
      </g>
    </svg>
  );
}

export const MonochromeMegaNavbar = React.forwardRef<HTMLElement, MonochromeMegaNavbarProps>(
  function MonochromeMegaNavbar(
    {
      theme = 'auto',
      brandName = 'Vektor',
      brandLogo,
      brandHref = '#home',
      navItems = DEFAULT_NAV_ITEMS,
      actions = DEFAULT_ACTIONS,
      activeMenuId: controlledActiveMenuId,
      defaultActiveMenuId = null,
      onActiveMenuChange,
      openOnHover = true,
      showSpotlightCard = true,
      vermilionAccent = false,
      sticky = false,
      onNavigate,
      className,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = Boolean(useReducedMotion());
    const rawId = useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

    const isControlled = controlledActiveMenuId !== undefined;
    const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string | null>(
      defaultActiveMenuId
    );
    const activeMenuId = isControlled ? controlledActiveMenuId : uncontrolledActiveId;

    const [hoveredNavId, setHoveredNavId] = useState<string | null>(null);
    const [hoveredMenuItemId, setHoveredMenuItemId] = useState<string | null>(null);
    const [posterHoverCell, setPosterHoverCell] = useState<{ row: number; col: number } | null>(
      null
    );
    const [logoHovered, setLogoHovered] = useState(false);
    const [logoSheenKey, setLogoSheenKey] = useState(0);
    const [brandMenuOpen, setBrandMenuOpen] = useState(false);
    const [copiedKind, setCopiedKind] = useState<'svg' | 'name' | null>(null);

    const [mobileOpen, setMobileOpen] = useState(false);
    const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(null);
    const [slideDirection, setSlideDirection] = useState<number>(0);

    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const headerWrapperRef = useRef<HTMLDivElement | null>(null);
    const brandMenuRef = useRef<HTMLDivElement | null>(null);
    const triggerRefs = useRef(new Map<string, HTMLButtonElement | null>());
    const prevMenuIndexRef = useRef<number>(-1);

    const pointerX = useMotionValue(-999);
    const smoothPointerX = useSpring(pointerX, { stiffness: 320, damping: 32, mass: 0.4 });
    const darkHairlineBg = useMotionTemplate`radial-gradient(240px circle at ${smoothPointerX}px 50%, rgba(255,255,255,0.45), transparent 80%)`;
    const lightHairlineBg = useMotionTemplate`radial-gradient(240px circle at ${smoothPointerX}px 50%, rgba(9,9,11,0.38), transparent 80%)`;

    const tokens = THEME_TOKENS[theme] ?? THEME_TOKENS.auto;

    const clearCloseTimer = useCallback(() => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    }, []);

    const setActiveMenu = useCallback(
      (nextId: string | null) => {
        clearCloseTimer();
        if (nextId !== null) {
          const nextIdx = navItems.findIndex((item) => item.id === nextId);
          if (
            prevMenuIndexRef.current !== -1 &&
            nextIdx !== -1 &&
            nextIdx !== prevMenuIndexRef.current
          ) {
            setSlideDirection(nextIdx > prevMenuIndexRef.current ? 1 : -1);
          } else {
            setSlideDirection(0);
          }
          prevMenuIndexRef.current = nextIdx;
          setHoveredMenuItemId(null);
          setPosterHoverCell(null);
          setBrandMenuOpen(false);
        } else {
          prevMenuIndexRef.current = -1;
          setSlideDirection(0);
          setHoveredMenuItemId(null);
          setPosterHoverCell(null);
        }

        if (!isControlled) {
          setUncontrolledActiveId(nextId);
        }
        onActiveMenuChange?.(nextId);
      },
      [clearCloseTimer, isControlled, navItems, onActiveMenuChange]
    );

    const scheduleClose = useCallback(() => {
      clearCloseTimer();
      closeTimerRef.current = setTimeout(() => {
        setActiveMenu(null);
      }, 95);
    }, [clearCloseTimer, setActiveMenu]);

    useEffect(() => {
      return () => {
        clearCloseTimer();
        if (copyTimerRef.current !== null) {
          clearTimeout(copyTimerRef.current);
        }
      };
    }, [clearCloseTimer]);

    useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          if (brandMenuOpen) {
            setBrandMenuOpen(false);
          } else if (activeMenuId) {
            const trigger = triggerRefs.current.get(activeMenuId);
            setActiveMenu(null);
            trigger?.focus();
          } else if (mobileOpen) {
            setMobileOpen(false);
          }
        }
      };

      const handlePointerDown = (event: MouseEvent) => {
        const target = event.target as Node;
        if (
          activeMenuId &&
          headerWrapperRef.current &&
          !headerWrapperRef.current.contains(target)
        ) {
          setActiveMenu(null);
        }
        if (brandMenuOpen && brandMenuRef.current && !brandMenuRef.current.contains(target)) {
          setBrandMenuOpen(false);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handlePointerDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('mousedown', handlePointerDown);
      };
    }, [activeMenuId, brandMenuOpen, mobileOpen, setActiveMenu]);

    const activeNavItem =
      navItems.find((item) => item.id === activeMenuId && item.columns && item.columns.length > 0) ??
      null;
    const isMegaOpen = activeNavItem !== null;

    const spotlightItem = useMemo<MegaMenuLinkItem | null>(() => {
      if (!activeNavItem?.columns) return null;
      if (hoveredMenuItemId) {
        for (const col of activeNavItem.columns) {
          const found = col.items.find((it) => it.id === hoveredMenuItemId);
          if (found) return found;
        }
      }
      return activeNavItem.columns[0]?.items[0] ?? null;
    }, [activeNavItem, hoveredMenuItemId]);

    const activeDotCluster =
      activeNavItem?.id === 'resources' ? CONSTELLATION_DOTS : MOLECULE_DOTS;

    const handleCopyBrand = (kind: 'svg' | 'name') => {
      const value = kind === 'svg' ? BRAND_MARK_SVG_STRING : brandName;
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(value).catch(() => {});
      }
      setCopiedKind(kind);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedKind(null);
        setBrandMenuOpen(false);
      }, 1300);
    };

    const handleLinkActivation = (
      event: React.MouseEvent<HTMLAnchorElement>,
      payload: {
        id: string;
        label: string;
        href?: string;
        source: 'brand' | 'nav' | 'menu-item' | 'action';
      }
    ) => {
      if (onNavigate) {
        event.preventDefault();
        onNavigate(payload);
      }
      if (payload.source === 'menu-item' || payload.source === 'nav') {
        setActiveMenu(null);
        setMobileOpen(false);
      }
    };

    const pillTargetId = hoveredNavId ?? activeMenuId;
    const motionDuration = prefersReducedMotion ? 0 : 0.18;
    const contentDuration = prefersReducedMotion ? 0 : 0.13;

    return (
      <header
        ref={ref}
        className={cn(
          'relative z-40 w-full font-sans antialiased',
          sticky && 'sticky top-0 z-50',
          tokens.surface,
          className
        )}
        {...rest}
      >
        <div
          ref={headerWrapperRef}
          onMouseEnter={clearCloseTimer}
          onMouseMove={(e) => {
            if (prefersReducedMotion) return;
            const rect = e.currentTarget.getBoundingClientRect();
            pointerX.set(e.clientX - rect.left);
          }}
          onMouseLeave={() => {
            pointerX.set(-999);
            setHoveredNavId(null);
            if (openOnHover && isMegaOpen) {
              scheduleClose();
            }
          }}
          className="relative w-full"
        >
          {/* Top Navigation Bar */}
          <div
            className={cn(
              'relative z-20 w-full border-b',
              tokens.surface,
              isMegaOpen ? 'md:border-transparent' : '',
              tokens.border
            )}
          >
            {!isMegaOpen && !prefersReducedMotion && (
              <>
                {theme !== 'light' && (
                  <motion.div
                    aria-hidden="true"
                    style={{ background: darkHairlineBg }}
                    className={cn(
                      'pointer-events-none absolute inset-x-0 -bottom-px h-px',
                      theme === 'auto' && 'hidden dark:block'
                    )}
                  />
                )}
                {theme !== 'dark' && (
                  <motion.div
                    aria-hidden="true"
                    style={{ background: lightHairlineBg }}
                    className={cn(
                      'pointer-events-none absolute inset-x-0 -bottom-px h-px',
                      theme === 'auto' && 'block dark:hidden'
                    )}
                  />
                )}
              </>
            )}

            <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:px-14">
              {/* Left Group: Kinetic Brand Logo + Primary Navigation */}
              <div className="flex items-center gap-6 lg:gap-8">
                <div ref={brandMenuRef} className="relative flex items-center">
                  <a
                    href={brandHref}
                    aria-label={`${brandName} Home (right-click for brand kit)`}
                    title={`${brandName} — Right-click for Brand Kit`}
                    onMouseEnter={() => {
                      setLogoHovered(true);
                      setLogoSheenKey((prev) => prev + 1);
                    }}
                    onMouseLeave={() => setLogoHovered(false)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setActiveMenu(null);
                      setBrandMenuOpen((prev) => !prev);
                    }}
                    onClick={(e) =>
                      handleLinkActivation(e, {
                        id: 'brand',
                        label: brandName,
                        href: brandHref,
                        source: 'brand',
                      })
                    }
                    className={cn(
                      'group/logo inline-flex items-center gap-2 rounded-md px-1.5 py-1.5',
                      tokens.logo,
                      tokens.focusRing
                    )}
                  >
                    {brandLogo ?? (
                      <KineticBrandMark
                        clipId={`${safeId}-logo-clip`}
                        hovered={logoHovered}
                        sheenKey={logoSheenKey}
                        reducedMotion={prefersReducedMotion}
                      />
                    )}
                  </a>

                  {/* Right-Click Brand Kit Popover */}
                  <AnimatePresence>
                    {brandMenuOpen && (
                      <motion.div
                        role="menu"
                        aria-label={`${brandName} brand kit`}
                        initial={
                          prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4, scale: 0.97 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }
                        }
                        transition={{ duration: 0.14, ease: EASE_SNAPPY }}
                        className={cn(
                          'absolute left-0 top-full z-50 mt-2 w-48 rounded-lg border p-1.5 shadow-lg',
                          tokens.surfaceElevated,
                          tokens.border
                        )}
                      >
                        <div
                          className={cn(
                            'px-2 py-1 text-[11px] font-medium tracking-wide uppercase',
                            tokens.colHeading
                          )}
                        >
                          {brandName} Brand Kit
                        </div>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleCopyBrand('svg')}
                          className={cn(
                            'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] font-medium cursor-pointer',
                            tokens.navIdle,
                            tokens.menuItemHoverBg,
                            tokens.focusRing
                          )}
                        >
                          <span>{copiedKind === 'svg' ? 'Copied SVG' : 'Copy Logo SVG'}</span>
                          {copiedKind === 'svg' ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 opacity-70" />
                          )}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleCopyBrand('name')}
                          className={cn(
                            'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] font-medium cursor-pointer',
                            tokens.navIdle,
                            tokens.menuItemHoverBg,
                            tokens.focusRing
                          )}
                        >
                          <span>{copiedKind === 'name' ? 'Copied Name' : 'Copy Wordmark'}</span>
                          {copiedKind === 'name' ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 opacity-70" />
                          )}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Primary Nav with Gliding layoutId Pill */}
                <nav
                  aria-label="Main navigation"
                  onMouseLeave={() => setHoveredNavId(null)}
                  className="hidden md:flex items-center gap-1"
                >
                  {navItems.map((item) => {
                    const hasMenu = Boolean(item.columns && item.columns.length > 0);
                    const isActive = activeMenuId === item.id;
                    const showPill = pillTargetId === item.id;

                    if (hasMenu) {
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            triggerRefs.current.set(item.id, el);
                          }}
                          type="button"
                          aria-expanded={isActive}
                          aria-controls={`${safeId}-panel-${item.id}`}
                          onMouseEnter={() => {
                            setHoveredNavId(item.id);
                            if (openOnHover) {
                              setActiveMenu(item.id);
                            }
                          }}
                          onClick={() => {
                            setActiveMenu(isActive ? null : item.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowDown' && !isActive) {
                              e.preventDefault();
                              setActiveMenu(item.id);
                            }
                          }}
                          className={cn(
                            'relative inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[14px] leading-none font-normal tracking-[-0.01em] cursor-pointer select-none transition-colors duration-150',
                            isActive || showPill ? tokens.navActive : tokens.navIdle,
                            tokens.focusRing
                          )}
                        >
                          {showPill && (
                            <motion.span
                              layoutId={`${safeId}-nav-pill`}
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 520, damping: 38 }
                              }
                              className={cn(
                                'pointer-events-none absolute inset-0 rounded-md',
                                tokens.navPill
                              )}
                            />
                          )}
                          <span className="relative z-10">{item.label}</span>
                          <ChevronDown
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className={cn(
                              'relative z-10 h-3 w-3 opacity-65 transition-transform duration-200 ease-out',
                              isActive && 'rotate-180 opacity-100'
                            )}
                          />
                        </button>
                      );
                    }

                    return (
                      <a
                        key={item.id}
                        href={item.href ?? '#'}
                        onMouseEnter={() => {
                          setHoveredNavId(item.id);
                          if (openOnHover && isMegaOpen) {
                            setActiveMenu(null);
                          }
                        }}
                        onClick={(e) =>
                          handleLinkActivation(e, {
                            id: item.id,
                            label: item.label,
                            href: item.href,
                            source: 'nav',
                          })
                        }
                        className={cn(
                          'relative inline-flex items-center rounded-md px-2.5 py-1.5 text-[14px] leading-none font-normal tracking-[-0.01em] transition-colors duration-150',
                          showPill ? tokens.navActive : tokens.navIdle,
                          tokens.focusRing
                        )}
                      >
                        {showPill && (
                          <motion.span
                            layoutId={`${safeId}-nav-pill`}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 520, damping: 38 }
                            }
                            className={cn(
                              'pointer-events-none absolute inset-0 rounded-md',
                              tokens.navPill
                            )}
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </a>
                    );
                  })}
                </nav>
              </div>

              {/* Right Group: Action Buttons + Mobile Toggle */}
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-2">
                  {actions.map((action) => (
                    <a
                      key={action.id}
                      href={action.href ?? '#'}
                      onMouseEnter={() => {
                        if (openOnHover && isMegaOpen) {
                          setActiveMenu(null);
                        }
                      }}
                      onClick={(e) =>
                        handleLinkActivation(e, {
                          id: action.id,
                          label: action.label,
                          href: action.href,
                          source: 'action',
                        })
                      }
                      className={cn(
                        'inline-flex h-8 items-center justify-center rounded-md px-3 text-[13.5px] leading-none font-normal tracking-[-0.01em] whitespace-nowrap',
                        action.variant === 'primary' ? tokens.primaryBtn : tokens.secondaryBtn,
                        tokens.focusRing
                      )}
                    >
                      {action.label}
                    </a>
                  ))}
                </div>

                <button
                  type="button"
                  aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileOpen}
                  aria-controls={`${safeId}-mobile-drawer`}
                  onClick={() => setMobileOpen((prev) => !prev)}
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-md md:hidden',
                    tokens.secondaryBtn,
                    tokens.focusRing
                  )}
                >
                  {mobileOpen ? (
                    <X aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Menu aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Unified Mega-Menu Overlay */}
          <AnimatePresence initial={false}>
            {isMegaOpen && activeNavItem?.columns && (
              <motion.div
                key="mega-menu-drawer"
                id={`${safeId}-panel-${activeNavItem.id}`}
                role="region"
                aria-label={`${activeNavItem.label} menu`}
                initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: motionDuration, ease: EASE_SNAPPY }}
                className={cn(
                  'absolute left-0 right-0 top-full z-30 hidden overflow-hidden border-b md:block',
                  tokens.surface,
                  tokens.border
                )}
              >
                <div className="mx-auto w-full max-w-[1440px] px-6 pt-3 pb-11 sm:px-10 lg:px-14">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeNavItem.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: slideDirection * 8 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: slideDirection * -6 }
                      }
                      transition={{ duration: contentDuration, ease: EASE_SNAPPY }}
                      className={cn(
                        'grid items-start gap-10',
                        showSpotlightCard
                          ? 'grid-cols-1 lg:grid-cols-[minmax(0,780px)_272px] lg:justify-between'
                          : 'max-w-[820px] grid-cols-1'
                      )}
                    >
                      {/* 3-Column Editorial Links (font-normal + crisp 1px hover underline) */}
                      <div className="grid grid-cols-3 gap-x-10 lg:gap-x-14">
                        {activeNavItem.columns.map((column, colIdx) => (
                          <motion.div
                            key={column.id}
                            initial={
                              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.16,
                              delay: prefersReducedMotion ? 0 : colIdx * 0.025,
                              ease: EASE_SNAPPY,
                            }}
                            className="min-w-0"
                          >
                            <h3
                              className={cn(
                                'mb-3.5 text-[13px] leading-tight font-normal tracking-[-0.01em]',
                                tokens.colHeading
                              )}
                            >
                              {column.heading}
                            </h3>
                            <ul className="flex flex-col gap-2.5">
                              {column.items.map((link) => (
                                <li key={link.id}>
                                  <a
                                    href={link.href ?? '#'}
                                    target={link.external && !onNavigate ? '_blank' : undefined}
                                    rel={
                                      link.external && !onNavigate
                                        ? 'noopener noreferrer'
                                        : undefined
                                    }
                                    onMouseEnter={() => setHoveredMenuItemId(link.id)}
                                    onFocus={() => setHoveredMenuItemId(link.id)}
                                    onClick={(e) =>
                                      handleLinkActivation(e, {
                                        id: link.id,
                                        label: link.label,
                                        href: link.href,
                                        source: 'menu-item',
                                      })
                                    }
                                    className={cn(
                                      'group/item inline-flex items-center gap-1.5 rounded-sm text-[18px] leading-[1.35] font-normal tracking-[-0.02em]',
                                      tokens.menuLink,
                                      tokens.focusRing
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        'underline-offset-[5px] decoration-1 group-hover/item:underline group-focus-visible/item:underline',
                                        tokens.menuLinkUnderline
                                      )}
                                    >
                                      {link.label}
                                    </span>
                                    {link.external && (
                                      <ArrowUpRight
                                        aria-hidden="true"
                                        strokeWidth={1.75}
                                        className="h-3.5 w-3.5 shrink-0 opacity-80 transition-transform duration-150 group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 group-hover/item:opacity-100"
                                      />
                                    )}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </motion.div>
                        ))}
                      </div>

                      {/* Swiss Editorial Dot-Matrix Poster Card (sharp architectural 1:1 poster) */}
                      {showSpotlightCard && spotlightItem && (
                        <div className="hidden lg:flex">
                          <a
                            href={spotlightItem.href ?? '#'}
                            onMouseMove={(e) => {
                              if (prefersReducedMotion) return;
                              const rect = e.currentTarget.getBoundingClientRect();
                              const col = Math.floor(
                                ((e.clientX - rect.left) / rect.width) * DOT_GRID_DIM
                              );
                              const row = Math.floor(
                                ((e.clientY - rect.top) / rect.height) * DOT_GRID_DIM
                              );
                              setPosterHoverCell({ row, col });
                            }}
                            onMouseLeave={() => setPosterHoverCell(null)}
                            onClick={(e) =>
                              handleLinkActivation(e, {
                                id: spotlightItem.id,
                                label: spotlightItem.label,
                                href: spotlightItem.href,
                                source: 'menu-item',
                              })
                            }
                            className={cn(
                              'group/poster relative flex aspect-square w-[272px] flex-col justify-between overflow-hidden rounded-[2px] border p-5 select-none',
                              tokens.posterSurface,
                              tokens.focusRing
                            )}
                          >
                            {/* Scrim-free 20x20 Interactive Dot-Matrix Backdrop */}
                            <SwissDotMatrixBackdrop
                              patternId={`${safeId}-dots-${activeNavItem.id}`}
                              activeDots={activeDotCluster}
                              ringClass={tokens.posterRingClass}
                              dotClass={tokens.posterDotMonoClass}
                              vermilionAccent={vermilionAccent}
                              hoverCell={posterHoverCell}
                              reducedMotion={prefersReducedMotion}
                            />

                            {/* Top-Left Swiss Editorial Statement (unified font-normal & -0.02em tracking) */}
                            <AnimatePresence mode="wait" initial={false}>
                              <motion.h4
                                key={spotlightItem.id}
                                initial={
                                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 3 }
                                }
                                animate={{ opacity: 1, y: 0 }}
                                exit={
                                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }
                                }
                                transition={{ duration: 0.14, ease: EASE_SNAPPY }}
                                className={cn(
                                  'relative z-10 max-w-[86%] text-[24px] font-normal leading-[1.12] tracking-[-0.02em]',
                                  tokens.posterTitle
                                )}
                              >
                                {spotlightItem.posterHeadline ?? spotlightItem.label}
                              </motion.h4>
                            </AnimatePresence>

                            {/* Minimal Bottom-Left Swiss Tag */}
                            <span
                              className={cn(
                                'relative z-10 text-[12px] font-normal tracking-[-0.01em]',
                                tokens.posterTag
                              )}
                            >
                              #{(spotlightItem.tag ?? brandName).toLowerCase().replace(/\s+/g, '')}
                            </span>
                          </a>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Pointer-tracked 1px specular hairline at bottom of open mega-menu */}
                {!prefersReducedMotion && (
                  <>
                    {theme !== 'light' && (
                      <motion.div
                        aria-hidden="true"
                        style={{ background: darkHairlineBg }}
                        className={cn(
                          'pointer-events-none absolute inset-x-0 bottom-0 h-px',
                          theme === 'auto' && 'hidden dark:block'
                        )}
                      />
                    )}
                    {theme !== 'dark' && (
                      <motion.div
                        aria-hidden="true"
                        style={{ background: lightHairlineBg }}
                        className={cn(
                          'pointer-events-none absolute inset-x-0 bottom-0 h-px',
                          theme === 'auto' && 'block dark:hidden'
                        )}
                      />
                    )}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile Navigation Drawer */}
          <AnimatePresence initial={false}>
            {mobileOpen && (
              <motion.div
                key="mobile-drawer"
                id={`${safeId}-mobile-drawer`}
                initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: motionDuration, ease: EASE_SNAPPY }}
                className={cn(
                  'overflow-hidden border-b md:hidden',
                  tokens.surface,
                  tokens.border
                )}
              >
                <div className="space-y-2 px-6 py-4">
                  {navItems.map((item) => {
                    const hasMenu = Boolean(item.columns && item.columns.length > 0);
                    const expanded = mobileExpandedId === item.id;

                    if (hasMenu) {
                      return (
                        <div
                          key={item.id}
                          className={cn('border-b pb-2 last:border-b-0', tokens.mobileDivider)}
                        >
                          <button
                            type="button"
                            aria-expanded={expanded}
                            onClick={() => setMobileExpandedId(expanded ? null : item.id)}
                            className={cn(
                              'flex w-full items-center justify-between py-2 text-left text-[15px] font-normal',
                              expanded ? tokens.navActive : tokens.navIdle,
                              tokens.focusRing
                            )}
                          >
                            <span>{item.label}</span>
                            <ChevronDown
                              aria-hidden="true"
                              className={cn(
                                'h-4 w-4 transition-transform duration-200',
                                expanded && 'rotate-180'
                              )}
                            />
                          </button>

                          {expanded && item.columns && (
                            <div className="mt-2 grid grid-cols-1 gap-5 pb-3 sm:grid-cols-3">
                              {item.columns.map((col) => (
                                <div key={col.id}>
                                  <div
                                    className={cn(
                                      'mb-2 text-[12px] font-normal',
                                      tokens.colHeading
                                    )}
                                  >
                                    {col.heading}
                                  </div>
                                  <ul className="space-y-1.5">
                                    {col.items.map((link) => (
                                      <li key={link.id}>
                                        <a
                                          href={link.href ?? '#'}
                                          onClick={(e) =>
                                            handleLinkActivation(e, {
                                              id: link.id,
                                              label: link.label,
                                              href: link.href,
                                              source: 'menu-item',
                                            })
                                          }
                                          className={cn(
                                            'inline-flex items-center gap-1 text-[15px] font-normal',
                                            tokens.menuLink,
                                            tokens.focusRing
                                          )}
                                        >
                                          <span>{link.label}</span>
                                          {link.external && (
                                            <ArrowUpRight
                                              aria-hidden="true"
                                              className="h-3.5 w-3.5 opacity-80"
                                            />
                                          )}
                                        </a>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <a
                        key={item.id}
                        href={item.href ?? '#'}
                        onClick={(e) =>
                          handleLinkActivation(e, {
                            id: item.id,
                            label: item.label,
                            href: item.href,
                            source: 'nav',
                          })
                        }
                        className={cn(
                          'block border-b py-2 text-[15px] font-normal last:border-b-0',
                          tokens.mobileDivider,
                          tokens.navIdle,
                          tokens.focusRing
                        )}
                      >
                        {item.label}
                      </a>
                    );
                  })}

                  <div className="flex flex-wrap items-center gap-2 pt-3 sm:hidden">
                    {actions.map((action) => (
                      <a
                        key={action.id}
                        href={action.href ?? '#'}
                        onClick={(e) =>
                          handleLinkActivation(e, {
                            id: action.id,
                            label: action.label,
                            href: action.href,
                            source: 'action',
                          })
                        }
                        className={cn(
                          'inline-flex h-9 flex-1 items-center justify-center rounded-md px-3 text-[13.5px] font-normal tracking-[-0.01em] whitespace-nowrap',
                          action.variant === 'primary' ? tokens.primaryBtn : tokens.secondaryBtn,
                          tokens.focusRing
                        )}
                      >
                        {action.label}
                      </a>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    );
  }
);

MonochromeMegaNavbar.displayName = 'MonochromeMegaNavbar';

export const component = MonochromeMegaNavbar;
export const Component = MonochromeMegaNavbar;
export default MonochromeMegaNavbar;
