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
  | "obsidian-indigo";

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
  /** When true, clicking the CTA opens both side envelopes and morphs symmetrically into a white glass email capsule */
  interactiveForm?: boolean;
  /** Optional external link when interactiveForm is false */
  href?: string;
  /** Optional callback invoked on valid email submission */
  onSubscribe?: (email: string) => void | Promise<void>;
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
          stiffness: 170,
          damping: 22,
          mass: 0.92,
          delay: isOpen ? 0.02 : 0.04,
        },
        zIndex: { delay: isOpen ? 0.11 : 0.1, duration: 0 },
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
          <path d="M10 18 L194 162 L10 296 Z" fill={`url(#${uid}-wing-left)`} />
          <path
            d="M430 18 L246 162 L430 296 Z"
            fill={`url(#${uid}-wing-right)`}
          />

          <path
            d="M16 300 L186 154 C206 138 234 138 254 154 L424 300"
            stroke="#C4B0DC"
            strokeOpacity="0.45"
            strokeWidth="6"
            fill="none"
            filter={`url(#${uid}-crease-blur)`}
          />

          <path
            d="M18 300 L188 156 C206 141 234 141 252 156 L422 300 Z"
            fill={`url(#${uid}-bottom-fold)`}
          />

          <path
            d="M22 299 L189 157 C207 142 233 142 251 157 L418 299"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.5"
            fill="none"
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
  onReset: () => void;
}

/**
 * Centered merged studio-lit matte white paper envelope that emerges smoothly
 * from the bottom-center as the two side envelopes converge, sealed with a
 * raised porcelain-white & emerald-teal checkmark badge.
 */
function MergedSealedEnvelope({
  idPrefix,
  shadowColor,
  reducedMotion,
  onReset,
}: MergedSealedEnvelopeProps) {
  const uid = `${idPrefix}-merged`;

  return (
    <motion.button
      type="button"
      onClick={onReset}
      aria-label="Subscription confirmed. Click to reset newsletter banner."
      title="Click to reset"
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 42, scale: 0.84 }
      }
      animate={
        reducedMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              y: 0,
              scale: 1,
              transition: {
                type: "spring",
                stiffness: 205,
                damping: 24,
                mass: 0.92,
                delay: 0.14,
              },
            }
      }
      exit={
        reducedMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              y: 36,
              scale: 0.88,
              transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
            }
      }
      whileHover={reducedMotion ? undefined : { y: -3 }}
      whileTap={reducedMotion ? undefined : { scale: 0.985 }}
      className="group relative block w-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
    >
      <svg
        viewBox="0 0 440 166"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-auto w-full overflow-visible"
      >
        <defs>
          <clipPath id={`${uid}-clip`}>
            <path d="M12 18 C12 12 17 8 23 8 L417 8 C423 8 428 12 428 18 L428 166 L12 166 Z" />
          </clipPath>

          <linearGradient
            id={`${uid}-body`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="56%" stopColor="#FAF6FD" />
            <stop offset="100%" stopColor="#F2EAF9" />
          </linearGradient>

          <linearGradient
            id={`${uid}-wing-l`}
            x1="0%"
            y1="45%"
            x2="100%"
            y2="55%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#FAF5FC" />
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
            <stop offset="70%" stopColor="#FAF5FC" />
            <stop offset="100%" stopColor="#EFE5F6" />
          </linearGradient>

          <linearGradient
            id={`${uid}-lower`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#EFE5F6" />
            <stop offset="32%" stopColor="#F9F4FC" />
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
            <stop offset="68%" stopColor="#FDFBFE" />
            <stop offset="100%" stopColor="#F5ECF9" />
          </linearGradient>

          <linearGradient
            id={`${uid}-seal-disc`}
            x1="50%"
            y1="0%"
            x2="50%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="72%" stopColor="#FBF9FE" />
            <stop offset="100%" stopColor="#ECE6F3" />
          </linearGradient>

          <filter
            id={`${uid}-outer-shadow`}
            x="-14%"
            y="-24%"
            width="128%"
            height="148%"
          >
            <feDropShadow
              dx="0"
              dy="-6"
              stdDeviation="16"
              floodColor={shadowColor}
              floodOpacity="0.28"
            />
          </filter>

          <filter
            id={`${uid}-crease-blur`}
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
          >
            <feGaussianBlur stdDeviation="2.6" />
          </filter>

          <filter
            id={`${uid}-flap-shadow`}
            x="-16%"
            y="-20%"
            width="132%"
            height="160%"
          >
            <feDropShadow
              dx="0"
              dy="8"
              stdDeviation="8"
              floodColor={shadowColor}
              floodOpacity="0.18"
            />
            <feDropShadow
              dx="0"
              dy="2.5"
              stdDeviation="2.5"
              floodColor="#8E72B8"
              floodOpacity="0.14"
            />
          </filter>

          <filter
            id={`${uid}-seal-shadow`}
            x="-35%"
            y="-30%"
            width="170%"
            height="180%"
          >
            <feDropShadow
              dx="0"
              dy="7"
              stdDeviation="6.5"
              floodColor="#5B428A"
              floodOpacity="0.26"
            />
            <feDropShadow
              dx="0"
              dy="2"
              stdDeviation="2"
              floodColor="#5B428A"
              floodOpacity="0.14"
            />
          </filter>
        </defs>

        {/* Outer soft studio elevation shadow */}
        <g filter={`url(#${uid}-outer-shadow)`}>
          <path
            d="M12 18 C12 12 17 8 23 8 L417 8 C423 8 428 12 428 18 L428 166 L12 166 Z"
            fill={`url(#${uid}-body)`}
          />
        </g>

        {/* Envelope interior fold geometry */}
        <g clipPath={`url(#${uid}-clip)`}>
          {/* Left & right side wings */}
          <path d="M12 18 L200 100 L12 166 Z" fill={`url(#${uid}-wing-l)`} />
          <path d="M428 18 L240 100 L428 166 Z" fill={`url(#${uid}-wing-r)`} />

          {/* Soft lower diagonal fold crease shadow */}
          <path
            d="M62 166 L198 98 C212 91 228 91 242 98 L378 166"
            stroke="#C2AEDB"
            strokeOpacity="0.48"
            strokeWidth="4.5"
            fill="none"
            filter={`url(#${uid}-crease-blur)`}
          />

          {/* Lower triangular fold panel */}
          <path
            d="M66 166 L200 100 C213 93.5 227 93.5 240 100 L374 166 Z"
            fill={`url(#${uid}-lower)`}
          />

          {/* Subtle white specular edge on lower fold */}
          <path
            d="M68 166 L201 101 C213 95 227 95 239 101 L372 166"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="1.4"
            fill="none"
          />

          {/* Closed top triangular V-flap with soft studio occlusion */}
          <g filter={`url(#${uid}-flap-shadow)`}>
            <path
              d="M12 14 C12 10 16 8 22 8 L418 8 C424 8 428 10 428 14 L424 23 C420 31 413 37 402 41 L234 102 C225 105.5 215 105.5 206 102 L38 41 C27 37 20 31 16 23 Z"
              fill={`url(#${uid}-flap)`}
            />
          </g>

          {/* Crisp top edge specular highlight */}
          <path
            d="M22 9.2 L418 9.2"
            stroke="#FFFFFF"
            strokeOpacity="0.98"
            strokeWidth="1.8"
          />
        </g>

        {/* Subtle outer rim highlight along top & sides */}
        <path
          d="M12.6 166 L12.6 18 C12.6 12.4 17.2 8.6 23 8.6 L417 8.6 C422.8 8.6 427.4 12.4 427.4 18 L427.4 166"
          stroke="#FFFFFF"
          strokeOpacity="0.82"
          strokeWidth="1.2"
          fill="none"
        />

        {/* Raised 3D White Porcelain & Emerald-Teal Checkmark Seal Badge */}
        <motion.g
          style={{ transformOrigin: "220px 103px" }}
          initial={
            reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.42 }
          }
          animate={
            reducedMotion
              ? { opacity: 1, scale: 1 }
              : {
                  opacity: 1,
                  scale: 1,
                  transition: {
                    type: "spring",
                    stiffness: 330,
                    damping: 20,
                    mass: 0.8,
                    delay: 0.3,
                  },
                }
          }
        >
          {/* Raised white circular disc */}
          <g filter={`url(#${uid}-seal-shadow)`}>
            <circle
              cx="220"
              cy="103"
              r="37"
              fill={`url(#${uid}-seal-disc)`}
              stroke="#FFFFFF"
              strokeWidth="1.6"
            />
          </g>

          {/* Subtle recessed inner shadow behind emerald ring */}
          <circle
            cx="220"
            cy="103"
            r="26.5"
            fill="#F4FBF8"
            fillOpacity="0.7"
          />

          {/* Crisp emerald-teal ring */}
          <circle
            cx="220"
            cy="103"
            r="25"
            stroke="#16B985"
            strokeWidth="5.2"
            fill="none"
          />

          {/* Animated emerald-teal checkmark draw */}
          <motion.path
            d="M209.5 103.5 L216.8 110.8 L231.5 95.8"
            stroke="#16B985"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{
              pathLength: 1,
              transition: reducedMotion
                ? { duration: 0 }
                : {
                    duration: 0.32,
                    delay: 0.42,
                    ease: [0.22, 1, 0.36, 1],
                  },
            }}
          />
        </motion.g>
      </svg>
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
    successDescription = "We've sent a confirmation to your inbox.",
    successMessage,
    accentPreset = "electric-violet",
    interactiveForm = true,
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

  // Zero-rerender pointer tracking for subtle ambient specular sheen
  const pointerX = useMotionValue(480);
  const pointerY = useMotionValue(170);
  const smoothX = useSpring(pointerX, { stiffness: 180, damping: 30 });
  const smoothY = useSpring(pointerY, { stiffness: 180, damping: 30 });
  const specularSheen = useMotionTemplate`radial-gradient(460px circle at ${smoothX}px ${smoothY}px, rgba(255, 255, 255, 0.14), transparent 72%)`;

  const preset =
    PRESET_STYLES[accentPreset] ?? PRESET_STYLES["electric-violet"];

  useEffect(() => {
    if (formState === "open") {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [formState]);

  useEffect(() => {
    if (formState !== "success") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFormState("idle");
        setErrorMessage(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [formState]);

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

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMessage("Please enter your email address.");
      inputRef.current?.focus();
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setErrorMessage("Please enter a valid email address.");
      inputRef.current?.focus();
      return;
    }

    setErrorMessage(null);
    setFormState("submitting");
    try {
      await onSubscribe?.(trimmed);
      setFormState("success");
      setEmail("");
    } catch {
      setErrorMessage("Could not subscribe right now. Please try again.");
      setFormState("open");
    }
  };

  const handleCloseForm = () => {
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
          type: "spring" as const,
          stiffness: 175,
          damping: 25,
          mass: 0.95,
          opacity: { duration: 0.22, delay: 0.14, ease: "easeOut" as const },
        }
      : {
          type: "spring" as const,
          stiffness: 205,
          damping: 26,
          mass: 0.95,
          opacity: { duration: 0.22, ease: "easeOut" as const },
        };

  const idleButtonWidth = Math.max(176, Math.round(ctaLabel.length * 8.4 + 58));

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

  // Side envelopes part & open while typing, then fold shut and glide inward to merge at bottom-center on submit
  const leftEnvelopeAnimate = prefersReducedMotion
    ? {
        rotate: isSuccess ? 0 : 13.5,
        x: isSuccess ? "68%" : isFormActive ? -36 : 0,
        y: isFormActive ? 14 : 0,
        scale: isSuccess ? 0.9 : 1,
        opacity: isSuccess ? 0 : 1,
      }
    : isSuccess
      ? { x: "86%", y: 10, rotate: 0, scale: 0.9, opacity: 0 }
      : isFormActive
        ? { x: -42, y: 18, rotate: 16.5, scale: 0.97, opacity: 1 }
        : isHovered
          ? { x: 4, y: -7, rotate: 12, scale: 1, opacity: 1 }
          : { x: 0, y: 0, rotate: 13.5, scale: 1, opacity: 1 };

  const rightEnvelopeAnimate = prefersReducedMotion
    ? {
        rotate: isSuccess ? 0 : -13.5,
        x: isSuccess ? "-68%" : isFormActive ? 36 : 0,
        y: isFormActive ? 14 : 0,
        scale: isSuccess ? 0.9 : 1,
        opacity: isSuccess ? 0 : 1,
      }
    : isSuccess
      ? { x: "-86%", y: 10, rotate: 0, scale: 0.9, opacity: 0 }
      : isFormActive
        ? { x: 42, y: 18, rotate: -16.5, scale: 0.97, opacity: 1 }
        : isHovered
          ? { x: -4, y: -7, rotate: -12, scale: 1, opacity: 1 }
          : { x: 0, y: 0, rotate: -13.5, scale: 1, opacity: 1 };

  return (
    <section
      ref={ref}
      aria-labelledby={`${idPrefix}-heading`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onMouseMove={handleMouseMove}
      className={cn(
        "relative w-full max-w-[960px] overflow-hidden rounded-[26px] px-6 py-12 sm:px-12 sm:py-16 md:py-[70px]",
        "text-white antialiased tabular-nums dark:ring-1 dark:ring-white/15",
        className
      )}
      style={{
        backgroundColor: preset.baseBg,
        backgroundImage: preset.gradientLayers,
        boxShadow: preset.ambientShadow,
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
        className="pointer-events-none absolute inset-0 z-[5] rounded-[26px] ring-1 ring-inset ring-white/35 dark:ring-white/25"
      />

      {/* Left 3D Studio Paper Envelope — opens while typing, glides to center to merge on submit */}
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

      {/* Right 3D Studio Paper Envelope — opens while typing, glides to center to merge on submit */}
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

      {/* Bottom-Center Merged Sealed Envelope — emerges as the two side envelopes converge */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] flex justify-center">
        <div className="pointer-events-auto w-[62%] min-w-[244px] max-w-[436px] sm:w-[50%] md:w-[46.5%]">
          <AnimatePresence>
            {isSuccess ? (
              <MergedSealedEnvelope
                key="merged-sealed-envelope"
                idPrefix={idPrefix}
                shadowColor={preset.envelopeShadowColor}
                reducedMotion={prefersReducedMotion}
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
          y: isSuccess ? (prefersReducedMotion ? -10 : -16) : 0,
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
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, filter: "blur(4px)" }
              }
              animate={{
                opacity: 1,
                y: 0,
                filter: "blur(0px)",
                transition: {
                  duration: prefersReducedMotion ? 0 : 0.34,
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
                <span className="block">{successHeadlineTop}</span>
                <span className="block">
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
                </span>
              </h2>

              {resolvedSuccessDescription ? (
                <p className="mt-3.5 max-w-[380px] text-[14px] font-normal leading-[1.48] tracking-[-0.005em] text-white opacity-92 sm:text-[15.5px]">
                  {resolvedSuccessDescription}
                </p>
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

        {/* Unified Symmetrical Spring-Morphing Action Capsule (preserves card height when cleared for merged envelope) */}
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
                  className="absolute inset-0 flex items-center gap-2.5 pl-4 pr-1.5"
                >
                  <Mail
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-white opacity-90"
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
                    type="submit"
                    disabled={formState === "submitting"}
                    style={{ color: preset.submitInk }}
                    className={cn(
                      "group inline-flex h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[11px] bg-white px-4 text-[13.5px] font-semibold tracking-[-0.01em]",
                      "shadow-[0_4px_14px_-2px_rgba(18,8,72,0.22)] transition-transform duration-150 ease-out hover:bg-white/95 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-70",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3912FF]"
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
