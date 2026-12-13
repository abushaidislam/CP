"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type CardFanMockupVariant =
  | "minimal"
  | "studio"
  | "fintech"
  | "editorial"
  | "payments";

export interface CardFanItem {
  /** Unique identifier for the card */
  id: string;
  /** Accessible title of the showcased work */
  title: string;
  /** Optional category or subtitle shown to assistive tech */
  subtitle?: string;
  /** Optional year or short metadata tag */
  meta?: string;
  /** Optional destination URL if the card should act as a link */
  href?: string;
  /** Optional screenshot image URL; falls back to built-in mockup when omitted */
  imageSrc?: string;
  /** Optional alt text for imageSrc */
  imageAlt?: string;
  /** Built-in visual mockup variant when imageSrc is not supplied */
  variant?: CardFanMockupVariant;
  /** Custom preview node overriding both imageSrc and built-in mockup */
  renderPreview?: () => React.ReactNode;
}

export interface CardFanShowcaseProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Small uppercase eyebrow label above the heading */
  eyebrow?: string;
  /** Main subtitle/heading centered above the fanned cards */
  title?: string;
  /** Optional supporting caption below the main title */
  description?: string;
  /** Up to 5 portfolio/project cards displayed in the bottom fan */
  items?: CardFanItem[];
  /** Controlled expanded (fanned-out) state */
  expanded?: boolean;
  /** Initial expanded state when uncontrolled */
  defaultExpanded?: boolean;
  /** Callback fired whenever the fan opens or closes */
  onExpandedChange?: (expanded: boolean) => void;
  /** Callback fired when an individual card is clicked or activated via keyboard */
  onCardSelect?: (item: CardFanItem, index: number) => void;
  /** Multiplier for the hover fan spread distance (0.5–1.5) */
  spread?: number;
  /** Framer Motion spring stiffness (smooth critically-damped default: 260) */
  stiffness?: number;
  /** Framer Motion spring damping (smooth critically-damped default: 28) */
  damping?: number;
  /** Framer Motion spring mass (default: 1) */
  mass?: number;
}

interface FanPose {
  x: number;
  y: number;
  rotate: number;
  scale: number;
}

interface CardSlotConfig {
  rest: FanPose;
  hover: FanPose;
  zIndex: number;
}

// Restrained, balanced fan geometry: cards stay composed at rest and smoothly
// fan out on container hover, then merge cleanly back on mouse leave.
const FIVE_CARD_SLOTS: readonly CardSlotConfig[] = [
  {
    rest: { x: -310, y: 88, rotate: -20, scale: 0.94 },
    hover: { x: -362, y: 98, rotate: -25, scale: 0.94 },
    zIndex: 10,
  },
  {
    rest: { x: -176, y: 40, rotate: -10, scale: 0.97 },
    hover: { x: -220, y: 50, rotate: -14, scale: 0.97 },
    zIndex: 20,
  },
  {
    rest: { x: -4, y: 8, rotate: -1, scale: 1 },
    hover: { x: -4, y: -12, rotate: 0, scale: 1.02 },
    zIndex: 30,
  },
  {
    rest: { x: 162, y: 34, rotate: 10, scale: 0.98 },
    hover: { x: 206, y: 46, rotate: 14, scale: 0.98 },
    zIndex: 40,
  },
  {
    rest: { x: 296, y: 78, rotate: 20, scale: 0.95 },
    hover: { x: 348, y: 90, rotate: 25, scale: 0.95 },
    zIndex: 50,
  },
];

export const DEFAULT_CARD_FAN_ITEMS: CardFanItem[] = [
  {
    id: "veltro-studio",
    title: "Veltro Design Systems",
    subtitle: "Performance-first component architecture",
    meta: "2026",
    variant: "minimal",
  },
  {
    id: "kinetix-web",
    title: "Kinetix Interactive",
    subtitle: "Motion-driven product studio",
    meta: "2026",
    variant: "studio",
  },
  {
    id: "mintcard-app",
    title: "Mintcard Virtual Cards",
    subtitle: "One-click corporate card dashboard",
    meta: "Featured",
    variant: "fintech",
  },
  {
    id: "nuvora-campaign",
    title: "Nuvora Winter Lookbook",
    subtitle: "Editorial commerce campaign",
    meta: "2026",
    variant: "editorial",
  },
  {
    id: "paylo-payments",
    title: "Paylo Checkout Experience",
    subtitle: "Global payments infrastructure",
    meta: "2026",
    variant: "payments",
  },
];

function computeSlot(index: number, total: number): CardSlotConfig {
  if (total === 5 && FIVE_CARD_SLOTS[index]) {
    return FIVE_CARD_SLOTS[index];
  }
  const mid = (total - 1) / 2;
  const offset = index - mid;
  const absOffset = Math.abs(offset);
  const sign = offset === 0 ? 0 : offset > 0 ? 1 : -1;

  return {
    rest: {
      x: offset * 150,
      y: 10 + absOffset * absOffset * 19,
      rotate: offset * 10,
      scale: 1 - absOffset * 0.025,
    },
    hover: {
      x: offset * 176,
      y: offset === 0 ? -12 : 18 + absOffset * absOffset * 20,
      rotate: offset * 12.5 + sign * 0.5,
      scale: offset === 0 ? 1.02 : 1 - absOffset * 0.025,
    },
    zIndex: (index + 1) * 10,
  };
}

function BuiltInCardMockup({
  variant,
  title,
  svgPrefix,
}: {
  variant: CardFanMockupVariant;
  title: string;
  svgPrefix: string;
}) {
  if (variant === "minimal") {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[16px] border-[8px] border-[#18181B] bg-[#FAFAFA] p-5 text-[#18181B] select-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#18181B]" />
            <span className="text-[12px] font-bold tracking-tight">Veltro</span>
          </div>
          <div className="flex items-center gap-2 text-[8px] font-medium text-[#71717A]">
            <span>Work</span>
            <span>System</span>
            <span className="rounded-full bg-[#18181B] px-2 py-0.5 text-[7px] font-semibold text-white">
              Start
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-1.5">
          <span className="inline-block rounded-full border border-[#E4E4E7] bg-white px-2 py-0.5 text-[7px] font-semibold uppercase tracking-[0.12em] text-[#52525B]">
            99.9% Uptime SLA
          </span>
          <div className="text-[22px] font-bold leading-[1.06] tracking-[-0.03em] text-[#09090B]">
            7x Faster
          </div>
          <p className="max-w-[190px] text-[9px] leading-snug text-[#71717A]">
            Modular Swiss design architecture built for high-velocity teams.
          </p>
        </div>

        <div className="mt-auto grid grid-cols-12 gap-2.5 pt-4">
          <div className="col-span-7 flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="h-1.5 w-10 rounded-full bg-[#D4D4D8]" />
              <span className="text-[8px] font-semibold tabular-nums text-[#18181B]">
                +42%
              </span>
            </div>
            <div className="mt-4 flex items-end gap-1">
              <span className="h-4 w-2.5 rounded-sm bg-[#E4E4E7]" />
              <span className="h-6 w-2.5 rounded-sm bg-[#D4D4D8]" />
              <span className="h-8 w-2.5 rounded-sm bg-[#A1A1AA]" />
              <span className="h-11 w-2.5 rounded-sm bg-[#18181B]" />
            </div>
          </div>
          <div className="col-span-5 flex flex-col justify-between rounded-xl bg-[#18181B] p-3 text-white">
            <span className="text-[8px] font-medium text-[#A1A1AA]">
              Latency
            </span>
            <span className="text-[14px] font-bold tabular-nums tracking-tight">
              12ms
            </span>
          </div>
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  if (variant === "studio") {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[16px] border-[8px] border-[#1E293B] bg-[#F1F5F9] p-5 text-[#0F172A] select-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5 text-[#0F172A]"
              viewBox="0 0 16 16"
              fill="none"
            >
              <path
                d="M3 3L13 13M13 3L3 13"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.16em]">
              KINETIX
            </span>
          </div>
          <div className="flex items-center gap-2 text-[8px] font-medium text-[#64748B]">
            <span>Cases</span>
            <span>Lab</span>
          </div>
        </div>

        <div className="mt-5 grid flex-1 grid-cols-12 gap-3.5">
          <div className="col-span-6 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="inline-block rounded-md bg-[#E2E8F0] px-1.5 py-0.5 text-[7px] font-semibold uppercase tracking-[0.1em] text-[#334155]">
                Motion Engine
              </span>
              <div className="text-[15px] font-bold leading-[1.15] tracking-[-0.02em] text-[#0F172A]">
                Interfaces built to feel alive
              </div>
              <p className="text-[8.5px] leading-snug text-[#64748B]">
                Spring choreography and tactile micro-interactions.
              </p>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="rounded-full bg-[#0F172A] px-2.5 py-1 text-[7.5px] font-semibold text-white">
                Explore Lab
              </span>
              <span className="text-[7.5px] font-semibold tabular-nums text-[#475569]">
                60 FPS
              </span>
            </div>
          </div>

          <div className="col-span-6 flex flex-col items-center justify-center rounded-2xl bg-[#0F172A] p-4 text-white">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#334155]">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#475569] bg-[#1E293B]">
                <div className="h-7 w-7 rounded-full bg-[#38BDF8]" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[7.5px] font-medium text-[#94A3B8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
              <span>Spring Active</span>
            </div>
          </div>
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  if (variant === "fintech") {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[16px] border-[8px] border-[#E5E7EB] bg-[#FFFFFF] text-[#0F172A] select-none">
        <div className="flex items-center justify-between bg-[#BEF264] px-4 py-2 text-[8.5px] font-bold tracking-tight text-[#1A2E05]">
          <span className="tabular-nums">13.4% APY</span>
          <div className="flex items-center gap-3.5 tabular-nums">
            <span>1% CASHBACK</span>
            <span>0 FEES</span>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-12 gap-4 p-5">
          <div className="col-span-7 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="text-[17px] font-bold leading-[1.15] tracking-[-0.025em] text-[#0F172A]">
                Make a new card with one click
              </div>
              <p className="text-[9px] leading-snug text-[#64748B]">
                Issue instant virtual cards with real-time spend controls.
              </p>
              <div className="pt-0.5">
                <span className="inline-flex h-6 items-center rounded-full bg-[#0F172A] px-3 text-[8.5px] font-semibold text-white">
                  Create card →
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#BEF264] p-2.5 text-[#1A2E05]">
              <div>
                <div className="text-[15px] font-extrabold leading-none tabular-nums">
                  13
                </div>
                <div className="mt-1 text-[7.5px] font-semibold opacity-80">
                  Active cards
                </div>
              </div>
              <div>
                <div className="text-[15px] font-extrabold leading-none tabular-nums">
                  1%
                </div>
                <div className="mt-1 text-[7.5px] font-semibold opacity-80">
                  Instant yield
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-5 flex flex-col justify-between rounded-2xl bg-[#0F172A] p-3.5 text-white">
            <div className="flex items-center justify-between">
              <span className="text-[7.5px] font-semibold uppercase tracking-[0.12em] text-[#94A3B8]">
                MINTCARD
              </span>
              <span className="h-2 w-2 rounded-full bg-[#BEF264]" />
            </div>

            <div className="my-2 rounded-xl border border-[#334155] bg-[#1E293B] p-2.5">
              <div className="flex items-center justify-between">
                <span className="h-3 w-4 rounded-sm bg-[#BEF264]" />
                <span className="text-[7px] font-medium text-[#94A3B8]">
                  VIRTUAL
                </span>
              </div>
              <div className="mt-4 text-[9px] font-semibold tracking-[0.14em] tabular-nums text-[#F8FAFC]">
                •••• 4829
              </div>
              <div className="mt-1 flex items-center justify-between text-[7px] text-[#94A3B8]">
                <span>A. SAYEED</span>
                <span className="tabular-nums">09/29</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[8px]">
              <span className="text-[#94A3B8]">Limit</span>
              <span className="font-bold tabular-nums text-[#BEF264]">
                $25,000
              </span>
            </div>
          </div>
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  if (variant === "editorial") {
    const ribbonId = `${svgPrefix}-ribbon`;
    return (
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[16px] border-[8px] border-[#262936] bg-[#E3E6EE] p-5 text-[#181A24] select-none">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.12em]">
            NUVORA
          </span>
          <div className="flex items-center gap-2.5 text-[8px] font-medium text-[#52586A]">
            <span>Archive</span>
            <span>Lookbook</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E54D2E] text-[7px] font-bold text-white">
              BUY
            </span>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border-[2.2px] border-[#181A24]" />
          <span className="h-3 w-3 rounded-full border-[2.2px] border-[#181A24]" />
          <span className="ml-1 text-[7.5px] font-semibold uppercase tracking-[0.1em] text-[#52586A]">
            Drop 04
          </span>
        </div>

        <svg
          aria-hidden="true"
          id={ribbonId}
          className="pointer-events-none absolute inset-x-0 top-14 h-20 w-full"
          viewBox="0 0 320 76"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M-10 18 C 42 52, 92 54, 106 30 C 116 14, 84 10, 82 28 C 80 50, 158 64, 218 28 C 258 6, 294 14, 330 36"
            stroke="#6366F1"
            strokeWidth="1.6"
            strokeOpacity="0.7"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative z-10 mt-6 grid flex-1 grid-cols-12 items-end gap-3">
          <div className="col-span-8 pb-2">
            <div className="text-[17px] font-black uppercase leading-[1.06] tracking-tight text-[#181A24]">
              <div>CHOOSE YOUR</div>
              <div className="flex items-center gap-1.5">
                <span>WINTER</span>
                <span className="rounded-sm bg-[#BEF264] px-1.5 text-[#181A24]">
                  LOOK
                </span>
              </div>
              <div>CAMPAIGN</div>
            </div>
          </div>

          <div className="col-span-4 flex flex-col justify-between rounded-xl bg-[#181A24] p-2.5 text-white">
            <span className="text-[7px] font-bold uppercase tracking-[0.1em] text-[#BEF264]">
              New In
            </span>
            <div className="my-2 h-14 rounded-lg bg-[#2E3244]" />
            <span className="text-[8px] font-semibold tabular-nums">
              $180.00
            </span>
          </div>
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[16px] border-[8px] border-[#CBD5E1] bg-[#EEF2F6] p-5 text-[#0F172A] select-none">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold tracking-tight text-[#0F172A]">
          paylo.c
        </span>
        <div className="flex items-center gap-2 text-[8px] font-medium text-[#64748B]">
          <span>Docs</span>
          <span>Pricing</span>
        </div>
      </div>

      <div className="mt-5 grid flex-1 grid-cols-12 items-center gap-3">
        <div className="col-span-7 space-y-2">
          <span className="inline-block rounded-full bg-[#DBEAFE] px-2 py-0.5 text-[7px] font-bold uppercase tracking-[0.1em] text-[#1D4ED8]">
            Instant Settlement
          </span>
          <div className="text-[16px] font-bold leading-[1.12] tracking-[-0.025em] text-[#0F172A]">
            The Best Payments Experience
          </div>
          <p className="text-[8.5px] leading-snug text-[#64748B]">
            Global checkout engineered for 99.4% conversion.
          </p>
        </div>

        <div className="col-span-5 flex flex-col items-center justify-center rounded-2xl bg-[#0F172A] p-3 text-white">
          <span className="text-[7px] font-medium text-[#94A3B8]">
            Paid via Paylo
          </span>
          <span className="mt-1 text-[14px] font-bold tabular-nums tracking-tight">
            $240.00
          </span>
          <span className="mt-2.5 rounded-full bg-[#22C55E] px-2 py-0.5 text-[7px] font-bold text-[#052E16]">
            Confirmed
          </span>
        </div>
      </div>
      <span className="sr-only">{title}</span>
    </div>
  );
}

export const CardFanShowcase = React.forwardRef<
  HTMLDivElement,
  CardFanShowcaseProps
>(function CardFanShowcase(
  {
    eyebrow = "SELECTS",
    title = "View a selection of my best work",
    description,
    items = DEFAULT_CARD_FAN_ITEMS,
    expanded: controlledExpanded,
    defaultExpanded = false,
    onExpandedChange,
    onCardSelect,
    spread = 1,
    stiffness = 260,
    damping = 28,
    mass = 1,
    className,
    onMouseEnter,
    onMouseLeave,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = React.useId();
  const safeId = rawId.replace(/:/g, "");
  const stageRef = React.useRef<HTMLDivElement>(null);

  const [internalExpanded, setInternalExpanded] =
    React.useState<boolean>(defaultExpanded);
  const [stageWidth, setStageWidth] = React.useState<number>(1080);

  React.useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (typeof width === "number" && width > 0) {
        setStageWidth(width);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const isControlled = controlledExpanded !== undefined;
  const isExpanded = isControlled ? controlledExpanded : internalExpanded;

  const setExpanded = React.useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setInternalExpanded(next);
      }
      onExpandedChange?.(next);
    },
    [isControlled, onExpandedChange]
  );

  const clampedSpread = Math.min(1.5, Math.max(0.5, spread));
  const clampedStiffness = Math.min(600, Math.max(80, stiffness));
  const clampedDamping = Math.min(60, Math.max(12, damping));
  const clampedMass = Math.min(3, Math.max(0.5, mass));
  const widthRatio = Math.min(1.16, Math.max(0.42, stageWidth / 1080));

  const visibleItems = items.slice(0, 5);

  const springTransition = prefersReducedMotion
    ? { duration: 0.16, ease: "easeOut" as const }
    : {
        type: "spring" as const,
        stiffness: clampedStiffness,
        damping: clampedDamping,
        mass: clampedMass,
      };

  const handleContainerMouseEnter = (
    event: React.MouseEvent<HTMLDivElement>
  ) => {
    setExpanded(true);
    onMouseEnter?.(event);
  };

  const handleContainerMouseLeave = (
    event: React.MouseEvent<HTMLDivElement>
  ) => {
    setExpanded(false);
    onMouseLeave?.(event);
  };

  const handleContainerFocusCapture = () => {
    setExpanded(true);
  };

  const handleContainerBlurCapture = (
    event: React.FocusEvent<HTMLDivElement>
  ) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setExpanded(false);
    }
  };

  return (
    <div
      ref={ref}
      role="region"
      aria-label={title || eyebrow}
      data-expanded={isExpanded ? "true" : "false"}
      onMouseEnter={handleContainerMouseEnter}
      onMouseLeave={handleContainerMouseLeave}
      onFocusCapture={handleContainerFocusCapture}
      onBlurCapture={handleContainerBlurCapture}
      className={cn(
        "group relative flex min-h-[520px] w-full flex-col justify-between overflow-hidden rounded-[28px] border border-border bg-card text-card-foreground sm:min-h-[580px] lg:min-h-[640px]",
        "shadow-[0_14px_44px_-10px_rgba(15,23,42,0.14),0_4px_14px_-2px_rgba(15,23,42,0.06)]",
        "dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.75),0_6px_18px_-4px_rgba(0,0,0,0.5)]",
        className
      )}
      {...rest}
    >
      {/* Subtle architectural top specular rim + ambient stage depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground to-transparent opacity-15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-100"
        style={{
          background:
            "radial-gradient(68% 54% at 50% 100%, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0) 72%)",
        }}
      />

      {/* Centered Header */}
      <div className="relative z-20 flex flex-col items-center px-6 pt-10 text-center sm:pt-14">
        {eyebrow ? (
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-violet-600 dark:text-violet-400">
            {eyebrow}
          </span>
        ) : null}
        {title ? (
          <h2 className="mt-2 max-w-[540px] text-[22px] font-semibold tracking-[-0.025em] text-foreground sm:text-[26px] lg:text-[28px]">
            {title}
          </h2>
        ) : null}
        {description ? (
          <p className="mt-1.5 max-w-[460px] text-[13px] text-muted-foreground sm:text-[14px]">
            {description}
          </p>
        ) : null}
      </div>

      {/* Bottom-clipped Full-Width Fanned Card Stage */}
      <div
        ref={stageRef}
        className="relative mt-auto h-[330px] w-full sm:h-[385px] lg:h-[430px]"
      >
        {visibleItems.map((item, index) => {
          const slot = computeSlot(index, visibleItems.length);
          const basePose = isExpanded ? slot.hover : slot.rest;

          const rawX = isExpanded
            ? slot.rest.x + (slot.hover.x - slot.rest.x) * clampedSpread
            : slot.rest.x;
          const targetX = Math.round(rawX * widthRatio);
          const targetRotate = isExpanded
            ? slot.rest.rotate +
              (slot.hover.rotate - slot.rest.rotate) * clampedSpread
            : slot.rest.rotate;
          const targetY = Math.round(basePose.y * (0.76 + 0.24 * widthRatio));
          const targetScale = basePose.scale;

          const cardContent = item.renderPreview ? (
            item.renderPreview()
          ) : item.imageSrc ? (
            <div className="h-full w-full overflow-hidden rounded-[16px] border-[8px] border-[#1E2028] bg-muted">
              <img
                src={item.imageSrc}
                alt={item.imageAlt || item.title}
                className="h-full w-full object-cover"
                loading="lazy"
                draggable={false}
              />
            </div>
          ) : (
            <BuiltInCardMockup
              variant={item.variant || "editorial"}
              title={item.title}
              svgPrefix={`${safeId}-card-${index}`}
            />
          );

          const interactiveClasses = cn(
            "block h-[220px] w-[280px] rounded-[18px] text-left outline-none sm:h-[275px] sm:w-[360px] lg:h-[325px] lg:w-[435px]",
            "shadow-[0_18px_42px_-10px_rgba(15,23,42,0.32),0_4px_12px_-2px_rgba(15,23,42,0.16)]",
            "dark:shadow-[0_22px_50px_-10px_rgba(0,0,0,0.75),0_6px_14px_-2px_rgba(0,0,0,0.45)]",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
            "cursor-pointer"
          );

          return (
            /* Static horizontal centering wrapper separated from Framer Motion x/y */
            <div
              key={item.id}
              className="pointer-events-none absolute bottom-[-24px] left-1/2 -translate-x-1/2 sm:bottom-[-28px] lg:bottom-[-30px]"
              style={{ zIndex: slot.zIndex }}
            >
              <motion.div
                initial={false}
                animate={{
                  x: targetX,
                  y: targetY,
                  rotate: targetRotate,
                  scale: targetScale,
                }}
                transition={springTransition}
                style={{ transformOrigin: "50% 85%" }}
                className="pointer-events-auto will-change-transform"
              >
                {item.href ? (
                  <a
                    href={item.href}
                    aria-label={
                      item.subtitle
                        ? `${item.title} — ${item.subtitle}`
                        : item.title
                    }
                    onClick={() => onCardSelect?.(item, index)}
                    className={interactiveClasses}
                  >
                    {cardContent}
                  </a>
                ) : (
                  <button
                    type="button"
                    aria-label={
                      item.subtitle
                        ? `${item.title} — ${item.subtitle}`
                        : item.title
                    }
                    onClick={() => onCardSelect?.(item, index)}
                    className={interactiveClasses}
                  >
                    {cardContent}
                  </button>
                )}
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

export { CardFanShowcase as component, CardFanShowcase as Component };
export default CardFanShowcase;
