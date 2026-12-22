"use client";

import React, { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Car,
  ChevronUp,
  CreditCard,
  FileText,
  ShoppingBag,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type FinanceBentoTheme = "auto" | "light" | "dark";

export interface FinanceBentoFeaturesProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Brand name displayed in the section heading */
  brandName?: string;
  /** Optional eyebrow pill label */
  badgeText?: string;
  /** Toggle visibility of the top eyebrow badge */
  showBadge?: boolean;
  /** Enable hover and click micro-interactions across bento cards */
  interactive?: boolean;
  /** Color theme mode */
  theme?: FinanceBentoTheme;
}

interface TransactionItem {
  id: string;
  title: string;
  date: string;
  amount: string;
  tone: "violet" | "sky" | "rose";
  tilt: number;
  offsetClass: string;
}

interface ExpenseBar {
  label: string;
  value: number;
  heightPct: number;
}

const TRANSACTIONS: TransactionItem[] = [
  {
    id: "salary",
    title: "Full Time Salary",
    date: "24 June 2025",
    amount: "+ $3,880.00",
    tone: "violet",
    tilt: 0.8,
    offsetClass: "mr-3",
  },
  {
    id: "upgrade",
    title: "Upgrade stuff",
    date: "24 June 2025",
    amount: "- $820.00",
    tone: "sky",
    tilt: -1.4,
    offsetClass: "ml-3",
  },
  {
    id: "travel",
    title: "Travelling",
    date: "24 June 2025",
    amount: "- $1,480.00",
    tone: "rose",
    tilt: 1.2,
    offsetClass: "mr-1",
  },
];

const EXPENSE_BARS: ExpenseBar[] = [
  { label: "Jan", value: 3820, heightPct: 58 },
  { label: "Feb", value: 2940, heightPct: 44 },
  { label: "Mar", value: 1850, heightPct: 24 },
  { label: "Apr", value: 4610, heightPct: 68 },
  { label: "May", value: 5980, heightPct: 86 },
  { label: "Jun", value: 3120, heightPct: 46 },
  { label: "Jul", value: 4190, heightPct: 60 },
  { label: "Aug", value: 2280, heightPct: 32 },
  { label: "Sep", value: 5840, heightPct: 84 },
  { label: "Oct", value: 4920, heightPct: 72 },
  { label: "Nov", value: 4100, heightPct: 60 },
  { label: "Dec", value: 3450, heightPct: 50 },
  { label: "YTD", value: 5800, heightPct: 82 },
];

const WEALTH_MODES = ["All Assets", "Cards", "Portfolio", "Cash"] as const;

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};

function BrandMonogram({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8.5 7.5L13.6 20.5H16.2L21.2 7.5H18.1L14.9 16.5L11.7 7.5H8.5Z"
        fill="currentColor"
      />
      <path
        d="M17.4 12.2H21.4V14.7H16.5L17.4 12.2Z"
        fill="currentColor"
        fillOpacity={0.7}
      />
    </svg>
  );
}

function MoneyBagMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14.2 7.5C13.5 6.4 14.3 5 15.6 5H20.4C21.7 5 22.5 6.4 21.8 7.5L20.4 9.8H15.6L14.2 7.5Z"
        fill="currentColor"
        fillOpacity={0.85}
      />
      <rect
        x="13.5"
        y="9.8"
        width="9"
        height="2.2"
        rx="1.1"
        fill="currentColor"
      />
      <path
        d="M13.8 12.5H22.2C26.4 15.4 28.5 19.6 28.5 23.6C28.5 27.9 25.1 30.8 18 30.8C10.9 30.8 7.5 27.9 7.5 23.6C7.5 19.6 9.6 15.4 13.8 12.5Z"
        fill="currentColor"
        fillOpacity={0.92}
      />
      <path
        d="M18 16.2V26.8M20.4 18.8C20.4 17.7 19.3 17 18 17C16.6 17 15.6 17.7 15.6 18.7C15.6 19.8 16.7 20.3 18.1 20.6C19.6 21 20.6 21.6 20.6 22.8C20.6 24 19.5 24.8 18 24.8C16.5 24.8 15.5 24 15.4 22.9"
        stroke="white"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PhoneStatusBar({ theme }: { theme: FinanceBentoTheme }) {
  const textClass =
    theme === "light"
      ? "text-zinc-800"
      : theme === "dark"
        ? "text-zinc-300"
        : "text-foreground";
  const borderClass =
    theme === "light"
      ? "border-zinc-700"
      : theme === "dark"
        ? "border-zinc-400"
        : "border-foreground";
  const fillClass =
    theme === "light"
      ? "bg-zinc-800"
      : theme === "dark"
        ? "bg-zinc-300"
        : "bg-foreground";

  return (
    <div
      className={cn(
        "flex items-center justify-between px-3.5 pt-2.5 pb-1 text-xs font-semibold select-none",
        textClass
      )}
    >
      <span className="tabular-nums tracking-tight">9:41</span>
      <div className="flex items-center gap-1.5">
        <Wifi className="h-3 w-3" aria-hidden="true" />
        <div
          className={cn(
            "flex h-2.5 w-4 items-center rounded-sm border p-0.5",
            borderClass
          )}
        >
          <div className={cn("h-full w-2.5 rounded-xs", fillClass)} />
        </div>
      </div>
    </div>
  );
}

export const FinanceBentoFeatures = React.forwardRef<
  HTMLElement,
  FinanceBentoFeaturesProps
>(
  (
    {
      brandName = "Veltro",
      badgeText = "Features",
      showBadge = true,
      interactive = true,
      theme = "auto",
      className,
      ...props
    },
    ref
  ) => {
    const baseId = useId().replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();

    const [hoveredCard, setHoveredCard] = useState<number | null>(null);
    const [selectedStat, setSelectedStat] = useState<"saving" | "expenses">(
      "saving"
    );
    const [wealthModeIdx, setWealthModeIdx] = useState(0);
    const [activeTxId, setActiveTxId] = useState<string | null>(null);
    const [activeBarIdx, setActiveBarIdx] = useState<number | null>(null);

    const isForcedLight = theme === "light";
    const isForcedDark = theme === "dark";
    const motionEnabled = !prefersReducedMotion;

    const surfaceBg = isForcedLight
      ? "bg-zinc-100 text-zinc-950"
      : isForcedDark
        ? "bg-zinc-950 text-zinc-50"
        : "bg-muted text-foreground";

    const cardSurface = isForcedLight
      ? "bg-white border-zinc-200 text-zinc-950 shadow-sm"
      : isForcedDark
        ? "bg-zinc-900 border-zinc-800 text-zinc-50 shadow-sm"
        : "bg-card border-border text-card-foreground shadow-sm";

    const floatingSurface = isForcedLight
      ? "bg-white border-zinc-200 text-zinc-950 shadow-md"
      : isForcedDark
        ? "bg-zinc-800 border-zinc-700 text-zinc-50 shadow-md"
        : "bg-popover border-border text-popover-foreground shadow-md";

    const mutedText = isForcedLight
      ? "text-zinc-500"
      : isForcedDark
        ? "text-zinc-400"
        : "text-muted-foreground";

    const phoneFrameClass = isForcedLight
      ? "bg-zinc-50 border-zinc-900"
      : isForcedDark
        ? "bg-zinc-950 border-zinc-600"
        : "bg-muted border-foreground";

    const phoneNotchClass = isForcedLight
      ? "bg-zinc-900"
      : isForcedDark
        ? "bg-zinc-600"
        : "bg-foreground";

    const phoneFadeClass = isForcedLight
      ? "from-transparent via-white to-white"
      : isForcedDark
        ? "from-transparent via-zinc-900 to-zinc-900"
        : "from-transparent via-card to-card";

    const badgeSurface = isForcedLight
      ? "bg-white border-zinc-200 text-zinc-800 shadow-xs"
      : isForcedDark
        ? "bg-zinc-900 border-zinc-800 text-zinc-200 shadow-xs"
        : "bg-card border-border text-foreground shadow-xs";

    const appIconSurface = isForcedLight
      ? "bg-zinc-900 text-white"
      : isForcedDark
        ? "bg-zinc-100 text-zinc-950"
        : "bg-foreground text-background";

    const skeletonBarClass = isForcedLight
      ? "bg-zinc-200"
      : isForcedDark
        ? "bg-zinc-700"
        : "bg-muted";

    const displayedExpenseTotal =
      activeBarIdx !== null
        ? EXPENSE_BARS[activeBarIdx].value.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        : "52,900.00";

    const displayedExpenseLabel =
      activeBarIdx !== null
        ? `Expenses · ${EXPENSE_BARS[activeBarIdx].label}`
        : "Expenses";

    const getEntranceProps = (index: number) =>
      motionEnabled
        ? {
            initial: { opacity: 0, y: 14 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.2 },
            transition: {
              duration: 0.38,
              delay: Math.min(index * 0.06, 0.24),
              ease: [0.22, 1, 0.36, 1] as const,
            },
          }
        : {};

    return (
      <section
        ref={ref}
        aria-labelledby={`${baseId}-heading`}
        className={cn(
          "w-full rounded-3xl px-4 py-10 sm:px-8 sm:py-12",
          surfaceBg,
          className
        )}
        {...props}
      >
        <div className="mx-auto w-full max-w-6xl">
          {/* Header */}
          <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
            {showBadge && (
              <span
                className={cn(
                  "mb-3 inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-medium tracking-tight",
                  badgeSurface
                )}
              >
                {badgeText}
              </span>
            )}
            <h2
              id={`${baseId}-heading`}
              className="text-2xl font-semibold tracking-tight sm:text-3xl md:text-4xl"
            >
              Why managing with {brandName}?
            </h2>
          </div>

          {/* 3-over-2 Bento Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
            {/* CARD 1: Smart Finance Control */}
            <motion.article
              {...getEntranceProps(0)}
              onMouseEnter={() => interactive && setHoveredCard(1)}
              onMouseLeave={() => interactive && setHoveredCard(null)}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-6 md:col-span-2",
                cardSurface
              )}
            >
              <div className="relative mb-6 flex h-48 w-full items-end justify-center pt-4">
                {/* Phone Shell */}
                <div
                  className={cn(
                    "relative h-36 w-28 overflow-hidden rounded-t-3xl border-2 border-b-0",
                    phoneFrameClass
                  )}
                >
                  <div
                    className={cn(
                      "mx-auto mt-2 h-1.5 w-10 rounded-full",
                      phoneNotchClass
                    )}
                  />
                  <div className="mt-8 flex items-center justify-center">
                    <motion.div
                      animate={
                        motionEnabled && interactive && hoveredCard === 1
                          ? { scale: 1.06 }
                          : { scale: 1 }
                      }
                      transition={SPRING_TRANSITION}
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg",
                        appIconSurface
                      )}
                    >
                      <BrandMonogram className="h-7 w-7" />
                    </motion.div>
                  </div>
                  <div
                    className={cn(
                      "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t",
                      phoneFadeClass
                    )}
                  />
                </div>

                {/* Floating Saving Card (Left) */}
                <div className="absolute top-2 left-1 sm:left-2">
                  <motion.button
                    type="button"
                    disabled={!interactive}
                    onClick={() => interactive && setSelectedStat("saving")}
                    aria-pressed={selectedStat === "saving"}
                    animate={
                      motionEnabled && interactive && hoveredCard === 1
                        ? { x: -4, y: -4, rotate: -10 }
                        : { x: 0, y: 0, rotate: -7 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "w-32 rounded-xl border p-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      floatingSurface,
                      interactive ? "cursor-pointer" : "cursor-default",
                      interactive &&
                        selectedStat === "saving" &&
                        "ring-1 ring-emerald-500"
                    )}
                  >
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <ArrowDownLeft className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium">Saving</span>
                    </div>
                    <p className="text-sm font-bold tabular-nums tracking-tight">
                      $2,650
                    </p>
                    <p className={cn("mt-0.5 text-xs leading-tight", mutedText)}>
                      of $10,000 goal
                    </p>
                  </motion.button>
                </div>

                {/* Floating Expenses Card (Right) */}
                <div className="absolute top-8 right-1 sm:right-2">
                  <motion.button
                    type="button"
                    disabled={!interactive}
                    onClick={() => interactive && setSelectedStat("expenses")}
                    aria-pressed={selectedStat === "expenses"}
                    animate={
                      motionEnabled && interactive && hoveredCard === 1
                        ? { x: 4, y: -3, rotate: 9 }
                        : { x: 0, y: 0, rotate: 6 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "w-32 rounded-xl border p-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      floatingSurface,
                      interactive ? "cursor-pointer" : "cursor-default",
                      interactive &&
                        selectedStat === "expenses" &&
                        "ring-1 ring-violet-500"
                    )}
                  >
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-100 text-violet-600">
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium">Expenses</span>
                    </div>
                    <p className="text-sm font-bold tabular-nums tracking-tight">
                      $650
                    </p>
                    <p className={cn("mt-0.5 text-xs leading-tight", mutedText)}>
                      of $6,000 limit
                    </p>
                  </motion.button>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold leading-snug tracking-tight">
                  Take control of your finances smartly
                </h3>
                <p className={cn("mt-2 text-sm leading-relaxed", mutedText)}>
                  Track your income, set spending limits, and stay in control of
                  your monthly expenses.
                </p>
              </div>
            </motion.article>

            {/* CARD 2: Full Picture of Wealth */}
            <motion.article
              {...getEntranceProps(1)}
              onMouseEnter={() => interactive && setHoveredCard(2)}
              onMouseLeave={() => interactive && setHoveredCard(null)}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-6 md:col-span-2",
                cardSurface
              )}
            >
              <div className="relative mb-6 flex h-48 w-full items-end justify-center pt-4">
                {/* Phone Shell */}
                <div
                  className={cn(
                    "relative h-28 w-44 overflow-hidden rounded-t-3xl border-2 border-b-0",
                    phoneFrameClass
                  )}
                >
                  <PhoneStatusBar theme={theme} />
                  <div className="mt-7 flex flex-col items-center justify-center gap-1">
                    <button
                      type="button"
                      disabled={!interactive}
                      onClick={() =>
                        interactive &&
                        setWealthModeIdx(
                          (prev) => (prev + 1) % WEALTH_MODES.length
                        )
                      }
                      aria-label={`Cycle wealth view: currently ${WEALTH_MODES[wealthModeIdx]}`}
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-full border shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        floatingSurface,
                        interactive ? "cursor-pointer" : "cursor-default"
                      )}
                    >
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {interactive && wealthModeIdx > 0 && (
                      <span className={cn("text-xs font-medium", mutedText)}>
                        {WEALTH_MODES[wealthModeIdx]}
                      </span>
                    )}
                  </div>
                  <div
                    className={cn(
                      "pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t",
                      phoneFadeClass
                    )}
                  />
                </div>

                {/* Central Wealth Bag Tile */}
                <div className="absolute top-6 left-1/2 -translate-x-1/2">
                  <motion.div
                    animate={
                      motionEnabled && interactive && hoveredCard === 2
                        ? { y: -4, scale: 1.04 }
                        : { y: 0, scale: 1 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "flex h-20 w-20 items-center justify-center rounded-2xl border shadow-lg",
                      floatingSurface
                    )}
                  >
                    <MoneyBagMark
                      className={cn(
                        "h-11 w-11",
                        isForcedDark ? "text-zinc-500" : "text-zinc-400"
                      )}
                    />
                  </motion.div>
                </div>

                {/* Orbiting Asset Pills */}
                <div className="absolute top-5 left-4">
                  <motion.div
                    animate={
                      motionEnabled && interactive && hoveredCard === 2
                        ? { x: -4, y: -3 }
                        : { x: 0, y: 0 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-blue-600 shadow-sm",
                      interactive &&
                        wealthModeIdx === 1 &&
                        "ring-2 ring-blue-500"
                    )}
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                  </motion.div>
                </div>

                <div className="absolute bottom-5 left-7">
                  <motion.div
                    animate={
                      motionEnabled && interactive && hoveredCard === 2
                        ? { x: -3, y: 2 }
                        : { x: 0, y: 0 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border border-fuchsia-200 bg-fuchsia-50 text-fuchsia-600 shadow-sm",
                      interactive &&
                        wealthModeIdx === 2 &&
                        "ring-2 ring-fuchsia-500"
                    )}
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </motion.div>
                </div>

                <div className="absolute right-4 bottom-10">
                  <motion.div
                    animate={
                      motionEnabled && interactive && hoveredCard === 2
                        ? { x: 4, y: -2 }
                        : { x: 0, y: 0 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 shadow-sm",
                      interactive &&
                        wealthModeIdx === 3 &&
                        "ring-2 ring-emerald-500"
                    )}
                  >
                    <Banknote className="h-4 w-4" aria-hidden="true" />
                  </motion.div>
                </div>

                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute top-3 right-8 text-lg font-semibold opacity-35 select-none",
                    mutedText
                  )}
                >
                  $
                </span>
              </div>

              <div>
                <h3 className="text-lg font-semibold leading-snug tracking-tight">
                  See the full picture of your wealth
                </h3>
                <p className={cn("mt-2 text-sm leading-relaxed", mutedText)}>
                  Monitor all your investments in one place, from stocks to
                  crypto.
                </p>
              </div>
            </motion.article>

            {/* CARD 3: Achieve Savings Goals Faster */}
            <motion.article
              {...getEntranceProps(2)}
              onMouseEnter={() => interactive && setHoveredCard(3)}
              onMouseLeave={() => interactive && setHoveredCard(null)}
              className={cn(
                "group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-6 md:col-span-2",
                cardSurface
              )}
            >
              <div className="mb-6 flex h-48 w-full flex-col justify-center gap-2.5">
                {TRANSACTIONS.map((tx, idx) => {
                  const isActive = activeTxId === tx.id;
                  const iconToneClass =
                    tx.tone === "violet"
                      ? "bg-violet-100 text-violet-600"
                      : tx.tone === "sky"
                        ? "bg-sky-100 text-sky-600"
                        : "bg-rose-100 text-rose-600";

                  return (
                    <motion.button
                      key={tx.id}
                      type="button"
                      disabled={!interactive}
                      onClick={() =>
                        interactive &&
                        setActiveTxId((prev) => (prev === tx.id ? null : tx.id))
                      }
                      aria-pressed={isActive}
                      animate={
                        motionEnabled && interactive && hoveredCard === 3
                          ? {
                              rotate: 0,
                              x: 0,
                              y: idx === 0 ? -2 : idx === 2 ? 2 : 0,
                            }
                          : { rotate: tx.tilt, x: 0, y: 0 }
                      }
                      transition={SPRING_TRANSITION}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        floatingSurface,
                        tx.offsetClass,
                        interactive ? "cursor-pointer" : "cursor-default",
                        isActive && "ring-1 ring-ring"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                            iconToneClass
                          )}
                        >
                          {tx.tone === "violet" ? (
                            <ArrowDownLeft
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : tx.tone === "sky" ? (
                            <ShoppingBag
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Car className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {tx.title}
                          </p>
                          <p className={cn("truncate text-xs", mutedText)}>
                            {tx.date}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold tabular-nums">
                        {tx.amount}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div>
                <h3 className="text-lg font-semibold leading-snug tracking-tight">
                  Achieve your savings goals faster
                </h3>
                <p className={cn("mt-2 text-sm leading-relaxed", mutedText)}>
                  Set clear savings goals, visualize your journey, and stay
                  motivated with milestones.
                </p>
              </div>
            </motion.article>

            {/* CARD 4: Stay Ahead of Tax Season */}
            <motion.article
              {...getEntranceProps(3)}
              onMouseEnter={() => interactive && setHoveredCard(4)}
              onMouseLeave={() => interactive && setHoveredCard(null)}
              className={cn(
                "group relative grid grid-cols-1 items-end gap-6 overflow-hidden rounded-2xl border p-6 sm:grid-cols-12 md:col-span-3",
                cardSurface
              )}
            >
              <div className="flex flex-col justify-center sm:col-span-6 sm:py-4">
                <h3 className="text-lg font-semibold leading-snug tracking-tight sm:text-xl">
                  Stay ahead of tax season accurately
                </h3>
                <p className={cn("mt-2.5 text-sm leading-relaxed", mutedText)}>
                  Estimate taxes based on income, deductions, and work type.
                </p>
              </div>

              <div className="relative flex h-44 items-end justify-end sm:col-span-6 sm:-mb-6">
                {/* Phone Shell */}
                <div
                  className={cn(
                    "relative h-40 w-36 overflow-hidden rounded-t-3xl border-2 border-b-0",
                    phoneFrameClass
                  )}
                >
                  <PhoneStatusBar theme={theme} />
                  <div className="mt-12 px-3">
                    <div className="flex items-center justify-between text-xs opacity-60">
                      <span className="font-medium">Billing</span>
                      <span className="text-blue-500">See all</span>
                    </div>
                  </div>
                  <div
                    className={cn(
                      "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t",
                      phoneFadeClass
                    )}
                  />
                </div>

                {/* Floating TAX Document Sheet */}
                <div className="absolute bottom-5 left-2 sm:left-0">
                  <motion.div
                    animate={
                      motionEnabled && interactive && hoveredCard === 4
                        ? { y: -6, x: -2 }
                        : { y: 0, x: 0 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "relative w-32 rounded-xl border p-3.5 shadow-lg",
                      floatingSurface
                    )}
                  >
                    <p className="mb-3 text-xs font-bold tracking-wider uppercase">
                      TAX
                    </p>
                    <div className="space-y-2">
                      {[1, 2, 3, 4, 5].map((row) => (
                        <div key={row} className="grid grid-cols-3 gap-1.5">
                          <div
                            className={cn(
                              "col-span-2 h-1.5 rounded-full",
                              skeletonBarClass
                            )}
                          />
                          <div
                            className={cn(
                              "col-span-1 h-1.5 rounded-full",
                              skeletonBarClass
                            )}
                          />
                        </div>
                      ))}
                    </div>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-2 block text-right text-sm font-semibold opacity-35 select-none",
                        mutedText
                      )}
                    >
                      $
                    </span>
                  </motion.div>
                </div>
              </div>
            </motion.article>

            {/* CARD 5: Understand Spending Habits */}
            <motion.article
              {...getEntranceProps(4)}
              onMouseEnter={() => interactive && setHoveredCard(5)}
              onMouseLeave={() => {
                if (interactive) {
                  setHoveredCard(null);
                  setActiveBarIdx(null);
                }
              }}
              className={cn(
                "group relative grid grid-cols-1 items-end gap-6 overflow-hidden rounded-2xl border p-6 sm:grid-cols-12 md:col-span-3",
                cardSurface
              )}
            >
              <div className="flex flex-col justify-center sm:col-span-6 sm:py-4">
                <h3 className="text-lg font-semibold leading-snug tracking-tight sm:text-xl">
                  Understand your spending habits clearly
                </h3>
                <p className={cn("mt-2.5 text-sm leading-relaxed", mutedText)}>
                  Analyze where your money goes each month, and discover trends.
                </p>
              </div>

              <div className="relative flex h-44 items-end justify-end sm:col-span-6 sm:-mb-6">
                {/* Phone Shell */}
                <div
                  className={cn(
                    "relative h-40 w-36 overflow-hidden rounded-t-3xl border-2 border-b-0",
                    phoneFrameClass
                  )}
                >
                  <PhoneStatusBar theme={theme} />
                  <div className="mt-12 px-3">
                    <div className="flex items-center justify-between text-xs opacity-60">
                      <span className="font-medium">Billing</span>
                      <span className="text-blue-500">See all</span>
                    </div>
                  </div>
                  <div
                    className={cn(
                      "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t",
                      phoneFadeClass
                    )}
                  />
                </div>

                {/* Floating Expenses Bar Chart Card */}
                <div className="absolute bottom-5 left-2 sm:left-0">
                  <motion.div
                    animate={
                      motionEnabled && interactive && hoveredCard === 5
                        ? { y: -6 }
                        : { y: 0 }
                    }
                    transition={SPRING_TRANSITION}
                    className={cn(
                      "w-40 rounded-xl border p-3.5 shadow-lg",
                      floatingSurface
                    )}
                  >
                    <p className={cn("text-xs font-medium", mutedText)}>
                      {displayedExpenseLabel}
                    </p>
                    <p className="mt-0.5 text-base font-bold tabular-nums tracking-tight">
                      <span className={cn("mr-1 font-medium", mutedText)}>
                        $
                      </span>
                      {displayedExpenseTotal}
                    </p>

                    <div
                      role="group"
                      aria-label="Monthly expense trend"
                      className="mt-3 flex h-16 items-end justify-between gap-1"
                    >
                      {EXPENSE_BARS.map((bar, idx) => {
                        const isHighlighted = activeBarIdx === idx;
                        return (
                          <button
                            key={bar.label}
                            type="button"
                            disabled={!interactive}
                            onMouseEnter={() =>
                              interactive && setActiveBarIdx(idx)
                            }
                            onFocus={() => interactive && setActiveBarIdx(idx)}
                            onBlur={() => interactive && setActiveBarIdx(null)}
                            aria-label={`${bar.label}: $${bar.value.toLocaleString("en-US")}`}
                            className={cn(
                              "flex h-full flex-1 items-end rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                              interactive ? "cursor-pointer" : "cursor-default"
                            )}
                          >
                            <span
                              style={{ height: `${bar.heightPct}%` }}
                              className={cn(
                                "w-full rounded-full transition-transform duration-150",
                                isHighlighted
                                  ? "scale-y-105 bg-blue-600"
                                  : activeBarIdx !== null
                                    ? "bg-blue-300"
                                    : "bg-blue-500"
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.article>
          </div>
        </div>
      </section>
    );
  }
);

FinanceBentoFeatures.displayName = "FinanceBentoFeatures";

export { FinanceBentoFeatures as component, FinanceBentoFeatures as Component };
export default FinanceBentoFeatures;