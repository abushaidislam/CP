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
  /** Optional monospace metadata label (e.g. year, format, or location) */
  meta?: string;
  imageSrc?: string;
  artwork?: "sea" | "cat" | "torii";
}

export interface PhotoBoxProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Primary title displayed on the archival slipcase */
  title?: string;
  /** Secondary label displayed before the print count */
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
  /** Optional subtle accent color for the status dot and pull tab */
  accentColor?: string;
  /** Optional theme override; inherits document theme when omitted */
  theme?: "light" | "dark";
}

const DEFAULT_PRINTS: PhotoBoxPrint[] = [
  {
    id: "summer-sea",
    caption: "Sea",
    title: "Summer ocean at dusk",
    subtitle: "Horizon study, 35mm contact print",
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
    caption: "Torii",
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
            <stop offset="0%" stopColor="#EE8B53" />
            <stop offset="55%" stopColor="#F5BA7A" />
            <stop offset="100%" stopColor="#FCE0A2" />
          </linearGradient>
        </defs>
        <rect width="160" height="102" fill={`url(#${gradId})`} />
        <path
          d="M108 38 Q113 33 118 37 Q123 33 128 38"
          fill="none"
          stroke="#4E3833"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="80" cy="102" r="24" fill="#FFF7D6" />
        <rect y="102" width="160" height="58" fill="#2A3B5C" />
        <line
          x1="46"
          y1="112"
          x2="114"
          y2="112"
          stroke="#E8C587"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1="56"
          y1="121"
          x2="104"
          y2="121"
          stroke="#D4B582"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="64"
          y1="130"
          x2="96"
          y2="130"
          stroke="#8FA3C4"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line
          x1="71"
          y1="139"
          x2="89"
          y2="139"
          stroke="#7288AD"
          strokeWidth="1.6"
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
        <rect width="160" height="160" fill="#A8D0F4" />
        <ellipse cx="42" cy="40" rx="18" ry="8" fill="#F2F8FE" />
        <ellipse cx="118" cy="36" rx="20" ry="9" fill="#F2F8FE" />
        <path d="M0 116 Q80 94 160 118 L160 160 L0 160 Z" fill="#5FA67A" />
        <path
          d="M36 58 Q80 65 124 58 L120 66 Q80 71 40 66 Z"
          fill="#E5492E"
        />
        <rect x="48" y="75" width="64" height="7" rx="1.5" fill="#E5492E" />
        <rect x="76" y="65" width="8" height="12" fill="#C93B23" />
        <rect x="56" y="65" width="9" height="54" rx="1.5" fill="#E5492E" />
        <rect x="95" y="65" width="9" height="54" rx="1.5" fill="#E5492E" />
        <rect x="54" y="114" width="13" height="6" rx="1" fill="#3B3A3D" />
        <rect x="93" y="114" width="13" height="6" rx="1" fill="#3B3A3D" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 160 160"
      className="h-full w-full select-none"
      aria-hidden="true"
    >
      <rect width="160" height="160" fill="#C8E0D6" />
      <rect
        x="98"
        y="18"
        width="44"
        height="44"
        rx="4"
        fill="#E8F3EE"
        stroke="#AFCBC0"
        strokeWidth="2.5"
      />
      <line
        x1="120"
        y1="18"
        x2="120"
        y2="62"
        stroke="#AFCBC0"
        strokeWidth="2.2"
      />
      <line
        x1="98"
        y1="40"
        x2="142"
        y2="40"
        stroke="#AFCBC0"
        strokeWidth="2.2"
      />
      <path
        d="M32 160 L32 104 L42 66 L62 84 Q80 81 98 84 L118 66 L128 104 L128 160 Z"
        fill="#4D4D56"
      />
      <ellipse cx="62" cy="111" rx="10.5" ry="7.5" fill="#F2C94C" />
      <ellipse cx="98" cy="111" rx="10.5" ry="7.5" fill="#F2C94C" />
      <rect x="60.5" y="104.5" width="3" height="13" rx="1.5" fill="#1E1E24" />
      <rect x="96.5" y="104.5" width="3" height="13" rx="1.5" fill="#1E1E24" />
      <polygon points="76,123 84,123 80,129" fill="#F29CA3" />
      <line
        x1="24"
        y1="124"
        x2="45"
        y2="127"
        stroke="#F4F6F8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="24"
        y1="133"
        x2="45"
        y2="132"
        stroke="#F4F6F8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="136"
        y1="124"
        x2="115"
        y2="127"
        stroke="#F4F6F8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line
        x1="136"
        y1="133"
        x2="115"
        y2="132"
        stroke="#F4F6F8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const SPRING_TRAY = {
  type: "spring" as const,
  stiffness: 300,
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
      archiveLabel = "ARCHIVE / 01",
      prints = DEFAULT_PRINTS,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      accentColor,
      theme,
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
      const baseRotate = offset * 5.5;
      const baseX = offset * 70;
      const baseY = Math.abs(offset) * 5;

      if (!isOpen) {
        return {
          x: offset * 26,
          y: 26,
          rotate: offset * 1.5,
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
          "relative flex w-full items-center justify-center py-12 font-sans text-foreground select-none",
          theme === "dark" && "dark",
          className
        )}
        {...rest}
      >
        {/* Stage container */}
        <div
          className={cn(
            "relative flex h-[224px] w-[280px] items-center justify-center transition-transform duration-200 ease-out sm:w-[300px]",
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
            className="relative h-[180px] w-[276px] sm:h-[188px] sm:w-[292px]"
          >
            {/* Right Pull Tab */}
            <button
              type="button"
              onClick={() => setOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-label={isOpen ? `Close ${title}` : `Open ${title}`}
              style={accentColor ? { backgroundColor: accentColor } : undefined}
              className={cn(
                "absolute top-1/2 -right-3.5 z-10 flex h-12 w-3.5 -translate-y-1/2 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-r-lg border border-l-0 border-border shadow-xs transition-transform duration-200 ease-out hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                !accentColor && "bg-primary text-primary-foreground"
              )}
            >
              <span
                className="h-3.5 w-px bg-current opacity-40"
                aria-hidden="true"
              />
            </button>

            {/* Tray Back Wall */}
            <div className="relative h-full w-full rounded-xl border border-border bg-muted shadow-xs">
              {/* Subtle 8px dot-grid scaffolding inside tray */}
              <div
                className="pointer-events-none absolute inset-0 rounded-xl opacity-[0.14]"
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
                        "group absolute flex w-[92px] flex-col rounded-lg border border-border bg-card p-1.5 pb-2 text-left shadow-xs transition-[border-color,box-shadow] duration-200 ease-out hover:border-foreground/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-[98px]",
                        isOpen ? "cursor-pointer" : "pointer-events-none"
                      )}
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-sm ring-1 ring-inset ring-foreground/10">
                        <div className="h-full w-full grayscale transition-[filter] duration-300 ease-out group-hover:grayscale-0 group-focus-visible:grayscale-0">
                          <PrintArtwork print={print} uid={`${uid}-${idx}`} />
                        </div>
                      </div>
                      <div className="mt-1.5 flex w-full items-center justify-between gap-1 px-0.5">
                        <span className="font-mono text-[8.5px] font-medium tracking-wider text-muted-foreground/75 tabular-nums">
                          {formatIndex(idx)}
                        </span>
                        <span className="truncate font-mono text-[9px] font-medium tracking-wider text-foreground uppercase">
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
                    className="fill-card"
                  />
                  <path
                    d="M0 0.5 H122 A24 22 0 0 0 170 0.5 H292"
                    className="fill-none stroke-border"
                    strokeWidth="1"
                  />
                </svg>

                {/* Pocket metadata footer */}
                <div className="pointer-events-none absolute inset-x-4 bottom-3.5 flex items-center justify-between border-t border-dashed border-border/70 pt-2">
                  <span className="font-mono text-[0.625rem]/4 font-medium tracking-wider text-muted-foreground uppercase">
                    Index
                  </span>
                  <span className="font-mono text-[0.625rem]/4 font-medium tracking-wider text-muted-foreground uppercase tabular-nums">
                    {String(printCount).padStart(2, "0")}{" "}
                    {printCount === 1 ? "print" : "prints"}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Outer Monochrome Editorial Slipcase (slides left when opened) */}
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
            className="group absolute z-40 flex h-[184px] w-[280px] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-border bg-card text-left text-card-foreground shadow-xs transition-[background-color,border-color,box-shadow] duration-200 ease-out hover:border-foreground/25 hover:bg-accent/30 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:h-[192px] sm:w-[296px]"
          >
            {/* Top striped archival header bar */}
            <div className="relative flex w-full items-center justify-between border-b border-dashed border-border/80 px-4 py-2.5">
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.06]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(-45deg, currentColor 0 1px, transparent 1px 10px)",
                }}
                aria-hidden="true"
              />
              <span className="relative font-mono text-[0.625rem]/4 font-medium tracking-wider text-muted-foreground uppercase">
                {archiveLabel}
              </span>
              <span className="relative inline-flex items-center gap-1.5 font-mono text-[0.625rem]/4 font-medium tracking-wider text-muted-foreground uppercase">
                <span
                  style={
                    accentColor && isOpen
                      ? { backgroundColor: accentColor }
                      : undefined
                  }
                  className={cn(
                    "size-1.5 rounded-full transition-colors duration-200",
                    isOpen
                      ? !accentColor && "bg-foreground"
                      : "bg-muted-foreground/40"
                  )}
                  aria-hidden="true"
                />
                {isOpen ? "Open" : "Closed"}
              </span>
            </div>

            {/* Middle subtle dot-grid field with corner registration marks */}
            <div
              className="pointer-events-none relative flex-1"
              aria-hidden="true"
            >
              <div
                className="absolute inset-0 opacity-[0.08]"
                style={{
                  backgroundImage:
                    "radial-gradient(circle, currentColor 0.85px, transparent 0.85px)",
                  backgroundSize: "8px 8px",
                }}
              />
              <span className="absolute top-2.5 left-4 h-2 w-px bg-border" />
              <span className="absolute top-2.5 left-4 h-px w-2 bg-border" />
              <span className="absolute top-2.5 right-4 h-2 w-px bg-border" />
              <span className="absolute top-2.5 right-4 h-px w-2 bg-border" />
            </div>

            {/* Bottom editorial title block & twin rules */}
            <div className="relative flex w-full flex-col border-t border-border/70 bg-card px-4 pt-3 pb-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-heading text-lg/snug font-medium tracking-tight text-foreground text-balance">
                  {title}
                </span>
                <span className="shrink-0 font-mono text-[0.625rem]/4 font-medium tracking-wider text-muted-foreground uppercase tabular-nums">
                  {String(printCount).padStart(2, "0")}{" "}
                  {printCount === 1 ? "print" : "prints"}
                </span>
              </div>
              <span className="mt-0.5 font-mono text-[0.625rem]/4 tracking-wider text-muted-foreground uppercase">
                {subtitle}
              </span>

              {/* Twin horizontal ruled stationery lines */}
              <div className="mt-2.5 flex flex-col gap-1" aria-hidden="true">
                <div className="h-px w-full bg-border" />
                <div className="w-full border-t border-dashed border-border/70" />
              </div>
            </div>
          </motion.button>
        </div>

        {/* Expanded Print Detail Dialog */}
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
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/85 p-4 backdrop-blur-xs sm:p-6"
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
                className="relative flex w-full max-w-[340px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-md"
              >
                {/* Dialog top metadata & close bar */}
                <div className="flex items-center justify-between border-b border-dashed border-border/80 px-4 py-2.5">
                  <span className="font-mono text-[0.625rem]/4 font-medium tracking-wider text-muted-foreground uppercase tabular-nums">
                    {activePrint.meta ?? `FIG. ${formatIndex(selectedIndex)}`} ·{" "}
                    {formatIndex(selectedIndex)} /{" "}
                    {String(printCount).padStart(2, "0")}
                  </span>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={closeModal}
                    aria-label="Close print preview"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Print image frame */}
                <div className="p-4">
                  <div className="aspect-square w-full overflow-hidden rounded-lg ring-1 ring-inset ring-foreground/10">
                    <PrintArtwork
                      print={activePrint}
                      uid={`${uid}-modal-${activePrint.id}`}
                    />
                  </div>
                </div>

                {/* Caption, metadata & keyboard-accessible navigation */}
                <div className="flex items-end justify-between gap-3 border-t border-border/80 px-4 py-3.5">
                  <div className="min-w-0">
                    <h3
                      id={`${uid}-dialog-title`}
                      className="font-heading text-base/snug font-medium tracking-tight text-foreground text-balance"
                    >
                      {activePrint.title}
                    </h3>
                    <p
                      id={`${uid}-dialog-subtitle`}
                      className="mt-0.5 text-sm text-muted-foreground text-pretty"
                    >
                      {activePrint.subtitle}
                    </p>
                  </div>

                  {printCount > 1 && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={showPrev}
                        aria-label="Previous print"
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-foreground shadow-xs transition-colors duration-150 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98]"
                      >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={showNext}
                        aria-label="Next print"
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-foreground shadow-xs transition-colors duration-150 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.98]"
                      >
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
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