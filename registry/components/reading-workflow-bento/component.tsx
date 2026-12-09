"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import {
  Archive,
  Clock,
  MapPin,
  Sparkles,
  PlusSquare,
  Highlighter,
  Search,
  Tag,
  Check,
  Bookmark,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ReadingWorkflowTheme = "auto" | "light" | "dark";

export interface ReadingWorkflowBentoProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Top section heading */
  heading?: string;
  /** Product/brand name inserted into editorial copy */
  brandName?: string;
  /** Initial weekly articles reading goal (1–12) */
  initialGoal?: number;
  /** Enable ambient micro-animations across cards */
  autoPlay?: boolean;
  /** Color theme mode */
  theme?: ReadingWorkflowTheme;
}

interface ReminderItem {
  id: string;
  label: string;
  kind: "time" | "location";
  lightClass: string;
  darkClass: string;
  autoClass: string;
  iconBg: string;
}

const REMINDERS: ReminderItem[] = [
  {
    id: "wake",
    label: "AFTER WAKING UP",
    kind: "time",
    lightClass: "bg-[#F7EBDD] text-[#9E632E]",
    darkClass: "bg-[#33281D] text-[#F2B67D]",
    autoClass: "bg-[#F7EBDD] text-[#9E632E] dark:bg-[#33281D] dark:text-[#F2B67D]",
    iconBg: "#E68A3E",
  },
  {
    id: "transit",
    label: "AT A PUBLIC TRANSPORT STOP",
    kind: "location",
    lightClass: "bg-[#FBE9E7] text-[#B56A6A]",
    darkClass: "bg-[#362222] text-[#F0A8A8]",
    autoClass: "bg-[#FBE9E7] text-[#B56A6A] dark:bg-[#362222] dark:text-[#F0A8A8]",
    iconBg: "#E68585",
  },
  {
    id: "lunch",
    label: "AT LUNCHTIME",
    kind: "time",
    lightClass: "bg-[#D9ECD9] text-[#2F7D43]",
    darkClass: "bg-[#1E3224] text-[#8AD99B]",
    autoClass: "bg-[#D9ECD9] text-[#2F7D43] dark:bg-[#1E3224] dark:text-[#8AD99B]",
    iconBg: "#49AE60",
  },
  {
    id: "cafe",
    label: "AT MY FAVORITE CAFE",
    kind: "location",
    lightClass: "bg-[#EFE5DA] text-[#8C694B]",
    darkClass: "bg-[#302821] text-[#DFBA99]",
    autoClass: "bg-[#EFE5DA] text-[#8C694B] dark:bg-[#302821] dark:text-[#DFBA99]",
    iconBg: "#C79870",
  },
  {
    id: "bedtime",
    label: "BEFORE BEDTIME",
    kind: "time",
    lightClass: "bg-[#E6EAF8] text-[#485AA6]",
    darkClass: "bg-[#21263B] text-[#A6B5F2]",
    autoClass: "bg-[#E6EAF8] text-[#485AA6] dark:bg-[#21263B] dark:text-[#A6B5F2]",
    iconBg: "#6A7FD7",
  },
];

const TAG_ROW_ONE = [
  "MARKETING",
  "SWIFT",
  "RUNNING",
  "HIRING",
  "PRODUCT",
  "STRATEGY",
];

const TAG_ROW_TWO = [
  "DESIGN",
  "WOODWORKING",
  "FINANCE",
  "COOKING",
  "AI TOOLS",
  "ESSAYS",
];

const WEEKLY_DATA = [
  { week: "SEP 7", count: 3 },
  { week: "SEP 14", count: 2 },
  { week: "SEP 21", count: 5 },
  { week: "SEP 28", count: 7 },
  { week: "OCT 5", count: 8 },
  { week: "OCT 12", count: 6 },
  { week: "OCT 19", count: 5 },
];

const GOAL_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const GOAL_SEQUENCE = [3, 7, 5, 8];

const MORE_FEATURES = [
  { id: "search", label: "SMART SEARCH", icon: "search" as const },
  { id: "insights", label: "READING INSIGHTS", icon: "insights" as const },
  { id: "ios", label: "IOS EXTENSION", icon: "ios" as const },
  { id: "highlights", label: "HIGHLIGHTS", icon: "highlights" as const },
  { id: "sync", label: "SYNC TO NOTES", icon: "sync" as const },
];

function SpectaclesMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="11"
        cy="13"
        r="6.25"
        stroke="#221E1D"
        strokeWidth="2.6"
        fill="none"
      />
      <circle
        cx="29"
        cy="13"
        r="6.25"
        stroke="#221E1D"
        strokeWidth="2.6"
        fill="none"
      />
      <path
        d="M17.25 12.2C18.3 11 21.7 11 22.75 12.2"
        stroke="#221E1D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M4.75 12.5L2 11.2M35.25 12.5L38 11.2"
        stroke="#221E1D"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="9.2" cy="11.2" r="1.15" fill="#221E1D" />
      <circle cx="27.2" cy="11.2" r="1.15" fill="#221E1D" />
    </svg>
  );
}

function MiniArticleDoc({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-9 w-7 flex-col justify-center gap-1 rounded-[5px] border border-[#E5E3DB] bg-white px-1.5 py-1.5 shadow-sm",
        className
      )}
    >
      <div className="h-[3px] w-2.5 rounded-full bg-neutral-400" />
      <div className="h-[2.5px] w-full rounded-full bg-neutral-300" />
      <div className="h-[2.5px] w-full rounded-full bg-neutral-300" />
      <div className="h-[2.5px] w-3/4 rounded-full bg-neutral-300" />
    </div>
  );
}

function MoreFeatureIcon({
  type,
  className,
}: {
  type: "search" | "insights" | "ios" | "highlights" | "sync";
  className?: string;
}) {
  if (type === "search") {
    return <Search className={className} strokeWidth={1.9} />;
  }
  if (type === "insights") {
    return <Sparkles className={className} strokeWidth={1.9} />;
  }
  if (type === "ios") {
    return <PlusSquare className={className} strokeWidth={1.9} />;
  }
  if (type === "highlights") {
    return <Highlighter className={className} strokeWidth={1.9} />;
  }
  return <Bookmark className={className} strokeWidth={1.9} />;
}

export const ReadingWorkflowBento = React.forwardRef<
  HTMLElement,
  ReadingWorkflowBentoProps
>(
  (
    {
      heading = "How it works",
      brandName = "Folio",
      initialGoal = 7,
      autoPlay = true,
      theme = "auto",
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ""), [rawId]);
    const prefersReducedMotion = useReducedMotion();
    const shouldAnimate = autoPlay && !prefersReducedMotion;

    const clampedInitialGoal = Math.min(
      12,
      Math.max(1, Math.round(Number.isFinite(initialGoal) ? initialGoal : 7))
    );

    const [goal, setGoal] = useState<number>(clampedInitialGoal);
    const [goalInteracted, setGoalInteracted] = useState(false);

    const [reminderIndex, setReminderIndex] = useState(0);
    const [reminderPaused, setReminderPaused] = useState(false);

    const [archivePhase, setArchivePhase] = useState<"idle" | "drifting" | "gone">("idle");
    const [keptPrecious, setKeptPrecious] = useState(false);

    const [tagsPaused, setTagsPaused] = useState(false);
    const [selectedTag, setSelectedTag] = useState<string | null>(null);

    const [activeWeekIndex, setActiveWeekIndex] = useState<number>(4);

    const [completedDots, setCompletedDots] = useState<number>(3);
    const [celebratingDot, setCelebratingDot] = useState<number | null>(null);

    const [syncPulseKey, setSyncPulseKey] = useState<number>(0);

    useEffect(() => {
      setGoal(clampedInitialGoal);
      setGoalInteracted(false);
    }, [clampedInitialGoal]);

    // Ambient goal ticker cycle
    useEffect(() => {
      if (!shouldAnimate || goalInteracted) return;
      let step = GOAL_SEQUENCE.indexOf(clampedInitialGoal);
      if (step < 0) step = 0;
      const timer = window.setInterval(() => {
        step = (step + 1) % GOAL_SEQUENCE.length;
        setGoal(GOAL_SEQUENCE[step]);
      }, 2800);
      return () => window.clearInterval(timer);
    }, [shouldAnimate, goalInteracted, clampedInitialGoal]);

    // Ambient vertical reminder carousel
    useEffect(() => {
      if (!shouldAnimate || reminderPaused) return;
      const timer = window.setInterval(() => {
        setReminderIndex((prev) => (prev + 1) % REMINDERS.length);
      }, 2400);
      return () => window.clearInterval(timer);
    }, [shouldAnimate, reminderPaused]);

    // Ambient archive drift & fade sequence
    useEffect(() => {
      if (!shouldAnimate || keptPrecious) {
        setArchivePhase("idle");
        return;
      }
      let cancelled = false;
      const runCycle = () => {
        if (cancelled) return;
        setArchivePhase("idle");
        window.setTimeout(() => {
          if (!cancelled) setArchivePhase("drifting");
        }, 1200);
        window.setTimeout(() => {
          if (!cancelled) setArchivePhase("gone");
        }, 2500);
      };
      runCycle();
      const timer = window.setInterval(runCycle, 4400);
      return () => {
        cancelled = true;
        window.clearInterval(timer);
      };
    }, [shouldAnimate, keptPrecious]);

    // Ambient celebration dot progression
    useEffect(() => {
      if (!shouldAnimate) return;
      const timer = window.setInterval(() => {
        setCompletedDots((prev) => {
          const next = prev >= 7 ? 3 : prev + 1;
          setCelebratingDot(next - 1);
          window.setTimeout(() => setCelebratingDot(null), 650);
          return next;
        });
      }, 2600);
      return () => window.clearInterval(timer);
    }, [shouldAnimate]);

    // Isolated theme token sets (no unguarded dark: bleed in forced light mode)
    const isLight = theme === "light";
    const isDark = theme === "dark";

    const sectionTextClass = isLight
      ? "text-[#36302E]"
      : isDark
        ? "text-[#F4F1EA]"
        : "text-[#36302E] dark:text-[#F4F1EA]";

    const headingMutedClass = isLight
      ? "text-[#8B8784]"
      : isDark
        ? "text-[#9E9A93]"
        : "text-[#8B8784] dark:text-[#9E9A93]";

    const cardSurfaceClass = isLight
      ? "bg-[#F5F4EE] border-[#EAE8DF]"
      : isDark
        ? "bg-[#1C1B18] border-[#2C2A25]"
        : "bg-[#F5F4EE] border-[#EAE8DF] dark:bg-[#1C1B18] dark:border-[#2C2A25]";

    const cardMutedLabelClass = isLight
      ? "text-[#4D4744]"
      : isDark
        ? "text-[#B8B3AA]"
        : "text-[#4D4744] dark:text-[#B8B3AA]";

    const subTextClass = isLight
      ? "text-[#6E6966]"
      : isDark
        ? "text-[#9E9A93]"
        : "text-[#6E6966] dark:text-[#9E9A93]";

    const baselineBorderClass = isLight
      ? "border-[#E3E1D8]"
      : isDark
        ? "border-[#2F2D27]"
        : "border-[#E3E1D8] dark:border-[#2F2D27]";

    const roofFillClass = isLight
      ? "fill-[#F5F4EE]"
      : isDark
        ? "fill-[#1C1B18]"
        : "fill-[#F5F4EE] dark:fill-[#1C1B18]";

    const dottedLineStrokeClass = isLight
      ? "stroke-[#CBC8BE]"
      : isDark
        ? "stroke-[#444038]"
        : "stroke-[#CBC8BE] dark:stroke-[#444038]";

    const tileBgClass = isLight
      ? "bg-white border-[#E8E6DE]"
      : isDark
        ? "bg-[#262420] border-[#38352E]"
        : "bg-white border-[#E8E6DE] dark:bg-[#262420] dark:border-[#38352E]";

    const dotFilledClass = isLight
      ? "bg-[#ABA8A2] border-[#ABA8A2]"
      : isDark
        ? "bg-[#7C7870] border-[#7C7870]"
        : "bg-[#ABA8A2] border-[#ABA8A2] dark:bg-[#7C7870] dark:border-[#7C7870]";

    const dotEmptyClass = isLight
      ? "bg-transparent border-[#C2BFB8]"
      : isDark
        ? "bg-transparent border-[#4B4840]"
        : "bg-transparent border-[#C2BFB8] dark:border-[#4B4840]";

    const visibleReminders = [
      REMINDERS[reminderIndex % REMINDERS.length],
      REMINDERS[(reminderIndex + 1) % REMINDERS.length],
    ];

    const goalIndex = GOAL_VALUES.indexOf(goal);
    const goalItemStep = 58;
    const goalOffsetX = -(goalIndex * goalItemStep + goalItemStep / 2);

    const handleDotClick = (index: number) => {
      const nextCount = index + 1;
      setCompletedDots(nextCount);
      setCelebratingDot(index);
      window.setTimeout(() => setCelebratingDot(null), 650);
    };

    return (
      <section
        ref={ref}
        aria-labelledby={`${uid}-heading`}
        className={cn(
          "w-full max-w-[880px] mx-auto px-4 py-6 sm:px-6",
          sectionTextClass,
          className
        )}
        {...rest}
      >
        <style>{`
          @keyframes rwb-marquee-left-${uid} {
            0% { transform: translate3d(0, 0, 0); }
            100% { transform: translate3d(-50%, 0, 0); }
          }
          .rwb-track-1-${uid} {
            animation: rwb-marquee-left-${uid} 22s linear infinite;
          }
          .rwb-track-2-${uid} {
            animation: rwb-marquee-left-${uid} 27s linear infinite;
            animation-delay: -6s;
          }
          .rwb-paused {
            animation-play-state: paused;
          }
        `}</style>

        {/* Section Heading */}
        <h2
          id={`${uid}-heading`}
          className={cn(
            "mb-6 text-center font-serif text-[26px] sm:text-[30px] font-bold tracking-[-0.02em]",
            headingMutedClass
          )}
        >
          {heading}
        </h2>

        <div className="flex flex-col gap-5">
          {/* ROW 1: Full-Width Gabled / Envelope Connect Card */}
          <div className="relative pt-11 sm:pt-13">
            {/* Gable roof SVG cap seamlessly joined with card body */}
            <svg
              viewBox="0 0 880 64"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-12 sm:h-14 w-full"
            >
              <path
                d="M0 64 L0 58 Q0 46 14 42 L426 3 Q440 0 454 3 L866 42 Q880 46 880 58 L880 64 Z"
                className={roofFillClass}
              />
            </svg>

            <div
              className={cn(
                "relative -mt-[1px] rounded-b-[24px] px-6 pb-8 pt-4 sm:px-9 sm:pb-9",
                isLight
                  ? "bg-[#F5F4EE]"
                  : isDark
                    ? "bg-[#1C1B18]"
                    : "bg-[#F5F4EE] dark:bg-[#1C1B18]"
              )}
            >
              {/* Sync Diagram Area */}
              <div className="relative mb-6 flex h-24 sm:h-28 items-center justify-between">
                {/* Dotted diagonal connector lines */}
                <svg
                  viewBox="0 0 800 110"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <line
                    x1="54"
                    y1="74"
                    x2="365"
                    y2="24"
                    strokeWidth="1.5"
                    strokeDasharray="2.5 3.5"
                    className={dottedLineStrokeClass}
                  />
                  <line
                    x1="746"
                    y1="74"
                    x2="435"
                    y2="24"
                    strokeWidth="1.5"
                    strokeDasharray="2.5 3.5"
                    className={dottedLineStrokeClass}
                  />
                </svg>

                {/* Animated flying article from Left source */}
                {shouldAnimate && (
                  <motion.div
                    key={`left-doc-${syncPulseKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10"
                    initial={{ left: "10%", top: "56%", opacity: 0, scale: 0.9 }}
                    animate={{
                      left: ["10%", "28%", "45%"],
                      top: ["56%", "34%", "14%"],
                      opacity: [0, 1, 1, 0],
                      scale: [0.9, 1, 0.72],
                    }}
                    transition={{
                      duration: 3.1,
                      repeat: Infinity,
                      repeatDelay: 0.6,
                      ease: "easeInOut",
                    }}
                  >
                    <MiniArticleDoc />
                  </motion.div>
                )}

                {/* Animated flying article from Right source */}
                {shouldAnimate && (
                  <motion.div
                    key={`right-doc-${syncPulseKey}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10"
                    initial={{ right: "10%", top: "56%", opacity: 0, scale: 0.9 }}
                    animate={{
                      right: ["10%", "28%", "45%"],
                      top: ["56%", "34%", "14%"],
                      opacity: [0, 1, 1, 0],
                      scale: [0.9, 1, 0.72],
                    }}
                    transition={{
                      duration: 3.1,
                      delay: 0.35,
                      repeat: Infinity,
                      repeatDelay: 0.6,
                      ease: "easeInOut",
                    }}
                  >
                    <MiniArticleDoc />
                  </motion.div>
                )}

                {/* Left Source Tile (Readlist) */}
                <button
                  type="button"
                  onClick={() => setSyncPulseKey((k) => k + 1)}
                  aria-label="Sync from Readlist"
                  className={cn(
                    "relative z-20 mt-10 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[12px] border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCD834] cursor-pointer",
                    tileBgClass
                  )}
                >
                  <span className="font-serif text-[22px] font-bold leading-none">
                    R
                  </span>
                </button>

                {/* Center Brand Hub Icon */}
                <motion.div
                  className="relative z-20 -mt-10 sm:-mt-12 flex h-14 w-14 sm:h-[60px] sm:w-[60px] items-center justify-center rounded-[15px] bg-[#FCD834] shadow-md"
                  animate={
                    shouldAnimate
                      ? { scale: [1, 1.04, 1] }
                      : { scale: 1 }
                  }
                  transition={{
                    duration: 3.7,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <SpectaclesMark className="h-7 w-10" />
                </motion.div>

                {/* Right Source Tile (Stash) */}
                <button
                  type="button"
                  onClick={() => setSyncPulseKey((k) => k + 1)}
                  aria-label="Sync from Stash"
                  className={cn(
                    "relative z-20 mt-10 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[12px] border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCD834] cursor-pointer",
                    tileBgClass
                  )}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-b-[11px] rounded-t-[5px] bg-[#E53B48] text-white">
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      className="h-3.5 w-3.5"
                    >
                      <path
                        d="M4 6.25L8 10.25L12 6.25"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>
              </div>

              {/* Card 1 Editorial Headline */}
              <h3 className="max-w-[740px] font-serif text-[23px] sm:text-[29px] font-bold leading-[1.2] tracking-[-0.02em]">
                Simply connect your Readlist or Stash account — or start fresh
                with {brandName}
              </h3>
            </div>
          </div>

          {/* ROW 2: Goal Ticker (7 cols) + Gentle Reminders (5 cols) */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* Card 2: Weekly Reading Goal Picker */}
            <div
              className={cn(
                "flex flex-col justify-between rounded-[24px] border p-6 sm:p-8 md:col-span-7 min-h-[285px]",
                cardSurfaceClass
              )}
            >
              <div className="flex flex-1 flex-col items-center justify-center py-4">
                {/* Horizontal Masked Number Wheel */}
                <div
                  role="radiogroup"
                  aria-label="Weekly articles reading goal"
                  className="relative h-20 w-full max-w-[310px] overflow-hidden"
                  style={{
                    WebkitMaskImage:
                      "linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)",
                    maskImage:
                      "linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)",
                  }}
                >
                  {/* Stationary Yellow Highlight Disc */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[60px] w-[60px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FCD834]"
                  />

                  {/* Static anchor at horizontal center */}
                  <div className="absolute left-1/2 top-0 flex h-full items-center">
                    <motion.div
                      className="flex items-center"
                      animate={{ x: goalOffsetX }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 260, damping: 28 }
                      }
                    >
                      {GOAL_VALUES.map((num) => {
                        const dist = Math.abs(num - goal);
                        const isActive = num === goal;
                        const opacity = isActive
                          ? 1
                          : dist === 1
                            ? 0.65
                            : dist === 2
                              ? 0.32
                              : 0.14;
                        return (
                          <button
                            key={num}
                            type="button"
                            role="radio"
                            aria-checked={isActive}
                            aria-label={`${num} articles per week`}
                            onClick={() => {
                              setGoalInteracted(true);
                              setGoal(num);
                            }}
                            style={{
                              width: `${goalItemStep}px`,
                              opacity,
                            }}
                            className={cn(
                              "relative z-10 flex h-16 shrink-0 items-center justify-center font-sans text-[34px] font-bold tabular-nums leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCD834] rounded-full cursor-pointer",
                              isActive ? "text-[#221E1D]" : sectionTextClass
                            )}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </motion.div>
                  </div>
                </div>

                <span
                  className={cn(
                    "mt-3 font-sans text-[11px] font-semibold tracking-[0.1em] uppercase",
                    cardMutedLabelClass
                  )}
                >
                  ARTICLES PER WEEK
                </span>
              </div>

              <h3 className="mt-4 font-serif text-[23px] sm:text-[26px] font-bold leading-[1.2] tracking-[-0.02em]">
                Set a realistic reading goal for yourself
              </h3>
            </div>

            {/* Card 3: Gentle Contextual Reminders */}
            <div
              onMouseEnter={() => setReminderPaused(true)}
              onMouseLeave={() => setReminderPaused(false)}
              className={cn(
                "flex flex-col justify-between rounded-[24px] border p-6 sm:p-8 md:col-span-5 min-h-[285px]",
                cardSurfaceClass
              )}
            >
              <div>
                <span
                  className={cn(
                    "block font-sans text-[11px] font-bold tracking-[0.09em] uppercase",
                    cardMutedLabelClass
                  )}
                >
                  REMIND ME
                </span>

                {/* Vertical Animated Pills Viewport */}
                <div className="relative mt-4 h-[106px] overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={reminderIndex}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1, y: 0 }
                          : { opacity: 0, y: 28 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -28 }
                      }
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-col gap-2.5"
                    >
                      {visibleReminders.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setReminderIndex(
                              (prev) => (prev + 1) % REMINDERS.length
                            )
                          }
                          style={{ opacity: idx === 1 ? 0.88 : 1 }}
                          className={cn(
                            "inline-flex w-fit max-w-full items-center gap-2 rounded-full px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCD834] cursor-pointer",
                            isLight
                              ? item.lightClass
                              : isDark
                                ? item.darkClass
                                : item.autoClass
                          )}
                        >
                          <span
                            style={{ backgroundColor: item.iconBg }}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                          >
                            {item.kind === "time" ? (
                              <Clock className="h-3 w-3" strokeWidth={2.5} />
                            ) : (
                              <MapPin className="h-3 w-3" strokeWidth={2.5} />
                            )}
                          </span>
                          <span className="truncate font-sans text-[10px] font-bold tracking-[0.07em] uppercase">
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <h3 className="mt-2 font-serif text-[23px] sm:text-[26px] font-bold leading-[1.2] tracking-[-0.02em]">
                Get a gentle reminder when you want. Or where you want
              </h3>
            </div>
          </div>

          {/* ROW 3: Auto-Archive (5 cols) + Smart Tags Marquee (7 cols) */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* Card 4: Auto-Archive Unread Articles */}
            <div
              className={cn(
                "relative flex flex-col justify-between rounded-[24px] border p-6 sm:p-8 md:col-span-5 min-h-[295px] overflow-hidden",
                cardSurfaceClass
              )}
            >
              {/* Animated Archive Badge */}
              <div className="relative mb-5 h-14 w-full">
                <motion.button
                  type="button"
                  onClick={() => setKeptPrecious((prev) => !prev)}
                  aria-pressed={keptPrecious}
                  aria-label={
                    keptPrecious
                      ? "Article pinned as precious"
                      : "Pin article to keep from auto-archiving"
                  }
                  animate={
                    keptPrecious || prefersReducedMotion
                      ? { x: 0, opacity: 1, scale: 1 }
                      : archivePhase === "idle"
                        ? { x: 0, opacity: 1, scale: 1 }
                        : archivePhase === "drifting"
                          ? { x: 108, opacity: 0.42, scale: 0.96 }
                          : { x: 148, opacity: 0, scale: 0.9 }
                  }
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#FCD834] text-[#6E5B10] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36302E] cursor-pointer"
                >
                  <Archive className="h-6 w-6" strokeWidth={2.2} />
                </motion.button>
              </div>

              <div className="relative">
                <h3 className="font-serif text-[23px] sm:text-[26px] font-bold leading-[1.2] tracking-[-0.02em]">
                  Archive unread articles automatically, 1 month after adding
                </h3>

                {/* Curved dashed pointer + italic side-note */}
                <div className="mt-2 flex items-start justify-end gap-1.5">
                  <svg
                    viewBox="0 0 74 28"
                    fill="none"
                    aria-hidden="true"
                    className={cn(
                      "-mt-3 h-7 w-16 shrink-0",
                      dottedLineStrokeClass
                    )}
                  >
                    <path
                      d="M70 22 C50 4, 24 4, 5 15"
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M9 10 L4 15.5 L11 17"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <button
                    type="button"
                    onClick={() => setKeptPrecious((prev) => !prev)}
                    className={cn(
                      "text-right font-serif text-[13px] italic leading-[1.25] focus-visible:outline-none focus-visible:underline cursor-pointer",
                      keptPrecious ? "font-semibold underline" : subTextClass
                    )}
                  >
                    {keptPrecious
                      ? "kept as your precious"
                      : "or keep them if they are your precious"}
                  </button>
                </div>
              </div>
            </div>

            {/* Card 5: Smart Tags Dual-Row Marquee */}
            <div
              onMouseEnter={() => setTagsPaused(true)}
              onMouseLeave={() => setTagsPaused(false)}
              className={cn(
                "flex flex-col justify-between rounded-[24px] border py-6 sm:py-8 md:col-span-7 min-h-[295px] overflow-hidden",
                cardSurfaceClass
              )}
            >
              {/* Dual Marquee Tracks */}
              <div className="flex flex-col gap-3.5 overflow-hidden py-1">
                {/* Row 1 */}
                <div className="flex w-max">
                  <div
                    className={cn(
                      "flex shrink-0 items-center gap-3 pr-3",
                      shouldAnimate && `rwb-track-1-${uid}`,
                      (tagsPaused || !shouldAnimate) && "rwb-paused"
                    )}
                  >
                    {[...TAG_ROW_ONE, ...TAG_ROW_ONE].map((tag, idx) => {
                      const isSelected = selectedTag === tag;
                      return (
                        <button
                          key={`r1-${idx}-${tag}`}
                          type="button"
                          onClick={() =>
                            setSelectedTag((curr) =>
                              curr === tag ? null : tag
                            )
                          }
                          className={cn(
                            "inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#FCD834] px-5 py-3 text-[#2B2516] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B2516] cursor-pointer",
                            isSelected && "ring-2 ring-[#2B2516]"
                          )}
                        >
                          <Tag
                            className="h-4 w-4 text-[#8E7718] fill-[#8E7718]"
                            strokeWidth={1.8}
                          />
                          <span className="font-sans text-[12px] font-bold tracking-[0.07em] uppercase">
                            {tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 2 */}
                <div className="flex w-max">
                  <div
                    className={cn(
                      "flex shrink-0 items-center gap-3 pr-3",
                      shouldAnimate && `rwb-track-2-${uid}`,
                      (tagsPaused || !shouldAnimate) && "rwb-paused"
                    )}
                  >
                    {[...TAG_ROW_TWO, ...TAG_ROW_TWO].map((tag, idx) => {
                      const isSelected = selectedTag === tag;
                      return (
                        <button
                          key={`r2-${idx}-${tag}`}
                          type="button"
                          onClick={() =>
                            setSelectedTag((curr) =>
                              curr === tag ? null : tag
                            )
                          }
                          className={cn(
                            "inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#FCD834] px-5 py-3 text-[#2B2516] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B2516] cursor-pointer",
                            isSelected && "ring-2 ring-[#2B2516]"
                          )}
                        >
                          <Tag
                            className="h-4 w-4 text-[#8E7718] fill-[#8E7718]"
                            strokeWidth={1.8}
                          />
                          <span className="font-sans text-[12px] font-bold tracking-[0.07em] uppercase">
                            {tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <h3 className="mt-6 px-6 sm:px-8 font-serif text-[23px] sm:text-[26px] font-bold leading-[1.2] tracking-[-0.02em]">
                Automatically organize articles with {brandName}&apos;s smart
                tags
              </h3>
            </div>
          </div>

          {/* ROW 4: Weekly Habit Bar Chart (7 cols) + Celebrate Dots (5 cols) */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* Card 6: Build a Reading Habit Chart */}
            <div
              className={cn(
                "flex flex-col justify-between rounded-[24px] border p-6 sm:p-8 md:col-span-7 min-h-[295px] overflow-hidden",
                cardSurfaceClass
              )}
            >
              <div>
                <span
                  className={cn(
                    "block font-sans text-[11px] font-bold tracking-[0.09em] uppercase",
                    cardMutedLabelClass
                  )}
                >
                  ARTICLES READ, WEEKLY
                </span>

                {/* Weekly Bars */}
                <div
                  role="list"
                  aria-label="Weekly articles read chart"
                  className={cn(
                    "mt-3 grid grid-cols-7 items-end gap-2 sm:gap-3 border-b pb-0",
                    baselineBorderClass
                  )}
                >
                  {WEEKLY_DATA.map((item, idx) => {
                    const heightPct = Math.round((item.count / 8) * 100);
                    const isFocused = activeWeekIndex === idx;
                    return (
                      <div
                        key={item.week}
                        role="listitem"
                        className="flex flex-col items-center"
                      >
                        <span
                          className={cn(
                            "mb-2 font-sans text-[10px] font-medium tracking-[0.04em] uppercase whitespace-nowrap",
                            subTextClass
                          )}
                        >
                          {item.week}
                        </span>
                        <div className="flex h-[112px] w-full items-end justify-center">
                          <motion.button
                            type="button"
                            onClick={() => setActiveWeekIndex(idx)}
                            onMouseEnter={() => setActiveWeekIndex(idx)}
                            aria-label={`${item.week}: ${item.count} articles read`}
                            initial={
                              prefersReducedMotion
                                ? { height: `${heightPct}%` }
                                : { height: "14%" }
                            }
                            whileInView={{ height: `${heightPct}%` }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={{
                              duration: 0.55,
                              delay: idx * 0.05,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className={cn(
                              "flex w-full max-w-[36px] items-start justify-center rounded-t-[8px] pt-1.5 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36302E] cursor-pointer",
                              isFocused ? "bg-[#2DBE42]" : "bg-[#37CA4C]"
                            )}
                          >
                            <span className="font-sans text-[11px] font-bold tabular-nums leading-none">
                              {item.count}
                            </span>
                          </motion.button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <h3 className="mt-6 font-serif text-[23px] sm:text-[26px] font-bold leading-[1.2] tracking-[-0.02em]">
                Build a reading habit. Watch it evolve
              </h3>
            </div>

            {/* Card 7: Celebrate Every Read Article */}
            <div
              className={cn(
                "flex flex-col justify-between rounded-[24px] border p-6 sm:p-8 md:col-span-5 min-h-[295px]",
                cardSurfaceClass
              )}
            >
              {/* 7 Progress Celebration Dots */}
              <div
                role="group"
                aria-label={`Articles read celebration: ${completedDots} of 7`}
                className="flex items-center justify-between gap-2 pt-3"
              >
                {Array.from({ length: 7 }).map((_, idx) => {
                  const isFilled = idx < completedDots;
                  const isCelebrating = celebratingDot === idx;
                  return (
                    <div
                      key={idx}
                      className="relative flex items-center justify-center"
                    >
                      {isCelebrating && !prefersReducedMotion && (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scale: 0.6, opacity: 1 }}
                          animate={{ scale: 2.1, opacity: 0 }}
                          transition={{ duration: 0.55, ease: "easeOut" }}
                          className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#FCD834]"
                        />
                      )}
                      <motion.button
                        type="button"
                        onClick={() => handleDotClick(idx)}
                        aria-label={`Mark ${idx + 1} of 7 articles read`}
                        aria-pressed={isFilled}
                        animate={
                          isCelebrating && !prefersReducedMotion
                            ? { scale: [1, 1.32, 1] }
                            : { scale: 1 }
                        }
                        transition={{ duration: 0.35 }}
                        className={cn(
                          "flex h-5 w-5 sm:h-[22px] sm:w-[22px] items-center justify-center rounded-full border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FCD834] cursor-pointer",
                          isFilled ? dotFilledClass : dotEmptyClass
                        )}
                      >
                        {isCelebrating && (
                          <Check
                            className="h-3 w-3 text-white"
                            strokeWidth={3}
                          />
                        )}
                      </motion.button>
                    </div>
                  );
                })}
              </div>

              <h3 className="mt-6 font-serif text-[23px] sm:text-[26px] font-bold leading-[1.2] tracking-[-0.02em]">
                Celebrate every article that gets read
              </h3>
            </div>
          </div>

          {/* ROW 5: Full-Width "AND MUCH MORE!" Feature Strip */}
          <div
            className={cn(
              "rounded-[24px] border px-6 py-7 sm:px-9 sm:py-8",
              cardSurfaceClass
            )}
          >
            <p
              className={cn(
                "mb-6 text-center font-sans text-[11px] font-bold tracking-[0.11em] uppercase",
                cardMutedLabelClass
              )}
            >
              AND MUCH MORE!
            </p>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-5 sm:gap-4">
              {MORE_FEATURES.map((feat) => (
                <div
                  key={feat.id}
                  className="group flex flex-col items-center gap-2.5 text-center"
                >
                  <motion.div
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center",
                      subTextClass
                    )}
                  >
                    <MoreFeatureIcon
                      type={feat.icon}
                      className="h-6 w-6"
                    />
                  </motion.div>
                  <span
                    className={cn(
                      "font-sans text-[10.5px] font-bold tracking-[0.07em] uppercase",
                      cardMutedLabelClass
                    )}
                  >
                    {feat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }
);

ReadingWorkflowBento.displayName = "ReadingWorkflowBento";

export {
  ReadingWorkflowBento as component,
  ReadingWorkflowBento as Component,
};
export default ReadingWorkflowBento;