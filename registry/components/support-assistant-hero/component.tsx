"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowRight, Gift, Menu, X } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type SupportHeroTheme = "auto" | "light" | "dark";
export type SupportHeroAccent = "magenta" | "emerald" | "violet";

export interface TelemetryMetric {
  label: string;
  value: string;
}

export interface SupportAssistantHeroProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Color theme mode: "auto" follows Tailwind .dark ancestor, "light" and "dark" force strict token isolation */
  theme?: SupportHeroTheme;
  /** Brand wordmark shown in the top-left header */
  brandName?: string;
  /** Navigation items in the floating top pill */
  navItems?: string[];
  /** Initially active navigation item */
  initialNav?: string;
  /** Primary CTA button label */
  ctaLabel?: string;
  /** Optional secondary trial badge label next to the primary CTA */
  trialBadgeText?: string;
  /** Subheadline copy above the CTA */
  subheadline?: string;
  /** Secondary helper line below subheadline */
  helperText?: string;
  /** Active businesses metric value */
  activeBusinesses?: number;
  /** Tickets resolved metric value */
  ticketsResolved?: number;
  /** Duration in seconds for one full telemetry marquee cycle */
  marqueeSpeed?: number;
  /** Enable cursor-reactive eye tracking and subtle 3D tilt on the robot mascot */
  interactiveRobot?: boolean;
  /** Primary accent palette for CTA, brand mark, and robot thruster accents */
  accentColor?: SupportHeroAccent;
  /** Custom telemetry items for the horizontal ticker */
  tickerItems?: TelemetryMetric[];
  /** Callback when a navigation tab is selected */
  onNavigate?: (item: string) => void;
  /** Callback when the primary CTA button is clicked */
  onCtaClick?: () => void;
  /** Callback when the trial badge is clicked */
  onTrialClick?: () => void;
  /** Callback when Login is clicked */
  onLoginClick?: () => void;
  /** Callback when Sign Up is clicked */
  onSignUpClick?: () => void;
}

const DEFAULT_NAV_ITEMS = [
  "Home",
  "Features",
  "Strategies",
  "Pricing",
  "Security",
  "Support",
];

const DEFAULT_TICKER_ITEMS: TelemetryMetric[] = [
  { label: "BUSINESSES", value: "18,732" },
  { label: "TICKETS RESOLVED", value: "3,256,789" },
  { label: "AUTOMATION RATE", value: "78%" },
  { label: "BOTS RUNNING", value: "1,247" },
  { label: "ACTIVE USERS", value: "18,732" },
  { label: "AVG RESPONSE", value: "0.8s" },
];

const ACCENT_TOKENS: Record<
  SupportHeroAccent,
  {
    primary: string;
    primaryHover: string;
    primaryHex: string;
    primaryLightHex: string;
    shadow: string;
    ring: string;
    pillStyle: React.CSSProperties;
    slash: string;
  }
> = {
  magenta: {
    primary: "bg-[#D83B9F]",
    primaryHover: "hover:bg-[#c32c8c]",
    primaryHex: "#D83B9F",
    primaryLightHex: "#F472B6",
    shadow: "shadow-[0_12px_28px_-8px_rgba(216,59,159,0.45)]",
    ring: "focus-visible:ring-[#D83B9F]",
    pillStyle: {
      backgroundColor: "var(--sah-pill-emerald-bg)",
      boxShadow: "inset 0 0 0 1px var(--sah-pill-emerald-ring)",
    },
    slash: "text-[#22D37A]",
  },
  emerald: {
    primary: "bg-[#10B981]",
    primaryHover: "hover:bg-[#059669]",
    primaryHex: "#10B981",
    primaryLightHex: "#34D399",
    shadow: "shadow-[0_12px_28px_-8px_rgba(16,185,129,0.45)]",
    ring: "focus-visible:ring-[#10B981]",
    pillStyle: {
      backgroundColor: "var(--sah-pill-emerald-bg)",
      boxShadow: "inset 0 0 0 1px var(--sah-pill-emerald-ring)",
    },
    slash: "text-[#10B981]",
  },
  violet: {
    primary: "bg-[#7C3AED]",
    primaryHover: "hover:bg-[#6D28D9]",
    primaryHex: "#8B5CF6",
    primaryLightHex: "#C084FC",
    shadow: "shadow-[0_12px_28px_-8px_rgba(124,58,237,0.45)]",
    ring: "focus-visible:ring-[#7C3AED]",
    pillStyle: {
      backgroundColor: "var(--sah-pill-violet-bg)",
      boxShadow: "inset 0 0 0 1px var(--sah-pill-violet-ring)",
    },
    slash: "text-[#8B5CF6]",
  },
};

function useCountUp(target: number, durationMs: number, disabled: boolean) {
  const [value, setValue] = useState(disabled ? target : 0);

  useEffect(() => {
    if (disabled) {
      setValue(target);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    const timer = window.setTimeout(() => {
      rafId = requestAnimationFrame(tick);
    }, 850);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(rafId);
    };
  }, [target, durationMs, disabled]);

  return value;
}

interface KineticWordProps {
  text: string;
  baseDelay: number;
  charStep?: number;
  reducedMotion: boolean;
  className?: string;
}

function KineticWord({
  text,
  baseDelay,
  charStep = 0.06,
  reducedMotion,
  className,
}: KineticWordProps) {
  const chars = Array.from(text);

  if (reducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={cn("inline-flex", className)} aria-hidden="true">
      {chars.map((char, idx) => {
        const delay = baseDelay + idx * charStep;
        return (
          <span key={`${char}-${idx}`} className="relative inline-block">
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 select-none text-[#28965A] will-change-[transform,opacity,filter]"
              initial={{ opacity: 0, filter: "blur(12px)", scale: 0.94 }}
              animate={{
                opacity: [0, 0.95, 0],
                filter: ["blur(12px)", "blur(4px)", "blur(0px)"],
                scale: [0.94, 0.99, 1],
              }}
              transition={{
                duration: 0.56,
                delay,
                times: [0, 0.45, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {char === " " ? "\u00A0" : char}
            </motion.span>

            <motion.span
              className="relative inline-block will-change-[transform,opacity,filter]"
              initial={{ opacity: 0, filter: "blur(9px)", scale: 0.95 }}
              animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
              transition={{
                duration: 0.52,
                delay: delay + 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {char === " " ? "\u00A0" : char}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

function BrandMark({
  accentHex,
  uid,
}: {
  accentHex: string;
  uid: string;
}) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient
          id={`${uid}-brand-grad`}
          x1="3"
          y1="2"
          x2="21"
          y2="22"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={accentHex} />
          <stop offset="100%" stopColor="#A21CAF" />
        </linearGradient>
      </defs>
      <path
        d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z"
        fill={`url(#${uid}-brand-grad)`}
      />
      <path
        d="M12 6.8L16.2 9.2V14.1L12 16.5L7.8 14.1V9.2L12 6.8Z"
        fill="#FFFFFF"
        fillOpacity="0.94"
      />
      <path
        d="M12 9.4L14.2 10.7V13.2L12 14.5L9.8 13.2V10.7L12 9.4Z"
        fill={accentHex}
      />
    </svg>
  );
}

function AvatarCluster({ uid }: { uid: string }) {
  const avatars = [
    { bg: "#FDE68A", shirt: "#1F2937", skin: "#E5A97C", hair: "#18181B" },
    { bg: "#BFDBFE", shirt: "#0F172A", skin: "#D99B72", hair: "#451A03" },
    { bg: "#E9D5FF", shirt: "#1E293B", skin: "#F1C29B", hair: "#27272A" },
  ];

  return (
    <div className="flex items-center -space-x-2" aria-hidden="true">
      {avatars.map((a, i) => (
        <span
          key={i}
          style={{ boxShadow: "0 0 0 2px var(--sah-avatar-ring)" }}
          className="relative inline-flex h-8 w-8 sm:h-9 sm:w-9 overflow-hidden rounded-full"
        >
          <svg viewBox="0 0 36 36" className="h-full w-full">
            <defs>
              <linearGradient
                id={`${uid}-av-${i}`}
                x1="0"
                y1="0"
                x2="36"
                y2="36"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={a.bg} />
                <stop offset="100%" stopColor="#E4E4E7" />
              </linearGradient>
            </defs>
            <rect width="36" height="36" fill={`url(#${uid}-av-${i})`} />
            <circle cx="18" cy="14" r="6.2" fill={a.skin} />
            <path
              d="M11.6 13.5C11.8 9.2 14.5 7.2 18 7.2C21.5 7.2 24.2 9.2 24.4 13.5C23.1 11.4 20.8 10.6 18 10.6C15.2 10.6 12.9 11.4 11.6 13.5Z"
              fill={a.hair}
            />
            <path
              d="M6.5 36C7.8 27.6 12.2 23.5 18 23.5C23.8 23.5 28.2 27.6 29.5 36H6.5Z"
              fill={a.shirt}
            />
          </svg>
        </span>
      ))}
    </div>
  );
}

interface MascotBotProps {
  uid: string;
  accentHex: string;
  accentLightHex: string;
  eyeX: ReturnType<typeof useSpring>;
  eyeY: ReturnType<typeof useSpring>;
  tiltX: ReturnType<typeof useSpring>;
  tiltY: ReturnType<typeof useSpring>;
  reducedMotion: boolean;
}

function MascotBot({
  uid,
  accentHex,
  accentLightHex,
  eyeX,
  eyeY,
  tiltX,
  tiltY,
  reducedMotion,
}: MascotBotProps) {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    let closeTimeout = 0;
    const interval = window.setInterval(() => {
      setBlinking(true);
      closeTimeout = window.setTimeout(() => setBlinking(false), 140);
    }, 3900);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(closeTimeout);
    };
  }, [reducedMotion]);

  return (
    <motion.div
      className="pointer-events-auto relative select-none"
      initial={
        reducedMotion
          ? { opacity: 1 }
          : { opacity: 0, scale: 0.58, y: 18, rotate: -4 }
      }
      animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.78, delay: 0.48, ease: [0.22, 1, 0.36, 1] }}
      style={
        reducedMotion
          ? undefined
          : {
              rotateX: tiltX,
              rotateY: tiltY,
              transformPerspective: 1000,
            }
      }
    >
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : {
                y: [-7, 7, -7],
                rotate: [-1.2, 1.2, -1.2],
              }
        }
        transition={
          reducedMotion
            ? undefined
            : {
                duration: 5.0,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
      >
        <svg
          viewBox="0 0 540 480"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-[310px] sm:w-[440px] md:w-[510px] lg:w-[580px] xl:w-[640px] drop-shadow-[0_32px_48px_rgba(9,12,24,0.20)]"
          role="img"
          aria-label="Friendly 3D support assistant robot mascot waving and giving a thumbs up"
        >
          <defs>
            <radialGradient id={`${uid}-shell-main`} cx="34%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="44%" stopColor="#F4F6FA" />
              <stop offset="76%" stopColor="#CBD5E1" />
              <stop offset="94%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#64748B" />
            </radialGradient>

            <radialGradient id={`${uid}-glass-dome`} cx="30%" cy="22%" r="78%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#E2E8F0" stopOpacity="0.18" />
              <stop offset="86%" stopColor="#1DF186" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.72" />
            </radialGradient>

            <radialGradient id={`${uid}-mint-rim`} cx="86%" cy="62%" r="54%">
              <stop offset="0%" stopColor="#1DF186" stopOpacity="0.75" />
              <stop offset="48%" stopColor="#34D399" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1DF186" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${uid}-pink-bounce`} cx="45%" cy="94%" r="42%">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.4" />
              <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
            </radialGradient>

            <linearGradient
              id={`${uid}-glass-sheen`}
              x1="150"
              y1="96"
              x2="335"
              y2="295"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="38%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <linearGradient
              id={`${uid}-visor`}
              x1="172"
              y1="162"
              x2="316"
              y2="312"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#1E212B" />
              <stop offset="36%" stopColor="#0A0B0F" />
              <stop offset="100%" stopColor="#040507" />
            </linearGradient>

            <radialGradient id={`${uid}-antenna-orb`} cx="32%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#FAF5FF" />
              <stop offset="30%" stopColor="#D8B4FE" />
              <stop offset="70%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#581C87" />
            </radialGradient>

            <linearGradient id={`${uid}-chrome`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="38%" stopColor="#F8FAFC" />
              <stop offset="68%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>

            <linearGradient
              id={`${uid}-accent-ring`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={accentLightHex} />
              <stop offset="48%" stopColor={accentHex} />
              <stop offset="100%" stopColor="#701A75" />
            </linearGradient>

            <linearGradient
              id={`${uid}-dark-joint`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#52525B" />
              <stop offset="35%" stopColor="#27272A" />
              <stop offset="78%" stopColor="#121216" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>

            <filter
              id={`${uid}-eye-glow`}
              x="-45%"
              y="-45%"
              width="190%"
              height="190%"
            >
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter
              id={`${uid}-mint-glow`}
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feGaussianBlur stdDeviation="6.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <ellipse
            cx="260"
            cy="450"
            rx="92"
            ry="14"
            fill="#09090B"
            fillOpacity="0.11"
          />

          {/* LEFT ARM (Welcoming Open Hand) */}
          <g transform="translate(10, 8) rotate(-8 135 280)">
            <ellipse
              cx="148"
              cy="266"
              rx="22"
              ry="28"
              fill={`url(#${uid}-dark-joint)`}
              stroke="#71717A"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <path
              d="M148 258 C120 268 100 282 94 297 C88 310 107 323 124 312 C139 301 151 289 158 276 Z"
              fill={`url(#${uid}-shell-main)`}
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <ellipse
              cx="101"
              cy="297"
              rx="14"
              ry="21"
              transform="rotate(-24 101 297)"
              fill={`url(#${uid}-accent-ring)`}
            />
            <g>
              <ellipse
                cx="80"
                cy="293"
                rx="19"
                ry="15"
                transform="rotate(-14 80 293)"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#71717A"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              <rect
                x="66"
                y="258"
                width="10.5"
                height="27"
                rx="5.25"
                transform="rotate(-38 66 258)"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <rect
                x="41"
                y="273"
                width="30"
                height="9.5"
                rx="4.75"
                transform="rotate(-14 41 273)"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <rect
                x="37"
                y="286"
                width="33"
                height="9.5"
                rx="4.75"
                transform="rotate(-4 37 286)"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <rect
                x="45"
                y="299"
                width="27"
                height="9"
                rx="4.5"
                transform="rotate(8 45 299)"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <path
                d="M47 289H64"
                stroke="#1DF186"
                strokeOpacity="0.8"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* RIGHT ARM (Friendly Thumbs-Up) */}
          <g transform="translate(10, 8)">
            <ellipse
              cx="366"
              cy="266"
              rx="24"
              ry="30"
              transform="rotate(14 366 266)"
              fill={`url(#${uid}-dark-joint)`}
              stroke="#71717A"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <path
              d="M350 238 C368 236 385 252 383 279 C381 298 366 310 352 306"
              stroke={`url(#${uid}-accent-ring)`}
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M374 268 C395 279 420 285 433 270 C445 257 446 235 429 224 C415 216 401 226 395 245 C391 256 382 262 374 268 Z"
              fill={`url(#${uid}-shell-main)`}
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
            <ellipse
              cx="424"
              cy="236"
              rx="19"
              ry="10.5"
              transform="rotate(-24 424 236)"
              fill={`url(#${uid}-accent-ring)`}
            />
            <g>
              <rect
                x="416"
                y="166"
                width="14"
                height="46"
                rx="7"
                transform="rotate(8 416 166)"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.5"
                strokeWidth="1.1"
              />
              <path
                d="M422 177L421 194"
                stroke="#1DF186"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeOpacity="0.88"
              />
              <rect
                x="395"
                y="196"
                width="30"
                height="11.5"
                rx="5.75"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <rect
                x="393"
                y="209"
                width="32"
                height="11.5"
                rx="5.75"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <rect
                x="395"
                y="222"
                width="29"
                height="11"
                rx="5.5"
                fill={`url(#${uid}-dark-joint)`}
                stroke="#A1A1AA"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <path
                d="M401 200.5H416"
                stroke="#FFFFFF"
                strokeOpacity="0.5"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* LOWER THRUSTER BASE */}
          <g transform="translate(10, 8) rotate(11 248 360)">
            <path
              d="M194 340 C208 329 284 329 298 340 L288 378 C269 388 223 388 204 378 Z"
              fill={`url(#${uid}-dark-joint)`}
              stroke="#52525B"
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
            <circle cx="228" cy="356" r="4.5" fill={accentHex} />
            <circle cx="244" cy="356" r="4.5" fill="#C084FC" />
            <circle
              cx="260"
              cy="356"
              r="4.5"
              fill="#1DF186"
              filter={`url(#${uid}-eye-glow)`}
            />
            <ellipse
              cx="246"
              cy="382"
              rx="50"
              ry="15"
              fill={`url(#${uid}-accent-ring)`}
            />
            <ellipse
              cx="246"
              cy="396"
              rx="38"
              ry="10.5"
              fill="#A7F3D0"
              stroke="#1DF186"
              strokeWidth="4.2"
              filter={`url(#${uid}-mint-glow)`}
            />
            <ellipse cx="246" cy="396" rx="23" ry="5.5" fill="#0F172A" />
          </g>

          {/* ANTENNA */}
          <g transform="translate(10, 8) rotate(11 268 106)">
            <ellipse
              cx="268"
              cy="108"
              rx="38"
              ry="12"
              fill={`url(#${uid}-accent-ring)`}
            />
            <rect
              x="261"
              y="64"
              width="14"
              height="42"
              rx="5"
              fill={`url(#${uid}-chrome)`}
            />
            <motion.g
              animate={
                reducedMotion
                  ? undefined
                  : {
                      scale: [1, 1.06, 1],
                    }
              }
              transition={{
                duration: 2.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              style={{ transformOrigin: "268px 48px" }}
            >
              <circle
                cx="268"
                cy="48"
                r="25"
                fill={`url(#${uid}-antenna-orb)`}
                stroke="#F3E8FF"
                strokeWidth="1.6"
              />
              <ellipse
                cx="259"
                cy="39"
                rx="8"
                ry="4.8"
                transform="rotate(-28 259 39)"
                fill="#FFFFFF"
                fillOpacity="0.86"
              />
            </motion.g>
          </g>

          {/* MAIN SPHERICAL CHASSIS */}
          <g transform="translate(10, 8)">
            <circle
              cx="256"
              cy="232"
              r="132"
              fill={`url(#${uid}-glass-dome)`}
              stroke="#FFFFFF"
              strokeOpacity="0.88"
              strokeWidth="2.6"
            />
            <circle
              cx="256"
              cy="232"
              r="118"
              fill={`url(#${uid}-shell-main)`}
            />
            <circle
              cx="256"
              cy="232"
              r="118"
              fill={`url(#${uid}-mint-rim)`}
            />
            <circle
              cx="256"
              cy="232"
              r="118"
              fill={`url(#${uid}-pink-bounce)`}
            />
            <path
              d="M360 176 C377 216 371 270 339 309"
              stroke="#1DF186"
              strokeOpacity="0.78"
              strokeWidth="6.5"
              strokeLinecap="round"
              filter={`url(#${uid}-mint-glow)`}
            />
            <path
              d="M148 258 C154 294 177 325 213 339"
              stroke="#1DF186"
              strokeOpacity="0.52"
              strokeWidth="4.8"
              strokeLinecap="round"
            />

            {/* OBSIDIAN FACE VISOR */}
            <g transform="rotate(9 242 232)">
              <rect
                x="164"
                y="160"
                width="152"
                height="140"
                rx="60"
                fill="#E2E8F0"
                stroke="#94A3B8"
                strokeWidth="2.8"
              />
              <rect
                x="170"
                y="166"
                width="140"
                height="128"
                rx="54"
                fill={`url(#${uid}-visor)`}
              />
              <path
                d="M196 182 C218 172 262 172 284 182"
                stroke="#FFFFFF"
                strokeOpacity="0.25"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              <motion.g
                style={
                  reducedMotion
                    ? undefined
                    : {
                        x: eyeX,
                        y: eyeY,
                      }
                }
              >
                <motion.rect
                  x="200"
                  y="204"
                  width="24"
                  height="40"
                  rx="12"
                  fill="#1DF186"
                  filter={`url(#${uid}-eye-glow)`}
                  animate={{ scaleY: blinking ? 0.1 : 1 }}
                  transition={{ duration: 0.085 }}
                  style={{ transformOrigin: "212px 224px" }}
                />
                <motion.rect
                  x="256"
                  y="204"
                  width="24"
                  height="40"
                  rx="12"
                  fill="#1DF186"
                  filter={`url(#${uid}-eye-glow)`}
                  animate={{ scaleY: blinking ? 0.1 : 1 }}
                  transition={{ duration: 0.085 }}
                  style={{ transformOrigin: "268px 224px" }}
                />
                <path
                  d="M224 261 C233 271 247 271 256 261"
                  stroke="#1DF186"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                  filter={`url(#${uid}-eye-glow)`}
                />
              </motion.g>
            </g>

            <path
              d="M164 152 C192 118 242 108 286 118 C246 119 204 134 176 168 Z"
              fill={`url(#${uid}-glass-sheen)`}
            />
          </g>
        </svg>
      </motion.div>
    </motion.div>
  );
}

const SupportAssistantHero = React.forwardRef<
  HTMLElement,
  SupportAssistantHeroProps
>(
  (
    {
      theme = "auto",
      brandName = "Nuvora.Bot",
      navItems = DEFAULT_NAV_ITEMS,
      initialNav = "Home",
      ctaLabel = "Automate support",
      trialBadgeText = "14-day free trial",
      subheadline = "Friendly customer support bots that resolve issues while your team rests",
      helperText = "No credit card required.",
      activeBusinesses = 18732,
      ticketsResolved = 3256789,
      marqueeSpeed = 26,
      interactiveRobot = true,
      accentColor = "magenta",
      tickerItems = DEFAULT_TICKER_ITEMS,
      onNavigate,
      onCtaClick,
      onTrialClick,
      onLoginClick,
      onSignUpClick,
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const reducedMotion = useReducedMotion() ?? false;
    const containerRef = useRef<HTMLElement | null>(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [activeNav, setActiveNav] = useState(
      navItems.includes(initialNav) ? initialNav : navItems[0] ?? "Home"
    );

    const safeTheme: SupportHeroTheme =
      theme === "light" || theme === "dark" || theme === "auto"
        ? theme
        : "auto";
    const accent = ACCENT_TOKENS[accentColor] ?? ACCENT_TOKENS.magenta;

    const businessesCount = useCountUp(
      Math.max(0, activeBusinesses),
      1300,
      reducedMotion
    );
    const ticketsCount = useCountUp(
      Math.max(0, ticketsResolved),
      1550,
      reducedMotion
    );

    const rawEyeX = useMotionValue(0);
    const rawEyeY = useMotionValue(0);
    const rawTiltX = useMotionValue(0);
    const rawTiltY = useMotionValue(0);

    const eyeX = useSpring(rawEyeX, { stiffness: 180, damping: 24 });
    const eyeY = useSpring(rawEyeY, { stiffness: 180, damping: 24 });
    const tiltX = useSpring(rawTiltX, { stiffness: 140, damping: 22 });
    const tiltY = useSpring(rawTiltY, { stiffness: 140, damping: 22 });

    const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
      if (!interactiveRobot || reducedMotion || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      rawEyeX.set(nx * 7.5);
      rawEyeY.set(ny * 5.5);
      rawTiltY.set(nx * 5);
      rawTiltX.set(-ny * 4);
    };

    const handlePointerLeave = () => {
      rawEyeX.set(0);
      rawEyeY.set(0);
      rawTiltX.set(0);
      rawTiltY.set(0);
    };

    const safeMarqueeSpeed = Math.max(8, Math.min(90, marqueeSpeed));

    const setMergedRef = (node: HTMLElement | null) => {
      containerRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };

    return (
      <section
        ref={setMergedRef}
        data-theme={safeTheme}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`${brandName} Customer Support Assistant Hero`}
        style={{
          fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
          backgroundColor: "var(--sah-bg)",
          color: "var(--sah-ink)",
          ...style,
        }}
        className={cn(
          "sah-root relative w-full min-h-[760px] lg:min-h-[820px] flex flex-col justify-between overflow-hidden antialiased",
          className
        )}
        {...rest}
      >
        {/* TOP NAVIGATION BAR */}
        <motion.header
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="relative z-40 flex w-full items-center justify-between gap-4 px-5 pt-5 sm:px-10 sm:pt-7 lg:px-14"
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveNav(navItems[0] ?? "Home");
              onNavigate?.(navItems[0] ?? "Home");
            }}
            className={cn(
              "inline-flex items-center gap-2.5 rounded-lg text-[18px] font-bold tracking-[-0.03em] text-[var(--sah-ink)] focus-visible:outline-none focus-visible:ring-2",
              accent.ring
            )}
          >
            <BrandMark accentHex={accent.primaryHex} uid={uid} />
            <span>{brandName}</span>
          </a>

          <nav
            aria-label="Primary Navigation"
            style={{
              backgroundColor: "var(--sah-surface)",
              borderColor: "var(--sah-border)",
              boxShadow: "var(--sah-nav-shadow)",
            }}
            className="hidden md:flex items-center gap-1 rounded-full p-1.5 border"
          >
            {navItems.map((item) => {
              const isActive = activeNav === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setActiveNav(item);
                    onNavigate?.(item);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative rounded-full px-4 py-1.5 text-[13.5px] font-medium tracking-[-0.01em] focus-visible:outline-none focus-visible:ring-2",
                    accent.ring,
                    isActive
                      ? "text-[var(--sah-ink)]"
                      : "text-[var(--sah-muted)] hover:text-[var(--sah-ink)]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`${uid}-nav-pill`}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      style={accent.pillStyle}
                      className="absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10">{item}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={onLoginClick}
              className={cn(
                "rounded-xl px-3 py-2 text-[13.5px] font-medium text-[var(--sah-ink-secondary)] hover:text-[var(--sah-ink)] focus-visible:outline-none focus-visible:ring-2",
                accent.ring
              )}
            >
              Login
            </button>
            <button
              type="button"
              onClick={onSignUpClick}
              className={cn(
                "rounded-[12px] px-4 sm:px-5 py-2.5 text-[13.5px] font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sah-bg)]",
                accent.primary,
                accent.primaryHover,
                accent.ring
              )}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              style={{
                backgroundColor: "var(--sah-surface)",
                borderColor: "var(--sah-border)",
              }}
              className={cn(
                "inline-flex md:hidden h-10 w-10 items-center justify-center rounded-xl border text-[var(--sah-ink)] focus-visible:outline-none focus-visible:ring-2",
                accent.ring
              )}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </motion.header>

        {/* Mobile Dropdown Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile Navigation"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              style={{
                backgroundColor: "var(--sah-surface)",
                borderColor: "var(--sah-border)",
                boxShadow: "var(--sah-nav-shadow)",
              }}
              className="relative z-40 mx-5 mt-3 flex flex-wrap gap-1.5 rounded-2xl p-3 border md:hidden"
            >
              {navItems.map((item) => {
                const isActive = activeNav === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setActiveNav(item);
                      onNavigate?.(item);
                      setMobileMenuOpen(false);
                    }}
                    style={isActive ? accent.pillStyle : undefined}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[13px] font-medium",
                      isActive
                        ? "text-[var(--sah-ink)]"
                        : "text-[var(--sah-muted)] hover:bg-[var(--sah-surface-hover)] hover:text-[var(--sah-ink)]"
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>

        {/* MAIN FULL-BLEED HERO COMPOSITION */}
        <div className="relative flex flex-1 flex-col justify-between pt-7 pb-10 sm:pt-9 sm:pb-12">
          {/* TOP ROW: (01) + FRIENDLY CUSTOMER & Right Metrics */}
          <div className="relative z-10 flex w-full flex-col gap-6 px-5 sm:px-10 lg:flex-row lg:items-start lg:justify-between lg:px-14">
            <div className="relative max-w-full">
              <motion.span
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.25 }}
                className="mb-1.5 block text-[12px] font-medium tracking-wide text-[var(--sah-muted)]"
              >
                (01)
              </motion.span>
              <h1
                aria-label="Friendly Customer Support Assistant"
                className="font-semibold uppercase leading-[0.86] tracking-[-0.05em] text-[var(--sah-ink)] text-[clamp(3.1rem,8.6vw,7.8rem)]"
              >
                <span className="block pl-[13%] sm:pl-[17%]">
                  <KineticWord
                    text="FRIENDLY"
                    baseDelay={0.14}
                    charStep={0.058}
                    reducedMotion={reducedMotion}
                  />
                </span>
                <span className="block">
                  <KineticWord
                    text="CUSTOMER"
                    baseDelay={0.32}
                    charStep={0.058}
                    reducedMotion={reducedMotion}
                  />
                </span>
              </h1>
            </div>

            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.9, ease: "easeOut" }}
              className="flex flex-row flex-wrap items-start justify-between gap-6 sm:justify-start lg:flex-col lg:items-end lg:gap-8 lg:pt-3"
            >
              <div className="flex flex-col lg:items-end">
                <div className="flex items-center gap-3">
                  <AvatarCluster uid={uid} />
                  <span className="text-[30px] sm:text-[36px] font-semibold leading-none tracking-[-0.045em] tabular-nums text-[var(--sah-ink)]">
                    {businessesCount.toLocaleString()}
                  </span>
                </div>
                <span className="mt-1 text-[14px] font-normal tracking-[-0.02em] text-[var(--sah-ink-secondary)]">
                  active businesses
                </span>
              </div>

              <div className="flex flex-col lg:items-end">
                <span className="text-[30px] sm:text-[36px] font-semibold leading-none tracking-[-0.045em] tabular-nums text-[var(--sah-ink)]">
                  {ticketsCount.toLocaleString()}
                </span>
                <span className="mt-1 text-[14px] font-normal tracking-[-0.02em] text-[var(--sah-ink-secondary)]">
                  tickets resolved
                </span>
              </div>
            </motion.div>
          </div>

          {/* MIDDLE LAYER: FULL-BLEED INFINITE TELEMETRY MARQUEE STRIP */}
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.12, ease: "easeOut" }}
            aria-label="Live support metrics ticker"
            style={{
              backgroundColor: "var(--sah-surface)",
              borderColor: "var(--sah-border)",
            }}
            className="relative z-10 my-7 sm:my-10 w-full overflow-hidden border-y py-3.5"
          >
            <motion.div
              className="flex w-max items-center"
              animate={
                reducedMotion
                  ? undefined
                  : {
                      x: ["0%", "-50%"],
                    }
              }
              transition={
                reducedMotion
                  ? undefined
                  : {
                      duration: safeMarqueeSpeed,
                      repeat: Infinity,
                      ease: "linear",
                    }
              }
            >
              {[0, 1].map((dupIndex) => (
                <div
                  key={dupIndex}
                  aria-hidden={dupIndex === 1 ? "true" : undefined}
                  className="flex shrink-0 items-center"
                >
                  {tickerItems.map((metric, idx) => (
                    <div
                      key={`${dupIndex}-${idx}`}
                      className="flex items-center gap-2.5 pr-8 text-[11.5px] sm:text-[12.5px] tracking-[0.04em]"
                    >
                      <span className="font-medium uppercase text-[var(--sah-muted)]">
                        {metric.label}
                      </span>
                      <span className="font-bold tabular-nums text-[var(--sah-ink)]">
                        {metric.value}
                      </span>
                      <span
                        className={cn(
                          "pl-4 font-bold select-none",
                          accent.slash
                        )}
                        aria-hidden="true"
                      >
                        //
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* CENTERPIECE 3D MASCOT OVERLAY */}
          <div className="pointer-events-none relative z-20 mx-auto -my-16 flex justify-center sm:-my-24 lg:absolute lg:inset-0 lg:my-0 lg:items-center lg:justify-center lg:pt-8">
            <MascotBot
              uid={uid}
              accentHex={accent.primaryHex}
              accentLightHex={accent.primaryLightHex}
              eyeX={eyeX}
              eyeY={eyeY}
              tiltX={tiltX}
              tiltY={tiltY}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* BOTTOM ROW: Subheadline + CTA + Trial Badge & SUPPORT ASSISTANT */}
          <div className="relative z-30 mt-6 flex w-full flex-col-reverse gap-8 px-5 sm:px-10 lg:mt-16 lg:flex-row lg:items-end lg:justify-between lg:px-14">
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.92, ease: "easeOut" }}
              className="flex max-w-[460px] flex-col items-start gap-7"
            >
              <div className="max-w-[360px]">
                <p className="text-[19px] sm:text-[21px] font-medium leading-[1.28] tracking-[-0.035em] text-[var(--sah-ink)]">
                  {subheadline}
                </p>
                {helperText && (
                  <p className="mt-2 text-[18px] sm:text-[19px] font-normal tracking-[-0.025em] text-[var(--sah-muted)]">
                    {helperText}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3.5">
                <motion.button
                  type="button"
                  onClick={onCtaClick}
                  whileHover={reducedMotion ? undefined : { scale: 1.02 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  className={cn(
                    "group inline-flex h-[58px] items-center gap-5 rounded-[18px] pl-7 pr-2 text-[15px] font-medium tracking-[-0.01em] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sah-bg)]",
                    accent.primary,
                    accent.primaryHover,
                    accent.shadow,
                    accent.ring
                  )}
                >
                  <span>{ctaLabel}</span>
                  <span className="flex h-[44px] w-[44px] items-center justify-center rounded-[13px] bg-white text-[#090A0D] transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight
                      className="h-4 w-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                </motion.button>

                {trialBadgeText && (
                  <button
                    type="button"
                    onClick={onTrialClick ?? onCtaClick}
                    style={{
                      backgroundColor: "var(--sah-surface)",
                      borderColor: "var(--sah-border)",
                      boxShadow: "var(--sah-badge-shadow)",
                    }}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-4 py-3 text-[13.5px] font-semibold tracking-[-0.015em] text-[var(--sah-ink)] border hover:bg-[var(--sah-surface-hover)] focus-visible:outline-none focus-visible:ring-2",
                      accent.ring
                    )}
                  >
                    <Gift
                      className="h-4 w-4 text-[var(--sah-ink-secondary)]"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                    <span>{trialBadgeText}</span>
                  </button>
                )}
              </div>
            </motion.div>

            <div
              aria-hidden="true"
              className="pointer-events-none text-right font-semibold uppercase leading-[0.86] tracking-[-0.05em] text-[var(--sah-ink)] text-[clamp(3.1rem,8.6vw,7.8rem)]"
            >
              <span className="block">
                <KineticWord
                  text="SUPPORT"
                  baseDelay={0.56}
                  charStep={0.06}
                  reducedMotion={reducedMotion}
                />
              </span>
              <span className="block">
                <KineticWord
                  text="ASSISTANT"
                  baseDelay={0.86}
                  charStep={0.058}
                  reducedMotion={reducedMotion}
                />
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }
);

SupportAssistantHero.displayName = "SupportAssistantHero";

export {
  SupportAssistantHero,
  SupportAssistantHero as component,
  SupportAssistantHero as Component,
};
export default SupportAssistantHero;
