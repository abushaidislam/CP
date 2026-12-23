"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Clock, Pause, Play, Square, Timer, X } from "lucide-react";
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
    main: "#69E2CD",
    soft: "#DFF8F3",
    softDark: "#143832",
    text: "#52CDB8",
    textDark: "#69E2CD",
  },
  sky: {
    main: "#5EB8F6",
    soft: "#E0F2FE",
    softDark: "#122E44",
    text: "#389AE0",
    textDark: "#6CC0FA",
  },
  sage: {
    main: "#70CF96",
    soft: "#E3F6EA",
    softDark: "#163623",
    text: "#45AC6E",
    textDark: "#7AD49B",
  },
};

const AVATAR_SWATCHES = [
  "linear-gradient(135deg, #c98a5b 0%, #6e3f23 100%)",
  "linear-gradient(135deg, #525c66 0%, #232a30 100%)",
  "linear-gradient(135deg, #d89c6c 0%, #874e2a 100%)",
  "linear-gradient(135deg, #8b6f5c 0%, #3d2c23 100%)",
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
  const rotateDeg = angle === "left" ? -30 : angle === "right" ? 26 : 0;
  const shadowOffsetX = angle === "left" ? 6 : angle === "right" ? -5 : 1;
  const gradCap = `${uid}-pin-cap-${angle}`;
  const gradStem = `${uid}-pin-stem-${angle}`;
  const gradBase = `${uid}-pin-base-${angle}`;
  const gradNeedle = `${uid}-pin-needle-${angle}`;

  return (
    <svg
      aria-hidden="true"
      width="44"
      height="50"
      viewBox="0 0 44 50"
      fill="none"
      className="pointer-events-none overflow-visible drop-shadow-[0_6px_8px_rgba(15,23,42,0.18)]"
    >
      <defs>
        <radialGradient id={gradCap} cx="35%" cy="28%" r="70%" fx="30%" fy="24%">
          <stop offset="0%" stopColor="#FF6B5E" />
          <stop offset="35%" stopColor="#E11E17" />
          <stop offset="78%" stopColor="#9A0B07" />
          <stop offset="100%" stopColor="#630402" />
        </radialGradient>
        <linearGradient id={gradStem} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#6E0604" />
          <stop offset="28%" stopColor="#DB1E16" />
          <stop offset="56%" stopColor="#FF5F52" />
          <stop offset="82%" stopColor="#A20E09" />
          <stop offset="100%" stopColor="#560302" />
        </linearGradient>
        <radialGradient id={gradBase} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FF594D" />
          <stop offset="48%" stopColor="#CE1711" />
          <stop offset="88%" stopColor="#7C0704" />
          <stop offset="100%" stopColor="#4F0301" />
        </radialGradient>
        <linearGradient id={gradNeedle} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>

      <ellipse
        cx={22 + shadowOffsetX}
        cy="43.5"
        rx="8.5"
        ry="2.6"
        fill="#0F172A"
        fillOpacity="0.14"
      />
      <circle cx="22" cy="43" r="1.4" fill="#0F172A" fillOpacity="0.38" />

      <g transform={`rotate(${rotateDeg} 22 43)`}>
        <path
          d="M21.2 29.5 L22.8 29.5 L22.3 43.2 L21.7 43.2 Z"
          fill={`url(#${gradNeedle})`}
        />
        <ellipse cx="22" cy="28.6" rx="9.2" ry="4.1" fill="#6F0704" />
        <ellipse cx="22" cy="27.2" rx="9" ry="3.8" fill={`url(#${gradBase})`} />
        <path
          d="M16.8 14.2 C17.9 18.8, 17.9 22.6, 15.6 26.2 L28.4 26.2 C26.1 22.6, 26.1 18.8, 27.2 14.2 Z"
          fill={`url(#${gradStem})`}
        />
        <ellipse cx="22" cy="13.4" rx="8.3" ry="4.5" fill="#730704" />
        <ellipse cx="22" cy="11.6" rx="8.1" ry="4.3" fill={`url(#${gradCap})`} />
        <ellipse
          cx="19.3"
          cy="10.1"
          rx="3.1"
          ry="1.2"
          fill="#FFFFFF"
          fillOpacity="0.48"
        />
      </g>
    </svg>
  );
});

interface PinnedPaperNoteProps {
  title: string;
  tilt: "left" | "center" | "right";
  uid: string;
  animate: boolean;
  delay: number;
  children: React.ReactNode;
}

function PinnedPaperNote({
  title,
  tilt,
  uid,
  animate,
  delay,
  children,
}: PinnedPaperNoteProps) {
  const restRotate = tilt === "left" ? -1.4 : tilt === "right" ? 1.5 : 0;
  const hoverRotate = tilt === "left" ? -0.4 : tilt === "right" ? 0.4 : 0;
  const paperGradId = `${uid}-paper-grad-${tilt}`;
  const curlShadeId = `${uid}-curl-shade-${tilt}`;
  const floorShadowId = `${uid}-floor-shadow-${tilt}`;

  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 18 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex w-full justify-center pt-5"
    >
      <motion.div
        whileHover={animate ? { y: -4, rotate: hoverRotate } : undefined}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        style={{ rotate: restRotate, transformOrigin: "50% 4%" }}
        className="relative w-full max-w-[306px]"
      >
        <div className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2">
          <Pushpin3D angle={tilt} uid={uid} />
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 310 326"
          fill="none"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient
              id={paperGradId}
              x1="10%"
              y1="0%"
              x2="92%"
              y2="100%"
            >
              <stop offset="0%" stopColor="var(--cp-paper-top)" />
              <stop offset="68%" stopColor="var(--cp-paper-mid)" />
              <stop offset="100%" stopColor="var(--cp-paper-bottom)" />
            </linearGradient>

            <linearGradient
              id={curlShadeId}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="var(--cp-curl-0)" stopOpacity="0" />
              <stop
                offset="44%"
                stopColor="var(--cp-curl-1)"
                stopOpacity="0.48"
              />
              <stop
                offset="74%"
                stopColor="var(--cp-curl-2)"
                stopOpacity="0.88"
              />
              <stop
                offset="92%"
                stopColor="var(--cp-curl-3)"
                stopOpacity="0.96"
              />
              <stop
                offset="100%"
                stopColor="var(--cp-curl-4)"
                stopOpacity="0.6"
              />
            </linearGradient>

            <radialGradient
              id={floorShadowId}
              cx="68%"
              cy="64%"
              r="55%"
              fx="74%"
              fy="68%"
            >
              <stop
                offset="0%"
                stopColor="var(--cp-floor-shadow)"
                stopOpacity="0.22"
              />
              <stop
                offset="52%"
                stopColor="var(--cp-floor-shadow)"
                stopOpacity="0.09"
              />
              <stop
                offset="100%"
                stopColor="var(--cp-floor-shadow)"
                stopOpacity="0"
              />
            </radialGradient>
          </defs>

          <path
            d="M 16 308 L 288 228 C 316 258, 326 298, 294 326 C 266 346, 174 342, 16 326 Z"
            fill={`url(#${floorShadowId})`}
          />

          <path
            d="M 4 2 L 306 2 L 306 226 C 304 268, 274 304, 218 318 C 184 326, 118 325, 4 324 Z"
            fill={`url(#${paperGradId})`}
            stroke="var(--cp-paper-border)"
            strokeWidth="1"
          />

          <path
            d="M 192 321 C 242 308, 286 276, 306 226 C 296 266, 268 302, 218 318 C 208 321, 200 322, 192 321 Z"
            fill={`url(#${curlShadeId})`}
          />
          <path
            d="M 218 318 C 262 302, 292 268, 305 230 C 282 262, 250 288, 204 316 Z"
            fill={`url(#${curlShadeId})`}
            fillOpacity="0.7"
          />
        </svg>

        <div className="relative z-10 flex min-h-[316px] flex-col px-6 pb-8 pt-7">
          <h3
            className="mb-4 text-sm font-normal tracking-tight"
            style={{ color: "var(--cp-ink-secondary)" }}
          >
            {title}
          </h3>
          <div className="relative flex-1">{children}</div>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface IntegrationApp {
  id: string;
  name: string;
  status: string;
  left: string;
  top: string;
  zIndex: number;
  tiltDeg: number;
  icon: React.ReactNode;
}

const INTEGRATIONS: IntegrationApp[] = [
  {
    id: "docs",
    name: "Docs",
    status: "Synced",
    left: "8%",
    top: "24px",
    zIndex: 10,
    tiltDeg: -5,
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <rect x="4" y="4" width="24" height="24" rx="4.5" fill="#111827" />
        <path
          d="M10.5 22V10.5L18.8 22H21.5V10H19V17.4L12.8 10H10.5V22Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    id: "mail",
    name: "Mail",
    status: "Connected",
    left: "37%",
    top: "8px",
    zIndex: 20,
    tiltDeg: 5,
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <path
          d="M4.5 10.5C4.5 8.8 5.9 7.5 7.5 7.5H9.2L16 12.9L22.8 7.5H24.5C26.1 7.5 27.5 8.8 27.5 10.5V22.5C27.5 23.6 26.6 24.5 25.5 24.5H22.8V14.1L16 19.3L9.2 14.1V24.5H6.5C5.4 24.5 4.5 23.6 4.5 22.5V10.5Z"
          fill="#EA4335"
        />
        <path
          d="M4.5 11.2V22.5C4.5 23.6 5.4 24.5 6.5 24.5H9.2V14.1L4.5 11.2Z"
          fill="#4285F4"
        />
        <path
          d="M27.5 11.2V22.5C27.5 23.6 26.6 24.5 25.5 24.5H22.8V14.1L27.5 11.2Z"
          fill="#34A853"
        />
        <path d="M22.8 7.5L27.5 10.5V14.1L22.8 17.5V7.5Z" fill="#FBBC05" />
      </svg>
    ),
  },
  {
    id: "chat",
    name: "Team Chat",
    status: "Active",
    left: "66%",
    top: "30px",
    zIndex: 15,
    tiltDeg: 7,
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <rect x="5.5" y="13" width="8.5" height="3.4" rx="1.7" fill="#36C5F0" />
        <circle cx="12.3" cy="9.4" r="1.9" fill="#36C5F0" />
        <rect x="15.8" y="5.5" width="3.4" height="8.5" rx="1.7" fill="#2EB67D" />
        <circle cx="22.6" cy="12.3" r="1.9" fill="#2EB67D" />
        <rect x="18" y="15.8" width="8.5" height="3.4" rx="1.7" fill="#ECB22E" />
        <circle cx="19.7" cy="22.6" r="1.9" fill="#ECB22E" />
        <rect x="13" y="18" width="3.4" height="8.5" rx="1.7" fill="#E01E5A" />
        <circle cx="9.4" cy="19.7" r="1.9" fill="#E01E5A" />
      </svg>
    ),
  },
  {
    id: "calendar",
    name: "Calendar",
    status: "2-way sync",
    left: "24%",
    top: "88px",
    zIndex: 25,
    tiltDeg: 7,
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <rect x="4.5" y="4.5" width="23" height="23" rx="4.5" fill="#4285F4" />
        <rect x="9.2" y="9.2" width="13.6" height="13.6" rx="1.5" fill="#FFFFFF" />
        <path d="M22.8 22.8L27.5 22.8L22.8 27.5Z" fill="#EA4335" />
        <rect x="9.2" y="22.8" width="13.6" height="4.7" fill="#34A853" />
        <rect x="22.8" y="9.2" width="4.7" height="13.6" fill="#FBBC05" />
        <path
          d="M12.1 14.1H15.3L13.5 16C14.8 16.1 15.5 16.9 15.5 17.9C15.5 19.2 14.4 19.9 13.1 19.9C12.1 19.9 11.5 19.5 11.1 18.8L12 18.1C12.3 18.5 12.6 18.7 13.1 18.7C13.7 18.7 14.1 18.4 14.1 17.8C14.1 17.3 13.7 17 13 17H12.1V16L13.6 15.1H12.1V14.1ZM17.8 14.1H19.3V19.7H17.9V15.6L16.8 16.3L16.3 15.3L17.8 14.1Z"
          fill="#1D4ED8"
        />
      </svg>
    ),
  },
  {
    id: "notes",
    name: "Field Notes",
    status: "Connected",
    left: "54%",
    top: "96px",
    zIndex: 30,
    tiltDeg: -5,
    icon: (
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <path
          d="M8.5 11.5C8.5 8.3 11.2 6 15.2 6C20 6 23.5 8.5 23.5 13.5V19.8C23.5 23.4 20.9 26 17.3 26C14.8 26 13.1 24.5 13.1 22.4C13.1 21 14 20 15.3 20C16.2 20 17 20.6 17.1 21.4C17.9 21.4 18.7 20.6 18.7 19.5V17.6C17.5 18.4 15.9 18.8 14.3 18.8C10.8 18.8 8.5 16.2 8.5 11.5Z"
          fill="#00A82D"
        />
        <circle cx="18" cy="12.4" r="1.4" fill="#FFFFFF" />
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
    const ringRadius = 40;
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

    const selectedApp = INTEGRATIONS.find((i) => i.id === activeIntegration);

    const scopedCss = `
      [data-calm-hero="${uid}"][data-calm-theme="light"],
      [data-calm-hero="${uid}"][data-calm-theme="auto"] {
        --cp-outer-bg: #ffffff;
        --cp-surface-bg: linear-gradient(180deg, #f6fbfa 0%, #f8fbfb 46%, #f0f4f5 100%);
        --cp-surface-border: #eaf0ef;
        --cp-ink-primary: #1d3236;
        --cp-ink-secondary: #374649;
        --cp-ink-muted: #748184;
        --cp-nav-link: #465356;
        --cp-pill-bg: rgba(255, 255, 255, 0.92);
        --cp-pill-border: rgba(226, 234, 233, 0.9);
        --cp-pill-shadow: 0 8px 22px -8px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.03);
        --cp-btn-dark-bg: linear-gradient(180deg, #323739 0%, #151819 72%, #101314 100%);
        --cp-btn-dark-fg: #ffffff;
        --cp-btn-dark-shadow: 0 16px 30px -6px rgba(14, 20, 22, 0.44), 0 6px 12px -4px rgba(14, 20, 22, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.22);
        --cp-badge-dark-shadow: 0 6px 14px -3px rgba(14, 20, 22, 0.45);
        --cp-signin-bg: #ffffff;
        --cp-signin-border: #e6eceb;
        --cp-signin-fg: #3b4749;
        --cp-paper-top: #ffffff;
        --cp-paper-mid: #fcfefe;
        --cp-paper-bottom: #f3f7f7;
        --cp-paper-border: #edf2f2;
        --cp-curl-0: #ffffff;
        --cp-curl-1: #eef3f4;
        --cp-curl-2: #d8e1e4;
        --cp-curl-3: #c7d3d7;
        --cp-curl-4: #a5b4b9;
        --cp-floor-shadow: #0f172a;
        --cp-glass-bg: rgba(255, 255, 255, 0.92);
        --cp-glass-border: rgba(255, 255, 255, 0.95);
        --cp-glass-ring: rgba(226, 234, 235, 0.75);
        --cp-glass-shadow: 0 14px 28px -10px rgba(15, 23, 42, 0.11), 0 3px 8px -2px rgba(15, 23, 42, 0.05);
        --cp-track-bg: #eef2f3;
        --cp-accent: ${palette.main};
        --cp-accent-soft: ${palette.soft};
        --cp-accent-text: ${palette.text};
        --cp-cal-top: #fafcfc;
        --cp-cal-mid: #eef2f3;
        --cp-cal-bottom: #d9e1e3;
        --cp-cal-edge: #cfd8da;
        --cp-cal-text: #839094;
      }
      [data-calm-hero="${uid}"][data-calm-theme="dark"],
      .dark [data-calm-hero="${uid}"][data-calm-theme="auto"] {
        --cp-outer-bg: #0b0f11;
        --cp-surface-bg: linear-gradient(180deg, #10191b 0%, #0d1416 50%, #090e10 100%);
        --cp-surface-border: #1e2a2d;
        --cp-ink-primary: #edf5f4;
        --cp-ink-secondary: #cad6d8;
        --cp-ink-muted: #8a999c;
        --cp-nav-link: #9eb0b3;
        --cp-pill-bg: rgba(22, 31, 34, 0.88);
        --cp-pill-border: rgba(45, 62, 66, 0.85);
        --cp-pill-shadow: 0 8px 22px -8px rgba(0, 0, 0, 0.5);
        --cp-btn-dark-bg: linear-gradient(180deg, #f3f7f7 0%, #dbe5e4 100%);
        --cp-btn-dark-fg: #0d1517;
        --cp-btn-dark-shadow: 0 16px 30px -6px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.6);
        --cp-badge-dark-shadow: 0 6px 14px -3px rgba(0, 0, 0, 0.5);
        --cp-signin-bg: #141d20;
        --cp-signin-border: #263438;
        --cp-signin-fg: #e4eef0;
        --cp-paper-top: #182225;
        --cp-paper-mid: #151e21;
        --cp-paper-bottom: #11191b;
        --cp-paper-border: #253337;
        --cp-curl-0: #182225;
        --cp-curl-1: #1e2b2f;
        --cp-curl-2: #27373c;
        --cp-curl-3: #304349;
        --cp-curl-4: #0a0f10;
        --cp-floor-shadow: #000000;
        --cp-glass-bg: rgba(28, 39, 43, 0.88);
        --cp-glass-border: rgba(58, 76, 82, 0.6);
        --cp-glass-ring: rgba(48, 64, 69, 0.7);
        --cp-glass-shadow: 0 14px 28px -10px rgba(0, 0, 0, 0.55), 0 3px 8px -2px rgba(0, 0, 0, 0.35);
        --cp-track-bg: #263438;
        --cp-accent: ${palette.main};
        --cp-accent-soft: ${palette.softDark};
        --cp-accent-text: ${palette.textDark};
        --cp-cal-top: #273438;
        --cp-cal-mid: #1f2b2e;
        --cp-cal-bottom: #172023;
        --cp-cal-edge: #11181a;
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
          <header className="flex w-full items-center justify-between px-6 py-4 sm:px-9">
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
                width="28"
                height="24"
                viewBox="0 0 28 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M6.4 3.4L7.4 6.2L10.2 7.2L7.4 8.2L6.4 11L5.4 8.2L2.6 7.2L5.4 6.2L6.4 3.4Z"
                  fill="var(--cp-accent)"
                />
                <path
                  d="M16.6 5.2C20.5 5.2 23.6 8.2 23.6 12C23.6 15.8 20.5 18.8 16.6 18.8C14.4 18.8 12.5 17.8 11.2 16.3L13.3 14.4C14.1 15.4 15.3 16 16.6 16C18.9 16 20.8 14.2 20.8 12C20.8 9.8 18.9 8 16.6 8C14.8 8 13.3 9.1 12.7 10.6H16.4V13.2H9.7C9.7 8.6 12.7 5.2 16.6 5.2Z"
                  fill="var(--cp-accent)"
                />
                <circle cx="8.6" cy="17.6" r="2.4" fill="var(--cp-accent)" />
              </svg>
              <span
                className="text-xl font-medium tracking-tight"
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
                  className="rounded-sm text-sm font-normal transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ color: "var(--cp-nav-link)" }}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <button
              type="button"
              onClick={onSignInClick}
              className="rounded-lg px-4 py-1.5 text-sm font-normal transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{
                backgroundColor: "var(--cp-signin-bg)",
                border: "1px solid var(--cp-signin-border)",
                color: "var(--cp-signin-fg)",
              }}
            >
              {signInLabel}
            </button>
          </header>
        )}

        <div className="w-full px-2 pb-3 sm:px-3">
          <div
            className="relative overflow-hidden rounded-3xl px-5 pb-16 pt-11 sm:px-10 sm:pb-20 sm:pt-12"
            style={{
              background: "var(--cp-surface-bg)",
              border: "1px solid var(--cp-surface-border)",
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-36 opacity-35"
              style={{
                background:
                  "radial-gradient(55% 100% at 50% 0%, var(--cp-accent-soft) 0%, transparent 100%)",
              }}
            />

            <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
              <motion.div
                initial={shouldAnimate ? { opacity: 0, y: 8 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="mb-7 inline-flex items-center gap-3 rounded-full p-1 pr-4 backdrop-blur-md"
                style={{
                  backgroundColor: "var(--cp-pill-bg)",
                  border: "1px solid var(--cp-pill-border)",
                  boxShadow: "var(--cp-pill-shadow)",
                }}
              >
                <span
                  className="rounded-full px-3.5 py-1 text-xs font-medium"
                  style={{
                    background: "var(--cp-btn-dark-bg)",
                    color: "var(--cp-btn-dark-fg)",
                    boxShadow: "var(--cp-badge-dark-shadow)",
                  }}
                >
                  {badgeTag}
                </span>
                <span
                  className="text-xs font-normal tracking-tight sm:text-sm"
                  style={{ color: "var(--cp-ink-secondary)" }}
                >
                  {badgeText}
                </span>
              </motion.div>

              <motion.h1
                initial={shouldAnimate ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-medium tracking-tight"
                style={{
                  color: "var(--cp-ink-primary)",
                  fontSize: "clamp(2.4rem, 5.4vw, 4.35rem)",
                  lineHeight: 1.08,
                  letterSpacing: "-0.038em",
                }}
              >
                <span className="inline-flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2">
                  <span>{headlinePrefix}</span>

                  <motion.button
                    type="button"
                    onClick={handleAdvanceDay}
                    whileHover={
                      shouldAnimate ? { scale: 1.06, rotate: -3 } : undefined
                    }
                    whileTap={
                      shouldAnimate ? { scale: 0.96, rotate: -9 } : undefined
                    }
                    transition={{
                      type: "spring",
                      stiffness: 360,
                      damping: 25,
                    }}
                    aria-label={`Today is day ${String(dayCount).padStart(2, "0")}. Click to advance day.`}
                    title="Click to flip day"
                    className="relative mx-0.5 inline-flex h-14 w-14 flex-col items-center justify-center rounded-xl align-middle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-16 sm:w-16"
                    style={{
                      rotate: -7,
                      background:
                        "linear-gradient(155deg, var(--cp-cal-top) 0%, var(--cp-cal-mid) 56%, var(--cp-cal-bottom) 100%)",
                      boxShadow:
                        "0 14px 24px -8px rgba(15, 23, 42, 0.25), 0 4px 0 var(--cp-cal-edge), inset 0 1.5px 1px rgba(255, 255, 255, 0.9)",
                      border: "1px solid var(--cp-paper-border)",
                    }}
                  >
                    <span
                      className="text-[7px] font-semibold uppercase tracking-widest opacity-65"
                      style={{ color: "var(--cp-cal-text)" }}
                    >
                      TODAY
                    </span>
                    <span
                      className="tabular-nums text-2xl font-bold leading-none tracking-tight sm:text-3xl"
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
                initial={shouldAnimate ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-4 max-w-lg text-sm leading-relaxed sm:text-base"
                style={{ color: "var(--cp-ink-muted)" }}
              >
                {subtitle}
              </motion.p>

              <motion.div
                initial={shouldAnimate ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.16,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-8"
              >
                <motion.button
                  type="button"
                  onClick={handleCtaPress}
                  whileHover={
                    shouldAnimate ? { y: -2, scale: 1.02 } : undefined
                  }
                  whileTap={shouldAnimate ? { scale: 0.98 } : undefined}
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{
                    background: "var(--cp-btn-dark-bg)",
                    color: "var(--cp-btn-dark-fg)",
                    boxShadow: "var(--cp-btn-dark-shadow)",
                  }}
                >
                  <span>{ctaStarted ? "Session active" : ctaLabel}</span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M8.5 1.5L9.9 6.1L14.5 7.5L9.9 8.9L8.5 13.5L7.1 8.9L2.5 7.5L7.1 6.1L8.5 1.5Z"
                      fill="currentColor"
                    />
                    <path
                      d="M3.2 2L3.7 3.5L5.2 4L3.7 4.5L3.2 6L2.7 4.5L1.2 4L2.7 3.5L3.2 2Z"
                      fill="currentColor"
                      fillOpacity="0.85"
                    />
                  </svg>
                </motion.button>
              </motion.div>
            </div>

            <div className="relative z-10 mx-auto mt-16 grid max-w-5xl grid-cols-1 items-start justify-items-center gap-12 md:grid-cols-3 md:gap-8 lg:gap-10">
              {/* NOTE 1: Daily Task assignments */}
              <PinnedPaperNote
                title="Daily Task assignments"
                tilt="left"
                uid={uid}
                animate={shouldAnimate}
                delay={0.2}
              >
                <div className="flex flex-col gap-3.5 pt-1">
                  {taskList.slice(0, 2).map((task, idx) => {
                    const cardTilt = idx === 0 ? 2.4 : -4.8;
                    const offsetClass = idx === 0 ? "ml-3" : "mr-2";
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
                          backgroundColor: "var(--cp-glass-bg)",
                          border: "1px solid var(--cp-glass-ring)",
                          boxShadow: "var(--cp-glass-shadow)",
                        }}
                        aria-label={`${task.title}, ${task.progress}% complete. Click to update progress.`}
                        className={cn(
                          "w-[92%] rounded-2xl p-3.5 text-left backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          offsetClass
                        )}
                      >
                        <div
                          className="text-xs font-semibold leading-snug tracking-tight"
                          style={{ color: "var(--cp-ink-primary)" }}
                        >
                          {task.title}
                        </div>
                        <div
                          className="mt-0.5 text-[11px]"
                          style={{ color: "var(--cp-ink-muted)" }}
                        >
                          {task.category}
                        </div>

                        <div className="mt-3 flex items-center justify-between text-[11px]">
                          <span
                            className="font-medium"
                            style={{ color: "var(--cp-ink-secondary)" }}
                          >
                            Progress
                          </span>
                          <span
                            className="tabular-nums font-medium"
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
                            className="inline-flex items-center gap-1 text-[11px]"
                            style={{ color: "var(--cp-ink-secondary)" }}
                          >
                            <Clock
                              className="h-3 w-3 opacity-70"
                              aria-hidden="true"
                            />
                            <span>{task.daysLeft}</span>
                          </span>
                          <div className="flex -space-x-1.5">
                            {task.avatars.slice(0, 4).map((initials, aIdx) => (
                              <span
                                key={`${task.id}-${initials}`}
                                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[7px] font-semibold text-white ring-1 ring-white"
                                style={{
                                  background:
                                    AVATAR_SWATCHES[
                                      aIdx % AVATAR_SWATCHES.length
                                    ],
                                }}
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
              </PinnedPaperNote>

              {/* NOTE 2: Pomodoro Timer */}
              <PinnedPaperNote
                title="Pomodoro Timer"
                tilt="center"
                uid={uid}
                animate={shouldAnimate}
                delay={0.26}
              >
                <div className="relative h-[228px] w-full">
                  <div
                    className="absolute left-2 top-1 w-[134px] -rotate-6 rounded-2xl p-3.5 backdrop-blur-md"
                    style={{
                      backgroundColor: "var(--cp-glass-bg)",
                      border: "1px solid var(--cp-glass-ring)",
                      boxShadow: "var(--cp-glass-shadow)",
                    }}
                  >
                    <div
                      className="inline-flex items-center gap-1 rounded-full p-0.5"
                      style={{ backgroundColor: "var(--cp-accent-soft)" }}
                    >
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
                              ? "var(--cp-glass-bg)"
                              : "transparent",
                          color: "var(--cp-ink-secondary)",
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
                              ? "var(--cp-glass-bg)"
                              : "transparent",
                          color: "var(--cp-ink-muted)",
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
                      className="mt-1 text-[11px]"
                      style={{ color: "var(--cp-ink-muted)" }}
                    >
                      {timerMode === "focus" ? "Time to focus" : "Short rest"}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRunning(true)}
                      className="mt-3 rounded-full px-4 py-1 text-xs font-medium transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{
                        backgroundColor: "var(--cp-track-bg)",
                        color: "var(--cp-ink-secondary)",
                      }}
                    >
                      Start
                    </button>
                  </div>

                  <div
                    className="absolute bottom-2 right-1 z-10 w-[156px] rotate-6 rounded-2xl p-3.5 backdrop-blur-md"
                    style={{
                      backgroundColor: "var(--cp-glass-bg)",
                      border: "1px solid var(--cp-glass-ring)",
                      boxShadow: "var(--cp-glass-shadow)",
                    }}
                  >
                    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                      <svg
                        viewBox="0 0 96 96"
                        className="h-24 w-24 -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="48"
                          cy="48"
                          r={ringRadius}
                          fill="none"
                          stroke="var(--cp-track-bg)"
                          strokeWidth="7.5"
                        />
                        <circle
                          cx="48"
                          cy="48"
                          r={ringRadius}
                          fill="none"
                          stroke="var(--cp-accent)"
                          strokeWidth="7.5"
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
                          className="mt-1 text-[10px]"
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
                        onClick={() => setIsRunning(false)}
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
                        <Timer className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </PinnedPaperNote>

              {/* NOTE 3: Integration with all your tools */}
              <PinnedPaperNote
                title="Integration with all your tools"
                tilt="right"
                uid={uid}
                animate={shouldAnimate}
                delay={0.32}
              >
                <div className="relative h-[228px] w-full">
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
                        className="absolute flex h-16 w-16 items-center justify-center rounded-2xl backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          left: app.left,
                          top: app.top,
                          zIndex: isSelected ? 40 : app.zIndex,
                          rotate: app.tiltDeg,
                          backgroundColor: "var(--cp-glass-bg)",
                          border: isSelected
                            ? "1.5px solid var(--cp-accent)"
                            : "1px solid var(--cp-glass-ring)",
                          boxShadow: "var(--cp-glass-shadow)",
                        }}
                      >
                        {app.icon}
                      </motion.button>
                    );
                  })}

                  {selectedApp && (
                    <div className="absolute bottom-1 left-0 right-0 flex justify-center">
                      <span
                        className="rounded-full px-3 py-0.5 text-xs font-medium"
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
              </PinnedPaperNote>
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
