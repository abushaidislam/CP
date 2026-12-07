'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ArchitecturalNavItem {
  label: string;
  href?: string;
}

export interface ArchitecturalMediaPanel {
  src: string;
  alt: string;
}

export interface ArchitecturalScrollHeroProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Brand wordmark shown in the expanded top-left header. */
  brandName?: string;
  /** Main two-line hero display headline (supports `\n` line breaks). */
  headline?: string;
  /** Primary editorial statement revealed beneath the expanded hero image. */
  leadStatement?: string;
  /** Secondary right-aligned editorial body copy revealed at the end of the sequence. */
  secondaryStatement?: string;
  /** First navigation column links (expanded header & menu drawer). */
  primaryNavItems?: ArchitecturalNavItem[];
  /** Second navigation column links (expanded header & menu drawer). */
  secondaryNavItems?: ArchitecturalNavItem[];
  /** Center hero photograph that expands from the triptych to full-bleed. */
  centerImage?: ArchitecturalMediaPanel;
  /** Left flanking triptych photograph. */
  leftImage?: ArchitecturalMediaPanel;
  /** Right flanking triptych photograph. */
  rightImage?: ArchitecturalMediaPanel;
  /** Automatically plays the 4.1s editorial expansion sequence when true; scroll-driven when false. */
  autoPlay?: boolean;
  /** Controlled scroll/animation progress from 0 to 1. Overrides scroll tracking when defined. */
  progress?: number;
  /** Total scroll track height in viewport units when in scroll-driven mode. */
  scrollHeightVh?: number;
  /** Show the top navigation bar. */
  showHeader?: boolean;
  /** Callback invoked when a navigation item is selected. */
  onNavSelect?: (item: ArchitecturalNavItem) => void;
  /** Callback invoked when a search query is submitted. */
  onSearchSubmit?: (query: string) => void;
}

const DEFAULT_PRIMARY_NAV: ArchitecturalNavItem[] = [
  { label: 'Explore', href: '#explore' },
  { label: 'Projects', href: '#projects' },
  { label: 'Disciplines', href: '#disciplines' },
];

const DEFAULT_SECONDARY_NAV: ArchitecturalNavItem[] = [
  { label: 'Sustainability', href: '#sustainability' },
  { label: 'Digital Future', href: '#digital-future' },
  { label: 'Careers', href: '#careers' },
];

const DEFAULT_CENTER_IMAGE: ArchitecturalMediaPanel = {
  src: 'https://images.unsplash.com/photo-1577223625816-7546f13df25d?auto=format&fit=crop&w=1800&q=85',
  alt: 'Architectural glass-and-steel stadium facade beneath a sunlit sky',
};

const DEFAULT_LEFT_IMAGE: ArchitecturalMediaPanel = {
  src: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=80',
  alt: 'Open-air stadium seating bowl and pitch architecture',
};

const DEFAULT_RIGHT_IMAGE: ArchitecturalMediaPanel = {
  src: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
  alt: 'Contemporary urban civic district and architectural towers',
};

const DEFAULT_LEAD_STATEMENT =
  'Formera is a global design studio built around a singular focus — shaping iconic spaces that draw people together around the experiences they love, amplifying the atmosphere of excitement and shared joy in human moments.';

const DEFAULT_SECONDARY_STATEMENT =
  'We design landmark destinations for the world’s most celebrated venues in sports, culture, and entertainment — from stadiums and arenas to civic districts. Our work has transformed gathering experiences across thousands of communities worldwide.';

function ArchitecturalMonogram({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-foreground text-background dark:bg-foreground dark:text-background select-none',
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 16 16"
        className="h-3.5 w-3.5"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4 2.5H12.5V4.8H6.5V7.1H11.2V9.3H6.5V13.5H4V2.5Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

export const ArchitecturalScrollHero = React.forwardRef<
  HTMLElement,
  ArchitecturalScrollHeroProps
>(function ArchitecturalScrollHero(
  {
    brandName = 'FORMERA',
    headline = 'Shaping Places\nTogether',
    leadStatement = DEFAULT_LEAD_STATEMENT,
    secondaryStatement = DEFAULT_SECONDARY_STATEMENT,
    primaryNavItems = DEFAULT_PRIMARY_NAV,
    secondaryNavItems = DEFAULT_SECONDARY_NAV,
    centerImage = DEFAULT_CENTER_IMAGE,
    leftImage = DEFAULT_LEFT_IMAGE,
    rightImage = DEFAULT_RIGHT_IMAGE,
    autoPlay = false,
    progress,
    scrollHeightVh = 280,
    showHeader = true,
    onNavSelect,
    onSearchSubmit,
    className,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const baseId = React.useId().replace(/:/g, '');
  const trackRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [activeNavLabel, setActiveNavLabel] = React.useState<string | null>(
    null
  );
  const [isHeaderCompact, setIsHeaderCompact] = React.useState(false);
  const [isOverMedia, setIsOverMedia] = React.useState(false);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const driverProgress = useMotionValue(
    typeof progress === 'number' ? Math.min(1, Math.max(0, progress)) : 0
  );

  // Sync scrollYProgress into driverProgress when uncontrolled and not autoPlaying
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (typeof progress === 'number' || autoPlay || prefersReducedMotion) {
      return;
    }
    driverProgress.set(latest);
  });

  // Sync controlled progress prop
  React.useEffect(() => {
    if (typeof progress === 'number') {
      driverProgress.set(Math.min(1, Math.max(0, progress)));
    }
  }, [progress, driverProgress]);

  // Optional 4.1s cinematic auto-playback mode matching the reference timeline
  React.useEffect(() => {
    if (!autoPlay || typeof progress === 'number' || prefersReducedMotion) {
      return;
    }

    let rafId = 0;
    const sequenceDurationMs = 4100;
    const holdEndMs = 1500;
    const resetDurationMs = 700;
    const totalCycleMs = sequenceDurationMs + holdEndMs + resetDurationMs;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) % totalCycleMs;
      let nextVal = 0;

      if (elapsed <= sequenceDurationMs) {
        const t = elapsed / sequenceDurationMs;
        nextVal = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      } else if (elapsed <= sequenceDurationMs + holdEndMs) {
        nextVal = 1;
      } else {
        const rt = (elapsed - sequenceDurationMs - holdEndMs) / resetDurationMs;
        nextVal = 1 - rt * rt * (3 - 2 * rt);
      }

      driverProgress.set(nextVal);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoPlay, progress, prefersReducedMotion, driverProgress]);

  // Critically damped spring for buttery 60fps wheel scrubbing
  const smoothProgress = useSpring(driverProgress, {
    stiffness: 175,
    damping: 32,
    mass: 0.45,
    restDelta: 0.0005,
  });

  useMotionValueEvent(smoothProgress, 'change', (v) => {
    setIsHeaderCompact(v > 0.08);
    setIsOverMedia(v > 0.38);
  });

  // Escape key closes open overlays
  React.useEffect(() => {
    if (!menuOpen && !searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, searchOpen]);

  React.useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [searchOpen]);

  // --- Phase 1: Header collapse & headline fade (0.00 -> 0.28) ---
  const navColumnsOpacity = useTransform(smoothProgress, [0, 0.11], [1, 0]);
  const navColumnsY = useTransform(smoothProgress, [0, 0.12], [0, -18]);
  const wordmarkOpacity = useTransform(smoothProgress, [0, 0.1], [1, 0]);
  const wordmarkX = useTransform(smoothProgress, [0, 0.1], [0, -10]);
  const monogramOpacity = useTransform(smoothProgress, [0.06, 0.15], [0, 1]);
  const monogramScale = useTransform(smoothProgress, [0.06, 0.15], [0.82, 1]);

  const headlineOpacity = useTransform(smoothProgress, [0.02, 0.27], [1, 0]);
  const headlineY = useTransform(smoothProgress, [0, 0.28], [0, -44]);
  const headlineScale = useTransform(smoothProgress, [0, 0.28], [1, 0.96]);

  // --- Phase 2: Triptych rise & center full-bleed expansion (0.00 -> 0.42) ---
  // GPU-composited clip-path aperture:
  // Start: peeking 18% from bottom, 42% wide (29% inset each side)
  // Mid (0.34): 84% wide (8% inset each side), top at 18%
  // Lock (0.42): 100% full-bleed (0% inset all around)
  const clipTop = useTransform(
    smoothProgress,
    [0, 0.18, 0.32, 0.42],
    [82, 56, 20, 0]
  );
  const clipSide = useTransform(
    smoothProgress,
    [0, 0.14, 0.26, 0.34, 0.42],
    [29, 28, 20, 8, 0]
  );
  const centerClipPath = useMotionTemplate`inset(${clipTop}% ${clipSide}% 0% ${clipSide}%)`;

  // Inner hero photo rises inside its clipped aperture, then settles cleanly
  const heroPhotoInnerY = useTransform(
    smoothProgress,
    [0, 0.22, 0.42],
    ['38%', '14%', '0%']
  );
  const heroPhotoScale = useTransform(
    smoothProgress,
    [0, 0.42, 1],
    [1.08, 1, 1.03]
  );

  // Flanking left/right panels stay gutter-locked to clipSide as they glide off-screen
  const sidePanelsY = useTransform(
    smoothProgress,
    [0, 0.24, 0.42],
    ['89%', '68%', '46%']
  );
  const leftPanelX = useTransform(clipSide, [29, 0], ['0%', '-106%']);
  const rightPanelX = useTransform(clipSide, [29, 0], ['0%', '106%']);
  const sidePanelsOpacity = useTransform(
    smoothProgress,
    [0.34, 0.42],
    [1, 0]
  );

  // --- Phase 3: Full-bleed upward exit & editorial statement reveal (0.46 -> 1.00) ---
  // Exact 0px seam: hero exits -54% of viewport while 54%-tall statement sheet rises 100% -> 0%
  const heroStageExitY = useTransform(
    smoothProgress,
    [0.46, 0.78, 1],
    ['0%', '-38%', '-54%']
  );
  const statementSheetY = useTransform(
    smoothProgress,
    [0.46, 0.78, 1],
    ['100%', '29.6%', '0%']
  );
  const secondaryCopyOpacity = useTransform(
    smoothProgress,
    [0.72, 0.88],
    [0, 1]
  );
  const secondaryCopyY = useTransform(smoothProgress, [0.72, 0.9], [16, 0]);

  const headlineLines = React.useMemo(
    () => headline.split('\n').filter((line) => line.length > 0),
    [headline]
  );

  const allNavItems = React.useMemo(
    () => [...primaryNavItems, ...secondaryNavItems],
    [primaryNavItems, secondaryNavItems]
  );

  const filteredNavItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allNavItems;
    return allNavItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [allNavItems, searchQuery]);

  const handleNavClick = (item: ArchitecturalNavItem) => {
    setActiveNavLabel(item.label);
    setMenuOpen(false);
    setSearchOpen(false);
    onNavSelect?.(item);
  };

  const handleBrandClick = () => {
    setMenuOpen(false);
    setSearchOpen(false);
    if (trackRef.current && typeof window !== 'undefined') {
      trackRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSearchFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    onSearchSubmit?.(trimmed);
  };

  // Reduced-motion accessible static editorial flow
  if (prefersReducedMotion) {
    return (
      <section
        ref={ref}
        aria-label={`${brandName} hero showcase`}
        className={cn(
          'relative w-full bg-background text-foreground dark:bg-background dark:text-foreground font-sans',
          className
        )}
        {...rest}
      >
        {showHeader && (
          <header className="flex items-start justify-between px-6 py-5 sm:px-10">
            <button
              type="button"
              onClick={handleBrandClick}
              className="text-xs font-bold tracking-[0.14em] uppercase text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {brandName}
            </button>
            <nav
              aria-label="Primary navigation"
              className="hidden gap-12 text-xs leading-5 md:flex"
            >
              <ul className="space-y-0.5">
                {primaryNavItems.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className="text-foreground hover:opacity-60 transition-opacity"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
              <ul className="space-y-0.5">
                {secondaryNavItems.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className="text-foreground hover:opacity-60 transition-opacity"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </header>
        )}

        <div className="px-6 py-16 text-center sm:px-10 sm:py-24">
          <h1 className="mx-auto max-w-4xl text-4xl font-normal tracking-[-0.04em] leading-[0.98] sm:text-6xl md:text-7xl">
            {headlineLines.map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </h1>
        </div>

        <div className="w-full overflow-hidden bg-muted">
          <img
            src={centerImage.src}
            alt={centerImage.alt}
            className="h-[56vh] w-full object-cover dark:brightness-90"
          />
        </div>

        <div className="mx-auto max-w-6xl px-6 py-16 sm:px-10 sm:py-24">
          <p className="max-w-2xl text-xl font-normal tracking-[-0.02em] leading-[1.3] sm:text-3xl">
            {leadStatement}
          </p>
          <p className="mt-12 ml-auto max-w-md text-sm leading-relaxed text-muted-foreground">
            {secondaryStatement}
          </p>
        </div>
      </section>
    );
  }

  const isScrollDriven = typeof progress !== 'number' && !autoPlay;

  return (
    <section
      ref={ref}
      aria-label={`${brandName} scroll showcase`}
      className={cn(
        'relative w-full bg-background text-foreground dark:bg-background dark:text-foreground font-sans',
        className
      )}
      {...rest}
    >
      <div
        ref={trackRef}
        className="relative w-full"
        style={{
          height: isScrollDriven ? `${Math.max(160, scrollHeightVh)}vh` : '100vh',
          minHeight: '540px',
        }}
      >
        <div className="sticky top-0 h-screen min-h-[540px] w-full overflow-hidden bg-background dark:bg-background">
          {/* Top Navigation Bar */}
          {showHeader && (
            <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between px-5 pt-4 sm:px-8 sm:pt-5">
              {/* Brand Wordmark -> Compact Square Monogram */}
              <div className="pointer-events-auto relative h-7 min-w-[110px]">
                <motion.button
                  type="button"
                  onClick={handleBrandClick}
                  style={{ opacity: wordmarkOpacity, x: wordmarkX }}
                  className={cn(
                    'absolute left-0 top-0.5 text-[13px] font-bold tracking-[0.14em] uppercase text-foreground dark:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isHeaderCompact && 'pointer-events-none'
                  )}
                  aria-label={`${brandName} — scroll to top`}
                >
                  {brandName}
                </motion.button>

                <motion.button
                  type="button"
                  onClick={handleBrandClick}
                  style={{ opacity: monogramOpacity, scale: monogramScale }}
                  className={cn(
                    'absolute left-0 top-0 inline-flex items-center justify-center rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    !isHeaderCompact && 'pointer-events-none'
                  )}
                  aria-label={`${brandName} — return to top`}
                >
                  <ArchitecturalMonogram />
                </motion.button>
              </div>

              {/* Right Cluster: Two Editorial Nav Columns + Search + Menu Toggle */}
              <div className="flex items-start gap-8 md:gap-14 lg:gap-20">
                <motion.nav
                  aria-label="Primary navigation"
                  style={{ opacity: navColumnsOpacity, y: navColumnsY }}
                  className={cn(
                    'hidden items-start gap-10 md:flex lg:gap-16',
                    isHeaderCompact
                      ? 'pointer-events-none'
                      : 'pointer-events-auto'
                  )}
                >
                  <ul className="space-y-0.5 text-[12px] leading-[1.35] font-medium">
                    {primaryNavItems.map((item) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item)}
                          className={cn(
                            'text-left text-foreground hover:opacity-55 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            activeNavLabel === item.label &&
                              'underline underline-offset-4'
                          )}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>

                  <ul className="space-y-0.5 text-[12px] leading-[1.35] font-medium">
                    {secondaryNavItems.map((item) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item)}
                          className={cn(
                            'text-left text-foreground hover:opacity-55 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            activeNavLabel === item.label &&
                              'underline underline-offset-4'
                          )}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSearchOpen((prev) => !prev);
                    }}
                    aria-expanded={searchOpen}
                    aria-controls={`${baseId}-search`}
                    className="inline-flex items-center gap-2 text-[12px] leading-[1.35] font-medium text-foreground hover:opacity-55 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>Search</span>
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </motion.nav>

                {/* Minimalist 2-line Menu Button (persists across all phases) */}
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setMenuOpen((prev) => !prev);
                  }}
                  aria-expanded={menuOpen}
                  aria-controls={`${baseId}-menu`}
                  aria-label={
                    menuOpen ? 'Close navigation menu' : 'Open navigation menu'
                  }
                  className={cn(
                    'pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isOverMedia && !menuOpen
                      ? 'bg-background text-foreground border border-border dark:bg-background dark:text-foreground dark:border-border'
                      : 'text-foreground dark:text-foreground'
                  )}
                >
                  {menuOpen ? (
                    <X className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <span
                      className="flex flex-col gap-[5px]"
                      aria-hidden="true"
                    >
                      <span className="block h-[1.5px] w-4 bg-current" />
                      <span className="block h-[1.5px] w-4 bg-current" />
                    </span>
                  )}
                </button>
              </div>
            </header>
          )}

          {/* Centered Display Headline (Phase 0 -> Phase 1 fade) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-[18%] z-10 flex items-center justify-center px-6">
            <motion.h1
              style={{
                opacity: headlineOpacity,
                y: headlineY,
                scale: headlineScale,
              }}
              className="max-w-4xl text-center text-[44px] font-normal tracking-[-0.04em] leading-[0.98] text-foreground dark:text-foreground sm:text-[64px] md:text-[82px] lg:text-[96px]"
            >
              {headlineLines.map((line, index) => (
                <span key={index} className="block">
                  {line}
                </span>
              ))}
            </motion.h1>
          </div>

          {/* Architectural Triptych & Expanding Full-Bleed Center Hero */}
          <motion.div
            style={{ y: heroStageExitY }}
            className="absolute inset-0 z-20 will-change-transform"
          >
            {/* Left Flanking Panel */}
            <motion.div
              style={{
                y: sidePanelsY,
                x: leftPanelX,
                opacity: sidePanelsOpacity,
              }}
              className="pointer-events-none absolute left-0 top-0 h-[44%] w-[27.5%] overflow-hidden bg-muted will-change-transform"
            >
              <img
                src={leftImage.src}
                alt={leftImage.alt}
                className="h-full w-full object-cover dark:brightness-90"
                loading="eager"
              />
            </motion.div>

            {/* Right Flanking Panel */}
            <motion.div
              style={{
                y: sidePanelsY,
                x: rightPanelX,
                opacity: sidePanelsOpacity,
              }}
              className="pointer-events-none absolute right-0 top-0 h-[44%] w-[27.5%] overflow-hidden bg-muted will-change-transform"
            >
              <img
                src={rightImage.src}
                alt={rightImage.alt}
                className="h-full w-full object-cover dark:brightness-90"
                loading="eager"
              />
            </motion.div>

            {/* Center Expanding Panel (GPU-composited clip-path aperture) */}
            <motion.div
              style={{ clipPath: centerClipPath }}
              className="absolute inset-0 overflow-hidden bg-muted will-change-transform"
            >
              <motion.img
                src={centerImage.src}
                alt={centerImage.alt}
                style={{ y: heroPhotoInnerY, scale: heroPhotoScale }}
                className="h-full w-full object-cover dark:brightness-90 will-change-transform"
                loading="eager"
              />
            </motion.div>
          </motion.div>

          {/* Phase 3: 54%-tall Editorial Statement Sheet revealed beneath the full-bleed hero */}
          <motion.div
            style={{ y: statementSheetY }}
            className="absolute inset-x-0 bottom-0 z-20 flex h-[54%] flex-col justify-between bg-background dark:bg-background px-6 pt-8 pb-6 sm:px-12 sm:pt-12 sm:pb-8 lg:px-16 lg:pt-14 will-change-transform"
          >
            <div className="w-full max-w-6xl">
              <p className="max-w-[580px] text-base font-normal tracking-[-0.025em] leading-[1.28] text-foreground dark:text-foreground sm:text-xl md:text-[26px]">
                {leadStatement}
              </p>
            </div>

            <motion.div
              style={{ opacity: secondaryCopyOpacity, y: secondaryCopyY }}
              className="mt-4 w-full max-w-6xl"
            >
              <p className="ml-auto max-w-[400px] text-[11px] leading-[1.55] text-muted-foreground dark:text-muted-foreground sm:text-[13px] md:mr-[8%]">
                {secondaryStatement}
              </p>
            </motion.div>
          </motion.div>

          {/* Interactive Search Overlay */}
          <AnimatePresence>
            {searchOpen && (
              <motion.div
                id={`${baseId}-search`}
                role="dialog"
                aria-label="Search site"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-0 top-0 z-40 border-b border-border bg-background dark:bg-background dark:border-border px-5 py-5 sm:px-8"
              >
                <form
                  onSubmit={handleSearchFormSubmit}
                  className="mx-auto flex max-w-3xl items-center gap-3"
                >
                  <Search
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search projects, disciplines, or locations..."
                    className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                    {filteredNavItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                {filteredNavItems.length > 0 && (
                  <div className="mx-auto mt-4 flex max-w-3xl flex-wrap gap-2">
                    {filteredNavItems.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => handleNavClick(item)}
                        className="rounded-[2px] border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:bg-accent hover:text-accent-foreground"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Interactive Full-Width Menu Drawer */}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                id={`${baseId}-menu`}
                role="dialog"
                aria-label="Site navigation"
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-0 top-0 z-30 border-b border-border bg-background dark:bg-background dark:border-border px-5 pt-16 pb-10 sm:px-8"
              >
                <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 sm:grid-cols-3">
                  <div>
                    <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Practice
                    </p>
                    <ul className="space-y-2">
                      {primaryNavItems.map((item) => (
                        <li key={item.label}>
                          <button
                            type="button"
                            onClick={() => handleNavClick(item)}
                            className="text-xl font-normal tracking-[-0.02em] text-foreground hover:opacity-55 transition-opacity"
                          >
                            {item.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      Vision
                    </p>
                    <ul className="space-y-2">
                      {secondaryNavItems.map((item) => (
                        <li key={item.label}>
                          <button
                            type="button"
                            onClick={() => handleNavClick(item)}
                            className="text-xl font-normal tracking-[-0.02em] text-foreground hover:opacity-55 transition-opacity"
                          >
                            {item.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col justify-between gap-4 border-t border-border pt-6 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {leadStatement}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setSearchOpen(true);
                      }}
                      className="inline-flex w-fit items-center gap-2 rounded-[2px] border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Search studio</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
});

ArchitecturalScrollHero.displayName = 'ArchitecturalScrollHero';

export const component = ArchitecturalScrollHero;
export const Component = ArchitecturalScrollHero;
export default ArchitecturalScrollHero;