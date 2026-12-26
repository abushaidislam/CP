"use client";

import * as React from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useMotionTemplate,
  useReducedMotion,
} from "framer-motion";
import { ArrowDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type ExportAccent = "indigo" | "blue" | "violet" | "emerald";

export type ExportCardVariant = "default" | "rim-glow";

export type ExportStatus = "idle" | "exporting" | "exported";

export interface ExportStepCardProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Visual surface treatment: classic reference card or optical rim-glow bezel */
  variant?: ExportCardVariant;
  /** Eyebrow step label displayed above the heading */
  stepLabel?: string;
  /** Primary card heading */
  title?: string;
  /** Supporting description copy below the heading */
  description?: string;
  /** Short format label printed on the illustrated file card (e.g. "PPT", "MP4", "PDF") */
  fileLabel?: string;
  /** Color theme for the illustrated file card, export action orb, and rim glow */
  accent?: ExportAccent;
  /** Enables hover lift, cursor rim-light tracking, and click-to-export micro-interaction */
  interactive?: boolean;
  /** Accessible label for the export action button */
  exportButtonLabel?: string;
  /** Optional callback fired when the user triggers an export */
  onExport?: () => void;
}

interface AccentPalette {
  docStart: string;
  docMid: string;
  docEnd: string;
  foldEnd: string;
  foldShadow: string;
  orbFrom: string;
  orbVia: string;
  orbTo: string;
  orbShadow: string;
  orbBorder: string;
  ringStroke: string;
  rimPeak: string;
  rimMid: string;
  rimAmbient: string;
  rimWash: string;
}

const ACCENT_PALETTES: Record<ExportAccent, AccentPalette> = {
  indigo: {
    docStart: "#858DFF",
    docMid: "#6D74FF",
    docEnd: "#5A60F6",
    foldEnd: "#D6DAFF",
    foldShadow: "#3B40B8",
    orbFrom: "#9198FF",
    orbVia: "#6D74FF",
    orbTo: "#5A5FF5",
    orbShadow: "rgba(99, 102, 241, 0.36)",
    orbBorder: "rgba(255, 255, 255, 0.45)",
    ringStroke: "#FFFFFF",
    rimPeak: "rgba(129, 140, 248, 0.95)",
    rimMid: "rgba(99, 102, 241, 0.42)",
    rimAmbient: "rgba(99, 102, 241, 0.24)",
    rimWash: "rgba(99, 102, 241, 0.10)",
  },
  blue: {
    docStart: "#60A5FA",
    docMid: "#3B82F6",
    docEnd: "#2563EB",
    foldEnd: "#DBEAFE",
    foldShadow: "#1D4ED8",
    orbFrom: "#74B3FF",
    orbVia: "#3B82F6",
    orbTo: "#2563EB",
    orbShadow: "rgba(59, 130, 246, 0.36)",
    orbBorder: "rgba(255, 255, 255, 0.45)",
    ringStroke: "#FFFFFF",
    rimPeak: "rgba(96, 165, 250, 0.95)",
    rimMid: "rgba(59, 130, 246, 0.42)",
    rimAmbient: "rgba(59, 130, 246, 0.24)",
    rimWash: "rgba(59, 130, 246, 0.10)",
  },
  violet: {
    docStart: "#A78BFA",
    docMid: "#8B5CF6",
    docEnd: "#7C3AED",
    foldEnd: "#EDE9FE",
    foldShadow: "#5B21B6",
    orbFrom: "#B79CFF",
    orbVia: "#8B5CF6",
    orbTo: "#7C3AED",
    orbShadow: "rgba(139, 92, 246, 0.36)",
    orbBorder: "rgba(255, 255, 255, 0.45)",
    ringStroke: "#FFFFFF",
    rimPeak: "rgba(167, 139, 250, 0.95)",
    rimMid: "rgba(139, 92, 246, 0.42)",
    rimAmbient: "rgba(139, 92, 246, 0.24)",
    rimWash: "rgba(139, 92, 246, 0.10)",
  },
  emerald: {
    docStart: "#34D399",
    docMid: "#10B981",
    docEnd: "#059669",
    foldEnd: "#D1FAE5",
    foldShadow: "#047857",
    orbFrom: "#4ADEA8",
    orbVia: "#10B981",
    orbTo: "#059669",
    orbShadow: "rgba(16, 185, 129, 0.34)",
    orbBorder: "rgba(255, 255, 255, 0.45)",
    ringStroke: "#FFFFFF",
    rimPeak: "rgba(52, 211, 153, 0.95)",
    rimMid: "rgba(16, 185, 129, 0.42)",
    rimAmbient: "rgba(16, 185, 129, 0.24)",
    rimWash: "rgba(16, 185, 129, 0.10)",
  },
};

const SPRING_CRISP = {
  type: "spring" as const,
  stiffness: 340,
  damping: 28,
  mass: 0.9,
};

const POINTER_SPRING = {
  stiffness: 260,
  damping: 30,
  mass: 0.6,
};

const ExportStepCard = React.forwardRef<HTMLElement, ExportStepCardProps>(
  (
    {
      variant = "default",
      stepLabel = "STEP 3",
      title = "Export and Share",
      description = "Export your video in the best quality and share it on your social media or website.",
      fileLabel = "PPT",
      accent = "indigo",
      interactive = true,
      exportButtonLabel = "Export file",
      onExport,
      className,
      onMouseMove,
      onMouseEnter,
      onMouseLeave,
      ...props
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const rawId = React.useId();
    const uid = React.useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ""), [rawId]);

    const [isHovered, setIsHovered] = React.useState(false);
    const [status, setStatus] = React.useState<ExportStatus>("idle");
    const timersRef = React.useRef<number[]>([]);

    const isRimGlow = variant === "rim-glow";
    const palette = ACCENT_PALETTES[accent] ?? ACCENT_PALETTES.indigo;

    // Zero-rerender pointer tracking for optical rim glow
    const pointerX = useMotionValue(190);
    const pointerY = useMotionValue(120);
    const smoothX = useSpring(pointerX, POINTER_SPRING);
    const smoothY = useSpring(pointerY, POINTER_SPRING);

    const rimSpotlight = useMotionTemplate`radial-gradient(240px circle at ${smoothX}px ${smoothY}px, ${palette.rimPeak} 0%, ${palette.rimMid} 42%, transparent 74%)`;
    const innerWash = useMotionTemplate`radial-gradient(260px circle at ${smoothX}px ${smoothY}px, ${palette.rimWash} 0%, transparent 72%)`;

    const clearTimers = React.useCallback(() => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    }, []);

    React.useEffect(() => {
      return () => clearTimers();
    }, [clearTimers]);

    const handlePointerMove = React.useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        if (isRimGlow && interactive && !prefersReducedMotion) {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerX.set(e.clientX - rect.left);
          pointerY.set(e.clientY - rect.top);
        }
        onMouseMove?.(e);
      },
      [isRimGlow, interactive, prefersReducedMotion, pointerX, pointerY, onMouseMove]
    );

    const handlePointerEnter = React.useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        if (interactive) {
          setIsHovered(true);
          if (isRimGlow && !prefersReducedMotion) {
            const rect = e.currentTarget.getBoundingClientRect();
            pointerX.set(e.clientX - rect.left);
            pointerY.set(e.clientY - rect.top);
          }
        }
        onMouseEnter?.(e);
      },
      [interactive, isRimGlow, prefersReducedMotion, pointerX, pointerY, onMouseEnter]
    );

    const handlePointerLeave = React.useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        setIsHovered(false);
        onMouseLeave?.(e);
      },
      [onMouseLeave]
    );

    const handleTriggerExport = React.useCallback(() => {
      if (!interactive || status === "exporting") return;
      clearTimers();
      setStatus("exporting");
      onExport?.();

      const completeDelay = prefersReducedMotion ? 260 : 780;
      const resetDelay = prefersReducedMotion ? 1600 : 2500;

      const t1 = window.setTimeout(() => {
        setStatus("exported");
      }, completeDelay);

      const t2 = window.setTimeout(() => {
        setStatus("idle");
      }, resetDelay);

      timersRef.current.push(t1, t2);
    }, [interactive, status, clearTimers, onExport, prefersReducedMotion]);

    const sanitizedFileLabel = (fileLabel || "PPT").trim().slice(0, 5).toUpperCase();

    const docAnimate = React.useMemo(() => {
      if (prefersReducedMotion) {
        return {
          y: status === "exporting" ? 4 : 0,
          rotate: 0,
          opacity: status === "exporting" ? 0.72 : 1,
        };
      }
      if (status === "exporting") {
        return { y: 42, rotate: 0, opacity: 0.9 };
      }
      if (status === "exported") {
        return { y: -4, rotate: 0, opacity: 1 };
      }
      if (interactive && isHovered) {
        return { y: -7, rotate: -1.5, opacity: 1 };
      }
      return { y: 0, rotate: 0, opacity: 1 };
    }, [prefersReducedMotion, status, interactive, isHovered]);

    const backSheetAnimate = React.useMemo(() => {
      if (prefersReducedMotion) {
        return { x: 0, y: 0, rotate: 0 };
      }
      if (status === "exporting") {
        return { x: 0, y: 14, rotate: 0 };
      }
      if (interactive && isHovered) {
        return { x: 3, y: -4, rotate: 2.2 };
      }
      return { x: 0, y: 0, rotate: 0 };
    }, [prefersReducedMotion, status, interactive, isHovered]);

    const docGradId = `${uid}-doc-grad`;
    const foldGradId = `${uid}-fold-grad`;
    const slotGradId = `${uid}-slot-grad`;
    const trayFrontLightId = `${uid}-tray-front-light`;
    const trayFrontDarkId = `${uid}-tray-front-dark`;
    const trayHaloLightId = `${uid}-tray-halo-light`;
    const slotClipId = `${uid}-slot-clip`;

    const isExportActive = status === "exporting" || status === "exported";

    return (
      <article
        ref={ref}
        onMouseMove={handlePointerMove}
        onMouseEnter={handlePointerEnter}
        onMouseLeave={handlePointerLeave}
        style={
          isRimGlow
            ? {
                boxShadow: isExportActive
                  ? `0 0 0 1px ${palette.rimMid}, 0 20px 44px -16px ${palette.rimAmbient}`
                  : `0 16px 36px -18px ${palette.rimAmbient}`,
              }
            : undefined
        }
        className={cn(
          "group relative w-full max-w-sm rounded-3xl text-card-foreground",
          isRimGlow
            ? "p-px bg-border"
            : "border border-border bg-card p-3 shadow-sm",
          className
        )}
        {...props}
      >
        {/* Rim Glow Layers (rendered strictly for rim-glow variant) */}
        {isRimGlow && (
          <>
            {/* Resting directional top-edge & bottom-edge optical rim accent */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-3xl"
              style={{
                background: `linear-gradient(180deg, ${palette.rimPeak} 0%, ${palette.rimMid} 24%, transparent 56%, ${palette.rimAmbient} 100%)`,
                opacity: isExportActive ? 1 : 0.72,
              }}
            />

            {/* Zero-rerender cursor-tracking specular rim highlight */}
            {interactive && !prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-3xl"
                style={{ background: rimSpotlight }}
                animate={{
                  opacity: isHovered || isExportActive ? 1 : 0,
                }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />
            )}

            {/* Export-triggered perimeter rim pulse */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px rounded-3xl"
              style={{
                boxShadow: `0 0 24px -2px ${palette.rimMid}`,
              }}
              initial={false}
              animate={{
                opacity: isExportActive ? 1 : isHovered ? 0.55 : 0.22,
              }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            />
          </>
        )}

        {/* Inner Card Surface */}
        <div
          className={cn(
            "relative overflow-hidden",
            isRimGlow && "rounded-[23px] bg-card p-3"
          )}
        >
          {/* Crisp 1px top specular catchlight on inner surface */}
          {isRimGlow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-8 top-0 h-px"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${palette.rimPeak} 50%, transparent 100%)`,
                opacity: isExportActive ? 0.95 : 0.65,
              }}
            />
          )}

          {/* Subtle cursor-following internal surface wash */}
          {isRimGlow && interactive && !prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[23px]"
              style={{ background: innerWash }}
              animate={{ opacity: isHovered ? 1 : 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            />
          )}

          {/* Top Illustration Stage */}
          <div
            className={cn(
              "relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-muted px-6 py-4",
              isRimGlow && "ring-1 ring-border"
            )}
          >
            {/* Subtle top-edge rim sheen inside the illustration stage */}
            {isRimGlow && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-0 h-px"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${palette.rimMid} 50%, transparent 100%)`,
                }}
              />
            )}

            <div className="relative aspect-[240/196] w-full max-w-[236px]">
              <svg
                viewBox="0 0 240 196"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="h-full w-full select-none overflow-visible"
              >
                <defs>
                  <linearGradient
                    id={docGradId}
                    x1="66"
                    y1="26"
                    x2="164"
                    y2="112"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor={palette.docStart} />
                    <stop offset="52%" stopColor={palette.docMid} />
                    <stop offset="100%" stopColor={palette.docEnd} />
                  </linearGradient>

                  <linearGradient
                    id={foldGradId}
                    x1="142"
                    y1="30"
                    x2="162"
                    y2="52"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="100%" stopColor={palette.foldEnd} />
                  </linearGradient>

                  <linearGradient
                    id={slotGradId}
                    x1="120"
                    y1="82"
                    x2="120"
                    y2="98"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#D4D8E0" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#ECEEF2" stopOpacity="0.7" />
                  </linearGradient>

                  <linearGradient
                    id={trayHaloLightId}
                    x1="120"
                    y1="72"
                    x2="120"
                    y2="166"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#E5E7EB" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#E5E7EB" stopOpacity="0.25" />
                  </linearGradient>

                  <linearGradient
                    id={trayFrontLightId}
                    x1="120"
                    y1="92"
                    x2="120"
                    y2="162"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="48%" stopColor="#F5F6F8" />
                    <stop offset="100%" stopColor="#ECEEF1" />
                  </linearGradient>

                  <linearGradient
                    id={trayFrontDarkId}
                    x1="120"
                    y1="92"
                    x2="120"
                    y2="162"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#3F3F46" />
                    <stop offset="55%" stopColor="#27272A" />
                    <stop offset="100%" stopColor="#18181B" />
                  </linearGradient>

                  {/* Clip region above the tray front lip so the document slides cleanly inside the slot */}
                  <clipPath id={slotClipId}>
                    <rect x="40" y="0" width="160" height="96" />
                  </clipPath>
                </defs>

                {/* Soft outer beveled tray collar */}
                <path
                  d="M 43 92 L 54 78 C 56 75.5 59 74 62.5 74 L 177.5 74 C 181 74 184 75.5 186 78 L 197 92 C 198.5 94 199 96.5 198.5 99 L 188 154 C 186.5 162 179.5 168 171 168 L 69 168 C 60.5 168 53.5 162 52 154 L 41.5 99 C 41 96.5 41.5 94 43 92 Z"
                  fill={`url(#${trayHaloLightId})`}
                  className="dark:opacity-20"
                />

                {/* Inner tray slot opening (recessed back lip) */}
                <path
                  d="M 54 94 L 64 83 C 65.5 81.5 67.5 80.5 69.5 80.5 L 170.5 80.5 C 172.5 80.5 174.5 81.5 176 83 L 186 94 Z"
                  fill={`url(#${slotGradId})`}
                  className="dark:opacity-35"
                />

                {/* Clipped Document Stack (slides smoothly into the tray slot) */}
                <g clipPath={`url(#${slotClipId})`}>
                  {/* Back white paper sheet */}
                  <motion.g
                    animate={backSheetAnimate}
                    transition={SPRING_CRISP}
                    style={{ transformOrigin: "124px 96px" }}
                  >
                    <rect
                      x="74"
                      y="19"
                      width="96"
                      height="92"
                      rx="13"
                      className="fill-card stroke-border"
                      strokeWidth="1.25"
                    />
                  </motion.g>

                  {/* Front Accent Document Card with Folded Corner */}
                  <motion.g
                    animate={docAnimate}
                    transition={SPRING_CRISP}
                    style={{ transformOrigin: "118px 96px" }}
                  >
                    {/* Main document body with clipped top-right dog-ear */}
                    <path
                      d="M 68 38 C 68 31.3726 73.3726 26 80 26 L 136 26 C 139.2 26 142.2 27.3 144.4 29.6 L 164.4 49.6 C 166.7 51.8 168 54.8 168 58 L 168 106 C 168 110.4 164.4 114 160 114 L 76 114 C 71.6 114 68 110.4 68 106 Z"
                      fill={`url(#${docGradId})`}
                    />

                    {/* Specular inner rim highlight on document */}
                    <path
                      d="M 68.75 38 C 68.75 31.7868 73.7868 26.75 80 26.75 L 135.8 26.75 C 138.8 26.75 141.7 27.95 143.8 30.1 L 163.9 50.2 C 166.05 52.3 167.25 55.2 167.25 58.2 L 167.25 106"
                      stroke="#FFFFFF"
                      strokeOpacity={isRimGlow ? "0.52" : "0.34"}
                      strokeWidth="1.2"
                      fill="none"
                    />

                    {/* Fold cast shadow on the document surface */}
                    <path
                      d="M 139 30 L 139 46 C 139 51.5 143.5 56 149 56 L 166 56 L 164.5 52 L 143 30 Z"
                      fill={palette.foldShadow}
                      fillOpacity="0.22"
                    />

                    {/* Folded dog-ear corner flap */}
                    <path
                      d="M 140 27.5 C 141.5 28.2 142.9 29.1 144.1 30.3 L 163.7 49.9 C 164.9 51.1 165.8 52.5 166.5 54 L 150 54 C 144.477 54 140 49.5228 140 44 Z"
                      fill={`url(#${foldGradId})`}
                    />

                    {/* File Format Label (e.g. PPT) */}
                    <text
                      x="80"
                      y="55"
                      fill="#FFFFFF"
                      fontSize="15"
                      fontWeight="700"
                      letterSpacing="-0.02em"
                      fontFamily="ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
                    >
                      {sanitizedFileLabel}
                    </text>

                    {/* Minimal content placeholder bar below label */}
                    <rect
                      x="80"
                      y="66"
                      width="36"
                      height="6"
                      rx="3"
                      fill="#FFFFFF"
                      fillOpacity="0.28"
                    />
                  </motion.g>
                </g>

                {/* Front 3D Ceramic Tray Face (Light Mode) */}
                <path
                  d="M 54 94 L 186 94 L 178.5 149 C 177.5 156.5 171 162 163.5 162 L 76.5 162 C 69 162 62.5 156.5 61.5 149 Z"
                  fill={`url(#${trayFrontLightId})`}
                  stroke="#E4E6EB"
                  strokeWidth="1"
                  className="dark:hidden"
                />

                {/* Front 3D Ceramic Tray Face (Dark Mode) */}
                <path
                  d="M 54 94 L 186 94 L 178.5 149 C 177.5 156.5 171 162 163.5 162 L 76.5 162 C 69 162 62.5 156.5 61.5 149 Z"
                  fill={`url(#${trayFrontDarkId})`}
                  stroke="#3F3F46"
                  strokeWidth="1"
                  className="hidden dark:block"
                />

                {/* Crisp specular top rim line on the front tray lip */}
                <line
                  x1="56"
                  y1="95"
                  x2="184"
                  y2="95"
                  stroke={isRimGlow ? palette.docStart : "#FFFFFF"}
                  strokeOpacity={isRimGlow ? "0.65" : "0.9"}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  className={isRimGlow ? "dark:opacity-80" : "dark:opacity-25"}
                />
              </svg>

              {/* Static positioning wrapper separated from Framer Motion transforms */}
              <div className="absolute bottom-[8%] left-1/2 -translate-x-1/2">
                <motion.button
                  type="button"
                  onClick={handleTriggerExport}
                  disabled={!interactive}
                  aria-label={
                    status === "exported"
                      ? "Export complete"
                      : status === "exporting"
                      ? "Exporting file"
                      : exportButtonLabel
                  }
                  aria-live="polite"
                  whileHover={
                    interactive && !prefersReducedMotion
                      ? { scale: 1.05 }
                      : undefined
                  }
                  whileTap={
                    interactive && !prefersReducedMotion
                      ? { scale: 0.94 }
                      : undefined
                  }
                  transition={SPRING_CRISP}
                  style={{
                    background: `linear-gradient(155deg, ${palette.orbFrom} 0%, ${palette.orbVia} 52%, ${palette.orbTo} 100%)`,
                    boxShadow: isRimGlow
                      ? `0 0 0 1px ${palette.orbBorder}, 0 14px 28px -4px ${palette.orbShadow}, inset 0 1.5px 1px ${palette.orbBorder}`
                      : `0 12px 24px -4px ${palette.orbShadow}, inset 0 1.5px 1px ${palette.orbBorder}`,
                  }}
                  className={cn(
                    "relative flex h-14 w-14 items-center justify-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted",
                    interactive ? "cursor-pointer" : "cursor-default"
                  )}
                >
                  {/* Circular Export Progress Ring */}
                  <svg
                    viewBox="0 0 56 56"
                    className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                    aria-hidden="true"
                  >
                    <motion.circle
                      cx="28"
                      cy="28"
                      r="25"
                      fill="none"
                      stroke={palette.ringStroke}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray={157.08}
                      initial={false}
                      animate={{
                        strokeDashoffset:
                          status === "exporting"
                            ? 0
                            : status === "exported"
                            ? 0
                            : 157.08,
                        opacity: status === "idle" ? 0 : 0.85,
                      }}
                      transition={{
                        duration: prefersReducedMotion
                          ? 0.15
                          : status === "exporting"
                          ? 0.72
                          : 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  </svg>

                  {/* Animated Arrow / Check Icon */}
                  <AnimatePresence mode="wait" initial={false}>
                    {status === "exported" ? (
                      <motion.span
                        key="check"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.65, y: 3 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.75 }
                        }
                        transition={SPRING_CRISP}
                        className="flex items-center justify-center"
                      >
                        <Check className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="arrow"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: -4 }
                        }
                        animate={{
                          opacity: 1,
                          y: prefersReducedMotion
                            ? 0
                            : status === "exporting"
                            ? 3
                            : interactive && isHovered
                            ? 2
                            : 0,
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 6 }
                        }
                        transition={SPRING_CRISP}
                        className="flex items-center justify-center"
                      >
                        <ArrowDown className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Bottom Text Block */}
          <div className="px-5 pb-7 pt-6 text-center">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground tabular-nums">
              {stepLabel}
            </p>
            <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground">
              {title}
            </h3>
            <p className="mx-auto mt-2.5 max-w-[270px] text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>
        </div>
      </article>
    );
  }
);

ExportStepCard.displayName = "ExportStepCard";

export { ExportStepCard, ExportStepCard as component, ExportStepCard as Component };
export default ExportStepCard;
