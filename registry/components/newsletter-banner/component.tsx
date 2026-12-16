"use client";

import React, { useId, useState, useRef, useEffect } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useMotionTemplate,
} from "framer-motion";
import { ArrowUpRight, Loader2, Mail, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type NewsletterAccentPreset =
  | "electric-violet"
  | "cobalt-sky"
  | "obsidian-indigo"
  | "emerald-aurora"
  | "sunset-coral"
  | "crimson-rose"
  | "midnight-noir";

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
  /** Corner border radius in pixels for the banner container (0–48) */
  borderRadius?: number;
  /** When true, clicking the CTA opens both side envelopes and morphs symmetrically into a white glass email capsule */
  interactiveForm?: boolean;
  /** Optional external link when interactiveForm is false */
  href?: string;
  /** Optional callback invoked on valid email submission */
  onSubscribe?: (email: string) => void | Promise<void>;
  /** Allow clicking the sealed envelope or pressing Escape in success state to reset the banner */
  allowReset?: boolean;
  /** Optional callback invoked when CTA is clicked */
  onCtaClick?: () => void;
}

const PRESET_STYLES: Record<
  NewsletterAccentPreset,
  {
    baseBg: string;
    gradientLayers: string;
    ambientShadow: string;
    envelopeShadowColor: string;
    submitInk: string;
  }
> = {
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
    baseBg: "#E83D25",
    gradientLayers: [
      "radial-gradient(46% 78% at 3% 24%, rgba(255, 234, 214, 0.94) 0%, rgba(255, 174, 138, 0.68) 30%, rgba(238, 92, 58, 0.22) 56%, rgba(232, 61, 37, 0) 78%)",
      "linear-gradient(180deg, rgba(255, 198, 168, 0.86) 0%, rgba(246, 122, 84, 0.44) 18%, rgba(232, 61, 37, 0) 52%)",
      "radial-gradient(50% 60% at 92% 6%, rgba(255, 186, 142, 0.5) 0%, rgba(232, 61, 37, 0) 68%)",
      "radial-gradient(72% 84% at 54% 94%, #C92818 0%, #E83D25 48%, #F55B34 100%)",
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
  reducedMotion: boolean;
}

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
  reducedMotion,
}: PaperEnvelopeProps) {
  const uid = `${idPrefix}-${side}`;
  const isRight = side === "right";

  const flapTransition = reducedMotion
    ? { duration: 0 }
    : {
        rotateX: {
          type: "spring" as const,
          stiffness: isOpen ? 170 : 250,
          damping: isOpen ? 22 : 25,
          mass: 0.88,
          delay: isOpen ? 0.02 : 0,
        },
        zIndex: { delay: isOpen ? 0.11 : 0.07, duration: 0 },
      };

  const letterTransition = reducedMotion
    ? { duration: 0 }
    : {
        type: "spring" as const,
        stiffness: 195,
        damping: 24,
        mass: 0.88,
        delay: isOpen ? 0.12 : 0,
      };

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
        <motion.div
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
            {/* Subtle minimal letter lines */}
            <rect
              x="34"
              y="36"
              width="124"
              height="10"
              rx="5"
              fill="#D4C7EE"
              fillOpacity="0.65"
            />
            <rect
              x="34"
              y="62"
              width="256"
              height="7.5"
              rx="3.75"
              fill="#E2DAF4"
              fillOpacity="0.78"
            />
            <rect
              x="34"
              y="82"
              width="204"
              height="7.5"
              rx="3.75"
              fill="#E2DAF4"
              fillOpacity="0.62"
            />
          </svg>
        </motion.div>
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
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{
          rotateX: isOpen ? -172 : 0,
          zIndex: isOpen ? 1 : 4,
        }}
        transition={flapTransition}
        className="pointer-events-none absolute inset-0"
        style={{
          transformOrigin: "50% 3.5%",
          transformStyle: "preserve-3d",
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
      </motion.div>
    </div>
  );
}

interface MergedSealedEnvelopeProps {
  idPrefix: string;
  shadowColor: string;
  reducedMotion: boolean;
  allowReset: boolean;
  onReset: () => void;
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
}: MergedSealedEnvelopeProps) {
  const uid = `${idPrefix}-merged`;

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
              ease: [0.16, 1, 0.3, 1] as const,
            },
            x: {
              duration: 0.68,
              delay: 0.18,
              ease: [0.22, 1, 0.36, 1] as const,
            },
            rotate: {
              duration: 0.68,
              delay: 0.18,
              ease: [0.22, 1, 0.36, 1] as const,
            },
            scale: {
              duration: 0.62,
              delay: 0.18,
              ease: [0.16, 1, 0.3, 1] as const,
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
            ease: [0.4, 0, 0.2, 1] as const,
          },
        },
  };

  const envelopeVisual = (
    <>
      {/* Soft ambient rise glow behind the ascending sealed envelope */}
      {!reducedMotion ? (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.78 }}
          animate={{
            opacity: [0, 0.48, 0],
            scale: [0.8, 1.12, 1.2],
          }}
          transition={{
            duration: 0.75,
            delay: 0.32,
            ease: [0.22, 1, 0.36, 1],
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
        <motion.div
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
                    damping: 19,
                    mass: 0.78,
                    delay: 0.5,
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

            <motion.path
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
                      ease: [0.22, 1, 0.36, 1],
                    },
              }}
            />
          </svg>
        </motion.div>
      </div>
    </>
  );

  if (!allowReset) {
    return (
      <motion.div
        role="img"
        aria-label="Subscription confirmed."
        {...motionAnimationProps}
        className="relative block w-full select-none"
      >
        {envelopeVisual}
      </motion.div>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onReset}
      aria-label="Subscription confirmed. Click to reset newsletter banner."
      title="Click to reset"
      {...motionAnimationProps}
      whileHover={reducedMotion ? undefined : { y: -3 }}
      whileTap={reducedMotion ? undefined : { scale: 0.99 }}
      className="group relative block w-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
    >
      {envelopeVisual}
    </motion.button>
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    borderRadius = 26,
    interactiveForm = true,
    allowReset = true,
    href,
    onSubscribe,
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

  const [isHovered, setIsHovered] = useState(false);
  const [formState, setFormState] = useState<
    "idle" | "open" | "submitting" | "success"
  >("idle");
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ctaButtonRef = useRef<HTMLButtonElement>(null);
  const shouldRestoreFocusRef = useRef(false);

  // Zero-rerender pointer tracking for subtle ambient specular sheen
  const pointerX = useMotionValue(480);
  const pointerY = useMotionValue(170);
  const smoothX = useSpring(pointerX, { stiffness: 180, damping: 30 });
  const smoothY = useSpring(pointerY, { stiffness: 180, damping: 30 });
  const specularSheen = useMotionTemplate`radial-gradient(460px circle at ${smoothX}px ${smoothY}px, rgba(255, 255, 255, 0.14), transparent 72%)`;

  const preset =
    PRESET_STYLES[accentPreset] ?? PRESET_STYLES["electric-violet"];
  const resolvedRadius = Math.max(
    0,
    Math.min(48, Number.isFinite(borderRadius) ? borderRadius : 26)
  );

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
        setFormState("idle");
        setErrorMessage(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [formState, allowReset]);

  useEffect(() => {
    if (!interactiveForm && formState !== "idle") {
      setFormState("idle");
      setErrorMessage(null);
    }
  }, [interactiveForm, formState]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set(e.clientX - rect.left);
    pointerY.set(e.clientY - rect.top);
  };

  const handlePrimaryCta = () => {
    onCtaClick?.();
    if (interactiveForm) {
      setErrorMessage(null);
      setFormState("open");
    }
  };

  const triggerSubmit = async () => {
    if (formState === "submitting") return;
    const rawValue = email.trim() || inputRef.current?.value?.trim() || "";
    if (!rawValue) {
      setErrorMessage("Please enter your email address.");
      inputRef.current?.focus();
      return;
    }
    if (!EMAIL_PATTERN.test(rawValue)) {
      setErrorMessage("Please enter a valid email address.");
      inputRef.current?.focus();
      return;
    }

    setErrorMessage(null);
    setFormState("submitting");
    try {
      await onSubscribe?.(rawValue);
      setFormState("success");
      setEmail("");
    } catch (err) {
      const customMessage =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : "Could not subscribe right now. Please try again.";
      setErrorMessage(customMessage);
      setFormState("open");
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void triggerSubmit();
  };

  const handleCloseForm = () => {
    shouldRestoreFocusRef.current = true;
    setFormState("idle");
    setErrorMessage(null);
  };

  const isFormActive = formState === "open" || formState === "submitting";
  const isSuccess = formState === "success";
  const isGlassSurface = formState !== "idle";
  const isWriting = isFormActive && email.trim().length > 0;
  const resolvedSuccessDescription =
    successDescription ??
    successMessage ??
    "We've sent a confirmation to your inbox.";

  const morphSpring = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 245, damping: 27, mass: 0.92 };

  const envelopeTransition = prefersReducedMotion
    ? { duration: 0 }
    : isSuccess
      ? {
          y: { duration: 0.46, delay: 0.04, ease: [0.36, 0, 0.66, -0.15] as const },
          x: { duration: 0.46, delay: 0.04, ease: [0.22, 1, 0.36, 1] as const },
          rotate: { duration: 0.46, delay: 0.04, ease: [0.22, 1, 0.36, 1] as const },
          scaleX: { duration: 0.42, delay: 0.04, ease: "easeIn" as const },
          scaleY: { duration: 0.42, delay: 0.04, ease: "easeIn" as const },
          opacity: { duration: 0.28, delay: 0.16, ease: "easeOut" as const },
        }
      : {
          type: "spring" as const,
          stiffness: 195,
          damping: 25,
          mass: 0.95,
          opacity: { duration: 0.26, ease: "easeOut" as const },
        };

  const idleButtonWidth = Math.max(180, Math.round(ctaLabel.length * 9 + 64));

  const shellTarget = isFormActive
    ? {
        width: 462,
        height: 54,
        borderRadius: 15,
        backgroundColor: "rgba(255, 255, 255, 0.24)",
        borderColor: "rgba(255, 255, 255, 0.52)",
        opacity: 1,
        scale: 1,
        y: 0,
      }
    : isSuccess
      ? {
          width: 56,
          height: 44,
          borderRadius: 14,
          backgroundColor: "rgba(255, 255, 255, 0.16)",
          borderColor: "rgba(255, 255, 255, 0)",
          opacity: 0,
          scale: 0.76,
          y: 14,
        }
      : {
          width: idleButtonWidth,
          height: 44,
          borderRadius: 11,
          backgroundColor: "rgba(6, 6, 10, 1)",
          borderColor: "rgba(255, 255, 255, 0.18)",
          opacity: 1,
          scale: 1,
          y: 0,
        };

  // Side envelopes sweep gracefully downward on an outward curved arc on submit instead of merging
  const leftEnvelopeAnimate = prefersReducedMotion
    ? {
        rotate: isSuccess ? 20 : 13.5,
        x: isSuccess ? "-16%" : isFormActive ? "-10%" : "0%",
        y: isSuccess ? "115%" : isFormActive ? "5%" : "0%",
        scaleX: 1,
        scaleY: 1,
        opacity: isSuccess ? 0 : 1,
      }
    : isSuccess
      ? { x: "-22%", y: "118%", rotate: 26, scaleX: 0.94, scaleY: 0.94, opacity: 0 }
      : isFormActive
        ? { x: "-12%", y: "6%", rotate: 16.5, scaleX: 0.97, scaleY: 0.97, opacity: 1 }
        : isHovered
          ? { x: "1.5%", y: "-2.5%", rotate: 12, scaleX: 1, scaleY: 1, opacity: 1 }
          : { x: "0%", y: "0%", rotate: 13.5, scaleX: 1, scaleY: 1, opacity: 1 };

  const rightEnvelopeAnimate = prefersReducedMotion
    ? {
        rotate: isSuccess ? -20 : -13.5,
        x: isSuccess ? "16%" : isFormActive ? "10%" : "0%",
        y: isSuccess ? "115%" : isFormActive ? "5%" : "0%",
        scaleX: 1,
        scaleY: 1,
        opacity: isSuccess ? 0 : 1,
      }
    : isSuccess
      ? { x: "22%", y: "118%", rotate: -26, scaleX: 0.94, scaleY: 0.94, opacity: 0 }
      : isFormActive
        ? { x: "12%", y: "6%", rotate: -16.5, scaleX: 0.97, scaleY: 0.97, opacity: 1 }
        : isHovered
          ? { x: "-1.5%", y: "-2.5%", rotate: -12, scaleX: 1, scaleY: 1, opacity: 1 }
          : { x: "0%", y: "0%", rotate: -13.5, scaleX: 1, scaleY: 1, opacity: 1 };

  return (
    <section
      ref={ref}
      aria-labelledby={`${idPrefix}-heading`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onMouseMove={handleMouseMove}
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
        ...style,
      }}
      {...props}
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

      {/* Subtle interactive pointer-following specular sheen */}
      {!prefersReducedMotion ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300"
          style={{
            background: specularSheen,
            opacity: isHovered ? 1 : 0,
          }}
        />
      ) : null}

      {/* Ultra-fine SVG optical grain to prevent OLED gradient banding */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] h-full w-full opacity-[0.045] mix-blend-overlay"
      >
        <filter id={`${idPrefix}-grain`}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect
          width="100%"
          height="100%"
          filter={`url(#${idPrefix}-grain)`}
        />
      </svg>

      {/* Crisp luminous inner bevel rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] ring-1 ring-inset ring-white/35 dark:ring-white/25"
        style={{ borderRadius: resolvedRadius }}
      />

      {/* Left 3D Studio Paper Envelope — opens flap while writing email */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[15%] -left-[13%] z-[2] w-[35%] min-w-[146px] max-w-[356px] opacity-95 sm:opacity-100 sm:-bottom-[18%] sm:-left-[7%] md:-bottom-[22%] md:-left-[3.5%] md:w-[37%]"
      >
        <motion.div
          initial={false}
          animate={leftEnvelopeAnimate}
          transition={envelopeTransition}
        >
          <PaperEnvelope
            side="left"
            idPrefix={idPrefix}
            shadowColor={preset.envelopeShadowColor}
            isOpen={isFormActive}
            isWriting={isWriting}
            reducedMotion={prefersReducedMotion}
          />
        </motion.div>
      </div>

      {/* Right 3D Studio Paper Envelope — opens flap while writing email */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[15%] -right-[13%] z-[2] w-[35%] min-w-[146px] max-w-[356px] opacity-95 sm:opacity-100 sm:-bottom-[18%] sm:-right-[7%] md:-bottom-[22%] md:-right-[3.5%] md:w-[37%]"
      >
        <motion.div
          initial={false}
          animate={rightEnvelopeAnimate}
          transition={envelopeTransition}
        >
          <PaperEnvelope
            side="right"
            idPrefix={idPrefix}
            shadowColor={preset.envelopeShadowColor}
            isOpen={isFormActive}
            isWriting={isWriting}
            reducedMotion={prefersReducedMotion}
          />
        </motion.div>
      </div>

      {/* Bottom-Center Merged Sealed Envelope — emerges as the two side envelopes converge (14px bottom bleed prevents hover gap) */}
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
              />
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      {/* Centered Editorial Copy & Morphing Action Capsule */}
      <motion.div
        initial={false}
        animate={{
          y: isSuccess ? (prefersReducedMotion ? -6 : -10) : 0,
        }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 210, damping: 26, mass: 0.9 }
        }
        className="relative z-10 mx-auto flex max-w-[560px] flex-col items-center text-center"
      >
        <AnimatePresence mode="wait" initial={false}>
          {isSuccess ? (
            <motion.div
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
                      y: -14,
                      filter: "blur(6px)",
                      scale: 0.98,
                      transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
                    }
              }
              className="flex flex-col items-center"
            >
              <h2
                id={`${idPrefix}-heading`}
                className="text-[34px] font-semibold leading-[1.06] tracking-[-0.036em] text-white sm:text-[46px] md:text-[54px]"
                style={{
                  fontFamily:
                    "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
                  textShadow: "0 2px 22px rgba(26, 8, 120, 0.22)",
                }}
              >
                <motion.span
                  className="block"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 20, filter: "blur(6px)" }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                    filter: "blur(0px)",
                    transition: {
                      duration: prefersReducedMotion ? 0 : 0.42,
                      delay: prefersReducedMotion ? 0 : 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    },
                  }}
                >
                  {successHeadlineTop}
                </motion.span>
                <motion.span
                  className="block"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 22, filter: "blur(6px)" }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                    filter: "blur(0px)",
                    transition: {
                      duration: prefersReducedMotion ? 0 : 0.44,
                      delay: prefersReducedMotion ? 0 : 0.11,
                      ease: [0.16, 1, 0.3, 1],
                    },
                  }}
                >
                  {successHeadlineLead ? `${successHeadlineLead} ` : ""}
                  {successHeadlineItalic ? (
                    <em
                      className="font-normal italic tracking-[-0.01em]"
                      style={{
                        fontFamily:
                          "'Instrument Serif', 'Playfair Display', Georgia, 'Times New Roman', serif",
                        fontSize: "1.15em",
                        paddingRight: "0.06em",
                      }}
                    >
                      {successHeadlineItalic}
                    </em>
                  ) : null}
                </motion.span>
              </h2>

              {resolvedSuccessDescription ? (
                <motion.p
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0.92 }
                      : { opacity: 0, y: 14, filter: "blur(4px)" }
                  }
                  animate={{
                    opacity: 0.92,
                    y: 0,
                    filter: "blur(0px)",
                    transition: {
                      duration: prefersReducedMotion ? 0 : 0.4,
                      delay: prefersReducedMotion ? 0 : 0.18,
                      ease: [0.16, 1, 0.3, 1],
                    },
                  }}
                  className="mt-3.5 max-w-[380px] text-[14px] font-normal leading-[1.48] tracking-[-0.005em] text-white sm:text-[15.5px]"
                >
                  {resolvedSuccessDescription}
                </motion.p>
              ) : null}
            </motion.div>
          ) : (
            <motion.div
              key="default-copy"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -10, filter: "blur(4px)" }
              }
              animate={{
                opacity: 1,
                y: 0,
                filter: "blur(0px)",
                transition: {
                  duration: prefersReducedMotion ? 0 : 0.32,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      y: -10,
                      filter: "blur(4px)",
                      transition: { duration: 0.16, ease: "easeOut" },
                    }
              }
              className="flex flex-col items-center"
            >
              <h2
                id={`${idPrefix}-heading`}
                className="text-[34px] font-semibold leading-[1.06] tracking-[-0.036em] text-white sm:text-[46px] md:text-[54px]"
                style={{
                  fontFamily:
                    "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
                  textShadow: "0 2px 22px rgba(26, 8, 120, 0.22)",
                }}
              >
                <span className="block">{headlineTop}</span>
                <span className="block">
                  {headlineLead ? `${headlineLead} ` : ""}
                  {headlineItalic ? (
                    <em
                      className="font-normal italic tracking-[-0.01em]"
                      style={{
                        fontFamily:
                          "'Instrument Serif', 'Playfair Display', Georgia, 'Times New Roman', serif",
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
            </motion.div>
          )}
        </AnimatePresence>

        {/* Unified Symmetrical Spring-Morphing Action Capsule */}
        <div
          className={cn(
            "mt-7 flex min-h-[76px] w-full flex-col items-center justify-start sm:min-h-[84px]",
            isSuccess && "pointer-events-none"
          )}
        >
          <motion.div
            initial={false}
            animate={shellTarget}
            transition={morphSpring}
            aria-hidden={isSuccess}
            className={cn(
              "relative mx-auto max-w-full overflow-hidden border",
              isFormActive && "focus-within:ring-2 focus-within:ring-white/65"
            )}
            style={{
              backgroundImage: isGlassSurface
                ? "linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.02) 100%)"
                : "linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 45%)",
              backdropFilter: isGlassSurface
                ? "blur(24px) saturate(180%)"
                : "none",
              WebkitBackdropFilter: isGlassSurface
                ? "blur(24px) saturate(180%)"
                : "none",
              boxShadow: isGlassSurface
                ? "0 22px 48px -10px rgba(22, 8, 96, 0.4), inset 0 1.5px 0 rgba(255, 255, 255, 0.72), inset 0 -1px 0 rgba(255, 255, 255, 0.16)"
                : "0 14px 30px -6px rgba(10, 4, 48, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.22)",
            }}
          >
            <AnimatePresence initial={false}>
              {formState === "idle" ? (
                <motion.div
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
                      ease: [0.22, 1, 0.36, 1],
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
                    <a
                      href={href}
                      onClick={onCtaClick}
                      className={cn(
                        "group inline-flex h-full w-full items-center justify-center gap-2 whitespace-nowrap px-5 text-[14px] font-medium tracking-[-0.01em] text-white",
                        "transition-colors duration-150 hover:bg-white/5 active:scale-[0.98]",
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
                        "group inline-flex h-full w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap px-5 text-[14px] font-medium tracking-[-0.01em] text-white",
                        "transition-colors duration-150 hover:bg-white/5 active:scale-[0.98]",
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
                </motion.div>
              ) : isFormActive ? (
                <motion.form
                  key="form"
                  onSubmit={handleFormSubmit}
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
                      ease: [0.22, 1, 0.36, 1],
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
                    Email address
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
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        handleCloseForm();
                      } else if (e.key === "Enter") {
                        e.preventDefault();
                        void triggerSubmit();
                      }
                    }}
                    placeholder={inputPlaceholder}
                    disabled={formState === "submitting"}
                    aria-invalid={errorMessage ? "true" : "false"}
                    aria-describedby={
                      errorMessage ? `${idPrefix}-error` : undefined
                    }
                    className="h-full min-w-0 flex-1 appearance-none border-0 bg-transparent px-1 text-[14px] font-medium text-white caret-white placeholder:text-white/80 focus:outline-none focus:ring-0 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => void triggerSubmit()}
                    disabled={formState === "submitting"}
                    style={{
                      color: preset.submitInk,
                      ["--tw-ring-offset-color" as string]: preset.baseBg,
                    }}
                    className={cn(
                      "group inline-flex h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] bg-white px-3 text-[13.5px] font-semibold tracking-[-0.01em] sm:px-4",
                      "shadow-[0_4px_14px_-2px_rgba(18,8,72,0.22)] transition-transform duration-150 ease-out hover:bg-white/95 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-70",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2"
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
                    aria-label="Close newsletter signup form"
                    className={cn(
                      "inline-flex h-[36px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-white/85",
                      "transition-colors duration-150 hover:bg-white/20 hover:text-white active:scale-[0.94]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    )}
                  >
                    <X aria-hidden="true" className="h-4 w-4" strokeWidth={2.1} />
                  </button>
                </motion.form>
              ) : null}
            </AnimatePresence>
          </motion.div>

          <AnimatePresence>
            {errorMessage && isFormActive ? (
              <motion.p
                key="error"
                id={`${idPrefix}-error`}
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="mt-2 text-[12.5px] font-medium text-white opacity-95"
              >
                {errorMessage}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </motion.div>
    </section>
  );
});

NewsletterBanner.displayName = "NewsletterBanner";

export { NewsletterBanner as component, NewsletterBanner as Component };
export default NewsletterBanner;
