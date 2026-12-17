"use client";

/**
 * NewsletterBanner
 * ----------------
 * A luminous, tactile newsletter call-to-action. The CTA morphs into a glass
 * email capsule, two paper envelopes open and "read" the email as you type,
 * and a sealed envelope rises on success.
 *
 * Requirements: React 18+, framer-motion 10+, lucide-react, Tailwind CSS.
 *
 * Theming hooks
 *  - `accentPreset` / `customAccent`  → colour atmosphere
 *  - CSS variables on the root: `--nb-radius`, `--nb-accent`
 *  - `data-state="idle | open | submitting | success"` on the root element
 *  - `classNames` slots for the headline, description, cta, input and submit button
 *  - Fonts: set `--font-display` and `--font-serif` (e.g. via `next/font`) to
 *    use your own typefaces; sensible fallbacks are built in.
 *
 * @example
 * <NewsletterBanner
 *   accentPreset="cobalt-sky"
 *   onSubscribe={async (email) => { await api.subscribe(email); }}
 * />
 */

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  m,
  LazyMotion,
  domAnimation,
  AnimatePresence,
  animate,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useMotionTemplate,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, Loader2, Mail, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Public types                                                              */
/* -------------------------------------------------------------------------- */

export const NEWSLETTER_ACCENT_PRESETS = [
  "electric-violet",
  "cobalt-sky",
  "obsidian-indigo",
  "emerald-aurora",
  "sunset-coral",
  "crimson-rose",
  "midnight-noir",
] as const;

export type NewsletterAccentPreset = (typeof NEWSLETTER_ACCENT_PRESETS)[number];

export type NewsletterFormState = "idle" | "open" | "submitting" | "success";

/** Build your own colour atmosphere from a few hex colours (`#RGB` or `#RRGGBB`). */
export interface NewsletterCustomAccent {
  /** Main surface colour */
  base: string;
  /** Light bloom in the top-left corner (derived from `base` when omitted) */
  highlight?: string;
  /** Deep shade at the bottom (derived from `base` when omitted) */
  deep?: string;
  /** Text colour of the white "Subscribe" button (derived from `base` when omitted) */
  ink?: string;
}

/** Every user-facing / screen-reader string, so the banner can be localised. */
export interface NewsletterBannerLabels {
  emailLabel: string;
  closeForm: string;
  errorEmpty: string;
  errorInvalid: string;
  errorGeneric: string;
  errorTimeout: string;
  /** Announced to screen readers when the subscription succeeds */
  successAnnouncement: string;
  /** Accessible name of the sealed envelope when it is not clickable */
  successEnvelope: string;
  /** Accessible name of the sealed envelope button when reset is allowed */
  resetEnvelope: string;
  resetTitle: string;
}

const DEFAULT_LABELS: NewsletterBannerLabels = {
  emailLabel: "Email address",
  closeForm: "Close newsletter signup form",
  errorEmpty: "Please enter your email address.",
  errorInvalid: "Please enter a valid email address.",
  errorGeneric: "Could not subscribe right now. Please try again.",
  errorTimeout: "This is taking longer than expected. Please try again.",
  successAnnouncement: "Subscription confirmed.",
  successEnvelope: "Subscription confirmed.",
  resetEnvelope: "Subscription confirmed. Click to reset newsletter banner.",
  resetTitle: "Click to reset",
};

export interface NewsletterBannerClassNames {
  headline?: string;
  description?: string;
  cta?: string;
  input?: string;
  submit?: string;
}

export interface NewsletterBannerProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onSubmit"> {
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
  /** Color atmosphere preset for the luminous gradient backdrop */
  accentPreset?: NewsletterAccentPreset;
  /** Custom colour atmosphere. Takes priority over `accentPreset` when valid. */
  customAccent?: NewsletterCustomAccent;
  /** Corner border radius in pixels for the banner container (0–48) */
  borderRadius?: number;
  /** When true, clicking the CTA opens both side envelopes and morphs symmetrically into a white glass email capsule */
  interactiveForm?: boolean;
  /** Optional external link when interactiveForm is false */
  href?: string;
  /** Optional callback invoked on valid email submission. Throw to show an error. */
  onSubscribe?: (email: string) => void | Promise<void>;
  /** Milliseconds before a pending `onSubscribe` is treated as failed (0 disables) */
  submitTimeout?: number;
  /** Allow clicking the sealed envelope or pressing Escape in success state to reset the banner */
  allowReset?: boolean;
  /** Optional callback invoked when CTA is clicked */
  onCtaClick?: () => void;
  /** Called whenever the banner moves between idle / open / submitting / success */
  onStateChange?: (state: NewsletterFormState) => void;
  /** Override any user-facing or screen-reader string (for localisation) */
  labels?: Partial<NewsletterBannerLabels>;
  /** Extra class names for inner elements */
  classNames?: NewsletterBannerClassNames;
}

/* -------------------------------------------------------------------------- */
/*  Motion tokens — one shared vocabulary for the whole component              */
/* -------------------------------------------------------------------------- */

type Bezier = [number, number, number, number];

const EASE: Record<"out" | "expo" | "in" | "inOut" | "anticipate", Bezier> = {
  out: [0.22, 1, 0.36, 1],
  expo: [0.16, 1, 0.3, 1],
  in: [0.4, 0, 1, 1],
  inOut: [0.4, 0, 0.2, 1],
  anticipate: [0.36, 0, 0.66, -0.15],
};

const SPRING = {
  /** Envelopes, letter, copy block */
  soft: { type: "spring" as const, stiffness: 195, damping: 25, mass: 0.95 },
  /** The CTA ⇄ capsule morph */
  morph: { type: "spring" as const, stiffness: 245, damping: 27, mass: 0.92 },
  flapOpen: { type: "spring" as const, stiffness: 170, damping: 22, mass: 0.88 },
  flapClose: { type: "spring" as const, stiffness: 250, damping: 25, mass: 0.88 },
  /** Seal badge pop */
  pop: { type: "spring" as const, stiffness: 340, damping: 19, mass: 0.78 },
};

const DISPLAY_FONT =
  "var(--font-display, 'Plus Jakarta Sans'), 'Inter', system-ui, -apple-system, sans-serif";
const SERIF_FONT =
  "var(--font-serif, 'Instrument Serif'), 'Playfair Display', Georgia, 'Times New Roman', serif";

const DESCRIPTION_OPACITY = 0.92;

// Every shell shadow has the same two-part shape so framer can interpolate between them.
// The second part is a spread "ring": it follows the capsule's animated radius exactly.
const SHELL_SHADOW_IDLE =
  "0 14px 30px -6px rgba(10, 4, 48, 0.56), 0 0 0 0px rgba(255, 255, 255, 0)";
const SHELL_SHADOW_GLASS =
  "0 22px 48px -10px rgba(22, 8, 96, 0.4), 0 0 0 0px rgba(255, 255, 255, 0)";
const SHELL_SHADOW_FOCUS =
  "0 22px 48px -10px rgba(22, 8, 96, 0.4), 0 0 0 3px rgba(255, 255, 255, 0.38)";
const RIM_IDLE =
  "inset 0 1px 0 rgba(255, 255, 255, 0.22), inset 0 -1px 0 rgba(255, 255, 255, 0)";
const RIM_GLASS =
  "inset 0 1.5px 0 rgba(255, 255, 255, 0.72), inset 0 -1px 0 rgba(255, 255, 255, 0.16)";

/**
 * Optical grain, rasterised once as a tiling background image. This replaces a
 * live full-banner `feTurbulence` filter, which was re-rendered on every resize.
 */
const GRAIN_URL = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>"
)}")`;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* -------------------------------------------------------------------------- */
/*  Accent presets                                                            */
/* -------------------------------------------------------------------------- */

interface PresetStyle {
  baseBg: string;
  gradientLayers: string;
  ambientShadow: string;
  envelopeShadowColor: string;
  submitInk: string;
}

type RGB = [number, number, number];

function parseHex(input: string | undefined): RGB | null {
  if (!input) return null;
  const hex = input.trim().replace(/^#/, "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

const rgba = ([r, g, b]: RGB, a: number) => `rgba(${r}, ${g}, ${b}, ${a})`;
const toHex = ([r, g, b]: RGB) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
const mix = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

/** Builds a preset with the same layered structure as the hand-tuned ones. */
function buildCustomPreset(accent: NewsletterCustomAccent): PresetStyle | null {
  const base = parseHex(accent.base);
  if (!base) return null;
  const white: RGB = [255, 255, 255];
  const black: RGB = [0, 0, 0];
  const highlight = parseHex(accent.highlight) ?? mix(base, white, 0.82);
  const deep = parseHex(accent.deep) ?? mix(base, black, 0.28);
  const ink = parseHex(accent.ink) ?? mix(base, black, 0.62);
  const lift = mix(base, white, 0.12);

  return {
    baseBg: toHex(base),
    gradientLayers: [
      `radial-gradient(46% 78% at 3% 24%, ${rgba(highlight, 0.94)} 0%, ${rgba(mix(highlight, base, 0.35), 0.68)} 30%, ${rgba(mix(highlight, base, 0.75), 0.22)} 56%, ${rgba(base, 0)} 78%)`,
      `linear-gradient(180deg, ${rgba(mix(highlight, base, 0.2), 0.86)} 0%, ${rgba(mix(highlight, base, 0.6), 0.44)} 18%, ${rgba(base, 0)} 52%)`,
      `radial-gradient(50% 60% at 92% 6%, ${rgba(mix(highlight, base, 0.3), 0.5)} 0%, ${rgba(base, 0)} 68%)`,
      `radial-gradient(72% 84% at 54% 94%, ${toHex(deep)} 0%, ${toHex(base)} 48%, ${toHex(lift)} 100%)`,
    ].join(", "),
    ambientShadow: `0 44px 96px -22px ${rgba(base, 0.34)}, 0 18px 38px -14px ${rgba(base, 0.2)}`,
    envelopeShadowColor: toHex(mix(base, black, 0.45)),
    submitInk: toHex(ink),
  };
}

const PRESET_STYLES: Record<NewsletterAccentPreset, PresetStyle> = {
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
    envelopeShadowColor: "#533A8E",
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
    envelopeShadowColor: "#284B99",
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
    envelopeShadowColor: "#201A46",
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
    envelopeShadowColor: "#0F4C3A",
    submitInk: "#044732",
  },
  "sunset-coral": {
    baseBg: "#D93520",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(255, 234, 214, 0.94) 0%, rgba(255, 174, 138, 0.68) 30%, rgba(238, 92, 58, 0.22) 56%, rgba(232, 61, 37, 0) 78%)",
      "linear-gradient(180deg, rgba(255, 198, 168, 0.86) 0%, rgba(246, 122, 84, 0.44) 18%, rgba(232, 61, 37, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(255, 186, 142, 0.5) 0%, rgba(232, 61, 37, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #B3220F 0%, #D93520 48%, #EA4A29 100%)",
    ].join(", "),
    ambientShadow:
      "0 44px 96px -22px rgba(232, 61, 37, 0.34), 0 18px 38px -14px rgba(232, 61, 37, 0.2)",
    envelopeShadowColor: "#8A281A",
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
    envelopeShadowColor: "#781945",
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
    envelopeShadowColor: "#18181F",
    submitInk: "#111114",
  },
};

interface PaperEnvelopeProps {
  side: "left" | "right";
  idPrefix: string;
  shadowColor: string;
  isOpen: boolean;
  isWriting: boolean;
  /** 0 → 1: how much of the typed email has "filled" the peeking letter */
  typingProgress: number;
  reducedMotion: boolean;
}

const FLAP_OPEN_ANGLE = -172;

const LETTER_LINES = [
  { y: 62, width: 256, opacity: 0.78 },
  { y: 82, width: 204, opacity: 0.62 },
  { y: 102, width: 232, opacity: 0.5 },
] as const;

/**
 * Studio-lit 3D tactile paper envelope with strict 5-layer z-index separation:
 * z-0: Back interior pocket
 * z-1 (open) / z-4 (closed): 3D-hinged triangular top flap (rotateX(-172deg) opens upward & back)
 * z-2: Clipped peeking white letter card
 * z-3: Front V-cutout pocket wings & bottom fold
 */
function PaperEnvelope({
  side,
  idPrefix,
  shadowColor,
  isOpen,
  isWriting,
  typingProgress,
  reducedMotion,
}: PaperEnvelopeProps) {
  const uid = `${idPrefix}-${side}`;
  const isRight = side === "right";

  // The flap angle is a motion value, so its stacking order (in front of / behind
  // the letter) is derived from the *real* rotation. No timed z-index hacks, and
  // it stays correct even when the form is opened and closed in quick succession.
  const flapRotate = useMotionValue(isOpen ? FLAP_OPEN_ANGLE : 0);
  const flapZIndex = useTransform(flapRotate, (angle) => (angle < -90 ? 1 : 4));

  useEffect(() => {
    const target = isOpen ? FLAP_OPEN_ANGLE : 0;
    if (reducedMotion) {
      flapRotate.set(target);
      return;
    }
    const controls = animate(flapRotate, target, {
      ...(isOpen ? SPRING.flapOpen : SPRING.flapClose),
      delay: isOpen ? 0.02 : 0,
    });
    return () => controls.stop();
  }, [isOpen, reducedMotion, flapRotate]);

  const letterTransition = reducedMotion
    ? { duration: 0 }
    : { ...SPRING.soft, delay: isOpen ? 0.12 : 0 };

  // Letter lines fill in as the email is typed.
  const lineFill = (index: number) =>
    isOpen
      ? 0.3 +
        0.7 *
          Math.min(Math.max(typingProgress * LETTER_LINES.length - index, 0), 1)
      : 0.3;

  return (
    <div
      className="relative aspect-[440/310] w-full select-none"
      style={{ perspective: "1000px" }}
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
            <stop offset="0%" stopColor="#D6C8EA" />
            <stop offset="45%" stopColor="#E8DFF6" />
            <stop offset="100%" stopColor="#F6F1FC" />
          </linearGradient>

          <filter
            id={`${uid}-outer-float`}
            x="-16%"
            y="-16%"
            width="132%"
            height="136%"
          >
            <feDropShadow
              dx={isRight ? "-6" : "6"}
              dy="12"
              stdDeviation="14"
              floodColor={shadowColor}
              floodOpacity="0.28"
            />
          </filter>
        </defs>

        <g filter={`url(#${uid}-outer-float)`}>
          <rect
            x="10"
            y="10"
            width="420"
            height="290"
            rx="26"
            fill={`url(#${uid}-interior)`}
          />
        </g>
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
          className="absolute inset-x-[8%] top-[10%] h-[76%]"
        >
          <svg
            viewBox="0 0 368 230"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full overflow-visible"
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
                <stop offset="85%" stopColor="#FAF6FE" />
                <stop offset="100%" stopColor="#F3ECF9" />
              </linearGradient>
              <filter
                id={`${uid}-letter-shadow`}
                x="-12%"
                y="-12%"
                width="124%"
                height="130%"
              >
                <feDropShadow
                  dx="0"
                  dy="6"
                  stdDeviation="9"
                  floodColor={shadowColor}
                  floodOpacity="0.18"
                />
              </filter>
            </defs>
            <g filter={`url(#${uid}-letter-shadow)`}>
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
            </g>
            {/* Letter lines — they fill in while the email is being typed */}
            <rect
              x="34"
              y="36"
              width="124"
              height="10"
              rx="5"
              fill="#D4C7EE"
              fillOpacity="0.65"
            />
            {LETTER_LINES.map((line, index) => (
              <m.rect
                key={line.y}
                x="34"
                y={line.y}
                height="7.5"
                rx="3.75"
                fill="#E2DAF4"
                fillOpacity={line.opacity}
                initial={false}
                animate={{ width: line.width * lineFill(index) }}
                transition={reducedMotion ? { duration: 0 } : SPRING.soft}
              />
            ))}
          </svg>
        </m.div>
      </div>

      {/* LAYER 3 (z-[3]): Front Envelope Pocket (Side Wings + Bottom Fold) */}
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
            <stop offset="68%" stopColor="#FCF7FD" />
            <stop offset="100%" stopColor="#EFE4F5" />
          </linearGradient>

          <linearGradient
            id={`${uid}-wing-right`}
            x1="100%"
            y1="40%"
            x2="0%"
            y2="60%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FBF6FC" />
            <stop offset="100%" stopColor="#EFE3F5" />
          </linearGradient>

          <linearGradient
            id={`${uid}-bottom-fold`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#ECE1F4" />
            <stop offset="28%" stopColor="#F8F1FB" />
            <stop offset="72%" stopColor="#FDFBFE" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          <filter
            id={`${uid}-crease-blur`}
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
          >
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>

        <g clipPath={`url(#${uid}-pocket-clip)`}>
          {/* Left & right V-cutout pocket wings */}
          <path d="M10 18 L194 162 L10 296 Z" fill={`url(#${uid}-wing-left)`} />
          <path
            d="M430 18 L246 162 L430 296 Z"
            fill={`url(#${uid}-wing-right)`}
          />

          {/* Soft blurred ambient shadow along lower fold seams */}
          <path
            d="M16 300 L186 154 C206 138 234 138 254 154 L424 300"
            stroke="#C4B0DC"
            strokeOpacity="0.45"
            strokeWidth="6"
            fill="none"
            filter={`url(#${uid}-crease-blur)`}
          />

          {/* Bottom triangular fold panel */}
          <path
            d="M18 300 L188 156 C206 141 234 141 252 156 L422 300 Z"
            fill={`url(#${uid}-bottom-fold)`}
          />

          {/* Warm specular edge hugging bottom fold */}
          <path
            d="M22 299 L189 157 C207 142 233 142 251 157 L418 299"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.5"
            fill="none"
          />
        </g>

        {/* Delicate outer specular rim on the pocket */}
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

      {/* LAYER 1 (open) / LAYER 4 (closed): 3D-Hinged Top Triangular Flap */}
      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          rotateX: flapRotate,
          zIndex: flapZIndex,
          transformOrigin: "50% 3.5%",
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
      >
        {/* Front Face of Flap (visible when closed, facing +Z) */}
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
              <stop offset="62%" stopColor="#FEFCFF" />
              <stop offset="100%" stopColor="#F7EFFB" />
            </linearGradient>

            <filter
              id={`${uid}-flap-occlusion`}
              x="-20%"
              y="-20%"
              width="140%"
              height="160%"
            >
              <feDropShadow
                dx={isRight ? "-2" : "2"}
                dy="14"
                stdDeviation="12"
                floodColor={shadowColor}
                floodOpacity="0.22"
              />
              <feDropShadow
                dx="0"
                dy="4"
                stdDeviation="4"
                floodColor="#8E70B8"
                floodOpacity="0.16"
              />
            </filter>
          </defs>

          <g filter={`url(#${uid}-flap-occlusion)`}>
            <path
              d="M10 28 C10 18 18 10 28 10 L412 10 C422 10 430 18 430 28 L430 32 L244 176 C230 187 210 187 196 176 L10 32 Z"
              fill={`url(#${uid}-flap-front)`}
            />
          </g>
          <path
            d="M24 11.5 L416 11.5"
            stroke="#FFFFFF"
            strokeOpacity="0.96"
            strokeWidth="2"
          />
        </svg>

        {/* Inner Backface of Flap (rotateY(180deg) keeps tip pointing UP once parent rotates -172deg) */}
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
              <stop offset="0%" stopColor="#EFE6F7" />
              <stop offset="48%" stopColor="#FAF6FD" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <filter
              id={`${uid}-flap-back-shadow`}
              x="-16%"
              y="-16%"
              width="132%"
              height="140%"
            >
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="10"
                floodColor={shadowColor}
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <g filter={`url(#${uid}-flap-back-shadow)`}>
            <path
              d="M10 28 C10 18 18 10 28 10 L412 10 C422 10 430 18 430 28 L430 32 L246 176 C230 188 210 188 194 176 L10 32 Z"
              fill={`url(#${uid}-flap-back)`}
              stroke="#FFFFFF"
              strokeOpacity="0.92"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      </m.div>
    </div>
  );
}

interface MergedSealedEnvelopeProps {
  idPrefix: string;
  shadowColor: string;
  reducedMotion: boolean;
  allowReset: boolean;
  onReset: () => void;
  labels: NewsletterBannerLabels;
}

/**
 * Centered merged studio-lit matte white paper envelope that emerges smoothly
 * at the exact bottom-center convergence point as the two side envelopes fuse,
 * stamped with a raised 3D porcelain-white & embossed emerald-teal checkmark seal.
 */
function MergedSealedEnvelope({
  idPrefix,
  shadowColor,
  reducedMotion,
  allowReset,
  onReset,
  labels,
}: MergedSealedEnvelopeProps) {
  const uid = `${idPrefix}-merged`;
  const buttonRef = useRef<HTMLButtonElement>(null);

  // The email form unmounts on success, which would drop keyboard focus onto
  // <body>. Hand it to the reset button (only if focus really was lost).
  useEffect(() => {
    if (!allowReset) return;
    const timer = window.setTimeout(
      () => {
        const active = document.activeElement;
        if (!active || active === document.body) {
          buttonRef.current?.focus({ preventScroll: true });
        }
      },
      reducedMotion ? 0 : 420
    );
    return () => window.clearTimeout(timer);
  }, [allowReset, reducedMotion]);

  const motionAnimationProps = {
    initial: reducedMotion
      ? { opacity: 0 }
      : { opacity: 0, y: 175, x: -20, rotate: -3.5, scale: 0.94 },
    animate: reducedMotion
      ? { opacity: 1 }
      : {
          opacity: 1,
          y: 0,
          x: 0,
          rotate: 0,
          scale: 1,
          transition: {
            y: {
              duration: 0.64,
              delay: 0.18,
              ease: EASE.expo,
            },
            x: {
              duration: 0.68,
              delay: 0.18,
              ease: EASE.out,
            },
            rotate: {
              duration: 0.68,
              delay: 0.18,
              ease: EASE.out,
            },
            scale: {
              duration: 0.62,
              delay: 0.18,
              ease: EASE.expo,
            },
            opacity: { duration: 0.24, delay: 0.18, ease: "easeOut" as const },
          },
        },
    exit: reducedMotion
      ? { opacity: 0 }
      : {
          opacity: 0,
          y: 165,
          x: 16,
          rotate: 3,
          scale: 0.95,
          transition: {
            duration: 0.34,
            ease: EASE.inOut,
          },
        },
  };

  const envelopeVisual = (
    <>
      {/* Soft ambient rise glow behind the ascending sealed envelope */}
      {!reducedMotion ? (
        <m.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.78 }}
          animate={{
            opacity: [0, 0.48, 0],
            scale: [0.8, 1.12, 1.2],
          }}
          transition={{
            duration: 0.75,
            delay: 0.32,
            ease: EASE.out,
          }}
          className="pointer-events-none absolute -inset-x-10 -top-8 bottom-0 -z-10 rounded-full blur-2xl"
          style={{
            background:
              "radial-gradient(60% 60% at 50% 55%, rgba(255, 255, 255, 0.52) 0%, rgba(196, 178, 255, 0.22) 55%, rgba(255, 255, 255, 0) 100%)",
          }}
        />
      ) : null}

      <svg
        viewBox="0 0 440 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-auto w-full overflow-visible"
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <path d="M10 17 C10 11.5 14.5 8 20 8 L420 8 C425.5 8 430 11.5 430 17 L430 180 L10 180 Z" />
          </clipPath>

          <linearGradient
            id={`${uid}-body`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="52%" stopColor="#FAF6FD" />
            <stop offset="100%" stopColor="#F1E9F8" />
          </linearGradient>

          <linearGradient
            id={`${uid}-wing-l`}
            x1="0%"
            y1="45%"
            x2="100%"
            y2="55%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FAF5FC" />
            <stop offset="100%" stopColor="#EFE5F6" />
          </linearGradient>

          <linearGradient
            id={`${uid}-wing-r`}
            x1="100%"
            y1="45%"
            x2="0%"
            y2="55%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FAF5FC" />
            <stop offset="100%" stopColor="#EFE5F6" />
          </linearGradient>

          <linearGradient
            id={`${uid}-lower`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#EDE3F5" />
            <stop offset="30%" stopColor="#F8F3FC" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          <linearGradient
            id={`${uid}-flap`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="62%" stopColor="#FEFCFF" />
            <stop offset="100%" stopColor="#F4EBF8" />
          </linearGradient>

          <filter
            id={`${uid}-outer-shadow`}
            x="-16%"
            y="-28%"
            width="132%"
            height="156%"
          >
            <feDropShadow
              dx="0"
              dy="-4"
              stdDeviation="16"
              floodColor={shadowColor}
              floodOpacity="0.34"
            />
          </filter>

          <filter
            id={`${uid}-crease-blur`}
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
          >
            <feGaussianBlur stdDeviation="2.8" />
          </filter>

          <filter
            id={`${uid}-flap-shadow`}
            x="-16%"
            y="-20%"
            width="132%"
            height="165%"
          >
            <feDropShadow
              dx="0"
              dy="9"
              stdDeviation="8.5"
              floodColor={shadowColor}
              floodOpacity="0.2"
            />
            <feDropShadow
              dx="0"
              dy="2.5"
              stdDeviation="2.5"
              floodColor="#8A6EB6"
              floodOpacity="0.16"
            />
          </filter>
        </defs>

        {/* Outer soft studio elevation shadow */}
        <g filter={`url(#${uid}-outer-shadow)`}>
          <path
            d="M10 17 C10 11.5 14.5 8 20 8 L420 8 C425.5 8 430 11.5 430 17 L430 180 L10 180 Z"
            fill={`url(#${uid}-body)`}
          />
        </g>

        {/* Envelope interior fold geometry */}
        <g clipPath={`url(#${uid}-clip)`}>
          <path d="M10 17 L200 100 L10 180 Z" fill={`url(#${uid}-wing-l)`} />
          <path d="M430 17 L240 100 L430 180 Z" fill={`url(#${uid}-wing-r)`} />

          <path
            d="M52 174 L198 98 C212 91 228 91 242 98 L388 174"
            stroke="#BFAAD9"
            strokeOpacity="0.52"
            strokeWidth="4.8"
            fill="none"
            filter={`url(#${uid}-crease-blur)`}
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

          <g filter={`url(#${uid}-flap-shadow)`}>
            <path
              d="M10 13 C10 10 13.5 8 19 8 L421 8 C426.5 8 430 10 430 13 L426 22 C422 30.5 414 36.5 402 41 L234 102 C225 105.5 215 105.5 206 102 L38 41 C26 36.5 18 30.5 14 22 Z"
              fill={`url(#${uid}-flap)`}
            />
          </g>

          <path
            d="M19 9 L421 9"
            stroke="#FFFFFF"
            strokeOpacity="1"
            strokeWidth="2"
          />
        </g>

        <path
          d="M10.6 180 L10.6 17 C10.6 12 14.8 8.6 20 8.6 L420 8.6 C425.2 8.6 429.4 12 429.4 17 L429.4 180"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1.2"
          fill="none"
        />
      </svg>

      {/* Raised 3D White Porcelain & Embossed Emerald-Teal Checkmark Seal Badge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[56.8%] aspect-square w-[17.8%] -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 ease-out group-hover:scale-[1.06]"
      >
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
                  transition: { ...SPRING.pop, delay: 0.5 },
                }
          }
          className="h-full w-full"
        >
          <svg
            viewBox="0 0 88 88"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full overflow-visible"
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
                <stop offset="70%" stopColor="#FCF9FE" />
                <stop offset="100%" stopColor="#E9E2F2" />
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
              <filter
                id={`${uid}-seal-drop`}
                x="-35%"
                y="-30%"
                width="170%"
                height="185%"
              >
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="6.5"
                  floodColor="#5B428A"
                  floodOpacity="0.28"
                />
                <feDropShadow
                  dx="0"
                  dy="2"
                  stdDeviation="2"
                  floodColor="#5B428A"
                  floodOpacity="0.16"
                />
              </filter>
            </defs>

            <g filter={`url(#${uid}-seal-drop)`}>
              <circle
                cx="44"
                cy="44"
                r="38"
                fill={`url(#${uid}-seal-disc-inner)`}
                stroke="#FFFFFF"
                strokeWidth="1.8"
              />
            </g>

            <circle
              cx="44"
              cy="44"
              r="27"
              fill="#F1FAF6"
              fillOpacity="0.82"
            />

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
                      duration: 0.3,
                      delay: 0.62,
                      ease: EASE.out,
                    },
              }}
            />

            {/* Success flourish: a light sweep across the seal + one expanding ring */}
            {!reducedMotion ? (
              <>
                <defs>
                  <clipPath id={`${uid}-seal-shine-clip`}>
                    <circle cx="44" cy="44" r="37" />
                  </clipPath>
                </defs>
                <g clipPath={`url(#${uid}-seal-shine-clip)`}>
                  <m.path
                    d="M0 0 H16 L4 88 H-12 Z"
                    fill="#FFFFFF"
                    fillOpacity="0.6"
                    initial={{ x: -30, opacity: 0 }}
                    animate={{ x: 120, opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 0.75, delay: 0.95, ease: EASE.inOut }}
                  />
                </g>
                <m.circle
                  cx="44"
                  cy="44"
                  r="38"
                  stroke="#16B784"
                  strokeWidth="2"
                  fill="none"
                  initial={{ opacity: 0, scale: 1 }}
                  animate={{ opacity: [0, 0.5, 0], scale: [1, 1.35, 1.6] }}
                  transition={{ duration: 0.85, delay: 0.8, ease: EASE.out }}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                />
              </>
            ) : null}
          </svg>
        </m.div>
      </div>
    </>
  );

  if (!allowReset) {
    return (
      <m.div
        role="img"
        aria-label={labels.successEnvelope}
        {...motionAnimationProps}
        className="relative block w-full select-none"
      >
        {envelopeVisual}
      </m.div>
    );
  }

  return (
    <m.button
      ref={buttonRef}
      type="button"
      onClick={onReset}
      aria-label={labels.resetEnvelope}
      title={labels.resetTitle}
      {...motionAnimationProps}
      whileHover={reducedMotion ? undefined : { y: -3 }}
      whileTap={reducedMotion ? undefined : { scale: 0.99 }}
      className="group relative block w-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
    >
      {envelopeVisual}
    </m.button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Form state machine                                                        */
/* -------------------------------------------------------------------------- */

type FormAction =
  | { type: "OPEN" }
  | { type: "CLOSE" }
  | { type: "SUBMIT" }
  | { type: "SUCCESS" }
  | { type: "FAIL" };

function formReducer(
  state: NewsletterFormState,
  action: FormAction
): NewsletterFormState {
  switch (action.type) {
    case "OPEN":
      return state === "idle" ? "open" : state;
    case "SUBMIT":
      return state === "open" ? "submitting" : state;
    case "SUCCESS":
      return state === "submitting" ? "success" : state;
    case "FAIL":
      return state === "submitting" ? "open" : state;
    case "CLOSE":
      return "idle";
    default:
      return state;
  }
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string
): Promise<T> {
  if (!Number.isFinite(ms) || ms <= 0) return promise;
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      }
    );
  });
}

type EnvelopeMode = "rest" | "hover" | "form" | "success";

interface EnvelopePose {
  /** Outward travel in % of the envelope's own width (negative = toward centre) */
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity: number;
}

const ENVELOPE_POSES: Record<EnvelopeMode, EnvelopePose> = {
  rest: { x: 0, y: 0, rotate: 13.5, scale: 1, opacity: 1 },
  hover: { x: -1.5, y: -2.5, rotate: 12, scale: 1, opacity: 1 },
  form: { x: 12, y: 6, rotate: 16.5, scale: 0.97, opacity: 1 },
  success: { x: 22, y: 118, rotate: 26, scale: 0.94, opacity: 0 },
};

const ENVELOPE_POSES_REDUCED: Record<EnvelopeMode, EnvelopePose> = {
  rest: { x: 0, y: 0, rotate: 13.5, scale: 1, opacity: 1 },
  hover: { x: 0, y: 0, rotate: 13.5, scale: 1, opacity: 1 },
  form: { x: 10, y: 5, rotate: 13.5, scale: 1, opacity: 1 },
  success: { x: 16, y: 115, rotate: 20, scale: 1, opacity: 0 },
};

/** `dir` is +1 for the left envelope and −1 for the right one (mirror image). */
function getEnvelopeTarget(dir: 1 | -1, mode: EnvelopeMode, reduced: boolean) {
  const pose = (reduced ? ENVELOPE_POSES_REDUCED : ENVELOPE_POSES)[mode];
  return {
    x: `${-dir * pose.x}%`,
    y: `${pose.y}%`,
    rotate: dir * pose.rotate,
    scale: pose.scale,
    opacity: pose.opacity,
  };
}

const ENVELOPE_CLASS = {
  left: "pointer-events-none absolute -bottom-[15%] -left-[13%] z-[2] w-[35%] min-w-[146px] max-w-[356px] opacity-95 sm:opacity-100 sm:-bottom-[18%] sm:-left-[7%] md:-bottom-[22%] md:-left-[3.5%] md:w-[37%]",
  right:
    "pointer-events-none absolute -bottom-[15%] -right-[13%] z-[2] w-[35%] min-w-[146px] max-w-[356px] opacity-95 sm:opacity-100 sm:-bottom-[18%] sm:-right-[7%] md:-bottom-[22%] md:-right-[3.5%] md:w-[37%]",
} as const;

interface RevealLineProps {
  children: React.ReactNode;
  delay?: number;
  reducedMotion: boolean;
}

/** One headline line that slides up out of a mask (and back down on exit). */
function RevealLine({ children, delay = 0, reducedMotion }: RevealLineProps) {
  return (
    <span className="-mx-[0.12em] -my-[0.25em] block overflow-hidden px-[0.12em] py-[0.25em]">
      <m.span
        className="block"
        initial={reducedMotion ? { opacity: 0 } : { y: "130%" }}
        animate={
          reducedMotion
            ? { opacity: 1, transition: { duration: 0.2 } }
            : {
                y: "0%",
                transition: { duration: 0.7, delay, ease: EASE.expo },
              }
        }
        exit={
          reducedMotion
            ? { opacity: 0, transition: { duration: 0.12 } }
            : {
                y: "-130%",
                transition: { duration: 0.3, ease: EASE.in },
              }
        }
      >
        {children}
      </m.span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  NewsletterBanner                                                          */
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
    accentPreset = "electric-violet",
    customAccent,
    borderRadius = 26,
    interactiveForm = true,
    allowReset = true,
    href,
    onSubscribe,
    submitTimeout = 15000,
    onCtaClick,
    onStateChange,
    labels: labelsProp,
    classNames,
    className,
    style,
    onPointerEnter,
    onPointerLeave,
    onPointerMove,
    ...props
  },
  ref
) {
  const rawId = useId();
  const idPrefix = rawId.replace(/:/g, "");
  const prefersReducedMotion = Boolean(useReducedMotion());
  const labels = useMemo(
    () => ({ ...DEFAULT_LABELS, ...labelsProp }),
    [labelsProp]
  );

  const [rawState, dispatch] = useReducer(formReducer, "idle");
  // A non-interactive banner never leaves the idle state.
  const formState: NewsletterFormState = interactiveForm ? rawState : "idle";

  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isCapsuleFocused, setIsCapsuleFocused] = useState(false);
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [labelWidth, setLabelWidth] = useState<number | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ctaButtonRef = useRef<HTMLButtonElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const shouldRestoreFocusRef = useRef(false);
  const mountedRef = useRef(true);
  const submitIdRef = useRef(0);
  const rectRef = useRef<{ rect: DOMRect; at: number } | null>(null);
  const previousStateRef = useRef<NewsletterFormState>(formState);

  const setRefs = useCallback(
    (node: HTMLElement | null) => {
      sectionRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLElement | null>).current = node;
    },
    [ref]
  );

  // Zero-rerender pointer tracking: drives the specular sheen and envelope parallax
  const pointerX = useMotionValue(480);
  const pointerY = useMotionValue(214);
  const smoothX = useSpring(pointerX, { stiffness: 180, damping: 30 });
  const smoothY = useSpring(pointerY, { stiffness: 180, damping: 30 });
  const specularSheen = useMotionTemplate`radial-gradient(460px circle at ${smoothX}px ${smoothY}px, rgba(255, 255, 255, 0.14), transparent 72%)`;
  const leftParallaxX = useTransform(smoothX, [0, 960], [8, -8]);
  const rightParallaxX = useTransform(smoothX, [0, 960], [12, -12]);
  const parallaxY = useTransform(smoothY, [0, 428], [5, -5]);

  const customPreset = useMemo(
    () => (customAccent ? buildCustomPreset(customAccent) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      customAccent?.base,
      customAccent?.highlight,
      customAccent?.deep,
      customAccent?.ink,
    ]
  );
  const preset =
    customPreset ??
    PRESET_STYLES[accentPreset] ??
    PRESET_STYLES["electric-violet"];
  const resolvedRadius = Math.max(
    0,
    Math.min(48, Number.isFinite(borderRadius) ? borderRadius : 26)
  );

  /* ------------------------------ effects ------------------------------ */

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (previousStateRef.current === formState) return;
    previousStateRef.current = formState;
    onStateChange?.(formState);
  }, [formState, onStateChange]);

  useEffect(() => {
    if (!interactiveForm) dispatch({ type: "CLOSE" });
  }, [interactiveForm]);

  useEffect(() => {
    if (formState === "open") {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 180);
      return () => window.clearTimeout(timer);
    }
    if (formState === "idle" && shouldRestoreFocusRef.current) {
      shouldRestoreFocusRef.current = false;
      const timer = window.setTimeout(() => {
        ctaButtonRef.current?.focus();
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [formState]);

  useEffect(() => {
    if (formState !== "success" || !allowReset) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        shouldRestoreFocusRef.current = true;
        setErrorMessage(null);
        dispatch({ type: "CLOSE" });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [formState, allowReset]);

  // Pause the idle float when the banner is scrolled out of view.
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Measure the real label width instead of guessing from the character count,
  // so the idle button fits any language or font.
  useIsomorphicLayoutEffect(() => {
    const node = measureRef.current;
    if (!node) return;
    const update = () => setLabelWidth(Math.ceil(node.getBoundingClientRect().width));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ctaLabel]);

  /* ------------------------------ handlers ----------------------------- */

  const refreshRect = useCallback(() => {
    const node = sectionRef.current;
    if (!node) return null;
    const rect = node.getBoundingClientRect();
    rectRef.current = { rect, at: performance.now() };
    return rect;
  }, []);

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    onPointerEnter?.(e);
    // Touch has no hover: don't leave the envelopes stuck in their hover pose.
    if (e.pointerType === "touch") return;
    setIsHovered(true);
    refreshRect();
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    onPointerLeave?.(e);
    setIsHovered(false);
    rectRef.current = null;
    pointerX.set(480);
    pointerY.set(214);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    onPointerMove?.(e);
    if (prefersReducedMotion || e.pointerType === "touch") return;
    const cached = rectRef.current;
    // Re-measure at most ~8×/s instead of on every move (avoids forced layout).
    const rect =
      cached && performance.now() - cached.at < 120 ? cached.rect : refreshRect();
    if (!rect) return;
    pointerX.set(e.clientX - rect.left);
    pointerY.set(e.clientY - rect.top);
  };

  const handlePrimaryCta = () => {
    onCtaClick?.();
    if (interactiveForm) {
      setErrorMessage(null);
      dispatch({ type: "OPEN" });
    }
  };

  const shake = () => {
    if (prefersReducedMotion) return;
    const node = shakeRef.current;
    if (!node || typeof node.animate !== "function") return;
    node.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-7px)" },
        { transform: "translateX(6px)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(3px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 420, easing: "cubic-bezier(0.36, 0.07, 0.19, 0.97)" }
    );
  };

  const reportError = (message: string) => {
    setErrorMessage(message);
    shake();
  };

  const triggerSubmit = async () => {
    if (formState !== "open") return;
    const rawValue = email.trim() || inputRef.current?.value?.trim() || "";
    if (!rawValue) {
      reportError(labels.errorEmpty);
      inputRef.current?.focus();
      return;
    }
    if (!EMAIL_PATTERN.test(rawValue)) {
      reportError(labels.errorInvalid);
      inputRef.current?.focus();
      return;
    }

    setErrorMessage(null);
    const submitId = ++submitIdRef.current;
    dispatch({ type: "SUBMIT" });
    try {
      await withTimeout(
        Promise.resolve(onSubscribe?.(rawValue)),
        submitTimeout,
        labels.errorTimeout
      );
      // Ignore results that arrive after the banner was closed or unmounted.
      if (!mountedRef.current || submitId !== submitIdRef.current) return;
      dispatch({ type: "SUCCESS" });
      setEmail("");
      if (
        !prefersReducedMotion &&
        typeof navigator !== "undefined" &&
        typeof navigator.vibrate === "function"
      ) {
        navigator.vibrate(10);
      }
    } catch (err) {
      if (!mountedRef.current || submitId !== submitIdRef.current) return;
      const message =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : labels.errorGeneric;
      reportError(message);
      dispatch({ type: "FAIL" });
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void triggerSubmit();
  };

  const handleCloseForm = () => {
    shouldRestoreFocusRef.current = true;
    submitIdRef.current += 1;
    setErrorMessage(null);
    setIsCapsuleFocused(false);
    dispatch({ type: "CLOSE" });
  };

  /* ------------------------------ derived ------------------------------ */

  const isFormActive = formState === "open" || formState === "submitting";
  const isSuccess = formState === "success";
  const isGlassSurface = formState !== "idle";
  const isWriting = isFormActive && email.trim().length > 0;
  const typingProgress = Math.min(email.trim().length / 24, 1);
  const resolvedSuccessDescription =
    successDescription ??
    successMessage ??
    "We've sent a confirmation to your inbox.";

  const envelopeMode: EnvelopeMode = isSuccess
    ? "success"
    : isFormActive
      ? "form"
      : isHovered
        ? "hover"
        : "rest";
  const floatActive = !prefersReducedMotion && isInView && formState === "idle";

  const morphSpring = prefersReducedMotion ? { duration: 0 } : SPRING.morph;

  const envelopeTransition = prefersReducedMotion
    ? { duration: 0 }
    : isSuccess
      ? {
          y: { duration: 0.46, delay: 0.04, ease: EASE.anticipate },
          x: { duration: 0.46, delay: 0.04, ease: EASE.out },
          rotate: { duration: 0.46, delay: 0.04, ease: EASE.out },
          scale: { duration: 0.42, delay: 0.04, ease: "easeIn" as const },
          opacity: { duration: 0.28, delay: 0.16, ease: "easeOut" as const },
        }
      : {
          ...SPRING.soft,
          opacity: { duration: 0.26, ease: "easeOut" as const },
        };

  // Fallback estimate is only used for the very first (server) render.
  const idleButtonWidth = Math.max(
    180,
    labelWidth !== null
      ? labelWidth + 88
      : Math.round(ctaLabel.length * 9 + 64)
  );

  const shellTarget = isFormActive
    ? {
        width: 462,
        height: 54,
        borderRadius: 15,
        borderColor: isCapsuleFocused
          ? "rgba(255, 255, 255, 0.9)"
          : "rgba(255, 255, 255, 0.52)",
        boxShadow: isCapsuleFocused ? SHELL_SHADOW_FOCUS : SHELL_SHADOW_GLASS,
        opacity: 1,
        scale: 1,
        y: 0,
      }
    : isSuccess
      ? {
          width: 56,
          height: 44,
          borderRadius: 14,
          borderColor: "rgba(255, 255, 255, 0)",
          boxShadow: SHELL_SHADOW_GLASS,
          opacity: 0,
          scale: 0.76,
          y: 14,
        }
      : {
          width: idleButtonWidth,
          height: 44,
          borderRadius: 11,
          borderColor: "rgba(255, 255, 255, 0.18)",
          boxShadow: SHELL_SHADOW_IDLE,
          opacity: 1,
          scale: 1,
          y: 0,
        };

  const envelopeSides = [
    {
      side: "left" as const,
      dir: 1 as const,
      parallaxX: leftParallaxX,
      floatDuration: 6.6,
      floatDelay: 0,
    },
    {
      side: "right" as const,
      dir: -1 as const,
      parallaxX: rightParallaxX,
      floatDuration: 7.4,
      floatDelay: 1.1,
    },
  ];

  const ctaClassName = cn(
    "group inline-flex h-full w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-5 text-[14px] font-medium tracking-[-0.01em] text-white",
    "transition-[background-color,transform] duration-150 ease-out hover:bg-white/5 active:scale-[0.98]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white",
    classNames?.cta
  );

  const ctaInner = (
    <>
      <span>{ctaLabel}</span>
      <ArrowUpRight
        aria-hidden="true"
        className="h-[15px] w-[15px] shrink-0 transition-transform duration-150 ease-out group-hover:-translate-y-[1.5px] group-hover:translate-x-[1.5px]"
        strokeWidth={2.2}
      />
    </>
  );

  const headingStyle: React.CSSProperties = {
    fontFamily: DISPLAY_FONT,
    textShadow: "0 1px 14px rgba(26, 8, 120, 0.2)",
  };
  const italicStyle: React.CSSProperties = {
    fontFamily: SERIF_FONT,
    fontSize: "1.15em",
    paddingRight: "0.06em",
  };
  const headingClass = cn(
    "text-[34px] font-semibold leading-[1.06] tracking-[-0.036em] text-white sm:text-[46px] md:text-[54px]",
    classNames?.headline
  );
  const descriptionClass = cn(
    "mt-3.5 text-[14px] font-normal leading-[1.48] tracking-[-0.005em] text-white sm:text-[15.5px]",
    classNames?.description
  );
  const descriptionStyle: React.CSSProperties = {
    textShadow: "0 1px 12px rgba(10, 4, 60, 0.16)",
  };

  const rootVars = {
    "--nb-radius": `${resolvedRadius}px`,
    "--nb-accent": preset.baseBg,
  } as React.CSSProperties;

  return (
    <LazyMotion features={domAnimation}>
      <section
        ref={setRefs}
        aria-labelledby={`${idPrefix}-heading`}
        data-state={formState}
        {...props}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        className={cn(
          "relative min-h-[360px] w-full max-w-[960px] overflow-hidden px-6 py-12 sm:min-h-[400px] sm:px-12 sm:py-16 md:min-h-[428px] md:pt-[64px] md:pb-[58px]",
          "text-white antialiased tabular-nums dark:ring-1 dark:ring-white/15",
          className
        )}
        style={{
          backgroundColor: preset.baseBg,
          backgroundImage: preset.gradientLayers,
          boxShadow: preset.ambientShadow,
          borderRadius: resolvedRadius,
          ...rootVars,
          ...style,
        }}
      >
        {/* Keep browser autofill preview & selection transparent inside the glass capsule */}
        <style>{`
          input[data-newsletter-glass="${idPrefix}"] {
            background: transparent !important;
            color: #ffffff !important;
            caret-color: #ffffff !important;
          }
          input[data-newsletter-glass="${idPrefix}"]:-webkit-autofill,
          input[data-newsletter-glass="${idPrefix}"]:-webkit-autofill:hover,
          input[data-newsletter-glass="${idPrefix}"]:-webkit-autofill:focus,
          input[data-newsletter-glass="${idPrefix}"]:-webkit-autofill:active {
            -webkit-text-fill-color: #ffffff !important;
            -webkit-box-shadow: 0 0 0 1000px transparent inset !important;
            box-shadow: 0 0 0 1000px transparent inset !important;
            background-color: transparent !important;
            background-image: none !important;
            transition: background-color 99999s ease-in-out 0s, color 99999s ease-in-out 0s !important;
            caret-color: #ffffff !important;
          }
          input[data-newsletter-glass="${idPrefix}"]:-internal-autofill-previewed,
          input[data-newsletter-glass="${idPrefix}"]:-internal-autofill-selected {
            -webkit-text-fill-color: #ffffff !important;
            -webkit-box-shadow: 0 0 0 1000px transparent inset !important;
            box-shadow: 0 0 0 1000px transparent inset !important;
            background-color: transparent !important;
          }
        `}</style>

        {/* Persistent live region: announced reliably because it is always mounted */}
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {isSuccess
            ? `${labels.successAnnouncement} ${resolvedSuccessDescription}`
            : ""}
        </span>

        {/* Subtle interactive pointer-following specular sheen */}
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

        {/* Optical grain to prevent OLED gradient banding (rasterised once, tiled) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] opacity-[0.045] mix-blend-overlay"
          style={{ backgroundImage: GRAIN_URL, backgroundSize: "180px 180px" }}
        />

        {/* Crisp luminous inner bevel rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] ring-1 ring-inset ring-white/35 dark:ring-white/25"
          style={{ borderRadius: resolvedRadius }}
        />

        {/* Side paper envelopes — mirrored; parallax → idle float → state pose */}
        {envelopeSides.map(
          ({ side, dir, parallaxX, floatDuration, floatDelay }) => (
            <m.div
              key={side}
              aria-hidden="true"
              className={ENVELOPE_CLASS[side]}
              style={{ x: parallaxX, y: parallaxY }}
            >
              <m.div
                initial={false}
                animate={
                  floatActive
                    ? { y: [0, -5, 0], rotate: [0, 0.6, 0] }
                    : { y: 0, rotate: 0 }
                }
                transition={
                  floatActive
                    ? {
                        duration: floatDuration,
                        delay: floatDelay,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                    : { duration: 0.5, ease: EASE.out }
                }
              >
                <m.div
                  initial={false}
                  animate={getEnvelopeTarget(dir, envelopeMode, prefersReducedMotion)}
                  transition={envelopeTransition}
                  style={{ willChange: "transform" }}
                >
                  <PaperEnvelope
                    side={side}
                    idPrefix={idPrefix}
                    shadowColor={preset.envelopeShadowColor}
                    isOpen={isFormActive}
                    isWriting={isWriting}
                    typingProgress={typingProgress}
                    reducedMotion={prefersReducedMotion}
                  />
                </m.div>
              </m.div>
            </m.div>
          )
        )}

        {/* Bottom-center sealed envelope — emerges as the side envelopes leave */}
        <div className="pointer-events-none absolute inset-x-0 -bottom-[14px] z-[12] flex justify-center">
          <div className="pointer-events-auto w-[64%] min-w-[248px] max-w-[456px] sm:w-[52%] md:w-[48%]">
            <AnimatePresence>
              {isSuccess ? (
                <MergedSealedEnvelope
                  key="merged-sealed-envelope"
                  idPrefix={idPrefix}
                  shadowColor={preset.envelopeShadowColor}
                  reducedMotion={prefersReducedMotion}
                  allowReset={allowReset}
                  onReset={handleCloseForm}
                  labels={labels}
                />
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        {/* Centered editorial copy & morphing action capsule */}
        <m.div
          initial={false}
          animate={{ y: isSuccess ? (prefersReducedMotion ? -6 : -10) : 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : SPRING.soft}
          className="relative z-10 mx-auto flex max-w-[560px] flex-col items-center text-center"
        >
          <AnimatePresence mode="wait" initial={false}>
            {isSuccess ? (
              <m.div
                key="success-copy"
                exit={{
                  opacity: 0,
                  transition: { duration: prefersReducedMotion ? 0.1 : 0.3 },
                }}
                className="flex flex-col items-center"
              >
                <h2
                  id={`${idPrefix}-heading`}
                  className={headingClass}
                  style={headingStyle}
                >
                  <RevealLine delay={0.04} reducedMotion={prefersReducedMotion}>
                    {successHeadlineTop}
                  </RevealLine>
                  <RevealLine delay={0.11} reducedMotion={prefersReducedMotion}>
                    {successHeadlineLead ? `${successHeadlineLead} ` : ""}
                    {successHeadlineItalic ? (
                      <em
                        className="font-normal italic tracking-[-0.01em]"
                        style={italicStyle}
                      >
                        {successHeadlineItalic}
                      </em>
                    ) : null}
                  </RevealLine>
                </h2>

                {resolvedSuccessDescription ? (
                  <m.p
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 12 }
                    }
                    animate={{
                      opacity: DESCRIPTION_OPACITY,
                      y: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0.2 : 0.5,
                        delay: prefersReducedMotion ? 0 : 0.2,
                        ease: EASE.expo,
                      },
                    }}
                    exit={{ opacity: 0, transition: { duration: 0.16 } }}
                    className={cn("max-w-[380px]", descriptionClass)}
                    style={descriptionStyle}
                  >
                    {resolvedSuccessDescription}
                  </m.p>
                ) : null}
              </m.div>
            ) : (
              <m.div
                key="default-copy"
                exit={{
                  opacity: 0,
                  transition: { duration: prefersReducedMotion ? 0.1 : 0.32 },
                }}
                className="flex flex-col items-center"
              >
                <h2
                  id={`${idPrefix}-heading`}
                  className={headingClass}
                  style={headingStyle}
                >
                  <RevealLine reducedMotion={prefersReducedMotion}>
                    {headlineTop}
                  </RevealLine>
                  <RevealLine delay={0.07} reducedMotion={prefersReducedMotion}>
                    {headlineLead ? `${headlineLead} ` : ""}
                    {headlineItalic ? (
                      <em
                        className="font-normal italic tracking-[-0.01em]"
                        style={italicStyle}
                      >
                        {headlineItalic}
                      </em>
                    ) : null}
                    {headlineSuffix ? ` ${headlineSuffix}` : ""}
                  </RevealLine>
                </h2>

                {description ? (
                  <m.p
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 12 }
                    }
                    animate={{
                      opacity: DESCRIPTION_OPACITY,
                      y: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0.2 : 0.5,
                        delay: prefersReducedMotion ? 0 : 0.16,
                        ease: EASE.expo,
                      },
                    }}
                    exit={{ opacity: 0, transition: { duration: 0.16 } }}
                    className={cn("max-w-[355px]", descriptionClass)}
                    style={descriptionStyle}
                  >
                    {description}
                  </m.p>
                ) : null}
              </m.div>
            )}
          </AnimatePresence>

          {/* Unified spring-morphing action capsule */}
          <div
            className={cn(
              "relative mt-7 flex min-h-[76px] w-full flex-col items-center justify-start sm:min-h-[84px]",
              isSuccess && "pointer-events-none"
            )}
          >
            {/* Invisible twin of the CTA label — measured to size the idle button */}
            <span
              ref={measureRef}
              aria-hidden="true"
              className="pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap text-[14px] font-medium tracking-[-0.01em]"
            >
              {ctaLabel}
            </span>

            <div ref={shakeRef} className="flex w-full justify-center">
              <m.div
                initial={false}
                animate={shellTarget}
                transition={morphSpring}
                aria-hidden={isSuccess}
                className="relative max-w-full border"
              >
                {/* Clipped surface: dark button ⇄ frosted glass, cross-faded (never snapped) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ borderRadius: "inherit", isolation: "isolate" }}
                >
                  <m.div
                    aria-hidden="true"
                    initial={false}
                    animate={{ opacity: isGlassSurface ? 0 : 1 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.26 }}
                    className="absolute inset-0"
                    style={{
                      borderRadius: "inherit",
                      backgroundColor: "rgb(6, 6, 10)",
                      backgroundImage:
                        "linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 45%)",
                    }}
                  />
                  <AnimatePresence initial={false}>
                    {isGlassSurface ? (
                      <m.div
                        key="glass"
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.28 }}
                        className="absolute inset-0"
                        // `backdrop-filter` can ignore an ancestor's rounded clip,
                        // so this layer carries its own radius.
                        style={{
                          borderRadius: "inherit",
                          backgroundColor: "rgba(255, 255, 255, 0.24)",
                          backgroundImage:
                            "linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.02) 100%)",
                          backdropFilter: "blur(24px) saturate(180%)",
                          WebkitBackdropFilter: "blur(24px) saturate(180%)",
                        }}
                      />
                    ) : null}
                  </AnimatePresence>
                  <m.div
                    aria-hidden="true"
                    initial={false}
                    animate={{ boxShadow: isGlassSurface ? RIM_GLASS : RIM_IDLE }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
                    className="pointer-events-none absolute inset-0"
                    style={{ borderRadius: "inherit" }}
                  />

                  <AnimatePresence initial={false}>
                    {formState === "idle" ? (
                      <m.div
                        key="cta"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, filter: "blur(3px)" }
                        }
                        animate={{
                          opacity: 1,
                          filter: "blur(0px)",
                          transition: {
                            duration: 0.22,
                            delay: 0.07,
                            ease: EASE.out,
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                filter: "blur(3px)",
                                transition: { duration: 0.12, ease: "easeOut" },
                              }
                        }
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        {!interactiveForm && href ? (
                          <a href={href} onClick={onCtaClick} className={ctaClassName}>
                            {ctaInner}
                          </a>
                        ) : (
                          <button
                            ref={ctaButtonRef}
                            type="button"
                            onClick={handlePrimaryCta}
                            className={ctaClassName}
                          >
                            {ctaInner}
                          </button>
                        )}
                      </m.div>
                    ) : isFormActive ? (
                      <m.form
                        key="form"
                        onSubmit={handleFormSubmit}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.stopPropagation();
                            handleCloseForm();
                          }
                        }}
                        onFocus={() => setIsCapsuleFocused(true)}
                        onBlur={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                            setIsCapsuleFocused(false);
                          }
                        }}
                        noValidate
                        initial={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 0, filter: "blur(3px)" }
                        }
                        animate={{
                          opacity: 1,
                          filter: "blur(0px)",
                          transition: {
                            duration: 0.24,
                            delay: 0.08,
                            ease: EASE.out,
                          },
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                filter: "blur(3px)",
                                transition: { duration: 0.12, ease: "easeOut" },
                              }
                        }
                        className="absolute inset-0 flex items-center gap-1.5 pl-3 pr-1.5 sm:gap-2.5 sm:pl-4"
                      >
                        <Mail
                          aria-hidden="true"
                          className="hidden h-4 w-4 shrink-0 text-white opacity-90 sm:block"
                          strokeWidth={2}
                        />
                        <label htmlFor={`${idPrefix}-email`} className="sr-only">
                          {labels.emailLabel}
                        </label>
                        <input
                          ref={inputRef}
                          id={`${idPrefix}-email`}
                          data-newsletter-glass={idPrefix}
                          type="email"
                          name="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          placeholder={inputPlaceholder}
                          disabled={formState === "submitting"}
                          aria-invalid={errorMessage ? "true" : "false"}
                          aria-describedby={
                            errorMessage ? `${idPrefix}-error` : undefined
                          }
                          className={cn(
                            "h-full min-w-0 flex-1 appearance-none border-0 bg-transparent px-1 text-[14px] font-medium text-white caret-white placeholder:text-white/80 focus:outline-none focus:ring-0 disabled:opacity-60",
                            classNames?.input
                          )}
                        />
                        {/* A real submit button: Enter, IME composition and mobile "Go" all work natively */}
                        <button
                          type="submit"
                          disabled={formState === "submitting"}
                          style={{
                            color: preset.submitInk,
                            ["--tw-ring-offset-color" as string]: preset.baseBg,
                          }}
                          className={cn(
                            "group inline-flex h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] bg-white px-3 text-[13.5px] font-semibold tracking-[-0.01em] sm:px-4",
                            "shadow-[0_4px_14px_-2px_rgba(18,8,72,0.22)] transition-[background-color,transform] duration-150 ease-out hover:bg-white/95 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-70",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2",
                            classNames?.submit
                          )}
                        >
                          {formState === "submitting" ? (
                            <Loader2
                              aria-hidden="true"
                              className="h-3.5 w-3.5 animate-spin"
                            />
                          ) : null}
                          <span>{submitLabel}</span>
                          {formState !== "submitting" ? (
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
                          aria-label={labels.closeForm}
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
                </div>
              </m.div>
            </div>

            {/* Absolutely positioned so an error never shifts the layout */}
            <AnimatePresence>
              {errorMessage && isFormActive ? (
                <m.p
                  key="error"
                  id={`${idPrefix}-error`}
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-none absolute inset-x-0 top-[62px] text-center text-[12.5px] font-medium text-white"
                  style={{ textShadow: "0 1px 10px rgba(20, 8, 90, 0.35)" }}
                >
                  {errorMessage}
                </m.p>
              ) : null}
            </AnimatePresence>
          </div>
        </m.div>
      </section>
    </LazyMotion>
  );
});

NewsletterBanner.displayName = "NewsletterBanner";

export { NewsletterBanner as component, NewsletterBanner as Component };
export default NewsletterBanner;