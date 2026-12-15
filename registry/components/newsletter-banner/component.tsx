"use client";

import React, { useId, useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Loader2, X } from "lucide-react";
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
  /** Confirmation message displayed after successful email submission */
  successMessage?: string;
  /** Color atmosphere preset for the luminous gradient backdrop */
  accentPreset?: NewsletterAccentPreset;
  /** When true, clicking the CTA morphs into an inline validated email signup bar */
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
  }
> = {
  "electric-violet": {
    baseBg: "#3E17FF",
    gradientLayers: [
      "radial-gradient(58% 72% at 5% 18%, rgba(226, 219, 255, 0.94) 0%, rgba(169, 149, 255, 0.56) 35%, rgba(74, 34, 255, 0) 74%)",
      "linear-gradient(180deg, rgba(190, 176, 255, 0.88) 0%, rgba(124, 96, 255, 0.42) 22%, rgba(62, 23, 255, 0) 48%)",
      "radial-gradient(56% 64% at 90% 10%, rgba(164, 146, 255, 0.5) 0%, rgba(69, 32, 255, 0) 68%)",
      "radial-gradient(75% 82% at 52% 96%, #3310F2 0%, #441EFF 52%, #5534FF 100%)",
    ].join(", "),
    ambientShadow:
      "0 34px 72px -18px rgba(68, 30, 255, 0.34), 0 14px 30px -12px rgba(68, 30, 255, 0.18)",
    envelopeShadowColor: "#5B4396",
  },
  "cobalt-sky": {
    baseBg: "#1A46F5",
    gradientLayers: [
      "radial-gradient(58% 72% at 5% 18%, rgba(206, 230, 255, 0.92) 0%, rgba(125, 178, 255, 0.52) 36%, rgba(26, 70, 245, 0) 74%)",
      "linear-gradient(180deg, rgba(162, 206, 255, 0.82) 0%, rgba(86, 144, 255, 0.38) 22%, rgba(26, 70, 245, 0) 48%)",
      "radial-gradient(56% 64% at 90% 10%, rgba(132, 184, 255, 0.48) 0%, rgba(26, 70, 245, 0) 68%)",
      "radial-gradient(75% 82% at 52% 96%, #1336DC 0%, #1F4EF7 52%, #3567FF 100%)",
    ].join(", "),
    ambientShadow:
      "0 34px 72px -18px rgba(26, 70, 245, 0.32), 0 14px 30px -12px rgba(26, 70, 245, 0.18)",
    envelopeShadowColor: "#2D4F9E",
  },
  "obsidian-indigo": {
    baseBg: "#171433",
    gradientLayers: [
      "radial-gradient(58% 72% at 5% 18%, rgba(165, 152, 248, 0.45) 0%, rgba(84, 68, 176, 0.28) 38%, rgba(23, 20, 51, 0) 74%)",
      "linear-gradient(180deg, rgba(130, 118, 224, 0.44) 0%, rgba(62, 52, 134, 0.24) 24%, rgba(23, 20, 51, 0) 50%)",
      "radial-gradient(56% 64% at 90% 10%, rgba(112, 98, 214, 0.34) 0%, rgba(23, 20, 51, 0) 68%)",
      "radial-gradient(75% 82% at 52% 96%, #0F0D24 0%, #1A163B 55%, #272154 100%)",
    ].join(", "),
    ambientShadow:
      "0 34px 72px -18px rgba(20, 16, 48, 0.42), 0 14px 30px -12px rgba(20, 16, 48, 0.24)",
    envelopeShadowColor: "#241E4E",
  },
};

interface PaperEnvelopeProps {
  side: "left" | "right";
  idPrefix: string;
  shadowColor: string;
}

function PaperEnvelope({ side, idPrefix, shadowColor }: PaperEnvelopeProps) {
  const uid = `${idPrefix}-${side}`;
  const isRight = side === "right";

  return (
    <svg
      viewBox="0 0 420 290"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full select-none overflow-visible"
    >
      <defs>
        <clipPath id={`${uid}-clip`}>
          <rect x="8" y="8" width="404" height="274" rx="22" />
        </clipPath>

        <linearGradient
          id={`${uid}-body`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#FCF9FE" />
          <stop offset="100%" stopColor="#F3ECF9" />
        </linearGradient>

        <linearGradient
          id={`${uid}-bottom-fold`}
          x1="50%"
          y1="0%"
          x2="50%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#EFE6F6" />
          <stop offset="45%" stopColor="#F8F4FC" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>

        <linearGradient
          id={`${uid}-side-left`}
          x1="0%"
          y1="50%"
          x2="100%"
          y2="50%"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="82%" stopColor="#F8F3FC" />
          <stop offset="100%" stopColor="#EDE4F5" />
        </linearGradient>

        <linearGradient
          id={`${uid}-side-right`}
          x1="100%"
          y1="50%"
          x2="0%"
          y2="50%"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="82%" stopColor="#F7F2FB" />
          <stop offset="100%" stopColor="#ECE3F4" />
        </linearGradient>

        <linearGradient
          id={`${uid}-flap`}
          x1="50%"
          y1="0%"
          x2="50%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#FDFBFE" />
          <stop offset="100%" stopColor="#F4EEF9" />
        </linearGradient>

        <filter
          id={`${uid}-flap-shadow`}
          x="-15%"
          y="-15%"
          width="130%"
          height="145%"
        >
          <feDropShadow
            dx={isRight ? "-2" : "2"}
            dy="11"
            stdDeviation="9"
            floodColor={shadowColor}
            floodOpacity="0.22"
          />
        </filter>

        <filter
          id={`${uid}-outer-shadow`}
          x="-12%"
          y="-12%"
          width="124%"
          height="128%"
        >
          <feDropShadow
            dx={isRight ? "-4" : "4"}
            dy="10"
            stdDeviation="12"
            floodColor={shadowColor}
            floodOpacity="0.26"
          />
        </filter>
      </defs>

      {/* Outer tactile envelope card */}
      <g filter={`url(#${uid}-outer-shadow)`}>
        <rect
          x="8"
          y="8"
          width="404"
          height="274"
          rx="22"
          fill={`url(#${uid}-body)`}
        />
      </g>

      {/* Internal envelope geometry clipped cleanly to rounded body */}
      <g clipPath={`url(#${uid}-clip)`}>
        {/* Left inner wing */}
        <path d="M8 14 L182 152 L8 278 Z" fill={`url(#${uid}-side-left)`} />

        {/* Right inner wing */}
        <path d="M412 14 L238 152 L412 278 Z" fill={`url(#${uid}-side-right)`} />

        {/* Bottom fold panel */}
        <path
          d="M16 282 L176 146 C196 130 224 130 244 146 L404 282 Z"
          fill={`url(#${uid}-bottom-fold)`}
        />

        {/* Subtle crease lines along bottom diagonal seams */}
        <path
          d="M14 280 L176 146"
          stroke="#DDD2EB"
          strokeOpacity="0.72"
          strokeWidth="1.25"
        />
        <path
          d="M406 280 L244 146"
          stroke="#DDD2EB"
          strokeOpacity="0.72"
          strokeWidth="1.25"
        />
        <path
          d="M16 281 L178 147"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1"
        />
        <path
          d="M404 281 L242 147"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1"
        />

        {/* Top triangular flap with soft rounded apex & realistic cast shadow */}
        <g filter={`url(#${uid}-flap-shadow)`}>
          <path
            d="M8 22 C8 14 14 8 22 8 L398 8 C406 8 412 14 412 22 L412 26 L232 162 C219 172 201 172 188 162 L8 26 Z"
            fill={`url(#${uid}-flap)`}
          />
        </g>

        {/* Crisp 1px specular rim along top flap edge */}
        <path
          d="M14 10 L406 10"
          stroke="#FFFFFF"
          strokeOpacity="0.95"
          strokeWidth="1.5"
        />
      </g>

      {/* Subtle outer paper rim */}
      <rect
        x="8.5"
        y="8.5"
        width="403"
        height="273"
        rx="21.5"
        stroke="#FFFFFF"
        strokeOpacity="0.88"
        strokeWidth="1"
      />
    </svg>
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
    inputPlaceholder = "Enter your email address",
    submitLabel = "Subscribe",
    successMessage = "You're subscribed — check your inbox soon.",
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
  const prefersReducedMotion = useReducedMotion();

  const [isHovered, setIsHovered] = useState(false);
  const [formState, setFormState] = useState<
    "idle" | "open" | "submitting" | "success"
  >("idle");
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const preset =
    PRESET_STYLES[accentPreset] ?? PRESET_STYLES["electric-violet"];

  useEffect(() => {
    if (formState === "open") {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [formState]);

  useEffect(() => {
    if (!interactiveForm && formState !== "idle") {
      setFormState("idle");
      setErrorMessage(null);
    }
  }, [interactiveForm, formState]);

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

  const envelopeTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 220, damping: 26, mass: 0.9 };

  const isElevated =
    isHovered || formState === "open" || formState === "success";

  return (
    <section
      ref={ref}
      aria-labelledby={`${idPrefix}-heading`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "relative w-full max-w-[960px] overflow-hidden rounded-[24px] px-6 py-12 sm:px-12 sm:py-16 md:py-[66px]",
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
      {/* Crisp subtle inner specular border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[24px] ring-1 ring-inset ring-white/25 dark:ring-white/20"
      />

      {/* Left 3D Paper Envelope */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[14%] -left-[12%] z-[1] w-[34%] min-w-[140px] max-w-[332px] opacity-90 sm:opacity-100 sm:-bottom-[16%] sm:-left-[7%] md:-bottom-[20%] md:-left-[3.5%] md:w-[35%]"
      >
        <motion.div
          initial={false}
          animate={
            prefersReducedMotion
              ? { rotate: 13 }
              : {
                  rotate: isElevated ? 11 : 13,
                  y: isElevated ? -8 : 0,
                  x: isElevated ? 4 : 0,
                }
          }
          transition={envelopeTransition}
        >
          <PaperEnvelope
            side="left"
            idPrefix={idPrefix}
            shadowColor={preset.envelopeShadowColor}
          />
        </motion.div>
      </div>

      {/* Right 3D Paper Envelope */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[14%] -right-[12%] z-[1] w-[34%] min-w-[140px] max-w-[332px] opacity-90 sm:opacity-100 sm:-bottom-[16%] sm:-right-[7%] md:-bottom-[20%] md:-right-[3.5%] md:w-[35%]"
      >
        <motion.div
          initial={false}
          animate={
            prefersReducedMotion
              ? { rotate: -13 }
              : {
                  rotate: isElevated ? -11 : -13,
                  y: isElevated ? -8 : 0,
                  x: isElevated ? -4 : 0,
                }
          }
          transition={envelopeTransition}
        >
          <PaperEnvelope
            side="right"
            idPrefix={idPrefix}
            shadowColor={preset.envelopeShadowColor}
          />
        </motion.div>
      </div>

      {/* Centered Editorial Copy & Action Stack */}
      <div className="relative z-10 mx-auto flex max-w-[540px] flex-col items-center text-center">
        <h2
          id={`${idPrefix}-heading`}
          className="text-[32px] font-semibold leading-[1.08] tracking-[-0.032em] text-white sm:text-[44px] md:text-[50px]"
          style={{
            fontFamily:
              "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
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
                  fontSize: "1.14em",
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
          <p className="mt-3.5 max-w-[345px] text-[14px] font-normal leading-[1.46] tracking-[-0.005em] text-white opacity-90 sm:text-[15.5px]">
            {description}
          </p>
        ) : null}

        {/* Action Slot: Resting CTA Button <-> Interactive Inline Email Form <-> Confirmation */}
        <div className="mt-6 flex min-h-[48px] w-full flex-col items-center justify-center">
          <AnimatePresence mode="wait" initial={false}>
            {formState === "idle" ? (
              <motion.div
                key="cta"
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                }
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {!interactiveForm && href ? (
                  <a
                    href={href}
                    onClick={onCtaClick}
                    className={cn(
                      "group inline-flex h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#050507] px-5 text-[14px] font-medium tracking-[-0.01em] text-white",
                      "ring-1 ring-inset ring-white/15 transition-transform duration-150 ease-out hover:bg-[#111116] active:scale-[0.98]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3E17FF]"
                    )}
                    style={{
                      boxShadow: "0 12px 26px -6px rgba(0, 0, 0, 0.52)",
                    }}
                  >
                    <span>{ctaLabel}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-[15px] w-[15px] transition-transform duration-150 ease-out group-hover:-translate-y-[1.5px] group-hover:translate-x-[1.5px]"
                      strokeWidth={2.2}
                    />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handlePrimaryCta}
                    className={cn(
                      "group inline-flex h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#050507] px-5 text-[14px] font-medium tracking-[-0.01em] text-white",
                      "ring-1 ring-inset ring-white/15 transition-transform duration-150 ease-out hover:bg-[#111116] active:scale-[0.98]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#3E17FF]"
                    )}
                    style={{
                      boxShadow: "0 12px 26px -6px rgba(0, 0, 0, 0.52)",
                    }}
                  >
                    <span>{ctaLabel}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-[15px] w-[15px] transition-transform duration-150 ease-out group-hover:-translate-y-[1.5px] group-hover:translate-x-[1.5px]"
                      strokeWidth={2.2}
                    />
                  </button>
                )}
              </motion.div>
            ) : formState === "open" || formState === "submitting" ? (
              <motion.form
                key="form"
                onSubmit={handleFormSubmit}
                noValidate
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.96, y: 4 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, y: -4 }
                }
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="flex w-full max-w-[390px] flex-col items-center gap-2"
              >
                <div
                  className="flex w-full items-center gap-1.5 rounded-[12px] bg-[#050507] p-1.5 ring-1 ring-inset ring-white/20"
                  style={{
                    boxShadow: "0 14px 30px -6px rgba(0, 0, 0, 0.54)",
                  }}
                >
                  <label htmlFor={`${idPrefix}-email`} className="sr-only">
                    Email address
                  </label>
                  <input
                    ref={inputRef}
                    id={`${idPrefix}-email`}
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
                    className="h-[34px] min-w-0 flex-1 bg-transparent px-3 text-[13.5px] text-white placeholder:text-white/50 focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={formState === "submitting"}
                    className={cn(
                      "inline-flex h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] bg-white px-3.5 text-[13px] font-semibold text-[#050507]",
                      "transition-transform duration-150 ease-out hover:bg-neutral-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-[#050507]"
                    )}
                  >
                    {formState === "submitting" ? (
                      <Loader2
                        aria-hidden="true"
                        className="h-3.5 w-3.5 animate-spin"
                      />
                    ) : null}
                    <span>{submitLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseForm}
                    aria-label="Close newsletter signup form"
                    className="inline-flex h-[34px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>

                {errorMessage ? (
                  <p
                    id={`${idPrefix}-error`}
                    role="alert"
                    className="text-[12.5px] font-medium text-white opacity-95"
                  >
                    {errorMessage}
                  </p>
                ) : null}
              </motion.form>
            ) : (
              <motion.div
                key="success"
                role="status"
                aria-live="polite"
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.96, y: 4 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                }
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-2.5 rounded-[10px] bg-[#050507] px-4 py-2.5 text-[13.5px] font-medium text-white ring-1 ring-inset ring-white/20"
                style={{
                  boxShadow: "0 12px 26px -6px rgba(0, 0, 0, 0.52)",
                }}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[#050507]">
                  <Check
                    aria-hidden="true"
                    className="h-3.5 w-3.5"
                    strokeWidth={3}
                  />
                </span>
                <span>{successMessage}</span>
                <button
                  type="button"
                  onClick={handleCloseForm}
                  aria-label="Dismiss confirmation"
                  className="ml-1 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
});

NewsletterBanner.displayName = "NewsletterBanner";

export { NewsletterBanner as component, NewsletterBanner as Component };
export default NewsletterBanner;