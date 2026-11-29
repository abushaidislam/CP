"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(" ");
}

export interface EditorialLink {
  label: string;
  href: string;
}

export interface CapabilityGroup {
  items: string[];
}

export interface AsciiEditorialShowcaseProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Studio or brand name used in the header, ASCII ramp, giant marquee, and footer */
  brandName?: string;
  /** Copyable domain or ENS handle displayed in the footer pill button */
  ensHandle?: string;
  /** Footer status headline */
  statusLabel?: string;
  /** Ambient "Now Playing" caption in the footer */
  nowPlaying?: string;
  /** Copyright year displayed in the footer right corner */
  copyrightYear?: string;
  /** Three manifesto paragraphs rendered in the upper white rounded sheet */
  manifestoColumns?: [string, string, string];
  /** Four capability groups arranged in a 2x2 Swiss grid */
  capabilityGroups?: [
    CapabilityGroup,
    CapabilityGroup,
    CapabilityGroup,
    CapabilityGroup,
  ];
  /** Stacked social/contact links in the footer */
  links?: EditorialLink[];
  /** Animation speed multiplier for the procedural ASCII terrain wave (0.2 to 3) */
  waveSpeed?: number;
  /** Normalized maximum peak height of the ASCII wave in the hero (0.25 to 0.85) */
  waveHeight?: number;
  /** Optional container height; set to "auto" for full-page scroll or a CSS height for a self-contained scrollable viewport */
  viewportHeight?: string;
}

const DEFAULT_MANIFESTO: [string, string, string] = [
  "BUREAU FOR CREATIVE TECHNOLOGY & COMPUTATIONAL DESIGN SPECIALIZED IN THE DESIGN & DEVELOPMENT OF BOTH SELF INITIATED AND CLIENT PROJECTS. WE ARE INSPIRED BY HOW FORM AND FUNCTION ARE USED TO COMMUNICATE AN IDEA, AND STRIVE FOR A CRISP AND MINIMALIST AESTHETIC THAT ALLOWS OUR PRODUCTS TO STAND THE TEST OF TIME.",
  "WE ARE A DIVERSE COMMUNITY OF TALENT WITH SKILLS RANGING FROM DIGITAL DESIGN TO BRANDING TO WEB DEVELOPMENT AND BEYOND. WE BELIEVE IT TAKES A DIVERSE AND MULTIFACETED PERSPECTIVE TO SUCCEED IN OUR CONNECTED WORLD. WE USE THE LATEST TECHNOLOGIES TO BUILD DIGITAL EXPERIENCES THAT ARE BEAUTIFUL, USABLE, FAST AND SCALABLE AT THEIR CORE.",
  "OUR APPROACH HAS TWO SIMPLE RULES, HEADLESS AND MODULAR. WITH HEADLESS, WE CAN FOCUS ON BUILDING FAST, DEVICE OPTIMIZED VISUAL INTERFACES WITHOUT WORRYING ABOUT THE CURRENT BACKEND STACK. WITH MODULAR, WE CAN FOCUS ON DELIVERING TO OUR CLIENT BACK-END EXPERIENCES THAT ARE TAILOR-MADE, EASY TO USE AND, YOU GUESSED IT, MODULAR.",
];

const DEFAULT_CAPABILITIES: [
  CapabilityGroup,
  CapabilityGroup,
  CapabilityGroup,
  CapabilityGroup,
] = [
  {
    items: [
      "FRONTEND DEVELOPMENT",
      "BACKEND DEVELOPMENT",
      "ECOMMERCE DEVELOPMENT",
      "API DEVELOPMENT",
      "TECHNICAL CONSULTING",
      "PROJECT SCOPING",
      "RFP DEVELOPMENT",
      "DEVICE TESTING",
      "UX DESIGN",
    ],
  },
  {
    items: [
      "BRAND STRATEGY",
      "VISUAL IDENTITY",
      "COPYWRITING",
      "CREATIVE DIRECTION",
      "ADVERTISING",
      "PRINT",
      "SOCIAL MEDIA",
      "PHOTOGRAPHY & FILM",
    ],
  },
  {
    items: [
      "STATIC WEBSITES",
      "HEADLESS WEBSITES",
      "SHOPIFY + API-BASED E-COMMERCE",
      "MARKETING WEBSITES",
      "EDITORIAL WEBSITES",
      "MICROSITES",
      "WEB3 / DAPPS",
      "SANITY / CONTENTFUL / PRISMIC",
      "CUSTOM HEADLESS CMS",
    ],
  },
  {
    items: [
      "DIGITAL DESIGN",
      "MOTION DESIGN",
      "TYPE DESIGN",
      "AUGMENTED REALITY",
      "DIGITAL EXPERIENCES",
      "DATA VISUALIZATIONS",
      "INSTALLATIONS",
      "INTERACTIVE 3D",
    ],
  },
];

const DEFAULT_LINKS: EditorialLink[] = [
  { label: "MAIL", href: "mailto:hello@nuvora.studio" },
  { label: "DISCORD", href: "#discord" },
  { label: "GITHUB", href: "#github" },
  { label: "INSTAGRAM", href: "#instagram" },
  { label: "TWITTER", href: "#twitter" },
];

function formatEditorialDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatEditorialTime(date: Date): string {
  const hours24 = date.getHours();
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const mins = String(date.getMinutes()).padStart(2, "0");
  const secs = String(date.getSeconds()).padStart(2, "0");
  return `${hours12}:${mins}:${secs} ${suffix}`;
}

interface AsciiTerrainCanvasProps {
  brandName: string;
  waveSpeed: number;
  waveHeight: number;
  paused: boolean;
  reducedMotion: boolean;
}

function AsciiTerrainCanvas({
  brandName,
  waveSpeed,
  waveHeight,
  paused,
  reducedMotion,
}: AsciiTerrainCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, active: false });
  const riseRef = useRef(reducedMotion ? 1 : 0.14);

  const ramp = useMemo(() => {
    const cleanBrand = brandName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    const brandLetters = cleanBrand.length > 0 ? cleanBrand : "NUVORA";
    return ` .:-=+*\\/${brandLetters}##`;
  }, [brandName]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      if (!paused && !reducedMotion) {
        time += dt * waveSpeed;
        riseRef.current = Math.min(1, riseRef.current + dt * 0.58);
      } else if (reducedMotion) {
        riseRef.current = 1;
      }

      const parent = canvas.parentElement;
      if (!parent) return;
      const width = parent.clientWidth;
      const height = parent.clientHeight;

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      const cellW = width < 520 ? 6.5 : 7.4;
      const cellH = width < 520 ? 10 : 11;
      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);

      ctx.font = `500 ${cellH - 1}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = "top";

      const easedRise = 1 - Math.pow(1 - riseRef.current, 3);
      const maxAmp = Math.max(0.22, Math.min(0.85, waveHeight)) * easedRise;
      const ptr = pointerRef.current;

      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);

        const ridgePrimary =
          Math.sin(nx * 11.2 + time * 0.72) * 0.28 +
          Math.sin(nx * 23.5 - time * 0.48 + 1.4) * 0.16 +
          Math.cos(nx * 6.4 + time * 0.31) * 0.22 +
          Math.sin(nx * 39.0 + time * 1.15) * 0.07;

        const ridgeSecondary =
          Math.sin(nx * 15.8 - time * 0.62 + 2.7) * 0.18 +
          Math.cos(nx * 31.2 + time * 0.85) * 0.09;

        let pointerBoost = 0;
        if (ptr.active) {
          const dx = nx - ptr.x;
          pointerBoost = Math.exp(-(dx * dx) * 32) * 0.12;
        }

        const normalizedRidge = Math.max(
          0.08,
          Math.min(
            0.98,
            0.56 + ridgePrimary * 0.55 + ridgeSecondary * 0.35 + pointerBoost
          )
        );
        const surfaceRow = rows - Math.floor(rows * maxAmp * normalizedRidge);

        for (let r = Math.max(2, surfaceRow - 5); r < rows; r++) {
          const depth = r - surfaceRow;
          const localTurbulence =
            Math.sin(c * 0.42 + r * 0.27 + time * 1.65) * 0.5 +
            Math.cos(c * 0.19 - r * 0.38 - time * 1.1) * 0.5;

          if (depth < 0) {
            const sparkThreshold = 0.82 + Math.abs(depth) * 0.045;
            if (localTurbulence > sparkThreshold) {
              ctx.fillStyle = "rgba(255,255,255,0.68)";
              ctx.fillText(depth < -2 ? "." : ":", c * cellW, r * cellH);
            }
            continue;
          }

          const depthRatio = Math.min(
            1,
            depth / Math.max(6, (rows - surfaceRow) * 0.92)
          );
          const densityValue = Math.max(
            0,
            Math.min(
              1,
              depthRatio * 0.86 +
                localTurbulence * 0.22 -
                (depth < 3 ? 0.15 : 0)
            )
          );

          if (densityValue < 0.09) continue;

          const charIdx = Math.min(
            ramp.length - 1,
            Math.max(1, Math.floor(densityValue * (ramp.length - 1)))
          );
          const ch = ramp[charIdx];
          if (ch === " ") continue;

          const alpha = 0.45 + densityValue * 0.55;
          ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
          ctx.fillText(ch, c * cellW, r * cellH);
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [ramp, waveSpeed, waveHeight, paused, reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      pointerRef.current = {
        x: (e.clientX - rect.left) / Math.max(1, rect.width),
        y: (e.clientY - rect.top) / Math.max(1, rect.height),
        active: true,
      };
    },
    []
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
      className="block h-full w-full"
    />
  );
}

export const AsciiEditorialShowcase = forwardRef<
  HTMLDivElement,
  AsciiEditorialShowcaseProps
>(function AsciiEditorialShowcase(
  {
    brandName = "NUVORA",
    ensHandle = "NUVORA.ETH",
    statusLabel = "FULL SITE COMING SOON",
    nowPlaying = "SOLARIS DRIFT BY K. VANCE.",
    copyrightYear = "2026",
    manifestoColumns = DEFAULT_MANIFESTO,
    capabilityGroups = DEFAULT_CAPABILITIES,
    links = DEFAULT_LINKS,
    waveSpeed = 1,
    waveHeight = 0.62,
    viewportHeight = "auto",
    className,
    style,
    ...rest
  },
  forwardedRef
) {
  const uid = useId().replace(/:/g, "");
  const prefersReducedMotion = Boolean(useReducedMotion());

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const marqueeSectionRef = useRef<HTMLElement | null>(null);

  const [now, setNow] = useState<Date>(() => new Date());
  const [wavePaused, setWavePaused] = useState(false);
  const [copied, setCopied] = useState(false);

  const isContainedScroll = viewportHeight !== "auto";

  const { scrollYProgress } = useScroll({
    container: isContainedScroll ? scrollContainerRef : undefined,
    target: marqueeSectionRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.35,
  });

  const marqueeX = useTransform(
    smoothProgress,
    [0, 1],
    prefersReducedMotion ? ["0%", "0%"] : ["14%", "-34%"]
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const handleCopyEns = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(ensHandle).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }, [ensHandle]);

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      scrollContainerRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const formattedDate = formatEditorialDate(now);
  const formattedTime = formatEditorialTime(now);
  const displayBrand = brandName.trim() || "NUVORA";

  return (
    <div
      ref={setMergedRef}
      id={`ascii-editorial-${uid}`}
      style={{
        height: isContainedScroll ? viewportHeight : undefined,
        ...style,
      }}
      className={cn(
        "relative w-full bg-black dark:bg-black text-white dark:text-white antialiased selection:bg-white selection:text-black",
        isContainedScroll && "overflow-y-auto overflow-x-hidden scroll-smooth",
        !isContainedScroll && "overflow-x-clip",
        className
      )}
      {...rest}
    >
      {/* SECTION 1: FULL-BLEED BLACK HERO WITH PROCEDURAL ASCII TERRAIN */}
      <section
        aria-label={`${displayBrand} generative ASCII terrain hero`}
        className={cn(
          "relative flex w-full flex-col justify-between bg-black",
          isContainedScroll ? "min-h-full h-full" : "min-h-[82vh]"
        )}
      >
        {/* Top Metadata Header */}
        <header className="relative z-10 flex w-full items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.06em] text-neutral-300">
          <span className="font-medium text-neutral-200">{displayBrand}</span>

          <time
            dateTime={now.toISOString()}
            className="tabular-nums text-neutral-400"
          >
            {formattedDate}{" "}
            <span className="mx-1 text-neutral-600">&middot;</span>{" "}
            {formattedTime}
          </time>

          <button
            type="button"
            onClick={() => setWavePaused((prev) => !prev)}
            aria-pressed={wavePaused}
            aria-label={
              wavePaused
                ? "Resume ASCII terrain animation"
                : "Pause ASCII terrain animation"
            }
            title={wavePaused ? "Resume ASCII wave" : "Pause ASCII wave"}
            className="inline-flex items-center justify-center px-1 py-0.5 text-neutral-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/80"
          >
            <span>[{wavePaused ? " " : "·"}]</span>
          </button>
        </header>

        {/* Live 60fps ASCII Wave Canvas */}
        <div className="relative flex-1 w-full min-h-[320px]">
          <AsciiTerrainCanvas
            brandName={displayBrand}
            waveSpeed={waveSpeed}
            waveHeight={waveHeight}
            paused={wavePaused}
            reducedMotion={prefersReducedMotion}
          />
        </div>
      </section>

      {/* SECTION 2: ROUNDED WHITE EDITORIAL MANIFESTO SHEET */}
      <motion.section
        aria-label="Studio manifesto"
        initial={prefersReducedMotion ? false : { opacity: 0.92, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full rounded-[14px] sm:rounded-[18px] bg-[#FAFAFA] dark:bg-[#F5F5F5] px-4 py-14 sm:px-6 sm:py-20 md:py-24 text-[#1C1C1C]"
      >
        <div className="grid grid-cols-1 gap-7 md:grid-cols-3 md:gap-8 font-mono text-[10px] sm:text-[10.5px] leading-[1.55] tracking-[0.04em] uppercase">
          {manifestoColumns.map((paragraph, idx) => (
            <p key={idx} className="text-[#262626]">
              {paragraph}
            </p>
          ))}
        </div>
      </motion.section>

      {/* SECTION 3: MONUMENTAL BLACK KINETIC WORDMARK BAND */}
      <section
        ref={marqueeSectionRef}
        aria-label={`${displayBrand} kinetic wordmark`}
        className="relative flex w-full items-center overflow-hidden bg-black py-6 sm:py-10 md:py-12"
      >
        <motion.div
          style={{ x: marqueeX }}
          className="flex whitespace-nowrap will-change-transform"
        >
          <span className="font-sans text-[clamp(120px,31vw,340px)] font-normal uppercase leading-[0.82] tracking-[-0.03em] text-white select-none">
            {displayBrand}
          </span>
        </motion.div>
      </section>

      {/* SECTION 4: ROUNDED WHITE CAPABILITIES MATRIX SHEET */}
      <motion.section
        aria-label="Capabilities and services"
        initial={prefersReducedMotion ? false : { opacity: 0.92, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full rounded-[14px] sm:rounded-[18px] bg-[#FAFAFA] dark:bg-[#F5F5F5] px-4 py-8 sm:px-6 sm:py-10 text-[#1A1A1A]"
      >
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 sm:gap-y-12 font-mono text-[10px] sm:text-[10.5px] leading-[1.52] tracking-[0.04em] uppercase">
          {capabilityGroups.map((group, groupIdx) => (
            <ul key={groupIdx} className="space-y-0.5">
              {group.items.map((item) => (
                <li
                  key={item}
                  className="text-[#262626] transition-colors duration-150 hover:text-black"
                >
                  {item}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </motion.section>

      {/* SECTION 5: ROUNDED WHITE FOOTER SHEET (WITH BLACK CORNER-NOTCH SEAM) */}
      <footer
        aria-label="Studio status and links"
        className="relative z-10 mt-[1px] w-full rounded-[14px] sm:rounded-[18px] bg-[#FAFAFA] dark:bg-[#F5F5F5] px-4 pt-5 pb-16 sm:px-6 sm:pt-6 sm:pb-24 text-[#1A1A1A]"
      >
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 font-mono text-[10px] sm:text-[10.5px] leading-[1.52] tracking-[0.04em] uppercase">
          {/* Left Column: Identity, Live Clock & Now Playing */}
          <div className="flex flex-col justify-between space-y-5">
            <div>
              <div className="font-medium text-[#141414]">{displayBrand}</div>
              <div className="tabular-nums text-[#333333]">{formattedDate}</div>
              <div className="tabular-nums text-[#333333]">{formattedTime}</div>
            </div>

            <p className="max-w-[260px] text-[#333333]">
              NOW PLAYING: {nowPlaying}
            </p>
          </div>

          {/* Right Column: Status, Links, ENS Pill & Micro-Glyph Mark */}
          <div className="flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-4">
                <div className="text-[#141414]">{statusLabel}</div>

                <nav aria-label="Studio social links">
                  <ul className="space-y-0.5">
                    {links.map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          className="inline-block text-[#262626] transition-opacity duration-150 hover:underline hover:opacity-70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleCopyEns}
                    aria-label={`Copy ${ensHandle} to clipboard`}
                    className="inline-flex items-center justify-center rounded-full border border-[#222222] px-3.5 py-1 text-[10px] tracking-[0.06em] text-[#141414] transition-colors duration-150 hover:bg-[#141414] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-1"
                  >
                    {copied ? "COPIED" : ensHandle}
                  </button>
                </div>
              </div>

              {/* Micro-Glyph & Year Stamp */}
              <div
                aria-label={`Copyright ${copyrightYear}`}
                className="flex shrink-0 items-center gap-1.5 text-[10px] text-[#222222] select-none"
              >
                <span aria-hidden="true" className="tracking-[0.02em]">
                  &#9679;&#9678;&#9673;*
                </span>
                <span className="tabular-nums">{copyrightYear}</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
});

AsciiEditorialShowcase.displayName = "AsciiEditorialShowcase";

export { AsciiEditorialShowcase as component, AsciiEditorialShowcase as Component };
export default AsciiEditorialShowcase;