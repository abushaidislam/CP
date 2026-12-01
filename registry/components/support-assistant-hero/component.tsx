"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowRight } from "lucide-react";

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
  /** Color theme mode ("auto" follows Tailwind dark: class) */
  theme?: SupportHeroTheme;
  /** Brand wordmark shown in the top-left header */
  brandName?: string;
  /** Navigation items in the floating top pill */
  navItems?: string[];
  /** Initially active navigation item */
  initialNav?: string;
  /** Primary CTA button label */
  ctaLabel?: string;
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
    activePill: string;
    slash: string;
  }
> = {
  magenta: {
    primary: "bg-[#DF38A4]",
    primaryHover: "hover:bg-[#c82a90]",
    primaryHex: "#E334A9",
    primaryLightHex: "#F472B6",
    shadow: "shadow-[0_10px_28px_-6px_rgba(223,56,164,0.42)]",
    ring: "focus-visible:ring-[#DF38A4]",
    activePill:
      "bg-[#B7F2CF] text-zinc-950 dark:bg-emerald-500/25 dark:text-emerald-200",
    slash: "text-[#22D37A]",
  },
  emerald: {
    primary: "bg-[#10B981]",
    primaryHover: "hover:bg-[#059669]",
    primaryHex: "#10B981",
    primaryLightHex: "#34D399",
    shadow: "shadow-[0_10px_28px_-6px_rgba(16,185,129,0.42)]",
    ring: "focus-visible:ring-[#10B981]",
    activePill:
      "bg-[#B7F2CF] text-zinc-950 dark:bg-emerald-500/25 dark:text-emerald-200",
    slash: "text-[#10B981]",
  },
  violet: {
    primary: "bg-[#7C3AED]",
    primaryHover: "hover:bg-[#6D28D9]",
    primaryHex: "#8B5CF6",
    primaryLightHex: "#C084FC",
    shadow: "shadow-[0_10px_28px_-6px_rgba(124,58,237,0.42)]",
    ring: "focus-visible:ring-[#7C3AED]",
    activePill:
      "bg-[#DDD6FE] text-zinc-950 dark:bg-violet-500/25 dark:text-violet-200",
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
    }, 350);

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
  reducedMotion: boolean;
  className?: string;
}

function KineticWord({
  text,
  baseDelay,
  reducedMotion,
  className,
}: KineticWordProps) {
  const chars = Array.from(text);

  if (reducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={cn("inline-flex", className)} aria-hidden="true">
      {chars.map((char, idx) => (
        <motion.span
          key={`${char}-${idx}`}
          className="inline-block will-change-[transform,opacity,filter]"
          initial={{
            opacity: 0,
            filter: "blur(10px)",
            scale: 0.93,
            textShadow: "0 0 22px rgba(34, 197, 126, 0.9)",
          }}
          animate={{
            opacity: 1,
            filter: "blur(0px)",
            scale: 1,
            textShadow: "0 0 0px rgba(34, 197, 126, 0)",
          }}
          transition={{
            duration: 0.5,
            delay: baseDelay + idx * 0.045,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {char === " " ? "\u00A0" : char}
        </motion.span>
      ))}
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
        fillOpacity="0.92"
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
          className="relative inline-flex h-8 w-8 overflow-hidden rounded-full ring-2 ring-white dark:ring-zinc-900 shadow-sm"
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
      closeTimeout = window.setTimeout(() => setBlinking(false), 145);
    }, 4100);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(closeTimeout);
    };
  }, [reducedMotion]);

  return (
    <motion.div
      className="pointer-events-auto relative select-none"
      initial={
        reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.84, y: 24 }
      }
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.72, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      style={
        reducedMotion
          ? undefined
          : {
              rotateX: tiltX,
              rotateY: tiltY,
              transformPerspective: 900,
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
                duration: 5.2,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
      >
        <svg
          viewBox="0 0 520 460"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-[280px] sm:w-[360px] md:w-[410px] lg:w-[460px] drop-shadow-[0_26px_38px_rgba(15,23,42,0.18)]"
          role="img"
          aria-label="Friendly 3D support assistant robot mascot waving and giving a thumbs up"
        >
          <defs>
            <radialGradient id={`${uid}-shell-main`} cx="36%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="48%" stopColor="#F1F5F9" />
              <stop offset="82%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </radialGradient>

            <radialGradient id={`${uid}-mint-rim`} cx="84%" cy="64%" r="52%">
              <stop offset="0%" stopColor="#1DF186" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#34D399" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#1DF186" stopOpacity="0" />
            </radialGradient>

            <linearGradient
              id={`${uid}-glass-sheen`}
              x1="145"
              y1="92"
              x2="320"
              y2="290"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <linearGradient
              id={`${uid}-visor`}
              x1="168"
              y1="158"
              x2="308"
              y2="304"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#17191F" />
              <stop offset="45%" stopColor="#090A0D" />
              <stop offset="100%" stopColor="#040507" />
            </linearGradient>

            <radialGradient id={`${uid}-antenna-orb`} cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#F5D0FE" />
              <stop offset="38%" stopColor="#C084FC" />
              <stop offset="78%" stopColor="#7E22CE" />
              <stop offset="100%" stopColor="#581C87" />
            </radialGradient>

            <linearGradient id={`${uid}-chrome`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="45%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            <linearGradient
              id={`${uid}-accent-ring`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={accentLightHex} />
              <stop offset="50%" stopColor={accentHex} />
              <stop offset="100%" stopColor="#86198F" />
            </linearGradient>

            <linearGradient
              id={`${uid}-dark-joint`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#3F3F46" />
              <stop offset="45%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>

            <filter
              id={`${uid}-eye-glow`}
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter
              id={`${uid}-mint-glow`}
              x="-35%"
              y="-35%"
              width="170%"
              height="170%"
            >
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft ambient ground shadow */}
          <ellipse
            cx="248"
            cy="432"
            rx="84"
            ry="13"
            fill="#09090B"
            fillOpacity="0.11"
          />

          {/* LEFT ARM (Welcoming Open Hand) */}
          <g transform="rotate(-8 135 280)">
            <ellipse
              cx="148"
              cy="266"
              rx="20"
              ry="26"
              fill={`url(#${uid}-dark-joint)`}
            />
            <path
              d="M148 258 C122 268 102 282 96 296 C90 308 108 320 124 310 C138 300 150 288 156 276 Z"
              fill={`url(#${uid}-shell-main)`}
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <ellipse
              cx="102"
              cy="296"
              rx="13"
              ry="20"
              transform="rotate(-24 102 296)"
              fill={`url(#${uid}-accent-ring)`}
            />
            <g>
              <ellipse
                cx="82"
                cy="292"
                rx="18"
                ry="14"
                transform="rotate(-14 82 292)"
                fill={`url(#${uid}-dark-joint)`}
              />
              <rect
                x="68"
                y="258"
                width="10"
                height="26"
                rx="5"
                transform="rotate(-38 68 258)"
                fill={`url(#${uid}-dark-joint)`}
              />
              <rect
                x="44"
                y="273"
                width="28"
                height="9"
                rx="4.5"
                transform="rotate(-14 44 273)"
                fill={`url(#${uid}-dark-joint)`}
              />
              <rect
                x="40"
                y="286"
                width="31"
                height="9"
                rx="4.5"
                transform="rotate(-4 40 286)"
                fill={`url(#${uid}-dark-joint)`}
              />
              <rect
                x="47"
                y="298"
                width="26"
                height="8.5"
                rx="4.25"
                transform="rotate(8 47 298)"
                fill={`url(#${uid}-dark-joint)`}
              />
              <path
                d="M50 288.5H65"
                stroke="#1DF186"
                strokeOpacity="0.6"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* RIGHT ARM (Friendly Thumbs-Up) */}
          <g>
            <ellipse
              cx="364"
              cy="266"
              rx="22"
              ry="28"
              transform="rotate(14 364 266)"
              fill={`url(#${uid}-dark-joint)`}
            />
            <path
              d="M348 238 C366 236 382 252 380 278 C378 296 364 308 350 304"
              stroke={`url(#${uid}-accent-ring)`}
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M372 268 C392 278 416 284 428 270 C439 258 440 236 424 226 C411 218 398 228 392 246 C388 256 380 262 372 268 Z"
              fill={`url(#${uid}-shell-main)`}
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
            <ellipse
              cx="419"
              cy="238"
              rx="18"
              ry="10"
              transform="rotate(-24 419 238)"
              fill={`url(#${uid}-accent-ring)`}
            />
            <g>
              <rect
                x="412"
                y="170"
                width="13"
                height="44"
                rx="6.5"
                transform="rotate(8 412 170)"
                fill={`url(#${uid}-dark-joint)`}
              />
              <path
                d="M417 180L416 196"
                stroke="#1DF186"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.8"
              />
              <rect
                x="392"
                y="198"
                width="28"
                height="11"
                rx="5.5"
                fill={`url(#${uid}-dark-joint)`}
              />
              <rect
                x="390"
                y="210"
                width="30"
                height="11"
                rx="5.5"
                fill={`url(#${uid}-dark-joint)`}
              />
              <rect
                x="392"
                y="222"
                width="27"
                height="10.5"
                rx="5.25"
                fill={`url(#${uid}-dark-joint)`}
              />
              <path
                d="M398 202H412"
                stroke="#FFFFFF"
                strokeOpacity="0.35"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* LOWER THRUSTER BASE */}
          <g transform="rotate(11 248 360)">
            <path
              d="M196 340 C210 330 282 330 296 340 L286 376 C268 386 224 386 206 376 Z"
              fill={`url(#${uid}-dark-joint)`}
            />
            <circle cx="228" cy="356" r="4.2" fill={accentHex} />
            <circle cx="244" cy="356" r="4.2" fill="#C084FC" />
            <circle
              cx="260"
              cy="356"
              r="4.2"
              fill="#1DF186"
              filter={`url(#${uid}-eye-glow)`}
            />
            <ellipse
              cx="246"
              cy="380"
              rx="48"
              ry="14"
              fill={`url(#${uid}-accent-ring)`}
            />
            <ellipse
              cx="246"
              cy="393"
              rx="36"
              ry="10"
              fill="#A7F3D0"
              stroke="#1DF186"
              strokeWidth="4"
              filter={`url(#${uid}-mint-glow)`}
            />
            <ellipse cx="246" cy="393" rx="22" ry="5.5" fill="#0F172A" />
          </g>

          {/* ANTENNA */}
          <g transform="rotate(11 268 106)">
            <ellipse
              cx="268"
              cy="108"
              rx="36"
              ry="11"
              fill={`url(#${uid}-accent-ring)`}
            />
            <rect
              x="261"
              y="66"
              width="14"
              height="40"
              rx="5"
              fill={`url(#${uid}-chrome)`}
            />
            <motion.g
              animate={
                reducedMotion
                  ? undefined
                  : {
                      scale: [1, 1.05, 1],
                    }
              }
              transition={{
                duration: 2.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              style={{ transformOrigin: "268px 50px" }}
            >
              <circle
                cx="268"
                cy="50"
                r="24"
                fill={`url(#${uid}-antenna-orb)`}
                stroke="#E9D5FF"
                strokeWidth="1.5"
              />
              <ellipse
                cx="260"
                cy="41"
                rx="7.5"
                ry="4.5"
                transform="rotate(-28 260 41)"
                fill="#FFFFFF"
                fillOpacity="0.82"
              />
            </motion.g>
          </g>

          {/* MAIN SPHERICAL CHASSIS */}
          <g>
            <circle
              cx="256"
              cy="232"
              r="128"
              fill="#FFFFFF"
              fillOpacity="0.32"
              stroke="#FFFFFF"
              strokeOpacity="0.85"
              strokeWidth="3"
            />
            <circle
              cx="256"
              cy="232"
              r="116"
              fill={`url(#${uid}-shell-main)`}
            />
            <circle
              cx="256"
              cy="232"
              r="116"
              fill={`url(#${uid}-mint-rim)`}
            />
            <path
              d="M358 178 C374 216 368 268 338 306"
              stroke="#1DF186"
              strokeOpacity="0.72"
              strokeWidth="6"
              strokeLinecap="round"
              filter={`url(#${uid}-mint-glow)`}
            />
            <path
              d="M150 258 C156 292 178 322 212 336"
              stroke="#1DF186"
              strokeOpacity="0.45"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* OBSIDIAN FACE VISOR */}
            <g transform="rotate(9 242 232)">
              <rect
                x="166"
                y="162"
                width="148"
                height="136"
                rx="58"
                fill="#E2E8F0"
                stroke="#94A3B8"
                strokeWidth="2.5"
              />
              <rect
                x="172"
                y="168"
                width="136"
                height="124"
                rx="52"
                fill={`url(#${uid}-visor)`}
              />
              <path
                d="M196 184 C218 174 262 174 284 184"
                stroke="#FFFFFF"
                strokeOpacity="0.22"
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
                  x="202"
                  y="206"
                  width="22"
                  height="38"
                  rx="11"
                  fill="#1DF186"
                  filter={`url(#${uid}-eye-glow)`}
                  animate={{ scaleY: blinking ? 0.12 : 1 }}
                  transition={{ duration: 0.09 }}
                  style={{ transformOrigin: "213px 225px" }}
                />
                <motion.rect
                  x="256"
                  y="206"
                  width="22"
                  height="38"
                  rx="11"
                  fill="#1DF186"
                  filter={`url(#${uid}-eye-glow)`}
                  animate={{ scaleY: blinking ? 0.12 : 1 }}
                  transition={{ duration: 0.09 }}
                  style={{ transformOrigin: "267px 225px" }}
                />
                <path
                  d="M225 259 C233 268 247 268 255 259"
                  stroke="#1DF186"
                  strokeWidth="5"
                  strokeLinecap="round"
                  filter={`url(#${uid}-eye-glow)`}
                />
              </motion.g>
            </g>

            {/* Top-left glossy glass dome crescent highlight */}
            <path
              d="M168 154 C194 122 240 112 282 122 C244 122 204 136 178 168 Z"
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
      subheadline = "Friendly customer support bots that resolve issues while your team rests",
      helperText = "No credit card required.",
      activeBusinesses = 18732,
      ticketsResolved = 3256789,
      marqueeSpeed = 28,
      interactiveRobot = true,
      accentColor = "magenta",
      tickerItems = DEFAULT_TICKER_ITEMS,
      onNavigate,
      onCtaClick,
      onLoginClick,
      onSignUpClick,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const reducedMotion = useReducedMotion() ?? false;
    const containerRef = useRef<HTMLElement | null>(null);

    const [activeNav, setActiveNav] = useState(
      navItems.includes(initialNav) ? initialNav : navItems[0] ?? "Home"
    );

    const accent = ACCENT_TOKENS[accentColor] ?? ACCENT_TOKENS.magenta;

    const businessesCount = useCountUp(
      Math.max(0, activeBusinesses),
      1400,
      reducedMotion
    );
    const ticketsCount = useCountUp(
      Math.max(0, ticketsResolved),
      1650,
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
      rawEyeX.set(nx * 7);
      rawEyeY.set(ny * 5);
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

    const themeWrapperClass =
      theme === "dark"
        ? "dark bg-zinc-950 text-zinc-50 border-zinc-800"
        : theme === "light"
        ? "bg-[#F4F4F6] text-zinc-950 border-zinc-200/80"
        : "bg-[#F4F4F6] dark:bg-zinc-950 text-zinc-950 dark:text-zinc-50 border-zinc-200/80 dark:border-zinc-800";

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
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`${brandName} Customer Support Assistant Hero`}
        className={cn(
          "relative w-full max-w-[1200px] overflow-hidden rounded-[28px] border shadow-[0_24px_70px_-24px_rgba(9,9,11,0.16)] font-sans antialiased transition-colors duration-300",
          themeWrapperClass,
          className
        )}
        {...rest}
      >
        {/* TOP NAVIGATION BAR */}
        <motion.header
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-30 flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-6"
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveNav(navItems[0] ?? "Home");
              onNavigate?.(navItems[0] ?? "Home");
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg text-[17px] font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2",
              accent.ring
            )}
          >
            <BrandMark accentHex={accent.primaryHex} uid={uid} />
            <span>{brandName}</span>
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-0.5 rounded-full bg-white dark:bg-zinc-900 p-1.5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] border border-zinc-200/70 dark:border-zinc-800"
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
                    "relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2",
                    accent.ring,
                    isActive
                      ? "text-zinc-950 dark:text-zinc-50"
                      : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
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
                      className={cn(
                        "absolute inset-0 rounded-full",
                        accent.activePill
                      )}
                    />
                  )}
                  <span className="relative z-10">{item}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onLoginClick}
              className={cn(
                "rounded-xl px-3 py-2 text-[13px] font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2",
                accent.ring
              )}
            >
              Login
            </button>
            <button
              type="button"
              onClick={onSignUpClick}
              className={cn(
                "rounded-xl px-4 py-2 text-[13px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                accent.primary,
                accent.primaryHover,
                accent.ring
              )}
            >
              Sign Up
            </button>
          </div>
        </motion.header>

        {/* MAIN HERO COMPOSITION */}
        <div className="relative flex flex-col justify-between pt-6 pb-8 sm:pt-8 sm:pb-10 lg:min-h-[680px]">
          {/* TOP ROW: (01) + FRIENDLY CUSTOMER & Right Metrics */}
          <div className="relative z-10 flex flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="relative max-w-full">
              <span className="mb-1 block text-[11px] font-semibold tracking-wider text-zinc-500 dark:text-zinc-400">
                (01)
              </span>
              <h1
                aria-label="Friendly Customer Support Assistant"
                className="font-black uppercase leading-[0.87] tracking-[-0.045em] text-zinc-950 dark:text-zinc-50 text-[clamp(2.6rem,7.4vw,6.2rem)]"
              >
                <span className="block pl-[10%] sm:pl-[14%]">
                  <KineticWord
                    text="FRIENDLY"
                    baseDelay={0.12}
                    reducedMotion={reducedMotion}
                  />
                </span>
                <span className="block">
                  <KineticWord
                    text="CUSTOMER"
                    baseDelay={0.42}
                    reducedMotion={reducedMotion}
                  />
                </span>
              </h1>
            </div>

            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: 0.72,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-row flex-wrap items-start justify-between gap-6 sm:justify-start lg:flex-col lg:items-end lg:gap-7 lg:pt-3"
            >
              <div className="flex flex-col lg:items-end">
                <div className="flex items-center gap-3">
                  <AvatarCluster uid={uid} />
                  <span className="text-[28px] sm:text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums">
                    {businessesCount.toLocaleString()}
                  </span>
                </div>
                <span className="mt-1.5 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
                  active businesses
                </span>
              </div>

              <div className="flex flex-col lg:items-end">
                <span className="text-[28px] sm:text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums">
                  {ticketsCount.toLocaleString()}
                </span>
                <span className="mt-1.5 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
                  tickets resolved
                </span>
              </div>
            </motion.div>
          </div>

          {/* MIDDLE LAYER: INFINITE TELEMETRY MARQUEE STRIP */}
          <div
            aria-label="Live support metrics ticker"
            className="relative z-10 my-6 sm:my-10 w-full overflow-hidden border-y border-zinc-200/70 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/95 py-3"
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
                      className="flex items-center gap-3 pr-7 text-[11px] sm:text-[12px] tracking-[0.06em]"
                    >
                      <span className="font-medium uppercase text-zinc-400 dark:text-zinc-500">
                        {metric.label}
                      </span>
                      <span className="font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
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
          </div>

          {/* CENTERPIECE 3D MASCOT OVERLAY */}
          <div className="pointer-events-none relative z-20 mx-auto -my-12 flex justify-center sm:-my-20 lg:absolute lg:inset-0 lg:my-0 lg:items-center lg:justify-center lg:pt-6">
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

          {/* BOTTOM ROW: Subheadline + CTA & SUPPORT ASSISTANT */}
          <div className="relative z-30 mt-6 flex flex-col-reverse gap-8 px-5 sm:px-8 lg:mt-16 lg:flex-row lg:items-end lg:justify-between">
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: 0.85,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex max-w-[310px] flex-col items-start gap-6"
            >
              <div>
                <p className="text-[16px] sm:text-[17px] font-medium leading-[1.35] tracking-[-0.015em] text-zinc-900 dark:text-zinc-100">
                  {subheadline}
                </p>
                {helperText && (
                  <p className="mt-1.5 text-[15px] font-normal text-zinc-500 dark:text-zinc-400">
                    {helperText}
                  </p>
                )}
              </div>

              <motion.button
                type="button"
                onClick={onCtaClick}
                whileHover={reducedMotion ? undefined : { scale: 1.02 }}
                whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                className={cn(
                  "group inline-flex items-center gap-4 rounded-2xl py-2 pl-5 pr-2 text-[14px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                  accent.primary,
                  accent.primaryHover,
                  accent.shadow,
                  accent.ring
                )}
              >
                <span>{ctaLabel}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-zinc-950 transition-transform duration-200 group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </motion.button>
            </motion.div>

            <div
              aria-hidden="true"
              className="pointer-events-none text-right font-black uppercase leading-[0.87] tracking-[-0.045em] text-zinc-950 dark:text-zinc-50 text-[clamp(2.6rem,7.4vw,6.2rem)]"
            >
              <span className="block">
                <KineticWord
                  text="SUPPORT"
                  baseDelay={0.68}
                  reducedMotion={reducedMotion}
                />
              </span>
              <span className="block">
                <KineticWord
                  text="ASSISTANT"
                  baseDelay={0.94}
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