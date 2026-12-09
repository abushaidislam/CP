"use client";

import React, { useCallback, useId, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AppWindow,
  Check,
  CircleDollarSign,
  Code2,
  Copy,
  FileText,
  GraduationCap,
  MessageSquare,
  PlayCircle,
  Send,
  TrendingUp,
  UserCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface AppTemplateItem {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface AppEcosystemBentoProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Brand name displayed across copy and SDK code snippet */
  brandName?: string;
  /** Primary accent color (hex or CSS color) for eyebrows, syntax, pulses, and cursor */
  accentColor?: string;
  /** Toggle animated data-stream pulses between the SDK chip and code preview */
  animateDataPulses?: boolean;
  /** Enable hover/click interaction on template tiles and the developer-connect stage */
  interactivePreview?: boolean;
  /** Optional custom list of 7 app template tiles */
  templates?: AppTemplateItem[];
  /** Callback when "View all apps" CTA is clicked */
  onViewAppsClick?: () => void;
  /** Callback when "Read the docs" CTA is clicked */
  onReadDocsClick?: () => void;
  /** Callback when "Schedule a call" CTA is clicked */
  onScheduleCallClick?: () => void;
  /** Callback when an individual template tile is clicked */
  onTemplateSelect?: (templateId: string) => void;
}

const DEFAULT_TEMPLATES: AppTemplateItem[] = [
  {
    id: "web-app",
    title: "Web app",
    description: "Sell access to your web app via OAuth.",
    icon: AppWindow,
  },
  {
    id: "community",
    title: "Community",
    description: "Sell access to an exclusive member server.",
    icon: MessageSquare,
  },
  {
    id: "channels",
    title: "Channels",
    description: "Sell access to a private broadcast channel.",
    icon: Send,
  },
  {
    id: "charting",
    title: "Charting",
    description: "Sell access to your trading indicators.",
    icon: TrendingUp,
  },
  {
    id: "course",
    title: "Course",
    description: "Sell access to an online course or program.",
    icon: GraduationCap,
  },
  {
    id: "files",
    title: "Files",
    description: "Sell access to exclusive digital files.",
    icon: FileText,
  },
  {
    id: "software-app",
    title: "Software app",
    description: "Sell access to software via license key.",
    icon: PlayCircle,
  },
];

function BrandMark({
  className,
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3.5 5.2L9.4 18.8H13.4L17.4 9.8L21.4 18.8H25.4L29.5 5.2H25.1L22.9 13.1L19.2 5.2H15.6L11.9 13.1L8.4 5.2H3.5Z"
        fill={color}
      />
    </svg>
  );
}

function UserAvatarSvg({ uid }: { uid: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="h-full w-full"
    >
      <defs>
        <linearGradient
          id={`${uid}-avatar-bg`}
          x1="0"
          y1="0"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="18" fill={`url(#${uid}-avatar-bg)`} />
      <circle cx="18" cy="13.5" r="5.5" fill="#1e293b" />
      <path
        d="M7.5 31.5C8.8 25.2 12.9 22 18 22C23.1 22 27.2 25.2 28.5 31.5"
        fill="#1e293b"
      />
      <path
        d="M12.5 13C12.5 9.5 14.9 7.2 18 7.2C21.1 7.2 23.5 9.5 23.5 13C23.5 11.4 21.8 10.2 18 10.2C14.2 10.2 12.5 11.4 12.5 13Z"
        fill="#0f172a"
      />
    </svg>
  );
}

function CursorArrowSvg({ color }: { color: string }) {
  return (
    <svg
      viewBox="0 0 18 20"
      fill="none"
      aria-hidden="true"
      className="h-4 w-4 drop-shadow-sm"
    >
      <path
        d="M2.2 1.8L15.6 10.4L9.2 11.7L6.3 17.6L2.2 1.8Z"
        fill={color}
        stroke={color}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const AppEcosystemBento = React.forwardRef<HTMLElement, AppEcosystemBentoProps>(
  (
    {
      brandName = "Nuvora",
      accentColor = "#f04e32",
      animateDataPulses = true,
      interactivePreview = true,
      templates = DEFAULT_TEMPLATES,
      onViewAppsClick,
      onReadDocsClick,
      onScheduleCallClick,
      onTemplateSelect,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();

    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
      null
    );
    const [isDevHovered, setIsDevHovered] = useState(false);
    const [isDevPinned, setIsDevPinned] = useState(false);
    const [copiedCode, setCopiedCode] = useState(false);

    const safeBrand = brandName.trim() || "Nuvora";
    const sdkClass = useMemo(() => {
      const cleaned = safeBrand.replace(/[^a-zA-Z0-9]/g, "");
      const pascal = cleaned
        ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
        : "Nuvora";
      return `${pascal}App`;
    }, [safeBrand]);

    const sdkPkg = useMemo(() => {
      const slug = safeBrand
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      return `@${slug || "nuvora"}-apps/sdk`;
    }, [safeBrand]);

    const codeSnippet = useMemo(
      () =>
        `import { ${sdkClass} } from '${sdkPkg}';\n\nconst result = await ${sdkClass}\n  .inAppPurchase({\n    line_item_id: 'li_XXX',\n  });\n\nif (result.status === 'ok') {\n  submitReceipt(result.data.receipt_id);\n}`,
      [sdkClass, sdkPkg]
    );

    const handleCopyCode = useCallback(() => {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(codeSnippet).catch(() => {});
      }
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }, [codeSnippet]);

    const isDevActive = interactivePreview && (isDevHovered || isDevPinned);
    const shouldPulse = animateDataPulses && !prefersReducedMotion;

    const row1 = templates.slice(0, 2);
    const row2 = templates.slice(2, 5);
    const row3 = templates.slice(5, 7);

    const renderTemplateTile = (item: AppTemplateItem) => {
      const Icon = item.icon;
      const isSelected = selectedTemplateId === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => {
            if (!interactivePreview) return;
            setSelectedTemplateId((prev) =>
              prev === item.id ? null : item.id
            );
            onTemplateSelect?.(item.id);
          }}
          aria-pressed={isSelected}
          className={cn(
            "group relative flex w-[188px] shrink-0 flex-col rounded-xl border bg-muted p-4 text-left sm:w-[202px] dark:bg-muted",
            "transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            interactivePreview &&
              "cursor-pointer hover:-translate-y-0.5 hover:bg-accent dark:hover:bg-accent",
            isSelected ? "border-foreground shadow-sm" : "border-border"
          )}
        >
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 shrink-0 text-foreground dark:text-foreground" />
            <span className="truncate text-sm font-semibold tracking-tight text-foreground dark:text-foreground">
              {item.title}
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground dark:text-muted-foreground">
            {item.description}
          </p>
        </button>
      );
    };

    return (
      <section
        ref={ref}
        aria-label={`${safeBrand} App Ecosystem`}
        className={cn(
          "mx-auto w-full max-w-6xl font-sans antialiased text-foreground dark:text-foreground",
          className
        )}
        {...rest}
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* CARD 1: TOP FULL-WIDTH TEMPLATE SHOWCASE */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:bg-card dark:shadow-none lg:col-span-12">
            <div className="grid grid-cols-1 items-center lg:grid-cols-12">
              {/* Left Copy Column */}
              <div className="relative z-10 flex flex-col items-start p-7 sm:p-10 lg:col-span-5">
                <div
                  className="inline-flex items-center gap-2 text-xs font-medium tracking-tight"
                  style={{ color: accentColor }}
                >
                  <CircleDollarSign className="h-4 w-4 shrink-0" />
                  <span>Make money</span>
                </div>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-[30px] sm:leading-[1.15]">
                  Sell {safeBrand} App Templates
                </h2>
                <p className="mt-3 max-w-[310px] text-sm leading-relaxed text-muted-foreground">
                  {safeBrand} App Templates are pre-built products you can sell
                  access to in minutes.
                </p>
                <button
                  type="button"
                  onClick={onViewAppsClick}
                  className="mt-6 inline-flex items-center justify-center rounded-lg border border-border bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground shadow-sm transition-transform duration-150 hover:bg-accent active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  View all apps
                </button>
              </div>

              {/* Right Staggered Mini-Card Matrix */}
              <div className="relative overflow-hidden py-6 pl-6 pr-0 lg:col-span-7 lg:py-7 lg:pl-2">
                {/* Soft right-edge fade for cropped ghost tiles */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-card to-transparent"
                />

                {/* Subtle top ghost row */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none -mt-12 mb-3 flex gap-3 pl-10 opacity-35 sm:pl-20"
                >
                  <div className="h-12 w-[188px] shrink-0 rounded-xl border border-border bg-muted sm:w-[202px]" />
                  <div className="h-12 w-[188px] shrink-0 rounded-xl border border-border bg-muted sm:w-[202px]" />
                  <div className="h-12 w-[188px] shrink-0 rounded-xl border border-border bg-muted sm:w-[202px]" />
                </div>

                {/* Row 1: offset right */}
                <div className="flex gap-3 pl-10 sm:pl-20">
                  {row1.map(renderTemplateTile)}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none w-[188px] shrink-0 rounded-xl border border-border bg-muted opacity-35 sm:w-[202px]"
                  />
                </div>

                {/* Row 2: shifted left */}
                <div className="mt-3 flex gap-3 pl-0 sm:pl-3">
                  {row2.map(renderTemplateTile)}
                </div>

                {/* Row 3: offset right */}
                <div className="mt-3 flex gap-3 pl-10 sm:pl-20">
                  {row3.map(renderTemplateTile)}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none w-[188px] shrink-0 rounded-xl border border-border bg-muted opacity-35 sm:w-[202px]"
                  />
                </div>

                {/* Subtle bottom ghost row */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none -mb-12 mt-3 flex gap-3 pl-10 opacity-35 sm:pl-20"
                >
                  <div className="h-12 w-[188px] shrink-0 rounded-xl border border-border bg-muted sm:w-[202px]" />
                  <div className="h-12 w-[188px] shrink-0 rounded-xl border border-border bg-muted sm:w-[202px]" />
                </div>
              </div>
            </div>
          </div>

          {/* CARD 2: BOTTOM-LEFT API / SDK CARD */}
          <div className="relative flex min-h-[430px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:bg-card dark:shadow-none lg:col-span-5">
            <div className="relative z-10 flex flex-col items-start p-7 pb-4 sm:p-9 sm:pb-4">
              <div
                className="inline-flex items-center gap-2 text-xs font-medium tracking-tight"
                style={{ color: accentColor }}
              >
                <Code2 className="h-4 w-4 shrink-0" />
                <span>Easy-to-use API</span>
              </div>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-[1.15]">
                Build apps yourself
              </h3>
              <p className="mt-3 max-w-[340px] text-sm leading-relaxed text-muted-foreground">
                Integrate {safeBrand}&apos;s payment, membership, and
                fulfillment features into your software with just a few lines of
                code.
              </p>
              <button
                type="button"
                onClick={onReadDocsClick}
                className="mt-6 inline-flex items-center justify-center rounded-lg border border-border bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground shadow-sm transition-transform duration-150 hover:bg-accent active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Read the docs
              </button>
            </div>

            {/* Bottom SDK Chip + Data Pulse + Code Editor Stage */}
            <div className="relative mt-4 h-[215px] w-full overflow-hidden">
              {/* Subtle Blueprint Grid behind SDK Chip */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-1/2 text-foreground"
              >
                <defs>
                  <pattern
                    id={`${uid}-sdk-grid`}
                    width="24"
                    height="24"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 24 0 L 0 0 0 24"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.06"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect
                  width="100%"
                  height="100%"
                  fill={`url(#${uid}-sdk-grid)`}
                />
              </svg>

              {/* Machined SDK Chip */}
              <div className="absolute left-6 top-1/2 z-10 -translate-y-1/2 sm:left-8">
                <div className="relative flex h-[88px] w-[88px] items-center justify-center overflow-hidden rounded-xl border border-border bg-secondary shadow-md dark:bg-secondary">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-20"
                    style={{
                      background:
                        "linear-gradient(135deg, transparent 25%, currentColor 50%, transparent 75%)",
                    }}
                  />
                  <BrandMark className="h-7 w-9 text-foreground opacity-75" />
                  <span className="absolute bottom-1.5 left-2 font-mono text-[9px] font-medium tracking-wider text-muted-foreground">
                    SDK
                  </span>
                  <span className="absolute bottom-1.5 right-2 font-mono text-[8px] tabular-nums text-muted-foreground opacity-55">
                    0114453
                  </span>
                </div>
              </div>

              {/* Animated Horizontal Data Pulses between SDK Chip and Code Panel */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[112px] top-1/2 z-10 flex h-16 w-[68px] -translate-y-1/2 flex-col justify-between py-2 sm:left-[120px]"
              >
                {[
                  { delay: 0, width: 22, duration: 1.9 },
                  { delay: 0.7, width: 16, duration: 2.2 },
                  { delay: 1.3, width: 26, duration: 1.7 },
                ].map((beam, idx) => (
                  <div
                    key={idx}
                    className="relative h-[2px] w-full overflow-hidden rounded-full bg-border opacity-70"
                  >
                    <motion.span
                      className="absolute top-0 h-full rounded-full"
                      style={{
                        width: beam.width,
                        backgroundColor: accentColor,
                        boxShadow: `0 0 8px ${accentColor}`,
                      }}
                      initial={{ x: -beam.width, opacity: 0.85 }}
                      animate={
                        shouldPulse
                          ? { x: [-beam.width, 72], opacity: [0, 1, 1, 0] }
                          : { x: 18, opacity: 0.85 }
                      }
                      transition={
                        shouldPulse
                          ? {
                              duration: beam.duration,
                              repeat: Infinity,
                              delay: beam.delay,
                              ease: "easeInOut",
                            }
                          : { duration: 0 }
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Cropped Code Editor Panel */}
              <div className="absolute bottom-0 right-0 z-20 h-[202px] w-[62%] rounded-tl-2xl border-l border-t border-border bg-muted p-4 shadow-sm dark:bg-muted sm:w-[60%] sm:p-5">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label={copiedCode ? "Code copied" : "Copy SDK snippet"}
                  className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-foreground" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <pre className="overflow-hidden font-mono text-[11px] leading-[1.65] text-muted-foreground sm:text-[12px]">
                  <code>
                    <span className="text-muted-foreground">import</span>
                    {" { "}
                    <span style={{ color: accentColor }}>{sdkClass}</span>
                    {" } "}
                    <span className="text-muted-foreground">from</span>{" "}
                    <span className="text-foreground">&apos;{sdkPkg}&apos;</span>
                    {"\n\n"}
                    <span className="text-muted-foreground">const</span>{" "}
                    <span className="text-foreground">result</span> ={" "}
                    <span className="text-muted-foreground">await</span>{" "}
                    <span style={{ color: accentColor }}>{sdkClass}</span>
                    {"\n  ."}
                    <span className="text-foreground">inAppPurchase</span>
                    {"({\n    line_item_id: "}
                    <span className="text-foreground">&apos;li_XXX&apos;</span>
                    {",\n  });\n\n"}
                    <span className="text-muted-foreground">if</span>
                    {" (result.status === "}
                    <span className="text-foreground">&apos;ok&apos;</span>
                    {") {\n  "}
                    <span style={{ color: accentColor }}>submitReceipt</span>
                    {"(result.data.receipt_id)\n}"}
                  </code>
                </pre>
              </div>
            </div>
          </div>

          {/* CARD 3: BOTTOM-RIGHT CUSTOM DEVELOPER SERVICE CARD */}
          <div
            onMouseEnter={() => {
              if (interactivePreview) setIsDevHovered(true);
            }}
            onMouseLeave={() => {
              if (interactivePreview) setIsDevHovered(false);
            }}
            className="relative flex min-h-[430px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:bg-card dark:shadow-none lg:col-span-7"
          >
            {/* Interactive Animated Stage */}
            <div className="relative flex flex-col items-center px-6 pt-8 sm:px-10 sm:pt-9">
              {/* Chat Bubble Swap Container */}
              <div className="relative h-[48px] w-full max-w-[440px]">
                {/* Bubble 1: User Request (visible at rest, slides up & fades on hover) */}
                <motion.div
                  className="absolute inset-x-0 top-0 flex items-center justify-center gap-2.5"
                  animate={
                    prefersReducedMotion
                      ? { opacity: isDevActive ? 0 : 1, y: 0 }
                      : {
                          y: isDevActive ? -28 : 0,
                          opacity: isDevActive ? 0 : 1,
                          scale: isDevActive ? 0.96 : 1,
                        }
                  }
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 30,
                  }}
                >
                  <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-border bg-secondary shadow-sm">
                    <UserAvatarSvg uid={uid} />
                  </div>
                  <div className="max-w-[360px] truncate rounded-xl border border-border bg-muted px-3.5 py-2 text-xs text-foreground shadow-sm">
                    I can&apos;t find an app template that works for my dog
                    walking business
                  </div>
                </motion.div>

                {/* Bubble 2: Brand Developer Reply (peeks behind canvas at rest, springs up on hover) */}
                <motion.div
                  className="absolute inset-x-0 top-0 flex items-center justify-center gap-2.5"
                  style={{ zIndex: isDevActive ? 20 : 1 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: isDevActive ? 1 : 0, y: 0 }
                      : {
                          y: isDevActive ? 0 : 50,
                          opacity: isDevActive ? 1 : 0.9,
                          scale: isDevActive ? 1 : 0.94,
                        }
                  }
                  transition={{
                    type: "spring",
                    stiffness: 280,
                    damping: 28,
                  }}
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm"
                    style={{ backgroundColor: accentColor }}
                  >
                    <BrandMark className="h-3.5 w-4" color="#ffffff" />
                  </div>
                  <div className="max-w-[360px] truncate rounded-xl border border-border bg-muted px-3.5 py-2 text-xs text-foreground shadow-sm">
                    We can help! Let us connect you with a developer...
                  </div>
                </motion.div>
              </div>

              {/* Frosted Workspace Canvas + Medallion + Gliding Developer Cursor */}
              <button
                type="button"
                onClick={() => {
                  if (interactivePreview) setIsDevPinned((prev) => !prev);
                }}
                aria-pressed={isDevActive}
                aria-label="Toggle developer collaboration preview"
                className="relative z-10 mt-5 h-[138px] w-full max-w-[440px] rounded-t-2xl border-x border-t border-border bg-secondary text-left dark:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {/* Bottom fade into card surface */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-card to-transparent"
                />

                {/* Center Brand Medallion (static positioning wrapper) */}
                <div className="pointer-events-none absolute -top-6 left-1/2 z-20 -translate-x-1/2">
                  <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-border bg-card shadow-lg dark:bg-card">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-15"
                      style={{
                        background:
                          "linear-gradient(135deg, transparent 20%, currentColor 50%, transparent 80%)",
                      }}
                    />
                    <BrandMark className="h-4 w-5 text-foreground opacity-65" />
                  </div>
                </div>

                {/* Inner Coordinate Frame for GPU-Composited Cursor Glide */}
                <div className="relative mx-auto h-full w-[280px] sm:w-[360px]">
                  <div className="absolute left-3 top-[52%]">
                    <motion.div
                      className="flex flex-col items-center"
                      animate={
                        prefersReducedMotion
                          ? { x: isDevActive ? 155 : 0, y: isDevActive ? -28 : 0 }
                          : {
                              x: isDevActive ? 165 : 0,
                              y: isDevActive ? -30 : 0,
                            }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              type: "spring",
                              stiffness: 170,
                              damping: 24,
                              mass: 0.9,
                            }
                      }
                    >
                      <div className="mb-1">
                        <CursorArrowSvg color={accentColor} />
                      </div>
                      <span
                        className="whitespace-nowrap rounded-full px-3.5 py-1 text-xs font-medium text-white"
                        style={{
                          backgroundColor: accentColor,
                          boxShadow: `0 6px 22px -2px ${accentColor}`,
                        }}
                      >
                        Your developer
                      </span>
                    </motion.div>
                  </div>
                </div>
              </button>
            </div>

            {/* Bottom Copy Block */}
            <div className="relative z-20 flex flex-col items-start p-7 pt-2 sm:p-9 sm:pt-2">
              <div
                className="inline-flex items-center gap-2 text-xs font-medium tracking-tight"
                style={{ color: accentColor }}
              >
                <UserCircle2 className="h-4 w-4 shrink-0" />
                <span>Developers at your service</span>
              </div>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-[1.15]">
                Get your app idea built for free
              </h3>
              <p className="mt-3 max-w-[440px] text-sm leading-relaxed text-muted-foreground">
                Have an idea for an App Template on {safeBrand}? Reach out to us
                below, and we may build you the App Template for free!
              </p>
              <button
                type="button"
                onClick={onScheduleCallClick}
                className="mt-6 inline-flex items-center justify-center rounded-lg border border-border bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground shadow-sm transition-transform duration-150 hover:bg-accent active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Schedule a call
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }
);

AppEcosystemBento.displayName = "AppEcosystemBento";

export {
  AppEcosystemBento,
  AppEcosystemBento as component,
  AppEcosystemBento as Component,
};
export default AppEcosystemBento;