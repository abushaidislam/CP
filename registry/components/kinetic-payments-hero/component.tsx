"use client";

import React, { useId, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type KineticPaymentsTheme = "auto" | "light" | "dark";
export type NavItemId = "personal" | "business" | "about" | "waitlist";

export interface KineticPaymentsHeroProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Color theme mode. "auto" follows Tailwind dark mode cleanly. */
  theme?: KineticPaymentsTheme;
  /** Brand wordmark displayed in the top-left corner. */
  brandName?: string;
  /** Supporting editorial copy displayed in the bottom-left corner. */
  subtitle?: string;
  /** Enables continuous subtle floating & portal rail motion on token tiles. */
  animateTokens?: boolean;
  /** Enables pointer-reactive magnetic parallax tilt on floating tiles. */
  interactiveTilt?: boolean;
  /** Controlled or initial active navigation tab. */
  defaultActiveNav?: Exclude<NavItemId, "business">;
  /** Callback invoked when a user submits an email in the waitlist bar. */
  onWaitlistSubmit?: (email: string) => void;
  /** Callback invoked when a navigation item is selected. */
  onNavSelect?: (item: NavItemId) => void;
}

interface TokenBadgeProps {
  label: string;
  hint?: string;
  rotation: number;
  floatX?: number;
  floatY: number;
  floatDuration: number;
  floatDelay?: number;
  animateTokens: boolean;
  reducedMotion: boolean;
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
  sizeClassName?: string;
  children: React.ReactNode;
}

function TokenBadge({
  label,
  hint,
  rotation,
  floatX = 0,
  floatY,
  floatDuration,
  floatDelay = 0,
  animateTokens,
  reducedMotion,
  interactive = false,
  onClick,
  className,
  sizeClassName = "h-12 w-12 sm:h-14 sm:w-14 md:h-[68px] md:w-[68px]",
  children,
}: TokenBadgeProps) {
  const [hovered, setHovered] = useState(false);
  const shouldFloat = animateTokens && !reducedMotion;

  const sharedClasses = cn(
    "relative flex items-center justify-center rounded-[15px] sm:rounded-[18px] md:rounded-[21px]",
    "bg-[var(--kp-tile-bg)] border border-[var(--kp-tile-border)]",
    "shadow-[var(--kp-tile-shadow)] text-[var(--kp-ink-strong)]",
    interactive
      ? "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
      : "cursor-default",
    sizeClassName
  );

  const motionProps = {
    initial: false as const,
    animate: shouldFloat
      ? {
          x: [0, floatX, 0],
          y: [0, -floatY, 0],
          rotate: [rotation, rotation + (floatY >= 0 ? 1.4 : -1.4), rotation],
        }
      : { x: 0, y: 0, rotate: rotation },
    transition: shouldFloat
      ? {
          duration: floatDuration,
          delay: floatDelay,
          repeat: Infinity,
          ease: "easeInOut" as const,
        }
      : { duration: 0.25 },
    whileHover: reducedMotion
      ? undefined
      : {
          scale: 1.08,
          rotate: rotation * 0.4,
          transition: { type: "spring" as const, stiffness: 380, damping: 24 },
        },
    whileTap:
      interactive && !reducedMotion
        ? { scale: 0.94, transition: { type: "spring" as const, stiffness: 460, damping: 24 } }
        : undefined,
    onHoverStart: () => setHovered(true),
    onHoverEnd: () => setHovered(false),
  };

  const tooltipNode = (
    <AnimatePresence>
      {hovered && (
        <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-30">
          <motion.span
            initial={{ opacity: 0, y: 4, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.95 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            style={{ rotate: -rotation * 0.4 }}
            className="flex items-center gap-1 whitespace-nowrap rounded-full bg-[var(--kp-ink-strong)] px-2.5 py-0.5 text-[10px] font-medium tracking-tight text-[var(--kp-bg)] shadow-md"
          >
            <span>{label}</span>
            {hint && <span className="opacity-65">· {hint}</span>}
          </motion.span>
        </span>
      )}
    </AnimatePresence>
  );

  return (
    <div className={cn("relative select-none", className)}>
      {interactive ? (
        <motion.button
          type="button"
          onClick={onClick}
          aria-label={`${label}. Click to switch currency`}
          className={sharedClasses}
          {...motionProps}
        >
          {children}
          {tooltipNode}
        </motion.button>
      ) : (
        <motion.div
          aria-label={label}
          role="img"
          className={sharedClasses}
          {...motionProps}
        >
          {children}
          {tooltipNode}
        </motion.div>
      )}
    </div>
  );
}

/* Original, copyright-safe vector marks matching the visual rhythm & palette */

function BrandClusterMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="7.5" cy="12" r="3.4" fill="currentColor" />
      <circle cx="15.2" cy="7.4" r="3.4" fill="currentColor" />
      <circle cx="15.2" cy="16.6" r="3.4" fill="currentColor" />
    </svg>
  );
}

function EmeraldStableEmblem() {
  return (
    <svg viewBox="0 0 40 40" className="h-[62%] w-[62%]" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#63B995" />
      <path
        d="M12.5 14.2H27.5M20 14.2V27.5"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M13.5 19.6C15.5 21.1 24.5 21.1 26.5 19.6"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CobaltDollarEmblem() {
  return (
    <svg viewBox="0 0 40 40" className="h-[62%] w-[62%]" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#2775CA" />
      <path
        d="M14.2 12.2C10.9 14.1 9.5 18.2 10.6 22C11.4 24.7 13.1 26.7 15.2 27.8"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M25.8 12.2C29.1 14.1 30.5 18.2 29.4 22C28.6 24.7 26.9 26.7 24.8 27.8"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M20 12.5V27.5M22.6 16.4C22.6 15.1 21.4 14.3 20 14.3C18.5 14.3 17.4 15.1 17.4 16.3C17.4 17.6 18.6 18.1 20 18.5C21.6 18.9 22.8 19.6 22.8 21.2C22.8 22.7 21.5 23.6 20 23.6C18.3 23.6 17.2 22.7 17.2 21.3"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SlatePrismEmblem() {
  return (
    <svg viewBox="0 0 40 40" className="h-[64%] w-[64%]" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#E4E6EB" />
      <path d="M20 9.5L13.5 20.2L20 24L26.5 20.2L20 9.5Z" fill="#3F424A" />
      <path d="M20 9.5L26.5 20.2L20 24V9.5Z" fill="#1F2229" />
      <path d="M20 25.8L13.5 22L20 31L26.5 22L20 25.8Z" fill="#525661" />
      <path d="M20 25.8L26.5 22L20 31V25.8Z" fill="#2A2D35" />
    </svg>
  );
}

function CrimsonRailEmblem() {
  return (
    <svg viewBox="0 0 40 40" className="h-[64%] w-[64%]" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#DC2626" />
      <path
        d="M12.5 23.5C12.5 19.6 14.8 16.5 18 16.5C20.5 16.5 22 18.4 21.6 21C21.2 23.7 19.2 25.5 16.7 25.5C14.2 25.5 12.5 24.8 12.5 23.5Z"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <path
        d="M24 25.2L25.4 16.8H28.3C29.8 16.8 30.7 17.7 30.5 19.1C30.3 20.6 29.2 21.5 27.6 21.5H24.9"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CeruleanHorizonEmblem({ gradId }: { gradId: string }) {
  return (
    <svg viewBox="0 0 40 40" className="h-[66%] w-[66%]" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill={`url(#${gradId})`} />
      <path
        d="M2.5 20H18.5"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IndigoVaultEmblem() {
  return (
    <svg viewBox="0 0 40 40" className="h-[66%] w-[66%]" fill="none" aria-hidden="true">
      <path
        d="M20 4.5L33 12V28L20 35.5L7 28V12L20 4.5Z"
        fill="#1E293B"
        stroke="#93C5FD"
        strokeWidth="2.2"
      />
      <path
        d="M14.5 27.5L19.4 13.5H22.2L17.3 27.5H14.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M21 27.5L24.5 17.5L27.4 27.5H21Z"
        fill="#38BDF8"
      />
    </svg>
  );
}

type FiatSymbol = "USD" | "GBP" | "JPY" | "EUR" | "CHF" | "AUD";

function CurrencyGlyph({ code }: { code: FiatSymbol }) {
  switch (code) {
    case "USD":
      return (
        <svg viewBox="0 0 32 32" className="h-[46%] w-[46%]" fill="none" aria-hidden="true">
          <path
            d="M16 5.5V26.5M20.4 11.4C20.4 9.2 18.5 8 16 8C13.4 8 11.6 9.3 11.6 11.3C11.6 13.4 13.4 14.3 16 15C18.8 15.7 20.8 16.8 20.8 19.4C20.8 21.8 18.8 23.4 16 23.4C13.1 23.4 11.2 21.9 11.2 19.6"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "GBP":
      return (
        <svg viewBox="0 0 32 32" className="h-[46%] w-[46%]" fill="none" aria-hidden="true">
          <path
            d="M21.5 11.5C21.5 9.2 19.8 7.8 17.3 7.8C14.7 7.8 13.1 9.5 13.1 12.4V20.5C13.1 22 12.2 23.5 10.5 24H22.2"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M9.8 16.5H18.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case "JPY":
      return (
        <svg viewBox="0 0 32 32" className="h-[46%] w-[46%]" fill="none" aria-hidden="true">
          <path
            d="M9.5 8L16 16.2L22.5 8M16 16.2V25M10.5 18.2H21.5M10.5 22H21.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "EUR":
      return (
        <svg viewBox="0 0 32 32" className="h-[46%] w-[46%]" fill="none" aria-hidden="true">
          <path
            d="M22.2 10.2C20.8 8.7 19 8 16.9 8C12.7 8 9.8 11.3 9.8 16C9.8 20.7 12.7 24 16.9 24C19.1 24 20.9 23.2 22.3 21.7"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M7.5 14H18.5M7.5 18H17.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case "CHF":
      return (
        <svg viewBox="0 0 32 32" className="h-[46%] w-[46%]" fill="none" aria-hidden="true">
          <path
            d="M12.5 24.5V8.5H21.5M12.5 15.8H19.8M9.5 20.4H17.5"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "AUD":
      return (
        <svg viewBox="0 0 32 32" className="h-[48%] w-[48%]" fill="none" aria-hidden="true">
          <path
            d="M7.5 23.5L12 9L16.5 23.5M9.2 18.8H14.8"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22.2 7.5V24.5M25.2 12.2C25.2 10.7 23.9 9.8 22.2 9.8C20.4 9.8 19.2 10.7 19.2 12.1C19.2 13.5 20.4 14.2 22.2 14.7C24.1 15.2 25.4 16 25.4 17.9C25.4 19.7 24 20.8 22.2 20.8C20.2 20.8 19 19.7 19 18.1"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

function PaperPlaneMark({ gradId }: { gradId: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-11 w-11 sm:h-14 sm:w-14 md:h-[68px] md:w-[68px] drop-shadow-[0_14px_20px_rgba(15,23,42,0.12)]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="8" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--kp-plane-light)" />
          <stop offset="100%" stopColor="var(--kp-plane-mid)" />
        </linearGradient>
      </defs>
      {/* Upper wing */}
      <path
        d="M8 10L56 26L33 34L8 10Z"
        fill={`url(#${gradId})`}
        stroke="var(--kp-plane-stroke)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Lower wing */}
      <path
        d="M8 10L27 54L33 34L8 10Z"
        fill="var(--kp-plane-light)"
        stroke="var(--kp-plane-stroke)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Inner crease fold */}
      <path
        d="M8 10L33 34L40 42L27 54L33 34Z"
        fill="var(--kp-plane-shadow)"
      />
    </svg>
  );
}

const LEFT_FIAT_CYCLE: Array<{ code: FiatSymbol; label: string }> = [
  { code: "USD", label: "USD Rail" },
  { code: "GBP", label: "GBP Rail" },
  { code: "JPY", label: "JPY Rail" },
];

const RIGHT_FIAT_CYCLE: Array<{ code: FiatSymbol; label: string }> = [
  { code: "EUR", label: "EUR Rail" },
  { code: "CHF", label: "CHF Rail" },
  { code: "AUD", label: "AUD Rail" },
];

const KineticPaymentsHero = React.forwardRef<HTMLElement, KineticPaymentsHeroProps>(
  (
    {
      theme = "auto",
      brandName = "Veltro",
      subtitle = "A faster, lower-cost way to move and settle global digital payments in real time.",
      animateTokens = true,
      interactiveTilt = true,
      defaultActiveNav = "personal",
      onWaitlistSubmit,
      onNavSelect,
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const reducedMotion = Boolean(useReducedMotion());

    const [activeNav, setActiveNav] = useState<Exclude<NavItemId, "business">>(
      defaultActiveNav
    );
    const [waitlistOpen, setWaitlistOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState<string | null>(null);
    const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
    const [leftFiatIdx, setLeftFiatIdx] = useState(0);
    const [rightFiatIdx, setRightFiatIdx] = useState(0);

    const planeControls = useAnimationControls();
    const topSweepControls = useAnimationControls();
    const bottomSweepControls = useAnimationControls();

    const stageRef = useRef<HTMLDivElement>(null);
    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);

    const smoothX = useSpring(pointerX, { stiffness: 180, damping: 26, mass: 0.6 });
    const smoothY = useSpring(pointerY, { stiffness: 180, damping: 26, mass: 0.6 });

    const topLayerX = useTransform(smoothX, [-1, 1], [-10, 10]);
    const topLayerY = useTransform(smoothY, [-1, 1], [-7, 7]);
    const bottomLayerX = useTransform(smoothX, [-1, 1], [10, -10]);
    const bottomLayerY = useTransform(smoothY, [-1, 1], [7, -7]);
    const fiatLayerX = useTransform(smoothX, [-1, 1], [-5, 5]);
    const fiatLayerY = useTransform(smoothY, [-1, 1], [-4, 4]);

    const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
      if (!interactiveTilt || reducedMotion || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerX.set(Math.max(-1, Math.min(1, nx)));
      pointerY.set(Math.max(-1, Math.min(1, ny)));
    };

    const handlePointerLeave = () => {
      pointerX.set(0);
      pointerY.set(0);
    };

    const triggerPortalPulse = () => {
      if (reducedMotion) return;
      void topSweepControls.start({
        x: ["-130%", "220%"],
        opacity: [0, 0.75, 0],
        transition: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
      });
      void bottomSweepControls.start({
        x: ["-130%", "220%"],
        opacity: [0, 0.75, 0],
        transition: { duration: 0.62, delay: 0.14, ease: [0.22, 1, 0.36, 1] },
      });
    };

    const handlePlaneLaunch = () => {
      if (reducedMotion) return;
      triggerPortalPulse();
      void planeControls.start({
        x: [0, 34, -4, 0],
        y: [0, 28, -3, 0],
        rotate: [0, 8, -3, 0],
        scale: [1, 0.9, 1.05, 1],
        transition: { duration: 0.76, ease: [0.22, 1, 0.36, 1] },
      });
    };

    const handleNavClick = (id: Exclude<NavItemId, "business">) => {
      setActiveNav(id);
      onNavSelect?.(id);
      if (id === "waitlist") {
        setWaitlistOpen((prev) => !prev);
      } else {
        setWaitlistOpen(false);
      }
    };

    const handleWaitlistFormSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = email.trim();
      if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        setEmailError("Enter a valid email address.");
        return;
      }
      setEmailError(null);
      setSubmittedEmail(trimmed);
      onWaitlistSubmit?.(trimmed);
      setEmail("");
      triggerPortalPulse();
    };

    const scopeClass = `kp-scope-${uid}`;

    const themeVariablesCss =
      theme === "light"
        ? `
          .${scopeClass} {
            --kp-bg: #ffffff;
            --kp-ink: #27272a;
            --kp-ink-strong: #111113;
            --kp-muted: #8e8e95;
            --kp-nav-bg: rgba(255, 255, 255, 0.96);
            --kp-nav-border: rgba(15, 23, 42, 0.08);
            --kp-nav-shadow: 0 10px 30px rgba(15, 23, 42, 0.055), 0 1px 2px rgba(15, 23, 42, 0.04);
            --kp-nav-pill: #f4f4f5;
            --kp-tile-bg: #ffffff;
            --kp-tile-border: rgba(15, 23, 42, 0.075);
            --kp-tile-shadow: 0 18px 38px -6px rgba(15, 23, 42, 0.12), 0 6px 14px -3px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.95);
            --kp-slot-bg: linear-gradient(180deg, #111113 0%, #27272a 48%, #0e0e10 100%);
            --kp-slot-shadow: inset 0 12px 26px rgba(0, 0, 0, 0.8), inset 0 -2px 6px rgba(255, 255, 255, 0.12), 0 1px 0 rgba(255, 255, 255, 0.8);
            --kp-slot-ring: rgba(15, 23, 42, 0.16);
            --kp-plane-light: #ffffff;
            --kp-plane-mid: #f4f4f6;
            --kp-plane-shadow: #dcdce2;
            --kp-plane-stroke: rgba(15, 23, 42, 0.08);
          }
        `
        : theme === "dark"
          ? `
          .${scopeClass} {
            --kp-bg: #09090b;
            --kp-ink: #f4f4f5;
            --kp-ink-strong: #ffffff;
            --kp-muted: #8b8b93;
            --kp-nav-bg: rgba(24, 24, 27, 0.92);
            --kp-nav-border: rgba(255, 255, 255, 0.1);
            --kp-nav-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
            --kp-nav-pill: #27272a;
            --kp-tile-bg: #18181b;
            --kp-tile-border: rgba(255, 255, 255, 0.12);
            --kp-tile-shadow: 0 18px 38px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.11);
            --kp-slot-bg: linear-gradient(180deg, #000000 0%, #151518 52%, #050507 100%);
            --kp-slot-shadow: inset 0 12px 28px rgba(0, 0, 0, 0.95), inset 0 -1px 5px rgba(255, 255, 255, 0.14);
            --kp-slot-ring: rgba(255, 255, 255, 0.12);
            --kp-plane-light: #fafafa;
            --kp-plane-mid: #e4e4e7;
            --kp-plane-shadow: #a1a1aa;
            --kp-plane-stroke: rgba(255, 255, 255, 0.18);
          }
        `
          : `
          .${scopeClass} {
            --kp-bg: #ffffff;
            --kp-ink: #27272a;
            --kp-ink-strong: #111113;
            --kp-muted: #8e8e95;
            --kp-nav-bg: rgba(255, 255, 255, 0.96);
            --kp-nav-border: rgba(15, 23, 42, 0.08);
            --kp-nav-shadow: 0 10px 30px rgba(15, 23, 42, 0.055), 0 1px 2px rgba(15, 23, 42, 0.04);
            --kp-nav-pill: #f4f4f5;
            --kp-tile-bg: #ffffff;
            --kp-tile-border: rgba(15, 23, 42, 0.075);
            --kp-tile-shadow: 0 18px 38px -6px rgba(15, 23, 42, 0.12), 0 6px 14px -3px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.95);
            --kp-slot-bg: linear-gradient(180deg, #111113 0%, #27272a 48%, #0e0e10 100%);
            --kp-slot-shadow: inset 0 12px 26px rgba(0, 0, 0, 0.8), inset 0 -2px 6px rgba(255, 255, 255, 0.12), 0 1px 0 rgba(255, 255, 255, 0.8);
            --kp-slot-ring: rgba(15, 23, 42, 0.16);
            --kp-plane-light: #ffffff;
            --kp-plane-mid: #f4f4f6;
            --kp-plane-shadow: #dcdce2;
            --kp-plane-stroke: rgba(15, 23, 42, 0.08);
          }
          .dark .${scopeClass} {
            --kp-bg: #09090b;
            --kp-ink: #f4f4f5;
            --kp-ink-strong: #ffffff;
            --kp-muted: #8b8b93;
            --kp-nav-bg: rgba(24, 24, 27, 0.92);
            --kp-nav-border: rgba(255, 255, 255, 0.1);
            --kp-nav-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
            --kp-nav-pill: #27272a;
            --kp-tile-bg: #18181b;
            --kp-tile-border: rgba(255, 255, 255, 0.12);
            --kp-tile-shadow: 0 18px 38px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.11);
            --kp-slot-bg: linear-gradient(180deg, #000000 0%, #151518 52%, #050507 100%);
            --kp-slot-shadow: inset 0 12px 28px rgba(0, 0, 0, 0.95), inset 0 -1px 5px rgba(255, 255, 255, 0.14);
            --kp-slot-ring: rgba(255, 255, 255, 0.12);
            --kp-plane-light: #fafafa;
            --kp-plane-mid: #e4e4e7;
            --kp-plane-shadow: #a1a1aa;
            --kp-plane-stroke: rgba(255, 255, 255, 0.18);
          }
        `;

    const horizonGradId = `kp-horizon-${uid}`;
    const planeGradId = `kp-plane-${uid}`;

    const leftFiat = LEFT_FIAT_CYCLE[leftFiatIdx];
    const rightFiat = RIGHT_FIAT_CYCLE[rightFiatIdx];

    const revealTransition = (delay: number) =>
      reducedMotion
        ? { duration: 0.01 }
        : { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] as const };

    return (
      <section
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`${brandName} global payments hero`}
        style={style}
        className={cn(
          scopeClass,
          "relative w-full overflow-hidden bg-[var(--kp-bg)] text-[var(--kp-ink)]",
          "font-sans antialiased selection:bg-zinc-900 selection:text-white dark:selection:bg-zinc-100 dark:selection:text-zinc-950",
          className
        )}
        {...rest}
      >
        <style>{themeVariablesCss}</style>

        <div
          ref={stageRef}
          className="relative mx-auto flex min-h-[640px] w-full max-w-[1440px] flex-col justify-between px-6 py-6 sm:min-h-[680px] sm:px-10 sm:py-8 md:min-h-[720px] md:px-14"
        >
          {/* Top Navigation Bar */}
          <header className="relative z-30 flex items-center justify-between gap-4">
            {/* Brand Wordmark */}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("personal");
              }}
              className="inline-flex items-center gap-2 text-[var(--kp-ink-strong)] focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded-lg py-1"
            >
              <BrandClusterMark />
              <span className="text-[19px] font-semibold tracking-[-0.03em]">
                {brandName}
              </span>
            </a>

            {/* Centered Floating Pill Navigation */}
            <nav
              aria-label="Primary"
              className="relative flex items-center gap-0.5 rounded-full border border-[var(--kp-nav-border)] bg-[var(--kp-nav-bg)] px-2 py-1.5 shadow-[var(--kp-nav-shadow)] backdrop-blur-md sm:gap-1 sm:px-3"
            >
              {(
                [
                  { id: "personal", label: "Personal", disabled: false },
                  {
                    id: "business",
                    label: "Business",
                    caption: "Coming soon",
                    disabled: true,
                  },
                  { id: "about", label: "About us", disabled: false },
                  { id: "waitlist", label: "Join waitlist", disabled: false },
                ] as const
              ).map((item) => {
                if (item.disabled) {
                  return (
                    <span
                      key={item.id}
                      aria-disabled="true"
                      className="hidden sm:flex flex-col items-center justify-center px-3 py-1 text-center cursor-not-allowed select-none"
                    >
                      <span className="text-[12.5px] font-medium leading-tight text-[var(--kp-muted)] opacity-60">
                        {item.label}
                      </span>
                      <span className="text-[8.5px] font-medium leading-none text-[var(--kp-muted)] opacity-55 mt-0.5">
                        {item.caption}
                      </span>
                    </span>
                  );
                }

                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative rounded-full px-3 py-1.5 text-[12px] sm:px-4 sm:text-[13px] font-medium tracking-[-0.01em] focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400",
                      isActive
                        ? "text-[var(--kp-ink-strong)]"
                        : "text-[var(--kp-ink)] opacity-80 hover:opacity-100"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`kp-nav-pill-${uid}`}
                        transition={
                          reducedMotion
                            ? { duration: 0.01 }
                            : { type: "spring", stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 rounded-full bg-[var(--kp-nav-pill)]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right balance spacer to keep nav pill visually centered */}
            <div className="hidden w-[92px] sm:block" aria-hidden="true" />
          </header>

          {/* Center Monumental Editorial Stage */}
          <div className="relative z-10 my-auto flex flex-col items-center justify-center py-12 sm:py-14 md:py-16">
            <h1 className="sr-only">Make your money move.</h1>

            <div
              aria-hidden="true"
              className="flex w-full max-w-[980px] flex-col items-center gap-2 sm:gap-3 md:gap-4"
            >
              {/* ROW 1: Make [Top Recessed Portal Well + Cascading Input Tokens] */}
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={revealTransition(0.04)}
                className="relative flex w-full items-center justify-center gap-4 sm:gap-6 md:gap-8 md:pr-[16%]"
              >
                <span className="text-[clamp(3.3rem,10.5vw,7.6rem)] font-medium leading-[0.93] tracking-[-0.052em] text-[var(--kp-ink)] select-none">
                  Make
                </span>

                {/* Top Portal Slot Wrapper */}
                <div className="relative flex items-center">
                  {/* Floating Token 1 (Top-most Emerald Stablecoin — drifts toward portal) */}
                  <motion.div
                    style={
                      interactiveTilt && !reducedMotion
                        ? { x: topLayerX, y: topLayerY }
                        : undefined
                    }
                    className="pointer-events-auto absolute -top-[82px] -left-[46px] sm:-top-[104px] sm:-left-[64px] md:-top-[128px] md:-left-[78px] z-20"
                  >
                    <TokenBadge
                      label="Instant Stable"
                      rotation={21}
                      floatX={3}
                      floatY={7}
                      floatDuration={4.6}
                      animateTokens={animateTokens}
                      reducedMotion={reducedMotion}
                    >
                      <EmeraldStableEmblem />
                    </TokenBadge>
                  </motion.div>

                  {/* Floating Token 2 (Cobalt Dollar-Ring entering the upper lip) */}
                  <motion.div
                    style={
                      interactiveTilt && !reducedMotion
                        ? { x: topLayerX, y: topLayerY }
                        : undefined
                    }
                    className="pointer-events-auto absolute -top-[30px] left-[16px] sm:-top-[38px] sm:left-[24px] md:-top-[48px] md:left-[28px] z-20"
                  >
                    <TokenBadge
                      label="Digital Dollar"
                      rotation={-19}
                      floatX={2}
                      floatY={6}
                      floatDuration={4.1}
                      floatDelay={0.35}
                      animateTokens={animateTokens}
                      reducedMotion={reducedMotion}
                    >
                      <CobaltDollarEmblem />
                    </TokenBadge>
                  </motion.div>

                  {/* Recessed Dark Capsule Well (clips sinking token inside + specular sweep) */}
                  <div
                    style={{
                      background: "var(--kp-slot-bg)",
                      boxShadow: "var(--kp-slot-shadow)",
                    }}
                    className="relative h-[58px] w-[148px] sm:h-[74px] sm:w-[192px] md:h-[94px] md:w-[244px] overflow-hidden rounded-full ring-1 ring-[var(--kp-slot-ring)]"
                  >
                    {/* Subtle cylindrical specular highlight along top/bottom lips */}
                    <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-white/15" />
                    <div className="pointer-events-none absolute inset-x-6 bottom-0 h-px bg-white/10" />

                    {/* Triggered Portal Pulse Sweep */}
                    <motion.div
                      initial={{ x: "-130%", opacity: 0 }}
                      animate={topSweepControls}
                      className="pointer-events-none absolute inset-y-0 w-24 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/25 to-transparent z-20"
                    />

                    {/* Token 3 (Sinking Slate Prism travelling into the dark well) */}
                    <motion.div
                      initial={false}
                      animate={
                        animateTokens && !reducedMotion
                          ? {
                              x: [-6, 10, -6],
                              y: [-10, 12, -10],
                              opacity: [0.98, 0.72, 0.98],
                            }
                          : { x: 0, y: 0, opacity: 1 }
                      }
                      transition={
                        animateTokens && !reducedMotion
                          ? { duration: 4.8, repeat: Infinity, ease: "easeInOut" }
                          : { duration: 0.25 }
                      }
                      className="absolute right-[16px] -bottom-[10px] sm:right-[20px] sm:-bottom-[12px] md:right-[24px] md:-bottom-[14px] z-10"
                    >
                      <div
                        style={{ transform: "rotate(22deg)" }}
                        className="flex h-12 w-12 sm:h-14 sm:w-14 md:h-[68px] md:w-[68px] items-center justify-center rounded-[14px] sm:rounded-[17px] md:rounded-[20px] bg-gradient-to-b from-zinc-100 to-zinc-400/90 shadow-lg"
                      >
                        <SlatePrismEmblem />
                      </div>
                    </motion.div>

                    {/* Inner ambient tunnel depth vignette */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/80 to-transparent z-10" />
                  </div>
                </div>
              </motion.div>

              {/* ROW 2: [$] your money [€] — Interactive Currency Slot-Flip Tiles */}
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={revealTransition(0.14)}
                className="relative flex w-full items-center justify-center gap-3 sm:gap-5 md:gap-7"
              >
                {/* Interactive Left Fiat Tile ($ -> £ -> ¥) */}
                <motion.div
                  style={
                    interactiveTilt && !reducedMotion
                      ? { x: fiatLayerX, y: fiatLayerY }
                      : undefined
                  }
                  className="shrink-0"
                >
                  <TokenBadge
                    label={leftFiat.label}
                    hint="Click to swap"
                    rotation={0}
                    floatY={4}
                    floatDuration={5.2}
                    animateTokens={animateTokens}
                    reducedMotion={reducedMotion}
                    interactive
                    onClick={() => {
                      setLeftFiatIdx((i) => (i + 1) % LEFT_FIAT_CYCLE.length);
                      triggerPortalPulse();
                    }}
                    sizeClassName="h-11 w-11 sm:h-14 sm:w-14 md:h-[66px] md:w-[66px]"
                  >
                    <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit]">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={leftFiat.code}
                          initial={reducedMotion ? { opacity: 0 } : { y: 12, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={reducedMotion ? { opacity: 0 } : { y: -12, opacity: 0 }}
                          transition={{ type: "spring", stiffness: 420, damping: 28 }}
                          className="flex h-full w-full items-center justify-center"
                        >
                          <CurrencyGlyph code={leftFiat.code} />
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </TokenBadge>
                </motion.div>

                <span className="text-[clamp(3.3rem,10.5vw,7.6rem)] font-medium leading-[0.93] tracking-[-0.052em] text-[var(--kp-ink)] select-none whitespace-nowrap">
                  your money
                </span>

                {/* Interactive Right Fiat Tile (€ -> CHF -> AUD) */}
                <motion.div
                  style={
                    interactiveTilt && !reducedMotion
                      ? { x: fiatLayerX, y: fiatLayerY }
                      : undefined
                  }
                  className="shrink-0"
                >
                  <TokenBadge
                    label={rightFiat.label}
                    hint="Click to swap"
                    rotation={0}
                    floatY={-4}
                    floatDuration={5.4}
                    floatDelay={0.6}
                    animateTokens={animateTokens}
                    reducedMotion={reducedMotion}
                    interactive
                    onClick={() => {
                      setRightFiatIdx((i) => (i + 1) % RIGHT_FIAT_CYCLE.length);
                      triggerPortalPulse();
                    }}
                    sizeClassName="h-11 w-11 sm:h-14 sm:w-14 md:h-[66px] md:w-[66px]"
                  >
                    <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit]">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={rightFiat.code}
                          initial={reducedMotion ? { opacity: 0 } : { y: 12, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={reducedMotion ? { opacity: 0 } : { y: -12, opacity: 0 }}
                          transition={{ type: "spring", stiffness: 420, damping: 28 }}
                          className="flex h-full w-full items-center justify-center"
                        >
                          <CurrencyGlyph code={rightFiat.code} />
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </TokenBadge>
                </motion.div>
              </motion.div>

              {/* ROW 3: [Bottom Recessed Portal Well + Emerging Output Tokens] move. [Paper Plane] */}
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={revealTransition(0.24)}
                className="relative flex w-full items-center justify-center gap-4 sm:gap-6 md:gap-8 md:pl-[15%]"
              >
                {/* Bottom Portal Slot Wrapper */}
                <div className="relative flex items-center">
                  {/* Recessed Dark Capsule Well (clips emerging crimson token inside + specular sweep) */}
                  <div
                    style={{
                      background: "var(--kp-slot-bg)",
                      boxShadow: "var(--kp-slot-shadow)",
                    }}
                    className="relative h-[58px] w-[148px] sm:h-[74px] sm:w-[192px] md:h-[94px] md:w-[244px] overflow-hidden rounded-full ring-1 ring-[var(--kp-slot-ring)]"
                  >
                    <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-white/15" />
                    <div className="pointer-events-none absolute inset-x-6 bottom-0 h-px bg-white/10" />

                    {/* Triggered Portal Pulse Sweep */}
                    <motion.div
                      initial={{ x: "-130%", opacity: 0 }}
                      animate={bottomSweepControls}
                      className="pointer-events-none absolute inset-y-0 w-24 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/25 to-transparent z-20"
                    />

                    {/* Token 4 (Emerging Crimson Rail gliding out of upper-left of bottom well) */}
                    <motion.div
                      initial={false}
                      animate={
                        animateTokens && !reducedMotion
                          ? {
                              x: [-4, 10, -4],
                              y: [-10, 10, -10],
                              opacity: [0.78, 1, 0.78],
                            }
                          : { x: 0, y: 0, opacity: 1 }
                      }
                      transition={
                        animateTokens && !reducedMotion
                          ? { duration: 4.5, repeat: Infinity, ease: "easeInOut" }
                          : { duration: 0.25 }
                      }
                      className="absolute left-[14px] -top-[14px] sm:left-[18px] sm:-top-[16px] md:left-[24px] md:-top-[18px] z-10"
                    >
                      <div
                        style={{ transform: "rotate(-18deg)" }}
                        className="flex h-12 w-12 sm:h-14 sm:w-14 md:h-[68px] md:w-[68px] items-center justify-center rounded-[14px] sm:rounded-[17px] md:rounded-[20px] bg-gradient-to-b from-zinc-200 to-zinc-300 shadow-lg"
                      >
                        <CrimsonRailEmblem />
                      </div>
                    </motion.div>

                    {/* Inner top tunnel depth shadow */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-black/75 to-transparent z-10" />
                  </div>

                  {/* Floating Token 5 (Cerulean Horizon Disc emerging from lower lip) */}
                  <motion.div
                    style={
                      interactiveTilt && !reducedMotion
                        ? { x: bottomLayerX, y: bottomLayerY }
                        : undefined
                    }
                    className="pointer-events-auto absolute -bottom-[28px] left-[52px] sm:-bottom-[34px] sm:left-[68px] md:-bottom-[42px] md:left-[88px] z-20"
                  >
                    <TokenBadge
                      label="Fast Layer"
                      rotation={-11}
                      floatX={-2}
                      floatY={-6}
                      floatDuration={4.4}
                      floatDelay={0.2}
                      animateTokens={animateTokens}
                      reducedMotion={reducedMotion}
                    >
                      <CeruleanHorizonEmblem gradId={horizonGradId} />
                    </TokenBadge>
                  </motion.div>

                  {/* Floating Token 6 (Indigo Prism Vault below-right) */}
                  <motion.div
                    style={
                      interactiveTilt && !reducedMotion
                        ? { x: bottomLayerX, y: bottomLayerY }
                        : undefined
                    }
                    className="pointer-events-auto absolute -bottom-[68px] -right-[22px] sm:-bottom-[86px] sm:-right-[32px] md:-bottom-[104px] md:-right-[42px] z-20"
                  >
                    <TokenBadge
                      label="Cross-Chain Vault"
                      rotation={16}
                      floatX={-3}
                      floatY={-7}
                      floatDuration={4.9}
                      floatDelay={0.5}
                      animateTokens={animateTokens}
                      reducedMotion={reducedMotion}
                    >
                      <IndigoVaultEmblem />
                    </TokenBadge>
                  </motion.div>
                </div>

                {/* "move." + Interactive 3D Paper Plane launching from the period */}
                <div className="relative inline-flex items-baseline">
                  <span className="text-[clamp(3.3rem,10.5vw,7.6rem)] font-medium leading-[0.93] tracking-[-0.052em] text-[var(--kp-ink)] select-none">
                    move
                  </span>

                  {/* Period + Paper Plane Anchor */}
                  <span className="relative ml-[0.04em] inline-flex items-center justify-center">
                    <span className="inline-block h-[clamp(14px,2.2vw,24px)] w-[clamp(14px,2.2vw,24px)] rounded-full bg-[var(--kp-ink)]" />

                    <button
                      type="button"
                      aria-label="Send payment pulse"
                      onClick={handlePlaneLaunch}
                      className="pointer-events-auto absolute top-[2px] left-[2px] sm:top-[4px] sm:left-[4px] z-20 cursor-pointer rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                    >
                      <motion.span
                        animate={planeControls}
                        whileHover={
                          reducedMotion
                            ? undefined
                            : { x: 6, y: 5, scale: 1.06 }
                        }
                        className="block"
                      >
                        <PaperPlaneMark gradId={planeGradId} />
                      </motion.span>
                    </button>
                  </span>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Bottom Bar: Left Editorial Subtitle + Right Non-Overlapping Waitlist Pill */}
          <footer className="relative z-30 mt-10 flex flex-col items-start justify-between gap-4 sm:mt-8 sm:flex-row sm:items-end">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={revealTransition(0.32)}
              className="max-w-[270px] text-[13px] sm:text-[13.5px] font-normal leading-[1.52] tracking-[-0.01em] text-[var(--kp-muted)]"
            >
              {subtitle}
            </motion.p>

            {/* Non-Overlapping Waitlist Capture Pill (opens cleanly in bottom-right) */}
            <AnimatePresence>
              {waitlistOpen && (
                <motion.div
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className="w-full sm:w-auto sm:min-w-[340px] max-w-[400px]"
                >
                  <div className="rounded-2xl border border-[var(--kp-nav-border)] bg-[var(--kp-nav-bg)] p-2 shadow-[var(--kp-nav-shadow)] backdrop-blur-md">
                    {submittedEmail ? (
                      <div className="flex items-center justify-between gap-3 px-2 py-1">
                        <div className="flex items-center gap-2 text-[12.5px] text-[var(--kp-ink-strong)]">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                          <span className="truncate">
                            Added <strong className="font-medium">{submittedEmail}</strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSubmittedEmail(null);
                            setWaitlistOpen(false);
                          }}
                          aria-label="Close waitlist confirmation"
                          className="rounded-full p-1 text-[var(--kp-muted)] hover:text-[var(--kp-ink-strong)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleWaitlistFormSubmit} noValidate className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <label htmlFor={`kp-email-${uid}`} className="sr-only">
                            Email address
                          </label>
                          <input
                            id={`kp-email-${uid}`}
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (emailError) setEmailError(null);
                            }}
                            placeholder="you@company.com"
                            autoComplete="email"
                            className="h-9 flex-1 rounded-xl bg-[var(--kp-nav-pill)] px-3 text-[13px] text-[var(--kp-ink-strong)] placeholder:text-[var(--kp-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                          />
                          <button
                            type="submit"
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--kp-ink-strong)] px-3.5 text-[12.5px] font-medium text-[var(--kp-bg)] hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                          >
                            <span>Join</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {emailError && (
                          <p role="alert" className="px-2 text-[11px] text-rose-500">
                            {emailError}
                          </p>
                        )}
                      </form>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </footer>
        </div>
      </section>
    );
  }
);

KineticPaymentsHero.displayName = "KineticPaymentsHero";

export {
  KineticPaymentsHero,
  KineticPaymentsHero as component,
  KineticPaymentsHero as Component,
};
export default KineticPaymentsHero;
