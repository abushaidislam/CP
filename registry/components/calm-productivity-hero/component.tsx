"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Clock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type CalmHeroTheme = "auto" | "light" | "dark";
export type CalmAccentPreset = "mint" | "sky" | "sage";

export interface CalmNavItem {
  label: string;
  href: string;
}

export interface CalmTaskItem {
  id: string;
  title: string;
  category: string;
  progress: number;
  daysLeft: string;
  avatars: string[];
}

export interface CalmProductivityHeroProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Brand display name in the top navigation bar */
  brandName?: string;
  /** Navigation links displayed in the centered header */
  navItems?: CalmNavItem[];
  /** Sign-in button label */
  signInLabel?: string;
  /** Announcement badge pill tag */
  badgeTag?: string;
  /** Announcement badge text */
  badgeText?: string;
  /** First headline word before the inline 3D calendar tile */
  headlinePrefix?: string;
  /** Second headline word after the inline 3D calendar tile */
  headlineSuffix?: string;
  /** Second line of the hero headline */
  headlineSecondLine?: string;
  /** Initial day number displayed on the 3D calendar tile */
  calendarDay?: number;
  /** Supporting subtitle copy below the headline */
  subtitle?: string;
  /** Primary CTA button label */
  ctaLabel?: string;
  /** Task items displayed on the left pinned paper note */
  tasks?: CalmTaskItem[];
  /** Initial Pomodoro countdown in seconds (defaults to 31:47 = 1907s) */
  initialTimerSeconds?: number;
  /** Total Pomodoro session duration in minutes */
  sessionMinutes?: number;
  /** Color theme mode ("auto" follows host dark class, or force "light"/"dark") */
  theme?: CalmHeroTheme;
  /** Accent color preset for progress bars, timer ring, and brand mark */
  accentPreset?: CalmAccentPreset;
  /** Show or hide the integrated top navigation bar */
  showNavbar?: boolean;
  /** Enable entrance and interactive hover spring animations */
  enableAnimations?: boolean;
  /** Callback fired when the primary CTA button is clicked */
  onCtaClick?: () => void;
  /** Callback fired when the Sign-in button is clicked */
  onSignInClick?: () => void;
  /** Callback fired when a navigation link is clicked */
  onNavClick?: (item: CalmNavItem) => void;
}

const DEFAULT_NAV_ITEMS: CalmNavItem[] = [
  { label: "Home", href: "#home" },
  { label: "Pricing", href: "#pricing" },
  { label: "Features", href: "#features" },
  { label: "Documents", href: "#documents" },
  { label: "About Us", href: "#about" },
];

const DEFAULT_TASKS: CalmTaskItem[] = [
  {
    id: "client-call",
    title: "Client call on monday",
    category: "Sales and marketing",
    progress: 75,
    daysLeft: "3 Days Left",
    avatars: ["AL", "MK", "SR", "JD"],
  },
  {
    id: "dev-handoff",
    title: "Hand off to dev for shipping",
    category: "UI UX Design",
    progress: 90,
    daysLeft: "3 Days Left",
    avatars: ["EN", "TK", "PR", "CL"],
  },
];

const ACCENT_PALETTES: Record<
  CalmAccentPreset,
  {
    main: string;
    soft: string;
    softDark: string;
    text: string;
    textDark: string;
  }
> = {
  mint: {
    main: "#5CE0C8",
    soft: "#DDF8F2",
    softDark: "#143832",
    text: "#35B8A2",
    textDark: "#5CE0C8",
  },
  sky: {
    main: "#56B4F5",
    soft: "#E0F2FE",
    softDark: "#122E44",
    text: "#2B8ED6",
    textDark: "#6CC0FA",
  },
  sage: {
    main: "#6BC98F",
    soft: "#E3F6EA",
    softDark: "#163623",
    text: "#3EA365",
    textDark: "#7AD49B",
  },
};

const AVATAR_TONES = [
  "bg-amber-700 text-amber-50",
  "bg-stone-700 text-stone-50",
  "bg-orange-800 text-orange-50",
  "bg-slate-700 text-slate-50",
];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface PushpinProps {
  angle: "left" | "center" | "right";
  uid: string;
}

const Pushpin3D = React.memo(function Pushpin3D({ angle, uid }: PushpinProps) {
  const rotateDeg = angle === "left" ? -28 : angle === "right" ? 26 : 0;
  const shadowSkew = angle === "left" ? 12 : angle === "right" ? -12 : 4;
  const gradHead = `${uid}-pin-head-${angle}`;
  const gradBody = `${uid}-pin-body-${angle}`;
  const gradNeedle = `${uid}-pin-needle-${angle}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative flex items-center justify-center"
      style={{ width: 46, height: 48 }}
    >
      <svg
        width="46"
        height="48"
        viewBox="0 0 46 48"
        fill="none"
        className="overflow-visible"
      >
        <defs>
          <radialGradient
            id={gradHead}
            cx="36%"
            cy="30%"
            r="68%"
            fx="32%"
            fy="26%"
          >
            <stop offset="0%" stopColor="#FF5A4E" />
            <stop offset="42%" stopColor="#D61C15" />
            <stop offset="85%" stopColor="#8E0B07" />
            <stop offset="100%" stopColor="#5C0503" />
          </radialGradient>
          <linearGradient id={gradBody} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7A0705" />
            <stop offset="32%" stopColor="#E1251B" />
            <stop offset="58%" stopColor="#FF594D" />
            <stop offset="85%" stopColor="#A6100A" />
            <stop offset="100%" stopColor="#5B0402" />
          </linearGradient>
          <linearGradient id={gradNeedle} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="50%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>

        <ellipse
          cx={23 + shadowSkew * 0.4}
          cy={41}
          rx={10}
          ry={3.2}
          fill="currentColor"
          fillOpacity="0.16"
        />
        <circle cx="23" cy="40" r="1.6" fill="currentColor" fillOpacity="0.35" />

        <g transform={`rotate(${rotateDeg} 23 40)`}>
          <path
            d="M22.1 28 L23.9 28 L23.2 40.5 L22.8 40.5 Z"
            fill={`url(#${gradNeedle})`}
          />
          <ellipse cx="23" cy="27.2" rx="8.8" ry="4.1" fill="#7C0A06" />
          <ellipse
            cx="23"
            cy="25.8"
            rx="8.6"
            ry="3.8"
            fill={`url(#${gradHead})`}
          />
          <path
            d="M17.5 14.5 C18.2 19, 18.6 22, 16.4 25.2 L29.6 25.2 C27.4 22, 27.8 19, 28.5 14.5 Z"
            fill={`url(#${gradBody})`}
          />
          <ellipse cx="23" cy="13.2" rx="8.4" ry="4.4" fill="#7D0906" />
          <ellipse
            cx="23"
            cy="11.6"
            rx="8.2"
            ry="4.2"
            fill={`url(#${gradHead})`}
          />
          <ellipse
            cx="20.2"
            cy="10.2"
            rx="3.4"
            ry="1.3"
            fill="#FFFFFF"
            fillOpacity="0.45"
          />
        </g>
      </svg>
    </div>
  );
});

interface CurledPaperCardProps {
  title: string;
  tilt: "left" | "center" | "right";
  uid: string;
  animate: boolean;
  delay: number;
  children: React.ReactNode;
}

function CurledPaperCard({
  title,
  tilt,
  uid,
  animate,
  delay,
  children,
}: CurledPaperCardProps) {
  const restRotate = tilt === "left" ? -1.8 : tilt === "right" ? 1.8 : 0;
  const hoverRotate = tilt === "left" ? -0.5 : tilt === "right" ? 0.5 : 0;
  const clipId = `${uid}-paper-clip-${tilt}`;
  const curlGradId = `${uid}-curl-grad-${tilt}`;

  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 20 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col items-center pt-5"
    >
      <motion.div
        whileHover={animate ? { y: -5, rotate: hoverRotate } : undefined}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        style={{ rotate: restRotate, transformOrigin: "50% 6%" }}
        className="relative w-full max-w-[300px]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 left-3 right-1 h-10 rounded-full opacity-70"
          style={{
            background:
              "radial-gradient(ellipse at 72% 45%, var(--cp-paper-shadow) 0%, transparent 72%)",
          }}
        />

        <div className="pointer-events-none absolute -top-7 left-1/2 z-30 -translate-x-1/2">
          <Pushpin3D angle={tilt} uid={uid} />
        </div>

        <div
          className="relative overflow-hidden rounded-sm px-5 pb-7 pt-7"
          style={{
            background: "var(--cp-paper-bg)",
            boxShadow: "var(--cp-paper-elevation)",
            border: "1px solid var(--cp-paper-border)",
            clipPath:
              "polygon(0% 0%, 100% 0%, 100% 82%, 95% 91%, 86% 97%, 75% 100%, 0% 100%)",
          }}
        >
          <h3
            className="mb-5 text-sm font-medium tracking-tight"
            style={{ color: "var(--cp-ink-secondary)" }}
          >
            {title}
          </h3>

          <div className="relative z-10 min-h-[218px]">{children}</div>

          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 right-0 z-20 h-20 w-20"
          >
            <defs>
              <linearGradient
                id={curlGradId}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop
                  offset="0%"
                  stopColor="var(--cp-curl-edge)"
                  stopOpacity="0"
                />
                <stop
                  offset="52%"
                  stopColor="var(--cp-curl-mid)"
                  stopOpacity="0.6"
                />
                <stop
                  offset="80%"
                  stopColor="var(--cp-curl-deep)"
                  stopOpacity="0.92"
                />
                <stop
                  offset="100%"
                  stopColor="var(--cp-curl-shadow)"
                  stopOpacity="0.45"
                />
              </linearGradient>
              <clipPath id={clipId}>
                <path d="M0 100 C46 96, 86 64, 100 0 L100 100 Z" />
              </clipPath>
            </defs>
            <path
              d="M8 100 C48 92, 84 60, 100 6 L100 100 Z"
              fill={`url(#${curlGradId})`}
              clipPath={`url(#${clipId})`}
            />
          </svg>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface IntegrationApp {
  id: string;
  name: string;
  status: string;
  positionClass: string;
  tiltDeg: number;
  icon: React.ReactNode;
}

const INTEGRATIONS: IntegrationApp[] = [
  {
    id: "workspace-docs",
    name: "Docs",
    status: "Synced",
    positionClass: "left-2 top-5 z-10",
    tiltDeg: -6,
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <rect x="5" y="5" width="22" height="22" rx="4" fill="#111827" />
        <path
          d="M11 21V11.5L18.5 21H21V11H18.8V17.4L13.1 11H11V21Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    id: "workspace-mail",
    name: "Mail",
    status: "Connected",
    positionClass: "left-[36%] top-1 z-20",
    tiltDeg: 5,
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <path
          d="M5 10.5C5 8.8 6.4 7.5 8 7.5H9.5L16 12.8L22.5 7.5H24C25.6 7.5 27 8.8 27 10.5V22.5C27 23.6 26.1 24.5 25 24.5H22.5V14.2L16 19.2L9.5 14.2V24.5H7C5.9 24.5 5 23.6 5 22.5V10.5Z"
          fill="#EA4335"
        />
        <path
          d="M5 11.2V22.5C5 23.6 5.9 24.5 7 24.5H9.5V14.2L5 11.2Z"
          fill="#4285F4"
        />
        <path
          d="M27 11.2V22.5C27 23.6 26.1 24.5 25 24.5H22.5V14.2L27 11.2Z"
          fill="#34A853"
        />
        <path d="M22.5 7.5L27 10.5V14L22.5 17.4V7.5Z" fill="#FBBC05" />
      </svg>
    ),
  },
  {
    id: "workspace-chat",
    name: "Team Chat",
    status: "Active",
    positionClass: "right-2 top-8 z-10",
    tiltDeg: 7,
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <rect x="6" y="13" width="8" height="3.2" rx="1.6" fill="#36C5F0" />
        <circle cx="12.4" cy="9.6" r="1.8" fill="#36C5F0" />
        <rect x="15.8" y="6" width="3.2" height="8" rx="1.6" fill="#2EB67D" />
        <circle cx="22.4" cy="12.4" r="1.8" fill="#2EB67D" />
        <rect x="18" y="15.8" width="8" height="3.2" rx="1.6" fill="#ECB22E" />
        <circle cx="19.6" cy="22.4" r="1.8" fill="#ECB22E" />
        <rect x="13" y="18" width="3.2" height="8" rx="1.6" fill="#E01E5A" />
        <circle cx="9.6" cy="19.6" r="1.8" fill="#E01E5A" />
      </svg>
    ),
  },
  {
    id: "workspace-calendar",
    name: "Calendar",
    status: "2-way sync",
    positionClass: "left-[20%] top-[86px] z-20",
    tiltDeg: 8,
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <rect x="5" y="5" width="22" height="22" rx="4" fill="#4285F4" />
        <rect x="9.5" y="9.5" width="13" height="13" rx="1.5" fill="#FFFFFF" />
        <path d="M22.5 22.5L27 22.5L22.5 27Z" fill="#EA4335" />
        <rect x="9.5" y="22.5" width="13" height="4.5" fill="#34A853" />
        <rect x="22.5" y="9.5" width="4.5" height="13" fill="#FBBC05" />
        <path
          d="M12.2 14.3H15.2L13.5 16.1C14.7 16.2 15.4 16.9 15.4 17.9C15.4 19.1 14.4 19.8 13.1 19.8C12.2 19.8 11.6 19.4 11.2 18.8L12.1 18.1C12.3 18.5 12.7 18.7 13.1 18.7C13.7 18.7 14.1 18.4 14.1 17.8C14.1 17.3 13.7 17 13 17H12.2V16.1L13.6 15.2H12.2V14.3ZM17.7 14.3H19.1V19.6H17.8V15.7L16.7 16.4L16.2 15.4L17.7 14.3Z"
          fill="#1D4ED8"
        />
      </svg>
    ),
  },
  {
    id: "workspace-notes",
    name: "Field Notes",
    status: "Connected",
    positionClass: "right-[14%] top-[102px] z-30",
    tiltDeg: -5,
    icon: (
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <path
          d="M9 11.5C9 8.5 11.5 6.5 15.2 6.5C19.8 6.5 23 8.8 23 13.5V19.5C23 23 20.6 25.5 17.2 25.5C14.8 25.5 13.2 24.1 13.2 22.1C13.2 20.7 14.1 19.8 15.3 19.8C16.2 19.8 16.9 20.3 17 21.1C17.8 21.1 18.5 20.4 18.5 19.3V17.4C17.4 18.2 15.9 18.6 14.4 18.6C11.1 18.6 9 16.1 9 11.5Z"
          fill="#00A82D"
        />
        <circle cx="17.8" cy="12.5" r="1.4" fill="#FFFFFF" />
      </svg>
    ),
  },
];

const CalmProductivityHero = React.forwardRef<
  HTMLElement,
  CalmProductivityHeroProps
>(
  (
    {
      brandName = "Calmfold",
      navItems = DEFAULT_NAV_ITEMS,
      signInLabel = "Sign in",
      badgeTag = "New",
      badgeText = "No notifications. No pressure. Just clarity.",
      headlinePrefix = "Calm",
      headlineSuffix = "productivity",
      headlineSecondLine = "for focused minds",
      calendarDay = 1,
      subtitle = "A calm productivity space designed to help you focus on what actually matters—nothing more.",
      ctaLabel = "Start calmly",
      tasks = DEFAULT_TASKS,
      initialTimerSeconds = 1907,
      sessionMinutes = 60,
      theme = "auto",
      accentPreset = "mint",
      showNavbar = true,
      enableAnimations = true,
      onCtaClick,
      onSignInClick,
      onNavClick,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ""), [rawId]);
    const prefersReducedMotion = useReducedMotion();
    const shouldAnimate = enableAnimations && !prefersReducedMotion;

    const palette = ACCENT_PALETTES[accentPreset] ?? ACCENT_PALETTES.mint;

    const [dayCount, setDayCount] = useState<number>(
      Math.max(1, Math.min(31, Math.round(calendarDay)))
    );
    useEffect(() => {
      setDayCount(Math.max(1, Math.min(31, Math.round(calendarDay))));
    }, [calendarDay]);

    const [taskList, setTaskList] = useState<CalmTaskItem[]>(tasks);
    useEffect(() => {
      setTaskList(tasks);
    }, [tasks]);

    const [timerMode, setTimerMode] = useState<"focus" | "break">("focus");
    const [secondsLeft, setSecondsLeft] = useState<number>(
      Math.max(0, initialTimerSeconds)
    );
    const [isRunning, setIsRunning] = useState<boolean>(false);

    useEffect(() => {
      setSecondsLeft(Math.max(0, initialTimerSeconds));
    }, [initialTimerSeconds]);

    useEffect(() => {
      if (!isRunning) return;
      const interval = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => window.clearInterval(interval);
    }, [isRunning]);

    const [activeIntegration, setActiveIntegration] = useState<string | null>(
      null
    );
    const [ctaStarted, setCtaStarted] = useState<boolean>(false);

    const totalSessionSeconds = Math.max(60, sessionMinutes * 60);
    const ringProgress = Math.min(
      1,
      Math.max(0.08, secondsLeft / totalSessionSeconds)
    );
    const ringRadius = 38;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const ringDashOffset = ringCircumference * (1 - ringProgress);

    const handleAdvanceDay = () => {
      setDayCount((prev) => (prev >= 31 ? 1 : prev + 1));
    };

    const handleTaskNudge = (id: string) => {
      setTaskList((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const next =
            item.progress >= 100 ? 60 : Math.min(100, item.progress + 5);
          return { ...item, progress: next };
        })
      );
    };

    const handleCtaPress = () => {
      setCtaStarted(true);
      setIsRunning(true);
      onCtaClick?.();
    };

    const handleTimerReset = () => {
      setIsRunning(false);
      setSecondsLeft(Math.max(0, initialTimerSeconds));
    };

    const handleTimerStop = () => {
      setIsRunning(false);
    };

    const selectedApp = INTEGRATIONS.find((i) => i.id === activeIntegration);

    const scopedCss = `
      [data-calm-hero="${uid}"][data-calm-theme="light"],
      [data-calm-hero="${uid}"][data-calm-theme="auto"] {
        --cp-outer-bg: #ffffff;
        --cp-surface-bg: linear-gradient(180deg, #f4fbf9 0%, #f8fbfb 52%, #f1f5f6 100%);
        --cp-surface-border: #e7eeed;
        --cp-ink-primary: #1a3034;
        --cp-ink-secondary: #374649;
        --cp-ink-muted: #6e7b7e;
        --cp-nav-link: #4b585b;
        --cp-nav-hover: #142528;
        --cp-pill-bg: #ffffff;
        --cp-pill-border: #e5eceb;
        --cp-pill-shadow: 0 6px 18px -6px rgba(15, 23, 42, 0.08);
        --cp-btn-dark-bg: linear-gradient(180deg, #2b3032 0%, #151819 100%);
        --cp-btn-dark-fg: #ffffff;
        --cp-btn-dark-shadow: 0 14px 28px -8px rgba(15, 23, 28, 0.42), 0 4px 10px -2px rgba(15, 23, 28, 0.22);
        --cp-signin-bg: #ffffff;
        --cp-signin-border: #e2e8e7;
        --cp-signin-fg: #2b393b;
        --cp-paper-bg: linear-gradient(155deg, #ffffff 0%, #fbfdfd 62%, #f2f6f6 100%);
        --cp-paper-border: #edf2f2;
        --cp-paper-elevation: 0 18px 34px -18px rgba(15, 23, 42, 0.16), 0 2px 6px -1px rgba(15, 23, 42, 0.04);
        --cp-paper-shadow: rgba(15, 23, 42, 0.14);
        --cp-curl-edge: #ffffff;
        --cp-curl-mid: #e6ecee;
        --cp-curl-deep: #cfd8db;
        --cp-curl-shadow: #9fb0b5;
        --cp-card-bg: #ffffff;
        --cp-card-border: #eef2f3;
        --cp-card-shadow: 0 10px 24px -10px rgba(15, 23, 42, 0.12), 0 2px 6px -2px rgba(15, 23, 42, 0.05);
        --cp-track-bg: #edf1f2;
        --cp-accent: ${palette.main};
        --cp-accent-soft: ${palette.soft};
        --cp-accent-text: ${palette.text};
        --cp-cal-top: #f7f9fa;
        --cp-cal-bottom: #dfe5e7;
        --cp-cal-text: #7c898d;
      }
      [data-calm-hero="${uid}"][data-calm-theme="dark"],
      .dark [data-calm-hero="${uid}"][data-calm-theme="auto"] {
        --cp-outer-bg: #0c1012;
        --cp-surface-bg: linear-gradient(180deg, #10191a 0%, #0e1416 54%, #0b1012 100%);
        --cp-surface-border: #1e2a2d;
        --cp-ink-primary: #eef5f4;
        --cp-ink-secondary: #cbd7d8;
        --cp-ink-muted: #8b9a9d;
        --cp-nav-link: #9fb0b3;
        --cp-nav-hover: #f2f7f7;
        --cp-pill-bg: #151e20;
        --cp-pill-border: #253336;
        --cp-pill-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.45);
        --cp-btn-dark-bg: linear-gradient(180deg, #f3f7f7 0%, #dce6e5 100%);
        --cp-btn-dark-fg: #0e1618;
        --cp-btn-dark-shadow: 0 14px 28px -8px rgba(0, 0, 0, 0.55);
        --cp-signin-bg: #151e20;
        --cp-signin-border: #263437;
        --cp-signin-fg: #e5eff0;
        --cp-paper-bg: linear-gradient(155deg, #172022 0%, #141c1e 62%, #101719 100%);
        --cp-paper-border: #243134;
        --cp-paper-elevation: 0 20px 38px -18px rgba(0, 0, 0, 0.6), 0 2px 8px -1px rgba(0, 0, 0, 0.35);
        --cp-paper-shadow: rgba(0, 0, 0, 0.5);
        --cp-curl-edge: #172022;
        --cp-curl-mid: #1e2a2d;
        --cp-curl-deep: #28373b;
        --cp-curl-shadow: #090d0e;
        --cp-card-bg: #1d282b;
        --cp-card-border: #2b3a3e;
        --cp-card-shadow: 0 12px 26px -10px rgba(0, 0, 0, 0.5);
        --cp-track-bg: #273539;
        --cp-accent: ${palette.main};
        --cp-accent-soft: ${palette.softDark};
        --cp-accent-text: ${palette.textDark};
        --cp-cal-top: #263336;
        --cp-cal-bottom: #182224;
        --cp-cal-text: #b7c6c9;
      }
    `;

    return (
      <section
        ref={ref}
        data-calm-hero={uid}
        data-calm-theme={theme}
        aria-label={`${brandName} hero section`}
        className={cn(
          "relative w-full overflow-hidden font-sans antialiased selection:bg-teal-200 selection:text-slate-900",
          className
        )}
        style={{ backgroundColor: "var(--cp-outer-bg)" }}
        {...rest}
      >
        <style>{scopedCss}</style>

        {showNavbar && (
          <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
            <a
              href="#home"
              onClick={(e) => {
                if (onNavClick) {
                  e.preventDefault();
                  onNavClick({ label: brandName, href: "#home" });
                }
              }}
              className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <svg
                width="26"
                height="24"
                viewBox="0 0 26 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M6.2 4.2L7.1 6.7L9.6 7.6L7.1 8.5L6.2 11L5.3 8.5L2.8 7.6L5.3 6.7L6.2 4.2Z"
                  fill="var(--cp-accent)"
                />
                <path
                  d="M15.6 5.5C19.3 5.5 22.2 8.4 22.2 12C22.2 15.6 19.3 18.5 15.6 18.5C13.6 18.5 11.8 17.6 10.6 16.2L12.6 14.4C13.3 15.3 14.4 15.9 15.6 15.9C17.8 15.9 19.6 14.2 19.6 12C19.6 9.8 17.8 8.1 15.6 8.1C13.9 8.1 12.5 9.1 11.9 10.6H15.4V13.1H9.1C9.1 8.8 11.9 5.5 15.6 5.5Z"
                  fill="var(--cp-accent)"
                />
                <circle cx="8.2" cy="17.2" r="2.3" fill="var(--cp-accent)" />
              </svg>
              <span
                className="text-lg font-semibold tracking-tight"
                style={{ color: "var(--cp-ink-primary)" }}
              >
                {brandName}
              </span>
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-7 md:flex"
            >
              {navItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => {
                    if (onNavClick) {
                      e.preventDefault();
                      onNavClick(item);
                    }
                  }}
                  className="rounded-sm text-sm font-normal transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ color: "var(--cp-nav-link)" }}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <button
              type="button"
              onClick={onSignInClick}
              className="rounded-lg px-4 py-1.5 text-sm font-medium transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{
                backgroundColor: "var(--cp-signin-bg)",
                border: "1px solid var(--cp-signin-border)",
                color: "var(--cp-signin-fg)",
                boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
              }}
            >
              {signInLabel}
            </button>
          </header>
        )}

        <div className="mx-auto w-full max-w-6xl px-3 pb-6 sm:px-5">
          <div
            className="relative overflow-hidden rounded-3xl px-5 pb-14 pt-10 sm:px-10 sm:pb-16 sm:pt-12"
            style={{
              background: "var(--cp-surface-bg)",
              border: "1px solid var(--cp-surface-border)",
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-35"
              style={{
                background:
                  "radial-gradient(60% 100% at 50% 0%, var(--cp-accent-soft) 0%, transparent 100%)",
              }}
            />

            <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
              <motion.div
                initial={shouldAnimate ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="mb-7 inline-flex items-center gap-2.5 rounded-full p-1 pr-3.5"
                style={{
                  backgroundColor: "var(--cp-pill-bg)",
                  border: "1px solid var(--cp-pill-border)",
                  boxShadow: "var(--cp-pill-shadow)",
                }}
              >
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                  style={{
                    background: "var(--cp-btn-dark-bg)",
                    color: "var(--cp-btn-dark-fg)",
                  }}
                >
                  {badgeTag}
                </span>
                <span
                  className="text-xs font-normal sm:text-sm"
                  style={{ color: "var(--cp-ink-secondary)" }}
                >
                  {badgeText}
                </span>
              </motion.div>

              <motion.h1
                initial={shouldAnimate ? { opacity: 0, y: 14 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="text-4xl font-medium leading-tight tracking-tight sm:text-5xl md:text-6xl"
                style={{
                  color: "var(--cp-ink-primary)",
                  letterSpacing: "-0.03em",
                }}
              >
                <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
                  <span>{headlinePrefix}</span>

                  <motion.button
                    type="button"
                    onClick={handleAdvanceDay}
                    whileHover={
                      shouldAnimate ? { scale: 1.07, rotate: -2 } : undefined
                    }
                    whileTap={
                      shouldAnimate ? { scale: 0.96, rotate: -8 } : undefined
                    }
                    transition={{
                      type: "spring",
                      stiffness: 360,
                      damping: 24,
                    }}
                    aria-label={`Today is day ${String(dayCount).padStart(2, "0")}. Click to advance day.`}
                    title="Click to flip day"
                    className="relative mx-0.5 inline-flex h-12 w-12 flex-col items-center justify-center rounded-xl align-middle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-14 sm:w-14"
                    style={{
                      rotate: -6,
                      background:
                        "linear-gradient(180deg, var(--cp-cal-top) 0%, var(--cp-cal-bottom) 100%)",
                      boxShadow:
                        "0 10px 20px -6px rgba(15, 23, 42, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 3px 0 var(--cp-paper-border)",
                      border: "1px solid var(--cp-paper-border)",
                    }}
                  >
                    <span
                      className="text-[8px] font-semibold uppercase tracking-widest opacity-60"
                      style={{ color: "var(--cp-cal-text)" }}
                    >
                      TODAY
                    </span>
                    <span
                      className="tabular-nums text-xl font-bold leading-none sm:text-2xl"
                      style={{ color: "var(--cp-cal-text)" }}
                    >
                      {String(dayCount).padStart(2, "0")}
                    </span>
                  </motion.button>

                  <span>{headlineSuffix}</span>
                </span>
                <span className="mt-1 block">{headlineSecondLine}</span>
              </motion.h1>

              <motion.p
                initial={shouldAnimate ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-4 max-w-md text-sm leading-relaxed sm:text-base"
                style={{ color: "var(--cp-ink-muted)" }}
              >
                {subtitle}
              </motion.p>

              <motion.div
                initial={shouldAnimate ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.18,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-7"
              >
                <motion.button
                  type="button"
                  onClick={handleCtaPress}
                  whileHover={
                    shouldAnimate ? { y: -2, scale: 1.02 } : undefined
                  }
                  whileTap={shouldAnimate ? { scale: 0.98 } : undefined}
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    background: "var(--cp-btn-dark-bg)",
                    color: "var(--cp-btn-dark-fg)",
                    boxShadow: "var(--cp-btn-dark-shadow)",
                  }}
                >
                  <span>{ctaStarted ? "Session active" : ctaLabel}</span>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </motion.button>
              </motion.div>
            </div>

            <div className="relative z-10 mx-auto mt-14 grid max-w-5xl grid-cols-1 items-start justify-items-center gap-12 md:grid-cols-3 md:gap-7 lg:gap-9">
              {/* NOTE 1: Daily Task Assignments */}
              <CurledPaperCard
                title="Daily Task assignments"
                tilt="left"
                uid={uid}
                animate={shouldAnimate}
                delay={0.22}
              >
                <div className="flex flex-col gap-3.5">
                  {taskList.slice(0, 2).map((task, idx) => {
                    const cardTilt = idx === 0 ? 1.6 : -3.2;
                    return (
                      <motion.button
                        key={task.id}
                        type="button"
                        onClick={() => handleTaskNudge(task.id)}
                        whileHover={
                          shouldAnimate ? { scale: 1.02, rotate: 0 } : undefined
                        }
                        whileTap={shouldAnimate ? { scale: 0.99 } : undefined}
                        transition={{
                          type: "spring",
                          stiffness: 340,
                          damping: 26,
                        }}
                        style={{
                          rotate: cardTilt,
                          backgroundColor: "var(--cp-card-bg)",
                          border: "1px solid var(--cp-card-border)",
                          boxShadow: "var(--cp-card-shadow)",
                        }}
                        aria-label={`${task.title}, ${task.progress}% complete. Click to update progress.`}
                        className="w-full rounded-xl p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div
                          className="text-xs font-semibold leading-snug"
                          style={{ color: "var(--cp-ink-primary)" }}
                        >
                          {task.title}
                        </div>
                        <div
                          className="mt-0.5 text-xs"
                          style={{ color: "var(--cp-ink-muted)" }}
                        >
                          {task.category}
                        </div>

                        <div className="mt-3 flex items-center justify-between text-xs">
                          <span
                            className="font-medium"
                            style={{ color: "var(--cp-ink-secondary)" }}
                          >
                            Progress
                          </span>
                          <span
                            className="tabular-nums font-semibold"
                            style={{ color: "var(--cp-accent-text)" }}
                          >
                            {task.progress}%
                          </span>
                        </div>

                        <div
                          className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: "var(--cp-track-bg)" }}
                        >
                          <div
                            className="h-full w-full origin-left rounded-full transition-transform duration-300"
                            style={{
                              transform: `scaleX(${Math.max(0, Math.min(1, task.progress / 100))})`,
                              backgroundColor: "var(--cp-accent)",
                            }}
                          />
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <span
                            className="inline-flex items-center gap-1 text-xs"
                            style={{ color: "var(--cp-ink-muted)" }}
                          >
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>{task.daysLeft}</span>
                          </span>
                          <div className="flex -space-x-1.5">
                            {task.avatars.slice(0, 4).map((initials, aIdx) => (
                              <span
                                key={`${task.id}-${initials}`}
                                className={cn(
                                  "inline-flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold ring-2 ring-background",
                                  AVATAR_TONES[aIdx % AVATAR_TONES.length]
                                )}
                              >
                                {initials}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </CurledPaperCard>

              {/* NOTE 2: Pomodoro Timer */}
              <CurledPaperCard
                title="Pomodoro Timer"
                tilt="center"
                uid={uid}
                animate={shouldAnimate}
                delay={0.28}
              >
                <div className="relative h-[222px] w-full">
                  <div
                    className="absolute left-1 top-1 w-[132px] -rotate-3 rounded-2xl p-3"
                    style={{
                      backgroundColor: "var(--cp-card-bg)",
                      border: "1px solid var(--cp-card-border)",
                      boxShadow: "var(--cp-card-shadow)",
                    }}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setTimerMode("focus");
                          setSecondsLeft(1620);
                        }}
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor:
                            timerMode === "focus"
                              ? "var(--cp-accent-soft)"
                              : "transparent",
                          color:
                            timerMode === "focus"
                              ? "var(--cp-accent-text)"
                              : "var(--cp-ink-muted)",
                        }}
                      >
                        Focus
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTimerMode("break");
                          setSecondsLeft(300);
                        }}
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor:
                            timerMode === "break"
                              ? "var(--cp-accent-soft)"
                              : "transparent",
                          color:
                            timerMode === "break"
                              ? "var(--cp-accent-text)"
                              : "var(--cp-ink-muted)",
                        }}
                      >
                        Break
                      </button>
                    </div>

                    <div
                      className="mt-3 tabular-nums text-2xl font-bold tracking-tight"
                      style={{ color: "var(--cp-ink-primary)" }}
                    >
                      {timerMode === "focus" ? "27:00" : "05:00"}
                    </div>
                    <div
                      className="mt-1 text-xs"
                      style={{ color: "var(--cp-ink-muted)" }}
                    >
                      {timerMode === "focus" ? "Time to focus" : "Short rest"}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRunning(true)}
                      className="mt-3 rounded-full px-3.5 py-1 text-xs font-medium transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{
                        backgroundColor: "var(--cp-track-bg)",
                        color: "var(--cp-ink-secondary)",
                      }}
                    >
                      Start
                    </button>
                  </div>

                  <div
                    className="absolute bottom-1 right-1 z-10 w-[150px] rotate-6 rounded-2xl p-3.5"
                    style={{
                      backgroundColor: "var(--cp-card-bg)",
                      border: "1px solid var(--cp-card-border)",
                      boxShadow: "var(--cp-card-shadow)",
                    }}
                  >
                    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                      <svg
                        viewBox="0 0 92 92"
                        className="h-24 w-24 -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="46"
                          cy="46"
                          r={ringRadius}
                          fill="none"
                          stroke="var(--cp-track-bg)"
                          strokeWidth="7"
                        />
                        <circle
                          cx="46"
                          cy="46"
                          r={ringRadius}
                          fill="none"
                          stroke="var(--cp-accent)"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringDashOffset}
                          style={{
                            transition: "stroke-dashoffset 0.35s ease-out",
                          }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span
                          className="tabular-nums text-sm font-bold leading-none"
                          style={{ color: "var(--cp-ink-primary)" }}
                        >
                          {formatClock(secondsLeft)}
                        </span>
                        <span
                          className="mt-0.5 text-[10px]"
                          style={{ color: "var(--cp-ink-muted)" }}
                        >
                          {sessionMinutes} min
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsRunning((r) => !r)}
                        aria-label={isRunning ? "Pause timer" : "Start timer"}
                        className="flex h-6 w-6 items-center justify-center rounded-full transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor: "var(--cp-accent-soft)",
                          color: "var(--cp-accent-text)",
                        }}
                      >
                        {isRunning ? (
                          <Pause className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Play className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleTimerReset}
                        aria-label="Reset timer"
                        className="flex h-6 w-6 items-center justify-center rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor: "var(--cp-track-bg)",
                          color: "var(--cp-ink-muted)",
                        }}
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={handleTimerStop}
                        aria-label="Stop timer"
                        className="flex h-6 w-6 items-center justify-center rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor: "var(--cp-track-bg)",
                          color: "var(--cp-ink-muted)",
                        }}
                      >
                        <Square className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSecondsLeft((s) => s + 300)}
                        aria-label="Add 5 minutes"
                        className="flex h-6 w-6 items-center justify-center rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor: "var(--cp-track-bg)",
                          color: "var(--cp-ink-muted)",
                        }}
                      >
                        {isRunning ? (
                          <Timer className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </CurledPaperCard>

              {/* NOTE 3: Integration with all your tools */}
              <CurledPaperCard
                title="Integration with all your tools"
                tilt="right"
                uid={uid}
                animate={shouldAnimate}
                delay={0.34}
              >
                <div className="relative h-[222px] w-full">
                  {INTEGRATIONS.map((app) => {
                    const isSelected = activeIntegration === app.id;
                    return (
                      <motion.button
                        key={app.id}
                        type="button"
                        onClick={() =>
                          setActiveIntegration((cur) =>
                            cur === app.id ? null : app.id
                          )
                        }
                        whileHover={
                          shouldAnimate
                            ? { scale: 1.09, y: -4, rotate: 0 }
                            : undefined
                        }
                        whileTap={shouldAnimate ? { scale: 0.96 } : undefined}
                        transition={{
                          type: "spring",
                          stiffness: 360,
                          damping: 24,
                        }}
                        aria-pressed={isSelected}
                        aria-label={`${app.name} integration (${app.status})`}
                        className={cn(
                          "absolute flex h-14 w-14 items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          app.positionClass
                        )}
                        style={{
                          rotate: app.tiltDeg,
                          backgroundColor: "var(--cp-card-bg)",
                          border: isSelected
                            ? "1.5px solid var(--cp-accent)"
                            : "1px solid var(--cp-card-border)",
                          boxShadow: "var(--cp-card-shadow)",
                        }}
                      >
                        {app.icon}
                      </motion.button>
                    );
                  })}

                  {selectedApp && (
                    <div className="absolute bottom-0 left-0 right-0 flex justify-center">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: "var(--cp-accent-soft)",
                          color: "var(--cp-accent-text)",
                        }}
                      >
                        {selectedApp.name} · {selectedApp.status}
                      </span>
                    </div>
                  )}
                </div>
              </CurledPaperCard>
            </div>
          </div>
        </div>
      </section>
    );
  }
);

CalmProductivityHero.displayName = "CalmProductivityHero";

export {
  CalmProductivityHero,
  CalmProductivityHero as component,
  CalmProductivityHero as Component,
};
export default CalmProductivityHero;