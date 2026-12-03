"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check, Clock, Menu, X } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type HeroThemeMode = "auto" | "light" | "dark";

export interface NavItem {
  label: string;
  href?: string;
}

export interface TaskPreviewItem {
  id: string;
  badge: string;
  badgeColor: "coral" | "emerald";
  title: string;
  date: string;
  progress: number;
  overflow?: boolean;
  initials: [string, string];
}

export interface TaskWorkspaceHeroProps {
  brandName?: string;
  headlinePrimary?: string;
  headlineSecondary?: string;
  subheadline?: string;
  ctaLabel?: string;
  navItems?: NavItem[];
  stickyNoteText?: string;
  reminderTitle?: string;
  reminderSubtitle?: string;
  reminderTime?: string;
  tasks?: TaskPreviewItem[];
  interactiveParallax?: boolean;
  theme?: HeroThemeMode;
  onCtaClick?: () => void;
  onSignInClick?: () => void;
  onDemoSubmit?: (email: string) => void;
  className?: string;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: "Features", href: "#features" },
  { label: "Solutions", href: "#solutions" },
  { label: "Resources", href: "#resources" },
  { label: "Pricing", href: "#pricing" },
];

const DEFAULT_TASKS: TaskPreviewItem[] = [
  {
    id: "campaign-ideas",
    badge: "8",
    badgeColor: "coral",
    title: "New ideas for campaign",
    date: "Sep 10",
    progress: 60,
    overflow: false,
    initials: ["AM", "KL"],
  },
  {
    id: "design-deck",
    badge: "3",
    badgeColor: "emerald",
    title: "Design PPT #4",
    date: "Sep 18",
    progress: 112,
    overflow: true,
    initials: ["SR", "JD"],
  },
];

function BrandDotsMark({
  size = 20,
  dotColorClass,
}: {
  size?: number;
  dotColorClass: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="6.5" cy="6.5" r="4.5" fill="#1DC8FE" />
      <circle cx="17.5" cy="6.5" r="4.5" className={dotColorClass} />
      <circle cx="6.5" cy="17.5" r="4.5" className={dotColorClass} />
      <circle cx="17.5" cy="17.5" r="4.5" className={dotColorClass} />
    </svg>
  );
}

function CenterAppIconTile({
  isDark,
  isAuto,
  reducedMotion,
}: {
  isDark: boolean;
  isAuto: boolean;
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const cyanGradId = `cyan-dot-${uid}`;
  const darkGradId = `dark-dot-${uid}`;

  return (
    <motion.div
      whileHover={reducedMotion ? undefined : { y: -3, scale: 1.03 }}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
      className={cn(
        "relative flex h-[74px] w-[74px] items-center justify-center rounded-[20px] border select-none",
        isAuto
          ? "border-zinc-200/80 bg-gradient-to-b from-white to-zinc-50 shadow-[0_18px_36px_-10px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,1)] dark:border-zinc-700/80 dark:from-zinc-800 dark:to-zinc-900 dark:shadow-[0_18px_38px_-10px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)]"
          : isDark
            ? "border-zinc-700/80 bg-gradient-to-b from-zinc-800 to-zinc-900 shadow-[0_18px_38px_-10px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)]"
            : "border-zinc-200/80 bg-gradient-to-b from-white to-zinc-50 shadow-[0_18px_36px_-10px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,1)]"
      )}
    >
      <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={cyanGradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#6CE1FF" />
            <stop offset="60%" stopColor="#1DC8FE" />
            <stop offset="100%" stopColor="#0BA5E9" />
          </radialGradient>
          <radialGradient id={darkGradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#3F3F46" />
            <stop offset="65%" stopColor="#18181B" />
            <stop offset="100%" stopColor="#09090B" />
          </radialGradient>
        </defs>
        <circle cx="11.5" cy="11.5" r="7.5" fill={`url(#${cyanGradId})`} />
        <circle
          cx="30.5"
          cy="11.5"
          r="7.5"
          fill={isDark ? "#F4F4F5" : `url(#${darkGradId})`}
          className={isAuto ? "dark:fill-zinc-100" : undefined}
        />
        <circle
          cx="11.5"
          cy="30.5"
          r="7.5"
          fill={isDark ? "#F4F4F5" : `url(#${darkGradId})`}
          className={isAuto ? "dark:fill-zinc-100" : undefined}
        />
        <circle
          cx="30.5"
          cy="30.5"
          r="7.5"
          fill={isDark ? "#F4F4F5" : `url(#${darkGradId})`}
          className={isAuto ? "dark:fill-zinc-100" : undefined}
        />
      </svg>
    </motion.div>
  );
}

function StopwatchIcon() {
  return (
    <svg width="42" height="44" viewBox="0 0 44 46" fill="none" aria-hidden="true">
      <rect x="19" y="1.5" width="6" height="3" rx="1.2" fill="#27272A" />
      <rect x="20.75" y="4" width="2.5" height="3" fill="#52525B" />
      <rect
        x="32.5"
        y="7.2"
        width="4.2"
        height="2.4"
        rx="1"
        transform="rotate(42 32.5 7.2)"
        fill="#3F3F46"
      />
      <circle cx="22" cy="24.5" r="16.5" fill="#18181B" />
      <circle cx="22" cy="24.5" r="14" fill="#FAFAFA" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x1 = 22 + Math.sin(angle) * 10.6;
        const y1 = 24.5 - Math.cos(angle) * 10.6;
        const x2 = 22 + Math.sin(angle) * 12.4;
        const y2 = 24.5 - Math.cos(angle) * 12.4;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={i % 3 === 0 ? "#18181B" : "#A1A1AA"}
            strokeWidth={i % 3 === 0 ? 1.4 : 0.9}
            strokeLinecap="round"
          />
        );
      })}
      <line
        x1="22"
        y1="24.5"
        x2="16.5"
        y2="18.5"
        stroke="#18181B"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="22"
        y1="24.5"
        x2="26.5"
        y2="17"
        stroke="#EF4444"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx="22" cy="24.5" r="1.9" fill="#EF4444" />
    </svg>
  );
}

function IntegrationMailSvg() {
  return (
    <svg width="34" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="32" height="22" rx="4" fill="#F4F4F5" />
      <path d="M2 7C2 4.79 3.79 3 6 3H8.5V25H6C3.79 25 2 23.21 2 21V7Z" fill="#2563EB" />
      <path d="M27.5 3H30C32.21 3 34 4.79 34 7V21C34 23.21 32.21 25 30 25H27.5V3Z" fill="#16A34A" />
      <path d="M4.5 5.2L18 15.2L31.5 5.2" stroke="#EF4444" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27.5 3H30C32.21 3 34 4.79 34 7V9L27.5 13.8V3Z" fill="#F59E0B" />
    </svg>
  );
}

function IntegrationHubSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="6" y="13.5" width="9" height="4.2" rx="2.1" fill="#06B6D4" />
      <circle cx="12.9" cy="9.6" r="2.1" fill="#06B6D4" />
      <rect x="18.3" y="6" width="4.2" height="9" rx="2.1" fill="#10B981" />
      <circle cx="26.4" cy="12.9" r="2.1" fill="#10B981" />
      <rect x="21" y="18.3" width="9" height="4.2" rx="2.1" fill="#F59E0B" />
      <circle cx="23.1" cy="26.4" r="2.1" fill="#F59E0B" />
      <rect x="13.5" y="21" width="4.2" height="9" rx="2.1" fill="#F43F5E" />
      <circle cx="9.6" cy="23.1" r="2.1" fill="#F43F5E" />
    </svg>
  );
}

function IntegrationCalendarSvg() {
  return (
    <svg width="32" height="32" viewBox="0 0 34 34" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="28" height="28" rx="6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3.5" />
      <path d="M25 3H28C29.66 3 31 4.34 31 6V10H25V3Z" fill="#F59E0B" />
      <path d="M25 24H31V28C31 29.66 29.66 31 28 31H25V24Z" fill="#EF4444" />
      <path d="M3 24H9V31H6C4.34 31 3 29.66 3 28V24Z" fill="#16A34A" />
      <path
        d="M11.6 13.7C11.6 12.6 12.5 11.8 13.9 11.8C15.3 11.8 16.2 12.5 16.2 13.5C16.2 14.4 15.6 15 14.8 15.2C15.8 15.4 16.5 16.1 16.5 17.1C16.5 18.4 15.4 19.3 13.8 19.3C12.3 19.3 11.3 18.5 11.2 17.3H12.9C13 17.8 13.3 18.1 13.9 18.1C14.5 18.1 14.9 17.7 14.9 17.1C14.9 16.4 14.4 16 13.5 16H12.9V14.7H13.5C14.3 14.7 14.7 14.3 14.7 13.7C14.7 13.2 14.3 12.9 13.8 12.9C13.3 12.9 13 13.2 12.9 13.7H11.6ZM20.2 19.2V13.6L18.5 14.6V13.1L20.4 11.9H21.9V19.2H20.2Z"
        fill="#2563EB"
      />
    </svg>
  );
}

export const TaskWorkspaceHero = React.forwardRef<HTMLElement, TaskWorkspaceHeroProps>(
  function TaskWorkspaceHero(
    {
      brandName = "Planora",
      headlinePrimary = "Think, plan, and track",
      headlineSecondary = "all in one place",
      subheadline = "Efficiently manage your tasks and boost productivity.",
      ctaLabel = "Get free demo",
      navItems = DEFAULT_NAV_ITEMS,
      stickyNoteText = "Take notes to keep track of crucial details, and accomplish more tasks with ease.",
      reminderTitle = "Today's Meeting",
      reminderSubtitle = "Call with marketing team",
      reminderTime = "13:00 - 13:45",
      tasks = DEFAULT_TASKS,
      interactiveParallax = true,
      theme = "auto",
      onCtaClick,
      onSignInClick,
      onDemoSubmit,
      className,
    },
    ref
  ) {
    const reducedMotion = Boolean(useReducedMotion());
    const containerRef = useRef<HTMLDivElement>(null);
    const modalTitleId = useId().replace(/:/g, "");

    const [activeNav, setActiveNav] = useState<string>(navItems[0]?.label ?? "Features");
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [noteChecked, setNoteChecked] = useState(true);
    const [reminderConfirmed, setReminderConfirmed] = useState(false);
    const [activeIntegration, setActiveIntegration] = useState<string | null>(null);
    const [taskProgressOverrides, setTaskProgressOverrides] = useState<Record<string, number>>({});
    const [demoModalOpen, setDemoModalOpen] = useState(false);
    const [demoEmail, setDemoEmail] = useState("");
    const [demoSubmitted, setDemoSubmitted] = useState(false);
    const [demoError, setDemoError] = useState("");

    const isAuto = theme === "auto";
    const isDark = theme === "dark";

    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);
    const smoothX = useSpring(pointerX, { stiffness: 120, damping: 24, mass: 0.4 });
    const smoothY = useSpring(pointerY, { stiffness: 120, damping: 24, mass: 0.4 });

    const noteParallaxX = useTransform(smoothX, [-1, 1], [-10, 10]);
    const noteParallaxY = useTransform(smoothY, [-1, 1], [-8, 8]);
    const reminderParallaxX = useTransform(smoothX, [-1, 1], [12, -12]);
    const reminderParallaxY = useTransform(smoothY, [-1, 1], [-9, 9]);
    const tasksParallaxX = useTransform(smoothX, [-1, 1], [-8, 8]);
    const tasksParallaxY = useTransform(smoothY, [-1, 1], [9, -9]);
    const integrationsParallaxX = useTransform(smoothX, [-1, 1], [10, -10]);
    const integrationsParallaxY = useTransform(smoothY, [-1, 1], [8, -8]);

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactiveParallax || reducedMotion) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerX.set(nx);
      pointerY.set(ny);
    };

    const handlePointerLeave = () => {
      pointerX.set(0);
      pointerY.set(0);
    };

    const handleOpenDemo = () => {
      onCtaClick?.();
      setDemoSubmitted(false);
      setDemoError("");
      setDemoModalOpen(true);
    };

    const handleDemoFormSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = demoEmail.trim();
      if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        setDemoError("Enter a valid work email address.");
        return;
      }
      setDemoError("");
      setDemoSubmitted(true);
      onDemoSubmit?.(trimmed);
    };

    const handleTaskCycle = (task: TaskPreviewItem) => {
      setTaskProgressOverrides((prev) => {
        const current = prev[task.id] ?? task.progress;
        const next = current >= 100 ? 60 : Math.min(100, current + 20);
        return { ...prev, [task.id]: next };
      });
    };

    const tokens = useMemo(() => {
      if (isAuto) {
        return {
          shell: "bg-white dark:bg-zinc-950 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-950 dark:text-zinc-50",
          navText: "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50",
          navActive: "text-zinc-950 dark:text-zinc-50",
          secondaryBtn:
            "border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
          canvas:
            "bg-[#FAFAFA] dark:bg-zinc-900/90 border-zinc-200/70 dark:border-zinc-800/90",
          dotColor: "rgba(113,113,122,0.18)",
          headlinePrimary: "text-zinc-950 dark:text-zinc-50",
          headlineSecondary: "text-zinc-400 dark:text-zinc-500",
          subheadline: "text-zinc-600 dark:text-zinc-400",
          cardSurface:
            "bg-white/95 dark:bg-zinc-900/95 border-zinc-200/80 dark:border-zinc-800",
          folderTab:
            "bg-white/95 dark:bg-zinc-900/95 border-zinc-200/80 dark:border-zinc-800",
          cardInner:
            "bg-white dark:bg-zinc-950/90 border-zinc-100 dark:border-zinc-800/90",
          cardTitle: "text-zinc-900 dark:text-zinc-100",
          cardMuted: "text-zinc-500 dark:text-zinc-400",
          tileSurface:
            "bg-white dark:bg-zinc-800 border-zinc-200/70 dark:border-zinc-700/80",
          dotMarkFill: "fill-zinc-900 dark:fill-zinc-100",
          progressTrack: "bg-zinc-100 dark:bg-zinc-800",
          avatarRing: "ring-white dark:ring-zinc-900",
          timeBadgeIdle:
            "bg-[#DCF6FF] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300",
          timeBadgeConfirmed:
            "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
          successHeading: "text-emerald-700 dark:text-emerald-400",
          modalBg: "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800",
          inputBg:
            "bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500",
        };
      }
      if (isDark) {
        return {
          shell: "bg-zinc-950 border-zinc-800/80 text-zinc-50",
          navText: "text-zinc-400 hover:text-zinc-50",
          navActive: "text-zinc-50",
          secondaryBtn:
            "border-zinc-800 bg-zinc-900 text-zinc-100 hover:bg-zinc-800",
          canvas: "bg-zinc-900/90 border-zinc-800/90",
          dotColor: "rgba(161,161,170,0.16)",
          headlinePrimary: "text-zinc-50",
          headlineSecondary: "text-zinc-500",
          subheadline: "text-zinc-400",
          cardSurface: "bg-zinc-900/95 border-zinc-800",
          folderTab: "bg-zinc-900/95 border-zinc-800",
          cardInner: "bg-zinc-950/90 border-zinc-800/90",
          cardTitle: "text-zinc-100",
          cardMuted: "text-zinc-400",
          tileSurface: "bg-zinc-800 border-zinc-700/80",
          dotMarkFill: "fill-zinc-100",
          progressTrack: "bg-zinc-800",
          avatarRing: "ring-zinc-900",
          timeBadgeIdle: "bg-sky-500/20 text-sky-300",
          timeBadgeConfirmed: "bg-emerald-500/15 text-emerald-400",
          successHeading: "text-emerald-400",
          modalBg: "bg-zinc-900 border-zinc-800",
          inputBg:
            "bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-500",
        };
      }
      return {
        shell: "bg-white border-zinc-200/80 text-zinc-950",
        navText: "text-zinc-600 hover:text-zinc-950",
        navActive: "text-zinc-950",
        secondaryBtn:
          "border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50",
        canvas: "bg-[#FAFAFA] border-zinc-200/70",
        dotColor: "rgba(113,113,122,0.18)",
        headlinePrimary: "text-zinc-950",
        headlineSecondary: "text-zinc-400",
        subheadline: "text-zinc-600",
        cardSurface: "bg-white/95 border-zinc-200/80",
        folderTab: "bg-white/95 border-zinc-200/80",
        cardInner: "bg-white border-zinc-100",
        cardTitle: "text-zinc-900",
        cardMuted: "text-zinc-500",
        tileSurface: "bg-white border-zinc-200/70",
        dotMarkFill: "fill-zinc-900",
        progressTrack: "bg-zinc-100",
        avatarRing: "ring-white",
        timeBadgeIdle: "bg-[#DCF6FF] text-[#0284C7]",
        timeBadgeConfirmed: "bg-emerald-500/15 text-emerald-700",
        successHeading: "text-emerald-700",
        modalBg: "bg-white border-zinc-200",
        inputBg:
          "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400",
      };
    }, [isAuto, isDark]);

    const integrations = [
      { id: "mail", label: "Mail Sync", rotate: "-rotate-[8deg]", icon: <IntegrationMailSvg /> },
      { id: "hub", label: "Team Chat", rotate: "rotate-[2deg]", icon: <IntegrationHubSvg /> },
      { id: "calendar", label: "Calendar", rotate: "rotate-[9deg]", icon: <IntegrationCalendarSvg /> },
    ];

    return (
      <section
        ref={ref}
        aria-label={`${brandName} productivity workspace hero`}
        className={cn(
          "relative w-full overflow-hidden rounded-[22px] border p-2.5 sm:p-3.5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.12)]",
          tokens.shell,
          className
        )}
      >
        {/* Top Navigation Bar */}
        <header className="relative z-30 flex items-center justify-between px-3 pb-3 pt-1.5 sm:px-5 sm:pb-3.5">
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <BrandDotsMark size={20} dotColorClass={tokens.dotMarkFill} />
            <span className="text-[17px] font-semibold tracking-[-0.02em]">
              {brandName}
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {navItems.map((item) => {
              const isActive = activeNav === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setActiveNav(item.label)}
                  className={cn(
                    "relative rounded-md px-1 py-0.5 text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    isActive ? tokens.navActive : tokens.navText
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-4 md:flex">
            <button
              type="button"
              onClick={onSignInClick}
              className={cn(
                "rounded-md px-2 py-1 text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                tokens.navText
              )}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={handleOpenDemo}
              className={cn(
                "rounded-[10px] border px-4 py-2 text-[13px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                tokens.secondaryBtn
              )}
            >
              Get demo
            </button>
          </div>

          <button
            type="button"
            aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-lg border md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
              tokens.secondaryBtn
            )}
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </header>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className={cn(
                "mb-3 flex flex-col gap-2 rounded-2xl border p-3 md:hidden",
                tokens.cardSurface
              )}
            >
              <div className="flex flex-wrap gap-2">
                {navItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.label);
                      setMobileNavOpen(false);
                    }}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium",
                      activeNav === item.label ? tokens.navActive : tokens.navText
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onSignInClick?.();
                  }}
                  className={cn(
                    "flex-1 rounded-lg border px-3 py-2 text-sm font-medium",
                    tokens.secondaryBtn
                  )}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    handleOpenDemo();
                  }}
                  className="flex-1 rounded-lg bg-[#257CFF] px-3 py-2 text-sm font-medium text-white hover:bg-[#1A6EEB]"
                >
                  Get demo
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Dotted Hero Canvas */}
        <div
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          style={{
            backgroundImage: `radial-gradient(${tokens.dotColor} 1px, transparent 1px)`,
            backgroundSize: "10px 10px",
          }}
          className={cn(
            "relative flex min-h-[540px] w-full flex-col items-center justify-center overflow-hidden rounded-[20px] border px-4 py-14 sm:min-h-[600px] sm:px-8 lg:min-h-[640px]",
            tokens.canvas
          )}
        >
          {/* TOP-LEFT ARTIFACT: Pinned Sticky Note + Floating Checkbox Tile */}
          <div className="pointer-events-auto absolute -left-3 top-6 z-10 hidden md:block lg:left-6 lg:top-8">
            <motion.div
              style={
                interactiveParallax && !reducedMotion
                  ? { x: noteParallaxX, y: noteParallaxY }
                  : undefined
              }
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              {/* Underlying tilted white card */}
              <div
                aria-hidden="true"
                className={cn(
                  "absolute -left-5 top-16 h-[178px] w-[176px] rotate-[16deg] rounded-[18px] border shadow-[0_18px_36px_-14px_rgba(0,0,0,0.12)]",
                  tokens.cardSurface
                )}
              />

              {/* Yellow Sticky Note */}
              <motion.div
                whileHover={reducedMotion ? undefined : { rotate: -3, y: -3 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
                className="relative h-[168px] w-[176px] -rotate-[5deg] rounded-[4px] bg-gradient-to-br from-[#FFF587] via-[#FDF27C] to-[#F5E663] p-4 pt-5 text-zinc-900 shadow-[0_18px_34px_-12px_rgba(0,0,0,0.18),0_2px_6px_rgba(0,0,0,0.06)]"
              >
                {/* Red Pushpin */}
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 -top-2.5 flex -translate-x-1/2 flex-col items-center"
                >
                  <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#FF5B69] to-[#DC2626] shadow-[0_3px_6px_rgba(220,38,38,0.45)] ring-1 ring-white/40" />
                  <div className="-mt-0.5 h-2 w-[2px] rounded-full bg-zinc-500/80" />
                </div>

                <p
                  className={cn(
                    "select-none font-serif text-[13.5px] italic leading-[1.45] tracking-[-0.01em] text-zinc-900/90",
                    noteChecked && "opacity-90"
                  )}
                >
                  {stickyNoteText}
                </p>
              </motion.div>

              {/* Floating Interactive Blue Checkbox Squircle */}
              <motion.button
                type="button"
                aria-pressed={noteChecked}
                aria-label={noteChecked ? "Mark sticky note incomplete" : "Mark sticky note complete"}
                onClick={() => setNoteChecked((prev) => !prev)}
                whileHover={reducedMotion ? undefined : { scale: 1.07, y: -2 }}
                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                transition={{ type: "spring", stiffness: 380, damping: 24 }}
                className={cn(
                  "absolute -bottom-7 left-7 flex h-[58px] w-[58px] items-center justify-center rounded-[16px] border shadow-[0_16px_30px_-8px_rgba(0,0,0,0.18),0_2px_6px_rgba(0,0,0,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  tokens.tileSurface
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-[9px]",
                    noteChecked
                      ? "bg-[#257CFF] text-white shadow-[0_4px_10px_rgba(37,124,255,0.4)]"
                      : "border-2 border-zinc-300 bg-transparent text-transparent"
                  )}
                >
                  <Check className="h-[18px] w-[18px] stroke-[2.8]" />
                </span>
              </motion.button>
            </motion.div>
          </div>

          {/* TOP-RIGHT ARTIFACT: Reminders Folder + Floating Analog Stopwatch */}
          <div className="pointer-events-auto absolute -right-4 top-8 z-10 hidden md:block lg:right-5 lg:top-10">
            <motion.div
              style={
                interactiveParallax && !reducedMotion
                  ? { x: reminderParallaxX, y: reminderParallaxY }
                  : undefined
              }
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              {/* Subtle underlying tilted card */}
              <div
                aria-hidden="true"
                className={cn(
                  "absolute -right-6 top-28 h-[150px] w-[140px] rotate-[16deg] rounded-[18px] border shadow-[0_18px_36px_-14px_rgba(0,0,0,0.1)]",
                  tokens.cardSurface
                )}
              />

              {/* Main Reminders Folder Card */}
              <motion.button
                type="button"
                onClick={() => setReminderConfirmed((prev) => !prev)}
                whileHover={reducedMotion ? undefined : { y: -3 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
                className={cn(
                  "relative w-[224px] rotate-[10deg] rounded-[18px] border p-3.5 text-left shadow-[0_20px_42px_-14px_rgba(0,0,0,0.14),0_2px_8px_rgba(0,0,0,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  tokens.cardSurface
                )}
              >
                {/* Folder Tab */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -top-[10px] left-4 h-[11px] w-16 rounded-t-[8px] border border-b-0",
                    tokens.folderTab
                  )}
                />

                <div className="flex items-center justify-between">
                  <span className={cn("text-[12px] font-semibold", tokens.cardTitle)}>
                    Reminders
                  </span>
                  <span className={cn("text-[10px] font-medium", tokens.cardMuted)}>
                    {reminderConfirmed ? "Confirmed" : "Meetings"}
                  </span>
                </div>

                <div
                  className={cn(
                    "mt-2.5 rounded-[13px] border p-3 shadow-[0_4px_12px_rgba(0,0,0,0.04)]",
                    tokens.cardInner
                  )}
                >
                  <p className={cn("text-[12px] font-semibold leading-tight", tokens.cardTitle)}>
                    {reminderTitle}
                  </p>
                  <p className={cn("mt-0.5 text-[10.5px]", tokens.cardMuted)}>
                    {reminderSubtitle}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className={cn("text-[10px] font-medium", tokens.cardMuted)}>
                      Time
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
                        reminderConfirmed ? tokens.timeBadgeConfirmed : tokens.timeBadgeIdle
                      )}
                    >
                      <Clock className="h-3 w-3" />
                      {reminderTime}
                    </span>
                  </div>
                </div>
              </motion.button>

              {/* Floating Stopwatch Tile */}
              <motion.div
                whileHover={reducedMotion ? undefined : { rotate: -6, scale: 1.05 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                className={cn(
                  "absolute -left-10 top-6 flex h-[62px] w-[62px] -rotate-[8deg] items-center justify-center rounded-[17px] border shadow-[0_16px_32px_-8px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.05)]",
                  tokens.tileSurface
                )}
              >
                <StopwatchIcon />
              </motion.div>
            </motion.div>
          </div>

          {/* BOTTOM-LEFT ARTIFACT: Today's Tasks Folder Card */}
          <div className="pointer-events-auto absolute -bottom-5 left-3 z-10 hidden md:block lg:bottom-4 lg:left-7">
            <motion.div
              style={
                interactiveParallax && !reducedMotion
                  ? { x: tasksParallaxX, y: tasksParallaxY }
                  : undefined
              }
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <div
                className={cn(
                  "relative w-[258px] -rotate-[2.5deg] rounded-[18px] border p-3.5 shadow-[0_20px_44px_-14px_rgba(0,0,0,0.13),0_2px_8px_rgba(0,0,0,0.05)]",
                  tokens.cardSurface
                )}
              >
                {/* Folder Tab */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -top-[10px] left-4 h-[11px] w-20 rounded-t-[8px] border border-b-0",
                    tokens.folderTab
                  )}
                />

                <div className="mb-2.5 flex items-center justify-between">
                  <span className={cn("text-[12.5px] font-semibold", tokens.cardTitle)}>
                    Today&apos;s tasks
                  </span>
                  <span className={cn("text-[10px] font-medium", tokens.cardMuted)}>
                    Click to update
                  </span>
                </div>

                <div className="space-y-2">
                  {tasks.map((task) => {
                    const currentProgress = taskProgressOverrides[task.id] ?? task.progress;
                    const barWidth = Math.min(100, currentProgress);
                    const hasOverflow =
                      currentProgress > 100 || Boolean(task.overflow && currentProgress >= 100);
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleTaskCycle(task)}
                        className={cn(
                          "w-full rounded-[12px] border p-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                          tokens.cardInner
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] text-[10px] font-bold text-white",
                                task.badgeColor === "coral" ? "bg-[#F04D2E]" : "bg-[#049758]"
                              )}
                            >
                              {task.badge}
                            </span>
                            <span
                              className={cn(
                                "truncate text-[11.5px] font-medium",
                                tokens.cardTitle
                              )}
                            >
                              {task.title}
                            </span>
                          </div>
                          <div className="flex shrink-0 -space-x-1.5">
                            <span
                              className={cn(
                                "flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-[8.5px] font-bold text-amber-800 ring-1",
                                tokens.avatarRing
                              )}
                            >
                              {task.initials[0]}
                            </span>
                            <span
                              className={cn(
                                "flex h-5 w-5 items-center justify-center rounded-full bg-sky-100 text-[8.5px] font-bold text-sky-800 ring-1",
                                tokens.avatarRing
                              )}
                            >
                              {task.initials[1]}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          <span className={cn("shrink-0 text-[10px]", tokens.cardMuted)}>
                            {task.date}
                          </span>
                          <div
                            className={cn(
                              "relative h-1.5 flex-1 overflow-hidden rounded-full",
                              tokens.progressTrack
                            )}
                          >
                            <motion.div
                              initial={false}
                              animate={{ width: `${barWidth}%` }}
                              transition={{ type: "spring", stiffness: 260, damping: 28 }}
                              className="h-full rounded-full bg-[#12B1EB]"
                            />
                            {hasOverflow && (
                              <div className="absolute right-0 top-0 h-full w-[16%] rounded-r-full bg-[#F04D2E]" />
                            )}
                          </div>
                          <span
                            className={cn(
                              "shrink-0 text-[10px] font-semibold tabular-nums",
                              tokens.cardMuted
                            )}
                          >
                            {currentProgress}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>

          {/* BOTTOM-RIGHT ARTIFACT: 100+ Integrations Folder Card */}
          <div className="pointer-events-auto absolute -bottom-5 right-3 z-10 hidden md:block lg:bottom-4 lg:right-8">
            <motion.div
              style={
                interactiveParallax && !reducedMotion
                  ? { x: integrationsParallaxX, y: integrationsParallaxY }
                  : undefined
              }
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <div
                className={cn(
                  "relative w-[252px] rotate-[3.5deg] rounded-[18px] border p-4 shadow-[0_20px_44px_-14px_rgba(0,0,0,0.13),0_2px_8px_rgba(0,0,0,0.05)]",
                  tokens.cardSurface
                )}
              >
                {/* Folder Tab */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -top-[10px] left-4 h-[11px] w-20 rounded-t-[8px] border border-b-0",
                    tokens.folderTab
                  )}
                />

                <div className="mb-3 flex items-center justify-between">
                  <span className={cn("text-[12.5px] font-semibold", tokens.cardTitle)}>
                    100+ Integrations
                  </span>
                  <span className={cn("text-[10px] font-medium", tokens.cardMuted)}>
                    {activeIntegration ?? "Live sync"}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2.5 pb-1 pt-1">
                  {integrations.map((app) => (
                    <div key={app.id} className={app.rotate}>
                      <motion.button
                        type="button"
                        aria-label={`${app.label} integration`}
                        onMouseEnter={() => setActiveIntegration(app.label)}
                        onMouseLeave={() => setActiveIntegration(null)}
                        onFocus={() => setActiveIntegration(app.label)}
                        onBlur={() => setActiveIntegration(null)}
                        whileHover={reducedMotion ? undefined : { y: -5, scale: 1.06 }}
                        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                        transition={{ type: "spring", stiffness: 360, damping: 24 }}
                        className={cn(
                          "flex h-[60px] w-[60px] items-center justify-center rounded-[15px] border shadow-[0_14px_26px_-8px_rgba(0,0,0,0.16),0_2px_5px_rgba(0,0,0,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                          tokens.tileSurface
                        )}
                      >
                        {app.icon}
                      </motion.button>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* CENTER FOCAL HERO CONTENT */}
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 mx-auto flex max-w-[680px] flex-col items-center text-center"
          >
            <CenterAppIconTile
              isDark={isDark}
              isAuto={isAuto}
              reducedMotion={reducedMotion}
            />

            <h1 className="mt-7 text-[36px] font-medium leading-[1.08] tracking-[-0.035em] sm:text-[50px] lg:text-[62px]">
              <span className={cn("block", tokens.headlinePrimary)}>
                {headlinePrimary}
              </span>
              <span className={cn("block", tokens.headlineSecondary)}>
                {headlineSecondary}
              </span>
            </h1>

            <p
              className={cn(
                "mt-5 max-w-[460px] text-[14.5px] leading-relaxed sm:text-[15.5px]",
                tokens.subheadline
              )}
            >
              {subheadline}
            </p>

            <motion.button
              type="button"
              onClick={handleOpenDemo}
              whileHover={reducedMotion ? undefined : { y: -1, scale: 1.02 }}
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="mt-7 inline-flex items-center gap-2 rounded-[12px] bg-[#257CFF] px-6 py-3 text-[14px] font-medium text-white shadow-[0_10px_24px_-6px_rgba(37,124,255,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-[#196FE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
            >
              {ctaLabel}
            </motion.button>

            {/* Compact Mobile Preview Cards */}
            <div className="mt-10 grid w-full max-w-md grid-cols-1 gap-3 text-left sm:grid-cols-2 md:hidden">
              <div className={cn("rounded-2xl border p-3.5 shadow-sm", tokens.cardSurface)}>
                <p className={cn("text-xs font-semibold", tokens.cardTitle)}>
                  {reminderTitle}
                </p>
                <p className={cn("mt-0.5 text-[11px]", tokens.cardMuted)}>
                  {reminderSubtitle}
                </p>
                <span
                  className={cn(
                    "mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
                    tokens.timeBadgeIdle
                  )}
                >
                  <Clock className="h-3 w-3" />
                  {reminderTime}
                </span>
              </div>
              <div className={cn("rounded-2xl border p-3.5 shadow-sm", tokens.cardSurface)}>
                <p className={cn("text-xs font-semibold", tokens.cardTitle)}>
                  Today&apos;s tasks
                </p>
                <p className={cn("mt-1 truncate text-[11px]", tokens.cardMuted)}>
                  {tasks[0]?.title}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <div className={cn("h-1.5 flex-1 overflow-hidden rounded-full", tokens.progressTrack)}>
                    <div className="h-full w-[60%] rounded-full bg-[#12B1EB]" />
                  </div>
                  <span className={cn("text-[10px] font-semibold tabular-nums", tokens.cardMuted)}>
                    60%
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Demo Request Modal Overlay */}
          <AnimatePresence>
            {demoModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/35 p-4 backdrop-blur-[2px]"
                onClick={() => setDemoModalOpen(false)}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={modalTitleId}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  onClick={(e) => e.stopPropagation()}
                  className={cn(
                    "w-full max-w-[380px] rounded-2xl border p-5 shadow-2xl",
                    tokens.modalBg
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2
                        id={modalTitleId}
                        className={cn("text-base font-semibold", tokens.cardTitle)}
                      >
                        Request a {brandName} demo
                      </h2>
                      <p className={cn("mt-1 text-xs", tokens.cardMuted)}>
                        Get a guided walkthrough tailored to your team&apos;s workflow.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close demo dialog"
                      onClick={() => setDemoModalOpen(false)}
                      className={cn(
                        "rounded-lg p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                        tokens.navText
                      )}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {demoSubmitted ? (
                    <div className="mt-4 rounded-xl bg-emerald-500/10 p-3.5 text-center">
                      <p className={cn("text-sm font-semibold", tokens.successHeading)}>
                        Demo request received
                      </p>
                      <p className={cn("mt-1 text-xs", tokens.cardMuted)}>
                        We&apos;ve sent scheduling times to {demoEmail}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setDemoModalOpen(false)}
                        className="mt-3 rounded-lg bg-[#257CFF] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#196FE8]"
                      >
                        Done
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleDemoFormSubmit} className="mt-4 space-y-3" noValidate>
                      <div>
                        <label
                          htmlFor={`${modalTitleId}-email`}
                          className={cn("mb-1 block text-xs font-medium", tokens.cardTitle)}
                        >
                          Work email
                        </label>
                        <input
                          id={`${modalTitleId}-email`}
                          type="email"
                          value={demoEmail}
                          onChange={(e) => {
                            setDemoEmail(e.target.value);
                            if (demoError) setDemoError("");
                          }}
                          placeholder="you@company.com"
                          className={cn(
                            "w-full rounded-xl border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                            tokens.inputBg
                          )}
                        />
                        {demoError && (
                          <p className="mt-1 text-xs text-red-500">{demoError}</p>
                        )}
                      </div>
                      <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#257CFF] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#196FE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                      >
                        Continue
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    );
  }
);

TaskWorkspaceHero.displayName = "TaskWorkspaceHero";

export { TaskWorkspaceHero as component, TaskWorkspaceHero as Component };
export default TaskWorkspaceHero;