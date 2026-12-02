"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  HandCoins,
  Landmark,
  ReceiptText,
  SlidersVertical,
  X,
} from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type BillWorkflowTheme = "auto" | "light" | "dark";

export interface BillWorkflowFeature {
  id: string;
  title: string;
  description: string;
  visualType: "bills" | "approvals" | "payments";
}

export interface BillWorkflowMetric {
  id: string;
  value: number;
  suffix?: string;
  label: string;
}

export interface BillWorkflowShowcaseProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  heading?: string;
  subheading?: string;
  features?: BillWorkflowFeature[];
  metrics?: BillWorkflowMetric[];
  activeIndex?: number;
  initialActiveIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  accentColor?: string;
  showMetrics?: boolean;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  theme?: BillWorkflowTheme;
}

const DEFAULT_FEATURES: BillWorkflowFeature[] = [
  {
    id: "manage-bills",
    title: "Easily add and manage business bills in one place",
    description:
      "Capture invoices automatically, track due dates, and monitor payment status from a single ledger.",
    visualType: "bills",
  },
  {
    id: "approvals-controls",
    title: "Set approvals and controls",
    description:
      "Easily set up custom approval workflows to increase control and minimize any potential overspend or fraud.",
    visualType: "approvals",
  },
  {
    id: "vendor-payments",
    title: "Pay how you (and your vendors) want",
    description:
      "Settle domestic or global invoices by corporate card or direct bank transfer with automatic reconciliation.",
    visualType: "payments",
  },
];

const DEFAULT_METRICS: BillWorkflowMetric[] = [
  { id: "effective", value: 50, suffix: "%", label: "Effective than before" },
  { id: "easier", value: 30, suffix: "%", label: "Easier to Use" },
  { id: "success", value: 28, suffix: "%", label: "Transactions Success" },
  { id: "solved", value: 70, suffix: "%", label: "Problem Solved" },
];

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function normalizeHex(hex: string | undefined, fallback = "#7C5CFC"): string {
  if (!hex || !HEX_COLOR_RE.test(hex.trim())) return fallback;
  const raw = hex.trim();
  if (raw.length === 4) {
    return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  }
  return raw;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function shiftHex(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r + amount)}${toHex(g + amount)}${toHex(b + amount)}`;
}

interface BillPreviewCardProps {
  isActive: boolean;
  accent: string;
  reducedMotion: boolean;
}

function BillsVisual({ isActive, accent, reducedMotion }: BillPreviewCardProps) {
  const [firstPaid, setFirstPaid] = useState(false);

  return (
    <div
      className="relative w-full h-[156px] select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Decorative subtle circles matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 bottom-[-18px] flex items-center gap-0.5"
      >
        {[0, 1, 2, 3].map((dot) => (
          <span
            key={dot}
            className={cn(
              "h-7 w-7 rounded-full",
              isActive
                ? "bg-white/15 border border-white/25"
                : "bg-[var(--bw-deco-fill)] border border-[var(--bw-deco-ring)]"
            )}
          />
        ))}
      </div>

      {/* Top Invoice Card */}
      <motion.button
        type="button"
        onClick={() => setFirstPaid((prev) => !prev)}
        aria-label={
          firstPaid
            ? "Invoice 127 marked as paid. Click to revert to pending."
            : "Invoice 127 pending. Click to mark as paid."
        }
        animate={
          reducedMotion
            ? undefined
            : { y: isActive ? -3 : 0, x: isActive ? -2 : 0 }
        }
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className={cn(
          "absolute top-1 left-[58px] right-[-26px] text-left rounded-[14px] p-3.5",
          "bg-[var(--bw-mini-surface)] border border-[var(--bw-mini-border)]",
          "shadow-[0_10px_28px_-12px_rgba(15,23,42,0.14)]",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 cursor-pointer"
        )}
        style={{ ["--tw-ring-color" as string]: accent }}
      >
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none",
              firstPaid
                ? "bg-emerald-200/90 text-emerald-900"
                : "bg-amber-200/90 text-amber-900"
            )}
          >
            {firstPaid ? "Success" : "Pending"}
          </span>
          <span className="text-[10px] font-medium tracking-wide text-[var(--bw-mini-muted)]">
            INV #127
          </span>
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-3 pr-5">
          <span className="truncate text-[14px] font-semibold tracking-[-0.015em] text-[var(--bw-mini-ink)]">
            Alex Noerdin
          </span>
          <span className="shrink-0 text-[14px] font-semibold tabular-nums text-[var(--bw-mini-ink)]">
            $ 1,850
          </span>
        </div>

        <div className="mt-1 text-[10px] font-medium text-[var(--bw-mini-muted)]">
          Feb 23, 2024
        </div>
      </motion.button>

      {/* Secondary Recessed Invoice Card */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : { y: isActive ? 2 : 0, opacity: isActive ? 0.92 : 0.82 }
        }
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className={cn(
          "pointer-events-none absolute top-[94px] left-[86px] right-[-26px] rounded-[13px] px-3 py-2.5",
          "bg-[var(--bw-mini-surface-soft)] border border-[var(--bw-mini-border)]",
          "shadow-[0_6px_18px_-10px_rgba(15,23,42,0.1)]"
        )}
      >
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-emerald-200/90 px-2 py-0.5 text-[9px] font-semibold leading-none text-emerald-900">
            Success
          </span>
          <span className="text-[9px] font-medium text-[var(--bw-mini-muted)]">
            INV #126
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2 pr-5">
          <span className="truncate text-[12px] font-medium text-[var(--bw-mini-ink)] opacity-85">
            Ricky Smith
          </span>
          <span className="shrink-0 text-[12px] font-semibold tabular-nums text-[var(--bw-mini-ink)] opacity-85">
            $ 2,430
          </span>
        </div>
      </motion.div>
    </div>
  );
}

function ApprovalsVisual({
  isActive,
  accent,
  reducedMotion,
}: BillPreviewCardProps) {
  const [decision, setDecision] = useState<"idle" | "approved" | "declined">(
    "idle"
  );
  const [approvalsEnabled, setApprovalsEnabled] = useState(true);

  return (
    <div
      className="relative w-full h-[156px] select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Subtle geometric circle lattice on left matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 top-[54px] grid grid-cols-2 gap-0.5"
      >
        {[0, 1, 2, 3, 4, 5].map((cell) => (
          <span
            key={cell}
            className={cn(
              "h-7 w-7 rounded-full border",
              isActive
                ? cell === 2
                  ? "bg-white/15 border-white/25"
                  : "border-white/20 bg-white/[0.04]"
                : "border-[var(--bw-deco-ring)] bg-[var(--bw-deco-fill)]"
            )}
          />
        ))}
      </div>

      {/* Main Approval Request Card */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : { y: isActive ? -2 : 0, scale: isActive ? 1 : 0.98 }
        }
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className={cn(
          "absolute top-0 left-[68px] right-[-26px] rounded-[14px] p-3.5 pr-6",
          "bg-[var(--bw-mini-surface)] border border-[var(--bw-mini-border)]",
          "shadow-[0_14px_32px_-12px_rgba(24,16,66,0.28)]"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold tracking-[-0.01em] text-[var(--bw-mini-ink)]">
            Request Approval
          </span>
          {decision !== "idle" && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
                decision === "approved"
                  ? "bg-emerald-200/90 text-emerald-900"
                  : "bg-rose-200/90 text-rose-900"
              )}
            >
              {decision === "approved" ? (
                <Check className="h-2.5 w-2.5" />
              ) : (
                <X className="h-2.5 w-2.5" />
              )}
              {decision === "approved" ? "Approved" : "Declined"}
            </span>
          )}
        </div>

        <p className="mt-1.5 text-[9.5px] leading-[1.35] text-[var(--bw-mini-muted)]">
          This invoice requires approval from someone before it can be paid.
        </p>

        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setDecision((d) => (d === "approved" ? "idle" : "approved"))
            }
            className={cn(
              "rounded-full px-3 py-1 text-[10px] font-semibold text-white cursor-pointer",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
              decision === "approved" ? "opacity-100" : "hover:opacity-90"
            )}
            style={{
              backgroundColor:
                decision === "approved" ? "#059669" : "#3E2E72",
              ["--tw-ring-color" as string]: accent,
            }}
          >
            {decision === "approved" ? "Approved" : "Approve"}
          </button>

          <button
            type="button"
            onClick={() =>
              setDecision((d) => (d === "declined" ? "idle" : "declined"))
            }
            className={cn(
              "rounded-full border px-3 py-1 text-[10px] font-semibold cursor-pointer",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
              decision === "declined"
                ? "border-rose-500 bg-rose-500/15 text-rose-600"
                : "border-[var(--bw-btn-outline-border)] text-[var(--bw-btn-outline-ink)] hover:bg-[var(--bw-btn-outline-hover)]"
            )}
            style={{ ["--tw-ring-color" as string]: accent }}
          >
            Decline
          </button>
        </div>
      </motion.div>

      {/* Enable Approvals Frosted Pill Bar */}
      <button
        type="button"
        role="switch"
        aria-checked={approvalsEnabled}
        onClick={() => setApprovalsEnabled((prev) => !prev)}
        className={cn(
          "absolute top-[112px] left-[86px] right-[-18px] flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-left cursor-pointer",
          "border focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
          isActive
            ? "bg-white/15 border-white/25 backdrop-blur-sm"
            : "bg-[var(--bw-mini-surface-soft)] border-[var(--bw-mini-border)]"
        )}
      >
        <span
          className={cn(
            "relative inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full p-0.5",
            isActive
              ? approvalsEnabled
                ? "bg-white/35"
                : "bg-black/20"
              : approvalsEnabled
              ? "bg-zinc-900/20"
              : "bg-zinc-400/30"
          )}
        >
          <motion.span
            layout={!reducedMotion}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className={cn(
              "h-3.5 w-3.5 rounded-full shadow-xs",
              isActive ? "bg-white" : "bg-[var(--bw-mini-ink)]",
              approvalsEnabled ? "ml-auto" : "mr-auto opacity-75"
            )}
          />
        </span>
        <span
          className={cn(
            "truncate text-[10.5px] font-medium",
            isActive ? "text-white/90" : "text-[var(--bw-mini-muted)]"
          )}
        >
          Enable Approvals
        </span>
      </button>
    </div>
  );
}

function PaymentsVisual({
  isActive,
  accent,
  reducedMotion,
}: BillPreviewCardProps) {
  const [method, setMethod] = useState<"card" | "bank">("bank");

  return (
    <div
      className="relative w-full h-[156px] select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Subtle ring row matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 bottom-[-18px] flex items-center gap-0.5"
      >
        {[0, 1, 2, 3].map((ring) => (
          <span
            key={ring}
            className={cn(
              "h-7 w-7 rounded-full border",
              isActive
                ? "border-white/25 bg-white/[0.06]"
                : "border-[var(--bw-deco-ring)] bg-transparent"
            )}
          />
        ))}
      </div>

      {/* Corporate Card Option */}
      <motion.button
        type="button"
        role="radio"
        aria-checked={method === "card"}
        onClick={() => setMethod("card")}
        animate={
          reducedMotion
            ? undefined
            : { y: isActive ? -3 : 0, x: isActive ? -2 : 0 }
        }
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className={cn(
          "absolute top-2 left-[52px] right-[-26px] flex items-center gap-3 rounded-[14px] px-3.5 py-3 text-left cursor-pointer",
          "bg-[var(--bw-mini-surface)] border border-[var(--bw-mini-border)]",
          "shadow-[0_10px_28px_-12px_rgba(15,23,42,0.14)]",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1"
        )}
        style={{ ["--tw-ring-color" as string]: accent }}
      >
        {/* Radio Circle */}
        <span
          className={cn(
            "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
            method === "card"
              ? "border-transparent"
              : "border-[var(--bw-mini-radio)]"
          )}
          style={
            method === "card"
              ? { borderColor: accent, backgroundColor: `${accent}18` }
              : undefined
          }
        >
          {method === "card" && (
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accent }}
            />
          )}
        </span>

        {/* Original Dual-Disc Card Emblem */}
        <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--bw-mini-chip)]">
          <svg
            width="28"
            height="18"
            viewBox="0 0 28 18"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="9" r="7" fill="#E11D48" />
            <circle cx="17.5" cy="9" r="7" fill="#F59E0B" fillOpacity="0.88" />
          </svg>
        </span>

        <span className="min-w-0 flex-1 pr-4">
          <span className="block truncate text-[13px] font-semibold tracking-[-0.01em] text-[var(--bw-mini-ink)]">
            Corporate Card
          </span>
          <span className="block truncate text-[10px] font-medium text-[var(--bw-mini-muted)]">
            Expires 12/28
          </span>
        </span>
      </motion.button>

      {/* Bank Transfer Option */}
      <motion.button
        type="button"
        role="radio"
        aria-checked={method === "bank"}
        onClick={() => setMethod("bank")}
        animate={
          reducedMotion
            ? undefined
            : { y: isActive ? 2 : 0, opacity: method === "bank" ? 0.98 : 0.8 }
        }
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className={cn(
          "absolute top-[86px] left-[76px] right-[-26px] flex items-center gap-2.5 rounded-[13px] px-3 py-2.5 text-left cursor-pointer",
          "bg-[var(--bw-mini-surface-soft)] border border-[var(--bw-mini-border)]",
          "shadow-[0_6px_18px_-10px_rgba(15,23,42,0.1)]",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1"
        )}
        style={{ ["--tw-ring-color" as string]: accent }}
      >
        <span
          className={cn(
            "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
            method === "bank"
              ? "border-transparent"
              : "border-[var(--bw-mini-radio)]"
          )}
          style={
            method === "bank"
              ? { borderColor: accent, backgroundColor: `${accent}18` }
              : undefined
          }
        >
          {method === "bank" && (
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: accent }}
            />
          )}
        </span>

        <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--bw-mini-chip)] text-[var(--bw-mini-muted)]">
          <Landmark className="h-4 w-4" strokeWidth={1.75} />
        </span>

        <span className="min-w-0 flex-1 pr-4">
          <span className="block truncate text-[12px] font-medium text-[var(--bw-mini-ink)]">
            Bank Transfer
          </span>
          <span className="block truncate text-[9.5px] text-[var(--bw-mini-muted)]">
            Jordan Lee · 242452
          </span>
        </span>
      </motion.button>
    </div>
  );
}

export const BillWorkflowShowcase = React.forwardRef<
  HTMLElement,
  BillWorkflowShowcaseProps
>(function BillWorkflowShowcase(
  {
    heading = "Manage, pay and reconcile\nall business bills",
    subheading,
    features = DEFAULT_FEATURES,
    metrics = DEFAULT_METRICS,
    activeIndex: controlledActiveIndex,
    initialActiveIndex = 1,
    onActiveIndexChange,
    accentColor = "#7C5CFC",
    showMetrics = true,
    autoPlay = false,
    autoPlayInterval = 4800,
    theme = "auto",
    className,
    style,
    ...props
  },
  ref
) {
  const rawId = useId();
  const scopeId = rawId.replace(/:/g, "");
  const prefersReducedMotion = useReducedMotion() ?? false;

  const safeFeatures = features.length > 0 ? features : DEFAULT_FEATURES;
  const clampIndex = (idx: number) =>
    ((Math.floor(idx) % safeFeatures.length) + safeFeatures.length) %
    safeFeatures.length;

  const [internalIndex, setInternalIndex] = useState<number>(() =>
    clampIndex(initialActiveIndex)
  );
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (controlledActiveIndex === undefined) {
      setInternalIndex(clampIndex(initialActiveIndex));
    }
  }, [initialActiveIndex, safeFeatures.length, controlledActiveIndex]);

  const currentIndex =
    controlledActiveIndex !== undefined
      ? clampIndex(controlledActiveIndex)
      : clampIndex(internalIndex);

  const setActive = (next: number) => {
    const clamped = clampIndex(next);
    if (controlledActiveIndex === undefined) {
      setInternalIndex(clamped);
    }
    onActiveIndexChange?.(clamped);
  };

  useEffect(() => {
    if (!autoPlay || isPaused || prefersReducedMotion || safeFeatures.length <= 1) {
      return;
    }
    const safeInterval = Math.max(1800, autoPlayInterval);
    const timer = window.setInterval(() => {
      setActive(currentIndex + 1);
    }, safeInterval);
    return () => window.clearInterval(timer);
  }, [
    autoPlay,
    autoPlayInterval,
    isPaused,
    prefersReducedMotion,
    currentIndex,
    safeFeatures.length,
  ]);

  const accent = useMemo(() => normalizeHex(accentColor), [accentColor]);
  const accentLight = useMemo(() => shiftHex(accent, 18), [accent]);
  const accentDark = useMemo(() => shiftHex(accent, -16), [accent]);
  const accentRgb = useMemo(() => hexToRgb(accent), [accent]);

  const themeClass =
    theme === "dark"
      ? "bw-theme-dark"
      : theme === "light"
      ? "bw-theme-light"
      : "bw-theme-auto";

  const renderFeatureIcon = (type: BillWorkflowFeature["visualType"]) => {
    switch (type) {
      case "bills":
        return <ReceiptText className="h-5 w-5" strokeWidth={1.9} />;
      case "approvals":
        return <SlidersVertical className="h-5 w-5" strokeWidth={1.9} />;
      case "payments":
        return <HandCoins className="h-5 w-5" strokeWidth={1.9} />;
    }
  };

  const renderFeatureVisual = (
    type: BillWorkflowFeature["visualType"],
    isActive: boolean
  ) => {
    switch (type) {
      case "bills":
        return (
          <BillsVisual
            isActive={isActive}
            accent={accent}
            reducedMotion={prefersReducedMotion}
          />
        );
      case "approvals":
        return (
          <ApprovalsVisual
            isActive={isActive}
            accent={accent}
            reducedMotion={prefersReducedMotion}
          />
        );
      case "payments":
        return (
          <PaymentsVisual
            isActive={isActive}
            accent={accent}
            reducedMotion={prefersReducedMotion}
          />
        );
    }
  };

  const headingLines = heading.split("\n");

  return (
    <section
      ref={ref}
      id={`bw-root-${scopeId}`}
      aria-labelledby={`bw-heading-${scopeId}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={cn(
        themeClass,
        "relative w-full max-w-[1040px] mx-auto rounded-[28px] p-6 sm:p-9 md:p-11",
        "bg-[var(--bw-surface)] text-[var(--bw-ink)] border border-[var(--bw-border)]",
        "shadow-[var(--bw-shadow)] font-sans antialiased",
        className
      )}
      style={style}
      {...props}
    >
      {/* Isolated theme variables so forced light/dark modes never bleed global OS/Studio dark classes */}
      <style>{`
        #bw-root-${scopeId}.bw-theme-light,
        #bw-root-${scopeId}.bw-theme-auto {
          --bw-surface: #FFFFFF;
          --bw-border: rgba(24, 24, 27, 0.06);
          --bw-shadow: 0 20px 50px -24px rgba(15, 23, 42, 0.12);
          --bw-ink: #111113;
          --bw-muted: #71717A;
          --bw-card-bg: #F6F6F7;
          --bw-card-border: rgba(24, 24, 27, 0.04);
          --bw-nav-bg: #F4F4F5;
          --bw-nav-hover: #E4E4E7;
          --bw-nav-ink: #18181B;
          --bw-icon-bg: #FFFFFF;
          --bw-mini-surface: #FFFFFF;
          --bw-mini-surface-soft: rgba(255, 255, 255, 0.84);
          --bw-mini-border: rgba(24, 24, 27, 0.06);
          --bw-mini-ink: #111113;
          --bw-mini-muted: #71717A;
          --bw-mini-chip: #F4F4F5;
          --bw-mini-radio: #D4D4D8;
          --bw-deco-fill: rgba(255, 255, 255, 0.85);
          --bw-deco-ring: rgba(255, 255, 255, 0.95);
          --bw-btn-outline-border: rgba(62, 46, 114, 0.35);
          --bw-btn-outline-ink: #3E2E72;
          --bw-btn-outline-hover: rgba(62, 46, 114, 0.06);
        }
        .dark #bw-root-${scopeId}.bw-theme-auto,
        #bw-root-${scopeId}.bw-theme-dark {
          --bw-surface: #09090B;
          --bw-border: rgba(255, 255, 255, 0.09);
          --bw-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.65);
          --bw-ink: #FAFAFA;
          --bw-muted: #A1A1AA;
          --bw-card-bg: #18181B;
          --bw-card-border: rgba(255, 255, 255, 0.07);
          --bw-nav-bg: #18181B;
          --bw-nav-hover: #27272A;
          --bw-nav-ink: #FAFAFA;
          --bw-icon-bg: #27272A;
          --bw-mini-surface: #27272A;
          --bw-mini-surface-soft: rgba(39, 39, 42, 0.82);
          --bw-mini-border: rgba(255, 255, 255, 0.09);
          --bw-mini-ink: #FAFAFA;
          --bw-mini-muted: #A1A1AA;
          --bw-mini-chip: #18181B;
          --bw-mini-radio: #52525B;
          --bw-deco-fill: rgba(255, 255, 255, 0.05);
          --bw-deco-ring: rgba(255, 255, 255, 0.08);
          --bw-btn-outline-border: rgba(255, 255, 255, 0.25);
          --bw-btn-outline-ink: #E4E4E7;
          --bw-btn-outline-hover: rgba(255, 255, 255, 0.08);
        }
      `}</style>

      {/* Header Row */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id={`bw-heading-${scopeId}`}
            className="text-[28px] sm:text-[34px] md:text-[38px] font-medium leading-[1.14] tracking-[-0.03em] text-[var(--bw-ink)]"
          >
            {headingLines.map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < headingLines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </h2>
          {subheading && (
            <p className="mt-2 max-w-xl text-sm text-[var(--bw-muted)]">
              {subheading}
            </p>
          )}
        </div>

        {/* Carousel Navigation Arrows */}
        <div
          className="flex items-center gap-2.5 self-start sm:self-center shrink-0"
          role="group"
          aria-label="Feature cards navigation"
        >
          <button
            type="button"
            onClick={() => setActive(currentIndex - 1)}
            aria-label="Previous feature"
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full cursor-pointer",
              "bg-[var(--bw-nav-bg)] text-[var(--bw-nav-ink)] hover:bg-[var(--bw-nav-hover)]",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            )}
            style={{ ["--tw-ring-color" as string]: accent }}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={() => setActive(currentIndex + 1)}
            aria-label="Next feature"
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full cursor-pointer",
              "bg-[var(--bw-nav-bg)] text-[var(--bw-nav-ink)] hover:bg-[var(--bw-nav-hover)]",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            )}
            style={{ ["--tw-ring-color" as string]: accent }}
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Three-Column Feature Cards */}
      <div
        className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3"
        role="tablist"
        aria-label="Bill management features"
      >
        {safeFeatures.map((feature, index) => {
          const isActive = index === currentIndex;

          return (
            <motion.div
              key={feature.id}
              role="tab"
              tabIndex={0}
              aria-selected={isActive}
              onClick={() => setActive(index)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActive(index);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setActive(index + 1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setActive(index - 1);
                }
              }}
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: isActive ? -2 : 0 }
              }
              transition={{ type: "spring", stiffness: 340, damping: 30 }}
              className={cn(
                "group relative flex min-h-[336px] flex-col justify-between overflow-hidden rounded-[20px] p-6 cursor-pointer",
                "border focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                isActive
                  ? "border-transparent text-white"
                  : "bg-[var(--bw-card-bg)] border-[var(--bw-card-border)] text-[var(--bw-ink)]"
              )}
              style={
                isActive
                  ? {
                      backgroundImage: `linear-gradient(180deg, ${accentLight} 0%, ${accent} 55%, ${accentDark} 100%)`,
                      boxShadow: `0 18px 40px -16px rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.55)`,
                      ["--tw-ring-color" as string]: accent,
                    }
                  : { ["--tw-ring-color" as string]: accent }
              }
            >
              {/* Top Icon Badge + Mini UI Preview */}
              <div className="relative z-10 w-full">
                {/* Floating circular icon badge */}
                <div
                  className={cn(
                    "absolute left-0 top-1 z-20 flex h-11 w-11 items-center justify-center rounded-full shadow-xs",
                    isActive ? "bg-white" : "bg-[var(--bw-icon-bg)]"
                  )}
                  style={{ color: accent }}
                >
                  {renderFeatureIcon(feature.visualType)}
                </div>

                {/* Interactive Mini UI */}
                {renderFeatureVisual(feature.visualType, isActive)}
              </div>

              {/* Bottom Title & Active Description */}
              <div className="relative z-10 mt-6">
                <h3
                  className={cn(
                    "text-[20px] font-medium leading-[1.24] tracking-[-0.02em]",
                    isActive ? "text-white" : "text-[var(--bw-ink)]"
                  )}
                >
                  {feature.title}
                </h3>

                <AnimatePresence initial={false}>
                  {isActive && (
                    <motion.p
                      key={`${feature.id}-desc`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, height: 0, marginTop: 0 }
                      }
                      animate={{ opacity: 1, height: "auto", marginTop: 10 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, height: 0, marginTop: 0 }
                      }
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden text-[12.5px] leading-[1.48] text-white/85"
                    >
                      {feature.description}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom 4-Column KPI Metrics Strip */}
      {showMetrics && metrics.length > 0 && (
        <div className="mt-10 grid grid-cols-2 gap-y-7 gap-x-6 sm:mt-11 md:grid-cols-4">
          {metrics.map((metric, idx) => (
            <motion.div
              key={metric.id}
              initial={
                prefersReducedMotion ? false : { opacity: 0, y: 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.32,
                delay: prefersReducedMotion ? 0 : idx * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col items-center text-center"
            >
              <div className="inline-flex items-center gap-1.5 text-[34px] sm:text-[40px] font-medium leading-none tracking-[-0.03em] tabular-nums text-[var(--bw-ink)]">
                <ArrowUp
                  className="h-7 w-7 sm:h-8 sm:w-8 shrink-0"
                  strokeWidth={2.1}
                  aria-hidden="true"
                />
                <span>
                  {metric.value}
                  {metric.suffix ?? "%"}
                </span>
              </div>
              <span className="mt-2.5 text-[12.5px] sm:text-[13px] font-normal text-[var(--bw-muted)]">
                {metric.label}
              </span>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
});

BillWorkflowShowcase.displayName = "BillWorkflowShowcase";

export {
  BillWorkflowShowcase as component,
  BillWorkflowShowcase as Component,
};
export default BillWorkflowShowcase;