"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, ImageOff, Menu, X } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type HeroThemeMode = "auto" | "light" | "dark";

export interface NavItem {
  label: string;
  href?: string;
}

export interface PartnerLogo {
  name: string;
  style: "serif" | "caps" | "mono" | "italic" | "bold" | "geometric";
}

export interface SkylineFreelanceHeroProps {
  brandName?: string;
  headlineLine1?: string;
  headlineLine2?: string;
  subheadline?: string;
  primaryCtaLabel?: string;
  secondaryCtaLabel?: string;
  navItems?: NavItem[];
  dashboardImageUrl?: string;
  dashboardImageAlt?: string;
  skyImageUrl?: string;
  trustedByText?: string;
  partners?: PartnerLogo[];
  theme?: HeroThemeMode;
  onPrimaryCtaClick?: () => void;
  onSecondaryCtaClick?: () => void;
  onTrialSubmit?: (email: string) => void;
  className?: string;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: "Features", href: "#features" },
  { label: "Benefits", href: "#benefits" },
  { label: "Pricing", href: "#pricing" },
  { label: "Blog", href: "#blog" },
  { label: "Contact Us", href: "#contact" },
];

const DEFAULT_PARTNERS: PartnerLogo[] = [
  { name: "Nordvik", style: "bold" },
  { name: "SOLVANE", style: "caps" },
  { name: "MARLOWE", style: "mono" },
  { name: "luminous", style: "serif" },
  { name: "Kestrel", style: "italic" },
  { name: "Aurelia", style: "geometric" },
];

const DEFAULT_DASHBOARD_IMAGE =
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=85";

const DEFAULT_SKY_IMAGE =
  "https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1920&q=85";

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path
        d="M5 4.5C5 3.67157 5.67157 3 6.5 3H12.5C15.5376 3 18 5.46243 18 8.5C18 11.5376 15.5376 14 12.5 14H9.5V19.5C9.5 20.3284 8.82843 21 8 21H6.5C5.67157 21 5 20.3284 5 19.5V4.5Z"
        fill="currentColor"
      />
      <circle cx="16.5" cy="18" r="2.75" fill="currentColor" opacity="0.65" />
    </svg>
  );
}

function PartnerWordmark({
  partner,
  monoBadgeTextClass,
}: {
  partner: PartnerLogo;
  monoBadgeTextClass: string;
}) {
  switch (partner.style) {
    case "caps":
      return (
        <span className="text-[15px] font-semibold tracking-[0.14em] uppercase">
          {partner.name}
        </span>
      );
    case "mono":
      return (
        <span className="inline-flex items-center gap-1.5 text-[14px] font-medium tracking-[0.12em] uppercase">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] bg-current text-[10px] font-bold">
            <span className={monoBadgeTextClass}>M</span>
          </span>
          {partner.name}
        </span>
      );
    case "serif":
      return (
        <span className="inline-flex items-center gap-1.5 text-[17px] font-medium tracking-[-0.02em]">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-current" />
          {partner.name}
        </span>
      );
    case "italic":
      return (
        <span className="font-serif text-[18px] italic tracking-[-0.01em]">
          {partner.name}
        </span>
      );
    case "geometric":
      return (
        <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.01em]">
          <span className="h-3 w-3 rotate-45 rounded-[2px] border-2 border-current" />
          {partner.name}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.02em]">
          <span className="h-3 w-3 rounded-full bg-current opacity-75" />
          {partner.name}
        </span>
      );
  }
}

export const SkylineFreelanceHero = React.forwardRef<
  HTMLElement,
  SkylineFreelanceHeroProps
>(function SkylineFreelanceHero(
  {
    brandName = "Flinkeo",
    headlineLine1 = "Run your freelance",
    headlineLine2 = "business like a pro",
    subheadline = "All-in-one platform for managing clients, projects, and payments without the chaos. From first contract to final invoice, we've got your back.",
    primaryCtaLabel = "Try Flinkeo free",
    secondaryCtaLabel = "See features",
    navItems = DEFAULT_NAV_ITEMS,
    dashboardImageUrl = DEFAULT_DASHBOARD_IMAGE,
    dashboardImageAlt = "Freelance workspace analytics dashboard preview",
    skyImageUrl = DEFAULT_SKY_IMAGE,
    trustedByText = "Trusted by 7,000+ top startups, freelancers and studios",
    partners = DEFAULT_PARTNERS,
    theme = "auto",
    onPrimaryCtaClick,
    onSecondaryCtaClick,
    onTrialSubmit,
    className,
  },
  ref
) {
  const reducedMotion = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const modalTitleId = `trial-modal-${uid}`;
  const dashboardRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<string>(
    navItems[0]?.label ?? "Features"
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const isAuto = theme === "auto";
  const isDark = theme === "dark";

  useEffect(() => {
    setImgError(false);
  }, [dashboardImageUrl]);

  useEffect(() => {
    const checkScroll = () => {
      const windowY = typeof window !== "undefined" ? window.scrollY : 0;
      let ancestorY = 0;
      let parent = sectionRef.current?.parentElement ?? null;
      while (parent) {
        if (parent.scrollTop > 0) {
          ancestorY = Math.max(ancestorY, parent.scrollTop);
        }
        parent = parent.parentElement;
      }
      setIsScrolled(windowY > 40 || ancestorY > 40);
    };

    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    document.addEventListener("scroll", checkScroll, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener("scroll", checkScroll);
      document.removeEventListener("scroll", checkScroll, { capture: true });
    };
  }, []);

  const setMergedRef = (node: HTMLElement | null) => {
    sectionRef.current = node;
    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  const handlePrimaryCta = () => {
    onPrimaryCtaClick?.();
    setSubmitted(false);
    setEmailError("");
    setTrialModalOpen(true);
  };

  const handleSecondaryCta = () => {
    onSecondaryCtaClick?.();
    dashboardRef.current?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "center",
    });
  };

  const handleTrialFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError("");
    setSubmitted(true);
    onTrialSubmit?.(trimmed);
  };

  const tokens = useMemo(() => {
    if (isAuto) {
      return {
        root: "bg-[#f6f4f5] text-[#171617] dark:bg-zinc-950 dark:text-zinc-50",
        skyLayer:
          "bg-[linear-gradient(180deg,#a0c2e4_0%,#acc5df_26%,#b9cde0_52%,#d2d8de_76%,#ebe6e1_92%,#f6f4f5_100%)] dark:bg-[linear-gradient(180deg,#0c1626_0%,#111e33_34%,#142136_64%,#0e131d_86%,#09090b_100%)]",
        skyImgOpacity:
          "opacity-45 mix-blend-screen dark:opacity-20 dark:mix-blend-luminosity",
        cloudMist: "bg-white/55 dark:bg-sky-300/10",
        skyFadeBottom:
          "bg-gradient-to-b from-transparent via-transparent to-[#f6f4f5] dark:to-zinc-950",
        navPillScrolled:
          "bg-white/85 border-white/80 shadow-[0_10px_32px_-8px_rgba(15,23,42,0.12)] dark:bg-zinc-900/85 dark:border-zinc-800/90 dark:shadow-[0_12px_36px_-8px_rgba(0,0,0,0.6)]",
        navLink:
          "text-[#262527]/85 hover:text-[#111011] hover:bg-black/[0.04] dark:text-zinc-300 dark:hover:text-white dark:hover:bg-white/[0.06]",
        navLinkActive:
          "text-[#111011] bg-black/[0.05] dark:text-white dark:bg-white/[0.08]",
        brandText: "text-[#161516] dark:text-zinc-50",
        headline: "text-[#161516] dark:text-zinc-50",
        subheadline: "text-[#3a3d42] dark:text-zinc-300",
        primaryBtn:
          "bg-[#1c191a] text-white hover:bg-[#2b2728] shadow-[0_10px_24px_-8px_rgba(24,22,23,0.45),inset_0_1px_0_rgba(255,255,255,0.16)] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white",
        secondaryBtn:
          "bg-white/55 text-[#1c191a] border-white/70 hover:bg-white/80 dark:bg-zinc-900/65 dark:text-zinc-100 dark:border-zinc-700/80 dark:hover:bg-zinc-800/85",
        frameBezel:
          "bg-white/45 border-white/75 shadow-[0_28px_72px_-20px_rgba(15,23,42,0.18)] dark:bg-zinc-900/55 dark:border-zinc-700/60 dark:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]",
        frameInner:
          "bg-white border-zinc-200/80 dark:bg-zinc-950 dark:border-zinc-800",
        trustedSection: "bg-[#f6f4f5] dark:bg-zinc-950",
        trustedCaption: "text-zinc-500 dark:text-zinc-400",
        partnerText: "text-zinc-700/85 dark:text-zinc-400",
        monoBadgeText: "text-white dark:text-zinc-950",
        marqueeFadeLeft:
          "bg-gradient-to-r from-[#f6f4f5] to-transparent dark:from-zinc-950",
        marqueeFadeRight:
          "bg-gradient-to-l from-[#f6f4f5] to-transparent dark:from-zinc-950",
        drawer:
          "bg-white/95 border-zinc-200/90 dark:bg-zinc-900/95 dark:border-zinc-800",
        modal: "bg-white border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800",
        input:
          "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500",
        mutedText: "text-zinc-500 dark:text-zinc-400",
        successIcon: "text-emerald-600 dark:text-emerald-400",
        successHeading: "text-emerald-700 dark:text-emerald-400",
      };
    }
    if (isDark) {
      return {
        root: "bg-zinc-950 text-zinc-50",
        skyLayer:
          "bg-[linear-gradient(180deg,#0c1626_0%,#111e33_34%,#142136_64%,#0e131d_86%,#09090b_100%)]",
        skyImgOpacity: "opacity-20 mix-blend-luminosity",
        cloudMist: "bg-sky-300/10",
        skyFadeBottom:
          "bg-gradient-to-b from-transparent via-transparent to-zinc-950",
        navPillScrolled:
          "bg-zinc-900/85 border-zinc-800/90 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.6)]",
        navLink: "text-zinc-300 hover:text-white hover:bg-white/[0.06]",
        navLinkActive: "text-white bg-white/[0.08]",
        brandText: "text-zinc-50",
        headline: "text-zinc-50",
        subheadline: "text-zinc-300",
        primaryBtn: "bg-zinc-100 text-zinc-950 hover:bg-white",
        secondaryBtn:
          "bg-zinc-900/65 text-zinc-100 border-zinc-700/80 hover:bg-zinc-800/85",
        frameBezel:
          "bg-zinc-900/55 border-zinc-700/60 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]",
        frameInner: "bg-zinc-950 border-zinc-800",
        trustedSection: "bg-zinc-950",
        trustedCaption: "text-zinc-400",
        partnerText: "text-zinc-400",
        monoBadgeText: "text-zinc-950",
        marqueeFadeLeft: "bg-gradient-to-r from-zinc-950 to-transparent",
        marqueeFadeRight: "bg-gradient-to-l from-zinc-950 to-transparent",
        drawer: "bg-zinc-900/95 border-zinc-800",
        modal: "bg-zinc-900 border-zinc-800",
        input:
          "bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-500",
        mutedText: "text-zinc-400",
        successIcon: "text-emerald-400",
        successHeading: "text-emerald-400",
      };
    }
    return {
      root: "bg-[#f6f4f5] text-[#171617]",
      skyLayer:
        "bg-[linear-gradient(180deg,#a0c2e4_0%,#acc5df_26%,#b9cde0_52%,#d2d8de_76%,#ebe6e1_92%,#f6f4f5_100%)]",
      skyImgOpacity: "opacity-45 mix-blend-screen",
      cloudMist: "bg-white/55",
      skyFadeBottom:
        "bg-gradient-to-b from-transparent via-transparent to-[#f6f4f5]",
      navPillScrolled:
        "bg-white/85 border-white/80 shadow-[0_10px_32px_-8px_rgba(15,23,42,0.12)]",
      navLink:
        "text-[#262527]/85 hover:text-[#111011] hover:bg-black/[0.04]",
      navLinkActive: "text-[#111011] bg-black/[0.05]",
      brandText: "text-[#161516]",
      headline: "text-[#161516]",
      subheadline: "text-[#3a3d42]",
      primaryBtn:
        "bg-[#1c191a] text-white hover:bg-[#2b2728] shadow-[0_10px_24px_-8px_rgba(24,22,23,0.45),inset_0_1px_0_rgba(255,255,255,0.16)]",
      secondaryBtn:
        "bg-white/55 text-[#1c191a] border-white/70 hover:bg-white/80",
      frameBezel:
        "bg-white/45 border-white/75 shadow-[0_28px_72px_-20px_rgba(15,23,42,0.18)]",
      frameInner: "bg-white border-zinc-200/80",
      trustedSection: "bg-[#f6f4f5]",
      trustedCaption: "text-zinc-500",
      partnerText: "text-zinc-700/85",
      monoBadgeText: "text-white",
      marqueeFadeLeft: "bg-gradient-to-r from-[#f6f4f5] to-transparent",
      marqueeFadeRight: "bg-gradient-to-l from-[#f6f4f5] to-transparent",
      drawer: "bg-white/95 border-zinc-200/90",
      modal: "bg-white border-zinc-200",
      input:
        "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400",
      mutedText: "text-zinc-500",
      successIcon: "text-emerald-600",
      successHeading: "text-emerald-700",
    };
  }, [isAuto, isDark]);

  const repeatedPartners = useMemo(
    () => [...partners, ...partners],
    [partners]
  );

  return (
    <section
      ref={setMergedRef}
      aria-label={`${brandName} freelance SaaS hero`}
      className={cn(
        "relative w-full overflow-x-clip font-sans",
        tokens.root,
        className
      )}
    >
      <style>{`
        @keyframes skyline-marquee-${uid} {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .skyline-marquee-track-${uid} {
          animation: skyline-marquee-${uid} 28s linear infinite;
        }
        .skyline-marquee-track-${uid}:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .skyline-marquee-track-${uid} {
            animation: none;
          }
        }
      `}</style>

      {/* Sticky Morphing Navigation Bar (Full-width -> Floating Frosted Pill on Scroll) */}
      <div className="sticky top-0 z-40 -mb-[68px] w-full px-4 pt-3 sm:px-6 sm:pt-4">
        <motion.header
          layout={!reducedMotion}
          transition={{ type: "spring", stiffness: 320, damping: 32 }}
          className={cn(
            "mx-auto flex items-center justify-between border backdrop-blur-md",
            isScrolled
              ? cn(
                  "max-w-[780px] rounded-full px-3.5 py-2 sm:px-5",
                  tokens.navPillScrolled
                )
              : "max-w-[1160px] rounded-full border-transparent bg-transparent px-2 py-2.5 backdrop-blur-none"
          )}
        >
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-1.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
              tokens.brandText
            )}
          >
            <BrandMark />
            <span className="text-[17px] font-semibold tracking-[-0.03em]">
              {brandName}
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.map((item) => {
              const active = activeNav === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setActiveNav(item.label)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[14px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    active ? tokens.navLinkActive : tokens.navLink
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className={cn(
                "hidden rounded-full px-5 py-2.5 text-[13.5px] font-medium active:scale-[0.98] md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                tokens.primaryBtn
              )}
            >
              {primaryCtaLabel}
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={cn(
                "inline-flex h-9 w-9 items-center justify-center rounded-full border md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                tokens.secondaryBtn
              )}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </motion.header>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: SMOOTH_EASE }}
              className={cn(
                "mx-auto mt-2 max-w-[780px] rounded-2xl border p-3 backdrop-blur-md shadow-lg md:hidden",
                tokens.drawer
              )}
            >
              <div className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.label);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "w-full rounded-xl px-3.5 py-2 text-left text-[14px] font-medium",
                      activeNav === item.label
                        ? tokens.navLinkActive
                        : tokens.navLink
                    )}
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handlePrimaryCta();
                  }}
                  className={cn(
                    "mt-2 w-full rounded-full px-4 py-2.5 text-center text-[14px] font-medium",
                    tokens.primaryBtn
                  )}
                >
                  {primaryCtaLabel}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Atmospheric Sky & Clouds Hero Backdrop */}
      <div
        className={cn(
          "relative w-full overflow-hidden pt-[68px]",
          tokens.skyLayer
        )}
      >
        {skyImageUrl ? (
          <img
            src={skyImageUrl}
            alt=""
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center",
              tokens.skyImgOpacity
            )}
          />
        ) : null}

        {/* Flanking Soft Atmospheric Cloud Mist Accents */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -left-24 top-28 h-[320px] w-[420px] rounded-full blur-[64px]",
            tokens.cloudMist
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -right-24 top-24 h-[340px] w-[440px] rounded-full blur-[68px]",
            tokens.cloudMist
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-44",
            tokens.skyFadeBottom
          )}
        />

        {/* Hero Center Copy & Dual Pill CTAs */}
        <div className="relative z-10 mx-auto max-w-[1160px] px-4 pb-12 pt-14 text-center sm:px-6 sm:pt-20 md:pt-24">
          <motion.h1
            initial={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 18, filter: "blur(6px)" }
            }
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, ease: SMOOTH_EASE }}
            className={cn(
              "mx-auto max-w-[760px] text-[40px] font-semibold leading-[1.06] tracking-[-0.038em] sm:text-[56px] lg:text-[68px]",
              tokens.headline
            )}
          >
            <span className="block">{headlineLine1}</span>
            <span className="block">{headlineLine2}</span>
          </motion.h1>

          <motion.p
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: SMOOTH_EASE }}
            className={cn(
              "mx-auto mt-5 max-w-[540px] text-[15.5px] font-normal leading-[1.58] sm:text-[17px]",
              tokens.subheadline
            )}
          >
            {subheadline}
          </motion.p>

          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18, ease: SMOOTH_EASE }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <button
              type="button"
              onClick={handlePrimaryCta}
              className={cn(
                "inline-flex items-center justify-center rounded-full px-6 py-3 text-[14.5px] font-medium active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                tokens.primaryBtn
              )}
            >
              {primaryCtaLabel}
            </button>
            <button
              type="button"
              onClick={handleSecondaryCta}
              className={cn(
                "inline-flex items-center justify-center rounded-full border px-6 py-3 text-[14.5px] font-medium backdrop-blur-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                tokens.secondaryBtn
              )}
            >
              {secondaryCtaLabel}
            </button>
          </motion.div>

          {/* Elevated Glass-Bezel Dashboard Preview Image */}
          <motion.div
            ref={dashboardRef}
            initial={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 28, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.26, ease: SMOOTH_EASE }}
            className="mx-auto mt-12 max-w-[1040px] sm:mt-16"
          >
            <div
              className={cn(
                "rounded-[24px] border p-2 backdrop-blur-md sm:rounded-[28px] sm:p-2.5",
                tokens.frameBezel
              )}
            >
              <div
                className={cn(
                  "relative aspect-[16/10] w-full overflow-hidden rounded-[18px] border sm:rounded-[20px]",
                  tokens.frameInner
                )}
              >
                {dashboardImageUrl && !imgError ? (
                  <img
                    src={dashboardImageUrl}
                    alt={dashboardImageAlt}
                    loading="eager"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-8 text-center">
                    <ImageOff className={cn("h-8 w-8", tokens.mutedText)} />
                    <p className={cn("text-sm font-medium", tokens.headline)}>
                      Dashboard preview image unavailable
                    </p>
                    <p className={cn("max-w-xs text-xs", tokens.mutedText)}>
                      Provide a valid public image URL via the{" "}
                      <code>dashboardImageUrl</code> prop.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Trusted-By Social Proof Logo Strip */}
      <div
        className={cn(
          "relative z-10 w-full py-12 sm:py-14",
          tokens.trustedSection
        )}
      >
        <div className="mx-auto max-w-[1040px] px-4 text-center sm:px-6">
          <p
            className={cn(
              "text-[13.5px] font-normal tabular-nums",
              tokens.trustedCaption
            )}
          >
            {trustedByText}
          </p>

          <div className="relative mt-7 overflow-hidden">
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-24",
                tokens.marqueeFadeLeft
              )}
            />
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-24",
                tokens.marqueeFadeRight
              )}
            />

            <div
              className={cn(
                "flex w-max items-center gap-12 sm:gap-16",
                `skyline-marquee-track-${uid}`,
                tokens.partnerText
              )}
            >
              {repeatedPartners.map((partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  className="flex shrink-0 items-center select-none opacity-80 hover:opacity-100"
                >
                  <PartnerWordmark
                    partner={partner}
                    monoBadgeTextClass={tokens.monoBadgeText}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Free Trial Modal */}
      <AnimatePresence>
        {trialModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[2px]"
            onClick={() => setTrialModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={modalTitleId}
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              transition={{ duration: 0.22, ease: SMOOTH_EASE }}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "w-full max-w-[390px] rounded-2xl border p-6 shadow-2xl",
                tokens.modal
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id={modalTitleId}
                    className={cn("text-[16px] font-semibold", tokens.headline)}
                  >
                    Start your free {brandName} workspace
                  </h2>
                  <p
                    className={cn(
                      "mt-1 text-xs leading-relaxed",
                      tokens.mutedText
                    )}
                  >
                    Manage clients, contracts, and invoices in one calm
                    workspace.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setTrialModalOpen(false)}
                  className={cn(
                    "rounded-lg p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                    tokens.navLink
                  )}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submitted ? (
                <div className="mt-5 rounded-xl bg-emerald-500/10 p-4 text-center">
                  <CheckCircle2
                    className={cn("mx-auto h-6 w-6", tokens.successIcon)}
                  />
                  <p
                    className={cn(
                      "mt-2 text-sm font-semibold",
                      tokens.successHeading
                    )}
                  >
                    Workspace invite sent
                  </p>
                  <p className={cn("mt-1 text-xs", tokens.mutedText)}>
                    Check {email} to activate your free {brandName} trial.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTrialModalOpen(false)}
                    className={cn(
                      "mt-4 rounded-full px-5 py-2 text-xs font-medium",
                      tokens.primaryBtn
                    )}
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleTrialFormSubmit}
                  className="mt-5 space-y-3"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor={`${modalTitleId}-email`}
                      className={cn(
                        "mb-1.5 block text-xs font-medium",
                        tokens.headline
                      )}
                    >
                      Work email
                    </label>
                    <input
                      id={`${modalTitleId}-email`}
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailError) setEmailError("");
                      }}
                      placeholder="alex@studio.com"
                      className={cn(
                        "w-full rounded-xl border px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                        tokens.input
                      )}
                    />
                    {emailError && (
                      <p className="mt-1 text-xs text-red-500">{emailError}</p>
                    )}
                  </div>
                  <button
                    type="submit"
                    className={cn(
                      "inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                      tokens.primaryBtn
                    )}
                  >
                    {primaryCtaLabel}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
});

SkylineFreelanceHero.displayName = "SkylineFreelanceHero";

export { SkylineFreelanceHero as component, SkylineFreelanceHero as Component };
export default SkylineFreelanceHero;