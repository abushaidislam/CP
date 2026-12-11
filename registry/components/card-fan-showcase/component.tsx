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
  /** Multiplier for the horizontal and rotational fan spread on hover (0.5–1.5) */
  spread?: number;
  /** Framer Motion spring stiffness (reference default: 316) */
  stiffness?: number;
  /** Framer Motion spring damping (reference default: 22) */
  damping?: number;
  /** Framer Motion spring mass (reference default: 2) */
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

// Measured left-to-right overlapping fan geometry matching the Framer reference
// (resting cluster vs. fanned-out hover variant, clipped along bottom edge).
const FIVE_CARD_SLOTS: readonly CardSlotConfig[] = [
  {
    rest: { x: -235, y: 118, rotate: -27, scale: 0.94 },
    hover: { x: -292, y: 140, rotate: -35, scale: 0.94 },
    zIndex: 10,
  },
  {
    rest: { x: -140, y: 58, rotate: -14, scale: 0.97 },
    hover: { x: -196, y: 84, rotate: -22, scale: 0.97 },
    zIndex: 20,
  },
  {
    rest: { x: -8, y: 16, rotate: -1.5, scale: 1 },
    hover: { x: -10, y: -10, rotate: 0, scale: 1.02 },
    zIndex: 30,
  },
  {
    rest: { x: 112, y: 46, rotate: 14, scale: 0.98 },
    hover: { x: 160, y: 74, rotate: 21, scale: 0.98 },
    zIndex: 40,
  },
  {
    rest: { x: 212, y: 98, rotate: 27, scale: 0.95 },
    hover: { x: 276, y: 128, rotate: 35, scale: 0.95 },
    zIndex: 50,
  },
];

export const DEFAULT_CARD_FAN_ITEMS: CardFanItem[] = [
  {
    id: "veltro-studio",
    title: "Veltro Design Systems",
    subtitle: "Minimalist agency platform",
    variant: "minimal",
  },
  {
    id: "kinetix-web",
    title: "Kinetix Interactive",
    subtitle: "Creative engineering showcase",
    variant: "studio",
  },
  {
    id: "mintcard-app",
    title: "Mintcard Virtual Cards",
    subtitle: "One-click corporate card dashboard",
    variant: "fintech",
  },
  {
    id: "nuvora-campaign",
    title: "Nuvora Winter Lookbook",
    subtitle: "Editorial commerce campaign",
    variant: "editorial",
  },
  {
    id: "paylo-payments",
    title: "Paylo Checkout Experience",
    subtitle: "Modern payments infrastructure",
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
      x: offset * 112,
      y: 16 + absOffset * absOffset * 24,
      rotate: offset * 13.5,
      scale: 1 - absOffset * 0.025,
    },
    hover: {
      x: offset * 144,
      y: offset === 0 ? -10 : 28 + absOffset * absOffset * 28,
      rotate: offset * 17.5 + sign * 1,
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
      <div className="flex h-full w-full flex-col rounded-[14px] border-[7px] border-[#18181B] bg-[#FAFAFA] p-4 text-[#18181B] select-none">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-tight">
            Veltro
          </span>
          <div className="flex gap-1.5">
            <span className="h-1.5 w-6 rounded-full bg-[#D4D4D8]" />
            <span className="h-1.5 w-6 rounded-full bg-[#D4D4D8]" />
          </div>
        </div>
        <div className="mt-8 space-y-2">
          <div className="text-[15px] font-bold leading-tight tracking-tight">
            7x Faster
          </div>
          <div className="h-1.5 w-24 rounded-full bg-[#E4E4E7]" />
          <div className="h-1.5 w-16 rounded-full bg-[#E4E4E7]" />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <div className="h-16 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5]" />
          <div className="h-16 rounded-lg bg-[#18181B]" />
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  if (variant === "studio") {
    return (
      <div className="flex h-full w-full flex-col rounded-[14px] border-[7px] border-[#1E293B] bg-[#F1F5F9] p-4 text-[#0F172A] select-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <svg
              aria-hidden="true"
              className="h-3 w-3 text-[#0F172A]"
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
            <span className="text-[9px] font-bold uppercase tracking-[0.14em]">
              KINETIX
            </span>
          </div>
          <span className="h-2 w-10 rounded-full bg-[#CBD5E1]" />
        </div>
        <div className="mt-4 grid flex-1 grid-cols-12 gap-3">
          <div className="col-span-5 flex flex-col justify-center space-y-2">
            <div className="h-2 w-14 rounded-full bg-[#94A3B8]" />
            <div className="h-2.5 w-20 rounded-full bg-[#0F172A]" />
            <div className="h-1.5 w-16 rounded-full bg-[#CBD5E1]" />
          </div>
          <div className="col-span-7 flex items-center justify-center rounded-xl bg-[#1E293B] p-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#334155]">
              <div className="h-7 w-7 rounded-full bg-[#94A3B8]" />
            </div>
          </div>
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  if (variant === "fintech") {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[14px] border-[8px] border-[#E5E7EB] bg-[#F8FAFC] text-[#0F172A] select-none">
        <div className="flex items-center justify-between bg-[#BEF264] px-3.5 py-1.5 text-[8px] font-bold tracking-tight text-[#1A2E05]">
          <span>13.4% APR</span>
          <div className="flex items-center gap-3">
            <span>1% CASHBACK</span>
            <span>0 FEES</span>
          </div>
        </div>
        <div className="grid flex-1 grid-cols-12 gap-3 p-4">
          <div className="col-span-7 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="text-[13px] font-semibold leading-[1.2] tracking-tight text-[#0F172A]">
                Make a new card with one click
              </div>
              <div className="inline-flex h-5 items-center rounded-full bg-[#0F172A] px-2.5 text-[8px] font-medium text-white">
                Create card
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg bg-[#BEF264] p-2 text-[#1A2E05]">
              <div>
                <div className="text-[12px] font-bold leading-none tabular-nums">
                  13
                </div>
                <div className="mt-0.5 text-[7px] font-medium opacity-75">
                  Active cards
                </div>
              </div>
              <div>
                <div className="text-[12px] font-bold leading-none tabular-nums">
                  1%
                </div>
                <div className="mt-0.5 text-[7px] font-medium opacity-75">
                  Instant yield
                </div>
              </div>
            </div>
          </div>
          <div className="col-span-5 flex flex-col items-center justify-center rounded-xl bg-[#0F172A] p-2.5 text-white">
            <div className="h-2 w-8 rounded-full bg-[#334155]" />
            <div className="mt-3 h-10 w-full rounded-md border border-[#334155] bg-[#1E293B] p-1.5">
              <div className="h-1.5 w-6 rounded-full bg-[#BEF264]" />
              <div className="mt-2 h-1 w-10 rounded-full bg-[#64748B]" />
            </div>
            <div className="mt-2.5 h-1.5 w-10 rounded-full bg-[#475569]" />
          </div>
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  if (variant === "editorial") {
    const ribbonId = `${svgPrefix}-ribbon`;
    return (
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[14px] border-[8px] border-[#262936] bg-[#E3E6EE] p-4 text-[#181A24] select-none">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-extrabold uppercase tracking-[0.08em]">
            NUVORA
          </span>
          <div className="flex items-center gap-2 text-[7px] font-medium text-[#52586A]">
            <span>Archive</span>
            <span>Lookbook</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E54D2E] text-[6.5px] font-bold text-white">
              BUY
            </span>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full border-[2px] border-[#181A24]" />
          <span className="h-2.5 w-2.5 rounded-full border-[2px] border-[#181A24]" />
        </div>

        <svg
          aria-hidden="true"
          id={ribbonId}
          className="pointer-events-none absolute inset-x-0 top-12 h-16 w-full"
          viewBox="0 0 260 64"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M-8 14 C 34 42, 74 44, 84 26 C 92 12, 66 8, 64 24 C 62 42, 128 54, 178 24 C 212 4, 240 12, 270 30"
            stroke="#6366F1"
            strokeWidth="1.4"
            strokeOpacity="0.65"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative z-10 mt-auto pb-1">
          <div className="text-[14px] font-black uppercase leading-[1.08] tracking-tight text-[#181A24]">
            <div>CHOOSE YOUR</div>
            <div className="flex items-center gap-1">
              <span>WINTER</span>
              <span className="rounded-sm bg-[#BEF264] px-1 text-[#181A24]">
                LOOK
              </span>
            </div>
            <div>CAMPAIGN</div>
          </div>
        </div>
        <span className="sr-only">{title}</span>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[14px] border-[7px] border-[#CBD5E1] bg-[#EEF2F6] p-4 text-[#0F172A] select-none">
      <div className="flex items-center justify-between">
        <span className="text-[9.5px] font-bold tracking-tight text-[#1E293B]">
          paylo.c
        </span>
        <div className="flex gap-1.5">
          <span className="h-1.5 w-5 rounded-full bg-[#CBD5E1]" />
          <span className="h-1.5 w-5 rounded-full bg-[#CBD5E1]" />
        </div>
      </div>
      <div className="mt-5 grid flex-1 grid-cols-12 items-center gap-2">
        <div className="col-span-7 space-y-1.5">
          <span className="block h-1.5 w-10 rounded-full bg-[#94A3B8]" />
          <div className="text-[13px] font-bold leading-[1.15] tracking-tight text-[#0F172A]">
            The Best Payments Experience
          </div>
          <span className="block h-1.5 w-16 rounded-full bg-[#CBD5E1]" />
        </div>
        <div className="col-span-5 flex items-center justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#64748B]">
            <div className="h-10 w-7 rounded-md border border-[#334155] bg-[#0F172A]" />
          </div>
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
    items = DEFAULT_CARD_FAN_ITEMS,
    expanded: controlledExpanded,
    defaultExpanded = false,
    onExpandedChange,
    onCardSelect,
    spread = 1,
    stiffness = 316,
    damping = 22,
    mass = 2,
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
  const [hoveredCardIndex, setHoveredCardIndex] = React.useState<number | null>(
    null
  );
  const [stageWidth, setStageWidth] = React.useState<number>(860);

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
  const clampedStiffness = Math.min(800, Math.max(80, stiffness));
  const clampedDamping = Math.min(60, Math.max(8, damping));
  const clampedMass = Math.min(5, Math.max(0.5, mass));
  const widthRatio = Math.min(1, Math.max(0.46, stageWidth / 860));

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
    setHoveredCardIndex(null);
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
      setHoveredCardIndex(null);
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
        "group relative w-full max-w-[920px] overflow-hidden rounded-[24px] border border-border bg-card text-card-foreground",
        "shadow-[0_11px_36px_-6px_rgba(15,23,42,0.12),0_4px_12px_-2px_rgba(15,23,42,0.06)]",
        "dark:shadow-[0_14px_40px_-8px_rgba(0,0,0,0.55),0_4px_12px_-2px_rgba(0,0,0,0.35)]",
        className
      )}
      {...rest}
    >
      {/* Header */}
      <div className="relative z-20 flex flex-col items-center px-6 pt-8 text-center sm:pt-10">
        {eyebrow ? (
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-400">
            {eyebrow}
          </span>
        ) : null}
        {title ? (
          <h2 className="mt-1.5 text-[18px] font-semibold tracking-[-0.02em] text-foreground sm:text-[21px]">
            {title}
          </h2>
        ) : null}
      </div>

      {/* Bottom-clipped Fanned Card Stage */}
      <div
        ref={stageRef}
        className="relative mt-6 h-[240px] w-full sm:mt-8 sm:h-[290px] md:h-[320px]"
      >
        {visibleItems.map((item, index) => {
          const slot = computeSlot(index, visibleItems.length);
          const basePose = isExpanded ? slot.hover : slot.rest;
          const isCardHovered = hoveredCardIndex === index;

          const rawX = isExpanded
            ? slot.rest.x + (slot.hover.x - slot.rest.x) * clampedSpread
            : slot.rest.x;
          const targetX = Math.round(rawX * widthRatio);
          const targetRotate = isExpanded
            ? slot.rest.rotate +
              (slot.hover.rotate - slot.rest.rotate) * clampedSpread
            : slot.rest.rotate;
          const targetY =
            Math.round(basePose.y * (0.72 + 0.28 * widthRatio)) +
            (isCardHovered && !prefersReducedMotion ? -14 : 0);
          const targetScale =
            basePose.scale +
            (isCardHovered && !prefersReducedMotion ? 0.025 : 0);

          const cardContent = item.renderPreview ? (
            item.renderPreview()
          ) : item.imageSrc ? (
            <div className="h-full w-full overflow-hidden rounded-[14px] border-[7px] border-[#1E2028] bg-muted">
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
            "block h-[215px] w-[265px] rounded-[16px] text-left outline-none sm:h-[250px] sm:w-[325px] md:h-[275px] md:w-[365px]",
            "shadow-[0_14px_32px_-8px_rgba(15,23,42,0.28),0_4px_10px_-2px_rgba(15,23,42,0.14)]",
            "dark:shadow-[0_18px_38px_-8px_rgba(0,0,0,0.65),0_4px_12px_-2px_rgba(0,0,0,0.4)]",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
            "cursor-pointer"
          );

          return (
            /* Static horizontal centering wrapper separated from Framer Motion x/y */
            <div
              key={item.id}
              className="pointer-events-none absolute bottom-[-38px] left-1/2 -translate-x-1/2 sm:bottom-[-44px]"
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
                onMouseEnter={() => setHoveredCardIndex(index)}
                onMouseLeave={() =>
                  setHoveredCardIndex((prev) => (prev === index ? null : prev))
                }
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
                    onClick={() => {
                      if (!isExpanded) {
                        setExpanded(true);
                      }
                      onCardSelect?.(item, index);
                    }}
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