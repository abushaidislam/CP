"use client";

import React, { useState, useId, useMemo, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Info, MoreHorizontal, Copy, Check, RotateCcw, Eye, EyeOff } from "lucide-react";

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export type SalesTrendTimeframe = "weekly" | "monthly" | "yearly";
export type SalesTrendTheme = "auto" | "light" | "dark";

export interface SalesTrendPoint {
  id: string;
  label: string;
  groupLabel: string;
  newUser: number; // in thousands (e.g. 20 => 20k)
  existingUser: number; // in thousands (e.g. 18 => 18k)
}

export interface SalesTrendDataset {
  totalRevenue: string;
  maxScale: number; // e.g. 60 => 60k
  groups: string[];
  defaultActiveIndex: number;
  points: SalesTrendPoint[];
}

export interface SalesTrendMatrixProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title?: string;
  infoDescription?: string;
  timeframe?: SalesTrendTimeframe;
  defaultTimeframe?: SalesTrendTimeframe;
  onTimeframeChange?: (timeframe: SalesTrendTimeframe) => void;
  theme?: SalesTrendTheme;
  showTooltip?: boolean;
  animated?: boolean;
  datasets?: Partial<Record<SalesTrendTimeframe, SalesTrendDataset>>;
}

const ROWS = 24;

const DEFAULT_DATASETS: Record<SalesTrendTimeframe, SalesTrendDataset> = {
  weekly: {
    totalRevenue: "$4,860",
    maxScale: 60,
    groups: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
    defaultActiveIndex: 14,
    points: [
      { id: "w-0", label: "Mon · 06:00", groupLabel: "MON", existingUser: 5, newUser: 8 },
      { id: "w-1", label: "Mon · 12:00", groupLabel: "MON", existingUser: 10, newUser: 14 },
      { id: "w-2", label: "Mon · 18:00", groupLabel: "MON", existingUser: 15, newUser: 18 },
      { id: "w-3", label: "Mon · 22:00", groupLabel: "MON", existingUser: 8, newUser: 10 },
      { id: "w-4", label: "Tue · 06:00", groupLabel: "TUE", existingUser: 6, newUser: 9 },
      { id: "w-5", label: "Tue · 12:00", groupLabel: "TUE", existingUser: 13, newUser: 19 },
      { id: "w-6", label: "Tue · 18:00", groupLabel: "TUE", existingUser: 18, newUser: 22 },
      { id: "w-7", label: "Tue · 22:00", groupLabel: "TUE", existingUser: 10, newUser: 12 },
      { id: "w-8", label: "Wed · 06:00", groupLabel: "WED", existingUser: 7, newUser: 11 },
      { id: "w-9", label: "Wed · 12:00", groupLabel: "WED", existingUser: 14, newUser: 16 },
      { id: "w-10", label: "Wed · 18:00", groupLabel: "WED", existingUser: 20, newUser: 24 },
      { id: "w-11", label: "Wed · 22:00", groupLabel: "WED", existingUser: 11, newUser: 13 },
      { id: "w-12", label: "Thu · 06:00", groupLabel: "THU", existingUser: 8, newUser: 12 },
      { id: "w-13", label: "Thu · 12:00", groupLabel: "THU", existingUser: 15, newUser: 21 },
      { id: "w-14", label: "Thu · 18:00", groupLabel: "THU", existingUser: 22, newUser: 28 },
      { id: "w-15", label: "Thu · 22:00", groupLabel: "THU", existingUser: 13, newUser: 15 },
      { id: "w-16", label: "Fri · 06:00", groupLabel: "FRI", existingUser: 9, newUser: 14 },
      { id: "w-17", label: "Fri · 12:00", groupLabel: "FRI", existingUser: 17, newUser: 23 },
      { id: "w-18", label: "Fri · 18:00", groupLabel: "FRI", existingUser: 24, newUser: 26 },
      { id: "w-19", label: "Fri · 22:00", groupLabel: "FRI", existingUser: 14, newUser: 17 },
      { id: "w-20", label: "Sat · 06:00", groupLabel: "SAT", existingUser: 6, newUser: 10 },
      { id: "w-21", label: "Sat · 12:00", groupLabel: "SAT", existingUser: 12, newUser: 18 },
      { id: "w-22", label: "Sat · 18:00", groupLabel: "SAT", existingUser: 16, newUser: 20 },
      { id: "w-23", label: "Sat · 22:00", groupLabel: "SAT", existingUser: 9, newUser: 11 },
      { id: "w-24", label: "Sun · 06:00", groupLabel: "SUN", existingUser: 5, newUser: 8 },
      { id: "w-25", label: "Sun · 12:00", groupLabel: "SUN", existingUser: 11, newUser: 15 },
      { id: "w-26", label: "Sun · 18:00", groupLabel: "SUN", existingUser: 14, newUser: 19 },
      { id: "w-27", label: "Sun · 22:00", groupLabel: "SUN", existingUser: 7, newUser: 10 },
    ],
  },
  monthly: {
    totalRevenue: "$20,320",
    maxScale: 60,
    groups: [
      "JAN",
      "FEB",
      "MAR",
      "APR",
      "MAY",
      "JUN",
      "JUL",
      "AUG",
      "SEP",
      "OCT",
      "NOV",
      "DEC",
    ],
    defaultActiveIndex: 22,
    points: [
      // JAN
      { id: "m-0", label: "Jan 2025 · W1", groupLabel: "JAN", existingUser: 3, newUser: 5 },
      { id: "m-1", label: "Jan 2025 · W2", groupLabel: "JAN", existingUser: 6, newUser: 9 },
      { id: "m-2", label: "Jan 2025 · W3", groupLabel: "JAN", existingUser: 8, newUser: 11 },
      { id: "m-3", label: "Jan 2025 · W4", groupLabel: "JAN", existingUser: 12, newUser: 14 },
      // FEB
      { id: "m-4", label: "Feb 2025 · W1", groupLabel: "FEB", existingUser: 18, newUser: 10 },
      { id: "m-5", label: "Feb 2025 · W2", groupLabel: "FEB", existingUser: 13, newUser: 12 },
      { id: "m-6", label: "Feb 2025 · W3", groupLabel: "FEB", existingUser: 15, newUser: 16 },
      { id: "m-7", label: "Feb 2025 · W4", groupLabel: "FEB", existingUser: 8, newUser: 28 },
      // MAR
      { id: "m-8", label: "Mar 2025 · W1", groupLabel: "MAR", existingUser: 4, newUser: 26 },
      { id: "m-9", label: "Mar 2025 · W2", groupLabel: "MAR", existingUser: 13, newUser: 11 },
      { id: "m-10", label: "Mar 2025 · W3", groupLabel: "MAR", existingUser: 8, newUser: 10 },
      { id: "m-11", label: "Mar 2025 · W4", groupLabel: "MAR", existingUser: 10, newUser: 12 },
      // APR
      { id: "m-12", label: "Apr 2025 · W1", groupLabel: "APR", existingUser: 15, newUser: 10 },
      { id: "m-13", label: "Apr 2025 · W2", groupLabel: "APR", existingUser: 10, newUser: 8 },
      { id: "m-14", label: "Apr 2025 · W3", groupLabel: "APR", existingUser: 7, newUser: 6 },
      { id: "m-15", label: "Apr 2025 · W4", groupLabel: "APR", existingUser: 3, newUser: 16 },
      // MAY
      { id: "m-16", label: "May 2025 · W1", groupLabel: "MAY", existingUser: 20, newUser: 16 },
      { id: "m-17", label: "May 2025 · W2", groupLabel: "MAY", existingUser: 13, newUser: 35 },
      { id: "m-18", label: "May 2025 · W3", groupLabel: "MAY", existingUser: 8, newUser: 16 },
      { id: "m-19", label: "May 2025 · W4", groupLabel: "MAY", existingUser: 5, newUser: 11 },
      // JUN
      { id: "m-20", label: "Jun 2025 · W1", groupLabel: "JUN", existingUser: 3, newUser: 12 },
      { id: "m-21", label: "Jun 2025 · W2", groupLabel: "JUN", existingUser: 8, newUser: 18 },
      { id: "m-22", label: "Jun 2025", groupLabel: "JUN", existingUser: 18, newUser: 20 },
      { id: "m-23", label: "Jun 2025 · W4", groupLabel: "JUN", existingUser: 10, newUser: 16 },
      // JUL
      { id: "m-24", label: "Jul 2025 · W1", groupLabel: "JUL", existingUser: 7, newUser: 13 },
      { id: "m-25", label: "Jul 2025 · W2", groupLabel: "JUL", existingUser: 4, newUser: 14 },
      { id: "m-26", label: "Jul 2025 · W3", groupLabel: "JUL", existingUser: 20, newUser: 16 },
      { id: "m-27", label: "Jul 2025 · W4", groupLabel: "JUL", existingUser: 13, newUser: 14 },
      // AUG
      { id: "m-28", label: "Aug 2025 · W1", groupLabel: "AUG", existingUser: 6, newUser: 12 },
      { id: "m-29", label: "Aug 2025 · W2", groupLabel: "AUG", existingUser: 6, newUser: 10 },
      { id: "m-30", label: "Aug 2025 · W3", groupLabel: "AUG", existingUser: 3, newUser: 10 },
      { id: "m-31", label: "Aug 2025 · W4", groupLabel: "AUG", existingUser: 8, newUser: 12 },
      // SEP
      { id: "m-32", label: "Sep 2025 · W1", groupLabel: "SEP", existingUser: 10, newUser: 16 },
      { id: "m-33", label: "Sep 2025 · W2", groupLabel: "SEP", existingUser: 18, newUser: 16 },
      { id: "m-34", label: "Sep 2025 · W3", groupLabel: "SEP", existingUser: 8, newUser: 14 },
      { id: "m-35", label: "Sep 2025 · W4", groupLabel: "SEP", existingUser: 8, newUser: 12 },
      // OCT
      { id: "m-36", label: "Oct 2025 · W1", groupLabel: "OCT", existingUser: 5, newUser: 13 },
      { id: "m-37", label: "Oct 2025 · W2", groupLabel: "OCT", existingUser: 3, newUser: 14 },
      { id: "m-38", label: "Oct 2025 · W3", groupLabel: "OCT", existingUser: 20, newUser: 16 },
      { id: "m-39", label: "Oct 2025 · W4", groupLabel: "OCT", existingUser: 8, newUser: 13 },
      // NOV
      { id: "m-40", label: "Nov 2025 · W1", groupLabel: "NOV", existingUser: 10, newUser: 12 },
      { id: "m-41", label: "Nov 2025 · W2", groupLabel: "NOV", existingUser: 13, newUser: 18 },
      { id: "m-42", label: "Nov 2025 · W3", groupLabel: "NOV", existingUser: 8, newUser: 24 },
      { id: "m-43", label: "Nov 2025 · W4", groupLabel: "NOV", existingUser: 5, newUser: 26 },
      // DEC
      { id: "m-44", label: "Dec 2025 · W1", groupLabel: "DEC", existingUser: 6, newUser: 12 },
      { id: "m-45", label: "Dec 2025 · W2", groupLabel: "DEC", existingUser: 10, newUser: 16 },
      { id: "m-46", label: "Dec 2025 · W3", groupLabel: "DEC", existingUser: 15, newUser: 13 },
      { id: "m-47", label: "Dec 2025 · W4", groupLabel: "DEC", existingUser: 8, newUser: 12 },
    ],
  },
  yearly: {
    totalRevenue: "$248,940",
    maxScale: 60,
    groups: ["2020", "2021", "2022", "2023", "2024", "2025"],
    defaultActiveIndex: 28,
    points: [
      // 2020
      { id: "y-0", label: "2020 · Q1", groupLabel: "2020", existingUser: 4, newUser: 7 },
      { id: "y-1", label: "2020 · Q2", groupLabel: "2020", existingUser: 6, newUser: 9 },
      { id: "y-2", label: "2020 · Q3", groupLabel: "2020", existingUser: 8, newUser: 11 },
      { id: "y-3", label: "2020 · Q4", groupLabel: "2020", existingUser: 10, newUser: 13 },
      { id: "y-4", label: "2020 · Peak", groupLabel: "2020", existingUser: 12, newUser: 14 },
      { id: "y-5", label: "2020 · Close", groupLabel: "2020", existingUser: 9, newUser: 10 },
      // 2021
      { id: "y-6", label: "2021 · Q1", groupLabel: "2021", existingUser: 8, newUser: 12 },
      { id: "y-7", label: "2021 · Q2", groupLabel: "2021", existingUser: 11, newUser: 15 },
      { id: "y-8", label: "2021 · Q3", groupLabel: "2021", existingUser: 14, newUser: 17 },
      { id: "y-9", label: "2021 · Q4", groupLabel: "2021", existingUser: 16, newUser: 18 },
      { id: "y-10", label: "2021 · Peak", groupLabel: "2021", existingUser: 13, newUser: 15 },
      { id: "y-11", label: "2021 · Close", groupLabel: "2021", existingUser: 10, newUser: 12 },
      // 2022
      { id: "y-12", label: "2022 · Q1", groupLabel: "2022", existingUser: 12, newUser: 14 },
      { id: "y-13", label: "2022 · Q2", groupLabel: "2022", existingUser: 15, newUser: 18 },
      { id: "y-14", label: "2022 · Q3", groupLabel: "2022", existingUser: 18, newUser: 20 },
      { id: "y-15", label: "2022 · Q4", groupLabel: "2022", existingUser: 14, newUser: 16 },
      { id: "y-16", label: "2022 · Peak", groupLabel: "2022", existingUser: 19, newUser: 22 },
      { id: "y-17", label: "2022 · Close", groupLabel: "2022", existingUser: 15, newUser: 17 },
      // 2023
      { id: "y-18", label: "2023 · Q1", groupLabel: "2023", existingUser: 14, newUser: 16 },
      { id: "y-19", label: "2023 · Q2", groupLabel: "2023", existingUser: 18, newUser: 21 },
      { id: "y-20", label: "2023 · Q3", groupLabel: "2023", existingUser: 22, newUser: 24 },
      { id: "y-21", label: "2023 · Q4", groupLabel: "2023", existingUser: 17, newUser: 19 },
      { id: "y-22", label: "2023 · Peak", groupLabel: "2023", existingUser: 24, newUser: 22 },
      { id: "y-23", label: "2023 · Close", groupLabel: "2023", existingUser: 16, newUser: 18 },
      // 2024
      { id: "y-24", label: "2024 · Q1", groupLabel: "2024", existingUser: 18, newUser: 19 },
      { id: "y-25", label: "2024 · Q2", groupLabel: "2024", existingUser: 21, newUser: 24 },
      { id: "y-26", label: "2024 · Q3", groupLabel: "2024", existingUser: 26, newUser: 25 },
      { id: "y-27", label: "2024 · Q4", groupLabel: "2024", existingUser: 20, newUser: 22 },
      { id: "y-28", label: "2024 · Peak", groupLabel: "2024", existingUser: 28, newUser: 26 },
      { id: "y-29", label: "2024 · Close", groupLabel: "2024", existingUser: 22, newUser: 20 },
      // 2025
      { id: "y-30", label: "2025 · Q1", groupLabel: "2025", existingUser: 20, newUser: 22 },
      { id: "y-31", label: "2025 · Q2", groupLabel: "2025", existingUser: 24, newUser: 27 },
      { id: "y-32", label: "2025 · Q3", groupLabel: "2025", existingUser: 29, newUser: 26 },
      { id: "y-33", label: "2025 · Q4", groupLabel: "2025", existingUser: 23, newUser: 24 },
      { id: "y-34", label: "2025 · Peak", groupLabel: "2025", existingUser: 30, newUser: 25 },
      { id: "y-35", label: "2025 · Close", groupLabel: "2025", existingUser: 24, newUser: 21 },
    ],
  },
};

const TIMEFRAMES: { id: SalesTrendTimeframe; label: string }[] = [
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "yearly", label: "Yearly" },
];

const Y_TICKS = [60, 50, 40, 30, 20, 10, 0];

export const SalesTrendMatrix = React.forwardRef<HTMLDivElement, SalesTrendMatrixProps>(
  (
    {
      title = "SALES TREND",
      infoDescription = "Stacked pixel-matrix breakdown of revenue from New vs. Existing customers across the selected timeframe.",
      timeframe: controlledTimeframe,
      defaultTimeframe = "monthly",
      onTimeframeChange,
      theme = "auto",
      showTooltip = true,
      animated = true,
      datasets,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();
    const shouldAnimate = animated && !prefersReducedMotion;

    const [internalTimeframe, setInternalTimeframe] =
      useState<SalesTrendTimeframe>(defaultTimeframe);
    const activeTimeframe = controlledTimeframe ?? internalTimeframe;

    const dataset = useMemo(() => {
      return datasets?.[activeTimeframe] ?? DEFAULT_DATASETS[activeTimeframe];
    }, [datasets, activeTimeframe]);

    const [activeIndex, setActiveIndex] = useState<number>(dataset.defaultActiveIndex);
    const [showNewUser, setShowNewUser] = useState(true);
    const [showExistingUser, setShowExistingUser] = useState(true);
    const [infoOpen, setInfoOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      setActiveIndex(dataset.defaultActiveIndex);
    }, [activeTimeframe, dataset.defaultActiveIndex]);

    useEffect(() => {
      if (!menuOpen) return;
      const handleOutside = (event: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
          setMenuOpen(false);
        }
      };
      document.addEventListener("mousedown", handleOutside);
      return () => document.removeEventListener("mousedown", handleOutside);
    }, [menuOpen]);

    const handleTimeframeSelect = useCallback(
      (next: SalesTrendTimeframe) => {
        if (controlledTimeframe === undefined) {
          setInternalTimeframe(next);
        }
        onTimeframeChange?.(next);
      },
      [controlledTimeframe, onTimeframeChange]
    );

    const clampedIndex = Math.min(
      Math.max(activeIndex, 0),
      Math.max(dataset.points.length - 1, 0)
    );
    const activePoint = dataset.points[clampedIndex];

    const handleCopySummary = useCallback(() => {
      if (!activePoint) return;
      const text = `${title} (${activeTimeframe}) — Total Revenue: ${dataset.totalRevenue} | ${activePoint.label}: New User ${activePoint.newUser}k, Existing User ${activePoint.existingUser}k`;
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setMenuOpen(false);
      }, 1100);
    }, [activePoint, activeTimeframe, dataset.totalRevenue, title]);

    const handleReset = useCallback(() => {
      setShowNewUser(true);
      setShowExistingUser(true);
      setActiveIndex(dataset.defaultActiveIndex);
      setMenuOpen(false);
    }, [dataset.defaultActiveIndex]);

    const handleMatrixKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        const total = dataset.points.length;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          setActiveIndex((prev) => (prev + 1) % total);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setActiveIndex((prev) => (prev - 1 + total) % total);
        } else if (e.key === "Home") {
          e.preventDefault();
          setActiveIndex(0);
        } else if (e.key === "End") {
          e.preventDefault();
          setActiveIndex(total - 1);
        }
      },
      [dataset.points.length]
    );

    // Theme class resolution: "auto" uses Tailwind dark: classes for seamless Studio toggle compatibility
    const isLight = theme === "light";
    const isDark = theme === "dark";

    const cardSurface = isDark
      ? "bg-zinc-950 border-zinc-800 text-zinc-100"
      : isLight
      ? "bg-white border-zinc-200/90 text-zinc-900"
      : "bg-white dark:bg-zinc-950 border-zinc-200/90 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100";

    const headerStrip = isDark
      ? "bg-zinc-900/90 border-zinc-800"
      : isLight
      ? "bg-[#f3f2f0] border-zinc-200/80"
      : "bg-[#f3f2f0] dark:bg-zinc-900/90 border-zinc-200/80 dark:border-zinc-800";

    const mutedText = isDark
      ? "text-zinc-400"
      : isLight
      ? "text-zinc-500"
      : "text-zinc-500 dark:text-zinc-400";

    const subtleText = isDark
      ? "text-zinc-500"
      : isLight
      ? "text-zinc-400"
      : "text-zinc-400 dark:text-zinc-500";

    const strongText = isDark
      ? "text-zinc-50"
      : isLight
      ? "text-zinc-900"
      : "text-zinc-900 dark:text-zinc-50";

    const segmentedTrack = isDark
      ? "bg-zinc-900 border-zinc-800"
      : isLight
      ? "bg-[#f3f2f0] border-zinc-200/70"
      : "bg-[#f3f2f0] dark:bg-zinc-900 border-zinc-200/70 dark:border-zinc-800";

    const segmentedPill = isDark
      ? "bg-zinc-800 text-zinc-50 shadow-sm"
      : isLight
      ? "bg-white text-zinc-900 shadow-sm"
      : "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-sm";

    const emptyCellBg = isDark
      ? "bg-zinc-900/80"
      : isLight
      ? "bg-[#f4f4f4]"
      : "bg-[#f4f4f4] dark:bg-zinc-900/80";

    const newUserCellBg = isDark
      ? "bg-zinc-600/85"
      : isLight
      ? "bg-[#e1e1e1]"
      : "bg-[#e1e1e1] dark:bg-zinc-600/85";

    const newUserCellActiveBg = isDark
      ? "bg-zinc-500"
      : isLight
      ? "bg-[#cecece]"
      : "bg-[#cecece] dark:bg-zinc-500";

    const existingUserCellBg = isDark
      ? "bg-zinc-100"
      : isLight
      ? "bg-[#191919]"
      : "bg-[#191919] dark:bg-zinc-100";

    const tooltipSurface = isDark
      ? "bg-zinc-900 border-zinc-800 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
      : isLight
      ? "bg-white border-zinc-200/90 shadow-[0_10px_28px_rgba(0,0,0,0.08)]"
      : "bg-white dark:bg-zinc-900 border-zinc-200/90 dark:border-zinc-800 shadow-[0_10px_28px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)]";

    const tooltipHeaderBg = isDark
      ? "bg-zinc-800/80 text-zinc-300"
      : isLight
      ? "bg-[#f4f4f3] text-zinc-600"
      : "bg-[#f4f4f3] dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300";

    const markerDotClass = isDark
      ? "bg-zinc-100 ring-zinc-950"
      : isLight
      ? "bg-[#191919] ring-white"
      : "bg-[#191919] dark:bg-zinc-100 ring-white dark:ring-zinc-950";

    const iconBtnClass = isDark
      ? "bg-zinc-800/70 border-zinc-700/80 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
      : isLight
      ? "bg-zinc-200/50 border-zinc-300/60 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/80"
      : "bg-zinc-200/50 dark:bg-zinc-800/70 border-zinc-300/60 dark:border-zinc-700/80 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-200/80 dark:hover:bg-zinc-800";

    // Active point geometry for crosshair & marker
    const colCount = dataset.points.length;
    const activePercentX = ((clampedIndex + 0.5) / colCount) * 100;
    const flipTooltipLeft = activePercentX > 62;

    const activeExistingVal = showExistingUser ? activePoint?.existingUser ?? 0 : 0;
    const activeNewVal = showNewUser ? activePoint?.newUser ?? 0 : 0;
    const activeTotalVal = Math.min(activeExistingVal + activeNewVal, dataset.maxScale);
    const activeTopPercent = Math.max(
      4,
      Math.min(92, (1 - activeTotalVal / dataset.maxScale) * 100)
    );

    const rowIndices = useMemo(
      () => Array.from({ length: ROWS }, (_, idx) => ROWS - 1 - idx),
      []
    );

    return (
      <div
        ref={ref}
        className={cn(
          "w-full max-w-[860px] rounded-2xl border overflow-hidden select-none transition-colors duration-200 font-sans",
          cardSurface,
          className
        )}
        {...rest}
      >
        {/* Card Header Strip */}
        <div
          className={cn(
            "relative flex items-center justify-between px-5 py-3 border-b",
            headerStrip
          )}
        >
          <div className="flex items-center gap-2">
            <h2
              id={`${uid}-title`}
              className={cn(
                "text-[12px] sm:text-[13px] font-mono font-medium tracking-[0.07em] uppercase",
                mutedText
              )}
            >
              {title}
            </h2>
            <div className="relative">
              <button
                type="button"
                aria-label="Chart information"
                aria-expanded={infoOpen}
                onMouseEnter={() => setInfoOpen(true)}
                onMouseLeave={() => setInfoOpen(false)}
                onFocus={() => setInfoOpen(true)}
                onBlur={() => setInfoOpen(false)}
                onClick={() => setInfoOpen((prev) => !prev)}
                className={cn(
                  "flex items-center justify-center w-4 h-4 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400",
                  subtleText,
                  "hover:text-zinc-700 dark:hover:text-zinc-200"
                )}
              >
                <Info className="w-3.5 h-3.5" />
              </button>

              <AnimatePresence>
                {infoOpen && (
                  <motion.div
                    role="tooltip"
                    initial={shouldAnimate ? { opacity: 0, y: 4 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldAnimate ? { opacity: 0, y: 4 } : { opacity: 0 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className={cn(
                      "absolute left-0 top-6 z-30 w-64 rounded-xl border px-3 py-2 text-[12px] leading-relaxed",
                      tooltipSurface,
                      mutedText
                    )}
                  >
                    {infoDescription}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Action Menu Button */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Chart options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className={cn(
                "flex items-center justify-center w-7 h-7 rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400",
                iconBtnClass
              )}
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu"
                  initial={shouldAnimate ? { opacity: 0, scale: 0.96, y: -4 } : false}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={shouldAnimate ? { opacity: 0, scale: 0.96, y: -4 } : { opacity: 0 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className={cn(
                    "absolute right-0 top-9 z-30 w-48 rounded-xl border p-1.5 text-[12px]",
                    tooltipSurface
                  )}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleCopySummary}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                      strongText,
                      "hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                    )}
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 opacity-70" />
                    )}
                    <span>{copied ? "Copied summary" : "Copy active summary"}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setShowNewUser((prev) => !prev)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                      strongText,
                      "hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                    )}
                  >
                    {showNewUser ? (
                      <EyeOff className="w-3.5 h-3.5 opacity-70" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 opacity-70" />
                    )}
                    <span>{showNewUser ? "Hide New User" : "Show New User"}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleReset}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                      strongText,
                      "hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                    )}
                  >
                    <RotateCcw className="w-3.5 h-3.5 opacity-70" />
                    <span>Reset view</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Main Card Body */}
        <div className="px-4 py-5 sm:px-6 sm:py-6">
          {/* Top Metrics, Legend & Timeframe Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            {/* Total Revenue */}
            <div className="flex items-baseline gap-2">
              <span className={cn("text-[13px] font-medium", mutedText)}>
                Total Revenue :
              </span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={dataset.totalRevenue}
                  initial={shouldAnimate ? { opacity: 0, y: 4 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldAnimate ? { opacity: 0, y: -4 } : { opacity: 0 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className={cn(
                    "text-[22px] sm:text-[24px] font-mono font-bold tracking-tight tabular-nums",
                    strongText
                  )}
                >
                  {dataset.totalRevenue}
                </motion.span>
              </AnimatePresence>
            </div>

            {/* Interactive Series Legend */}
            <div className="flex items-center gap-4 sm:gap-5">
              <button
                type="button"
                aria-pressed={showNewUser}
                onClick={() => setShowNewUser((prev) => !prev)}
                className={cn(
                  "flex items-center gap-1.5 text-[11px] font-mono tracking-[0.06em] uppercase transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded px-1 py-0.5",
                  mutedText,
                  !showNewUser && "opacity-40 line-through"
                )}
              >
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0",
                    isDark ? "bg-zinc-500" : isLight ? "bg-zinc-300" : "bg-zinc-300 dark:bg-zinc-500"
                  )}
                />
                <span>NEW USER</span>
              </button>

              <button
                type="button"
                aria-pressed={showExistingUser}
                onClick={() => setShowExistingUser((prev) => !prev)}
                className={cn(
                  "flex items-center gap-1.5 text-[11px] font-mono tracking-[0.06em] uppercase transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded px-1 py-0.5",
                  strongText,
                  !showExistingUser && "opacity-40 line-through"
                )}
              >
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0",
                    isDark ? "bg-zinc-100" : isLight ? "bg-zinc-900" : "bg-zinc-900 dark:bg-zinc-100"
                  )}
                />
                <span>EXISTING USER</span>
              </button>
            </div>

            {/* Segmented Timeframe Control */}
            <div
              role="tablist"
              aria-label="Sales trend timeframe"
              className={cn(
                "inline-flex items-center rounded-full border p-1",
                segmentedTrack
              )}
            >
              {TIMEFRAMES.map((item) => {
                const isActive = activeTimeframe === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleTimeframeSelect(item.id)}
                    className={cn(
                      "relative px-3.5 py-1.5 text-[12px] font-medium rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400",
                      isActive ? strongText : mutedText
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`${uid}-timeframe-pill`}
                        transition={
                          shouldAnimate
                            ? { type: "spring", stiffness: 460, damping: 34 }
                            : { duration: 0 }
                        }
                        className={cn(
                          "absolute inset-0 rounded-full",
                          segmentedPill
                        )}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chart Area: Y-Axis + Pixel Matrix */}
          <div className="flex items-stretch gap-3 sm:gap-4">
            {/* Y-Axis with delicate horizontal tick + dot */}
            <div
              aria-hidden="true"
              className="flex flex-col justify-between py-0.5 shrink-0 w-10 sm:w-12"
            >
              {Y_TICKS.map((tick) => (
                <div
                  key={tick}
                  className="flex items-center justify-end gap-1.5"
                >
                  <span className={cn("text-[11px] tabular-nums leading-none", subtleText)}>
                    {tick}k
                  </span>
                  <span className="flex items-center">
                    <span
                      className={cn(
                        "block w-2.5 sm:w-3 h-px",
                        isDark
                          ? "bg-zinc-800"
                          : isLight
                          ? "bg-zinc-200"
                          : "bg-zinc-200 dark:bg-zinc-800"
                      )}
                    />
                    <span
                      className={cn(
                        "block w-[3px] h-[3px] rounded-full",
                        isDark
                          ? "bg-zinc-700"
                          : isLight
                          ? "bg-zinc-300"
                          : "bg-zinc-300 dark:bg-zinc-700"
                      )}
                    />
                  </span>
                </div>
              ))}
            </div>

            {/* Interactive Pixel Matrix Plot */}
            <div
              role="listbox"
              aria-labelledby={`${uid}-title`}
              aria-activedescendant={activePoint ? `${uid}-col-${activePoint.id}` : undefined}
              tabIndex={0}
              onKeyDown={handleMatrixKeyDown}
              className="relative flex-1 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded-md"
            >
              {/* Columns Grid */}
              <div
                className="grid w-full gap-[2px]"
                style={{
                  gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
                }}
              >
                {dataset.points.map((point, colIdx) => {
                  const isActive = colIdx === clampedIndex;
                  const existingRows = showExistingUser
                    ? Math.round((point.existingUser / dataset.maxScale) * ROWS)
                    : 0;
                  const newRows = showNewUser
                    ? Math.round((point.newUser / dataset.maxScale) * ROWS)
                    : 0;
                  const totalFilledRows = Math.min(ROWS, existingRows + newRows);

                  return (
                    <div
                      key={point.id}
                      id={`${uid}-col-${point.id}`}
                      role="option"
                      aria-selected={isActive}
                      aria-label={`${point.label}: New User ${point.newUser}k, Existing User ${point.existingUser}k`}
                      onMouseEnter={() => setActiveIndex(colIdx)}
                      onClick={() => setActiveIndex(colIdx)}
                      className="flex flex-col gap-[2px] cursor-pointer"
                    >
                      {rowIndices.map((rowFromBottom) => {
                        const isExisting = rowFromBottom < existingRows;
                        const isNew =
                          !isExisting && rowFromBottom < totalFilledRows;

                        const cellColor = isExisting
                          ? existingUserCellBg
                          : isNew
                          ? isActive
                            ? newUserCellActiveBg
                            : newUserCellBg
                          : emptyCellBg;

                        return (
                          <span
                            key={rowFromBottom}
                            className={cn(
                              "block w-full aspect-square rounded-[2px] transition-colors",
                              shouldAnimate ? "duration-200" : "duration-0",
                              cellColor
                            )}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Active Vertical Dashed Crosshair & Marker */}
              {activePoint && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 z-10"
                  style={{
                    left: `${activePercentX}%`,
                    transition: shouldAnimate
                      ? "left 180ms cubic-bezier(0.22, 1, 0.36, 1)"
                      : "none",
                  }}
                >
                  {/* Dashed vertical line */}
                  <div
                    className={cn(
                      "h-full w-px -translate-x-1/2 border-l border-dashed",
                      isDark
                        ? "border-zinc-500/75"
                        : isLight
                        ? "border-zinc-400/80"
                        : "border-zinc-400/80 dark:border-zinc-500/75"
                    )}
                  />

                  {/* Active Data Point Node */}
                  <div
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{
                      top: `${activeTopPercent}%`,
                      transition: shouldAnimate
                        ? "top 200ms cubic-bezier(0.22, 1, 0.36, 1)"
                        : "none",
                    }}
                  >
                    <span
                      className={cn(
                        "block w-2.5 h-2.5 rounded-full ring-[3px] shadow-sm",
                        markerDotClass
                      )}
                    />
                  </div>

                  {/* Floating Breakdown Tooltip */}
                  {showTooltip && (
                    <div
                      className={cn(
                        "absolute z-20 -translate-y-1/2",
                        flipTooltipLeft ? "right-3.5" : "left-3.5"
                      )}
                      style={{
                        top: `${Math.min(Math.max(activeTopPercent + 10, 22), 76)}%`,
                        transition: shouldAnimate
                          ? "top 200ms cubic-bezier(0.22, 1, 0.36, 1)"
                          : "none",
                      }}
                    >
                      <motion.div
                        key={activePoint.id}
                        initial={shouldAnimate ? { opacity: 0.75, scale: 0.98 } : false}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.14, ease: "easeOut" }}
                        className={cn(
                          "w-[164px] sm:w-[178px] rounded-xl border overflow-hidden",
                          tooltipSurface
                        )}
                      >
                        <div className="p-1.5 pb-0">
                          <div
                            className={cn(
                              "rounded-lg px-2.5 py-1.5 text-[12px] sm:text-[13px] font-medium truncate",
                              tooltipHeaderBg
                            )}
                          >
                            {activePoint.label}
                          </div>
                        </div>

                        <div className="px-3.5 py-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[12px]">
                            <span className={cn("flex items-center gap-1.5", subtleText)}>
                              <span
                                className={cn(
                                  "w-1.5 h-1.5 rounded-full shrink-0",
                                  isDark
                                    ? "bg-zinc-500"
                                    : isLight
                                    ? "bg-zinc-300"
                                    : "bg-zinc-300 dark:bg-zinc-500"
                                )}
                              />
                              <span>New User</span>
                            </span>
                            <span className={cn("font-semibold tabular-nums", strongText)}>
                              {activePoint.newUser}k
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[12px]">
                            <span className={cn("flex items-center gap-1.5", subtleText)}>
                              <span
                                className={cn(
                                  "w-1.5 h-1.5 rounded-full shrink-0",
                                  isDark
                                    ? "bg-zinc-100"
                                    : isLight
                                    ? "bg-zinc-900"
                                    : "bg-zinc-900 dark:bg-zinc-100"
                                )}
                              />
                              <span>Existing User</span>
                            </span>
                            <span className={cn("font-semibold tabular-nums", strongText)}>
                              {activePoint.existingUser}k
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* X-Axis Group Labels with Dot Separators */}
          <div className="mt-4 pl-[52px] sm:pl-[64px]">
            <div className="flex items-center justify-between gap-1 overflow-x-auto">
              {dataset.groups.map((group, idx) => {
                const isActiveGroup = activePoint?.groupLabel === group;
                return (
                  <React.Fragment key={group}>
                    <button
                      type="button"
                      onClick={() => {
                        const firstIdx = dataset.points.findIndex(
                          (p) => p.groupLabel === group
                        );
                        if (firstIdx >= 0) setActiveIndex(firstIdx);
                      }}
                      className={cn(
                        "text-[9px] sm:text-[11px] font-mono tracking-wider uppercase transition-colors px-0.5 py-0.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 shrink-0",
                        isActiveGroup
                          ? cn("font-semibold", strongText)
                          : cn("font-normal hover:text-zinc-700 dark:hover:text-zinc-300", subtleText)
                      )}
                    >
                      {group}
                    </button>
                    {idx < dataset.groups.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "w-[3px] h-[3px] rounded-full shrink-0",
                          isDark
                            ? "bg-zinc-700"
                            : isLight
                            ? "bg-zinc-300"
                            : "bg-zinc-300 dark:bg-zinc-700"
                        )}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }
);

SalesTrendMatrix.displayName = "SalesTrendMatrix";

export { SalesTrendMatrix as component, SalesTrendMatrix as Component };
export default SalesTrendMatrix;