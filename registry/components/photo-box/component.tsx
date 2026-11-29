"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

function cn(...classes: Array<string | undefined | null | false>) {
  return classes.filter(Boolean).join(" ");
}

export interface PhotoBoxPrint {
  id: string;
  caption: string;
  title: string;
  subtitle: string;
  /** Optional monospace specimen tag (e.g. "FIG. 01") */
  meta?: string;
  imageSrc?: string;
  artwork?: "sea" | "cat" | "torii";
}

export interface PhotoBoxProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Primary title displayed on the archival slipcase */
  title?: string;
  /** Secondary label displayed below the title */
  subtitle?: string;
  /** Top-left monospace archive identifier */
  archiveLabel?: string;
  /** Collection of archival prints stored inside the tray */
  prints?: PhotoBoxPrint[];
  /** Controlled open state of the tray */
  open?: boolean;
  /** Initial open state when uncontrolled */
  defaultOpen?: boolean;
  /** Callback fired when the tray opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Optional theme mode; defaults to "auto" to follow document light/dark mode */
  theme?: "auto" | "light" | "dark";
}

const DEFAULT_PRINTS: PhotoBoxPrint[] = [
  {
    id: "summer-sea",
    caption: "Horizon",
    title: "Summer ocean at dusk",
    subtitle: "Horizon study, 35mm silver print",
    meta: "FIG. 01",
    artwork: "sea",
  },
  {
    id: "cat-window",
    caption: "Window",
    title: "Cat by the window",
    subtitle: "Interior light study, natural grain",
    meta: "FIG. 02",
    artwork: "cat",
  },
  {
    id: "torii-journey",
    caption: "Gate",
    title: "Hilltop torii gate",
    subtitle: "Field notes, morning overcast",
    meta: "FIG. 03",
    artwork: "torii",
  },
];

function formatIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function PrintArtwork({
  print,
  uid,
}: {
  print: PhotoBoxPrint;
  uid: string;
}) {
  if (print.imageSrc) {
    return (
      <img
        src={print.imageSrc}
        alt={print.subtitle ? `${print.title} — ${print.subtitle}` : print.title}
        className="h-full w-full object-cover"
        draggable={false}
      />
    );
  }

  if (print.artwork === "sea") {
    const gradId = `${uid}-sea-sky`;
    return (
      <svg
        viewBox="0 0 160 160"
        className="h-full w-full select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D6CFC4" />
            <stop offset="60%" stopColor="#E9E3D9" />
            <stop offset="100%" stopColor="#F4EFE6" />
          </linearGradient>
        </defs>
        <rect width="160" height="100" fill={`url(#${gradId})`} />
        <circle cx="80" cy="96" r="21" fill="#D97B4A" opacity="0.92" />
        <path
          d="M106 38 Q111 33 116 37 Q121 33 126 38"
          fill="none"
          stroke="#27272A"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <rect y="100" width="160" height="60" fill="#1F2937" />
        <line
          x1="0"
          y1="100"
          x2="160"
          y2="100"
          stroke="#F4EFE6"
          strokeWidth="0.75"
          opacity="0.6"
        />
        <line
          x1="44"
          y1="112"
          x2="116"
          y2="112"
          stroke="#E5B98A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line
          x1="54"
          y1="121"
          x2="106"
          y2="121"
          stroke="#C9B090"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="64"
          y1="130"
          x2="96"
          y2="130"
          stroke="#94A3B8"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="72"
          y1="139"
          x2="88"
          y2="139"
          stroke="#64748B"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (print.artwork === "torii") {
    return (
      <svg
        viewBox="0 0 160 160"
        className="h-full w-full select-none"
        aria-hidden="true"
      >
        <rect width="160" height="160" fill="#E4E8EC" />
        <line
          x1="16"
          y1="32"
          x2="58"
          y2="32"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        <line
          x1="102"
          y1="40"
          x2="144"
          y2="40"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        <path d="M0 118 Q80 98 160 120 L160 160 L0 160 Z" fill="#3F4D44" />
        <path
          d="M36 58 Q80 64 124 58 L120 65 Q80 70 40 65 Z"
          fill="#B9382C"
        />
        <rect x="48" y="74" width="64" height="6" rx="1" fill="#B9382C" />
        <rect x="76" y="65" width="8" height="11" fill="#992B21" />
        <rect x="57" y="65" width="8" height="54" fill="#B9382C" />
        <rect x="95" y="65" width="8" height="54" fill="#B9382C" />
        <rect x="55" y="114" width="12" height="6" fill="#18181B" />
        <rect x="93" y="114" width="12" height="6" fill="#18181B" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 160 160"
      className="h-full w-full select-none"
      aria-hidden="true"
    >
      <rect width="160" height="160" fill="#E6E7E2" />
      <rect
        x="96"
        y="18"
        width="44"
        height="44"
        fill="#F8F9F7"
        stroke="#A1A1AA"
        strokeWidth="1.5"
      />
      <line
        x1="118"
        y1="18"
        x2="118"
        y2="62"
        stroke="#A1A1AA"
        strokeWidth="1.2"
      />
      <line
        x1="96"
        y1="40"
        x2="140"
        y2="40"
        stroke="#A1A1AA"
        strokeWidth="1.2"
      />
      <path
        d="M34 160 L34 104 L44 68 L63 85 Q80 82 97 85 L116 68 L126 104 L126 160 Z"
        fill="#27272A"
      />
      <ellipse cx="62" cy="111" rx="9.5" ry="6.5" fill="#D4A74A" />
      <ellipse cx="98" cy="111" rx="9.5" ry="6.5" fill="#D4A74A" />
      <rect x="60.7" y="105.5" width="2.6" height="11" rx="1.2" fill="#09090B" />
      <rect x="96.7" y="105.5" width="2.6" height="11" rx="1.2" fill="#09090B" />
      <polygon points="77,123 83,123 80,127.5" fill="#A1A1AA" />
      <line
        x1="24"
        y1="124"
        x2="46"
        y2="127"
        stroke="#D4D4D8"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <line
        x1="24"
        y1="132"
        x2="46"
        y2="131"
        stroke="#D4D4D8"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <line
        x1="136"
        y1="124"
        x2="114"
        y2="127"
        stroke="#D4D4D8"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <line
        x1="136"
        y1="132"
        x2="114"
        y2="131"
        stroke="#D4D4D8"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

const SPRING_TRAY = {
  type: "spring" as const,
  stiffness: 310,
  damping: 32,
  mass: 0.9,
};

const SPRING_CARD = {
  type: "spring" as const,
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

export const PhotoBox = React.forwardRef<HTMLDivElement, PhotoBoxProps>(
  (
    {
      title = "Photo Box",
      subtitle = "Contact Sheet",
      archiveLabel = "ARCHIVE · 01",
      prints = DEFAULT_PRINTS,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      theme = "auto",
      className,
      ...rest
    },
    ref
  ) => {
    const rawUid = useId();
    const uid = rawUid.replace(/:/g, "");
    const shouldReduceMotion = useReducedMotion();
    const isControlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(defaultOpen);
    const isOpen = isControlled ? controlledOpen : internalOpen;

    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
    const closeButtonRef = useRef<HTMLButtonElement | null>(null);

    const setOpen = useCallback(
      (next: boolean) => {
        if (!isControlled) {
          setInternalOpen(next);
        }
        onOpenChange?.(next);
        if (!next) {
          setHoveredId(null);
        }
      },
      [isControlled, onOpenChange]
    );

    const closeModal = useCallback(() => {
      setSelectedIndex(null);
      requestAnimationFrame(() => {
        lastTriggerRef.current?.focus();
      });
    }, []);

    useEffect(() => {
      if (!isControlled) {
        setInternalOpen(defaultOpen);
      }
    }, [defaultOpen, isControlled]);

    useEffect(() => {
      if (selectedIndex === null) return;
      closeButtonRef.current?.focus();
    }, [selectedIndex !== null]);

    useEffect(() => {
      if (selectedIndex === null || prints.length === 0) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeModal();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev === null ? null : (prev + 1) % prints.length
          );
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev === null ? null : (prev - 1 + prints.length) % prints.length
          );
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedIndex, prints.length, closeModal]);

    const printCount = prints.length;
    const activePrint =
      selectedIndex !== null ? prints[selectedIndex] ?? null : null;

    const instantTransition = { duration: 0.01 };
    const trayTransition = shouldReduceMotion ? instantTransition : SPRING_TRAY;
    const cardTransition = shouldReduceMotion ? instantTransition : SPRING_CARD;

    const getCardTransform = (idx: number, total: number, hovered: boolean) => {
      const center = (total - 1) / 2;
      const offset = idx - center;
      const baseRotate = offset * 5.2;
      const baseX = offset * 70;
      const baseY = Math.abs(offset) * 5;

      if (!isOpen) {
        return {
          x: offset * 24,
          y: 26,
          rotate: offset * 1.4,
          scale: 0.9,
          opacity: 0.85,
        };
      }

      if (hovered && !shouldReduceMotion) {
        return {
          x: baseX,
          y: -52,
          rotate: 0,
          scale: 1.06,
          opacity: 1,
        };
      }

      return {
        x: baseX,
        y: -16 + baseY,
        rotate: baseRotate,
        scale: 1,
        opacity: 1,
      };
    };

    const showPrev = () => {
      if (printCount === 0) return;
      setSelectedIndex((prev) =>
        prev === null ? null : (prev - 1 + printCount) % printCount
      );
    };

    const showNext = () => {
      if (printCount === 0) return;
      setSelectedIndex((prev) =>
        prev === null ? null : (prev + 1) % printCount
      );
    };

    return (
      <div
        ref={ref}
        className={cn(
          "relative flex w-full items-center justify-center py-12 font-sans text-zinc-950 select-none dark:text-zinc-50",
          theme === "dark" && "dark",
          className
        )}
        {...rest}
      >
        {/* Stage container */}
        <div
          className={cn(
            "relative flex h-[228px] w-[280px] items-center justify-center transition-transform duration-200 ease-out sm:w-[300px]",
            isOpen && "max-sm:scale-[0.74]"
          )}
        >
          {/* Inner Archival Tray (slides right when opened) */}
          <motion.div
            initial={false}
            animate={{
              x: isOpen ? 108 : 0,
            }}
            transition={trayTransition}
            className="relative h-[182px] w-[276px] sm:h-[188px] sm:w-[292px]"
          >
            {/* Right Pull Tab (high-contrast monochrome ink) */}
            <button
              type="button"
              onClick={() => setOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-label={isOpen ? `Close ${title}` : `Open ${title}`}
              className="absolute top-1/2 -right-3.5 z-10 flex h-12 w-3.5 -translate-y-1/2 cursor-pointer flex-col items-center justify-center gap-1 rounded-r-md border border-l-0 border-zinc-900 bg-zinc-950 text-zinc-50 transition-transform duration-200 ease-out hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-950 dark:focus-visible:outline-zinc-100"
            >
              <span
                className="h-4 w-px bg-current opacity-40"
                aria-hidden="true"
              />
            </button>

            {/* Tray Back Wall */}
            <div className="relative h-full w-full rounded-xl border border-zinc-200 bg-zinc-100 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
              {/* 8px dot-grid scaffolding inside tray */}
              <div
                className="pointer-events-none absolute inset-0 rounded-xl text-zinc-950 opacity-[0.12] dark:text-zinc-50 dark:opacity-[0.14]"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, currentColor 0.85px, transparent 0.85px)",
                  backgroundSize: "8px 8px",
                }}
                aria-hidden="true"
              />

              {/* Prints Container */}
              <div className="absolute inset-x-0 bottom-[66px] flex items-end justify-center">
                {prints.map((print, idx) => {
                  const isHovered = hoveredId === print.id;
                  const transform = getCardTransform(
                    idx,
                    printCount,
                    isHovered
                  );

                  return (
                    <motion.button
                      key={print.id}
                      type="button"
                      disabled={!isOpen}
                      tabIndex={isOpen ? 0 : -1}
                      aria-label={`View ${print.title}${print.subtitle ? ` — ${print.subtitle}` : ""}`}
                      onMouseEnter={() => isOpen && setHoveredId(print.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => isOpen && setHoveredId(print.id)}
                      onBlur={() => setHoveredId(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isOpen) {
                          setOpen(true);
                          return;
                        }
                        lastTriggerRef.current = e.currentTarget;
                        setSelectedIndex(idx);
                      }}
                      initial={false}
                      animate={transform}
                      transition={cardTransition}
                      style={{
                        zIndex: isHovered ? 45 : 15 + idx,
                      }}
                      className={cn(
                        "group absolute flex w-[92px] flex-col rounded-md border border-zinc-200 bg-white p-1.5 pb-2 text-left shadow-[0_4px_12px_rgba(0,0,0,0.08)] transition-[border-color,box-shadow] duration-200 ease-out hover:border-zinc-400 hover:shadow-[0_8px_20px_rgba(0,0,0,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-[0_4px_12px_rgba(0,0,0,0.5)] dark:hover:border-zinc-600 dark:focus-visible:outline-zinc-100 sm:w-[98px]",
                        isOpen ? "cursor-pointer" : "pointer-events-none"
                      )}
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-[3px] ring-1 ring-inset ring-zinc-950/10 dark:ring-white/10">
                        <div className="h-full w-full grayscale transition-[filter] duration-300 ease-out group-hover:grayscale-0 group-focus-visible:grayscale-0">
                          <PrintArtwork print={print} uid={`${uid}-${idx}`} />
                        </div>
                      </div>
                      <div className="mt-1.5 flex w-full items-center justify-between gap-1 px-0.5">
                        <span className="font-mono text-[8.5px] font-medium tracking-wider text-zinc-400 tabular-nums dark:text-zinc-500">
                          {formatIndex(idx)}
                        </span>
                        <span className="truncate font-mono text-[8.5px] font-medium tracking-wider text-zinc-700 uppercase dark:text-zinc-300">
                          {print.caption}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Front Pocket Lip with Semi-Circular Thumb Notch */}
              <div
                onClick={() => setOpen(!isOpen)}
                className="absolute inset-x-0 bottom-0 z-30 h-[84px] cursor-pointer overflow-hidden rounded-b-[11px]"
              >
                <svg
                  viewBox="0 0 292 84"
                  preserveAspectRatio="none"
                  className="h-full w-full"
                  aria-hidden="true"
                >
                  <path
                    d="M0 0 H122 A24 22 0 0 0 170 0 H292 V73 A11 11 0 0 1 281 84 H11 A11 11 0 0 1 0 73 Z"
                    className="fill-zinc-50 dark:fill-zinc-900"
                  />
                  <path
                    d="M0 0.5 H122 A24 22 0 0 0 170 0.5 H292"
                    className="fill-none stroke-zinc-200 dark:stroke-zinc-800"
                    strokeWidth="1"
                  />
                </svg>

                {/* Pocket CAD metadata footer */}
                <div className="pointer-events-none absolute inset-x-4 bottom-3.5 flex items-center justify-between border-t border-dashed border-zinc-200 pt-2 dark:border-zinc-800">
                  <span className="font-mono text-[10px]/4 font-medium tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                    Index
                  </span>
                  <span className="font-mono text-[10px]/4 font-medium tracking-wider text-zinc-500 uppercase tabular-nums dark:text-zinc-400">
                    {String(printCount).padStart(2, "0")}{" "}
                    {printCount === 1 ? "print" : "prints"}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Outer Monochrome Swiss Editorial Slipcase (slides left when opened) */}
          <motion.button
            type="button"
            onClick={() => setOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-label={
              isOpen
                ? `Close ${title} (${printCount} ${printCount === 1 ? "print" : "prints"})`
                : `Open ${title} (${printCount} ${printCount === 1 ? "print" : "prints"})`
            }
            initial={false}
            animate={{
              x: isOpen ? -108 : 0,
            }}
            transition={trayTransition}
            className="group absolute z-40 flex h-[186px] w-[280px] cursor-pointer overflow-hidden rounded-xl border border-zinc-200 bg-white text-left text-zinc-950 shadow-[0_10px_28px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] transition-[background-color,border-color,box-shadow] duration-200 ease-out hover:border-zinc-300 hover:bg-zinc-50/70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:shadow-[0_14px_34px_rgba(0,0,0,0.55),0_1px_2px_rgba(0,0,0,0.4)] dark:hover:border-zinc-700 dark:hover:bg-zinc-900/70 dark:focus-visible:outline-zinc-100 sm:h-[192px] sm:w-[296px]"
          >
            {/* Left 10px diagonal-stripe spine rail (DESIGN.md stripe-divider) */}
            <div
              className="relative w-5 shrink-0 border-r border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/60"
              aria-hidden="true"
            >
              <div
                className="absolute inset-0 text-zinc-950 opacity-[0.09] dark:text-zinc-50 dark:opacity-[0.12]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(-45deg, currentColor 0 1px, transparent 1px 10px)",
                }}
              />
            </div>

            {/* Main ruled slipcase face */}
            <div className="flex flex-1 flex-col justify-between">
              {/* Top CAD metadata rail */}
              <div className="flex w-full items-center justify-between border-b border-dashed border-zinc-200 px-3.5 py-2 dark:border-zinc-800">
                <span className="font-mono text-[10px]/4 font-medium tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                  {archiveLabel}
                </span>
                <span className="font-mono text-[10px]/4 font-medium tracking-wider text-zinc-400 uppercase tabular-nums dark:text-zinc-500">
                  296×192
                </span>
              </div>

              {/* Center dot-grid scaffolding with hairline registration corners */}
              <div
                className="pointer-events-none relative flex-1"
                aria-hidden="true"
              >
                <div
                  className="absolute inset-0 text-zinc-950 opacity-[0.07] dark:text-zinc-50 dark:opacity-[0.1]"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle, currentColor 0.85px, transparent 0.85px)",
                    backgroundSize: "8px 8px",
                  }}
                />
                {/* Corner registration ticks */}
                <span className="absolute top-2.5 left-3.5 h-2 w-px bg-zinc-300 dark:bg-zinc-700" />
                <span className="absolute top-2.5 left-3.5 h-px w-2 bg-zinc-300 dark:bg-zinc-700" />
                <span className="absolute top-2.5 right-3.5 h-2 w-px bg-zinc-300 dark:bg-zinc-700" />
                <span className="absolute top-2.5 right-3.5 h-px w-2 bg-zinc-300 dark:bg-zinc-700" />
                <span className="absolute bottom-2.5 left-3.5 h-2 w-px bg-zinc-300 dark:bg-zinc-700" />
                <span className="absolute bottom-2.5 left-3.5 h-px w-2 bg-zinc-300 dark:bg-zinc-700" />
                <span className="absolute right-3.5 bottom-2.5 h-2 w-px bg-zinc-300 dark:bg-zinc-700" />
                <span className="absolute right-3.5 bottom-2.5 h-px w-2 bg-zinc-300 dark:bg-zinc-700" />
              </div>

              {/* Bottom editorial title block & twin rules */}
              <div className="flex w-full flex-col border-t border-zinc-200 bg-white px-3.5 pt-2.5 pb-3 transition-colors duration-200 group-hover:bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950 dark:group-hover:bg-zinc-900/70">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[17px]/snug font-medium tracking-tight text-zinc-950 dark:text-zinc-50">
                    {title}
                  </span>
                  <span className="shrink-0 font-mono text-[10px]/4 font-medium tracking-wider text-zinc-500 uppercase tabular-nums dark:text-zinc-400">
                    {String(printCount).padStart(2, "0")}{" "}
                    {printCount === 1 ? "print" : "prints"}
                  </span>
                </div>
                <span className="mt-0.5 font-mono text-[10px]/4 tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                  {subtitle}
                </span>

                {/* Twin editorial rules */}
                <div className="mt-2.5 flex flex-col gap-1" aria-hidden="true">
                  <div className="h-px w-full bg-zinc-200 dark:bg-zinc-800" />
                  <div className="w-full border-t border-dashed border-zinc-200 dark:border-zinc-800" />
                </div>
              </div>
            </div>
          </motion.button>
        </div>

        {/* Expanded Specimen Print Viewer Dialog */}
        <AnimatePresence>
          {activePrint && selectedIndex !== null && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${uid}-dialog-title`}
              aria-describedby={`${uid}-dialog-subtitle`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                shouldReduceMotion
                  ? instantTransition
                  : { duration: 0.18, ease: "easeOut" }
              }
              onClick={closeModal}
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-white/80 p-4 backdrop-blur-sm dark:bg-zinc-950/80 sm:p-6"
            >
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.94, y: 12 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, y: 8 }
                }
                transition={cardTransition}
                onClick={(e) => e.stopPropagation()}
                className="relative flex w-full max-w-[356px] flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_20px_50px_rgba(0,0,0,0.12)] dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
              >
                {/* Dialog top striped header bar */}
                <div className="relative flex items-center justify-between border-b border-dashed border-zinc-200 px-4 py-2.5 dark:border-zinc-800">
                  <div
                    className="pointer-events-none absolute inset-0 text-zinc-950 opacity-[0.04] dark:text-zinc-50 dark:opacity-[0.06]"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(-45deg, currentColor 0 1px, transparent 1px 10px)",
                    }}
                    aria-hidden="true"
                  />
                  <span className="relative font-mono text-[10px]/4 font-medium tracking-wider text-zinc-500 uppercase tabular-nums dark:text-zinc-400">
                    {activePrint.meta ?? `FIG. ${formatIndex(selectedIndex)}`} ·{" "}
                    {formatIndex(selectedIndex)} /{" "}
                    {String(printCount).padStart(2, "0")}
                  </span>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={closeModal}
                    aria-label="Close print preview"
                    className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-100"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Recessed mat & print plate */}
                <div className="bg-zinc-50/80 p-4 dark:bg-zinc-900/50">
                  <div className="aspect-square w-full overflow-hidden rounded-lg bg-white ring-1 ring-inset ring-zinc-950/10 dark:bg-zinc-950 dark:ring-white/10">
                    <PrintArtwork
                      print={activePrint}
                      uid={`${uid}-modal-${activePrint.id}`}
                    />
                  </div>
                </div>

                {/* CAD metadata & keyboard-accessible controls */}
                <div className="flex items-end justify-between gap-3 border-t border-zinc-200 px-4 py-3.5 dark:border-zinc-800">
                  <div className="min-w-0">
                    <h3
                      id={`${uid}-dialog-title`}
                      className="text-base/snug font-medium tracking-tight text-zinc-950 dark:text-zinc-50"
                    >
                      {activePrint.title}
                    </h3>
                    <p
                      id={`${uid}-dialog-subtitle`}
                      className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400"
                    >
                      {activePrint.subtitle}
                    </p>
                  </div>

                  {printCount > 1 && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={showPrev}
                        aria-label="Previous print"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-950 transition-colors duration-150 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 active:scale-[0.98] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900 dark:focus-visible:outline-zinc-100"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={showNext}
                        aria-label="Next print"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-950 transition-colors duration-150 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 active:scale-[0.98] dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:bg-zinc-900 dark:focus-visible:outline-zinc-100"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Subtle keyboard navigation footer */}
                <div className="flex items-center justify-between border-t border-dashed border-zinc-200 px-4 py-2 font-mono text-[9.5px]/4 tracking-wider text-zinc-400 uppercase dark:border-zinc-800 dark:text-zinc-500">
                  <span>← / → Navigate</span>
                  <span>Esc Close</span>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

PhotoBox.displayName = "PhotoBox";

export { PhotoBox as component, PhotoBox as Component };
export default PhotoBox;
