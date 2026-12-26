"use client";

import * as React from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import { ArrowDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type ExportAccent = "ember" | "indigo" | "blue" | "violet" | "emerald";

export type ExportCardVariant = "default" | "rim-glow";

export type ExportStatus = "idle" | "exporting" | "exported";

export interface ExportStepCardProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Visual surface treatment: classic reference card or contoured bottom rim-glow card */
  variant?: ExportCardVariant;
  /** Eyebrow step label displayed above the heading */
  stepLabel?: string;
  /** Primary card heading */
  title?: string;
  /** Supporting description copy below the heading */
  description?: string;
  /** Short format label printed on the illustrated file card (e.g. "PPT", "MP4", "PDF") */
  fileLabel?: string;
  /** Color theme for the illustrated file card, export action orb, and contoured rim glow */
  accent?: ExportAccent;
  /** Enables hover lift, subtle glow shift, and click-to-export micro-interaction */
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
  glowCore: string;
  glowHot: string;
  glowMid: string;
  glowDeep: string;
  glowAmbient: string;
  rimLabel: string;
  rimBounce: string;
}

const ACCENT_PALETTES: Record<ExportAccent, AccentPalette> = {
  ember: {
    docStart: "#FF9A44",
    docMid: "#F95715",
    docEnd: "#C8230A",
    foldEnd: "#FFE2B8",
    foldShadow: "#7C1305",
    orbFrom: "#FFB35C",
    orbVia: "#F95715",
    orbTo: "#C8230A",
    orbShadow: "rgba(249, 87, 21, 0.50)",
    orbBorder: "rgba(255, 240, 214, 0.58)",
    ringStroke: "#FFF7E6",
    glowCore: "#FFF4DC",
    glowHot: "#FF9F38",
    glowMid: "#E6320B",
    glowDeep: "#6E0B04",
    glowAmbient: "rgba(230, 50, 11, 0.34)",
    rimLabel: "rgba(232, 172, 116, 0.85)",
    rimBounce: "rgba(255, 159, 56, 0.22)",
  },
  indigo: {
    docStart: "#858DFF",
    docMid: "#6D74FF",
    docEnd: "#5A60F6",
    foldEnd: "#D6DAFF",
    foldShadow: "#3B40B8",
    orbFrom: "#9198FF",
    orbVia: "#6D74FF",
    orbTo: "#5A5FF5",
    orbShadow: "rgba(99, 102, 241, 0.44)",
    orbBorder: "rgba(255, 255, 255, 0.50)",
    ringStroke: "#FFFFFF",
    glowCore: "#EEF0FF",
    glowHot: "#9AA1FF",
    glowMid: "#5B61F6",
    glowDeep: "#1E1B6E",
    glowAmbient: "rgba(91, 97, 246, 0.34)",
    rimLabel: "rgba(165, 171, 255, 0.85)",
    rimBounce: "rgba(154, 161, 255, 0.22)",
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
    orbShadow: "rgba(59, 130, 246, 0.44)",
    orbBorder: "rgba(255, 255, 255, 0.50)",
    ringStroke: "#FFFFFF",
    glowCore: "#EBF5FF",
    glowHot: "#7CC0FF",
    glowMid: "#2563EB",
    glowDeep: "#0F2666",
    glowAmbient: "rgba(37, 99, 235, 0.34)",
    rimLabel: "rgba(147, 197, 253, 0.85)",
    rimBounce: "rgba(124, 192, 255, 0.22)",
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
    orbShadow: "rgba(139, 92, 246, 0.44)",
    orbBorder: "rgba(255, 255, 255, 0.50)",
    ringStroke: "#FFFFFF",
    glowCore: "#F5EEFF",
    glowHot: "#C4A3FF",
    glowMid: "#7C3AED",
    glowDeep: "#2E1065",
    glowAmbient: "rgba(124, 58, 237, 0.34)",
    rimLabel: "rgba(196, 181, 253, 0.85)",
    rimBounce: "rgba(196, 163, 255, 0.22)",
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
    orbShadow: "rgba(16, 185, 129, 0.42)",
    orbBorder: "rgba(255, 255, 255, 0.50)",
    ringStroke: "#FFFFFF",
    glowCore: "#E8FFF6",
    glowHot: "#5CECB3",
    glowMid: "#059669",
    glowDeep: "#063D2B",
    glowAmbient: "rgba(5, 150, 105, 0.34)",
    rimLabel: "rgba(110, 231, 183, 0.85)",
    rimBounce: "rgba(92, 236, 179, 0.22)",
  },
};

// Lightweight cached 128x128 static noise texture to eliminate 8-bit OLED gradient banding
const STATIC_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128' viewBox='0 0 128 128'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='128' height='128' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

const SPRING_CRISP = {
  type: "spring" as const,
  stiffness: 340,
  damping: 28,
  mass: 0.9,
};

const GLOW_SPRING = {
  stiffness: 180,
  damping: 26,
  mass: 0.8,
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
    const [pulseKey, setPulseKey] = React.useState(0);
    const timersRef = React.useRef<number[]>([]);

    const isRimGlow = variant === "rim-glow";
    const palette = ACCENT_PALETTES[accent] ?? ACCENT_PALETTES.indigo;

    // Subtle horizontal glow shift following pointer inside the card
    const normalizedX = useMotionValue(0);
    const smoothShift = useSpring(normalizedX, GLOW_SPRING);
    const glowTranslateX = useTransform(smoothShift, [-0.5, 0.5], [-10, 10]);

    const clearTimers = React.useCallback(() => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    }, []);

    React.useEffect(() => {
      return () => clearTimers();
    }, [clearTimers]);

    // Reset interaction states cleanly if interactive is disabled dynamically
    React.useEffect(() => {
      if (!interactive) {
        clearTimers();
        setIsHovered(false);
        setStatus("idle");
        normalizedX.set(0);
      }
    }, [interactive, clearTimers, normalizedX]);

    const handlePointerMove = React.useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        if (isRimGlow && interactive && !prefersReducedMotion) {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
          normalizedX.set(Math.max(-0.5, Math.min(0.5, ratio)));
        }
        onMouseMove?.(e);
      },
      [isRimGlow, interactive, prefersReducedMotion, normalizedX, onMouseMove]
    );

    const handlePointerEnter = React.useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        if (interactive) setIsHovered(true);
        onMouseEnter?.(e);
      },
      [interactive, onMouseEnter]
    );

    const handlePointerLeave = React.useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        setIsHovered(false);
        normalizedX.set(0);
        onMouseLeave?.(e);
      },
      [normalizedX, onMouseLeave]
    );

    const handleTriggerExport = React.useCallback(() => {
      if (!interactive || status === "exporting") return;
      clearTimers();
      setStatus("exporting");
      setPulseKey((k) => k + 1);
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

    const activeEyebrow =
      status === "exporting"
        ? "EXPORTING..."
        : status === "exported"
        ? "EXPORTED"
        : stepLabel;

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
    const trayRimStrokeId = `${uid}-tray-rim-stroke`;
    const trayBounceFillId = `${uid}-tray-bounce-fill`;
    const trayHaloLightId = `${uid}-tray-halo-light`;
    const orbShadowGradId = `${uid}-orb-shadow`;
    const slotClipId = `${uid}-slot-clip`;

    const isExportActive = status === "exporting" || status === "exported";

    // Contoured U-arc twin-corner bottom rim glow (full-height layer, zero GPU top-edge wrap)
    const stageContouredGlow = React.useMemo(
      () =>
        [
          `radial-gradient(64% 68% at 4% 103%, ${palette.glowCore} 0%, ${palette.glowHot} 24%, ${palette.glowMid} 50%, ${palette.glowDeep} 74%, transparent 100%)`,
          `radial-gradient(64% 68% at 96% 103%, ${palette.glowCore} 0%, ${palette.glowHot} 24%, ${palette.glowMid} 50%, ${palette.glowDeep} 74%, transparent 100%)`,
          `radial-gradient(58% 34% at 50% 105%, ${palette.glowCore} 0%, ${palette.glowHot} 32%, ${palette.glowMid} 62%, transparent 94%)`,
          `linear-gradient(0deg, ${palette.glowCore} 0%, ${palette.glowHot} 5%, transparent 20%)`,
        ].join(", "),
      [palette]
    );

    return (
      <article
        ref={ref}
        onMouseMove={handlePointerMove}
        onMouseEnter={handlePointerEnter}
        onMouseLeave={handlePointerLeave}
        style={
          isRimGlow
            ? {
                backgroundColor: "#060608",
                borderColor: "rgba(255, 255, 255, 0.13)",
                boxShadow: isExportActive
                  ? `0 24px 68px -14px ${palette.glowAmbient}, inset 0 1px 0 rgba(255, 255, 255, 0.14)`
                  : `0 20px 56px -20px ${palette.glowAmbient}, inset 0 1px 0 rgba(255, 255, 255, 0.10)`,
              }
            : undefined
        }
        className={cn(
          "group relative w-full max-w-sm overflow-hidden rounded-3xl border p-3 font-sans antialiased",
          isRimGlow
            ? "text-white"
            : "border-border bg-card text-card-foreground shadow-sm",
          className
        )}
        {...props}
      >
        {/* Crisp 1px top specular catchlight on outer rim-glow card */}
        {isRimGlow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${palette.glowHot} 50%, transparent 100%)`,
              opacity: isExportActive ? 0.85 : 0.45,
            }}
          />
        )}

        {/* Top Illustration Stage */}
        <div
          style={
            isRimGlow
              ? {
                  backgroundColor: "#040406",
                  borderColor: "rgba(255, 255, 255, 0.11)",
                }
              : undefined
          }
          className={cn(
            "relative flex min-h-[224px] w-full items-center justify-center overflow-hidden rounded-2xl px-4 py-5",
            isRimGlow ? "border" : "bg-muted"
          )}
        >
          {/* Contoured Twin-Corner U-Arc Rim Glow inside the Stage */}
          {isRimGlow && (
            <>
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-8 inset-y-0"
                style={{
                  backgroundImage: stageContouredGlow,
                  backgroundRepeat: "no-repeat",
                  x: prefersReducedMotion ? 0 : glowTranslateX,
                  transformOrigin: "50% 100%",
                }}
                animate={{
                  opacity: isExportActive ? 1 : isHovered ? 0.96 : 0.9,
                  scaleY: prefersReducedMotion
                    ? 1
                    : isExportActive
                    ? 1.06
                    : isHovered
                    ? 1.03
                    : 1,
                }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Cached 128x128 static film grain to eliminate 8-bit OLED banding */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-overlay"
                style={{ backgroundImage: STATIC_GRAIN_URI }}
              />
            </>
          )}

          {/* Fixed-proportion inner frame so SVG tray and floating orb stay 100% aligned */}
          <div className="relative z-10 h-[186px] w-[228px] shrink-0">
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
                  <stop offset="0%" stopColor="#26262B" />
                  <stop offset="52%" stopColor="#151519" />
                  <stop offset="100%" stopColor="#0C0C10" />
                </linearGradient>

                {/* Directional physical bounce-light rim stroke on dark anodized tray */}
                <linearGradient
                  id={trayRimStrokeId}
                  x1="120"
                  y1="94"
                  x2="120"
                  y2="162"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
                  <stop offset="52%" stopColor={palette.glowMid} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={palette.glowHot} stopOpacity="0.72" />
                </linearGradient>

                {/* Subtle upward bounce light reflecting onto lower tray bevel */}
                <linearGradient
                  id={trayBounceFillId}
                  x1="120"
                  y1="162"
                  x2="120"
                  y2="122"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={palette.glowHot} stopOpacity="0.20" />
                  <stop offset="100%" stopColor={palette.glowMid} stopOpacity="0" />
                </linearGradient>

                {/* Soft contact shadow cast by floating orb onto tray front */}
                <radialGradient id={orbShadowGradId} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.48" />
                  <stop offset="65%" stopColor="#000000" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>

                {/* Clip region above the tray front lip so the document slides cleanly inside the slot */}
                <clipPath id={slotClipId}>
                  <rect x="40" y="-12" width="160" height="108" />
                </clipPath>
              </defs>

              {/* Soft outer beveled tray collar (light mode only; rim-glow uses clean ground shadow) */}
              {isRimGlow ? (
                <ellipse
                  cx="120"
                  cy="165"
                  rx="62"
                  ry="10"
                  fill={`url(#${orbShadowGradId})`}
                />
              ) : (
                <path
                  d="M 43 92 L 54 78 C 56 75.5 59 74 62.5 74 L 177.5 74 C 181 74 184 75.5 186 78 L 197 92 C 198.5 94 199 96.5 198.5 99 L 188 154 C 186.5 162 179.5 168 171 168 L 69 168 C 60.5 168 53.5 162 52 154 L 41.5 99 C 41 96.5 41.5 94 43 92 Z"
                  fill={`url(#${trayHaloLightId})`}
                  className="dark:opacity-20"
                />
              )}

              {/* Inner tray slot opening (recessed back lip) */}
              <path
                d="M 54 94 L 64 83 C 65.5 81.5 67.5 80.5 69.5 80.5 L 170.5 80.5 C 172.5 80.5 174.5 81.5 176 83 L 186 94 Z"
                fill={isRimGlow ? "#0A0A0D" : `url(#${slotGradId})`}
                stroke={isRimGlow ? "rgba(255, 255, 255, 0.08)" : undefined}
                strokeWidth={isRimGlow ? "0.75" : undefined}
                className={isRimGlow ? undefined : "dark:opacity-35"}
              />

              {/* Clipped Document Stack (slides smoothly into the tray slot) */}
              <g clipPath={`url(#${slotClipId})`}>
                {/* Back paper sheet */}
                <motion.g
                  animate={backSheetAnimate}
                  transition={SPRING_CRISP}
                  style={{
                    transformOrigin: "124px 96px",
                    transformBox: "view-box",
                  }}
                >
                  <rect
                    x="74"
                    y="19"
                    width="96"
                    height="92"
                    rx="13"
                    fill={isRimGlow ? "#17171C" : undefined}
                    stroke={isRimGlow ? "rgba(255, 255, 255, 0.16)" : undefined}
                    className={isRimGlow ? undefined : "fill-card stroke-border"}
                    strokeWidth="1.25"
                  />
                </motion.g>

                {/* Front Accent Document Card with Folded Corner */}
                <motion.g
                  animate={docAnimate}
                  transition={SPRING_CRISP}
                  style={{
                    transformOrigin: "118px 96px",
                    transformBox: "view-box",
                  }}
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
                    fillOpacity="0.24"
                  />

                  {/* Folded dog-ear corner flap */}
                  <path
                    d="M 140 27.5 C 141.5 28.2 142.9 29.1 144.1 30.3 L 163.7 49.9 C 164.9 51.1 165.8 52.5 166.5 54 L 150 54 C 144.477 54 140 49.5228 140 44 Z"
                    fill={`url(#${foldGradId})`}
                  />

                  {/* File Format Label (e.g. PPT) */}
                  <text
                    x="80"
                    y="54"
                    fill="#FFFFFF"
                    fontSize="13.5"
                    fontWeight="600"
                    letterSpacing="0.01em"
                    fontFamily="ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
                  >
                    {sanitizedFileLabel}
                  </text>

                  {/* Miniature slide layout placeholder bars */}
                  <rect
                    x="80"
                    y="66"
                    width="36"
                    height="5.5"
                    rx="2.75"
                    fill="#FFFFFF"
                    fillOpacity="0.30"
                  />
                  <rect
                    x="80"
                    y="76"
                    width="58"
                    height="4.5"
                    rx="2.25"
                    fill="#FFFFFF"
                    fillOpacity="0.18"
                  />
                </motion.g>
              </g>

              {/* Front 3D Ceramic / Anodized Tray Face */}
              {isRimGlow ? (
                <>
                  <path
                    d="M 54 94 L 186 94 L 178.5 149 C 177.5 156.5 171 162 163.5 162 L 76.5 162 C 69 162 62.5 156.5 61.5 149 Z"
                    fill={`url(#${trayFrontDarkId})`}
                  />
                  {/* Upward warm bounce light kissing the lower bevel */}
                  <path
                    d="M 54 94 L 186 94 L 178.5 149 C 177.5 156.5 171 162 163.5 162 L 76.5 162 C 69 162 62.5 156.5 61.5 149 Z"
                    fill={`url(#${trayBounceFillId})`}
                    stroke={`url(#${trayRimStrokeId})`}
                    strokeWidth="1.2"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M 54 94 L 186 94 L 178.5 149 C 177.5 156.5 171 162 163.5 162 L 76.5 162 C 69 162 62.5 156.5 61.5 149 Z"
                    fill={`url(#${trayFrontLightId})`}
                    stroke="#E4E6EB"
                    strokeWidth="1"
                    className="dark:hidden"
                  />
                  <path
                    d="M 54 94 L 186 94 L 178.5 149 C 177.5 156.5 171 162 163.5 162 L 76.5 162 C 69 162 62.5 156.5 61.5 149 Z"
                    fill={`url(#${trayFrontDarkId})`}
                    stroke="#3F3F46"
                    strokeWidth="1"
                    className="hidden dark:block"
                  />
                </>
              )}

              {/* Crisp specular top rim line on the front tray lip */}
              <line
                x1="56"
                y1="95"
                x2="184"
                y2="95"
                stroke={isRimGlow ? palette.glowCore : "#FFFFFF"}
                strokeOpacity={isRimGlow ? "0.62" : "0.9"}
                strokeWidth="1.5"
                strokeLinecap="round"
                className={isRimGlow ? undefined : "dark:opacity-25"}
              />

              {/* Soft contact shadow cast by the floating orb onto the tray */}
              <ellipse
                cx="120"
                cy="155"
                rx="30"
                ry="11"
                fill={`url(#${orbShadowGradId})`}
                opacity={isRimGlow ? 0.72 : 0.22}
              />
            </svg>

            {/* Static positioning wrapper separated from Framer Motion transforms */}
            <div className="absolute bottom-[14px] left-1/2 -translate-x-1/2">
              {/* Single expanding pulse ring triggered once per export click */}
              {!prefersReducedMotion && pulseKey > 0 && (
                <motion.span
                  key={pulseKey}
                  aria-hidden="true"
                  initial={{ scale: 1, opacity: 0.72 }}
                  animate={{ scale: 1.62, opacity: 0 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  style={{ borderColor: palette.glowCore }}
                  className="pointer-events-none absolute inset-0 rounded-full border-2"
                />
              )}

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
                    ? `0 0 0 1px ${palette.orbBorder}, 0 14px 32px -2px ${palette.orbShadow}, inset 0 1.5px 1.5px ${palette.orbBorder}`
                    : `0 12px 24px -4px ${palette.orbShadow}, inset 0 1.5px 1px ${palette.orbBorder}`,
                }}
                className={cn(
                  "relative flex h-14 w-14 items-center justify-center rounded-full text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isRimGlow
                    ? "focus-visible:ring-offset-black"
                    : "focus-visible:ring-offset-muted",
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
                      opacity: status === "idle" ? 0 : 0.9,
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
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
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
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }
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

        {/* Subtle ambient reflection below stage into clean obsidian copy area */}
        {isRimGlow && (
          <div
            aria-hidden="true"
            className="pointer-events-none mx-auto -mt-px h-5 w-4/5"
            style={{
              background: `radial-gradient(50% 100% at 50% 0%, ${palette.rimBounce} 0%, transparent 100%)`,
            }}
          />
        )}

        {/* Bottom Text Block — minimal, clean editorial typography */}
        <div
          className={cn(
            "relative z-10 px-4 pb-5 text-center",
            isRimGlow ? "pt-1" : "pt-5"
          )}
        >
          <div className="flex h-4 items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={activeEyebrow}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 3 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }
                }
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                style={isRimGlow ? { color: palette.rimLabel } : undefined}
                className={cn(
                  "text-xs font-medium uppercase tracking-widest tabular-nums",
                  !isRimGlow && "text-muted-foreground"
                )}
              >
                {activeEyebrow}
              </motion.p>
            </AnimatePresence>
          </div>
          <h3
            className={cn(
              "mt-1.5 text-base font-medium tracking-tight",
              isRimGlow ? "text-white" : "text-foreground"
            )}
          >
            {title}
          </h3>
          <p
            style={
              isRimGlow ? { color: "rgba(255, 255, 255, 0.58)" } : undefined
            }
            className={cn(
              "mx-auto mt-1.5 max-w-[238px] text-xs leading-relaxed",
              !isRimGlow && "text-muted-foreground"
            )}
          >
            {description}
          </p>
        </div>
      </article>
    );
  }
);

ExportStepCard.displayName = "ExportStepCard";

export { ExportStepCard, ExportStepCard as component, ExportStepCard as Component };
export default ExportStepCard; 
