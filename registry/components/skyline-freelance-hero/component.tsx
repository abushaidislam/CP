"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check, CheckCircle2, ImageOff, Menu, X } from "lucide-react";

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

export interface PricingPlan {
  id: string;
  name: string;
  annualPrice: string;
  monthlyPrice: string;
  priceSuffix?: string;
  badge?: string;
  description: string;
  features: string[];
  ctaLabel: string;
  highlighted?: boolean;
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
  pricingHeadingLine1?: string;
  pricingHeadingLine2?: string;
  pricingPlans?: PricingPlan[];
  defaultBilling?: "annually" | "monthly";
  tiltAngle?: number;
  theme?: HeroThemeMode;
  onPrimaryCtaClick?: () => void;
  onSecondaryCtaClick?: () => void;
  onPlanSelect?: (planName: string, billing: "annually" | "monthly") => void;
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
  "https://miro.medium.com/v2/resize:fit:1400/1*LTNqM0iQkzBHQ4ryLz_3TQ.png";

const DEFAULT_SKY_IMAGE =
  "https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?auto=format&fit=crop&w=1920&q=85";

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SCROLL_SCRUB_DISTANCE = 360;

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

function VolumetricCloudBank({
  side,
  fillClass,
  highlightClass,
  shadeClass,
  uid,
}: {
  side: "left" | "right";
  fillClass: string;
  highlightClass: string;
  shadeClass: string;
  uid: string;
}) {
  const blurId = `cloud-blur-${side}-${uid}`;
  const isRight = side === "right";

  return (
    <svg
      viewBox="0 0 560 320"
      fill="none"
      aria-hidden="true"
      className={cn(
        "h-full w-full select-none",
        isRight && "-scale-x-100"
      )}
    >
      <defs>
        <filter id={blurId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
      </defs>
      {/* Soft Underside Atmospheric Shadow */}
      <g filter={`url(#${blurId})`} className={shadeClass}>
        <ellipse cx="165" cy="236" rx="185" ry="42" />
        <ellipse cx="320" cy="244" rx="165" ry="34" />
      </g>
      {/* Main Sweeping Cumulus Bank */}
      <g filter={`url(#${blurId})`} className={fillClass}>
        <ellipse cx="85" cy="182" rx="125" ry="58" />
        <ellipse cx="190" cy="158" rx="140" ry="64" />
        <ellipse cx="305" cy="186" rx="130" ry="52" />
        <ellipse cx="410" cy="214" rx="115" ry="40" />
        <ellipse cx="230" cy="212" rx="235" ry="46" />
      </g>
      {/* Sunlit Pure White Upper Rim Highlights */}
      <g filter={`url(#${blurId})`} className={highlightClass}>
        <ellipse cx="178" cy="134" rx="92" ry="38" />
        <ellipse cx="282" cy="162" rx="84" ry="32" />
        <ellipse cx="90" cy="158" rx="78" ry="32" />
      </g>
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
        <span className="inline-flex items-center text-[18px] font-extrabold tracking-[-0.015em] uppercase sm:text-[19.5px]">
          {partner.name}
        </span>
      );
    case "mono":
      return (
        <span className="inline-flex items-center gap-2 text-[15.5px] font-medium tracking-[0.06em] uppercase sm:text-[16.5px]">
          <span className="inline-flex h-[24px] w-[24px] items-center justify-center rounded-[5px] bg-current text-[13px] font-bold leading-none">
            <span className={monoBadgeTextClass}>M</span>
          </span>
          {partner.name}
        </span>
      );
    case "serif":
      return (
        <span className="inline-flex items-center gap-2 text-[19px] font-semibold tracking-[-0.03em] sm:text-[20.5px]">
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm0 3.2c.65 3.6 3.2 6.15 6.8 6.8-3.6.65-6.15 3.2-6.8 6.8-.65-3.6-3.2-6.15-6.8-6.8 3.6-.65 6.15-3.2 6.8-6.8z"
              fill="currentColor"
            />
          </svg>
          {partner.name}
        </span>
      );
    case "italic":
      return (
        <span className="inline-flex items-center font-serif text-[22px] font-semibold italic tracking-[-0.02em] sm:text-[24px]">
          {partner.name}
        </span>
      );
    case "geometric":
      return (
        <span className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[-0.02em] sm:text-[19px]">
          <svg
            width="19"
            height="19"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="10"
              y="1.5"
              width="12"
              height="12"
              rx="2.5"
              transform="rotate(45 10 1.5)"
              fill="currentColor"
            />
            <circle cx="10" cy="10" r="2.5" className={cn("fill-current", monoBadgeTextClass)} />
          </svg>
          {partner.name}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-2 text-[18.5px] font-semibold tracking-[-0.025em] sm:text-[19.5px]">
          <svg
            width="24"
            height="16"
            viewBox="0 0 24 16"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="1"
              y="1.5"
              width="22"
              height="13"
              rx="6.5"
              fill="currentColor"
            />
            <circle
              cx="7.5"
              cy="8"
              r="4"
              className={cn("fill-current", monoBadgeTextClass)}
            />
          </svg>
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
    pricingHeadingLine1 = "Simple pricing",
    pricingHeadingLine2 = "for serious work",
    pricingPlans,
    defaultBilling = "annually",
    tiltAngle = 20,
    theme = "auto",
    onPrimaryCtaClick,
    onSecondaryCtaClick,
    onPlanSelect,
    onTrialSubmit,
    className,
  },
  ref
) {
  const reducedMotion = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const modalTitleId = `trial-modal-${uid}`;
  const navPillLayoutId = `nav-pill-${uid}`;
  const billingPillLayoutId = `billing-pill-${uid}`;
  const dashboardRef = useRef<HTMLDivElement | null>(null);
  const pricingRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<string>("");
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [selectedPlanName, setSelectedPlanName] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<"annually" | "monthly">(
    defaultBilling
  );
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const clampedTilt = Math.max(
    0,
    Math.min(35, Number.isFinite(tiltAngle) ? tiltAngle : 20)
  );
  const rawScrollProgress = useMotionValue(0);
  const smoothScrollProgress = useSpring(rawScrollProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.45,
  });

  const dashboardRotateX = useTransform(
    smoothScrollProgress,
    [0, 1],
    reducedMotion ? [0, 0] : [clampedTilt, 0]
  );
  const dashboardScale = useTransform(
    smoothScrollProgress,
    [0, 1],
    reducedMotion ? [1, 1] : [0.92, 1]
  );
  const dashboardTranslateY = useTransform(
    smoothScrollProgress,
    [0, 1],
    reducedMotion ? [0, 0] : [18, 0]
  );
  const bezelSheenOpacity = useTransform(
    smoothScrollProgress,
    [0, 1],
    reducedMotion ? [0.15, 0.15] : [0.65, 0.14]
  );
  const cloudFarY = useTransform(
    smoothScrollProgress,
    [0, 1],
    reducedMotion ? [0, 0] : [0, -24]
  );
  const cloudNearY = useTransform(
    smoothScrollProgress,
    [0, 1],
    reducedMotion ? [0, 0] : [0, -52]
  );

  const isAuto = theme === "auto";
  const isDark = theme === "dark";

  useEffect(() => {
    setImgError(false);
  }, [dashboardImageUrl]);

  useEffect(() => {
    setBillingCycle(defaultBilling);
  }, [defaultBilling]);

  useEffect(() => {
    const updateScrollState = () => {
      const windowY = typeof window !== "undefined" ? window.scrollY : 0;
      let ancestorY = 0;
      let parent = sectionRef.current?.parentElement ?? null;
      while (parent) {
        if (parent.scrollTop > 0) {
          ancestorY = Math.max(ancestorY, parent.scrollTop);
        }
        parent = parent.parentElement;
      }

      const activeScrollY = Math.max(windowY, ancestorY);
      setIsScrolled(activeScrollY > 40);

      const progress = Math.max(
        0,
        Math.min(1, activeScrollY / SCROLL_SCRUB_DISTANCE)
      );
      rawScrollProgress.set(progress);
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });
    document.addEventListener("scroll", updateScrollState, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      document.removeEventListener("scroll", updateScrollState, {
        capture: true,
      });
    };
  }, [rawScrollProgress]);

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
    setSelectedPlanName(null);
    setSubmitted(false);
    setEmailError("");
    setTrialModalOpen(true);
  };

  const handlePlanCta = (plan: PricingPlan) => {
    onPlanSelect?.(plan.name, billingCycle);
    setSelectedPlanName(plan.name);
    setSubmitted(false);
    setEmailError("");
    setTrialModalOpen(true);
  };

  const handleNavClick = (item: NavItem) => {
    setActiveNav(item.label);
    if (
      item.href === "#pricing" ||
      item.label.toLowerCase().includes("pricing")
    ) {
      pricingRef.current?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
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
        root: "bg-[#f9f8f8] text-[#171617] dark:bg-zinc-950 dark:text-zinc-50",
        skyLayer:
          "bg-[linear-gradient(180deg,#98bce1_0%,#a8c6e4_28%,#bdd3e6_54%,#d8dce0_78%,#e9e2da_100%)] dark:bg-[linear-gradient(180deg,#09111f_0%,#0f1c31_30%,#142238_62%,#111824_100%)]",
        skyImgOpacity:
          "opacity-40 mix-blend-screen dark:opacity-15 dark:mix-blend-luminosity",
        cloudFarFill: "fill-white/70 dark:fill-sky-200/[0.06]",
        cloudFarHighlight: "fill-white/85 dark:fill-sky-100/[0.08]",
        cloudFarShade: "fill-[#c9daec]/65 dark:fill-slate-950/35",
        cloudNearFill: "fill-white/92 dark:fill-sky-200/[0.09]",
        cloudNearHighlight: "fill-white dark:fill-white/[0.11]",
        cloudNearShade: "fill-[#bfd4ea]/60 dark:fill-slate-950/40",
        navPillScrolled:
          "bg-white/85 border-white/90 ring-1 ring-black/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_36px_-10px_rgba(15,23,42,0.14)] dark:bg-zinc-900/85 dark:border-zinc-700/70 dark:ring-white/[0.05] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_14px_40px_-10px_rgba(0,0,0,0.65)]",
        navLink:
          "text-[#242326]/85 hover:text-[#111011] dark:text-zinc-300 dark:hover:text-white",
        navLinkActive: "text-[#111011] dark:text-white",
        navHoverPill:
          "bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:bg-white/[0.09] dark:shadow-none",
        brandText: "text-[#161516] dark:text-zinc-50",
        headline: "text-[#141314] dark:text-zinc-50",
        subheadline: "text-[#353940] dark:text-zinc-300",
        primaryBtn:
          "bg-gradient-to-b from-[#312d2f] via-[#1d1a1b] to-[#110f10] text-white border border-[#3a3638]/70 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28),inset_0_-1px_1px_rgba(0,0,0,0.45),0_12px_28px_-8px_rgba(18,16,17,0.52),0_2px_6px_rgba(18,16,17,0.2)] hover:from-[#3a3538] hover:via-[#242022] hover:to-[#161314] dark:from-white dark:via-zinc-100 dark:to-zinc-200 dark:text-zinc-950 dark:border-white/80 dark:shadow-[inset_0_1px_0_rgba(255,255,255,1),0_12px_28px_-8px_rgba(0,0,0,0.55)]",
        primarySheen:
          "bg-gradient-to-r from-transparent via-white/25 to-transparent dark:via-black/10",
        secondaryBtn:
          "bg-white/60 text-[#181617] border border-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_8px_24px_-10px_rgba(15,23,42,0.14),0_1px_2px_rgba(15,23,42,0.06)] hover:bg-white/85 dark:bg-zinc-900/65 dark:text-zinc-100 dark:border-zinc-700/80 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_24px_-10px_rgba(0,0,0,0.5)] dark:hover:bg-zinc-800/85",
        frameBezel:
          "bg-white/55 border-white/85 ring-1 ring-black/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_-8px_36px_-18px_rgba(15,23,42,0.16)] dark:bg-zinc-900/65 dark:border-zinc-700/65 dark:ring-white/[0.05] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_-10px_42px_-16px_rgba(0,0,0,0.65)]",
        frameInner:
          "bg-white border-zinc-200/85 dark:bg-zinc-950 dark:border-zinc-800",
        trustedSection: "bg-[#f9f8f8] dark:bg-zinc-950",
        trustedCaption: "text-[#6b6b70] dark:text-zinc-400",
        partnerText: "text-[#68686d] dark:text-zinc-400",
        monoBadgeText: "text-[#f9f8f8] dark:text-zinc-950",
        marqueeFadeLeft:
          "bg-gradient-to-r from-[#f9f8f8] via-[#f9f8f8]/85 to-transparent dark:from-zinc-950 dark:via-zinc-950/85",
        marqueeFadeRight:
          "bg-gradient-to-l from-[#f9f8f8] via-[#f9f8f8]/85 to-transparent dark:from-zinc-950 dark:via-zinc-950/85",
        drawer:
          "bg-white/95 border-zinc-200/90 dark:bg-zinc-900/95 dark:border-zinc-800",
        modal: "bg-white border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800",
        input:
          "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500",
        mutedText: "text-zinc-500 dark:text-zinc-400",
        successIcon: "text-emerald-600 dark:text-emerald-400",
        successHeading: "text-emerald-700 dark:text-emerald-400",
        pricingCard:
          "bg-white border-black/[0.05] shadow-[0_12px_36px_-18px_rgba(15,23,42,0.08)] dark:bg-zinc-900/90 dark:border-zinc-800 dark:shadow-[0_14px_38px_-16px_rgba(0,0,0,0.65)]",
        pricingCardFeatured:
          "bg-[linear-gradient(180deg,#a6ccf6_0%,#c2dcf5_46%,#e8e5e0_82%,#f3e7dc_100%)] border-[#7ab4f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_20px_50px_-22px_rgba(59,130,246,0.28)] dark:bg-[linear-gradient(180deg,#102340_0%,#152b4a_48%,#1a2433_100%)] dark:border-[#5b9cf5]/65 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_22px_52px_-20px_rgba(0,0,0,0.75)]",
        billingTrack:
          "bg-[#f4f1ec]/95 border-white/70 dark:bg-zinc-950/70 dark:border-white/10",
        billingThumb:
          "bg-white shadow-[0_2px_8px_rgba(15,23,42,0.08)] dark:bg-zinc-800 dark:shadow-[0_2px_8px_rgba(0,0,0,0.45)]",
        billingActiveText: "text-[#141314] dark:text-white",
        billingInactiveText:
          "text-[#3e4047] hover:text-[#141314] dark:text-zinc-400 dark:hover:text-zinc-100",
        saveBadge:
          "bg-[#ebfbf0] text-[#178a47] border-[#5fd08c] dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/40",
        planName: "text-[#2d2f36] dark:text-zinc-300",
        planDesc: "text-[#474952] dark:text-zinc-400",
        planFeature: "text-[#222328] dark:text-zinc-200",
        planCheck: "text-[#1a1a1d] dark:text-zinc-300",
        planSecondaryBtn:
          "bg-[#f3f0ec] text-[#161516] border border-black/[0.04] hover:bg-[#e9e4de] dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700/80 dark:hover:bg-zinc-700",
      };
    }
    if (isDark) {
      return {
        root: "bg-zinc-950 text-zinc-50",
        skyLayer:
          "bg-[linear-gradient(180deg,#09111f_0%,#0f1c31_30%,#142238_62%,#111824_100%)]",
        skyImgOpacity: "opacity-15 mix-blend-luminosity",
        cloudFarFill: "fill-sky-200/[0.06]",
        cloudFarHighlight: "fill-sky-100/[0.08]",
        cloudFarShade: "fill-slate-950/35",
        cloudNearFill: "fill-sky-200/[0.09]",
        cloudNearHighlight: "fill-white/[0.11]",
        cloudNearShade: "fill-slate-950/40",
        navPillScrolled:
          "bg-zinc-900/85 border-zinc-700/70 ring-1 ring-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_14px_40px_-10px_rgba(0,0,0,0.65)]",
        navLink: "text-zinc-300 hover:text-white",
        navLinkActive: "text-white",
        navHoverPill: "bg-white/[0.09]",
        brandText: "text-zinc-50",
        headline: "text-zinc-50",
        subheadline: "text-zinc-300",
        primaryBtn:
          "bg-gradient-to-b from-white via-zinc-100 to-zinc-200 text-zinc-950 border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_12px_28px_-8px_rgba(0,0,0,0.55)] hover:from-white hover:to-zinc-100",
        primarySheen:
          "bg-gradient-to-r from-transparent via-black/10 to-transparent",
        secondaryBtn:
          "bg-zinc-900/65 text-zinc-100 border border-zinc-700/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_24px_-10px_rgba(0,0,0,0.5)] hover:bg-zinc-800/85",
        frameBezel:
          "bg-zinc-900/65 border-zinc-700/65 ring-1 ring-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_-10px_42px_-16px_rgba(0,0,0,0.65)]",
        frameInner: "bg-zinc-950 border-zinc-800",
        trustedSection: "bg-zinc-950",
        trustedCaption: "text-zinc-400",
        partnerText: "text-zinc-400",
        monoBadgeText: "text-zinc-950",
        marqueeFadeLeft:
          "bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-transparent",
        marqueeFadeRight:
          "bg-gradient-to-l from-zinc-950 via-zinc-950/85 to-transparent",
        drawer: "bg-zinc-900/95 border-zinc-800",
        modal: "bg-zinc-900 border-zinc-800",
        input:
          "bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-500",
        mutedText: "text-zinc-400",
        successIcon: "text-emerald-400",
        successHeading: "text-emerald-400",
        pricingCard:
          "bg-zinc-900/90 border-zinc-800 shadow-[0_14px_38px_-16px_rgba(0,0,0,0.65)]",
        pricingCardFeatured:
          "bg-[linear-gradient(180deg,#102340_0%,#152b4a_48%,#1a2433_100%)] border-[#5b9cf5]/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_22px_52px_-20px_rgba(0,0,0,0.75)]",
        billingTrack: "bg-zinc-950/70 border-white/10",
        billingThumb: "bg-zinc-800 shadow-[0_2px_8px_rgba(0,0,0,0.45)]",
        billingActiveText: "text-white",
        billingInactiveText: "text-zinc-400 hover:text-zinc-100",
        saveBadge: "bg-emerald-500/15 text-emerald-300 border-emerald-400/40",
        planName: "text-zinc-300",
        planDesc: "text-zinc-400",
        planFeature: "text-zinc-200",
        planCheck: "text-zinc-300",
        planSecondaryBtn:
          "bg-zinc-800 text-zinc-100 border border-zinc-700/80 hover:bg-zinc-700",
      };
    }
    return {
      root: "bg-[#f9f8f8] text-[#171617]",
      skyLayer:
        "bg-[linear-gradient(180deg,#98bce1_0%,#a8c6e4_28%,#bdd3e6_54%,#d8dce0_78%,#e9e2da_100%)]",
      skyImgOpacity: "opacity-40 mix-blend-screen",
      cloudFarFill: "fill-white/70",
      cloudFarHighlight: "fill-white/85",
      cloudFarShade: "fill-[#c9daec]/65",
      cloudNearFill: "fill-white/92",
      cloudNearHighlight: "fill-white",
      cloudNearShade: "fill-[#bfd4ea]/60",
      navPillScrolled:
        "bg-white/85 border-white/90 ring-1 ring-black/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_36px_-10px_rgba(15,23,42,0.14)]",
      navLink: "text-[#242326]/85 hover:text-[#111011]",
      navLinkActive: "text-[#111011]",
      navHoverPill:
        "bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]",
      brandText: "text-[#161516]",
      headline: "text-[#141314]",
      subheadline: "text-[#353940]",
      primaryBtn:
        "bg-gradient-to-b from-[#312d2f] via-[#1d1a1b] to-[#110f10] text-white border border-[#3a3638]/70 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28),inset_0_-1px_1px_rgba(0,0,0,0.45),0_12px_28px_-8px_rgba(18,16,17,0.52),0_2px_6px_rgba(18,16,17,0.2)] hover:from-[#3a3538] hover:via-[#242022] hover:to-[#161314]",
      primarySheen:
        "bg-gradient-to-r from-transparent via-white/25 to-transparent",
      secondaryBtn:
        "bg-white/60 text-[#181617] border border-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_8px_24px_-10px_rgba(15,23,42,0.14),0_1px_2px_rgba(15,23,42,0.06)] hover:bg-white/85",
      frameBezel:
        "bg-white/55 border-white/85 ring-1 ring-black/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_-8px_36px_-18px_rgba(15,23,42,0.16)]",
      frameInner: "bg-white border-zinc-200/85",
      trustedSection: "bg-[#f9f8f8]",
      trustedCaption: "text-[#6b6b70]",
      partnerText: "text-[#68686d]",
      monoBadgeText: "text-[#f9f8f8]",
      marqueeFadeLeft:
        "bg-gradient-to-r from-[#f9f8f8] via-[#f9f8f8]/85 to-transparent",
      marqueeFadeRight:
        "bg-gradient-to-l from-[#f9f8f8] via-[#f9f8f8]/85 to-transparent",
      drawer: "bg-white/95 border-zinc-200/90",
      modal: "bg-white border-zinc-200",
      input:
        "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400",
      mutedText: "text-zinc-500",
      successIcon: "text-emerald-600",
      successHeading: "text-emerald-700",
      pricingCard:
        "bg-white border-black/[0.05] shadow-[0_12px_36px_-18px_rgba(15,23,42,0.08)]",
      pricingCardFeatured:
        "bg-[linear-gradient(180deg,#a6ccf6_0%,#c2dcf5_46%,#e8e5e0_82%,#f3e7dc_100%)] border-[#7ab4f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_20px_50px_-22px_rgba(59,130,246,0.28)]",
      billingTrack: "bg-[#f4f1ec]/95 border-white/70",
      billingThumb: "bg-white shadow-[0_2px_8px_rgba(15,23,42,0.08)]",
      billingActiveText: "text-[#141314]",
      billingInactiveText: "text-[#3e4047] hover:text-[#141314]",
      saveBadge: "bg-[#ebfbf0] text-[#178a47] border-[#5fd08c]",
      planName: "text-[#2d2f36]",
      planDesc: "text-[#474952]",
      planFeature: "text-[#222328]",
      planCheck: "text-[#1a1a1d]",
      planSecondaryBtn:
        "bg-[#f3f0ec] text-[#161516] border border-black/[0.04] hover:bg-[#e9e4de]",
    };
  }, [isAuto, isDark]);

  const resolvedPlans = useMemo<PricingPlan[]>(() => {
    if (pricingPlans && pricingPlans.length > 0) return pricingPlans;
    return [
      {
        id: "basic",
        name: `${brandName} Basic`,
        annualPrice: "Free",
        monthlyPrice: "Free",
        description: "For solo use with light needs.",
        features: [
          "Unlimited projects",
          "Unlimited clients",
          "Time tracking",
          "CRM",
          "iOS & Android app",
        ],
        ctaLabel: `Try ${brandName} free`,
      },
      {
        id: "premium",
        name: `${brandName} Premium`,
        annualPrice: "$189",
        monthlyPrice: "$236",
        priceSuffix: "/mo",
        badge: "Save 20%",
        description: "For pro use with growing needs.",
        features: [
          "Everything in Basic",
          "Invoices & payments",
          "Expense tracking",
          "Income tracking",
          "Scheduling",
        ],
        ctaLabel: "Get started",
        highlighted: true,
      },
      {
        id: "enterprise",
        name: `${brandName} Enterprise`,
        annualPrice: "Flexible",
        monthlyPrice: "Flexible",
        description: "For team use with custom needs.",
        features: [
          "Everything in Premium",
          "Custom data import",
          "Advanced onboarding",
          "CRM integration",
          "Timesheets",
        ],
        ctaLabel: "Contact sales",
      },
    ];
  }, [brandName, pricingPlans]);

  const repeatedPartners = useMemo(
    () => [...partners, ...partners],
    [partners]
  );

  const headlineLine1Words = useMemo(
    () => headlineLine1.trim().split(/\s+/).filter(Boolean),
    [headlineLine1]
  );
  const headlineLine2Words = useMemo(
    () => headlineLine2.trim().split(/\s+/).filter(Boolean),
    [headlineLine2]
  );
  const subheadlineWords = useMemo(
    () => subheadline.trim().split(/\s+/).filter(Boolean),
    [subheadline]
  );

  const highlightedNav = hoveredNav ?? activeNav;

  return (
    <section
      ref={setMergedRef}
      aria-label={`${brandName} freelance SaaS hero`}
      className={cn(
        "relative w-full overflow-x-clip antialiased",
        `skyline-font-${uid}`,
        tokens.root,
        className
      )}
    >
      <style>{`
        @import url('https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700&display=swap');
        .skyline-font-${uid} {
          font-family: 'Satoshi', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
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

      {/* Sticky Morphing Navigation Bar (Zero-Height Wrapper -> Zero Top Gap) */}
      <div className="sticky top-0 z-40 h-0 w-full overflow-visible">
        <div className="w-full px-4 pt-3 sm:px-6 sm:pt-4">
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
              <span className="text-[17px] font-bold tracking-[-0.03em]">
                {brandName}
              </span>
            </a>

            <nav
              aria-label="Primary navigation"
              onMouseLeave={() => setHoveredNav(null)}
              className="hidden items-center gap-0.5 md:flex"
            >
              {navItems.map((item) => {
                const isHighlighted = highlightedNav === item.label;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onMouseEnter={() => setHoveredNav(item.label)}
                    onFocus={() => setHoveredNav(item.label)}
                    onBlur={() => setHoveredNav(null)}
                    onClick={() => handleNavClick(item)}
                    className={cn(
                      "relative rounded-full px-3.5 py-1.5 text-[14px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                      isHighlighted ? tokens.navLinkActive : tokens.navLink
                    )}
                  >
                    {isHighlighted && (
                      <motion.span
                        layoutId={reducedMotion ? undefined : navPillLayoutId}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-0 rounded-full backdrop-blur-sm",
                          tokens.navHoverPill
                        )}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrimaryCta}
                className={cn(
                  "group relative hidden overflow-hidden rounded-full px-5 py-2.5 text-[13.5px] font-medium transition-transform duration-200 hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.985] md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  tokens.primaryBtn
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 transition-transform duration-700 ease-out group-hover:translate-x-[340%]",
                    tokens.primarySheen
                  )}
                />
                <span className="relative z-10">{primaryCtaLabel}</span>
              </button>

              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-full md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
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
                        handleNavClick(item);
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
      </div>

      {/* Atmospheric Multi-Layer Sky & Volumetric White Clouds Backdrop */}
      <div
        className={cn(
          "relative w-full overflow-hidden pt-[76px]",
          tokens.skyLayer
        )}
      >
        {/* Layer 1: Soft Sky Photo Texture (Radial Center Clearance) */}
        {skyImageUrl ? (
          <img
            src={skyImageUrl}
            alt=""
            aria-hidden="true"
            style={{
              maskImage:
                "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.65) 65%, rgba(0,0,0,0) 100%)",
              WebkitMaskImage:
                "linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.65) 65%, rgba(0,0,0,0) 100%)",
            }}
            className={cn(
              "pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center",
              tokens.skyImgOpacity
            )}
          />
        ) : null}

        {/* Layer 2: Far Volumetric Cloud Plane (Drift-In Entrance + Subtle Scroll Parallax) */}
        <motion.div
          aria-hidden="true"
          style={{ y: cloudFarY }}
          className="pointer-events-none absolute inset-x-0 top-10 z-[1] mx-auto max-w-[1680px]"
        >
          <motion.div
            initial={
              reducedMotion ? { opacity: 0.8 } : { opacity: 0, x: -36 }
            }
            animate={{ opacity: 0.8, x: 0 }}
            transition={{ duration: 0.95, delay: 0.04, ease: SMOOTH_EASE }}
            className="absolute -left-36 top-4 h-[260px] w-[480px] sm:-left-20 sm:h-[310px] sm:w-[560px]"
          >
            <VolumetricCloudBank
              side="left"
              fillClass={tokens.cloudFarFill}
              highlightClass={tokens.cloudFarHighlight}
              shadeClass={tokens.cloudFarShade}
              uid={`far-${uid}`}
            />
          </motion.div>
          <motion.div
            initial={reducedMotion ? { opacity: 0.8 } : { opacity: 0, x: 36 }}
            animate={{ opacity: 0.8, x: 0 }}
            transition={{ duration: 0.95, delay: 0.08, ease: SMOOTH_EASE }}
            className="absolute -right-36 top-0 h-[270px] w-[500px] sm:-right-20 sm:h-[320px] sm:w-[580px]"
          >
            <VolumetricCloudBank
              side="right"
              fillClass={tokens.cloudFarFill}
              highlightClass={tokens.cloudFarHighlight}
              shadeClass={tokens.cloudFarShade}
              uid={`far-${uid}`}
            />
          </motion.div>
        </motion.div>

        {/* Layer 3: Near Sunlit White Cumulus Cloud Plane (Drift-In Entrance + Deeper Scroll Parallax) */}
        <motion.div
          aria-hidden="true"
          style={{ y: cloudNearY }}
          className="pointer-events-none absolute inset-x-0 top-36 z-[2] mx-auto max-w-[1680px]"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -48 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.05, delay: 0.1, ease: SMOOTH_EASE }}
            className="absolute -left-44 top-10 h-[280px] w-[520px] sm:-left-28 sm:h-[340px] sm:w-[620px]"
          >
            <VolumetricCloudBank
              side="left"
              fillClass={tokens.cloudNearFill}
              highlightClass={tokens.cloudNearHighlight}
              shadeClass={tokens.cloudNearShade}
              uid={`near-${uid}`}
            />
          </motion.div>
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 48 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.05, delay: 0.14, ease: SMOOTH_EASE }}
            className="absolute -right-44 top-6 h-[290px] w-[540px] sm:-right-28 sm:h-[350px] sm:w-[640px]"
          >
            <VolumetricCloudBank
              side="right"
              fillClass={tokens.cloudNearFill}
              highlightClass={tokens.cloudNearHighlight}
              shadeClass={tokens.cloudNearShade}
              uid={`near-${uid}`}
            />
          </motion.div>
        </motion.div>

        {/* Layer 4: Ultra-Subtle Optical Grain (Eliminates Gradient Banding) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] h-full w-full opacity-[0.024]"
        >
          <filter id={`sky-grain-${uid}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.8"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <rect
            width="100%"
            height="100%"
            filter={`url(#sky-grain-${uid})`}
          />
        </svg>

        {/* Hero Center Copy & Premium Machined Pill CTAs */}
        <div className="relative z-10 mx-auto max-w-[1160px] px-4 pb-0 pt-14 text-center sm:px-6 sm:pt-20 md:pt-24">
          <h1
            className={cn(
              "mx-auto max-w-[780px] text-balance text-[40px] font-bold leading-[1.03] tracking-[-0.04em] sm:text-[58px] lg:text-[70px]",
              tokens.headline
            )}
          >
            <span className="block">
              {headlineLine1Words.map((word, idx) => (
                <React.Fragment key={`h1-l1-${idx}`}>
                  <motion.span
                    initial={
                      reducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 14, filter: "blur(12px)" }
                    }
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{
                      duration: 0.56,
                      delay: 0.12 + idx * 0.065,
                      ease: SMOOTH_EASE,
                    }}
                    className="inline-block will-change-[transform,opacity,filter]"
                  >
                    {word}
                  </motion.span>
                  {idx < headlineLine1Words.length - 1 ? " " : null}
                </React.Fragment>
              ))}
            </span>
            <span className="block">
              {headlineLine2Words.map((word, idx) => {
                const globalIdx = headlineLine1Words.length + idx;
                return (
                  <React.Fragment key={`h1-l2-${idx}`}>
                    <motion.span
                      initial={
                        reducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: 14, filter: "blur(12px)" }
                      }
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{
                        duration: 0.56,
                        delay: 0.12 + globalIdx * 0.065,
                        ease: SMOOTH_EASE,
                      }}
                      className="inline-block will-change-[transform,opacity,filter]"
                    >
                      {word}
                    </motion.span>
                    {idx < headlineLine2Words.length - 1 ? " " : null}
                  </React.Fragment>
                );
              })}
            </span>
          </h1>

          <p
            className={cn(
              "mx-auto mt-5 max-w-[540px] text-pretty text-[15.5px] font-normal leading-[1.6] tracking-[-0.01em] sm:text-[17px]",
              tokens.subheadline
            )}
          >
            {subheadlineWords.map((word, idx) => (
              <React.Fragment key={`sub-${idx}`}>
                <motion.span
                  initial={
                    reducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 7, filter: "blur(8px)" }
                  }
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    duration: 0.44,
                    delay: 0.46 + idx * 0.026,
                    ease: SMOOTH_EASE,
                  }}
                  className="inline-block will-change-[transform,opacity,filter]"
                >
                  {word}
                </motion.span>
                {idx < subheadlineWords.length - 1 ? " " : null}
              </React.Fragment>
            ))}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 12, scale: 0.96, filter: "blur(6px)" }
              }
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.52, delay: 0.64, ease: SMOOTH_EASE }}
            >
              <button
                type="button"
                onClick={handlePrimaryCta}
                className={cn(
                  "group relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full px-7 py-3.5 text-[14.5px] font-medium transition-transform duration-200 hover:-translate-y-[1.5px] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  tokens.primaryBtn
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 transition-transform duration-700 ease-out group-hover:translate-x-[340%]",
                    tokens.primarySheen
                  )}
                />
                <span className="relative z-10">{primaryCtaLabel}</span>
              </button>
            </motion.div>

            <motion.div
              initial={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 12, scale: 0.96, filter: "blur(6px)" }
              }
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.52, delay: 0.74, ease: SMOOTH_EASE }}
            >
              <button
                type="button"
                onClick={handleSecondaryCta}
                className={cn(
                  "group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-7 py-3.5 text-[14.5px] font-medium backdrop-blur-xl transition-transform duration-200 hover:-translate-y-[1.5px] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                  tokens.secondaryBtn
                )}
              >
                <span>{secondaryCtaLabel}</span>
              </button>
            </motion.div>
          </div>

          {/* Scroll-Scrubbed 3D Perspective Dashboard Showcase (Flush-Clipped into Horizon Shelf) */}
          <div
            ref={dashboardRef}
            style={{ perspective: "1200px" }}
            className="mx-auto mt-12 -mb-[2px] max-w-[1040px] sm:mt-16"
          >
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.22, ease: SMOOTH_EASE }}
              style={{
                rotateX: dashboardRotateX,
                scale: dashboardScale,
                y: dashboardTranslateY,
                transformOrigin: "50% 100%",
                transformStyle: "preserve-3d",
                willChange: "transform",
              }}
              className={cn(
                "relative rounded-t-[24px] rounded-b-none border border-b-0 p-2.5 pb-0 backdrop-blur-md sm:rounded-t-[28px] sm:p-3 sm:pb-0",
                tokens.frameBezel
              )}
            >
              {/* Scroll-Synced Optical Glass Top Sheen */}
              <motion.div
                aria-hidden="true"
                style={{ opacity: bezelSheenOpacity }}
                className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white to-transparent"
              />

              <div
                className={cn(
                  "relative aspect-[16/10] w-full overflow-hidden rounded-t-[17px] rounded-b-none border border-b-0 sm:rounded-t-[19px]",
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
            </motion.div>
          </div>
        </div>
      </div>

      {/* Crisp Horizon Shelf & Narrow Centered Trusted-By Marquee */}
      <div
        className={cn(
          "relative z-20 w-full pb-12 pt-14 sm:pb-16 sm:pt-16",
          tokens.trustedSection
        )}
      >
        <div className="mx-auto max-w-[780px] px-4 text-center sm:px-6">
          <p
            className={cn(
              "text-[14px] font-medium tracking-[-0.01em] tabular-nums",
              tokens.trustedCaption
            )}
          >
            {trustedByText}
          </p>

          <div className="relative mt-6 overflow-hidden">
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 left-0 z-10 w-24 sm:w-32",
                tokens.marqueeFadeLeft
              )}
            />
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-y-0 right-0 z-10 w-24 sm:w-32",
                tokens.marqueeFadeRight
              )}
            />

            <div
              className={cn(
                "flex w-max items-center gap-10 sm:gap-12",
                `skyline-marquee-track-${uid}`,
                tokens.partnerText
              )}
            >
              {repeatedPartners.map((partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  className="flex shrink-0 items-center select-none opacity-90 transition-opacity duration-200 hover:opacity-100"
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

      {/* Pricing & Package Tiers Section */}
      <div
        id="pricing"
        ref={pricingRef}
        className={cn(
          "relative z-20 w-full pb-20 pt-8 sm:pb-28 sm:pt-12",
          tokens.trustedSection
        )}
      >
        <div className="mx-auto max-w-[1060px] px-4 sm:px-6">
          <motion.div
            initial={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: 16, filter: "blur(8px)" }
            }
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.55, ease: SMOOTH_EASE }}
            className="mx-auto max-w-[600px] text-center"
          >
            <h2
              className={cn(
                "text-balance text-[34px] font-bold leading-[1.06] tracking-[-0.035em] sm:text-[46px] lg:text-[52px]",
                tokens.headline
              )}
            >
              <span className="block">{pricingHeadingLine1}</span>
              <span className="block">{pricingHeadingLine2}</span>
            </h2>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 items-end gap-5 sm:mt-14 lg:grid-cols-3 lg:gap-6">
            {resolvedPlans.map((plan, idx) => {
              const isFeatured = Boolean(plan.highlighted);
              const displayedPrice =
                billingCycle === "annually"
                  ? plan.annualPrice
                  : plan.monthlyPrice;
              const showSuffix = Boolean(
                plan.priceSuffix &&
                  displayedPrice !== "Free" &&
                  displayedPrice !== "Flexible"
              );

              return (
                <motion.div
                  key={plan.id}
                  initial={
                    reducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 20, filter: "blur(6px)" }
                  }
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.55,
                    delay: idx * 0.08,
                    ease: SMOOTH_EASE,
                  }}
                  className={cn(
                    "relative flex flex-col justify-between transition-transform duration-300",
                    isFeatured
                      ? cn(
                          "rounded-[26px] border-2 p-7 sm:p-8",
                          tokens.pricingCardFeatured
                        )
                      : cn(
                          "rounded-[24px] border p-7 sm:p-8",
                          tokens.pricingCard
                        )
                  )}
                >
                  <div>
                    {isFeatured && (
                      <div
                        role="radiogroup"
                        aria-label="Billing interval"
                        className={cn(
                          "mb-7 grid grid-cols-2 rounded-full border p-1",
                          tokens.billingTrack
                        )}
                      >
                        {(["annually", "monthly"] as const).map((cycle) => {
                          const isActive = billingCycle === cycle;
                          const label =
                            cycle === "annually" ? "Annually" : "Monthly";
                          return (
                            <button
                              key={cycle}
                              type="button"
                              role="radio"
                              aria-checked={isActive}
                              onClick={() => setBillingCycle(cycle)}
                              className={cn(
                                "relative rounded-full py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                                isActive
                                  ? tokens.billingActiveText
                                  : tokens.billingInactiveText
                              )}
                            >
                              {isActive && (
                                <motion.span
                                  layoutId={
                                    reducedMotion
                                      ? undefined
                                      : billingPillLayoutId
                                  }
                                  transition={{
                                    type: "spring",
                                    stiffness: 420,
                                    damping: 32,
                                  }}
                                  aria-hidden="true"
                                  className={cn(
                                    "pointer-events-none absolute inset-0 rounded-full",
                                    tokens.billingThumb
                                  )}
                                />
                              )}
                              <span className="relative z-10">{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3
                        className={cn(
                          "text-[15px] font-medium tracking-[-0.01em]",
                          tokens.planName
                        )}
                      >
                        {plan.name}
                      </h3>
                      {plan.badge && (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold tracking-[-0.01em] transition-opacity duration-200",
                            tokens.saveBadge,
                            billingCycle === "monthly" && "opacity-45"
                          )}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-baseline overflow-hidden">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={`${plan.id}-${displayedPrice}`}
                          initial={
                            reducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0, y: 6, filter: "blur(4px)" }
                          }
                          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                          exit={
                            reducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: -6, filter: "blur(4px)" }
                          }
                          transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                          className={cn(
                            "text-[36px] font-bold leading-[1.08] tracking-[-0.035em] tabular-nums sm:text-[40px]",
                            tokens.headline
                          )}
                        >
                          {displayedPrice}
                          {showSuffix ? plan.priceSuffix : ""}
                        </motion.span>
                      </AnimatePresence>
                    </div>

                    <p
                      className={cn(
                        "mt-5 text-[14.5px] font-normal leading-relaxed",
                        tokens.planDesc
                      )}
                    >
                      {plan.description}
                    </p>

                    <ul className="mt-5 space-y-3">
                      {plan.features.map((feature) => (
                        <li
                          key={feature}
                          className={cn(
                            "flex items-center gap-3 text-[14.5px] font-normal",
                            tokens.planFeature
                          )}
                        >
                          <Check
                            aria-hidden="true"
                            className={cn(
                              "h-4 w-4 shrink-0 stroke-[2]",
                              tokens.planCheck
                            )}
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlanCta(plan)}
                    className={cn(
                      "group relative mt-8 inline-flex w-full items-center justify-center overflow-hidden whitespace-nowrap rounded-full px-6 py-3.5 text-[14.5px] font-semibold transition-transform duration-200 hover:-translate-y-[1.5px] active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500",
                      isFeatured ? tokens.primaryBtn : tokens.planSecondaryBtn
                    )}
                  >
                    {isFeatured && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 transition-transform duration-700 ease-out group-hover:translate-x-[340%]",
                          tokens.primarySheen
                        )}
                      />
                    )}
                    <span className="relative z-10">{plan.ctaLabel}</span>
                  </button>
                </motion.div>
              );
            })}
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
                    {selectedPlanName
                      ? `Continue with ${selectedPlanName}`
                      : `Start your free ${brandName} workspace`}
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
