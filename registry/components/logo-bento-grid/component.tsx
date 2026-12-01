"use client";

import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export type LogoBentoTheme = "auto" | "dark" | "light";

export interface LogoBentoItem {
  id: string;
  name: string;
  href?: string;
  icon: React.ReactNode;
}

export interface LogoBentoGridProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Center statement text. Supports "\n" for explicit line breaks. */
  headline?: string;
  /** Color theme mode. Defaults to "auto" to follow Tailwind dark mode. */
  theme?: LogoBentoTheme;
  /** Custom list of 12 logo items. Falls back to built-in original brand marks. */
  items?: LogoBentoItem[];
  /** Enables hover elevation and keyboard focus interactions on logo cells. */
  interactive?: boolean;
  /** Enables a subtle continuous diagonal drift on the center hatched pattern. */
  animatedStripes?: boolean;
  /** Enables staggered entrance fade-in on mount (respects prefers-reduced-motion). */
  animateOnMount?: boolean;
  /** Optional callback fired when a logo cell is clicked. */
  onLogoClick?: (item: LogoBentoItem, index: number) => void;
}

const DEFAULT_LOGOS: LogoBentoItem[] = [
  {
    id: "calora",
    name: "Calora",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="5"
          width="20"
          height="17"
          rx="3.5"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M8 3V7M18 3V7M3 10.5H23"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="9.5" cy="15.5" r="1.5" fill="currentColor" />
        <circle cx="13" cy="15.5" r="1.5" fill="currentColor" />
        <circle cx="16.5" cy="15.5" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "stratos",
    name: "Stratos",
    icon: (
      <svg
        width="28"
        height="24"
        viewBox="0 0 28 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M7.5 19H21.2C23.85 19 26 16.95 26 14.4C26 12.05 24.18 10.1 21.82 9.84C21.14 6.52 18.2 4 14.65 4C11.34 4 8.56 6.18 7.64 9.2C4.98 9.52 3 11.7 3 14.35C3 16.92 5.02 19 7.5 19Z"
          fill="#F59E0B"
        />
        <path
          d="M11.5 19H22.2C24.3 19 26 17.35 26 15.3C26 13.45 24.6 11.9 22.8 11.65C22.2 9.4 20.15 7.8 17.7 7.8C15.1 7.8 12.95 9.65 12.45 12.15C10.5 12.4 9 14 9 15.95C9 17.65 10.12 19 11.5 19Z"
          fill="#F97316"
        />
      </svg>
    ),
  },
  {
    id: "notera",
    name: "Notera",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4.5 5.8L16.5 3.5L20 6.2V18.8L8 21L4.5 18.2V5.8Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 5.8L8 8.3L20 6.2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M8 8.3V21" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M11.5 16.5V11.2L16.5 15.8V10.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "velox",
    name: "Velox",
    icon: (
      <svg
        width="26"
        height="24"
        viewBox="0 0 26 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M4 6.5L22 3V17.5L4 21V6.5Z" fill="#635BFF" />
        <path
          d="M4 6.5L22 3V9.5L4 13V6.5Z"
          fill="#7C75FF"
          fillOpacity="0.45"
        />
      </svg>
    ),
  },
  {
    id: "vaultex",
    name: "Vaultex",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="22" height="22" rx="2.5" fill="#0061FF" />
        <path d="M9.5 7.5L13 9.75L9.5 12L6 9.75L9.5 7.5Z" fill="#FFFFFF" />
        <path d="M16.5 7.5L20 9.75L16.5 12L13 9.75L16.5 7.5Z" fill="#FFFFFF" />
        <path d="M6 14.25L9.5 12L13 14.25L9.5 16.5L6 14.25Z" fill="#FFFFFF" />
        <path
          d="M16.5 12L20 14.25L16.5 16.5L13 14.25L16.5 12Z"
          fill="#FFFFFF"
        />
        <path
          d="M13 15.2L16.5 17.45L13 19.7L9.5 17.45L13 15.2Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    id: "chroma",
    name: "Chroma",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        aria-hidden="true"
      >
        <rect x="3" y="9" width="8" height="3.2" rx="1.6" fill="#36C5F0" />
        <circle cx="9.4" cy="5.8" r="1.6" fill="#36C5F0" />
        <rect x="13.8" y="3" width="3.2" height="8" rx="1.6" fill="#2EB67D" />
        <circle cx="20.2" cy="9.4" r="1.6" fill="#2EB67D" />
        <rect x="15" y="13.8" width="8" height="3.2" rx="1.6" fill="#ECB22E" />
        <circle cx="16.6" cy="20.2" r="1.6" fill="#ECB22E" />
        <rect x="9" y="15" width="3.2" height="8" rx="1.6" fill="#E01E5A" />
        <circle cx="5.8" cy="16.6" r="1.6" fill="#E01E5A" />
      </svg>
    ),
  },
  {
    id: "formiq",
    name: "Formiq",
    icon: (
      <svg
        width="22"
        height="26"
        viewBox="0 0 22 26"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M7 2H11V9.5H7C4.93 9.5 3.25 7.82 3.25 5.75C3.25 3.68 4.93 2 7 2Z"
          fill="#F24E1E"
        />
        <path
          d="M11 2H15C17.07 2 18.75 3.68 18.75 5.75C18.75 7.82 17.07 9.5 15 9.5H11V2Z"
          fill="#FF7262"
        />
        <path
          d="M7 9.5H11V17H7C4.93 17 3.25 15.32 3.25 13.25C3.25 11.18 4.93 9.5 7 9.5Z"
          fill="#A259FF"
        />
        <circle cx="14.75" cy="13.25" r="3.75" fill="#1ABCFE" />
        <path
          d="M7 17H11V20.75C11 22.82 9.32 24.5 7.25 24.5C5.04 24.5 3.25 22.71 3.25 20.5C3.25 18.57 4.93 17 7 17Z"
          fill="#0ACF83"
        />
      </svg>
    ),
  },
  {
    id: "zentra",
    name: "Zentra",
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M5 6.5H19V9.3L9.8 16.7H19V19.5H5V16.7L14.2 9.3H5V6.5Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    id: "aether",
    name: "Aether",
    icon: (
      <svg
        width="26"
        height="24"
        viewBox="0 0 26 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M13 3L24 21H2L13 3Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "kinetix",
    name: "Kinetix",
    icon: (
      <svg
        width="26"
        height="24"
        viewBox="0 0 26 24"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="13" cy="6.8" r="4.1" fill="#F06A6A" />
        <circle cx="7.4" cy="16.4" r="4.1" fill="#F06A6A" />
        <circle cx="18.6" cy="16.4" r="4.1" fill="#F06A6A" />
      </svg>
    ),
  },
  {
    id: "lumina",
    name: "Lumina",
    icon: (
      <svg
        width="28"
        height="22"
        viewBox="0 0 28 22"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4.5 3H11.5V9.5H3V4.5C3 3.67 3.67 3 4.5 3Z"
          fill="#2684FC"
        />
        <path
          d="M11.5 3H18.5C19.33 3 20 3.67 20 4.5V9.5H11.5V3Z"
          fill="#FFBA00"
        />
        <path
          d="M3 9.5H11.5V19H4.5C3.67 19 3 18.33 3 17.5V9.5Z"
          fill="#0066DA"
        />
        <path
          d="M11.5 14H20V17.5C20 18.33 19.33 19 18.5 19H11.5V14Z"
          fill="#00AC47"
        />
        <path d="M20 8.5L25 4.5V17.5L20 13.5V8.5Z" fill="#00AC47" />
        <rect x="11.5" y="9.5" width="8.5" height="4.5" fill="#00832D" />
      </svg>
    ),
  },
  {
    id: "folio",
    name: "Folio",
    icon: (
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        aria-hidden="true"
      >
        <path d="M4 7H14V17H18V22H4V7Z" fill="#85AEFF" />
        <path d="M10 4H22V16H14V11H10V4Z" fill="#6C9BFF" />
      </svg>
    ),
  },
];

// Grid placement for the 12 perimeter cells on md+ (4 cols x 4 rows)
// Center 2x2 occupies col-start-2 col-span-2 row-start-2 row-span-2
const DESKTOP_CELL_POSITIONS = [
  "md:col-start-1 md:row-start-1",
  "md:col-start-2 md:row-start-1",
  "md:col-start-3 md:row-start-1",
  "md:col-start-4 md:row-start-1",
  "md:col-start-1 md:row-start-2",
  "md:col-start-4 md:row-start-2",
  "md:col-start-1 md:row-start-3",
  "md:col-start-4 md:row-start-3",
  "md:col-start-1 md:row-start-4",
  "md:col-start-2 md:row-start-4",
  "md:col-start-3 md:row-start-4",
  "md:col-start-4 md:row-start-4",
] as const;

export const LogoBentoGrid = React.forwardRef<HTMLElement, LogoBentoGridProps>(
  function LogoBentoGrid(
    {
      headline = "Built for teams that\nship and scale",
      theme = "auto",
      items,
      interactive = true,
      animatedStripes = false,
      animateOnMount = true,
      onLogoClick,
      className,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const hatchId = `logo-bento-hatch-${rawId.replace(/:/g, "")}`;
    const shouldReduceMotion = useReducedMotion();

    const logos = (items && items.length > 0 ? items : DEFAULT_LOGOS).slice(
      0,
      12
    );
    const headlineLines = headline.split("\n");

    const isForcedDark = theme === "dark";
    const isForcedLight = theme === "light";

    const gridBgBorder = isForcedDark
      ? "bg-[#222222] border-[#222222]"
      : isForcedLight
      ? "bg-zinc-200 border-zinc-200"
      : "bg-zinc-200 border-zinc-200 dark:bg-[#222222] dark:border-[#222222]";

    const cellSurface = isForcedDark
      ? "bg-[#181818] text-[#9f9f9f]"
      : isForcedLight
      ? "bg-white text-zinc-600"
      : "bg-white text-zinc-600 dark:bg-[#181818] dark:text-[#9f9f9f]";

    const cellHoverSurface = interactive
      ? isForcedDark
        ? "hover:bg-[#1f1f1f] hover:text-[#e4e4e7] focus-visible:ring-zinc-400"
        : isForcedLight
        ? "hover:bg-zinc-50 hover:text-zinc-950 focus-visible:ring-zinc-900"
        : "hover:bg-zinc-50 hover:text-zinc-950 focus-visible:ring-zinc-900 dark:hover:bg-[#1f1f1f] dark:hover:text-[#e4e4e7] dark:focus-visible:ring-zinc-400"
      : "";

    const iconMonochromeColor = isForcedDark
      ? "text-zinc-100"
      : isForcedLight
      ? "text-zinc-900"
      : "text-zinc-900 dark:text-zinc-100";

    const centerBaseBg = isForcedDark
      ? "bg-[#545454]"
      : isForcedLight
      ? "bg-zinc-100"
      : "bg-zinc-100 dark:bg-[#545454]";

    const centerStripeStroke = isForcedDark
      ? "stroke-[#3e3e3e]"
      : isForcedLight
      ? "stroke-zinc-200/90"
      : "stroke-zinc-200/90 dark:stroke-[#3e3e3e]";

    const centerVignette = isForcedDark
      ? "shadow-[inset_0_0_28px_rgba(0,0,0,0.52)]"
      : isForcedLight
      ? "shadow-[inset_0_0_24px_rgba(24,24,27,0.08)]"
      : "shadow-[inset_0_0_24px_rgba(24,24,27,0.08)] dark:shadow-[inset_0_0_28px_rgba(0,0,0,0.52)]";

    const headlineColor = isForcedDark
      ? "text-[#fafafa]"
      : isForcedLight
      ? "text-zinc-950"
      : "text-zinc-950 dark:text-[#fafafa]";

    const shouldAnimateMount = animateOnMount && !shouldReduceMotion;
    const shouldAnimateStripes = animatedStripes && !shouldReduceMotion;

    return (
      <section
        ref={ref}
        aria-label="Partner and customer logos"
        className={cn(
          "w-full max-w-[1080px] mx-auto font-sans antialiased",
          className
        )}
        {...rest}
      >
        <div
          className={cn(
            "grid grid-cols-2 md:grid-cols-4 md:grid-rows-4 gap-px border overflow-hidden",
            gridBgBorder
          )}
        >
          {/* Center 2x2 Hatched Statement Panel */}
          <motion.div
            initial={shouldAnimateMount ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative col-span-2 md:col-start-2 md:col-span-2 md:row-start-2 md:row-span-2",
              "min-h-[180px] md:min-h-[224px] flex items-center justify-center px-6 py-10 overflow-hidden select-none",
              centerBaseBg
            )}
          >
            {/* Crisp SVG 45-degree diagonal architectural hatch */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <pattern
                  id={hatchId}
                  width="12"
                  height="12"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  {shouldAnimateStripes && (
                    <animateTransform
                      attributeName="patternTransform"
                      type="translate"
                      from="0 0"
                      to="12 0"
                      dur="3.6s"
                      repeatCount="indefinite"
                      additive="sum"
                    />
                  )}
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="12"
                    strokeWidth="3.5"
                    className={centerStripeStroke}
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#${hatchId})`} />
            </svg>

            {/* Subtle recessed inner shadow */}
            <div
              className={cn(
                "pointer-events-none absolute inset-0",
                centerVignette
              )}
              aria-hidden="true"
            />

            {/* Statement Headline */}
            <h2
              className={cn(
                "relative z-10 text-center text-[22px] sm:text-[25px] md:text-[26px] font-medium leading-[1.28] tracking-[-0.02em] max-w-[340px]",
                headlineColor
              )}
            >
              {headlineLines.map((line, lineIdx) => (
                <React.Fragment key={lineIdx}>
                  {line}
                  {lineIdx < headlineLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </h2>
          </motion.div>

          {/* 12 Perimeter Logo Cells */}
          {logos.map((item, idx) => {
            const posClass = DESKTOP_CELL_POSITIONS[idx] ?? "";
            const isClickable = Boolean(
              interactive && (item.href || onLogoClick)
            );

            const innerContent = (
              <motion.div
                className="flex items-center justify-center gap-2.5"
                whileHover={
                  interactive && !shouldReduceMotion
                    ? { scale: 1.03 }
                    : undefined
                }
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 32,
                }}
              >
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center justify-center transition-opacity duration-200",
                    iconMonochromeColor,
                    interactive && "group-hover:opacity-100 opacity-95"
                  )}
                >
                  {item.icon}
                </span>
                <span className="text-[16px] sm:text-[17px] md:text-[18px] font-normal tracking-[-0.015em] leading-none transition-colors duration-200">
                  {item.name}
                </span>
              </motion.div>
            );

            const cellClasses = cn(
              "group relative flex items-center justify-center h-[96px] sm:h-[104px] md:h-[112px] px-4 transition-colors duration-200 outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset",
              posClass,
              cellSurface,
              cellHoverSurface,
              interactive && "cursor-pointer"
            );

            const motionInitial = shouldAnimateMount
              ? { opacity: 0 }
              : false;
            const motionTransition = {
              duration: 0.35,
              delay: shouldAnimateMount ? idx * 0.03 : 0,
              ease: [0.22, 1, 0.36, 1] as const,
            };

            if (item.href && interactive) {
              return (
                <motion.a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onLogoClick?.(item, idx)}
                  initial={motionInitial}
                  animate={{ opacity: 1 }}
                  transition={motionTransition}
                  className={cellClasses}
                  aria-label={item.name}
                >
                  {innerContent}
                </motion.a>
              );
            }

            if (isClickable) {
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => onLogoClick?.(item, idx)}
                  initial={motionInitial}
                  animate={{ opacity: 1 }}
                  transition={motionTransition}
                  className={cellClasses}
                  aria-label={item.name}
                >
                  {innerContent}
                </motion.button>
              );
            }

            return (
              <motion.div
                key={item.id}
                tabIndex={interactive ? 0 : undefined}
                role={interactive ? "group" : undefined}
                aria-label={item.name}
                initial={motionInitial}
                animate={{ opacity: 1 }}
                transition={motionTransition}
                className={cellClasses}
              >
                {innerContent}
              </motion.div>
            );
          })}
        </div>
      </section>
    );
  }
);

LogoBentoGrid.displayName = "LogoBentoGrid";

export { LogoBentoGrid as component, LogoBentoGrid as Component };
export default LogoBentoGrid;