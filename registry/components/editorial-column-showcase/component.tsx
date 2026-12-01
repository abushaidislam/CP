'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export interface ShowcaseSection {
  id: string;
  labelTop: string;
  labelBottom: string;
  description: string;
  backgroundImage: string;
  thumbnailImage: string;
  objectPosition?: string;
}

export interface EditorialColumnShowcaseProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  brandName?: string;
  taglineTop?: string;
  taglineBottom?: string;
  headlineTop?: string;
  headlineBottom?: string;
  ctaLabel?: string;
  scrollHintLabel?: string;
  sections?: ShowcaseSection[];
  activeId?: string | null;
  defaultActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
  showCustomCursor?: boolean;
  glassEffect?: boolean;
  rippleGlow?: boolean;
  theme?: 'auto' | 'light' | 'dark';
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

export const DEFAULT_SHOWCASE_SECTIONS: ShowcaseSection[] = [
  {
    id: 'approach',
    labelTop: 'OUR',
    labelBottom: 'APPROACH',
    description:
      'Driven by a quiet dedication to refining how people experience seating, our studio approach balances sculptural geometry, tactile materiality, and ergonomic poise.',
    backgroundImage:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1600&q=85',
    thumbnailImage:
      'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=480&q=80',
    objectPosition: 'center center',
  },
  {
    id: 'technology',
    labelTop: 'OUR',
    labelBottom: 'TECHNOLOGY',
    description:
      'Guided by the belief that precision engineering elevates everyday comfort, we continually develop bentwood and composite joinery for timeless silhouettes.',
    backgroundImage:
      'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1600&q=85',
    thumbnailImage:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=480&q=80',
    objectPosition: 'center 55%',
  },
  {
    id: 'story',
    labelTop: 'OUR',
    labelBottom: 'STORY',
    description:
      'Founded by a collective of industrial designers, craftspeople, and architects united by a single ambition: turning functional seating into calm sculptural objects.',
    backgroundImage:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=85',
    thumbnailImage:
      'https://images.unsplash.com/photo-1518051870910-a46e30d9db16?auto=format&fit=crop&w=480&q=80',
    objectPosition: 'center center',
  },
  {
    id: 'design-team',
    labelTop: 'OUR',
    labelBottom: 'DESIGN TEAM',
    description:
      'Brought together by a shared respect for proportion and craft, our studio team shapes every detail from initial hand sketches to finished gallery pieces.',
    backgroundImage:
      'https://images.unsplash.com/photo-1518051870910-a46e30d9db16?auto=format&fit=crop&w=1600&q=85',
    thumbnailImage:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=480&q=80',
    objectPosition: 'center 45%',
  },
];

function FormeraLogoMark({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.5 1.5C11.15 1.5 13.4 3.05 14 5.25C14.6 3.05 16.85 1.5 19.5 1.5C23.09 1.5 26 4.41 26 8C26 11.15 23.75 13.78 20.76 14.37C20.92 14.88 21 15.43 21 16C21 19.59 17.87 22.5 14 22.5C10.13 22.5 7 19.59 7 16C7 15.43 7.08 14.88 7.24 14.37C4.25 13.78 2 11.15 2 8C2 4.41 4.91 1.5 8.5 1.5ZM14 14.4C15.93 14.4 17.5 12.83 17.5 10.9C17.5 8.97 15.93 7.4 14 7.4C12.07 7.4 10.5 8.97 10.5 10.9C10.5 12.83 12.07 14.4 14 14.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

function DiagonalArrowIcon({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        d="M3.5 3.5L12.5 12.5M12.5 12.5V5.2M12.5 12.5H5.2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

function AsteriskCursorSvg({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <g fill="currentColor">
        <rect x="12.1" y="2.5" width="3.8" height="23" rx="0.4" />
        <rect
          x="12.1"
          y="2.5"
          width="3.8"
          height="23"
          rx="0.4"
          transform="rotate(60 14 14)"
        />
        <rect
          x="12.1"
          y="2.5"
          width="3.8"
          height="23"
          rx="0.4"
          transform="rotate(120 14 14)"
        />
      </g>
    </svg>
  );
}

export const EditorialColumnShowcase = React.forwardRef<
  HTMLElement,
  EditorialColumnShowcaseProps
>(function EditorialColumnShowcase(
  {
    brandName = 'Formera',
    taglineTop = 'Where Form',
    taglineBottom = 'Meets Quiet Craft',
    headlineTop = 'SCULPTING COMFORT',
    headlineBottom = 'WITH EVERY CURVE',
    ctaLabel = 'EXPLORE COLLECTION',
    scrollHintLabel = 'Scroll down to explore',
    sections = DEFAULT_SHOWCASE_SECTIONS,
    activeId: controlledActiveId,
    defaultActiveId = null,
    onActiveChange,
    showCustomCursor = true,
    glassEffect = true,
    rippleGlow = true,
    theme = 'auto',
    className,
    ...rest
  },
  forwardedRef
) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = React.useId();
  const scopeId = React.useMemo(() => rawId.replace(/:/g, ''), [rawId]);

  const [mounted, setMounted] = React.useState(false);
  const [uncontrolledActiveId, setUncontrolledActiveId] = React.useState<string | null>(
    defaultActiveId
  );
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const [leavingId, setLeavingId] = React.useState<string | null>(null);
  const [pointerVisible, setPointerVisible] = React.useState(false);
  const [cursorPressed, setCursorPressed] = React.useState(false);
  const [ripples, setRipples] = React.useState<RippleWave[]>([]);

  const stageRef = React.useRef<HTMLElement | null>(null);
  const leaveTimerRef = React.useRef<number | null>(null);
  const rippleCounterRef = React.useRef(0);

  // Zero-rerender pointer motion values for smooth custom cursor & specular rim spotlight
  const rawPointerX = useMotionValue(-200);
  const rawPointerY = useMotionValue(-200);
  const smoothX = useSpring(rawPointerX, { stiffness: 420, damping: 36, mass: 0.45 });
  const smoothY = useSpring(rawPointerY, { stiffness: 420, damping: 36, mass: 0.45 });

  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${smoothX}px ${smoothY}px, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.06) 42%, transparent 72%)`;

  const setMergedRef = React.useCallback(
    (node: HTMLElement | null) => {
      stageRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const activeId =
    controlledActiveId !== undefined ? controlledActiveId : uncontrolledActiveId;

  const updateActiveId = React.useCallback(
    (nextId: string | null) => {
      if (controlledActiveId === undefined) {
        setUncontrolledActiveId(nextId);
      }
      onActiveChange?.(nextId);
    },
    [controlledActiveId, onActiveChange]
  );

  React.useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  React.useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

  const safeSections = sections.length > 0 ? sections : DEFAULT_SHOWCASE_SECTIONS;
  const colCount = safeSections.length;
  const activeIndex = safeSections.findIndex((s) => s.id === activeId);
  const activeSection = activeIndex >= 0 ? safeSections[activeIndex] : null;
  const isExpanded = activeSection !== null;

  const spawnRipple = React.useCallback(
    (clientX?: number, clientY?: number) => {
      if (!rippleGlow || prefersReducedMotion || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const x = clientX !== undefined ? clientX - rect.left : rect.width * 0.5;
      const y = clientY !== undefined ? clientY - rect.top : rect.height * 0.5;
      const id = ++rippleCounterRef.current;
      setRipples((prev) => [...prev.slice(-3), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 920);
    },
    [rippleGlow, prefersReducedMotion]
  );

  const getNextSectionId = React.useCallback(
    (currentIdx: number) => safeSections[(currentIdx + 1) % colCount].id,
    [safeSections, colCount]
  );

  const handleColumnEnter = React.useCallback(
    (id: string) => {
      if (isExpanded) return;
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
      if (hoveredId && hoveredId !== id) {
        setLeavingId(hoveredId);
        leaveTimerRef.current = window.setTimeout(() => {
          setLeavingId(null);
        }, 620);
      }
      setHoveredId(id);
    },
    [isExpanded, hoveredId]
  );

  const handleGridLeave = React.useCallback(() => {
    if (isExpanded) return;
    if (hoveredId) {
      setLeavingId(hoveredId);
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
      leaveTimerRef.current = window.setTimeout(() => {
        setLeavingId(null);
      }, 620);
    }
    setHoveredId(null);
  }, [isExpanded, hoveredId]);

  const handleSelectSection = React.useCallback(
    (id: string, e?: React.MouseEvent) => {
      spawnRipple(e?.clientX, e?.clientY);
      updateActiveId(id);
      setHoveredId(id);
      setLeavingId(null);
    },
    [updateActiveId, spawnRipple]
  );

  const handleCollapse = React.useCallback(
    (e?: React.MouseEvent) => {
      if (e) spawnRipple(e.clientX, e.clientY);
      updateActiveId(null);
    },
    [updateActiveId, spawnRipple]
  );

  const handleExploreClick = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!activeSection) {
        handleSelectSection(safeSections[0].id, e);
      } else {
        handleSelectSection(getNextSectionId(activeIndex), e);
      }
    },
    [activeSection, activeIndex, safeSections, handleSelectSection, getNextSectionId]
  );

  const handleNextStory = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (activeIndex >= 0) {
        handleSelectSection(getNextSectionId(activeIndex), e);
      }
    },
    [activeIndex, handleSelectSection, getNextSectionId]
  );

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isExpanded) return;
      if (e.key === 'Escape') {
        updateActiveId(null);
      } else if (e.key === 'ArrowRight') {
        handleSelectSection(getNextSectionId(activeIndex));
      } else if (e.key === 'ArrowLeft') {
        const prevIdx = (activeIndex + colCount - 1) % colCount;
        handleSelectSection(safeSections[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isExpanded,
    activeIndex,
    colCount,
    safeSections,
    updateActiveId,
    handleSelectSection,
    getNextSectionId,
  ]);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse' || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      rawPointerX.set(e.clientX - rect.left);
      rawPointerY.set(e.clientY - rect.top);
      if (!pointerVisible) setPointerVisible(true);
    },
    [rawPointerX, rawPointerY, pointerVisible]
  );

  const handlePointerLeave = React.useCallback(() => {
    setPointerVisible(false);
    setCursorPressed(false);
    handleGridLeave();
  }, [handleGridLeave]);

  const getClipPath = (idx: number, id: string): string => {
    const colWidth = 100 / colCount;
    const leftPct = idx * colWidth;
    const rightPct = (colCount - 1 - idx) * colWidth;

    if (activeId === id) {
      return 'inset(0% 0% 0% 0%)';
    }
    if (activeId && activeId !== id) {
      return `inset(100% ${rightPct}% 0% ${leftPct}%)`;
    }
    if (hoveredId === id) {
      return `inset(0% ${rightPct}% 0% ${leftPct}%)`;
    }
    if (leavingId === id) {
      return `inset(0% ${rightPct}% 100% ${leftPct}%)`;
    }
    return `inset(100% ${rightPct}% 0% ${leftPct}%)`;
  };

  const themeSurfaceClasses =
    theme === 'dark'
      ? 'bg-zinc-950 text-zinc-50'
      : theme === 'light'
      ? 'bg-white text-zinc-950'
      : 'bg-white text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50';

  const dividerClasses =
    theme === 'dark'
      ? 'bg-zinc-800'
      : theme === 'light'
      ? 'bg-zinc-200'
      : 'bg-zinc-200 dark:bg-zinc-800';

  const pillIdleClasses =
    theme === 'dark'
      ? 'border-zinc-300/70 bg-zinc-900/40 text-zinc-50 hover:bg-zinc-50 hover:border-zinc-50 hover:text-zinc-950'
      : theme === 'light'
      ? 'border-zinc-900/70 bg-white/50 text-zinc-950 hover:bg-zinc-950 hover:border-zinc-950 hover:text-white'
      : 'border-zinc-900/70 bg-white/50 text-zinc-950 hover:bg-zinc-950 hover:border-zinc-950 hover:text-white dark:border-zinc-300/70 dark:bg-zinc-900/40 dark:text-zinc-50 dark:hover:bg-zinc-50 dark:hover:border-zinc-50 dark:hover:text-zinc-950';

  const titleIdleClasses =
    theme === 'dark'
      ? 'text-zinc-100'
      : theme === 'light'
      ? 'text-zinc-950'
      : 'text-zinc-950 dark:text-zinc-100';

  const cursorColorClasses =
    theme === 'dark'
      ? 'text-zinc-100'
      : theme === 'light'
      ? 'text-zinc-950'
      : 'text-zinc-950 dark:text-zinc-100';

  const dur = prefersReducedMotion ? '0.01ms' : undefined;

  return (
    <section
      ref={setMergedRef}
      data-scope={scopeId}
      className={cn(
        'relative w-full aspect-[648/407] overflow-hidden select-none',
        themeSurfaceClasses,
        showCustomCursor && 'md:cursor-none',
        className
      )}
      style={{
        containerType: 'inline-size',
        fontFamily:
          "'Jost', 'Plus Jakarta Sans', 'Futura', 'Century Gothic', -apple-system, sans-serif",
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={() => setCursorPressed(true)}
      onPointerUp={() => setCursorPressed(false)}
      aria-label={`${brandName} interactive architectural showcase`}
      {...rest}
    >
      {/* Full-bleed Clipped Photo Layers */}
      {safeSections.map((section, idx) => {
        const isActive = activeId === section.id;
        const isHovered = !isExpanded && hoveredId === section.id;
        return (
          <div
            key={section.id}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 overflow-hidden will-change-[clip-path]',
              isActive ? 'z-[3]' : isHovered ? 'z-[2]' : 'z-[1]'
            )}
            style={{
              clipPath: getClipPath(idx, section.id),
              transition: `clip-path ${dur ?? '720ms'} cubic-bezier(0.76, 0, 0.24, 1)`,
            }}
          >
            <img
              src={section.backgroundImage}
              alt=""
              className="block h-full w-full object-cover"
              style={{
                objectPosition: section.objectPosition ?? 'center center',
                transform: isActive ? 'scale(1)' : 'scale(1.03)',
                transition: `transform ${dur ?? '900ms'} cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            />
          </div>
        );
      })}

      {/* Editorial Legibility Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,16,14,0.22) 0%, rgba(16,16,14,0.06) 45%, rgba(16,16,14,0.46) 100%)',
          opacity: isExpanded ? 1 : 0,
          transition: `opacity ${dur ?? '550ms'} ease`,
        }}
      />

      {/* Pointer-Tracking Specular Rim Spotlight Layer */}
      {rippleGlow && !prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[6] mix-blend-soft-light"
          style={{
            background: spotlightBg,
            opacity: pointerVisible && (hoveredId !== null || isExpanded) ? 1 : 0,
            transition: 'opacity 320ms ease',
          }}
        />
      )}

      {/* Concentric Optical Ripple Glow Waves on Click */}
      {rippleGlow && !prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[19] overflow-hidden"
        >
          <AnimatePresence>
            {ripples.map((wave) => (
              <React.Fragment key={wave.id}>
                <motion.span
                  initial={{ opacity: 0.72, scale: 0.08 }}
                  animate={{ opacity: 0, scale: 2.35 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute rounded-full border border-white/80"
                  style={{
                    left: wave.x,
                    top: wave.y,
                    width: '22cqw',
                    height: '22cqw',
                    marginLeft: '-11cqw',
                    marginTop: '-11cqw',
                    boxShadow:
                      '0 0 24px rgba(255,255,255,0.45), inset 0 0 18px rgba(255,255,255,0.28)',
                  }}
                />
                <motion.span
                  initial={{ opacity: 0.45, scale: 0.05 }}
                  animate={{ opacity: 0, scale: 1.6 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.65, delay: 0.07, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute rounded-full border border-white/55"
                  style={{
                    left: wave.x,
                    top: wave.y,
                    width: '14cqw',
                    height: '14cqw',
                    marginLeft: '-7cqw',
                    marginTop: '-7cqw',
                  }}
                />
              </React.Fragment>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Vertical Grid Dividers + Active Column Rim Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[7]"
        style={{
          opacity: isExpanded ? 0 : 1,
          transition: `opacity ${dur ?? '420ms'} ease`,
        }}
      >
        {safeSections.slice(1).map((section, i) => (
          <div
            key={section.id}
            className={cn('absolute top-0 bottom-0 w-px', dividerClasses)}
            style={{ left: `${((i + 1) * 100) / colCount}%` }}
          />
        ))}

        {/* Crisp 1px Specular Glass Rim + One-Shot Sheen on Hovered Column */}
        {safeSections.map((section, idx) => {
          const isColHovered = !isExpanded && hoveredId === section.id;
          return (
            <div
              key={`rim-${section.id}`}
              className="absolute top-0 bottom-0 overflow-hidden"
              style={{
                left: `${(idx * 100) / colCount}%`,
                width: `${100 / colCount}%`,
                opacity: isColHovered ? 1 : 0,
                transition: `opacity ${dur ?? '320ms'} ease`,
              }}
            >
              {rippleGlow && (
                <div
                  className="absolute inset-0 border-x border-white/45"
                  style={{
                    boxShadow:
                      'inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(255,255,255,0.35)',
                  }}
                />
              )}
              {glassEffect && (
                <div
                  className="absolute inset-x-[7%] bottom-[3.6%] rounded-xl border border-white/30 bg-white/15 backdrop-blur-md"
                  style={{
                    height: '15.2%',
                    boxShadow:
                      'inset 0 1px 0 rgba(255,255,255,0.45), 0 8px 24px rgba(0,0,0,0.14)',
                  }}
                />
              )}
              {rippleGlow && !prefersReducedMotion && isColHovered && (
                <motion.div
                  key={`sheen-${section.id}`}
                  initial={{ y: '110%', opacity: 0.55 }}
                  animate={{ y: '-120%', opacity: 0 }}
                  transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-x-0 h-[38%]"
                  style={{
                    background:
                      'linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.26) 50%, transparent 100%)',
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* 4 Interactive Column Hit Areas */}
      {!isExpanded && (
        <div
          className="absolute inset-0 z-[10] grid"
          style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
          role="list"
        >
          {safeSections.map((section) => (
            <button
              key={section.id}
              type="button"
              onMouseEnter={() => handleColumnEnter(section.id)}
              onFocus={() => handleColumnEnter(section.id)}
              onClick={(e) => handleSelectSection(section.id, e)}
              aria-label={`${section.labelTop} ${section.labelBottom}`}
              className="relative h-full w-full cursor-inherit border-0 bg-transparent text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
            />
          ))}
        </div>
      )}

      {/* Expanded Backdrop Click-to-Collapse */}
      {isExpanded && (
        <button
          type="button"
          onClick={handleCollapse}
          aria-label="Return to column overview"
          className="absolute inset-0 z-[18] cursor-inherit border-0 bg-transparent p-0"
        />
      )}

      {/* Top Chrome Overlay */}
      <header
        className={cn(
          'pointer-events-none absolute inset-0 z-[20] transition-colors duration-500',
          isExpanded && 'text-white'
        )}
      >
        {/* Brand Lockup */}
        <button
          type="button"
          onClick={handleCollapse}
          aria-label={`${brandName} overview`}
          className="pointer-events-auto absolute inline-flex cursor-inherit items-center border-0 bg-transparent p-0 text-current"
          style={{
            left: '2.78%',
            top: '4.18%',
            gap: '0.72cqw',
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(6px)',
            transition: `opacity ${dur ?? '600ms'} ease 80ms, transform ${
              dur ?? '600ms'
            } cubic-bezier(0.22, 1, 0.36, 1) 80ms`,
          }}
        >
          <FormeraLogoMark
            className="shrink-0"
            style={{ width: '2.15cqw', height: '1.85cqw' }}
          />
          <span
            style={{
              fontSize: '1.46cqw',
              fontWeight: 400,
              letterSpacing: '-0.005em',
              lineHeight: 1,
            }}
          >
            {brandName}
          </span>
        </button>

        {/* Tagline (Col 2) */}
        <p
          className="absolute m-0"
          style={{
            left: '27.01%',
            top: '4.18%',
            fontSize: '1.32cqw',
            fontWeight: 400,
            lineHeight: 1.28,
            letterSpacing: '-0.005em',
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(6px)',
            transition: `opacity ${dur ?? '600ms'} ease 140ms, transform ${
              dur ?? '600ms'
            } cubic-bezier(0.22, 1, 0.36, 1) 140ms`,
          }}
        >
          {taglineTop}
          <br />
          {taglineBottom}
        </p>

        {/* Hero Headline (Col 3-4) */}
        <div
          className="absolute"
          style={{ left: '52.78%', top: '5.41%', width: '44%' }}
        >
          <h2
            className="m-0 uppercase"
            style={{
              fontSize: '3.92cqw',
              fontWeight: 400,
              lineHeight: 1.15,
              letterSpacing: '0.015em',
            }}
          >
            <span className="block overflow-hidden">
              <span
                className="block"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateY(0)' : 'translateY(24%)',
                  transition: `opacity ${dur ?? '700ms'} ease 120ms, transform ${
                    dur ?? '750ms'
                  } cubic-bezier(0.22, 1, 0.36, 1) 120ms`,
                }}
              >
                {headlineTop}
              </span>
            </span>
            <span className="block overflow-hidden">
              <span
                className="block"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateY(0)' : 'translateY(24%)',
                  transition: `opacity ${dur ?? '700ms'} ease 240ms, transform ${
                    dur ?? '750ms'
                  } cubic-bezier(0.22, 1, 0.36, 1) 240ms`,
                }}
              >
                {headlineBottom}
              </span>
            </span>
          </h2>
        </div>

        {/* Pill CTA Button with Glass Refraction & Specular Rim */}
        <button
          type="button"
          onClick={handleExploreClick}
          className={cn(
            'pointer-events-auto absolute inline-flex cursor-inherit items-center justify-center whitespace-nowrap rounded-full border uppercase transition-colors duration-300',
            glassEffect && 'backdrop-blur-md',
            isExpanded
              ? glassEffect
                ? 'border-white/55 bg-white/88 text-zinc-950 shadow-[0_6px_22px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-white'
                : 'border-white bg-white text-zinc-950 hover:border-zinc-200 hover:bg-zinc-200'
              : pillIdleClasses
          )}
          style={{
            left: '52.62%',
            top: '23.59%',
            height: '2.95cqw',
            minWidth: '14.55cqw',
            padding: '0 1.45cqw',
            fontSize: '0.98cqw',
            fontWeight: 400,
            letterSpacing: '0.035em',
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'scaleX(1)' : 'scaleX(0.45)',
            transformOrigin: 'left center',
            transition: `background-color 350ms ease, border-color 350ms ease, color 350ms ease, opacity ${
              dur ?? '550ms'
            } ease 320ms, transform ${dur ?? '650ms'} cubic-bezier(0.22, 1, 0.36, 1) 320ms`,
          }}
        >
          {ctaLabel}
        </button>
      </header>

      {/* Idle 4-Column Bottom Titles */}
      <div
        className="pointer-events-none absolute inset-0 z-[15]"
        aria-hidden={isExpanded}
      >
        {safeSections.map((section, idx) => {
          const isColHovered = !isExpanded && hoveredId === section.id;
          return (
            <div
              key={section.id}
              className={cn(
                'absolute uppercase transition-colors duration-300',
                isColHovered && glassEffect ? 'text-white drop-shadow-sm' : titleIdleClasses
              )}
              style={{
                left: `${(idx * 100) / colCount + 2.78}%`,
                bottom: '6.14%',
                fontSize: '2.68cqw',
                fontWeight: 400,
                lineHeight: 1.18,
                letterSpacing: '0.012em',
                opacity: mounted && !isExpanded ? 1 : 0,
                transform: mounted && !isExpanded ? 'translateY(0)' : 'translateY(14px)',
                transition: `opacity ${dur ?? '500ms'} ease ${
                  isExpanded ? 0 : 180 + idx * 70
                }ms, transform ${dur ?? '620ms'} cubic-bezier(0.22, 1, 0.36, 1) ${
                  isExpanded ? 0 : 180 + idx * 70
                }ms, color 300ms ease`,
              }}
            >
              <div>{section.labelTop}</div>
              <div>{section.labelBottom}</div>
            </div>
          );
        })}
      </div>

      {/* Expanded Active Title (Bottom-Left) */}
      <div
        aria-live="polite"
        className="pointer-events-none absolute z-[22] uppercase text-white"
        style={{
          left: '2.78%',
          bottom: '6.14%',
          fontSize: '3.02cqw',
          fontWeight: 400,
          lineHeight: 1.15,
          letterSpacing: '0.012em',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(16px)',
          transition: `opacity ${dur ?? '550ms'} ease 160ms, transform ${
            dur ?? '650ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 160ms`,
        }}
      >
        {activeSection && (
          <>
            <div>{activeSection.labelTop}</div>
            <div>{activeSection.labelBottom}</div>
          </>
        )}
      </div>

      {/* Expanded Carousel Glass Switcher Dots (Col 2 Bottom) */}
      <div
        role="tablist"
        aria-label="Story carousel"
        className={cn(
          'absolute z-[25] inline-flex items-center rounded-full',
          glassEffect &&
            'border border-white/25 bg-zinc-950/25 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]',
          isExpanded ? 'pointer-events-auto' : 'pointer-events-none'
        )}
        style={{
          left: '27.01%',
          bottom: '6.4%',
          padding: '0.55cqw 0.85cqw',
          gap: '0.55cqw',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(10px)',
          transition: `opacity ${dur ?? '500ms'} ease 220ms, transform ${
            dur ?? '600ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 220ms`,
        }}
      >
        {safeSections.map((section, idx) => {
          const selected = activeId === section.id;
          return (
            <button
              key={`dot-${section.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={`View ${section.labelTop} ${section.labelBottom}`}
              tabIndex={isExpanded ? 0 : -1}
              onClick={(e) => {
                e.stopPropagation();
                handleSelectSection(section.id, e);
              }}
              className={cn(
                'cursor-inherit rounded-full border-0 transition-[width,background-color,box-shadow] duration-300',
                selected
                  ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.75)]'
                  : 'bg-white/40 hover:bg-white/75'
              )}
              style={{
                width: selected ? '2.1cqw' : '0.62cqw',
                height: '0.62cqw',
                padding: 0,
              }}
            >
              <span className="sr-only tabular-nums">{idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Expanded Narrative Description with Frosted Glass Card (Col 3 Bottom) */}
      <div
        className={cn(
          'pointer-events-none absolute z-[22]',
          glassEffect &&
            'rounded-2xl border border-white/22 bg-zinc-950/28 backdrop-blur-xl shadow-[0_14px_36px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.28)]'
        )}
        style={{
          left: '51.4%',
          bottom: '5.2%',
          width: '26.2%',
          padding: glassEffect ? '1.35cqw 1.5cqw' : '0',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(14px)',
          transition: `opacity ${dur ?? '550ms'} ease 220ms, transform ${
            dur ?? '650ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 220ms`,
        }}
      >
        <p
          className="m-0 text-white/95"
          style={{
            fontSize: '1.2cqw',
            fontWeight: 300,
            lineHeight: 1.46,
            letterSpacing: '0.005em',
          }}
        >
          {activeSection ? activeSection.description : ''}
        </p>
      </div>

      {/* Expanded Circular Preview Bubble with Glass Halo Ring & Specular Rim */}
      <button
        type="button"
        onClick={handleNextStory}
        tabIndex={isExpanded ? 0 : -1}
        aria-label={
          activeSection
            ? `Next story: ${
                safeSections[(activeIndex + 1) % colCount].labelTop
              } ${safeSections[(activeIndex + 1) % colCount].labelBottom}`
            : 'Next story'
        }
        className={cn(
          'group absolute z-[25] cursor-inherit rounded-full border-0 bg-transparent p-0',
          isExpanded ? 'pointer-events-auto' : 'pointer-events-none'
        )}
        style={{
          left: '69.2%',
          top: '38.6%',
          width: '18.4cqw',
          height: '18.4cqw',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'scale(1)' : 'scale(0.76)',
          transition: `opacity ${dur ?? '520ms'} ease 180ms, transform ${
            dur ?? '680ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 180ms`,
        }}
      >
        <div
          className={cn(
            'h-full w-full rounded-full transition-shadow duration-500',
            glassEffect &&
              'border border-white/40 bg-white/14 p-[0.65cqw] backdrop-blur-md shadow-[0_16px_40px_rgba(0,0,0,0.26),inset_0_1px_1px_rgba(255,255,255,0.65)]',
            rippleGlow &&
              'group-hover:shadow-[0_0_28px_rgba(255,255,255,0.38),0_18px_42px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.8)]'
          )}
        >
          <div className="h-full w-full overflow-hidden rounded-full bg-zinc-100">
            {activeSection && (
              <img
                src={activeSection.thumbnailImage}
                alt={`${activeSection.labelTop} ${activeSection.labelBottom} detail preview`}
                className="block h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            )}
          </div>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            'absolute right-[1%] bottom-[2%] flex items-center justify-center rounded-full text-zinc-950 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:scale-105',
            glassEffect
              ? 'border border-white/75 bg-white/88 backdrop-blur-md shadow-[0_6px_18px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]'
              : 'bg-white shadow-md'
          )}
          style={{ width: '4.35cqw', height: '4.35cqw' }}
        >
          <DiagonalArrowIcon style={{ width: '1.55cqw', height: '1.55cqw' }} />
        </span>
      </button>

      {/* Expanded Scroll Hint Glass Capsule (Bottom-Right) */}
      <button
        type="button"
        onClick={handleNextStory}
        tabIndex={isExpanded ? 0 : -1}
        className={cn(
          'group absolute z-[25] inline-flex cursor-inherit items-center text-white/95 transition-colors duration-300',
          glassEffect
            ? 'rounded-full border border-white/28 bg-zinc-950/24 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:border-white/50 hover:bg-zinc-950/38'
            : 'border-0 bg-transparent p-0',
          isExpanded ? 'pointer-events-auto' : 'pointer-events-none'
        )}
        style={{
          right: '2.78%',
          bottom: '5.8%',
          padding: glassEffect ? '0.62cqw 1.15cqw' : '0',
          gap: '0.45cqw',
          fontSize: '1.18cqw',
          fontWeight: 400,
          letterSpacing: '0.005em',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(10px)',
          transition: `opacity ${dur ?? '500ms'} ease 260ms, transform ${
            dur ?? '600ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 260ms, background-color 250ms ease, border-color 250ms ease`,
        }}
      >
        <span>{scrollHintLabel}</span>
        <DiagonalArrowIcon
          className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
          style={{ width: '1.05cqw', height: '1.05cqw' }}
        />
      </button>

      {/* Custom Geometric Asterisk Cursor */}
      {showCustomCursor && (
        <motion.div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-0 left-0 z-[50] hidden will-change-transform md:block',
            isExpanded ? 'text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]' : cursorColorClasses
          )}
          style={{
            x: smoothX,
            y: smoothY,
            width: '2.95cqw',
            height: '2.95cqw',
            marginLeft: '-1.475cqw',
            marginTop: '-1.475cqw',
            opacity: pointerVisible ? 1 : 0,
            transition: 'opacity 180ms ease',
          }}
        >
          <div
            className="h-full w-full"
            style={{
              transform: cursorPressed
                ? 'scale(0.84) rotate(60deg)'
                : hoveredId || isExpanded
                ? 'scale(1.04) rotate(30deg)'
                : 'scale(1) rotate(0deg)',
              transition: `transform ${dur ?? '280ms'} cubic-bezier(0.22, 1, 0.36, 1)`,
            }}
          >
            <AsteriskCursorSvg className="h-full w-full" />
          </div>
        </motion.div>
      )}
    </section>
  );
});

export const component = EditorialColumnShowcase;
export const Component = EditorialColumnShowcase;
export default EditorialColumnShowcase;
