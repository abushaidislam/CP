"use client";

import * as React from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { cn } from "@/lib/utils";

export type ProtocolBentoTheme = "dark" | "light" | "auto";

export interface ProtocolBentoGridProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Color theme mode for the bento grid */
  theme?: ProtocolBentoTheme;
  /** Leverage multiplier displayed in the center hero cell (e.g. 20 -> "20X") */
  leverage?: number;
  /** Collateral asset ticker displayed in the bottom-left hero cell (e.g. "USDC") */
  collateral?: string;
  /** Enables pointer spotlights, hover micro-motion, and clickable leverage stepping */
  interactive?: boolean;
  /** Custom label for Cell 1 (top-left) */
  composabilityLabel?: [string, string];
  /** Custom label for Cell 2 (top-middle-left) */
  marginLabel?: [string, string];
  /** Custom label for Cell 3 (top-right wide) */
  liquidityLabel?: [string, string];
  /** Custom micro-label above the leverage value */
  leverageLabel?: string;
  /** Custom label for Cell 6 (middle-right) */
  oracleLabel?: [string, string];
  /** Custom micro-label above the collateral ticker */
  collateralLabel?: string;
  /** Custom label for Cell 8 (bottom-middle-right) */
  ordersLabel?: [string, string];
  /** Optional callback fired when user clicks the leverage cell to cycle presets */
  onLeverageChange?: (nextLeverage: number) => void;
}

const LEVERAGE_PRESETS = [5, 10, 20, 50, 100];

const SPRING_CONFIG = { stiffness: 280, damping: 32, mass: 0.8 };

function getThemeClasses(theme: ProtocolBentoTheme) {
  if (theme === "light") {
    return {
      container: "bg-[#F4F4F6] text-[#141417] border-[#D4D4D9]",
      cell: "bg-[#F8F8FA] border-[#D4D4D9]",
      label: "text-[#1A1A1F]",
      mutedLabel: "text-[#6B6B76]",
      metric: "text-[#111114]",
      bayFill: "fill-[#F8F8FA]",
      noiseOpacity: "opacity-[0.04]",
      isLight: true,
    };
  }
  if (theme === "auto") {
    return {
      container:
        "bg-[#F4F4F6] dark:bg-[#161618] text-[#141417] dark:text-[#EDEDEF] border-[#D4D4D9] dark:border-[#3A3A3F]",
      cell: "bg-[#F8F8FA] dark:bg-[#19191B] border-[#D4D4D9] dark:border-[#3A3A3F]",
      label: "text-[#1A1A1F] dark:text-[#E6E6E9]",
      mutedLabel: "text-[#6B6B76] dark:text-[#8E8E96]",
      metric: "text-[#111114] dark:text-[#F4F4F6]",
      bayFill: "fill-[#F8F8FA] dark:fill-[#18181A]",
      noiseOpacity: "opacity-[0.04] dark:opacity-[0.055]",
      isLight: false,
    };
  }
  return {
    container: "bg-[#161618] text-[#EDEDEF] border-[#3A3A3F]",
    cell: "bg-[#19191B] border-[#3A3A3F]",
    label: "text-[#E6E6E9]",
    mutedLabel: "text-[#8E8E96]",
    metric: "text-[#F4F4F6]",
    bayFill: "fill-[#18181A]",
    noiseOpacity: "opacity-[0.055]",
    isLight: false,
  };
}

interface BentoCellWrapperProps {
  children: React.ReactNode;
  className?: string;
  interactive: boolean;
  reducedMotion: boolean;
  isLight: boolean;
  index: number;
  ariaLabel?: string;
}

function BentoCell({
  children,
  className,
  interactive,
  reducedMotion,
  isLight,
  index,
  ariaLabel,
}: BentoCellWrapperProps) {
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const smoothX = useSpring(mouseX, SPRING_CONFIG);
  const smoothY = useSpring(mouseY, SPRING_CONFIG);
  const [hovered, setHovered] = React.useState(false);

  const spotlightColor = isLight
    ? "rgba(24, 24, 30, 0.045)"
    : "rgba(255, 255, 255, 0.05)";
  const spotlightBg = useMotionTemplate`radial-gradient(240px circle at ${smoothX}px ${smoothY}px, ${spotlightColor}, transparent 75%)`;

  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!interactive || reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      mouseX.set(e.clientX - rect.left);
      mouseY.set(e.clientY - rect.top);
    },
    [interactive, reducedMotion, mouseX, mouseY]
  );

  return (
    <motion.div
      aria-label={ariaLabel}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 0.42, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }
      }
      onMouseMove={handleMouseMove}
      onMouseEnter={() => interactive && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn("relative overflow-hidden select-none", className)}
    >
      {interactive && !reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: spotlightBg,
            opacity: hovered ? 1 : 0,
            transition: "opacity 220ms ease",
          }}
        />
      )}
      {children}
    </motion.div>
  );
}

/** Renders the signature technical display numerals where "0" has a crisp centered dot */
function DottedZeroText({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-baseline tabular-nums", className)}>
      {value.split("").map((char, idx) =>
        char === "0" ? (
          <span
            key={`${char}-${idx}`}
            className="relative inline-flex items-center justify-center"
          >
            <span>0</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-[0.13em] w-[0.13em] rounded-full bg-current"
            />
          </span>
        ) : (
          <span key={`${char}-${idx}`}>{char}</span>
        )
      )}
    </span>
  );
}

/** Cell 3 graphic: Isometric faceted octahedron crystal + 3 liquidity circuit trace lines */
function LiquidityCrystalGraphic({
  uid,
  interactive,
  reducedMotion,
}: {
  uid: string;
  interactive: boolean;
  reducedMotion: boolean;
}) {
  return (
    <svg
      viewBox="0 0 260 190"
      fill="none"
      aria-hidden="true"
      className="h-full w-full max-w-[260px] overflow-visible"
    >
      <defs>
        <linearGradient
          id={`${uid}-facet-tl`}
          x1="78"
          y1="14"
          x2="132"
          y2="112"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6B4CF6" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#43309B" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#261D57" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient
          id={`${uid}-facet-tr`}
          x1="132"
          y1="14"
          x2="188"
          y2="112"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#2A211F" stopOpacity="0.88" />
          <stop offset="55%" stopColor="#5C3B24" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#8F5933" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient
          id={`${uid}-facet-bl`}
          x1="78"
          y1="112"
          x2="132"
          y2="152"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3C2D82" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#1D173A" stopOpacity="0.94" />
        </linearGradient>
        <linearGradient
          id={`${uid}-facet-br`}
          x1="188"
          y1="112"
          x2="132"
          y2="152"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#945D35" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#4A2F1C" stopOpacity="0.94" />
        </linearGradient>
      </defs>

      {/* Stacked liquidity base chevrons + horizontal trace rails */}
      {[0, 1, 2].map((layer) => {
        const dy = layer * 13;
        return (
          <g key={layer}>
            <polyline
              points={`78,${122 + dy} 132,${155 + dy} 186,${122 + dy} 260,${122 + dy}`}
              stroke="currentColor"
              strokeOpacity={0.44 - layer * 0.06}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <circle
              cx="78"
              cy={122 + dy}
              r="1.7"
              fill="currentColor"
              fillOpacity={0.72 - layer * 0.12}
            />
            <circle
              cx="132"
              cy={155 + dy}
              r="1.7"
              fill="currentColor"
              fillOpacity={0.72 - layer * 0.12}
            />
            <circle
              cx="186"
              cy={122 + dy}
              r="1.7"
              fill="currentColor"
              fillOpacity={0.72 - layer * 0.12}
            />
          </g>
        );
      })}

      {/* Floating isometric crystal */}
      <motion.g
        whileHover={
          interactive && !reducedMotion
            ? { y: -5, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }
            : undefined
        }
      >
        <polygon
          points="132,12 78,109 132,84"
          fill={`url(#${uid}-facet-tl)`}
        />
        <polygon
          points="132,12 186,109 132,84"
          fill={`url(#${uid}-facet-tr)`}
        />
        <polygon
          points="78,109 132,84 132,142"
          fill={`url(#${uid}-facet-bl)`}
        />
        <polygon
          points="186,109 132,84 132,142"
          fill={`url(#${uid}-facet-br)`}
        />

        <polygon
          points="132,12 78,109 132,142 186,109"
          stroke="currentColor"
          strokeOpacity="0.54"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
        <line
          x1="132"
          y1="12"
          x2="132"
          y2="142"
          stroke="currentColor"
          strokeOpacity="0.5"
          strokeWidth="0.9"
        />
        <polyline
          points="78,109 132,84 186,109"
          stroke="currentColor"
          strokeOpacity="0.46"
          strokeWidth="0.85"
        />

        {[
          [132, 12],
          [78, 109],
          [186, 109],
          [132, 84],
          [132, 142],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="1.9"
            fill="currentColor"
            fillOpacity="0.86"
          />
        ))}
      </motion.g>
    </svg>
  );
}

/** Cell 4 graphic: Dense radial starburst converging on a soft luminous center */
function RadialStarburstGraphic({
  uid,
  interactive,
  reducedMotion,
}: {
  uid: string;
  interactive: boolean;
  reducedMotion: boolean;
}) {
  const rayCount = 64;
  const rays = React.useMemo(() => {
    return Array.from({ length: rayCount }, (_, i) => {
      const angle = (i * 360) / rayCount;
      const rad = (angle * Math.PI) / 180;
      return {
        x2: 100 + Math.cos(rad) * 142,
        y2: 100 + Math.sin(rad) * 142,
      };
    });
  }, []);

  return (
    <motion.div
      className="relative flex h-full w-full items-center justify-center"
      whileHover={
        interactive && !reducedMotion
          ? {
              rotate: 18,
              transition: { duration: 1.4, ease: [0.22, 1, 0.36, 1] },
            }
          : undefined
      }
    >
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={`${uid}-burst-core`} cx="50%" cy="50%" r="48%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
            <stop offset="35%" stopColor="currentColor" stopOpacity="0.1" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>

        {rays.map((ray, idx) => (
          <line
            key={idx}
            x1="100"
            y1="100"
            x2={ray.x2}
            y2={ray.y2}
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="0.65"
          />
        ))}
        <circle cx="100" cy="100" r="96" fill={`url(#${uid}-burst-core)`} />
      </svg>
    </motion.div>
  );
}

/** Cell 5 background graphic: Fading 45-degree diamond checkerboard lattice in top-right */
function DiamondLatticeGraphic({ uid }: { uid: string }) {
  return (
    <svg
      viewBox="0 0 360 200"
      preserveAspectRatio="xMaxYMin slice"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <pattern
          id={`${uid}-diamonds`}
          width="34"
          height="34"
          patternUnits="userSpaceOnUse"
        >
          <polygon
            points="17,2 32,17 17,32 2,17"
            fill="currentColor"
            fillOpacity="0.06"
          />
        </pattern>
        <radialGradient
          id={`${uid}-diamond-mask-grad`}
          cx="86%"
          cy="18%"
          r="68%"
        >
          <stop offset="0%" stopColor="white" stopOpacity="1" />
          <stop offset="55%" stopColor="white" stopOpacity="0.65" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={`${uid}-diamond-mask`}>
          <rect
            width="360"
            height="200"
            fill={`url(#${uid}-diamond-mask-grad)`}
          />
        </mask>
      </defs>
      <rect
        width="360"
        height="200"
        fill={`url(#${uid}-diamonds)`}
        mask={`url(#${uid}-diamond-mask)`}
      />
    </svg>
  );
}

/** Cell 7 graphic: Atmospheric dark-prism circular coin emblem with outlined "$" & arcs */
function CollateralCoinGraphic({
  uid,
  interactive,
  reducedMotion,
}: {
  uid: string;
  interactive: boolean;
  reducedMotion: boolean;
}) {
  return (
    <motion.div
      whileHover={
        interactive && !reducedMotion
          ? {
              scale: 1.04,
              rotate: 6,
              transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
            }
          : undefined
      }
      className="h-24 w-24 sm:h-28 sm:w-28 md:h-[118px] md:w-[118px]"
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <clipPath id={`${uid}-coin-clip`}>
            <circle cx="60" cy="60" r="56" />
          </clipPath>
          <radialGradient id={`${uid}-coin-violet`} cx="22%" cy="24%" r="60%">
            <stop offset="0%" stopColor="#5B42CF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#5B42CF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-coin-amber`} cx="86%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#A66537" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#A66537" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-coin-teal`} cx="45%" cy="92%" r="55%">
            <stop offset="0%" stopColor="#2F8A64" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#2F8A64" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g clipPath={`url(#${uid}-coin-clip)`}>
          <circle cx="60" cy="60" r="56" fill="#1C1C22" />
          <circle cx="60" cy="60" r="56" fill={`url(#${uid}-coin-violet)`} />
          <circle cx="60" cy="60" r="56" fill={`url(#${uid}-coin-amber)`} />
          <circle cx="60" cy="60" r="56" fill={`url(#${uid}-coin-teal)`} />
        </g>

        <circle
          cx="60"
          cy="60"
          r="56"
          stroke="#E4E4E7"
          strokeOpacity="0.48"
          strokeWidth="1"
        />

        {/* Concentric bracketed inner ring arcs */}
        <path
          d="M 48 18 A 43 43 0 0 0 48 102"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M 48 25 A 36 36 0 0 0 48 95"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <line
          x1="48"
          y1="18"
          x2="48"
          y2="25"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
        />
        <line
          x1="48"
          y1="95"
          x2="48"
          y2="102"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
        />

        <path
          d="M 72 18 A 43 43 0 0 1 72 102"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M 72 25 A 36 36 0 0 1 72 95"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <line
          x1="72"
          y1="18"
          x2="72"
          y2="25"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
        />
        <line
          x1="72"
          y1="95"
          x2="72"
          y2="102"
          stroke="#E4E4E7"
          strokeOpacity="0.44"
          strokeWidth="1"
        />

        {/* Outlined geometric "$" mark */}
        <path
          d="M 57 31 L 63 31 L 63 37.5 C 69.5 38.4 73.5 42.3 73.8 48.2 L 66.8 48.2 C 66.4 45 64 43.2 60 43.2 C 55.8 43.2 53.5 45 53.5 47.8 C 53.5 50.6 56 52 61.5 53.4 C 69.5 55.4 74.8 58.2 74.8 65.5 C 74.8 72.1 70 76.4 63 77.5 L 63 84 L 57 84 L 57 77.6 C 49.8 76.7 45.2 72.4 44.8 66 L 52 66 C 52.5 69.5 55.4 71.7 60.2 71.7 C 64.9 71.7 67.5 69.7 67.5 66.4 C 67.5 63.3 65 61.8 59.3 60.3 C 51.4 58.3 46.2 55.4 46.2 48.4 C 46.2 42.4 50.6 38.3 57 37.5 Z"
          stroke="#E4E4E7"
          strokeOpacity="0.54"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
      </svg>
    </motion.div>
  );
}

/** Cell 9 graphic: Perspective architectural wireframe tunnel with corner color washes */
function PerspectiveTunnelGraphic({
  uid,
  interactive,
  reducedMotion,
  bayFillClass,
}: {
  uid: string;
  interactive: boolean;
  reducedMotion: boolean;
  bayFillClass: string;
}) {
  return (
    <div className="relative h-full w-full">
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={`${uid}-quad-tl`} cx="15%" cy="15%" r="85%">
            <stop offset="0%" stopColor="#2E8B63" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#2E8B63" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-quad-bl`} cx="15%" cy="85%" r="85%">
            <stop offset="0%" stopColor="#9C5F34" stopOpacity="0.74" />
            <stop offset="100%" stopColor="#9C5F34" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-quad-br`} cx="85%" cy="85%" r="85%">
            <stop offset="0%" stopColor="#5840C7" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#5840C7" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-quad-tl)`} />
        <rect
          x="0"
          y="100"
          width="100"
          height="100"
          fill={`url(#${uid}-quad-bl)`}
        />
        <rect
          x="100"
          y="100"
          width="100"
          height="100"
          fill={`url(#${uid}-quad-br)`}
        />

        <line
          x1="100"
          y1="0"
          x2="100"
          y2="200"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />
        <line
          x1="0"
          y1="100"
          x2="200"
          y2="100"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />

        <line
          x1="0"
          y1="0"
          x2="60"
          y2="60"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />
        <line
          x1="200"
          y1="0"
          x2="140"
          y2="60"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />
        <line
          x1="0"
          y1="200"
          x2="60"
          y2="140"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />
        <line
          x1="200"
          y1="200"
          x2="140"
          y2="140"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />

        <rect
          x="40"
          y="40"
          width="120"
          height="120"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="0.9"
        />

        <motion.g
          style={{ transformOrigin: "100px 100px" }}
          whileHover={
            interactive && !reducedMotion
              ? {
                  scale: 1.07,
                  transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
                }
              : undefined
          }
        >
          <rect
            x="60"
            y="60"
            width="80"
            height="80"
            className={bayFillClass}
            stroke="currentColor"
            strokeOpacity="0.56"
            strokeWidth="1"
          />
        </motion.g>

        {[
          [40, 40],
          [160, 40],
          [40, 160],
          [160, 160],
          [60, 60],
          [140, 60],
          [60, 140],
          [140, 140],
          [100, 60],
          [100, 140],
          [60, 100],
          [140, 100],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="1.8"
            fill="currentColor"
            fillOpacity="0.82"
          />
        ))}
      </svg>
    </div>
  );
}

export const ProtocolBentoGrid = React.forwardRef<
  HTMLDivElement,
  ProtocolBentoGridProps
>(
  (
    {
      theme = "dark",
      leverage = 20,
      collateral = "USDC",
      interactive = true,
      composabilityLabel = ["ONCHAIN", "COMPOSABILITY"],
      marginLabel = ["CROSS / ISOLATED", "MARGIN"],
      liquidityLabel = ["JUST IN TIME", "LIQUIDITY"],
      leverageLabel = "LEVERAGE",
      oracleLabel = ["PULSE PRICE", "ORACLE"],
      collateralLabel = "COLLATERAL",
      ordersLabel = ["PREDICATE BASED", "ORDERS"],
      onLeverageChange,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = React.useId();
    const uid = rawId.replace(/:/g, "");
    const reducedMotion = Boolean(useReducedMotion());

    const clampedPropLeverage = Math.max(1, Math.min(200, Math.round(leverage)));
    const [activeLeverage, setActiveLeverage] =
      React.useState<number>(clampedPropLeverage);

    React.useEffect(() => {
      setActiveLeverage(clampedPropLeverage);
    }, [clampedPropLeverage]);

    const handleCycleLeverage = React.useCallback(() => {
      if (!interactive) return;
      const currentIdx = LEVERAGE_PRESETS.indexOf(activeLeverage);
      const next =
        currentIdx === -1
          ? LEVERAGE_PRESETS[0]
          : LEVERAGE_PRESETS[(currentIdx + 1) % LEVERAGE_PRESETS.length];
      setActiveLeverage(next);
      onLeverageChange?.(next);
    }, [interactive, activeLeverage, onLeverageChange]);

    const tokens = getThemeClasses(theme);
    const displayCollateral = (collateral || "USDC").trim().toUpperCase();

    return (
      <section
        ref={ref}
        aria-label="Protocol features bento grid"
        className={cn(
          "relative w-full max-w-[920px] overflow-hidden border font-sans",
          tokens.container,
          className
        )}
        {...rest}
      >
        {/* Subtle tactile grain overlay matching matte print finish */}
        <svg
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-20 h-full w-full",
            tokens.noiseOpacity
          )}
        >
          <filter id={`${uid}-grain`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${uid}-grain)`} />
        </svg>

        {/* 4-column asymmetric bento matrix (2-column ordered cleanly on mobile, 4-column on sm+) */}
        <div className="grid grid-cols-2 sm:grid-cols-4">
          {/* CELL 1: Onchain Composability (1 col) */}
          <BentoCell
            index={0}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel={`${composabilityLabel[0]} ${composabilityLabel[1]}`}
            className={cn(
              "order-1 col-span-1 flex aspect-square items-center justify-center border-b border-r p-4 sm:order-none sm:p-5",
              tokens.cell
            )}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 38% 12%, rgba(44, 128, 92, 0.44), transparent 56%), radial-gradient(circle at 86% 62%, rgba(146, 92, 52, 0.46), transparent 58%), radial-gradient(circle at 22% 86%, rgba(74, 54, 162, 0.54), transparent 62%)",
              }}
            />
            <div
              className={cn(
                "relative z-10 text-center text-[11px] font-medium uppercase leading-[1.38] tracking-[0.08em] sm:text-[13px]",
                tokens.label
              )}
            >
              <div>{composabilityLabel[0]}</div>
              <div>{composabilityLabel[1]}</div>
            </div>
          </BentoCell>

          {/* CELL 2: Cross / Isolated Margin (1 col) */}
          <BentoCell
            index={1}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel={`${marginLabel[0]} ${marginLabel[1]}`}
            className={cn(
              "order-2 col-span-1 flex aspect-square items-center justify-center border-b p-4 sm:order-none sm:border-r sm:p-5",
              tokens.cell
            )}
          >
            <div
              className={cn(
                "relative z-10 text-center text-[11px] font-medium uppercase leading-[1.38] tracking-[0.08em] sm:text-[13px]",
                tokens.label
              )}
            >
              <div>{marginLabel[0]}</div>
              <div>{marginLabel[1]}</div>
            </div>
          </BentoCell>

          {/* CELL 3: Just In Time Liquidity + Isometric Crystal (2 cols) */}
          <BentoCell
            index={2}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel={`${liquidityLabel[0]} ${liquidityLabel[1]}`}
            className={cn(
              "order-3 col-span-2 flex aspect-[2/1] items-end justify-between border-b p-4 sm:order-none sm:p-5",
              tokens.cell
            )}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 12% 14%, rgba(36, 108, 78, 0.2), transparent 52%)",
              }}
            />
            <div
              className={cn(
                "relative z-10 text-left text-[11px] font-medium uppercase leading-[1.38] tracking-[0.08em] sm:text-[13px]",
                tokens.label
              )}
            >
              <div>{liquidityLabel[0]}</div>
              <div>{liquidityLabel[1]}</div>
            </div>
            <div className="pointer-events-auto absolute inset-y-0 right-0 flex w-[62%] items-center justify-end">
              <LiquidityCrystalGraphic
                uid={uid}
                interactive={interactive}
                reducedMotion={reducedMotion}
              />
            </div>
          </BentoCell>

          {/* CELL 4: Radial Starburst (1 col) */}
          <BentoCell
            index={3}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel="Radial starburst visual"
            className={cn(
              "order-4 col-span-1 aspect-square border-b border-r sm:order-none",
              tokens.cell
            )}
          >
            <RadialStarburstGraphic
              uid={uid}
              interactive={interactive}
              reducedMotion={reducedMotion}
            />
          </BentoCell>

          {/* CELL 5: Leverage 20X + Diamond Lattice (2 cols) */}
          <BentoCell
            index={4}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            className={cn(
              "order-6 col-span-2 flex aspect-[2/1] flex-col justify-end border-b p-4 sm:order-none sm:border-r sm:p-6",
              tokens.cell
            )}
          >
            <DiamondLatticeGraphic uid={uid} />
            {interactive ? (
              <button
                type="button"
                onClick={handleCycleLeverage}
                aria-label={`${leverageLabel} ${activeLeverage}X — click to cycle leverage preset`}
                className="group relative z-10 flex w-fit flex-col items-start text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "mb-1.5 text-[10px] font-medium uppercase tracking-[0.1em] sm:text-[11px]",
                    tokens.mutedLabel
                  )}
                >
                  {leverageLabel}
                </span>
                <motion.div
                  key={activeLeverage}
                  initial={reducedMotion ? false : { opacity: 0.4, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "text-4xl font-semibold leading-none tracking-[0.04em] sm:text-5xl md:text-[58px]",
                    tokens.metric
                  )}
                >
                  <DottedZeroText value={`${activeLeverage}X`} />
                </motion.div>
              </button>
            ) : (
              <div className="relative z-10 flex flex-col items-start text-left">
                <span
                  className={cn(
                    "mb-1.5 text-[10px] font-medium uppercase tracking-[0.1em] sm:text-[11px]",
                    tokens.mutedLabel
                  )}
                >
                  {leverageLabel}
                </span>
                <div
                  className={cn(
                    "text-4xl font-semibold leading-none tracking-[0.04em] sm:text-5xl md:text-[58px]",
                    tokens.metric
                  )}
                >
                  <DottedZeroText value={`${activeLeverage}X`} />
                </div>
              </div>
            )}
          </BentoCell>

          {/* CELL 6: Pulse Price Oracle (1 col) */}
          <BentoCell
            index={5}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel={`${oracleLabel[0]} ${oracleLabel[1]}`}
            className={cn(
              "order-5 col-span-1 flex aspect-square items-center justify-center border-b p-4 sm:order-none sm:p-5",
              tokens.cell
            )}
          >
            <div
              className={cn(
                "relative z-10 text-center text-[11px] font-medium uppercase leading-[1.38] tracking-[0.08em] sm:text-[13px]",
                tokens.label
              )}
            >
              <div>{oracleLabel[0]}</div>
              <div>{oracleLabel[1]}</div>
            </div>
          </BentoCell>

          {/* CELL 7: Collateral USDC + Prism Coin Medallion (2 cols) */}
          <BentoCell
            index={6}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel={`${collateralLabel} ${displayCollateral}`}
            className={cn(
              "order-7 col-span-2 flex aspect-[2/1] items-end justify-between border-b p-4 sm:order-none sm:border-b-0 sm:border-r sm:p-6",
              tokens.cell
            )}
          >
            <div className="relative z-10 flex flex-col items-start text-left">
              <span
                className={cn(
                  "mb-1.5 text-[10px] font-medium uppercase tracking-[0.1em] sm:text-[11px]",
                  tokens.mutedLabel
                )}
              >
                {collateralLabel}
              </span>
              <div
                className={cn(
                  "text-4xl font-semibold leading-none tracking-[0.05em] sm:text-5xl md:text-[58px]",
                  tokens.metric
                )}
              >
                {displayCollateral}
              </div>
            </div>
            <div className="relative z-10 self-start">
              <CollateralCoinGraphic
                uid={uid}
                interactive={interactive}
                reducedMotion={reducedMotion}
              />
            </div>
          </BentoCell>

          {/* CELL 8: Predicate Based Orders (1 col) */}
          <BentoCell
            index={7}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel={`${ordersLabel[0]} ${ordersLabel[1]}`}
            className={cn(
              "order-8 col-span-1 flex aspect-square items-center justify-center border-r p-4 sm:order-none sm:p-5",
              tokens.cell
            )}
          >
            <div
              className={cn(
                "relative z-10 text-center text-[11px] font-medium uppercase leading-[1.38] tracking-[0.08em] sm:text-[13px]",
                tokens.label
              )}
            >
              <div>{ordersLabel[0]}</div>
              <div>{ordersLabel[1]}</div>
            </div>
          </BentoCell>

          {/* CELL 9: Perspective Wireframe Tunnel (1 col) */}
          <BentoCell
            index={8}
            interactive={interactive}
            reducedMotion={reducedMotion}
            isLight={tokens.isLight}
            ariaLabel="Architectural perspective frame graphic"
            className={cn(
              "order-9 col-span-1 aspect-square sm:order-none",
              tokens.cell
            )}
          >
            <PerspectiveTunnelGraphic
              uid={uid}
              interactive={interactive}
              reducedMotion={reducedMotion}
              bayFillClass={tokens.bayFill}
            />
          </BentoCell>
        </div>
      </section>
    );
  }
);

ProtocolBentoGrid.displayName = "ProtocolBentoGrid";

export { ProtocolBentoGrid as component, ProtocolBentoGrid as Component };
export default ProtocolBentoGrid;