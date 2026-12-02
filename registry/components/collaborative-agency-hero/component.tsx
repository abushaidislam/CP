"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Grid2X2, Link2, PenLine, Plus } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type CollaborativeHeroTheme = "auto" | "light" | "dark";
export type CollaborativeHeroStage = 0 | 1 | 2 | 3;

export interface CollaborativeHeroService {
  id: string;
  label: string;
  stageIndex: CollaborativeHeroStage;
  href?: string;
}

export interface CollaborativeHeroCollaborator {
  name: string;
  color: string;
}

export interface CollaborativeAgencyHeroProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Color theme mode ("auto" follows Tailwind dark mode, "light"/"dark" force isolated tokens) */
  theme?: CollaborativeHeroTheme;
  /** Whether the 4-stage collaborative headline choreography loops automatically */
  autoPlay?: boolean;
  /** Playback speed multiplier for the choreography (0.4 = slower, 1 = reference 10s loop, 2.5 = faster) */
  cycleSpeed?: number;
  /** Studio wordmark shown in the top-left corner */
  brandName?: string;
  /** Short 2-line studio tagline beneath the wordmark */
  brandTagline?: string;
  /** Primary CTA button label in the top-right corner */
  ctaLabel?: string;
  /** Navigation menu items revealed when clicking the center Menu pill */
  menuItems?: Array<{ label: string; href?: string }>;
  /** Bottom service links mapped to the hero's collaborative stages */
  services?: CollaborativeHeroService[];
  /** Three collaborators whose cursors annotate the headline */
  collaborators?: [
    CollaborativeHeroCollaborator,
    CollaborativeHeroCollaborator,
    CollaborativeHeroCollaborator,
  ];
  /** Initial stage index (0: design, 1: development, 2: branding, 3: collaboration) */
  initialStage?: CollaborativeHeroStage;
  /** Optional callback fired when the CTA button is clicked */
  onCtaClick?: () => void;
  /** Optional callback fired when a bottom service link is clicked */
  onServiceClick?: (service: CollaborativeHeroService) => void;
}

const DEFAULT_SERVICES: CollaborativeHeroService[] = [
  { id: "ui-ux", label: "UI/UX Design", stageIndex: 0 },
  { id: "dev", label: "Development", stageIndex: 1 },
  { id: "branding", label: "Branding", stageIndex: 2 },
];

const DEFAULT_MENU_ITEMS = [
  { label: "Selected Work", href: "#work" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Our Studio", href: "#studio" },
  { label: "Contact", href: "#contact" },
];

const DEFAULT_COLLABORATORS: [
  CollaborativeHeroCollaborator,
  CollaborativeHeroCollaborator,
  CollaborativeHeroCollaborator,
] = [
  { name: "Marcus", color: "#5856D6" },
  { name: "Elena", color: "#E14B72" },
  { name: "Devon", color: "#E59B2C" },
];

const COLOR_SWATCHES = [
  "#E4E4E7",
  "#C4B5FD",
  "#9B6BF2",
  "#7C3AED",
  "#4F46E5",
] as const;

// Horizontal offsets (px) from the center of the 148px Color Styles popover to each swatch center
const SWATCH_CENTER_OFFSETS: Record<string, number> = {
  "#E4E4E7": -54,
  "#C4B5FD": -27,
  "#9B6BF2": 0,
  "#7C3AED": 27,
  "#4F46E5": 54,
};

const BRANDING_OVAL_PATH =
  "M 118 10 C 176 4, 244 12, 250 40 C 256 66, 202 82, 128 82 C 54 82, 8 68, 8 44 C 8 22, 54 11, 134 12";

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
const EASE_SMOOTH = [0.22, 1, 0.36, 1] as const;

/**
 * Multiplayer cursor whose pointer tip is anchored at exact (0, 0)
 * so any parent left/top coordinate places the tip directly on the target.
 */
function CursorBadge({
  name,
  color,
  align = "left",
  className,
}: {
  name: string;
  color: string;
  align?: "left" | "right";
  className?: string;
}) {
  if (align === "right") {
    return (
      <div
        className={cn(
          "pointer-events-none select-none relative h-0 w-0",
          className
        )}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          aria-hidden="true"
          className="absolute right-0 top-0 -scale-x-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
        >
          <path
            d="M0.8 0.8L12.4 5.4L7.1 7.3L5.2 12.6L0.8 0.8Z"
            fill={color}
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
        <span
          style={{ backgroundColor: color }}
          className="absolute right-2 top-3 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
        >
          {name}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "pointer-events-none select-none relative h-0 w-0",
        className
      )}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
        className="absolute left-0 top-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
      >
        <path
          d="M0.8 0.8L12.4 5.4L7.1 7.3L5.2 12.6L0.8 0.8Z"
          fill={color}
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{ backgroundColor: color }}
        className="absolute left-2 top-3 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
      >
        {name}
      </span>
    </div>
  );
}

/**
 * Synchronized SVG marker oval + path-locked collaborator cursor.
 * Uses getTotalLength() + getPointAtLength() via requestAnimationFrame so the
 * cursor tip stays locked to the exact leading edge of the yellow stroke at any size.
 */
function BrandingMarkerOverlay({
  active,
  speed,
  reducedMotion,
  collaborator,
}: {
  active: boolean;
  speed: number;
  reducedMotion: boolean;
  collaborator: CollaborativeHeroCollaborator;
}) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const pathEl = pathRef.current;
    const cursorEl = cursorRef.current;
    if (!pathEl || !cursorEl) return;

    const totalLength = pathEl.getTotalLength();
    pathEl.style.strokeDasharray = `${totalLength}`;

    const placeCursorAt = (progress: number) => {
      const clamped = Math.min(1, Math.max(0, progress));
      pathEl.style.strokeDashoffset = `${totalLength * (1 - clamped)}`;
      const pt = pathEl.getPointAtLength(clamped * totalLength);
      cursorEl.style.left = `${(pt.x / 260) * 100}%`;
      cursorEl.style.top = `${(pt.y / 88) * 100}%`;
    };

    if (reducedMotion) {
      placeCursorAt(1);
      return;
    }

    if (!active) {
      placeCursorAt(0);
      return;
    }

    const durationMs = 880 / speed;
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      placeCursorAt(eased);
      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [active, speed, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-[10%] -inset-y-[16%] z-20 h-[132%] w-[120%]"
    >
      <svg
        viewBox="0 0 260 88"
        fill="none"
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
      >
        <path
          ref={pathRef}
          d={BRANDING_OVAL_PATH}
          stroke="#ECC93B"
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.95}
        />
      </svg>

      <div
        ref={cursorRef}
        style={{ left: "45.4%", top: "11.4%" }}
        className="pointer-events-none absolute z-30"
      >
        <CursorBadge name={collaborator.name} color={collaborator.color} />
      </div>
    </div>
  );
}

function InlineShowcasePill({ uid }: { uid: string }) {
  return (
    <span
      aria-hidden="true"
      className="relative mx-[0.14em] -mt-[0.12em] inline-flex h-[0.76em] w-[1.48em] align-middle overflow-hidden rounded-[0.18em] border border-[var(--hero-border)] bg-zinc-950 shadow-[0_4px_14px_rgba(0,0,0,0.14)]"
    >
      <svg
        viewBox="0 0 120 62"
        className="h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id={`${uid}-bg`}
            x1="0"
            y1="0"
            x2="120"
            y2="62"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#18181B" />
            <stop offset="1" stopColor="#09090B" />
          </linearGradient>
          <linearGradient
            id={`${uid}-accent`}
            x1="0"
            y1="0"
            x2="48"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#818CF8" />
            <stop offset="1" stopColor="#C084FC" />
          </linearGradient>
        </defs>
        <rect width="120" height="62" fill={`url(#${uid}-bg)`} />
        <g transform="rotate(-14 60 31)">
          <rect x="-4" y="10" width="40" height="46" rx="5" fill="#F4F4F5" />
          <rect x="2" y="16" width="22" height="4" rx="2" fill="#18181B" />
          <rect
            x="2"
            y="23"
            width="28"
            height="14"
            rx="3"
            fill="#E35335"
            fillOpacity="0.88"
          />
          <rect x="2" y="41" width="18" height="3" rx="1.5" fill="#A1A1AA" />

          <rect
            x="40"
            y="2"
            width="44"
            height="54"
            rx="6"
            fill="#27272A"
            stroke="#52525B"
            strokeWidth="1"
          />
          <rect
            x="46"
            y="9"
            width="32"
            height="18"
            rx="3.5"
            fill={`url(#${uid}-accent)`}
          />
          <circle cx="53" cy="36" r="4" fill="#38BDF8" />
          <rect x="61" y="33" width="16" height="3" rx="1.5" fill="#E4E4E7" />
          <rect x="61" y="38" width="11" height="2.5" rx="1.25" fill="#71717A" />
          <rect x="46" y="45" width="32" height="5" rx="2.5" fill="#3F3F46" />

          <rect x="88" y="8" width="36" height="48" rx="5" fill="#FAFAFA" />
          <rect
            x="94"
            y="15"
            width="24"
            height="16"
            rx="3"
            fill="#4353FF"
            fillOpacity="0.9"
          />
          <rect x="94" y="35" width="20" height="3" rx="1.5" fill="#18181B" />
          <rect x="94" y="41" width="14" height="3" rx="1.5" fill="#A1A1AA" />
        </g>
      </svg>
    </span>
  );
}

export const CollaborativeAgencyHero = React.forwardRef<
  HTMLElement,
  CollaborativeAgencyHeroProps
>(function CollaborativeAgencyHero(
  {
    theme = "auto",
    autoPlay = true,
    cycleSpeed = 1,
    brandName = "kora.",
    brandTagline = "A focused collaboration between three builders.",
    ctaLabel = "Get in touch",
    menuItems = DEFAULT_MENU_ITEMS,
    services = DEFAULT_SERVICES,
    collaborators = DEFAULT_COLLABORATORS,
    initialStage = 0,
    onCtaClick,
    onServiceClick,
    className,
    style,
    ...rest
  },
  ref
) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const prefersReducedMotion = Boolean(useReducedMotion());

  const safeSpeed = Number.isFinite(cycleSpeed)
    ? Math.min(2.5, Math.max(0.4, cycleSpeed))
    : 1;

  const [stage, setStage] = useState<CollaborativeHeroStage>(initialStage);
  const [subStep, setSubStep] = useState<number>(0);
  const [selectedSwatch, setSelectedSwatch] = useState<string>("#9B6BF2");
  const [menuOpen, setMenuOpen] = useState(false);
  const [ctaPing, setCtaPing] = useState(false);

  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setStage(initialStage);
    setSubStep(0);
  }, [initialStage]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const handlePointer = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    window.addEventListener("mousedown", handlePointer);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("mousedown", handlePointer);
    };
  }, [menuOpen]);

  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const scale = (ms: number) => Math.round(ms / safeSpeed);

    if (prefersReducedMotion) {
      setSubStep(3);
      if (!autoPlay) return;
      const nextId = window.setTimeout(() => {
        setStage((prev) => ((prev + 1) % 4) as CollaborativeHeroStage);
      }, scale(2600));
      timersRef.current.push(nextId);
      return () => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
      };
    }

    setSubStep(0);

    if (stage === 0) {
      setSelectedSwatch("#9B6BF2");
      timersRef.current.push(
        window.setTimeout(() => setSubStep(1), scale(550)),
        window.setTimeout(() => setSubStep(2), scale(1450)),
        window.setTimeout(() => setSubStep(3), scale(2500))
      );
      if (autoPlay) {
        timersRef.current.push(
          window.setTimeout(() => setStage(1), scale(3700))
        );
      }
    } else if (stage === 1) {
      timersRef.current.push(
        window.setTimeout(() => setSubStep(1), scale(550)),
        window.setTimeout(() => setSubStep(2), scale(1150)),
        window.setTimeout(() => setSubStep(3), scale(1750))
      );
      if (autoPlay) {
        timersRef.current.push(
          window.setTimeout(() => setStage(2), scale(2550))
        );
      }
    } else if (stage === 2) {
      timersRef.current.push(
        window.setTimeout(() => setSubStep(1), scale(350))
      );
      if (autoPlay) {
        timersRef.current.push(
          window.setTimeout(() => setStage(3), scale(2050))
        );
      }
    } else {
      timersRef.current.push(
        window.setTimeout(() => setSubStep(1), scale(180))
      );
      if (autoPlay) {
        timersRef.current.push(
          window.setTimeout(() => setStage(0), scale(2200))
        );
      }
    }

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, [stage, autoPlay, safeSpeed, prefersReducedMotion]);

  const handleServiceSelect = (service: CollaborativeHeroService) => {
    setStage(service.stageIndex);
    onServiceClick?.(service);
  };

  const handleCtaPress = () => {
    setCtaPing(true);
    onCtaClick?.();
    window.setTimeout(() => setCtaPing(false), 1200);
  };

  const themeClass =
    theme === "light"
      ? "[--hero-bg:#FFFFFF] [--hero-border:#E4E4E7] [--hero-ink:#111113] [--hero-mid:#71717A] [--hero-muted:#A1A1AA] [--hero-pill-bg:#111113] [--hero-pill-fg:#FFFFFF] [--hero-pill-badge:rgba(255,255,255,0.16)] [--hero-menu-bg:#FFFFFF] [--hero-menu-hover:#F4F4F5]"
      : theme === "dark"
        ? "[--hero-bg:#09090B] [--hero-border:#27272A] [--hero-ink:#FAFAFA] [--hero-mid:#A1A1AA] [--hero-muted:#52525B] [--hero-pill-bg:#FAFAFA] [--hero-pill-fg:#09090B] [--hero-pill-badge:rgba(9,9,11,0.12)] [--hero-menu-bg:#18181B] [--hero-menu-hover:#27272A]"
        : "[--hero-bg:#FFFFFF] [--hero-border:#E4E4E7] [--hero-ink:#111113] [--hero-mid:#71717A] [--hero-muted:#A1A1AA] [--hero-pill-bg:#111113] [--hero-pill-fg:#FFFFFF] [--hero-pill-badge:rgba(255,255,255,0.16)] [--hero-menu-bg:#FFFFFF] [--hero-menu-hover:#F4F4F5] dark:[--hero-bg:#09090B] dark:[--hero-border:#27272A] dark:[--hero-ink:#FAFAFA] dark:[--hero-mid:#A1A1AA] dark:[--hero-muted:#52525B] dark:[--hero-pill-bg:#FAFAFA] dark:[--hero-pill-fg:#09090B] dark:[--hero-pill-badge:rgba(9,9,11,0.12)] dark:[--hero-menu-bg:#18181B] dark:[--hero-menu-hover:#27272A]";

  const [collabOne, collabTwo, collabThree] = collaborators;
  const activeSwatchOffset = SWATCH_CENTER_OFFSETS[selectedSwatch] ?? 0;

  return (
    <section
      ref={ref}
      aria-label="Collaborative agency hero"
      style={style}
      className={cn(
        themeClass,
        "relative flex min-h-[540px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-[var(--hero-border)] bg-[var(--hero-bg)] px-6 py-7 font-sans text-[var(--hero-ink)] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.16)] sm:min-h-[600px] sm:px-10 sm:py-8 md:px-12",
        className
      )}
      {...rest}
    >
      {/* Top Navigation Bar */}
      <header className="relative z-20 flex items-start justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-xl font-bold leading-none tracking-[-0.04em] text-[var(--hero-ink)] sm:text-[22px]">
            {brandName}
          </span>
          <p className="mt-2 max-w-[158px] text-[10.5px] leading-[1.35] text-[var(--hero-muted)]">
            {brandTagline}
          </p>
        </div>

        <div
          ref={menuContainerRef}
          className="relative flex flex-col items-center"
        >
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls={`${uid}-menu`}
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex items-center gap-2.5 rounded-full bg-[var(--hero-pill-bg)] py-1.5 pl-3.5 pr-2 text-xs font-medium text-[var(--hero-pill-fg)] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5856D6] focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-current opacity-80"
            />
            <span>Menu</span>
            <span
              aria-hidden="true"
              className="flex h-5 w-5 flex-col items-center justify-center gap-[3px] rounded-full"
              style={{ backgroundColor: "var(--hero-pill-badge)" }}
            >
              <span className="block h-[1.5px] w-2.5 rounded-full bg-current" />
              <span className="block h-[1.5px] w-2.5 rounded-full bg-current" />
            </span>
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                id={`${uid}-menu`}
                aria-label="Primary navigation"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -6, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -4, scale: 0.97 }
                }
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="absolute top-11 z-30 w-44 rounded-xl border border-[var(--hero-border)] bg-[var(--hero-menu-bg)] p-1.5 shadow-xl"
              >
                {menuItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href ?? "#"}
                    onClick={(e) => {
                      if (!item.href || item.href.startsWith("#")) {
                        e.preventDefault();
                      }
                      setMenuOpen(false);
                    }}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-[var(--hero-ink)] hover:bg-[var(--hero-menu-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5856D6]"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--hero-muted)]" />
                  </a>
                ))}
              </motion.nav>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={handleCtaPress}
          className="rounded-md bg-[#DF532E] px-3.5 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#CA4724] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF532E] focus-visible:ring-offset-2 sm:px-4"
        >
          {ctaPing ? "Let's talk ↗" : ctaLabel}
        </button>
      </header>

      {/* Center Hero Monumental Headline + Live Collaborative Tool Stage */}
      <div className="relative z-10 mx-auto my-10 flex w-full max-w-[820px] flex-col items-center justify-center text-center sm:my-12">
        <h1 className="select-none text-[clamp(2rem,5.4vw,4.15rem)] font-medium leading-[1.12] tracking-[-0.036em]">
          {/* Line 1 */}
          <span className="block">
            <span className="text-[var(--hero-muted)]">A </span>
            <span className="text-[var(--hero-mid)]">great </span>
            <span className="text-[var(--hero-ink)]">business</span>
          </span>

          {/* Line 2 */}
          <span className="block">
            <span className="text-[var(--hero-mid)]">is </span>
            <span className="text-[var(--hero-ink)]">the</span>
            <InlineShowcasePill uid={uid} />
            <span className="text-[var(--hero-ink)]">result </span>
            <span className="text-[var(--hero-mid)]">of </span>
            <span className="text-[var(--hero-muted)]">a</span>
          </span>

          {/* Line 3: "great" + Dynamic Collaborative Word */}
          <span className="mt-0.5 inline-flex flex-wrap items-center justify-center gap-x-[0.22em]">
            <span className="text-[var(--hero-ink)]">great</span>

            <span
              role="button"
              tabIndex={0}
              aria-label="Advance collaborative discipline showcase"
              onClick={() =>
                setStage((prev) => ((prev + 1) % 4) as CollaborativeHeroStage)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setStage((prev) => ((prev + 1) % 4) as CollaborativeHeroStage);
                }
              }}
              className="relative inline-flex cursor-pointer items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5856D6] focus-visible:ring-offset-4"
            >
              <AnimatePresence mode="wait">
                {/* STAGE 0: DESIGN (Figma selection box -> rounded pill -> Color styles popover -> purple fill) */}
                {stage === 0 && (
                  <motion.span
                    key="stage-design"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6 }
                    }
                    transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                    className="relative inline-flex items-center"
                  >
                    <motion.span
                      animate={{
                        backgroundColor:
                          subStep === 0
                            ? "rgba(28, 28, 31, 0)"
                            : subStep < 3
                              ? "#1C1C1F"
                              : selectedSwatch,
                        borderRadius: subStep >= 2 ? "0.22em" : "0.04em",
                        paddingLeft: subStep >= 1 ? "0.2em" : "0em",
                        paddingRight: subStep >= 1 ? "0.2em" : "0em",
                      }}
                      transition={{ duration: 0.34, ease: EASE_SMOOTH }}
                      className={cn(
                        "relative inline-block py-[0.04em] leading-[1.08]",
                        subStep === 0 ? "text-[var(--hero-ink)]" : "text-white"
                      )}
                    >
                      design

                      {/* Figma Selection Bounding Box + 4 Corner Handles */}
                      <AnimatePresence>
                        {subStep === 1 && (
                          <motion.span
                            aria-hidden="true"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18 }}
                            className="pointer-events-none absolute -inset-[2px] border-[1.5px] border-[#5856D6]"
                          >
                            <span className="absolute -left-[4px] -top-[4px] h-[7px] w-[7px] border-[1.5px] border-[#5856D6] bg-white" />
                            <span className="absolute -right-[4px] -top-[4px] h-[7px] w-[7px] border-[1.5px] border-[#5856D6] bg-white" />
                            <span className="absolute -bottom-[4px] -left-[4px] h-[7px] w-[7px] border-[1.5px] border-[#5856D6] bg-white" />
                            <span className="absolute -bottom-[4px] -right-[4px] h-[7px] w-[7px] border-[1.5px] border-[#5856D6] bg-white" />
                            <span className="absolute left-[7px] top-[7px] h-[4px] w-[4px] rounded-full bg-[#5856D6]/80" />
                            <span className="absolute right-[7px] top-[7px] h-[4px] w-[4px] rounded-full bg-[#5856D6]/80" />
                            <span className="absolute bottom-[7px] left-[7px] h-[4px] w-[4px] rounded-full bg-[#5856D6]/80" />
                            <span className="absolute bottom-[7px] right-[7px] h-[4px] w-[4px] rounded-full bg-[#5856D6]/80" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.span>

                    {/* Floating "Color styles" Popover (148px wide, anchored 10px below word) */}
                    <AnimatePresence>
                      {subStep >= 2 && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute left-1/2 top-[calc(100%+10px)] z-20 -translate-x-1/2"
                        >
                          <motion.div
                            initial={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: -6, scale: 0.92 }
                            }
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: -4, scale: 0.94 }
                            }
                            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                            className="w-[148px] rounded-lg border border-white/10 bg-[#232327] p-2.5 text-left shadow-[0_14px_32px_rgba(0,0,0,0.34)]"
                          >
                            <div className="mb-2 flex items-center justify-between text-[9px] font-medium leading-none tracking-normal text-zinc-400">
                              <span>Color styles</span>
                              <span className="inline-flex items-center gap-1.5 text-zinc-400">
                                <Grid2X2 className="h-2.5 w-2.5" />
                                <Plus className="h-2.5 w-2.5" />
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              {COLOR_SWATCHES.map((swatch) => {
                                const isSelected =
                                  subStep >= 3 && selectedSwatch === swatch;
                                return (
                                  <button
                                    key={swatch}
                                    type="button"
                                    aria-label={`Apply color ${swatch}`}
                                    onClick={() => setSelectedSwatch(swatch)}
                                    style={{ backgroundColor: swatch }}
                                    className={cn(
                                      "h-4 w-4 rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                                      isSelected &&
                                        "ring-2 ring-white ring-offset-2 ring-offset-[#232327]"
                                    )}
                                  />
                                );
                              })}
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>

                    {/* Collaborator 1 Cursor (Marcus) — percentage + target-locked positioning */}
                    <motion.div
                      className="pointer-events-none absolute z-30"
                      initial={{ left: "46%", top: "calc(100% + 26px)", opacity: 0 }}
                      animate={
                        subStep === 0
                          ? { left: "48%", top: "calc(100% + 14px)", opacity: 1 }
                          : subStep === 1
                            ? { left: "calc(100% + 4px)", top: "18%", opacity: 1 }
                            : subStep === 2
                              ? { left: "calc(50% + 28px)", top: "calc(100% + 42px)", opacity: 1 }
                              : {
                                  left: `calc(50% + ${activeSwatchOffset}px)`,
                                  top: "calc(100% + 46px)",
                                  opacity: 1,
                                }
                      }
                      transition={{
                        duration: 0.5 / safeSpeed,
                        ease: EASE_SMOOTH,
                      }}
                    >
                      <CursorBadge
                        name={collabOne.name}
                        color={collabOne.color}
                      />
                    </motion.div>
                  </motion.span>
                )}

                {/* STAGE 1: DEVELOPMENT (Italic royal blue -> highlighted selection -> formatting toolbar -> Bold) */}
                {stage === 1 && (
                  <motion.span
                    key="stage-development"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6 }
                    }
                    transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                    className="relative inline-flex items-center"
                  >
                    <motion.span
                      animate={{
                        backgroundColor:
                          subStep >= 1
                            ? "rgba(67, 83, 255, 0.16)"
                            : "rgba(67, 83, 255, 0)",
                      }}
                      transition={{ duration: 0.22 }}
                      className={cn(
                        "inline-block rounded-[0.06em] px-[0.08em] py-[0.02em] leading-[1.08] text-[#4353FF]",
                        subStep === 0 && "italic font-normal",
                        subStep >= 1 && subStep < 3 && "not-italic font-normal",
                        subStep >= 3 && "not-italic font-semibold"
                      )}
                    >
                      development
                    </motion.span>

                    {/* Floating Rich-Text Formatting Toolbar (148px wide, centered 10px below word) */}
                    <AnimatePresence>
                      {subStep >= 2 && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute left-1/2 top-[calc(100%+10px)] z-20 -translate-x-1/2"
                        >
                          <motion.div
                            initial={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: -6, scale: 0.94 }
                            }
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: -4, scale: 0.94 }
                            }
                            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                            className="flex w-[148px] items-center justify-between rounded-md border border-white/10 bg-[#26262A] px-1.5 py-1 text-[10px] tracking-normal text-zinc-300 shadow-[0_12px_28px_rgba(0,0,0,0.3)]"
                          >
                            <span
                              className={cn(
                                "flex h-5 w-5 items-center justify-center rounded font-bold",
                                subStep >= 3
                                  ? "bg-white/20 text-white"
                                  : "text-zinc-300"
                              )}
                            >
                              B
                            </span>
                            <span className="flex h-5 w-5 items-center justify-center rounded font-serif italic text-zinc-300">
                              I
                            </span>
                            <span className="flex h-5 w-5 items-center justify-center rounded text-[9px] text-zinc-300">
                              X<sup className="text-[7px]">2</sup>
                            </span>
                            <span className="flex h-5 w-5 items-center justify-center rounded text-[9px] text-zinc-300">
                              X<sub className="text-[7px]">2</sub>
                            </span>
                            <span className="h-3 w-px bg-white/15" />
                            <span className="flex h-5 w-5 items-center justify-center rounded text-zinc-300">
                              <Link2 className="h-3 w-3" />
                            </span>
                            <span className="flex h-5 w-5 items-center justify-center rounded text-zinc-300">
                              <PenLine className="h-3 w-3" />
                            </span>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>

                    {/* Collaborator 2 Cursor (Elena) — sweeps highlight then clicks exact center of "B" button */}
                    <motion.div
                      className="pointer-events-none absolute z-30"
                      initial={{ left: "6%", top: "calc(100% + 16px)", opacity: 0 }}
                      animate={
                        subStep === 0
                          ? { left: "10%", top: "calc(100% + 10px)", opacity: 1 }
                          : subStep === 1
                            ? { left: "82%", top: "calc(100% + 8px)", opacity: 1 }
                            : subStep === 2
                              ? { left: "calc(50% - 36px)", top: "calc(100% + 26px)", opacity: 1 }
                              : { left: "calc(50% - 58px)", top: "calc(100% + 24px)", opacity: 1 }
                      }
                      transition={{
                        duration: 0.45 / safeSpeed,
                        ease: EASE_SMOOTH,
                      }}
                    >
                      <CursorBadge
                        name={collabTwo.name}
                        color={collabTwo.color}
                      />
                    </motion.div>
                  </motion.span>
                )}

                {/* STAGE 2: BRANDING (Elastic reveal + Path-locked Yellow Marker Oval & Cursor) */}
                {stage === 2 && (
                  <motion.span
                    key="stage-branding"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scaleY: 0.18 }
                    }
                    animate={{ opacity: 1, scaleY: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scaleY: 0.2 }
                    }
                    transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                    className="relative inline-flex items-center px-[0.12em]"
                  >
                    <span className="relative z-10 inline-block leading-[1.08] text-[var(--hero-ink)]">
                      branding
                    </span>

                    <BrandingMarkerOverlay
                      active={subStep >= 1}
                      speed={safeSpeed}
                      reducedMotion={prefersReducedMotion}
                      collaborator={collabThree}
                    />
                  </motion.span>
                )}

                {/* STAGE 3: COLLABORATION (Signature Coral-Orange + 3 Symmetrically Spaced Cursors) */}
                {stage === 3 && (
                  <motion.span
                    key="stage-collaboration"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 8 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6 }
                    }
                    transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                    className="relative inline-flex items-center"
                  >
                    <span className="inline-block leading-[1.08] text-[#E35335]">
                      collaboration
                    </span>

                    <motion.div
                      className="pointer-events-none absolute z-30"
                      initial={{ left: "10%", top: "calc(100% + 26px)", opacity: 0 }}
                      animate={{ left: "16%", top: "calc(100% + 10px)", opacity: 1 }}
                      transition={{
                        duration: 0.45 / safeSpeed,
                        ease: EASE_OUT_EXPO,
                      }}
                    >
                      <CursorBadge
                        name={collabOne.name}
                        color={collabOne.color}
                      />
                    </motion.div>

                    <motion.div
                      className="pointer-events-none absolute z-30"
                      initial={{ left: "48%", top: "calc(100% + 30px)", opacity: 0 }}
                      animate={{ left: "48%", top: "calc(100% + 14px)", opacity: 1 }}
                      transition={{
                        duration: 0.48 / safeSpeed,
                        delay: 0.06,
                        ease: EASE_OUT_EXPO,
                      }}
                    >
                      <CursorBadge
                        name={collabTwo.name}
                        color={collabTwo.color}
                      />
                    </motion.div>

                    <motion.div
                      className="pointer-events-none absolute z-30"
                      initial={{ left: "90%", top: "calc(100% + 24px)", opacity: 0 }}
                      animate={{ left: "84%", top: "calc(100% + 8px)", opacity: 1 }}
                      transition={{
                        duration: 0.48 / safeSpeed,
                        delay: 0.12,
                        ease: EASE_OUT_EXPO,
                      }}
                    >
                      <CursorBadge
                        name={collabThree.name}
                        color={collabThree.color}
                        align="right"
                      />
                    </motion.div>
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          </span>
        </h1>
      </div>

      {/* Bottom Service Links Bar */}
      <footer className="relative z-20 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 pt-4 sm:gap-x-16 md:gap-x-24">
        {services.map((service) => {
          const isActive = stage === service.stageIndex || stage === 3;
          return (
            <button
              key={service.id}
              type="button"
              onClick={() => handleServiceSelect(service)}
              aria-pressed={stage === service.stageIndex}
              className={cn(
                "group inline-flex items-center gap-1.5 rounded text-xs font-medium tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5856D6] focus-visible:ring-offset-2 sm:text-[13px]",
                isActive
                  ? "text-[var(--hero-ink)]"
                  : "text-[var(--hero-mid)] hover:text-[var(--hero-ink)]"
              )}
            >
              <span>{service.label}</span>
              <ArrowUpRight
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5",
                  isActive
                    ? "text-[var(--hero-ink)]"
                    : "text-[var(--hero-muted)]"
                )}
              />
            </button>
          );
        })}
      </footer>
    </section>
  );
});

CollaborativeAgencyHero.displayName = "CollaborativeAgencyHero";

export {
  CollaborativeAgencyHero as component,
  CollaborativeAgencyHero as Component,
};
export default CollaborativeAgencyHero;
