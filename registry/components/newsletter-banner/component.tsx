"use client";

import React, { useId, useReducer, useRef, useEffect, useCallback } from "react";
import {
  LazyMotion,
  domMax,
  m,
  AnimatePresence,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from "framer-motion";
import { ArrowUpRight, Check, Loader2, Mail, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*                               Types & Presets                              */
/* -------------------------------------------------------------------------- */

export type NewsletterAccentPreset =
  | "electric-violet"
  | "cobalt-sky"
  | "obsidian-indigo"
  | "emerald-aurora"
  | "sunset-coral"
  | "crimson-rose"
  | "midnight-noir";

export interface NewsletterBannerProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onSubmit" | "onError"> {
  /** First line of the display headline */
  headlineTop?: string;
  /** Lead-in word before the italic serif accent on the second line */
  headlineLead?: string;
  /** Editorial italic serif accent word on the second line */
  headlineItalic?: string;
  /** Closing word after the italic serif accent on the second line */
  headlineSuffix?: string;
  /** Supporting subheading copy below the headline */
  description?: string;
  /** Primary CTA button text */
  ctaLabel?: string;
  /** Email input placeholder when interactive inline form opens */
  inputPlaceholder?: string;
  /** Submit button label inside the inline email form */
  submitLabel?: string;
  /** First line of the display headline shown after submission */
  successHeadlineTop?: string;
  /** Lead-in word before the italic serif accent on the second line after submission */
  successHeadlineLead?: string;
  /** Editorial italic serif accent word shown after submission */
  successHeadlineItalic?: string;
  /** Supporting subheading copy shown after submission */
  successDescription?: string;
  /** Legacy fallback confirmation copy */
  successMessage?: string;
  /** Label for the subtle reset affordance in the success state */
  resetLabel?: string;
  /** Color atmosphere preset for the luminous gradient backdrop */
  accentPreset?: NewsletterAccentPreset;
  /** Corner border radius in pixels for the banner container (0–48) */
  borderRadius?: number;
  /** When true, clicking the CTA opens both side envelopes and morphs symmetrically into a glass email capsule */
  interactiveForm?: boolean;
  /** Start with the inline form already expanded */
  defaultOpen?: boolean;
  /** Optional external link when interactiveForm is false */
  href?: string;
  /** Optional callback invoked on valid email submission */
  onSubscribe?: (email: string) => void | Promise<void>;
  /** Optional callback fired after a successful subscription */
  onSuccess?: (email: string) => void;
  /** Optional callback fired when submission fails */
  onError?: (error: Error) => void;
  /** Allow clicking the sealed envelope, reset pill, or pressing Escape in success state to reset */
  allowReset?: boolean;
  /** Optional callback invoked when CTA is clicked */
  onCtaClick?: () => void;
}

interface PresetTheme {
  baseBg: string;
  gradientLayers: string;
  ambientShadow: string;
  headlineShadow: string;
  envelopeShadowColor: string;
  paperTintTop: string;
  paperTintBottom: string;
  creaseColor: string;
  submitInk: string;
}

const PRESET_STYLES: Record<NewsletterAccentPreset, PresetTheme> = {
  "electric-violet": {
    baseBg: "#3912FF",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(235, 229, 255, 0.96) 0%, rgba(190, 174, 255, 0.72) 28%, rgba(112, 82, 255, 0.22) 56%, rgba(57, 18, 255, 0) 78%)",
      "linear-gradient(180deg, rgba(194, 181, 255, 0.92) 0%, rgba(138, 114, 255, 0.5) 18%, rgba(72, 34, 255, 0.12) 38%, rgba(57, 18, 255, 0) 54%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(176, 160, 255, 0.56) 0%, rgba(70, 32, 255, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #2B08F5 0%, #3E16FF 48%, #512CFF 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(64, 34, 255, 0.34), 0 18px 38px -14px rgba(64, 34, 255, 0.2)",
    headlineShadow: "0 2px 22px rgba(26, 8, 120, 0.24)",
    envelopeShadowColor: "#462A85",
    paperTintTop: "#D9CDF0",
    paperTintBottom: "#EFE6FA",
    creaseColor: "#BFAAD9",
    submitInk: "#1B0B6E",
  },
  "cobalt-sky": {
    baseBg: "#1640F2",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(218, 238, 255, 0.95) 0%, rgba(142, 192, 255, 0.68) 30%, rgba(44, 108, 255, 0.2) 56%, rgba(22, 64, 242, 0) 78%)",
      "linear-gradient(180deg, rgba(172, 214, 255, 0.88) 0%, rgba(96, 156, 255, 0.44) 18%, rgba(22, 64, 242, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(146, 198, 255, 0.52) 0%, rgba(22, 64, 242, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #0E30D6 0%, #1B47F5 48%, #3466FF 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(22, 64, 242, 0.32), 0 18px 38px -14px rgba(22, 64, 242, 0.18)",
    headlineShadow: "0 2px 22px rgba(10, 28, 120, 0.24)",
    envelopeShadowColor: "#1F4391",
    paperTintTop: "#CCE0F7",
    paperTintBottom: "#EAF2FC",
    creaseColor: "#ADC6EB",
    submitInk: "#0C257A",
  },
  "obsidian-indigo": {
    baseBg: "#15122E",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(178, 166, 255, 0.44) 0%, rgba(96, 78, 194, 0.26) 34%, rgba(21, 18, 46, 0) 76%)",
      "linear-gradient(180deg, rgba(142, 130, 236, 0.46) 0%, rgba(68, 58, 148, 0.22) 20%, rgba(21, 18, 46, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(126, 112, 224, 0.34) 0%, rgba(21, 18, 46, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #0D0B20 0%, #171436 52%, #262052 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(16, 12, 42, 0.46), 0 18px 38px -14px rgba(16, 12, 42, 0.26)",
    headlineShadow: "0 2px 24px rgba(8, 6, 26, 0.45)",
    envelopeShadowColor: "#1B163D",
    paperTintTop: "#D5D0EA",
    paperTintBottom: "#ECEAF8",
    creaseColor: "#B7B1D6",
    submitInk: "#161233",
  },
  "emerald-aurora": {
    baseBg: "#057A55",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(212, 255, 236, 0.92) 0%, rgba(110, 231, 183, 0.64) 30%, rgba(16, 163, 115, 0.2) 56%, rgba(5, 122, 85, 0) 78%)",
      "linear-gradient(180deg, rgba(158, 245, 208, 0.82) 0%, rgba(52, 204, 148, 0.4) 18%, rgba(5, 122, 85, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(124, 240, 198, 0.48) 0%, rgba(5, 122, 85, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #035E42 0%, #057A55 48%, #0D9468 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(5, 122, 85, 0.34), 0 18px 38px -14px rgba(5, 122, 85, 0.2)",
    headlineShadow: "0 2px 22px rgba(2, 64, 44, 0.26)",
    envelopeShadowColor: "#0B4533",
    paperTintTop: "#CBECE0",
    paperTintBottom: "#ECF9F4",
    creaseColor: "#A6D4C2",
    submitInk: "#044732",
  },
  "sunset-coral": {
    baseBg: "#E83D25",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(255, 234, 214, 0.94) 0%, rgba(255, 174, 138, 0.68) 30%, rgba(238, 92, 58, 0.22) 56%, rgba(232, 61, 37, 0) 78%)",
      "linear-gradient(180deg, rgba(255, 198, 168, 0.86) 0%, rgba(246, 122, 84, 0.44) 18%, rgba(232, 61, 37, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(255, 186, 142, 0.5) 0%, rgba(232, 61, 37, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #C92818 0%, #E83D25 48%, #F55B34 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(232, 61, 37, 0.34), 0 18px 38px -14px rgba(232, 61, 37, 0.2)",
    headlineShadow: "0 2px 22px rgba(120, 20, 8, 0.26)",
    envelopeShadowColor: "#802216",
    paperTintTop: "#F4D6CE",
    paperTintBottom: "#FCF0EC",
    creaseColor: "#DDB5AB",
    submitInk: "#7A180D",
  },
  "crimson-rose": {
    baseBg: "#C81663",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(255, 224, 240, 0.94) 0%, rgba(248, 152, 198, 0.68) 30%, rgba(212, 52, 124, 0.22) 56%, rgba(200, 22, 99, 0) 78%)",
      "linear-gradient(180deg, rgba(252, 184, 218, 0.86) 0%, rgba(226, 86, 152, 0.44) 18%, rgba(200, 22, 99, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(246, 162, 206, 0.52) 0%, rgba(200, 22, 99, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #9E0D4D 0%, #C81663 48%, #E12B79 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(200, 22, 99, 0.34), 0 18px 38px -14px rgba(200, 22, 99, 0.2)",
    headlineShadow: "0 2px 22px rgba(102, 8, 48, 0.26)",
    envelopeShadowColor: "#70153F",
    paperTintTop: "#F2D2E2",
    paperTintBottom: "#FBEFF5",
    creaseColor: "#DAB1C6",
    submitInk: "#6B0A35",
  },
  "midnight-noir": {
    baseBg: "#111114",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(255, 255, 255, 0.26) 0%, rgba(161, 161, 178, 0.16) 32%, rgba(17, 17, 20, 0) 76%)",
      "linear-gradient(180deg, rgba(228, 228, 238, 0.24) 0%, rgba(113, 113, 128, 0.12) 20%, rgba(17, 17, 20, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(212, 212, 224, 0.2) 0%, rgba(17, 17, 20, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #08080A 0%, #121216 52%, #1F1F26 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(0, 0, 0, 0.52), 0 18px 38px -14px rgba(0, 0, 0, 0.32)",
    headlineShadow: "0 2px 24px rgba(0, 0, 0, 0.55)",
    envelopeShadowColor: "#14141A",
    paperTintTop: "#DCDCE4",
    paperTintBottom: "#F3F3F7",
    creaseColor: "#C0C0CC",
    submitInk: "#111114",
  },
};

/**
 * Pre-baked static SVG noise tile URL so optical grain is rasterized once and
 * tiled as a bitmap instead of running a live full-bleed <feTurbulence> filter.
 */
const NOISE_TILE_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='128' height='128' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DISPLAY_FONT =
  "var(--font-sans, 'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif)";
const EDITORIAL_SERIF_FONT =
  "var(--font-serif, 'Instrument Serif', 'Playfair Display', Georgia, 'Times New Roman', serif)";

/* -------------------------------------------------------------------------- */
/*                                 State Hooks                                */
/* -------------------------------------------------------------------------- */

type FormStatus = "idle" | "open" | "submitting" | "success";

interface BannerState {
  status: FormStatus;
  email: string;
  lastSubmittedEmail: string;
  errorMessage: string | null;
  isShaking: boolean;
}

type BannerAction =
  | { type: "OPEN" }
  | { type: "CLOSE" }
  | { type: "SET_EMAIL"; email: string }
  | { type: "VALIDATION_ERROR"; message: string }
  | { type: "CLEAR_SHAKE" }
  | { type: "SUBMIT_START" }
  | { type: "SUBMIT_SUCCESS"; email: string }
  | { type: "SUBMIT_ERROR"; message: string }
  | { type: "RESET" };

function bannerReducer(state: BannerState, action: BannerAction): BannerState {
  switch (action.type) {
    case "OPEN":
      return { ...state, status: "open", errorMessage: null, isShaking: false };
    case "CLOSE":
    case "RESET":
      return {
        ...state,
        status: "idle",
        errorMessage: null,
        isShaking: false,
      };
    case "SET_EMAIL":
      return {
        ...state,
        email: action.email,
        errorMessage: state.errorMessage ? null : state.errorMessage,
      };
    case "VALIDATION_ERROR":
      return {
        ...state,
        errorMessage: action.message,
        isShaking: true,
      };
    case "CLEAR_SHAKE":
      return state.isShaking ? { ...state, isShaking: false } : state;
    case "SUBMIT_START":
      return {
        ...state,
        status: "submitting",
        errorMessage: null,
        isShaking: false,
      };
    case "SUBMIT_SUCCESS":
      return {
        ...state,
        status: "success",
        email: "",
        lastSubmittedEmail: action.email,
        errorMessage: null,
        isShaking: false,
      };
    case "SUBMIT_ERROR":
      return {
        ...state,
        status: "open",
        errorMessage: action.message,
        isShaking: true,
      };
    default:
      return state;
  }
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = React.useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

/* -------------------------------------------------------------------------- */
/*                            3D Studio Paper Envelope                        */
/* -------------------------------------------------------------------------- */

interface PaperEnvelopeProps {
  side: "left" | "right";
  idPrefix: string;
  theme: PresetTheme;
  isOpen: boolean;
  isWriting: boolean;
  reducedMotion: boolean;
}

/**
 * Studio-lit 3D tactile paper envelope with interruptible angle-driven z-index:
 * - z-0: Back interior pocket
 * - z-1 (open, < -90deg) / z-4 (closed, >= -90deg): 3D-hinged top flap
 * - z-2: Clipped peeking white letter sheet
 * - z-3: Front V-cutout pocket wings, occlusion shadow & bottom fold
 */
function PaperEnvelope({
  side,
  idPrefix,
  theme,
  isOpen,
  isWriting,
  reducedMotion,
}: PaperEnvelopeProps) {
  const uid = `${idPrefix}-${side}`;
  const isRight = side === "right";

  // Drive flap angle and z-index from the same spring so rapid open/close interruptions never clip
  const flapRotateX = useSpring(isOpen ? -172 : 0, {
    stiffness: isOpen ? 175 : 245,
    damping: isOpen ? 23 : 26,
    mass: 0.88,
  });

  useEffect(() => {
    if (reducedMotion) {
      flapRotateX.jump(isOpen ? -172 : 0);
    } else {
      flapRotateX.set(isOpen ? -172 : 0);
    }
  }, [isOpen, reducedMotion, flapRotateX]);

  const flapZIndex = useTransform(flapRotateX, (deg) => (deg < -90 ? 1 : 4));

  const letterTransition = reducedMotion
    ? { duration: 0 }
    : {
        type: "spring" as const,
        stiffness: 205,
        damping: 25,
        mass: 0.86,
        delay: isOpen ? 0.1 : 0,
      };

  return (
    <div
      className="relative aspect-[440/310] w-full select-none"
      style={{
        perspective: "1000px",
        filter: `drop-shadow(${isRight ? "-6px" : "6px"} 12px 14px ${theme.envelopeShadowColor}47)`,
      }}
    >
      {/* LAYER 0 (z-[0]): Recessed Interior Pocket Back Wall */}
      <svg
        viewBox="0 0 440 310"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[0] h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient
            id={`${uid}-interior`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor={theme.paperTintTop} />
            <stop offset="50%" stopColor={theme.paperTintBottom} />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
        <rect
          x="10"
          y="10"
          width="420"
          height="290"
          rx="26"
          fill={`url(#${uid}-interior)`}
        />
      </svg>

      {/* LAYER 2 (z-[2]): Inner White Letter Sheet clipped cleanly to envelope walls */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{ clipPath: "inset(-120% 2.4% 3.4% 2.4% round 24px)" }}
      >
        <m.div
          initial={false}
          animate={
            isOpen
              ? {
                  y: isWriting ? "-14%" : "-6%",
                  scale: isWriting ? 1.015 : 1,
                  opacity: 1,
                }
              : {
                  y: "42%",
                  scale: 0.96,
                  opacity: 0,
                }
          }
          transition={letterTransition}
          className="absolute inset-x-[8%] top-[10%] h-[76%] will-change-transform"
        >
          <svg
            viewBox="0 0 368 230"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full overflow-visible"
            style={{
              filter: `drop-shadow(0 6px 8px ${theme.envelopeShadowColor}2E)`,
            }}
          >
            <defs>
              <linearGradient
                id={`${uid}-letter`}
                x1="50%"
                y1="0%"
                x2="50%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="85%" stopColor="#FDFBFE" />
                <stop offset="100%" stopColor={theme.paperTintBottom} />
              </linearGradient>
            </defs>
            <rect
              x="4"
              y="4"
              width="360"
              height="222"
              rx="18"
              fill={`url(#${uid}-letter)`}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <rect
              x="34"
              y="36"
              width="124"
              height="10"
              rx="5"
              fill={theme.creaseColor}
              fillOpacity="0.65"
            />
            <rect
              x="34"
              y="62"
              width="256"
              height="7.5"
              rx="3.75"
              fill={theme.paperTintTop}
              fillOpacity="0.82"
            />
            <rect
              x="34"
              y="82"
              width="204"
              height="7.5"
              rx="3.75"
              fill={theme.paperTintTop}
              fillOpacity="0.64"
            />
          </svg>
        </m.div>
      </div>

      {/* LAYER 3 (z-[3]): Front Envelope Pocket (Side Wings + Bottom Fold + Static Flap Occlusion) */}
      <svg
        viewBox="0 0 440 310"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] h-full w-full overflow-visible"
      >
        <defs>
          <clipPath id={`${uid}-pocket-clip`}>
            <rect x="10" y="10" width="420" height="290" rx="26" />
          </clipPath>

          <linearGradient
            id={`${uid}-wing-left`}
            x1="0%"
            y1="40%"
            x2="100%"
            y2="60%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FDFBFD" />
            <stop offset="100%" stopColor={theme.paperTintBottom} />
          </linearGradient>

          <linearGradient
            id={`${uid}-wing-right`}
            x1="100%"
            y1="40%"
            x2="0%"
            y2="60%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FDFBFD" />
            <stop offset="100%" stopColor={theme.paperTintBottom} />
          </linearGradient>

          <linearGradient
            id={`${uid}-bottom-fold`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor={theme.paperTintBottom} />
            <stop offset="30%" stopColor="#FAF8FC" />
            <stop offset="75%" stopColor="#FEFEFF" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>

        <g clipPath={`url(#${uid}-pocket-clip)`}>
          <path d="M10 18 L194 162 L10 296 Z" fill={`url(#${uid}-wing-left)`} />
          <path d="M430 18 L246 162 L430 296 Z" fill={`url(#${uid}-wing-right)`} />

          {/* Crisp layered seam shadow without expensive live SVG blur */}
          <path
            d="M16 300 L186 154 C206 138 234 138 254 154 L424 300"
            stroke={theme.creaseColor}
            strokeOpacity="0.28"
            strokeWidth="7"
            fill="none"
          />
          <path
            d="M16 300 L186 154 C206 138 234 138 254 154 L424 300"
            stroke={theme.creaseColor}
            strokeOpacity="0.42"
            strokeWidth="2.5"
            fill="none"
          />

          <path
            d="M18 300 L188 156 C206 141 234 141 252 156 L422 300 Z"
            fill={`url(#${uid}-bottom-fold)`}
          />

          <path
            d="M22 299 L189 157 C207 142 233 142 251 157 L418 299"
            stroke="#FFFFFF"
            strokeOpacity="0.86"
            strokeWidth="1.5"
            fill="none"
          />

          {/* Soft occlusion cast onto the pocket when the top flap is closed */}
          <m.path
            d="M10 38 L196 184 C210 195 230 195 244 184 L430 38 L430 50 L244 196 C230 207 210 207 196 196 L10 50 Z"
            fill={theme.envelopeShadowColor}
            initial={false}
            animate={{ opacity: isOpen ? 0 : 0.14 }}
            transition={{ duration: reducedMotion ? 0 : 0.22, ease: "easeOut" }}
          />
        </g>

        <rect
          x="10.5"
          y="10.5"
          width="419"
          height="289"
          rx="25.5"
          stroke="#FFFFFF"
          strokeOpacity="0.86"
          strokeWidth="1.2"
        />
      </svg>

      {/* LAYER 1 (open) / LAYER 4 (closed): GPU-Composited 3D-Hinged Top Flap */}
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 will-change-transform"
        style={{
          rotateX: flapRotateX,
          zIndex: flapZIndex,
          transformOrigin: "50% 3.5%",
          transformStyle: "preserve-3d",
        }}
      >
        {/* Front Face of Flap */}
        <svg
          viewBox="0 0 440 310"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 h-full w-full overflow-visible"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
          <defs>
            <linearGradient
              id={`${uid}-flap-front`}
              x1="50%"
              y1="0%"
              x2="50%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#FEFCFF" />
              <stop offset="100%" stopColor={theme.paperTintBottom} />
            </linearGradient>
          </defs>
          <path
            d="M10 28 C10 18 18 10 28 10 L412 10 C422 10 430 18 430 28 L430 32 L244 176 C230 187 210 187 196 176 L10 32 Z"
            fill={`url(#${uid}-flap-front)`}
            stroke={theme.creaseColor}
            strokeOpacity="0.24"
            strokeWidth="1"
          />
          <path
            d="M24 11.5 L416 11.5"
            stroke="#FFFFFF"
            strokeOpacity="0.96"
            strokeWidth="2"
          />
        </svg>

        {/* Inner Backface of Flap */}
        <svg
          viewBox="0 0 440 310"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 h-full w-full overflow-visible"
          style={{
            transform: "rotateY(180deg)",
            transformOrigin: "50% 50%",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
          <defs>
            <linearGradient
              id={`${uid}-flap-back`}
              x1="50%"
              y1="0%"
              x2="50%"
              y2="100%"
            >
              <stop offset="0%" stopColor={theme.paperTintBottom} />
              <stop offset="52%" stopColor="#FAF8FD" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
          </defs>
          <path
            d="M10 28 C10 18 18 10 28 10 L412 10 C422 10 430 18 430 28 L430 32 L246 176 C230 188 210 188 194 176 L10 32 Z"
            fill={`url(#${uid}-flap-back)`}
            stroke="#FFFFFF"
            strokeOpacity="0.92"
            strokeWidth="1.5"
          />
        </svg>
      </m.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                         Success Merged Sealed Envelope                     */
/* -------------------------------------------------------------------------- */

interface MergedSealedEnvelopeProps {
  idPrefix: string;
  theme: PresetTheme;
  reducedMotion: boolean;
  allowReset: boolean;
  onReset: () => void;
}

function MergedSealedEnvelope({
  idPrefix,
  theme,
  reducedMotion,
  allowReset,
  onReset,
}: MergedSealedEnvelopeProps) {
  const uid = `${idPrefix}-merged`;

  const motionProps = {
    initial: reducedMotion
      ? { opacity: 0 }
      : { opacity: 0, y: 170, x: -16, rotate: -3, scale: 0.94 },
    animate: reducedMotion
      ? { opacity: 1 }
      : {
          opacity: 1,
          y: 0,
          x: 0,
          rotate: 0,
          scale: 1,
          transition: {
            y: { duration: 0.62, delay: 0.16, ease: [0.16, 1, 0.3, 1] as const },
            x: { duration: 0.66, delay: 0.16, ease: [0.22, 1, 0.36, 1] as const },
            rotate: { duration: 0.66, delay: 0.16, ease: [0.22, 1, 0.36, 1] as const },
            scale: { duration: 0.6, delay: 0.16, ease: [0.16, 1, 0.3, 1] as const },
            opacity: { duration: 0.22, delay: 0.16, ease: "easeOut" as const },
          },
        },
    exit: reducedMotion
      ? { opacity: 0 }
      : {
          opacity: 0,
          y: 155,
          x: 14,
          rotate: 2.5,
          scale: 0.95,
          transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const },
        },
  };

  const envelopeVisual = (
    <>
      {!reducedMotion ? (
        <m.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.78 }}
          animate={{
            opacity: [0, 0.44, 0],
            scale: [0.82, 1.14, 1.22],
          }}
          transition={{
            duration: 0.75,
            delay: 0.28,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute -inset-x-10 -top-8 bottom-0 -z-10 rounded-full blur-2xl"
          style={{
            background:
              "radial-gradient(60% 60% at 50% 55%, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0.14) 55%, rgba(255, 255, 255, 0) 100%)",
          }}
        />
      ) : null}

      <svg
        viewBox="0 0 440 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-auto w-full overflow-visible"
        style={{
          filter: `drop-shadow(0 -4px 16px ${theme.envelopeShadowColor}52)`,
        }}
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <path d="M10 17 C10 11.5 14.5 8 20 8 L420 8 C425.5 8 430 11.5 430 17 L430 180 L10 180 Z" />
          </clipPath>

          <linearGradient id={`${uid}-body`} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="52%" stopColor="#FAF8FC" />
            <stop offset="100%" stopColor={theme.paperTintBottom} />
          </linearGradient>

          <linearGradient id={`${uid}-wing-l`} x1="0%" y1="45%" x2="100%" y2="55%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FAF7FC" />
            <stop offset="100%" stopColor={theme.paperTintBottom} />
          </linearGradient>

          <linearGradient id={`${uid}-wing-r`} x1="100%" y1="45%" x2="0%" y2="55%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FAF7FC" />
            <stop offset="100%" stopColor={theme.paperTintBottom} />
          </linearGradient>

          <linearGradient id={`${uid}-lower`} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor={theme.paperTintBottom} />
            <stop offset="32%" stopColor="#FAF8FC" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          <linearGradient id={`${uid}-flap`} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="64%" stopColor="#FEFCFF" />
            <stop offset="100%" stopColor={theme.paperTintBottom} />
          </linearGradient>
        </defs>

        <path
          d="M10 17 C10 11.5 14.5 8 20 8 L420 8 C425.5 8 430 11.5 430 17 L430 180 L10 180 Z"
          fill={`url(#${uid}-body)`}
        />

        <g clipPath={`url(#${uid}-clip)`}>
          <path d="M10 17 L200 100 L10 180 Z" fill={`url(#${uid}-wing-l)`} />
          <path d="M430 17 L240 100 L430 180 Z" fill={`url(#${uid}-wing-r)`} />

          {/* Soft layered crease */}
          <path
            d="M52 174 L198 98 C212 91 228 91 242 98 L388 174"
            stroke={theme.creaseColor}
            strokeOpacity="0.32"
            strokeWidth="6"
            fill="none"
          />

          <path
            d="M54 180 L200 100 C213 93.5 227 93.5 240 100 L386 180 Z"
            fill={`url(#${uid}-lower)`}
          />

          <path
            d="M58 178 L201 101 C213 95 227 95 239 101 L382 178"
            stroke="#FFFFFF"
            strokeOpacity="0.92"
            strokeWidth="1.5"
            fill="none"
          />

          {/* Flap occlusion shadow */}
          <path
            d="M14 28 L206 108 C215 111.5 225 111.5 234 108 L426 28 L426 36 L234 116 C225 119.5 215 119.5 206 116 L14 36 Z"
            fill={theme.envelopeShadowColor}
            fillOpacity="0.14"
          />

          <path
            d="M10 13 C10 10 13.5 8 19 8 L421 8 C426.5 8 430 10 430 13 L426 22 C422 30.5 414 36.5 402 41 L234 102 C225 105.5 215 105.5 206 102 L38 41 C26 36.5 18 30.5 14 22 Z"
            fill={`url(#${uid}-flap)`}
          />

          <path d="M19 9 L421 9" stroke="#FFFFFF" strokeWidth="2" />
        </g>

        <path
          d="M10.6 180 L10.6 17 C10.6 12 14.8 8.6 20 8.6 L420 8.6 C425.2 8.6 429.4 12 429.4 17 L429.4 180"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1.2"
          fill="none"
        />
      </svg>

      {/* Raised 3D Porcelain & Emerald Checkmark Seal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[56.8%] aspect-square w-[17.8%] -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 ease-out group-hover:scale-[1.06]"
      >
        {/* Celebratory pulse ring synced to checkmark completion */}
        {!reducedMotion ? (
          <m.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 0.55, 0], scale: [0.85, 1.55, 1.75] }}
            transition={{ duration: 0.65, delay: 0.64, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 rounded-full border-2 border-emerald-400/70"
          />
        ) : null}

        <m.div
          initial={
            reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.35 }
          }
          animate={
            reducedMotion
              ? { opacity: 1, scale: 1 }
              : {
                  opacity: 1,
                  scale: 1,
                  transition: {
                    type: "spring",
                    stiffness: 340,
                    damping: 20,
                    mass: 0.78,
                    delay: 0.46,
                  },
                }
          }
          className="h-full w-full"
        >
          <svg
            viewBox="0 0 88 88"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full overflow-visible"
            style={{
              filter: `drop-shadow(0 8px 10px ${theme.envelopeShadowColor}40)`,
            }}
          >
            <defs>
              <linearGradient
                id={`${uid}-seal-disc-inner`}
                x1="50%"
                y1="0%"
                x2="50%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="70%" stopColor="#FCFBFD" />
                <stop offset="100%" stopColor={theme.paperTintBottom} />
              </linearGradient>
              <linearGradient
                id={`${uid}-emerald-enamel`}
                x1="50%"
                y1="0%"
                x2="50%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#26CA96" />
                <stop offset="55%" stopColor="#16B784" />
                <stop offset="100%" stopColor="#0E9E71" />
              </linearGradient>
            </defs>

            <circle
              cx="44"
              cy="44"
              r="38"
              fill={`url(#${uid}-seal-disc-inner)`}
              stroke="#FFFFFF"
              strokeWidth="1.8"
            />
            <circle cx="44" cy="44" r="27" fill="#F1FAF6" fillOpacity="0.85" />
            <circle
              cx="44"
              cy="44"
              r="25.5"
              stroke={`url(#${uid}-emerald-enamel)`}
              strokeWidth="5.6"
              fill="none"
            />

            <m.path
              d="M33.2 44.5 L40.6 51.9 L55.8 36.6"
              stroke={`url(#${uid}-emerald-enamel)`}
              strokeWidth="5.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{
                pathLength: 1,
                transition: reducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 0.28,
                      delay: 0.58,
                      ease: [0.22, 1, 0.36, 1],
                    },
              }}
            />
          </svg>
        </m.div>
      </div>
    </>
  );

  if (!allowReset) {
    return (
      <m.div
        role="img"
        aria-label="Subscription confirmed."
        {...motionProps}
        className="relative block w-full select-none will-change-transform"
      >
        {envelopeVisual}
      </m.div>
    );
  }

  return (
    <m.button
      type="button"
      onClick={onReset}
      aria-label="Subscription confirmed. Click to reset newsletter banner."
      title="Click to reset"
      {...motionProps}
      whileHover={reducedMotion ? undefined : { y: -3 }}
      whileTap={reducedMotion ? undefined : { scale: 0.99 }}
      className="group relative block w-full cursor-pointer select-none rounded-t-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent will-change-transform"
    >
      {envelopeVisual}
    </m.button>
  );
}

/* -------------------------------------------------------------------------- */
/*                           Main Newsletter Banner                           */
/* -------------------------------------------------------------------------- */

export const NewsletterBanner = React.forwardRef<
  HTMLElement,
  NewsletterBannerProps
>(function NewsletterBanner(
  {
    headlineTop = "Join Our Newsletter",
    headlineLead = "and",
    headlineItalic = "Stay",
    headlineSuffix = "Updated",
    description = "Get the latest insights, updates, and strategies delivered to your inbox.",
    ctaLabel = "Join Newsletter",
    inputPlaceholder = "you@company.com",
    submitLabel = "Subscribe",
    successHeadlineTop = "You're All Set",
    successHeadlineLead = "Welcome",
    successHeadlineItalic = "Aboard",
    successDescription,
    successMessage,
    resetLabel = "Use another email",
    accentPreset = "electric-violet",
    borderRadius = 26,
    interactiveForm = true,
    defaultOpen = false,
    allowReset = true,
    href,
    onSubscribe,
    onSuccess,
    onError,
    onCtaClick,
    className,
    style,
    ...props
  },
  ref
) {
  const rawId = useId();
  const idPrefix = rawId.replace(/:/g, "");
  const prefersReducedMotion = Boolean(useReducedMotion());
  const prefersReducedTransparency = useMediaQuery(
    "(prefers-reduced-transparency: reduce)"
  );

  const [isHovered, setIsHovered] = React.useState(false);
  const [state, dispatch] = useReducer(bannerReducer, {
    status: interactiveForm && defaultOpen ? "open" : "idle",
    email: "",
    lastSubmittedEmail: "",
    errorMessage: null,
    isShaking: false,
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const ctaButtonRef = useRef<HTMLButtonElement>(null);
  const shouldRestoreFocusRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Zero-rerender pointer tracking for specular sheen & subtle envelope parallax
  const pointerX = useMotionValue(480);
  const pointerY = useMotionValue(170);
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 220, damping: 32 });
  const smoothY = useSpring(pointerY, { stiffness: 220, damping: 32 });
  const smoothNormX = useSpring(normX, { stiffness: 160, damping: 28 });
  const smoothNormY = useSpring(normY, { stiffness: 160, damping: 28 });

  const specularSheen = useMotionTemplate`radial-gradient(460px circle at ${smoothX}px ${smoothY}px, rgba(255, 255, 255, 0.14), transparent 72%)`;

  const parallaxLeftX = useTransform(smoothNormX, [-1, 1], [-5, 5]);
  const parallaxRightX = useTransform(smoothNormX, [-1, 1], [-5, 5]);
  const parallaxY = useTransform(smoothNormY, [-1, 1], [-3, 3]);

  const theme =
    PRESET_STYLES[accentPreset] ?? PRESET_STYLES["electric-violet"];
  const resolvedRadius = Math.max(
    0,
    Math.min(48, Number.isFinite(borderRadius) ? borderRadius : 26)
  );

  useEffect(() => {
    if (!interactiveForm && state.status !== "idle") {
      dispatch({ type: "RESET" });
    }
  }, [interactiveForm, state.status]);

  useEffect(() => {
    if (state.status !== "success" || !allowReset) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        shouldRestoreFocusRef.current = true;
        dispatch({ type: "RESET" });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state.status, allowReset]);

  const updatePointerCoords = useCallback(
    (e: React.PointerEvent<HTMLElement>, jump = false) => {
      if (prefersReducedMotion || e.pointerType !== "mouse") return;
      const rect = e.currentTarget.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const nx = rect.width ? (localX / rect.width) * 2 - 1 : 0;
      const ny = rect.height ? (localY / rect.height) * 2 - 1 : 0;

      if (jump) {
        pointerX.jump(localX);
        pointerY.jump(localY);
        normX.jump(nx);
        normY.jump(ny);
      } else {
        pointerX.set(localX);
        pointerY.set(localY);
        normX.set(nx);
        normY.set(ny);
      }
    },
    [prefersReducedMotion, pointerX, pointerY, normX, normY]
  );

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    updatePointerCoords(e, true);
    setIsHovered(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    updatePointerCoords(e, false);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    setIsHovered(false);
    normX.set(0);
    normY.set(0);
  };

  const handlePrimaryCta = () => {
    onCtaClick?.();
    if (interactiveForm) {
      dispatch({ type: "OPEN" });
    }
  };

  const handleCloseForm = () => {
    shouldRestoreFocusRef.current = true;
    dispatch({ type: "CLOSE" });
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state.status === "submitting") return;

    const rawValue = state.email.trim() || inputRef.current?.value?.trim() || "";
    if (!rawValue) {
      dispatch({
        type: "VALIDATION_ERROR",
        message: "Please enter your email address.",
      });
      inputRef.current?.focus();
      return;
    }
    if (!EMAIL_PATTERN.test(rawValue)) {
      dispatch({
        type: "VALIDATION_ERROR",
        message: "Please enter a valid email address.",
      });
      inputRef.current?.focus();
      return;
    }

    dispatch({ type: "SUBMIT_START" });
    try {
      await onSubscribe?.(rawValue);
      if (!isMountedRef.current) return;
      dispatch({ type: "SUBMIT_SUCCESS", email: rawValue });
      onSuccess?.(rawValue);
    } catch (err) {
      if (!isMountedRef.current) return;
      const errorObj =
        err instanceof Error
          ? err
          : new Error("Could not subscribe right now. Please try again.");
      const customMessage = errorObj.message.trim()
        ? errorObj.message.trim()
        : "Could not subscribe right now. Please try again.";
      dispatch({ type: "SUBMIT_ERROR", message: customMessage });
      onError?.(errorObj);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const isFormActive = state.status === "open" || state.status === "submitting";
  const isSuccess = state.status === "success";
  const isGlassSurface = state.status !== "idle";
  const isWriting = isFormActive && state.email.trim().length > 0;

  const resolvedSuccessDescription =
    successDescription ??
    successMessage ??
    (state.lastSubmittedEmail
      ? `We've sent a confirmation to ${state.lastSubmittedEmail}.`
      : "We've sent a confirmation to your inbox.");

  const morphSpring = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 280, damping: 28, mass: 0.85 };

  const envelopeTransition = prefersReducedMotion
    ? { duration: 0 }
    : isSuccess
      ? {
          y: { duration: 0.44, delay: 0.03, ease: [0.36, 0, 0.66, -0.15] as const },
          x: { duration: 0.44, delay: 0.03, ease: [0.22, 1, 0.36, 1] as const },
          rotate: { duration: 0.44, delay: 0.03, ease: [0.22, 1, 0.36, 1] as const },
          scale: { duration: 0.4, delay: 0.03, ease: "easeIn" as const },
          opacity: { duration: 0.26, delay: 0.14, ease: "easeOut" as const },
        }
      : {
          type: "spring" as const,
          stiffness: 205,
          damping: 25,
          mass: 0.92,
          opacity: { duration: 0.24, ease: "easeOut" as const },
        };

  const leftEnvelopeAnimate = prefersReducedMotion
    ? {
        rotate: isSuccess ? 20 : 13.5,
        x: isSuccess ? "-16%" : isFormActive ? "-10%" : "0%",
        y: isSuccess ? "115%" : isFormActive ? "5%" : "0%",
        scale: 1,
        opacity: isSuccess ? 0 : 1,
      }
    : isSuccess
      ? { x: "-22%", y: "118%", rotate: 26, scale: 0.94, opacity: 0 }
      : isFormActive
        ? { x: "-12%", y: "6%", rotate: 16.5, scale: 0.97, opacity: 1 }
        : isHovered
          ? { x: "1.5%", y: "-2.5%", rotate: 12, scale: 1, opacity: 1 }
          : { x: "0%", y: "0%", rotate: 13.5, scale: 1, opacity: 1 };

  const rightEnvelopeAnimate = prefersReducedMotion
    ? {
        rotate: isSuccess ? -20 : -13.5,
        x: isSuccess ? "16%" : isFormActive ? "10%" : "0%",
        y: isSuccess ? "115%" : isFormActive ? "5%" : "0%",
        scale: 1,
        opacity: isSuccess ? 0 : 1,
      }
    : isSuccess
      ? { x: "22%", y: "118%", rotate: -26, scale: 0.94, opacity: 0 }
      : isFormActive
        ? { x: "12%", y: "6%", rotate: -16.5, scale: 0.97, opacity: 1 }
        : isHovered
          ? { x: "-1.5%", y: "-2.5%", rotate: -12, scale: 1, opacity: 1 }
          : { x: "0%", y: "0%", rotate: -13.5, scale: 1, opacity: 1 };

  return (
    <LazyMotion features={domMax}>
      <section
        ref={ref}
        aria-labelledby={`${idPrefix}-heading`}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          "relative min-h-[360px] w-full max-w-[960px] overflow-hidden px-6 py-12 sm:min-h-[400px] sm:px-12 sm:py-16 md:min-h-[428px] md:pt-[64px] md:pb-[58px]",
          "text-white antialiased tabular-nums dark:ring-1 dark:ring-white/15",
          className
        )}
        style={{
          backgroundColor: theme.baseBg,
          backgroundImage: theme.gradientLayers,
          boxShadow: theme.ambientShadow,
          borderRadius: resolvedRadius,
          ...style,
        }}
        {...props}
      >
        {/* Subtle pointer-following specular sheen (mouse only) */}
        {!prefersReducedMotion ? (
          <m.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300"
            style={{
              background: specularSheen,
              opacity: isHovered ? 1 : 0,
            }}
          />
        ) : null}

        {/* Pre-baked tiled optical grain to eliminate OLED gradient banding with 0ms filter cost */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] opacity-[0.045] mix-blend-overlay"
          style={{
            backgroundImage: `url("${NOISE_TILE_SVG}")`,
            backgroundRepeat: "repeat",
            backgroundSize: "128px 128px",
          }}
        />

        {/* Crisp luminous inner bevel rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] ring-1 ring-inset ring-white/35 dark:ring-white/25"
          style={{ borderRadius: resolvedRadius }}
        />

        {/* Left 3D Studio Paper Envelope */}
        <m.div
          aria-hidden="true"
          style={
            prefersReducedMotion || isSuccess
              ? undefined
              : { x: parallaxLeftX, y: parallaxY }
          }
          className="pointer-events-none absolute -bottom-[15%] -left-[13%] z-[2] w-[35%] min-w-[146px] max-w-[356px] opacity-95 sm:opacity-100 sm:-bottom-[18%] sm:-left-[7%] md:-bottom-[22%] md:-left-[3.5%] md:w-[37%]"
        >
          <m.div
            initial={false}
            animate={leftEnvelopeAnimate}
            transition={envelopeTransition}
            className="will-change-transform"
          >
            <PaperEnvelope
              side="left"
              idPrefix={idPrefix}
              theme={theme}
              isOpen={isFormActive}
              isWriting={isWriting}
              reducedMotion={prefersReducedMotion}
            />
          </m.div>
        </m.div>

        {/* Right 3D Studio Paper Envelope */}
        <m.div
          aria-hidden="true"
          style={
            prefersReducedMotion || isSuccess
              ? undefined
              : { x: parallaxRightX, y: parallaxY }
          }
          className="pointer-events-none absolute -bottom-[15%] -right-[13%] z-[2] w-[35%] min-w-[146px] max-w-[356px] opacity-95 sm:opacity-100 sm:-bottom-[18%] sm:-right-[7%] md:-bottom-[22%] md:-right-[3.5%] md:w-[37%]"
        >
          <m.div
            initial={false}
            animate={rightEnvelopeAnimate}
            transition={envelopeTransition}
            className="will-change-transform"
          >
            <PaperEnvelope
              side="right"
              idPrefix={idPrefix}
              theme={theme}
              isOpen={isFormActive}
              isWriting={isWriting}
              reducedMotion={prefersReducedMotion}
            />
          </m.div>
        </m.div>

        {/* Bottom-Center Merged Sealed Envelope */}
        <div className="pointer-events-none absolute inset-x-0 -bottom-[14px] z-[12] flex justify-center">
          <div className="pointer-events-auto w-[64%] min-w-[248px] max-w-[456px] sm:w-[52%] md:w-[48%]">
            <AnimatePresence>
              {isSuccess ? (
                <MergedSealedEnvelope
                  key="merged-sealed-envelope"
                  idPrefix={idPrefix}
                  theme={theme}
                  reducedMotion={prefersReducedMotion}
                  allowReset={allowReset}
                  onReset={handleCloseForm}
                />
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        {/* Centered Editorial Copy & Morphing Action Capsule */}
        <m.div
          initial={false}
          animate={{
            y: isSuccess ? (prefersReducedMotion ? -8 : -14) : 0,
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 220, damping: 26, mass: 0.9 }
          }
          className="relative z-10 mx-auto flex max-w-[560px] flex-col items-center text-center"
        >
          <AnimatePresence mode="wait" initial={false}>
            {isSuccess ? (
              <m.div
                key="success-copy"
                role="status"
                aria-live="polite"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: -12,
                        scale: 0.98,
                        transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
                      }
                }
                className="flex flex-col items-center"
              >
                <h2
                  id={`${idPrefix}-heading`}
                  className="text-[34px] font-semibold leading-[1.06] tracking-[-0.036em] text-white sm:text-[46px] md:text-[54px]"
                  style={{
                    fontFamily: DISPLAY_FONT,
                    textShadow: theme.headlineShadow,
                  }}
                >
                  <m.span
                    className="block"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 18 }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0 : 0.4,
                        delay: prefersReducedMotion ? 0 : 0.04,
                        ease: [0.16, 1, 0.3, 1],
                      },
                    }}
                  >
                    {successHeadlineTop}
                  </m.span>
                  <m.span
                    className="block"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 20 }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0 : 0.42,
                        delay: prefersReducedMotion ? 0 : 0.1,
                        ease: [0.16, 1, 0.3, 1],
                      },
                    }}
                  >
                    {successHeadlineLead ? `${successHeadlineLead} ` : ""}
                    {successHeadlineItalic ? (
                      <em
                        className="font-normal italic tracking-[-0.01em]"
                        style={{
                          fontFamily: EDITORIAL_SERIF_FONT,
                          fontOpticalSizing: "auto",
                          fontSize: "1.15em",
                          paddingRight: "0.06em",
                        }}
                      >
                        {successHeadlineItalic}
                      </em>
                    ) : null}
                  </m.span>
                </h2>

                {resolvedSuccessDescription ? (
                  <m.p
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0.92 }
                        : { opacity: 0, y: 12 }
                    }
                    animate={{
                      opacity: 0.92,
                      y: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0 : 0.38,
                        delay: prefersReducedMotion ? 0 : 0.16,
                        ease: [0.16, 1, 0.3, 1],
                      },
                    }}
                    className="mt-3.5 max-w-[380px] text-[14px] font-normal leading-[1.48] tracking-[-0.005em] text-white sm:text-[15.5px]"
                  >
                    {resolvedSuccessDescription}
                  </m.p>
                ) : null}

                {allowReset ? (
                  <m.button
                    type="button"
                    onClick={handleCloseForm}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0.9 }
                        : { opacity: 0, y: 8 }
                    }
                    animate={{
                      opacity: 0.9,
                      y: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0 : 0.34,
                        delay: prefersReducedMotion ? 0 : 0.24,
                        ease: [0.16, 1, 0.3, 1],
                      },
                    }}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-medium tracking-[-0.005em] text-white/90 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                  >
                    <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                    <span>Subscribed</span>
                    <span className="text-white/45" aria-hidden="true">
                      •
                    </span>
                    <RotateCcw className="h-3 w-3 opacity-80" aria-hidden="true" />
                    <span>{resetLabel}</span>
                  </m.button>
                ) : null}
              </m.div>
            ) : (
              <m.div
                key="default-copy"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -8 }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: prefersReducedMotion ? 0 : 0.3,
                    ease: [0.22, 1, 0.36, 1],
                  },
                }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: -10,
                        transition: { duration: 0.15, ease: "easeOut" },
                      }
                }
                className="flex flex-col items-center"
              >
                <h2
                  id={`${idPrefix}-heading`}
                  className="text-[34px] font-semibold leading-[1.06] tracking-[-0.036em] text-white sm:text-[46px] md:text-[54px]"
                  style={{
                    fontFamily: DISPLAY_FONT,
                    textShadow: theme.headlineShadow,
                  }}
                >
                  <span className="block">{headlineTop}</span>
                  <span className="block">
                    {headlineLead ? `${headlineLead} ` : ""}
                    {headlineItalic ? (
                      <em
                        className="font-normal italic tracking-[-0.01em]"
                        style={{
                          fontFamily: EDITORIAL_SERIF_FONT,
                          fontOpticalSizing: "auto",
                          fontSize: "1.15em",
                          paddingRight: "0.06em",
                        }}
                      >
                        {headlineItalic}
                      </em>
                    ) : null}
                    {headlineSuffix ? ` ${headlineSuffix}` : ""}
                  </span>
                </h2>

                {description ? (
                  <p className="mt-3.5 max-w-[355px] text-[14px] font-normal leading-[1.48] tracking-[-0.005em] text-white opacity-90 sm:text-[15.5px]">
                    {description}
                  </p>
                ) : null}
              </m.div>
            )}
          </AnimatePresence>

          {/* GPU-Composited FLIP Morphing Action Capsule */}
          <m.div
            animate={
              isSuccess
                ? { opacity: 0, scale: 0.86, y: 12 }
                : state.isShaking && !prefersReducedMotion
                  ? { opacity: 1, scale: 1, y: 0, x: [0, -6, 6, -4, 4, 0] }
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
            }
            transition={
              state.isShaking && !prefersReducedMotion
                ? { x: { duration: 0.34, ease: "easeInOut" } }
                : morphSpring
            }
            onAnimationComplete={() => {
              if (state.isShaking) dispatch({ type: "CLEAR_SHAKE" });
            }}
            aria-hidden={isSuccess}
            className={cn(
              "mt-7 flex min-h-[76px] w-full flex-col items-center justify-start sm:min-h-[84px]",
              isSuccess && "pointer-events-none"
            )}
          >
            <m.div
              layout={!prefersReducedMotion}
              transition={morphSpring}
              style={{
                borderRadius: isGlassSurface ? 15 : 11,
                boxShadow: isGlassSurface
                  ? "0 22px 48px -10px rgba(10, 6, 42, 0.42), inset 0 1.5px 0 rgba(255, 255, 255, 0.72), inset 0 -1px 0 rgba(255, 255, 255, 0.16)"
                  : "0 14px 30px -6px rgba(10, 4, 48, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.24)",
              }}
              className={cn(
                "relative mx-auto overflow-hidden border transition-colors duration-200",
                isGlassSurface
                  ? cn(
                      "h-[54px] w-full max-w-[462px] border-white/55 focus-within:ring-2 focus-within:ring-white/70",
                      prefersReducedTransparency
                        ? "bg-slate-900/95"
                        : "bg-white/[0.22]"
                    )
                  : "h-[44px] w-fit min-w-[180px] border-white/[0.18] bg-[#06060A]"
              )}
            >
              {/* Separate static glass backdrop layer avoids per-frame blur re-sampling on the CTA */}
              <m.div
                aria-hidden="true"
                initial={false}
                animate={{ opacity: isGlassSurface ? 1 : 0 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                className={cn(
                  "pointer-events-none absolute inset-0",
                  !prefersReducedTransparency &&
                    isGlassSurface &&
                    "backdrop-blur-2xl backdrop-saturate-[180%]"
                )}
                style={{
                  backgroundImage: isGlassSurface
                    ? "linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.02) 100%)"
                    : "linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 45%)",
                }}
              />

              <AnimatePresence mode="popLayout" initial={false}>
                {state.status === "idle" ? (
                  <m.div
                    key="cta"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, scale: 0.96 }
                    }
                    animate={{
                      opacity: 1,
                      scale: 1,
                      transition: {
                        duration: prefersReducedMotion ? 0 : 0.2,
                        delay: prefersReducedMotion ? 0 : 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.96,
                            transition: { duration: 0.1, ease: "easeOut" },
                          }
                    }
                    onAnimationComplete={() => {
                      if (shouldRestoreFocusRef.current) {
                        shouldRestoreFocusRef.current = false;
                        ctaButtonRef.current?.focus();
                      }
                    }}
                    className="relative z-10 flex h-full w-full items-center justify-center"
                  >
                    {!interactiveForm && href ? (
                      <a
                        href={href}
                        onClick={onCtaClick}
                        className={cn(
                          "group inline-flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-6 text-[14px] font-medium tracking-[-0.01em] text-white",
                          "transition-[background-color,transform] duration-150 hover:bg-white/[0.06] active:scale-[0.97]",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                        )}
                      >
                        <span>{ctaLabel}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-[15px] w-[15px] shrink-0 transition-transform duration-150 ease-out group-hover:-translate-y-[1.5px] group-hover:translate-x-[1.5px]"
                          strokeWidth={2.2}
                        />
                      </a>
                    ) : (
                      <button
                        ref={ctaButtonRef}
                        type="button"
                        onClick={handlePrimaryCta}
                        className={cn(
                          "group inline-flex h-full w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-6 text-[14px] font-medium tracking-[-0.01em] text-white",
                          "transition-[background-color,transform] duration-150 hover:bg-white/[0.06] active:scale-[0.97]",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                        )}
                      >
                        <span>{ctaLabel}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-[15px] w-[15px] shrink-0 transition-transform duration-150 ease-out group-hover:-translate-y-[1.5px] group-hover:translate-x-[1.5px]"
                          strokeWidth={2.2}
                        />
                      </button>
                    )}
                  </m.div>
                ) : isFormActive ? (
                  <m.form
                    key="form"
                    onSubmit={handleFormSubmit}
                    noValidate
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, scale: 0.97 }
                    }
                    animate={{
                      opacity: 1,
                      scale: 1,
                      transition: {
                        duration: prefersReducedMotion ? 0 : 0.22,
                        delay: prefersReducedMotion ? 0 : 0.06,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.97,
                            transition: { duration: 0.1, ease: "easeOut" },
                          }
                    }
                    onAnimationComplete={() => {
                      if (state.status === "open") {
                        inputRef.current?.focus();
                      }
                    }}
                    className="relative z-10 flex h-full w-full items-center gap-1.5 pl-3 pr-1.5 sm:gap-2.5 sm:pl-4"
                  >
                    <Mail
                      aria-hidden="true"
                      className="hidden h-4 w-4 shrink-0 text-white opacity-90 sm:block"
                      strokeWidth={2}
                    />
                    <label htmlFor={`${idPrefix}-email`} className="sr-only">
                      Email address
                    </label>
                    <input
                      ref={inputRef}
                      id={`${idPrefix}-email`}
                      type="email"
                      name="email"
                      autoComplete="email"
                      inputMode="email"
                      value={state.email}
                      onChange={(e) =>
                        dispatch({ type: "SET_EMAIL", email: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Escape") handleCloseForm();
                      }}
                      placeholder={inputPlaceholder}
                      disabled={state.status === "submitting"}
                      aria-invalid={state.errorMessage ? "true" : "false"}
                      aria-describedby={
                        state.errorMessage ? `${idPrefix}-error` : undefined
                      }
                      className={cn(
                        "h-full min-w-0 flex-1 appearance-none border-0 bg-transparent px-1 text-[14px] font-medium text-white caret-white placeholder:text-white/80 focus:outline-none focus:ring-0 disabled:opacity-60",
                        // Keep browser autofill transparent without injecting runtime <style> tags
                        "[&:-webkit-autofill]:bg-transparent [&:-webkit-autofill:hover]:bg-transparent [&:-webkit-autofill:focus]:bg-transparent",
                        "[&:-webkit-autofill]:[-webkit-text-fill-color:#ffffff] [&:-webkit-autofill]:[box-shadow:0_0_0_1000px_transparent_inset]",
                        "[&:-webkit-autofill]:[transition:background-color_99999s_ease-in-out_0s,color_99999s_ease-in-out_0s]"
                      )}
                    />
                    <button
                      type="submit"
                      disabled={state.status === "submitting"}
                      style={{
                        color: theme.submitInk,
                        ["--tw-ring-offset-color" as string]: theme.baseBg,
                      }}
                      className={cn(
                        "group inline-flex h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] bg-white px-3 text-[13.5px] font-semibold tracking-[-0.01em] sm:px-4",
                        "shadow-[0_4px_14px_-2px_rgba(18,8,72,0.22)] transition-[background-color,transform] duration-150 ease-out hover:bg-white/95 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-70",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2"
                      )}
                    >
                      {state.status === "submitting" ? (
                        <Loader2
                          aria-hidden="true"
                          className="h-3.5 w-3.5 animate-spin"
                        />
                      ) : null}
                      <span>{submitLabel}</span>
                      {state.status !== "submitting" ? (
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-y-[1px] group-hover:translate-x-[1px]"
                          strokeWidth={2.3}
                        />
                      ) : null}
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseForm}
                      aria-label="Close newsletter signup form"
                      className={cn(
                        "inline-flex h-[36px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-white/85",
                        "transition-[background-color,color,transform] duration-150 hover:bg-white/20 hover:text-white active:scale-[0.94]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      )}
                    >
                      <X aria-hidden="true" className="h-4 w-4" strokeWidth={2.1} />
                    </button>
                  </m.form>
                ) : null}
              </AnimatePresence>
            </m.div>

            <AnimatePresence>
              {state.errorMessage && isFormActive ? (
                <m.p
                  key="error"
                  id={`${idPrefix}-error`}
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="mt-2 text-[12.5px] font-medium text-white opacity-95"
                >
                  {state.errorMessage}
                </m.p>
              ) : null}
            </AnimatePresence>
          </m.div>
        </m.div>
      </section>
    </LazyMotion>
  );
});

NewsletterBanner.displayName = "NewsletterBanner";

export { NewsletterBanner as component, NewsletterBanner as Component };
export default NewsletterBanner;
