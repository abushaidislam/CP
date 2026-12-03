"use client";

import React, { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
  avatars: [string, string];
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
    title: "New Ideas for campaign",
    date: "Sep 10",
    progress: 60,
    overflow: false,
    avatars: ["AM", "KL"],
  },
  {
    id: "design-deck",
    badge: "3",
    badgeColor: "emerald",
    title: "Design PPT #4",
    date: "Sep 18",
    progress: 112,
    overflow: true,
    avatars: ["SR", "JD"],
  },
];

const MODERN_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function BrandDotsMark({
  size = 22,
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
      <circle cx="6.5" cy="6.5" r="4.4" fill="#1DC8FE" />
      <circle cx="17.5" cy="6.5" r="4.4" className={dotColorClass} />
      <circle cx="6.5" cy="17.5" r="4.4" className={dotColorClass} />
      <circle cx="17.5" cy="17.5" r="4.4" className={dotColorClass} />
    </svg>
  );
}

function CenterAppIconTile({
  isDark,
  isAuto,
}: {
  isDark: boolean;
  isAuto: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const cyanGradId = `cyan-dot-${uid}`;
  const darkGradId = `dark-dot-${uid}`;

  return (
    <div
      className={cn(
        "relative flex h-[76px] w-[76px] items-center justify-center rounded-[22px] border select-none",
        isAuto
          ? "border-zinc-200/80 bg-gradient-to-b from-[#FFFFFF] to-[#F1F2F5] shadow-[0_22px_38px_-10px_rgba(0,0,0,0.16),0_4px_10px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,1)] dark:border-zinc-700/80 dark:from-zinc-800 dark:to-zinc-900 dark:shadow-[0_22px_40px_-10px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)]"
          : isDark
            ? "border-zinc-700/80 bg-gradient-to-b from-zinc-800 to-zinc-900 shadow-[0_22px_40px_-10px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.1)]"
            : "border-zinc-200/80 bg-gradient-to-b from-[#FFFFFF] to-[#F1F2F5] shadow-[0_22px_38px_-10px_rgba(0,0,0,0.16),0_4px_10px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,1)]"
      )}
    >
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={cyanGradId} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#5CDFFF" />
            <stop offset="58%" stopColor="#1AC6FD" />
            <stop offset="100%" stopColor="#0DA2E6" />
          </radialGradient>
          <radialGradient id={darkGradId} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#46464D" />
            <stop offset="62%" stopColor="#1F1F23" />
            <stop offset="100%" stopColor="#0E0E11" />
          </radialGradient>
        </defs>
        <circle cx="12" cy="12" r="8" fill={`url(#${cyanGradId})`} />
        <circle
          cx="32"
          cy="12"
          r="8"
          fill={isDark ? "#F4F4F5" : `url(#${darkGradId})`}
          className={isAuto ? "dark:fill-zinc-100" : undefined}
        />
        <circle
          cx="12"
          cy="32"
          r="8"
          fill={isDark ? "#F4F4F5" : `url(#${darkGradId})`}
          className={isAuto ? "dark:fill-zinc-100" : undefined}
        />
        <circle
          cx="32"
          cy="32"
          r="8"
          fill={isDark ? "#F4F4F5" : `url(#${darkGradId})`}
          className={isAuto ? "dark:fill-zinc-100" : undefined}
        />
      </svg>
    </div>
  );
}

function FolderCardContainer({
  children,
  className,
  fillClass,
  strokeClass,
}: {
  children: React.ReactNode;
  className?: string;
  fillClass: string;
  strokeClass: string;
}) {
  return (
    <div
      className={cn(
        "relative filter drop-shadow-[0_18px_28px_rgba(0,0,0,0.09)]",
        className
      )}
    >
      {/* Unified Smooth macOS-style Folder Silhouette */}
      <svg
        viewBox="0 0 300 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M 18 0 H 86 C 98 0 102 22 114 22 H 282 C 292 22 300 30 300 40 V 202 C 300 212 292 220 282 220 H 18 C 8 220 0 212 0 202 V 18 C 0 8 8 0 18 0 Z"
          className={cn(fillClass, strokeClass)}
          strokeWidth="1.25"
        />
      </svg>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function StopwatchIcon() {
  return (
    <svg width="46" height="48" viewBox="0 0 46 48" fill="none" aria-hidden="true">
      {/* Top Crown */}
      <rect x="19" y="2" width="8" height="3.5" rx="1.2" fill="#18181B" />
      <rect x="21.5" y="5" width="3" height="3" fill="#3F3F46" />
      {/* Side Pusher Button */}
      <rect
        x="34.2"
        y="9.2"
        width="4.4"
        height="2.8"
        rx="1"
        transform="rotate(42 34.2 9.2)"
        fill="#18181B"
      />
      {/* Outer Bezel */}
      <circle cx="23" cy="26.5" r="18.2" fill="#111113" />
      <circle cx="23" cy="26.5" r="15.5" fill="#F8F9FA" />
      {/* Tick Marks */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x1 = 23 + Math.sin(angle) * 12.2;
        const y1 = 26.5 - Math.cos(angle) * 12.2;
        const x2 = 23 + Math.sin(angle) * 14.1;
        const y2 = 26.5 - Math.cos(angle) * 14.1;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={i % 3 === 0 ? "#18181B" : "#A1A1AA"}
            strokeWidth={i % 3 === 0 ? 1.5 : 0.9}
            strokeLinecap="round"
          />
        );
      })}
      {/* Vertical Minute Hand to 12 */}
      <line
        x1="23"
        y1="26.5"
        x2="23"
        y2="14.2"
        stroke="#18181B"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Red Second Hand pointing to ~4:30 */}
      <line
        x1="23"
        y1="26.5"
        x2="30.2"
        y2="34.2"
        stroke="#DC2626"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="23" cy="26.5" r="2.2" fill="#DC2626" />
    </svg>
  );
}

function IntegrationMailSvg() {
  return (
    <svg width="42" height="32" viewBox="0 0 42 32" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="38" height="26" rx="5" fill="#F4F4F5" />
      <path d="M2 8C2 5.24 4.24 3 7 3H10.5V29H7C4.24 29 2 26.76 2 24V8Z" fill="#2563EB" />
      <path d="M31.5 3H35C37.76 3 40 5.24 40 8V24C40 26.76 37.76 29 35 29H31.5V3Z" fill="#16A34A" />
      <path
        d="M5.5 6.2L21 18L36.5 6.2"
        stroke="#EF4444"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M31.5 3H35C37.76 3 40 5.24 40 8V10.5L31.5 16.5V3Z" fill="#F59E0B" />
    </svg>
  );
}

function IntegrationHubSvg() {
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <rect x="6" y="15.5" width="11.5" height="5.2" rx="2.6" fill="#06B6D4" />
      <circle cx="14.9" cy="10.8" r="2.6" fill="#06B6D4" />
      <rect x="21.3" y="6" width="5.2" height="11.5" rx="2.6" fill="#10B981" />
      <circle cx="31.2" cy="14.9" r="2.6" fill="#10B981" />
      <rect x="24.5" y="21.3" width="11.5" height="5.2" rx="2.6" fill="#F59E0B" />
      <circle cx="27.1" cy="31.2" r="2.6" fill="#F59E0B" />
      <rect x="15.5" y="24.5" width="5.2" height="11.5" rx="2.6" fill="#E11D48" />
      <circle cx="10.8" cy="27.1" r="2.6" fill="#E11D48" />
    </svg>
  );
}

function IntegrationCalendarSvg() {
  return (
    <svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="32" height="32" rx="7" fill="#FFFFFF" stroke="#2563EB" strokeWidth="4" />
      <path d="M27.5 3H31C33.21 3 35 4.79 35 7V11.5H27.5V3Z" fill="#F59E0B" />
      <path d="M27.5 26.5H35V31C35 33.21 33.21 35 31 35H27.5V26.5Z" fill="#EF4444" />
      <path d="M3 26.5H10.5V35H7C4.79 35 3 33.21 3 31V26.5Z" fill="#16A34A" />
      <path
        d="M12.8 15.1C12.8 13.8 13.9 12.9 15.5 12.9C17.1 12.9 18.1 13.7 18.1 14.9C18.1 15.9 17.5 16.6 16.5 16.8C17.6 17 18.4 17.8 18.4 19C18.4 20.5 17.2 21.5 15.4 21.5C13.7 21.5 12.5 20.6 12.4 19.2H14.3C14.4 19.8 14.8 20.1 15.5 20.1C16.2 20.1 16.6 19.7 16.6 19C16.6 18.2 16 17.7 15 17.7H14.3V16.3H15C15.9 16.3 16.4 15.8 16.4 15.1C16.4 14.5 15.9 14.2 15.4 14.2C14.8 14.2 14.4 14.5 14.3 15.1H12.8ZM22.4 21.4V15L20.5 16.1V14.4L22.6 13H24.3V21.4H22.4Z"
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
      theme = "auto",
      onCtaClick,
      onSignInClick,
      onDemoSubmit,
      className,
    },
    ref
  ) {
    const reducedMotion = Boolean(useReducedMotion());
    const modalTitleId = useId().replace(/:/g, "");

    const [activeNav, setActiveNav] = useState<string>(navItems[0]?.label ?? "Features");
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [noteChecked, setNoteChecked] = useState(true);
    const [reminderConfirmed, setReminderConfirmed] = useState(false);
    const [taskProgressOverrides, setTaskProgressOverrides] = useState<Record<string, number>>({});
    const [demoModalOpen, setDemoModalOpen] = useState(false);
    const [demoEmail, setDemoEmail] = useState("");
    const [demoSubmitted, setDemoSubmitted] = useState(false);
    const [demoError, setDemoError] = useState("");

    const isAuto = theme === "auto";
    const isDark = theme === "dark";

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
          shell:
            "bg-white dark:bg-zinc-950 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-950 dark:text-zinc-50",
          navText:
            "text-zinc-700 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50",
          navActive: "text-zinc-950 dark:text-zinc-50",
          secondaryBtn:
            "border-zinc-200/90 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
          canvas:
            "bg-[#F9FAFB] dark:bg-zinc-900/90 border-zinc-200/70 dark:border-zinc-800/90",
          dotColor: "rgba(113,113,122,0.2)",
          headlinePrimary: "text-[#0D0D0D] dark:text-zinc-50",
          headlineSecondary: "text-[#9A9A9A] dark:text-zinc-500",
          subheadline: "text-zinc-700 dark:text-zinc-400",
          folderFill: "fill-[#F5F6F8] dark:fill-zinc-900",
          folderStroke: "stroke-zinc-200/90 dark:stroke-zinc-800",
          frostedOverlay:
            "bg-white/70 dark:bg-zinc-900/70 border-white/80 dark:border-zinc-700/60",
          cardInner:
            "bg-white dark:bg-zinc-950/95 border-zinc-100 dark:border-zinc-800/90",
          cardPill: "bg-white/95 dark:bg-zinc-950/80",
          cardTitle: "text-zinc-900 dark:text-zinc-100",
          cardMuted: "text-zinc-500 dark:text-zinc-400",
          tileSurface:
            "bg-gradient-to-b from-white to-[#F2F3F5] dark:from-zinc-800 dark:to-zinc-900 border-white/90 dark:border-zinc-700/80",
          dotMarkFill: "fill-zinc-950 dark:fill-zinc-100",
          progressTrack: "bg-zinc-200/80 dark:bg-zinc-800",
          avatarRing: "ring-white dark:ring-zinc-900",
          timeBadgeIdle:
            "bg-[#E1F4FD] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300",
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
          folderFill: "fill-zinc-900",
          folderStroke: "stroke-zinc-800",
          frostedOverlay: "bg-zinc-900/70 border-zinc-700/60",
          cardInner: "bg-zinc-950/95 border-zinc-800/90",
          cardPill: "bg-zinc-950/80",
          cardTitle: "text-zinc-100",
          cardMuted: "text-zinc-400",
          tileSurface:
            "bg-gradient-to-b from-zinc-800 to-zinc-900 border-zinc-700/80",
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
        navText: "text-zinc-700 hover:text-zinc-950",
        navActive: "text-zinc-950",
        secondaryBtn:
          "border-zinc-200/90 bg-white text-zinc-900 hover:bg-zinc-50",
        canvas: "bg-[#F9FAFB] border-zinc-200/70",
        dotColor: "rgba(113,113,122,0.2)",
        headlinePrimary: "text-[#0D0D0D]",
        headlineSecondary: "text-[#9A9A9A]",
        subheadline: "text-zinc-700",
        folderFill: "fill-[#F5F6F8]",
        folderStroke: "stroke-zinc-200/90",
        frostedOverlay: "bg-white/70 border-white/80",
        cardInner: "bg-white border-zinc-100",
        cardPill: "bg-white/95",
        cardTitle: "text-zinc-900",
        cardMuted: "text-zinc-500",
        tileSurface:
          "bg-gradient-to-b from-white to-[#F2F3F5] border-white/90",
        dotMarkFill: "fill-zinc-950",
        progressTrack: "bg-zinc-200/80",
        avatarRing: "ring-white",
        timeBadgeIdle: "bg-[#E1F4FD] text-[#0284C7]",
        timeBadgeConfirmed: "bg-emerald-500/15 text-emerald-700",
        successHeading: "text-emerald-700",
        modalBg: "bg-white border-zinc-200",
        inputBg:
          "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400",
      };
    }, [isAuto, isDark]);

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
        <motion.header
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: MODERN_EASE }}
          className="relative z-30 flex items-center justify-between px-3 pb-3 pt-1.5 sm:px-5 sm:pb-3.5"
        >
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <BrandDotsMark size={22} dotColorClass={tokens.dotMarkFill} />
            <span className="text-[18px] font-medium tracking-[-0.025em]">
              {brandName}
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
            {navItems.map((item) => {
              const isActive = activeNav === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setActiveNav(item.label)}
                  className={cn(
                    "relative rounded-md px-1 py-0.5 text-[14px] font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    isActive ? tokens.navActive : tokens.navText
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <button
              type="button"
              onClick={onSignInClick}
              className={cn(
                "rounded-md px-2 py-1 text-[14px] font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                tokens.navText
              )}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={handleOpenDemo}
              className={cn(
                "rounded-[12px] border px-5 py-2 text-[14px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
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
        </motion.header>

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: MODERN_EASE }}
              className={cn(
                "mb-3 flex flex-col gap-2 rounded-2xl border p-3 md:hidden",
                tokens.cardInner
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
                  className="flex-1 rounded-lg bg-[#1A75FF] px-3 py-2 text-sm font-medium text-white hover:bg-[#1466E3]"
                >
                  Get demo
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Dotted Hero Canvas */}
        <div
          style={{
            backgroundImage: `radial-gradient(${tokens.dotColor} 1px, transparent 1px)`,
            backgroundSize: "9px 9px",
          }}
          className={cn(
            "relative flex min-h-[560px] w-full flex-col items-center justify-center overflow-hidden rounded-[22px] border px-4 py-16 sm:min-h-[620px] sm:px-8 lg:min-h-[660px]",
            tokens.canvas
          )}
        >
          {/* TOP-LEFT ARTIFACT: Yellow Pinned Sticky Note + Frosted Front Pocket + Blue Checkbox Tile */}
          <div className="pointer-events-auto absolute -left-2 top-8 z-10 hidden md:block lg:left-5 lg:top-10">
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: -24, y: -14, scale: 0.96 }
              }
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.24, ease: MODERN_EASE }}
              className="relative h-[245px] w-[225px]"
            >
              {/* Yellow Sticky Note (tilted +4deg clockwise like reference) */}
              <div className="relative ml-5 h-[192px] w-[198px] rotate-[4deg] rounded-[3px] bg-gradient-to-br from-[#FFF47A] via-[#FEF174] to-[#F9E75E] p-5 pt-6 text-zinc-900 shadow-[0_18px_30px_-12px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.06)]">
                {/* 3D Red Pushpin */}
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 -top-2 flex -translate-x-1/2 flex-col items-center"
                >
                  <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#FF5964] via-[#E11D48] to-[#991B1B] shadow-[0_3px_5px_rgba(185,28,28,0.45)] ring-1 ring-white/40" />
                  <div className="-mt-0.5 h-3 w-[1.5px] rounded-full bg-zinc-500/90" />
                </div>

                <p className="select-none font-serif text-[14.5px] italic leading-[1.42] tracking-[-0.01em] text-zinc-900/90">
                  {stickyNoteText}
                </p>
              </div>

              {/* Translucent Frosted White Sheet Overlapping Bottom-Left of Note */}
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute -left-8 top-[86px] z-10 h-[165px] w-[188px] rotate-[23deg] rounded-[22px] border backdrop-blur-[2px] shadow-[0_18px_34px_-12px_rgba(0,0,0,0.12)]",
                  tokens.frostedOverlay
                )}
              />

              {/* Floating White Squircle Checkbox Tile on Top */}
              <button
                type="button"
                aria-pressed={noteChecked}
                aria-label={
                  noteChecked ? "Mark sticky note incomplete" : "Mark sticky note complete"
                }
                onClick={() => setNoteChecked((prev) => !prev)}
                className={cn(
                  "absolute left-10 top-[134px] z-20 flex h-[76px] w-[76px] items-center justify-center rounded-[21px] border shadow-[0_20px_34px_-8px_rgba(0,0,0,0.18),0_3px_8px_rgba(0,0,0,0.06)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  tokens.tileSurface
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-[10px]",
                    noteChecked
                      ? "bg-[#1A75FF] text-white shadow-[0_4px_10px_rgba(26,117,255,0.4)]"
                      : "border-2 border-zinc-300 bg-transparent text-transparent"
                  )}
                >
                  <Check className="h-5 w-5 stroke-[2.8]" />
                </span>
              </button>
            </motion.div>
          </div>

          {/* TOP-RIGHT ARTIFACT: Reminders Folder + Frosted Front Card + Stopwatch Tile */}
          <div className="pointer-events-auto absolute -right-8 top-8 z-10 hidden md:block lg:-right-2 lg:top-9">
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: 24, y: -14, scale: 0.96 }
              }
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.28, ease: MODERN_EASE }}
              className="relative"
            >
              {/* Main Reminders Folder */}
              <div className="rotate-[11deg]">
                <FolderCardContainer
                  className="w-[248px] px-4 pb-4 pt-6"
                  fillClass={tokens.folderFill}
                  strokeClass={tokens.folderStroke}
                >
                  <div className="mb-2.5 text-left">
                    <span className={cn("text-[14.5px] font-medium", tokens.cardTitle)}>
                      Reminders
                    </span>
                  </div>

                  {/* Subtle Search / Category Pill Bar */}
                  <div
                    className={cn(
                      "mb-2.5 flex h-7 w-full items-center justify-end rounded-full px-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
                      tokens.cardPill
                    )}
                  >
                    <span className={cn("text-[10.5px] font-normal", tokens.cardMuted)}>
                      {reminderConfirmed ? "Confirmed" : "Meetings"}
                    </span>
                  </div>

                  {/* Inner Meeting Card */}
                  <button
                    type="button"
                    onClick={() => setReminderConfirmed((prev) => !prev)}
                    className={cn(
                      "w-full rounded-[14px] border p-3.5 text-left shadow-[0_4px_14px_rgba(0,0,0,0.03)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                      tokens.cardInner
                    )}
                  >
                    <p className={cn("text-[13px] font-medium leading-tight", tokens.cardTitle)}>
                      {reminderTitle}
                    </p>
                    <p className={cn("mt-1 text-[11px]", tokens.cardMuted)}>
                      {reminderSubtitle}
                    </p>
                    <div className="mt-3.5 flex flex-col items-center justify-center gap-1.5">
                      <span className={cn("text-[10.5px] font-medium", tokens.cardTitle)}>
                        Time
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1 text-[11.5px] font-medium tabular-nums",
                          reminderConfirmed ? tokens.timeBadgeConfirmed : tokens.timeBadgeIdle
                        )}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {reminderTime}
                      </span>
                    </div>
                  </button>
                </FolderCardContainer>
              </div>

              {/* Translucent Frosted White Card Overlapping Right Edge */}
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute -right-12 top-[96px] z-20 h-[175px] w-[142px] rotate-[17deg] rounded-[22px] border backdrop-blur-[2px] shadow-[0_18px_32px_-12px_rgba(0,0,0,0.1)]",
                  tokens.frostedOverlay
                )}
              />

              {/* Floating Analog Stopwatch Tile */}
              <div
                className={cn(
                  "absolute -left-14 top-10 z-20 flex h-[76px] w-[76px] -rotate-[5deg] items-center justify-center rounded-[21px] border shadow-[0_20px_34px_-8px_rgba(0,0,0,0.16),0_3px_8px_rgba(0,0,0,0.05)]",
                  tokens.tileSurface
                )}
              >
                <StopwatchIcon />
              </div>
            </motion.div>
          </div>

          {/* BOTTOM-LEFT ARTIFACT: Today's Tasks Folder Card */}
          <div className="pointer-events-auto absolute -bottom-7 left-3 z-10 hidden md:block lg:-bottom-5 lg:left-7">
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: -20, y: 24, scale: 0.96 }
              }
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.32, ease: MODERN_EASE }}
              className="-rotate-[2deg]"
            >
              <FolderCardContainer
                className="w-[292px] px-4 pb-6 pt-7"
                fillClass={tokens.folderFill}
                strokeClass={tokens.folderStroke}
              >
                <div className="mb-3 text-left">
                  <span className={cn("text-[15.5px] font-medium", tokens.cardTitle)}>
                    Today&apos;s tasks
                  </span>
                </div>

                <div className="space-y-2.5">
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
                          "w-full rounded-[13px] border p-3 text-left shadow-[0_2px_8px_rgba(0,0,0,0.025)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                          tokens.cardInner
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] text-[10.5px] font-semibold text-white",
                                task.badgeColor === "coral" ? "bg-[#F04E2B]" : "bg-[#00A859]"
                              )}
                            >
                              {task.badge}
                            </span>
                            <span
                              className={cn(
                                "truncate text-[12px] font-medium",
                                tokens.cardTitle
                              )}
                            >
                              {task.title}
                            </span>
                          </div>
                          <div className="flex shrink-0 -space-x-1.5">
                            <span
                              className={cn(
                                "flex h-6 w-6 items-center justify-center rounded-full bg-amber-200/90 text-[9px] font-bold text-amber-900 ring-1.5",
                                tokens.avatarRing
                              )}
                            >
                              {task.avatars[0]}
                            </span>
                            <span
                              className={cn(
                                "flex h-6 w-6 items-center justify-center rounded-full bg-sky-200/90 text-[9px] font-bold text-sky-900 ring-1.5",
                                tokens.avatarRing
                              )}
                            >
                              {task.avatars[1]}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-3">
                          <span className={cn("shrink-0 text-[10.5px]", tokens.cardMuted)}>
                            {task.date}
                          </span>
                          <div
                            className={cn(
                              "relative h-[5px] flex-1 overflow-hidden rounded-full",
                              tokens.progressTrack
                            )}
                          >
                            <div
                              style={{ width: `${hasOverflow ? 78 : barWidth}%` }}
                              className="h-full rounded-full bg-[#0FB5EE]"
                            />
                            {hasOverflow && (
                              <div className="absolute right-0 top-0 h-full w-[19%] rounded-full bg-[#F04E2B]" />
                            )}
                          </div>
                          <span
                            className={cn(
                              "shrink-0 text-[11px] font-medium tabular-nums",
                              tokens.cardTitle
                            )}
                          >
                            {currentProgress}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </FolderCardContainer>
            </motion.div>
          </div>

          {/* BOTTOM-RIGHT ARTIFACT: 100+ Integrations Folder Card */}
          <div className="pointer-events-auto absolute -bottom-7 right-3 z-10 hidden md:block lg:-bottom-6 lg:right-8">
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: 20, y: 24, scale: 0.96 }
              }
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.36, ease: MODERN_EASE }}
              className="rotate-[3.5deg]"
            >
              <FolderCardContainer
                className="w-[292px] px-4 pb-7 pt-7"
                fillClass={tokens.folderFill}
                strokeClass={tokens.folderStroke}
              >
                <div className="mb-4 text-left">
                  <span className={cn("text-[15.5px] font-medium", tokens.cardTitle)}>
                    100+ Integrations
                  </span>
                </div>

                <div className="flex items-center justify-center -space-x-2 pb-2 pt-1">
                  {/* Left Mail Tile */}
                  <div
                    className={cn(
                      "relative z-10 flex h-[78px] w-[78px] translate-y-2 -rotate-[8deg] items-center justify-center rounded-[20px] border shadow-[0_16px_28px_-8px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.05)]",
                      tokens.tileSurface
                    )}
                  >
                    <IntegrationMailSvg />
                  </div>

                  {/* Center Hub Tile (front z-20) */}
                  <div
                    className={cn(
                      "relative z-20 flex h-[82px] w-[82px] -translate-y-1 rotate-[1deg] items-center justify-center rounded-[21px] border shadow-[0_18px_32px_-8px_rgba(0,0,0,0.18),0_3px_8px_rgba(0,0,0,0.06)]",
                      tokens.tileSurface
                    )}
                  >
                    <IntegrationHubSvg />
                  </div>

                  {/* Right Calendar Tile */}
                  <div
                    className={cn(
                      "relative z-10 flex h-[78px] w-[78px] translate-y-3 rotate-[11deg] items-center justify-center rounded-[20px] border shadow-[0_16px_28px_-8px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.05)]",
                      tokens.tileSurface
                    )}
                  >
                    <IntegrationCalendarSvg />
                  </div>
                </div>
              </FolderCardContainer>
            </motion.div>
          </div>

          {/* CENTER FOCAL HERO CONTENT — Orchestrated First-Load Modern Entrance */}
          <div className="relative z-20 mx-auto flex max-w-[680px] flex-col items-center text-center">
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 12, scale: 0.9, filter: "blur(6px)" }
              }
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.55, delay: 0.08, ease: MODERN_EASE }}
            >
              <CenterAppIconTile isDark={isDark} isAuto={isAuto} />
            </motion.div>

            <h1 className="mt-7 text-[36px] font-normal leading-[1.09] tracking-[-0.03em] sm:text-[52px] lg:text-[64px]">
              <motion.span
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 18, filter: "blur(8px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.6, delay: 0.16, ease: MODERN_EASE }}
                className={cn("block", tokens.headlinePrimary)}
              >
                {headlinePrimary}
              </motion.span>
              <motion.span
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 18, filter: "blur(8px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.6, delay: 0.24, ease: MODERN_EASE }}
                className={cn("block", tokens.headlineSecondary)}
              >
                {headlineSecondary}
              </motion.span>
            </h1>

            <motion.p
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.32, ease: MODERN_EASE }}
              className={cn(
                "mt-5 max-w-[460px] text-[14.5px] font-normal leading-relaxed sm:text-[15.5px]",
                tokens.subheadline
              )}
            >
              {subheadline}
            </motion.p>

            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.4, ease: MODERN_EASE }}
              className="mt-7"
            >
              <button
                type="button"
                onClick={handleOpenDemo}
                className="inline-flex items-center gap-2 rounded-[11px] bg-[#1A75FF] px-6 py-3 text-[14px] font-medium text-white shadow-[0_10px_22px_-6px_rgba(26,117,255,0.5),inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-[#1267E6] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
              >
                {ctaLabel}
              </button>
            </motion.div>

            {/* Compact Mobile Preview Cards */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.44, ease: MODERN_EASE }}
              className="mt-10 grid w-full max-w-md grid-cols-1 gap-3 text-left sm:grid-cols-2 md:hidden"
            >
              <div className={cn("rounded-2xl border p-3.5 shadow-sm", tokens.cardInner)}>
                <p className={cn("text-xs font-semibold", tokens.cardTitle)}>
                  {reminderTitle}
                </p>
                <p className={cn("mt-0.5 text-[11px]", tokens.cardMuted)}>
                  {reminderSubtitle}
                </p>
                <span
                  className={cn(
                    "mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-medium tabular-nums",
                    tokens.timeBadgeIdle
                  )}
                >
                  <Clock className="h-3 w-3" />
                  {reminderTime}
                </span>
              </div>
              <div className={cn("rounded-2xl border p-3.5 shadow-sm", tokens.cardInner)}>
                <p className={cn("text-xs font-semibold", tokens.cardTitle)}>
                  Today&apos;s tasks
                </p>
                <p className={cn("mt-1 truncate text-[11px]", tokens.cardMuted)}>
                  {tasks[0]?.title}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <div
                    className={cn(
                      "h-1.5 flex-1 overflow-hidden rounded-full",
                      tokens.progressTrack
                    )}
                  >
                    <div className="h-full w-[60%] rounded-full bg-[#0FB5EE]" />
                  </div>
                  <span
                    className={cn("text-[10px] font-medium tabular-nums", tokens.cardMuted)}
                  >
                    60%
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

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
                  transition={{ duration: 0.22, ease: MODERN_EASE }}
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
                        className="mt-3 rounded-lg bg-[#1A75FF] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1267E6]"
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
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1A75FF] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1267E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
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
