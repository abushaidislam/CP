"use client";

import React, { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type ExperienceLogoKey = "velox" | "clearpulse" | "fieldnote";

export interface PortfolioExperienceItem {
  id: string;
  company: string;
  logoKey?: ExperienceLogoKey;
  role: string;
  period: string;
  summary: string;
  href?: string;
}

export interface PortfolioSnapshotItem {
  id: string;
  title: string;
  caption: string;
  year: string;
  imageSrc?: string;
  variant?: "obsidian-planes" | "monolith-fold" | "slate-prism";
}

export interface DesignerPortfolioHeroProps {
  name?: string;
  headline?: string;
  avatarSrc?: string;
  avatarAlt?: string;
  experiences?: PortfolioExperienceItem[];
  snapshotsHeading?: string;
  snapshots?: PortfolioSnapshotItem[];
  showSnapshots?: boolean;
  onExperienceSelect?: (experience: PortfolioExperienceItem) => void;
  className?: string;
}

const DEFAULT_EXPERIENCES: PortfolioExperienceItem[] = [
  {
    id: "velox",
    company: "VELOX",
    logoKey: "velox",
    role: "VP & Head of Design",
    period: "2020-2023",
    summary:
      "Built the design function from 0, launched a flagship device, and set the standards that defined product craft across the ecosystem.",
  },
  {
    id: "clearpulse",
    company: "clearpulse",
    logoKey: "clearpulse",
    role: "Sr. Director of Design",
    period: "2016-2019",
    summary:
      "Helped the team grow from 5 to 40. Launched multiple core consumer products that guided the company long after I left.",
  },
  {
    id: "fieldnote",
    company: "FIELDNOTE",
    logoKey: "fieldnote",
    role: "Design Director",
    period: "2011-2015",
    summary:
      "Joined as designer #3 and grew the team to 30 while launching a suite of apps loved by over 150MM people.",
  },
];

const DEFAULT_SNAPSHOTS: PortfolioSnapshotItem[] = [
  {
    id: "snap-1",
    title: "Monolith Hardware System",
    caption: "Industrial surface study and anodized aluminum lighting language",
    year: "2023",
    variant: "obsidian-planes",
  },
  {
    id: "snap-2",
    title: "Spatial Design Language",
    caption: "Modular architectural grid and monochrome elevation tokens",
    year: "2022",
    variant: "monolith-fold",
  },
  {
    id: "snap-3",
    title: "Editorial Identity System",
    caption: "Optical display typography and high-contrast motion choreography",
    year: "2021",
    variant: "slate-prism",
  },
];

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function BrandLogoMark({
  logoKey,
  company,
}: {
  logoKey?: ExperienceLogoKey;
  company: string;
}) {
  if (logoKey === "velox") {
    return (
      <div className="inline-flex items-center gap-2 text-foreground">
        <svg
          width="17"
          height="14"
          viewBox="0 0 20 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M3.2 1.2H18.4L15.8 3.9H0.6L3.2 1.2Z"
            fill="currentColor"
          />
          <path
            d="M0.6 6.6H15.8L18.4 9.3H3.2L0.6 6.6Z"
            fill="currentColor"
          />
          <path
            d="M3.2 12H18.4L15.8 14.7H0.6L3.2 12Z"
            fill="currentColor"
          />
        </svg>
        <span className="text-[14px] font-bold uppercase tracking-[0.14em] leading-none">
          {company}
        </span>
      </div>
    );
  }

  if (logoKey === "clearpulse") {
    return (
      <div className="inline-flex items-baseline text-foreground">
        <span className="text-[19px] font-semibold tracking-[-0.045em] leading-none">
          {company}
        </span>
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-1 w-1 rounded-full bg-foreground align-super"
        />
      </div>
    );
  }

  if (logoKey === "fieldnote") {
    return (
      <div className="inline-flex items-center gap-1.5 text-foreground">
        <svg
          width="16"
          height="18"
          viewBox="0 0 18 20"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M9 1.2C5.1 1.2 2.2 4.1 2.2 8.1C2.2 10.6 3.3 12.6 4.7 14.1C5.2 14.6 5.5 15.3 5.5 16.1V17.4C5.5 18.2 6.2 18.8 7 18.8H8.4C9.1 18.8 9.6 18.2 9.6 17.5V15.3C9.6 14.7 10.1 14.2 10.7 14.2H12.2C14.6 14.2 16 12.1 16 9.3C16 4.7 13.1 1.2 9 1.2ZM7.4 7.5C6.7 7.5 6.2 7 6.2 6.3C6.2 5.6 6.7 5.1 7.4 5.1C8.1 5.1 8.6 5.6 8.6 6.3C8.6 7 8.1 7.5 7.4 7.5Z"
            fill="currentColor"
          />
        </svg>
        <span className="text-[13.5px] font-bold uppercase tracking-[0.06em] leading-none">
          {company}
        </span>
      </div>
    );
  }

  return (
    <span className="text-[15px] font-bold tracking-[-0.02em] text-foreground leading-none">
      {company}
    </span>
  );
}

function WalkingDesignerIllustration() {
  const uid = useId().replace(/:/g, "");
  const shadowId = `walk-shadow-${uid}`;
  const hoodieId = `walk-hoodie-${uid}`;
  const beanieId = `walk-beanie-${uid}`;
  const denimId = `walk-denim-${uid}`;

  return (
    <svg
      width="156"
      height="212"
      viewBox="0 0 156 212"
      fill="none"
      role="img"
      aria-label="Full-body studio portrait of designer walking"
      className="h-[196px] w-auto select-none sm:h-[212px]"
    >
      <defs>
        <radialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="65%" stopColor="currentColor" stopOpacity="0.08" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id={hoodieId}
          x1="46"
          y1="54"
          x2="108"
          y2="132"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4F5C52" />
          <stop offset="55%" stopColor="#3F4B42" />
          <stop offset="100%" stopColor="#2F3932" />
        </linearGradient>
        <linearGradient
          id={beanieId}
          x1="70"
          y1="12"
          x2="94"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#DE6137" />
          <stop offset="100%" stopColor="#B8441F" />
        </linearGradient>
        <linearGradient
          id={denimId}
          x1="60"
          y1="126"
          x2="102"
          y2="196"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#B9C4CD" />
          <stop offset="55%" stopColor="#9EABB6" />
          <stop offset="100%" stopColor="#8996A2" />
        </linearGradient>
      </defs>

      {/* Soft Studio Floor Contact Shadow */}
      <ellipse
        cx="78"
        cy="202"
        rx="46"
        ry="7.5"
        fill={`url(#${shadowId})`}
        className="text-foreground"
      />

      {/* Back Shoe (Right Foot Mid-Stride) */}
      <path
        d="M92 183L106 186C109.5 186.8 111.5 189.2 110.2 191.5C108.9 193.7 104.5 194.2 99.6 193.2L89 190.4L92 183Z"
        fill="#E8EAEC"
      />
      <path
        d="M89.2 189.8L109.5 192.4L108.8 194.4L88.5 191.6L89.2 189.8Z"
        fill="#52565A"
      />

      {/* Back Leg */}
      <path
        d="M78 124L91 126L102 184L90 186L76 138L78 124Z"
        fill="#8E9BA6"
      />

      {/* Front Shoe (Left Foot Forward) */}
      <path
        d="M55 193.5L74 192.5L76 197.8C76 199.4 74.6 200.4 72.4 200.4H54.2C51.6 200.4 50.5 199 51.2 197.2C51.8 195.4 53.2 193.6 55 193.5Z"
        fill="#ECEEF0"
      />
      <path d="M51.4 198.5H75.6V200.5H51.4V198.5Z" fill="#4B4F53" />
      <path
        d="M57 195.5L65 197L62.5 198.2L55.5 196.4L57 195.5Z"
        fill="#2A2D30"
      />

      {/* Front Leg */}
      <path
        d="M68 122L85 124L75 194L62 193L68 122Z"
        fill={`url(#${denimId})`}
      />
      <path
        d="M73 136L70 186"
        stroke="#C9D3DC"
        strokeWidth="1.5"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />

      {/* Left Arm (Swinging Forward) */}
      <path
        d="M64 64C58 76 50 93 43 107L52 111C60 99 67 84 72 72L64 64Z"
        fill="#39443C"
      />
      {/* Left Hand */}
      <path
        d="M43 107C40.5 110.2 40.4 114.6 42.6 116.4C44.5 117.9 47.4 116.1 49.4 113.2L51.5 110.2L43 107Z"
        fill="#DFB699"
      />

      {/* Hoodie Torso */}
      <path
        d="M64 56C69 51 87 50 94 56C101 62 104 82 101 108C100 117 98 126 95 129C85 131 70 131 62 128C60 116 59 94 61 73C61.5 65 62.5 59 64 56Z"
        fill={`url(#${hoodieId})`}
      />
      {/* Hoodie Pocket & Seam Lines */}
      <path
        d="M64 103C71 104 83 104 90 102L91 120C83 122 71 122 63 120L64 103Z"
        fill="#354038"
        fillOpacity="0.55"
      />
      <path
        d="M73 61L71 84"
        stroke="#27302A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M78 61L77 82"
        stroke="#27302A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Right Arm (Swinging Back) */}
      <path
        d="M89 61C97 71 106 88 111 106L109 124L99 124L98 106C94 93 88 79 83 68L89 61Z"
        fill="#445147"
      />
      {/* Right Hand */}
      <path
        d="M100 124C99.5 128.5 101.2 132.4 103.8 132.6C106.2 132.8 108.2 129.4 108.4 124.2H100Z"
        fill="#D6A98B"
      />

      {/* Neck */}
      <path d="M74 47H86V56C82 58 77 58 74 56V47Z" fill="#D5A88A" />

      {/* Head & Beard */}
      <path
        d="M70 30C70 23 75 20 81 20C87 20 91 25 91 32C91 40 87 48 80 49C74 49 70 43 70 36V30Z"
        fill="#E5BE9F"
      />
      <path
        d="M70 38C70.5 44.5 74.5 49 80 49C84.5 49 87.8 46.2 89.2 42.2C86.5 43.2 82.8 43.5 78.8 42.6C75.2 41.8 72.2 40.2 70 38Z"
        fill="#534237"
        fillOpacity="0.65"
      />

      {/* Glasses */}
      <rect
        x="68.5"
        y="31.5"
        width="7.2"
        height="5.2"
        rx="1.6"
        fill="#18181B"
        fillOpacity="0.16"
        stroke="#18181B"
        strokeWidth="1.5"
      />
      <rect
        x="77.2"
        y="31.5"
        width="7.2"
        height="5.2"
        rx="1.6"
        fill="#18181B"
        fillOpacity="0.16"
        stroke="#18181B"
        strokeWidth="1.5"
      />
      <path d="M75.7 33.8H77.2" stroke="#18181B" strokeWidth="1.4" />
      <path d="M84.4 33.6L90 32.8" stroke="#18181B" strokeWidth="1.3" />

      {/* Terracotta Beanie */}
      <path
        d="M70 28C70.5 18 76.8 11.5 84.5 12C90.2 12.4 93.8 17.2 93.4 24.5C93.2 28.4 92 31.8 90.5 33.5C86.5 30.8 79.2 29.2 70 28Z"
        fill={`url(#${beanieId})`}
      />
      {/* Beanie Folded Cuff */}
      <path
        d="M69.5 27.5C75.5 25.5 84.8 25.5 92.2 28.8C91.8 31.8 90.8 33.5 89.5 34.4C83.2 31.4 75.5 30.8 69.8 31.2L69.5 27.5Z"
        fill="#C64B24"
      />
    </svg>
  );
}

function SnapshotArtwork({
  variant = "obsidian-planes",
}: {
  variant?: PortfolioSnapshotItem["variant"];
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `snap-bg-${uid}`;
  const planeAId = `snap-a-${uid}`;
  const planeBId = `snap-b-${uid}`;
  const rimId = `snap-rim-${uid}`;

  if (variant === "monolith-fold") {
    return (
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#121417" />
            <stop offset="55%" stopColor="#262A30" />
            <stop offset="100%" stopColor="#D7DAE0" />
          </linearGradient>
          <linearGradient id={planeAId} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#090A0C" />
            <stop offset="60%" stopColor="#2E323A" />
            <stop offset="100%" stopColor="#6E7480" />
          </linearGradient>
          <linearGradient id={planeBId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1B1E23" />
            <stop offset="65%" stopColor="#525864" />
            <stop offset="100%" stopColor="#EAECEF" />
          </linearGradient>
        </defs>
        <rect width="1200" height="420" fill={`url(#${bgId})`} />
        <polygon points="0,420 520,0 1200,0 1200,420" fill={`url(#${planeAId})`} />
        <polygon
          points="360,420 960,0 1200,0 1200,420"
          fill={`url(#${planeBId})`}
          fillOpacity="0.88"
        />
        <line
          x1="520"
          y1="0"
          x2="0"
          y2="420"
          stroke="#FFFFFF"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  if (variant === "slate-prism") {
    return (
      <svg
        viewBox="0 0 1200 420"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#181A1E" />
            <stop offset="50%" stopColor="#353A43" />
            <stop offset="100%" stopColor="#CFD3DA" />
          </linearGradient>
          <linearGradient id={planeAId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0D0E11" />
            <stop offset="100%" stopColor="#434954" />
          </linearGradient>
          <linearGradient id={planeBId} x1="100%" y1="0%" x2="20%" y2="100%">
            <stop offset="0%" stopColor="#ECEEF2" />
            <stop offset="45%" stopColor="#656C78" />
            <stop offset="100%" stopColor="#1B1D22" />
          </linearGradient>
        </defs>
        <rect width="1200" height="420" fill={`url(#${bgId})`} />
        <polygon points="0,0 740,0 260,420 0,420" fill={`url(#${planeAId})`} />
        <polygon
          points="740,0 1200,0 1200,420 420,420"
          fill={`url(#${planeBId})`}
        />
        <line
          x1="740"
          y1="0"
          x2="260"
          y2="420"
          stroke="#FFFFFF"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 1200 420"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="h-full w-full"
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="20%" x2="100%" y2="45%">
          <stop offset="0%" stopColor="#26282C" />
          <stop offset="35%" stopColor="#121316" />
          <stop offset="72%" stopColor="#484C54" />
          <stop offset="100%" stopColor="#E1E3E7" />
        </linearGradient>
        <linearGradient id={planeAId} x1="0%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#2E3137" />
          <stop offset="46%" stopColor="#141619" />
          <stop offset="100%" stopColor="#08090B" />
        </linearGradient>
        <linearGradient id={planeBId} x1="12%" y1="95%" x2="96%" y2="12%">
          <stop offset="0%" stopColor="#1D1F23" />
          <stop offset="48%" stopColor="#3B3F47" />
          <stop offset="82%" stopColor="#8A8F99" />
          <stop offset="100%" stopColor="#E5E7EB" />
        </linearGradient>
        <linearGradient id={rimId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <rect width="1200" height="420" fill={`url(#${bgId})`} />
      {/* Upper-left dark architectural facet */}
      <polygon points="0,0 780,0 90,420 0,420" fill={`url(#${planeAId})`} />
      {/* Mid diagonal obsidian fold */}
      <polygon points="110,420 780,0 855,0 320,420" fill="#1C1E22" />
      {/* Lower-right luminous metallic slope */}
      <polygon
        points="320,420 855,0 1200,0 1200,420"
        fill={`url(#${planeBId})`}
      />
      {/* Crisp specular crease lines */}
      <line
        x1="90"
        y1="420"
        x2="780"
        y2="0"
        stroke={`url(#${rimId})`}
        strokeWidth="2"
      />
      <line
        x1="320"
        y1="420"
        x2="855"
        y2="0"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export const DesignerPortfolioHero = React.forwardRef<
  HTMLElement,
  DesignerPortfolioHeroProps
>(function DesignerPortfolioHero(
  {
    name = "Owen Mercer",
    headline = "I design products, brands\n& teams that solve category\ndefining problems.",
    avatarSrc,
    avatarAlt,
    experiences = DEFAULT_EXPERIENCES,
    snapshotsHeading = "Snapshots",
    snapshots = DEFAULT_SNAPSHOTS,
    showSnapshots = true,
    onExperienceSelect,
    className,
  },
  ref
) {
  const reducedMotion = Boolean(useReducedMotion());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeSnapshotIndex, setActiveSnapshotIndex] = useState(0);

  const headlineLines = headline.split("\n");
  const safeSnapshotIndex =
    snapshots.length > 0 ? activeSnapshotIndex % snapshots.length : 0;
  const activeSnapshot = snapshots[safeSnapshotIndex];

  const handleExperienceClick = (item: PortfolioExperienceItem) => {
    setSelectedId((prev) => (prev === item.id ? null : item.id));
    onExperienceSelect?.(item);
  };

  const handlePrevSnapshot = () => {
    if (snapshots.length <= 1) return;
    setActiveSnapshotIndex(
      (prev) => (prev - 1 + snapshots.length) % snapshots.length
    );
  };

  const handleNextSnapshot = () => {
    if (snapshots.length <= 1) return;
    setActiveSnapshotIndex((prev) => (prev + 1) % snapshots.length);
  };

  return (
    <section
      ref={ref}
      aria-label={`${name} portfolio hero`}
      className={cn(
        "relative w-full overflow-hidden rounded-[24px] bg-muted text-foreground dark:bg-background dark:text-foreground",
        className
      )}
    >
      <div className="mx-auto w-full max-w-[1040px] px-5 pt-10 pb-8 sm:px-8 sm:pt-12 sm:pb-10 lg:px-10">
        {/* Top Centered Nameplate */}
        <motion.header
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
          className="flex justify-center"
        >
          <span className="text-[14px] font-semibold tracking-[-0.015em] text-foreground sm:text-[15px]">
            {name}
          </span>
        </motion.header>

        {/* Centered Full-Body Studio Portrait */}
        <motion.div
          initial={
            reducedMotion
              ? { opacity: 1 }
              : { opacity: 0, y: 14, scale: 0.98 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.08, ease: EDITORIAL_EASE }}
          className="mt-6 flex justify-center sm:mt-7"
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={avatarAlt ?? `${name} studio portrait`}
              className="h-[196px] w-auto object-contain select-none sm:h-[212px]"
            />
          ) : (
            <WalkingDesignerIllustration />
          )}
        </motion.div>

        {/* Monumental Geometric Display Headline */}
        <motion.h1
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.16, ease: EDITORIAL_EASE }}
          className="mx-auto mt-6 max-w-[820px] text-center text-[32px] font-light leading-[1.12] tracking-[-0.03em] text-foreground sm:mt-8 sm:text-[48px] md:text-[56px] lg:text-[62px]"
        >
          {headlineLines.map((line, idx) => (
            <span key={idx} className="block">
              {line}
            </span>
          ))}
        </motion.h1>

        {/* 3-Column Experience Card Grid */}
        <div
          role="list"
          aria-label="Career experience"
          className="mt-12 grid grid-cols-1 gap-4 sm:mt-14 md:grid-cols-3"
        >
          {experiences.map((item, idx) => {
            const isSelected = selectedId === item.id;
            return (
              <motion.div
                key={item.id}
                role="listitem"
                initial={
                  reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.24 + idx * 0.07,
                  ease: EDITORIAL_EASE,
                }}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleExperienceClick(item)}
                  className={cn(
                    "group flex h-full w-full flex-col rounded-[14px] border bg-card p-5 text-left text-card-foreground shadow-xs hover:shadow-md dark:bg-card dark:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6",
                    isSelected ? "border-foreground" : "border-border"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <BrandLogoMark
                      logoKey={item.logoKey}
                      company={item.company}
                    />
                    {item.href && (
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100"
                      />
                    )}
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-3 text-[12.5px] text-muted-foreground sm:text-[13px]">
                    <span className="truncate font-normal">{item.role}</span>
                    <span className="shrink-0 tabular-nums">{item.period}</span>
                  </div>

                  <p className="mt-3 text-[13px] leading-[1.52] text-foreground opacity-85 sm:text-[13.5px]">
                    {item.summary}
                  </p>
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Snapshots Showcase Section */}
        {showSnapshots && activeSnapshot && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.42, ease: EDITORIAL_EASE }}
            className="mt-14 sm:mt-16"
          >
            <h2 className="text-[26px] font-light tracking-[-0.025em] text-foreground sm:text-[32px]">
              {snapshotsHeading}
            </h2>

            <div className="group relative mt-5 overflow-hidden rounded-[22px] border border-border bg-card">
              <div className="relative h-[220px] w-full sm:h-[290px] md:h-[330px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSnapshot.id}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                    className="absolute inset-0 h-full w-full"
                  >
                    {activeSnapshot.imageSrc ? (
                      <img
                        src={activeSnapshot.imageSrc}
                        alt={activeSnapshot.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <SnapshotArtwork variant={activeSnapshot.variant} />
                    )}
                  </motion.div>
                </AnimatePresence>

                {snapshots.length > 1 && (
                  <div className="absolute right-4 bottom-4 z-10 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      type="button"
                      aria-label="Previous snapshot"
                      onClick={handlePrevSnapshot}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next snapshot"
                      onClick={handleNextSnapshot}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
});

DesignerPortfolioHero.displayName = "DesignerPortfolioHero";

export { DesignerPortfolioHero as component, DesignerPortfolioHero as Component };
export default DesignerPortfolioHero;