"use client";

import * as React from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PhotoStackItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  title?: string;
  subtitle?: string;
  description?: string;
  meta?: string;
}

export type PhotoStackScrollMode = "sticky" | "in-view" | "off";

export interface PhotoStackGalleryProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  items?: PhotoStackItem[];
  title?: string;
  subtitle?: string;
  description?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  activeIndex?: number;
  defaultActiveIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  transitionDuration?: number;
  showCounter?: boolean;
  scrollMode?: PhotoStackScrollMode;
  scrollTrackHeightVh?: number;
}

export const DEFAULT_PHOTO_STACK_ITEMS: PhotoStackItem[] = [
  {
    id: "trail-runner",
    src: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=85",
    alt: "Sculpted athletic runner sneaker photographed in warm studio light",
    title: "Trail Runner",
    subtitle: "Footwear / Studio Series / 2026",
    description:
      "Sculpted dual-density midsole engineered for technical ridge terrain, photographed under warm directional studio light.",
    caption: "Crimson Knit Edition",
    meta: "284g · Carbon Plate · Grip Lug",
  },
  {
    id: "court-racket",
    src: "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=1200&q=85",
    alt: "Tennis racket and ball photographed against a neutral studio backdrop",
    title: "Court Racket",
    subtitle: "Racquet Lab / Tour Spec / 2026",
    description:
      "Braided graphite frame balanced for crisp baseline control, paired with high-visibility tour felt against a clean backdrop.",
    caption: "Pro 98 Stringbed",
    meta: "305g · 16×19 Pattern · 98 sq in",
  },
  {
    id: "shield-optics",
    src: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=85",
    alt: "Dark performance sunglasses framed in directional warm lighting",
    title: "Shield Optics",
    subtitle: "Eyewear / Alpine Light / 2026",
    description:
      "Wrap-around polarized lens geometry designed to cut high-altitude glare while keeping peripheral vision completely open.",
    caption: "Obsidian Polarized Tint",
    meta: "26g · UV400 · Hydrophobic Coat",
  },
  {
    id: "pitch-cleat",
    src: "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&w=1200&q=85",
    alt: "Minimalist studio footwear suspended against clean architectural light",
    title: "Pitch Cleat",
    subtitle: "Match Kit / Traction / 2026",
    description:
      "Featherweight knit upper locked onto a responsive traction plate for explosive cuts on wet and firm natural turf.",
    caption: "Velocity Knit Collar",
    meta: "198g · Pebax Sole · Firm Ground",
  },
  {
    id: "studio-basketball",
    src: "https://images.unsplash.com/photo-1519861531473-9200262188bf?auto=format&fit=crop&w=1200&q=85",
    alt: "Textured leather basketball balanced under soft studio shadow",
    title: "Court Sphere",
    subtitle: "Hardcourt / Heritage / 2026",
    description:
      "Deep-channel full-grain composite leather engineered for consistent bounce and tactile grip across indoor and street courts.",
    caption: "Heritage Grain Leather",
    meta: "Size 7 · Deep Channel · Pro Grip",
  },
  {
    id: "alpine-boot",
    src: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?auto=format&fit=crop&w=1200&q=85",
    alt: "Technical alpine winter gear photographed in crisp monochrome contrast",
    title: "Alpine Shell",
    subtitle: "Summit Series / Cold Weather / 2026",
    description:
      "Three-layer weatherproof alpine armor built for sub-zero ridgelines, captured in crisp high-contrast monochrome lighting.",
    caption: "High Altitude System",
    meta: "3L Membrane · Sealed Seams · -20°C",
  },
];

function formatIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function clampDuration(duration: number): number {
  if (!Number.isFinite(duration)) return 0.65;
  return Math.min(1.4, Math.max(0.25, duration));
}

export const PhotoStackGallery = React.forwardRef<
  HTMLDivElement,
  PhotoStackGalleryProps
>(function PhotoStackGallery(
  {
    items = DEFAULT_PHOTO_STACK_ITEMS,
    title = "Field Kit",
    subtitle = "KOVA / Product photography / 2026",
    description = "Six frames from one afternoon in the studio. Every piece shot on the same light, so the range reads as one family.",
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    activeIndex: controlledActiveIndex,
    defaultActiveIndex = 0,
    onActiveIndexChange,
    transitionDuration = 0.65,
    showCounter = true,
    scrollMode = "sticky",
    scrollTrackHeightVh,
    className,
    ...props
  },
  ref
) {
  const rawId = React.useId();
  const uid = React.useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ""), [rawId]);
  const prefersReducedMotion = useReducedMotion();

  const scrollTrackRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const lastScrollStepRef = React.useRef<number | null>(null);
  const prevIndexRef = React.useRef<number>(defaultActiveIndex);

  const safeItems = items.length > 0 ? items : DEFAULT_PHOTO_STACK_ITEMS;
  const itemCount = safeItems.length;

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;

  const clampIndex = React.useCallback(
    (idx: number) => {
      if (itemCount === 0) return 0;
      return ((idx % itemCount) + itemCount) % itemCount;
    },
    [itemCount]
  );

  const [uncontrolledActiveIndex, setUncontrolledActiveIndex] = React.useState(
    () => clampIndex(defaultActiveIndex)
  );
  const currentActiveIndex = clampIndex(
    controlledActiveIndex !== undefined
      ? controlledActiveIndex
      : uncontrolledActiveIndex
  );

  const [direction, setDirection] = React.useState<1 | -1>(1);

  const [railOrder, setRailOrder] = React.useState<string[]>(() => {
    const activeId = safeItems[clampIndex(defaultActiveIndex)]?.id;
    return safeItems.filter((item) => item.id !== activeId).map((item) => item.id);
  });

  const [recentlyDemotedId, setRecentlyDemotedId] = React.useState<string | null>(
    null
  );
  const [isStackHovered, setIsStackHovered] = React.useState(false);

  const activeItem = safeItems[currentActiveIndex] ?? safeItems[0];

  React.useEffect(() => {
    const validIds = new Set(safeItems.map((item) => item.id));
    setRailOrder((prev) => {
      const filtered = prev.filter(
        (id) => validIds.has(id) && id !== activeItem.id
      );
      const missing = safeItems
        .map((item) => item.id)
        .filter((id) => id !== activeItem.id && !filtered.includes(id));
      return [...filtered, ...missing];
    });
  }, [safeItems, activeItem.id]);

  const setOpenState = React.useCallback(
    (next: boolean) => {
      if (controlledOpen === undefined) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [controlledOpen, onOpenChange]
  );

  const selectItemById = React.useCallback(
    (targetId: string) => {
      const nextIdx = safeItems.findIndex((item) => item.id === targetId);
      if (nextIdx === -1 || targetId === activeItem.id) return;

      const prevIdx = prevIndexRef.current;
      setDirection(nextIdx >= prevIdx ? 1 : -1);
      prevIndexRef.current = nextIdx;

      const prevActiveId = activeItem.id;
      setRecentlyDemotedId(prevActiveId);

      setRailOrder((prev) =>
        prev.map((id) => (id === targetId ? prevActiveId : id))
      );

      if (controlledActiveIndex === undefined) {
        setUncontrolledActiveIndex(nextIdx);
      }
      onActiveIndexChange?.(nextIdx);
    },
    [safeItems, activeItem.id, controlledActiveIndex, onActiveIndexChange]
  );

  const stepActive = React.useCallback(
    (delta: number) => {
      const nextIdx = clampIndex(currentActiveIndex + delta);
      const nextItem = safeItems[nextIdx];
      if (nextItem) {
        selectItemById(nextItem.id);
      }
    },
    [clampIndex, currentActiveIndex, safeItems, selectItemById]
  );

  // Sticky scroll-driven choreography
  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ["start start", "end end"],
  });

  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    mass: 0.4,
  });

  const stackLiftY = useTransform(smoothScrollProgress, [0, 0.08], [0, -18]);
  const stackLiftScale = useTransform(smoothScrollProgress, [0, 0.08], [1, 1.04]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (scrollMode !== "sticky" || itemCount === 0) return;

    const openThreshold = 0.07;
    if (latest < openThreshold) {
      if (lastScrollStepRef.current !== -1) {
        lastScrollStepRef.current = -1;
        setOpenState(false);
      }
      return;
    }

    const normalized = Math.min(
      0.9999,
      (latest - openThreshold) / (1 - openThreshold)
    );
    const targetIdx = Math.floor(normalized * itemCount);

    if (lastScrollStepRef.current !== targetIdx) {
      lastScrollStepRef.current = targetIdx;
      setOpenState(true);
      const targetItem = safeItems[targetIdx];
      if (targetItem) {
        selectItemById(targetItem.id);
      }
    }
  });

  const isInView = useInView(stageRef, { amount: 0.45, once: false });

  React.useEffect(() => {
    if (scrollMode !== "in-view") return;
    setOpenState(isInView);
  }, [scrollMode, isInView, setOpenState]);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setOpenState(false);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        stepActive(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        stepActive(-1);
      }
    },
    [isOpen, setOpenState, stepActive]
  );

  const safeDuration = clampDuration(transitionDuration);

  const layoutTransition = React.useMemo(() => {
    if (prefersReducedMotion) {
      return { duration: 0.01 };
    }
    const speedFactor = 0.65 / safeDuration;
    return {
      type: "spring" as const,
      stiffness: Math.round(210 * speedFactor),
      damping: Math.round(28 * Math.sqrt(speedFactor)),
      mass: 0.9,
    };
  }, [prefersReducedMotion, safeDuration]);

  // Direction-aware staggered variants for per-photo editorial data transitions
  const copyContainerVariants = React.useMemo(
    () => ({
      initial: {},
      animate: {
        transition: {
          staggerChildren: prefersReducedMotion ? 0 : 0.045,
          delayChildren: prefersReducedMotion ? 0 : 0.02,
        },
      },
      exit: {
        transition: {
          staggerChildren: 0,
        },
      },
    }),
    [prefersReducedMotion]
  );

  const copyItemVariants = React.useMemo(
    () => ({
      initial: (dir: number) =>
        prefersReducedMotion
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: dir * 20, filter: "blur(4px)" },
      animate: {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        transition: {
          duration: prefersReducedMotion ? 0.01 : 0.34,
          ease: [0.22, 1, 0.36, 1] as const,
        },
      },
      exit: (dir: number) =>
        prefersReducedMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              y: -dir * 14,
              filter: "blur(3px)",
              transition: {
                duration: 0.18,
                ease: [0.4, 0, 1, 1] as const,
              },
            },
    }),
    [prefersReducedMotion]
  );

  const itemMap = React.useMemo(() => {
    const map = new Map<string, PhotoStackItem>();
    for (const item of safeItems) {
      map.set(item.id, item);
    }
    return map;
  }, [safeItems]);

  const railItems = React.useMemo(
    () =>
      railOrder
        .map((id) => itemMap.get(id))
        .filter((item): item is PhotoStackItem => Boolean(item)),
    [railOrder, itemMap]
  );

  const stackItems = React.useMemo(
    () => [activeItem, ...railItems],
    [activeItem, railItems]
  );

  const resolvedTrackHeight =
    typeof scrollTrackHeightVh === "number" && Number.isFinite(scrollTrackHeightVh)
      ? Math.max(180, Math.min(600, scrollTrackHeightVh))
      : Math.max(280, (itemCount + 1) * 50);

  const activeTitle = activeItem.title ?? title;
  const activeSubtitle = activeItem.subtitle ?? subtitle;
  const activeDescription = activeItem.description ?? description;

  const galleryStage = (
    <div
      ref={stageRef}
      role="region"
      aria-label={`${title} photo stack gallery`}
      tabIndex={isOpen ? 0 : -1}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full h-screen min-h-[600px] bg-muted dark:bg-background text-foreground overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        scrollMode !== "sticky" && className
      )}
    >
      <LayoutGroup id={`${uid}-gallery`}>
        {/* Top bar (visible when expanded) */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="topbar"
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
              }
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-5 sm:px-10 sm:py-7 lg:px-14 pointer-events-none"
            >
              {showCounter ? (
                <div
                  aria-live="polite"
                  className="flex items-center gap-3 text-xs sm:text-sm tracking-wider tabular-nums pointer-events-auto"
                >
                  <div className="flex items-center gap-2">
                    <div className="relative h-5 w-6 overflow-hidden">
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={currentActiveIndex}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { y: direction * 18, opacity: 0 }
                          }
                          animate={{ y: 0, opacity: 1 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { y: -direction * 18, opacity: 0 }
                          }
                          transition={{
                            duration: prefersReducedMotion ? 0.01 : 0.3,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute inset-0 flex items-center font-medium text-foreground"
                        >
                          {formatIndex(currentActiveIndex)}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                    <span
                      className="text-muted-foreground opacity-40"
                      aria-hidden="true"
                    >
                      /
                    </span>
                    <span className="text-muted-foreground">
                      {formatIndex(itemCount - 1)}
                    </span>
                  </div>

                  <span
                    className="hidden sm:inline-block h-3 w-[1px] bg-border"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline-block text-xs text-muted-foreground tracking-wide">
                    {title}
                  </span>
                </div>
              ) : (
                <div />
              )}

              <motion.button
                type="button"
                onClick={() => setOpenState(false)}
                aria-label="Close gallery"
                whileHover={
                  prefersReducedMotion ? undefined : { scale: 1.08, rotate: 90 }
                }
                whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary dark:bg-card text-secondary-foreground dark:text-card-foreground border border-border hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Collapsed Full-Screen Stack View */}
        {!isOpen ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
            <motion.div
              style={
                scrollMode === "sticky" && !prefersReducedMotion
                  ? { y: stackLiftY, scale: stackLiftScale }
                  : undefined
              }
              className="flex flex-col items-center"
            >
              <button
                type="button"
                onClick={() => setOpenState(true)}
                onMouseEnter={() => setIsStackHovered(true)}
                onMouseLeave={() => setIsStackHovered(false)}
                onFocus={() => setIsStackHovered(true)}
                onBlur={() => setIsStackHovered(false)}
                aria-expanded={false}
                aria-label={`Open ${title} gallery (${itemCount} photos)`}
                className="group relative h-[230px] w-[176px] sm:h-[280px] sm:w-[214px] md:h-[320px] md:w-[244px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background rounded-2xl"
              >
                {stackItems
                  .slice()
                  .reverse()
                  .map((item) => {
                    const depth = stackItems.findIndex((s) => s.id === item.id);
                    const yStep = isStackHovered ? 11 : 7;
                    const yOffset = -depth * yStep;
                    const xOffset =
                      isStackHovered && depth > 0
                        ? (depth % 2 === 0 ? 1 : -1) * depth * 4
                        : 0;
                    const rotate =
                      isStackHovered && depth > 0
                        ? (depth % 2 === 0 ? 1 : -1) * depth * 1.6
                        : 0;
                    const scale =
                      depth === 0
                        ? isStackHovered
                          ? 1.035
                          : 1
                        : Math.max(0.76, 1 - depth * 0.042);
                    const zIndex = stackItems.length - depth;

                    return (
                      <motion.div
                        key={item.id}
                        layoutId={`${uid}-photo-${item.id}`}
                        transition={layoutTransition}
                        animate={{
                          x: prefersReducedMotion ? 0 : xOffset,
                          y: prefersReducedMotion ? -depth * 6 : yOffset,
                          rotate: prefersReducedMotion ? 0 : rotate,
                          scale: prefersReducedMotion
                            ? Math.max(0.78, 1 - depth * 0.04)
                            : scale,
                        }}
                        style={{
                          zIndex,
                          transformOrigin: "50% 0%",
                        }}
                        className={cn(
                          "absolute inset-0 overflow-hidden rounded-2xl bg-card border border-border shadow-md",
                          depth === 0 && "shadow-2xl"
                        )}
                      >
                        <img
                          src={item.src}
                          alt={depth === 0 ? item.alt : ""}
                          aria-hidden={depth !== 0}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      </motion.div>
                    );
                  })}
              </button>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0.01 : 0.4,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-9 flex flex-col items-center gap-2 text-center"
              >
                <p className="text-sm font-medium tracking-tight text-foreground">
                  {title}
                </p>
                <p className="text-[11px] tracking-wider uppercase text-muted-foreground">
                  {subtitle}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-xs tracking-wide text-muted-foreground">
                  <span>
                    {scrollMode === "sticky"
                      ? "Scroll or click to explore"
                      : "Click to explore"}
                  </span>
                  {scrollMode === "sticky" && (
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  )}
                </div>
              </motion.div>
            </motion.div>
          </div>
        ) : (
          /* Expanded Full-Screen 3-Column Editorial Gallery View */
          <div className="relative h-full w-full flex flex-col md:grid md:grid-cols-[96px_minmax(0,1fr)_minmax(300px,46%)] lg:grid-cols-[112px_minmax(0,1fr)_minmax(360px,48%)] items-center gap-6 md:gap-10 lg:gap-14 px-6 pt-20 pb-10 sm:px-10 md:px-12 lg:px-16">
            {/* Left Thumbnail Rail */}
            <div
              role="list"
              aria-label="Gallery thumbnails"
              className="order-3 md:order-1 flex flex-row flex-wrap md:flex-col md:flex-nowrap items-center justify-center gap-3 sm:gap-3.5 w-full md:w-auto overflow-visible"
            >
              {railItems.map((item) => {
                const isDemoted = item.id === recentlyDemotedId;
                return (
                  <div
                    key={item.id}
                    role="listitem"
                    className="relative shrink-0"
                    style={{ zIndex: isDemoted ? 25 : 10 }}
                  >
                    <motion.button
                      type="button"
                      layoutId={`${uid}-photo-${item.id}`}
                      animate={{ x: 0, y: 0, rotate: 0, scale: 1 }}
                      transition={layoutTransition}
                      onClick={() => selectItemById(item.id)}
                      aria-label={`View ${item.title ?? item.caption}`}
                      whileHover={
                        prefersReducedMotion
                          ? undefined
                          : { x: 6, scale: 1.08 }
                      }
                      whileTap={
                        prefersReducedMotion ? undefined : { scale: 0.95 }
                      }
                      className="relative block h-14 w-12 sm:h-[72px] sm:w-[58px] lg:h-[82px] lg:w-[66px] overflow-hidden rounded-xl bg-card border border-border shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <img
                        src={item.src}
                        alt={item.alt}
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    </motion.button>
                  </div>
                );
              })}
            </div>

            {/* Center Per-Photo Animated Editorial Data Block */}
            <div className="order-2 md:order-2 z-10 flex flex-col items-start justify-center w-full max-w-[380px] md:mx-auto text-left">
              <AnimatePresence mode="wait" custom={direction} initial={false}>
                <motion.div
                  key={activeItem.id}
                  custom={direction}
                  variants={copyContainerVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex flex-col items-start w-full"
                >
                  <motion.p
                    custom={direction}
                    variants={copyItemVariants}
                    className="text-[11px] font-medium tracking-widest uppercase text-muted-foreground"
                  >
                    {activeSubtitle}
                  </motion.p>

                  <motion.h2
                    custom={direction}
                    variants={copyItemVariants}
                    className="mt-2.5 text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-foreground leading-[1.08]"
                  >
                    {activeTitle}
                  </motion.h2>

                  <motion.p
                    custom={direction}
                    variants={copyItemVariants}
                    className="mt-5 text-sm sm:text-[15px] leading-relaxed text-muted-foreground"
                  >
                    {activeDescription}
                  </motion.p>

                  {activeItem.meta && (
                    <motion.div
                      custom={direction}
                      variants={copyItemVariants}
                      className="mt-5 inline-flex items-center rounded-full bg-secondary dark:bg-card border border-border px-3 py-1 text-[11px] tracking-wide text-secondary-foreground dark:text-card-foreground tabular-nums"
                    >
                      {activeItem.meta}
                    </motion.div>
                  )}

                  <motion.div
                    custom={direction}
                    variants={copyItemVariants}
                    className="mt-6 flex items-center gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className="h-[1px] w-6 bg-foreground opacity-30"
                    />
                    <span className="text-xs sm:text-sm font-medium text-foreground">
                      {activeItem.caption}
                    </span>
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Active Full-Height Hero Photo */}
            <div className="order-1 md:order-3 relative z-30 flex items-center justify-center md:justify-end w-full h-[42vh] sm:h-[52vh] md:h-[74vh]">
              <motion.button
                type="button"
                key={activeItem.id}
                layoutId={`${uid}-photo-${activeItem.id}`}
                animate={{ x: 0, y: 0, rotate: 0, scale: 1 }}
                transition={layoutTransition}
                onClick={() => stepActive(1)}
                aria-label={`${activeTitle} — click to view next photo`}
                className="group relative block h-full max-w-full aspect-[4/5] overflow-hidden rounded-2xl sm:rounded-3xl bg-card border border-border shadow-2xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <motion.img
                  key={`${activeItem.id}-img`}
                  src={activeItem.src}
                  alt={activeItem.alt}
                  draggable={false}
                  initial={prefersReducedMotion ? { scale: 1 } : { scale: 1.07 }}
                  animate={{ scale: 1 }}
                  transition={{
                    duration: prefersReducedMotion ? 0.01 : safeDuration * 1.15,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </motion.button>
            </div>
          </div>
        )}

        {/* Bottom Interactive Step Dots & GPU-Composited Scroll Progress Bar */}
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-x-0 bottom-5 z-40 hidden md:flex items-center justify-center gap-2 pointer-events-none"
          >
            {safeItems.map((item, idx) => {
              const isCurrent = idx === currentActiveIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectItemById(item.id)}
                  aria-label={`Jump to ${item.title ?? item.caption}`}
                  aria-current={isCurrent ? "true" : undefined}
                  className="pointer-events-auto p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
                >
                  <motion.span
                    layout
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className={cn(
                      "block h-1.5 rounded-full bg-foreground",
                      isCurrent ? "w-6 opacity-90" : "w-1.5 opacity-25"
                    )}
                  />
                </button>
              );
            })}
          </motion.div>
        )}

        {scrollMode === "sticky" && (
          <motion.div
            aria-hidden="true"
            style={{
              scaleX: prefersReducedMotion ? scrollYProgress : smoothScrollProgress,
            }}
            className="absolute inset-x-0 bottom-0 z-40 h-[3px] origin-left bg-foreground opacity-35 pointer-events-none"
          />
        )}
      </LayoutGroup>
    </div>
  );

  if (scrollMode === "sticky") {
    return (
      <div
        ref={(node) => {
          (scrollTrackRef as React.MutableRefObject<HTMLDivElement | null>).current =
            node;
          if (typeof ref === "function") {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        style={{ height: `${resolvedTrackHeight}vh` }}
        className={cn("relative w-full", className)}
        {...props}
      >
        <div className="sticky top-0 h-screen w-full">{galleryStage}</div>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative w-full" {...props}>
      {galleryStage}
    </div>
  );
});

PhotoStackGallery.displayName = "PhotoStackGallery";

export { PhotoStackGallery as component, PhotoStackGallery as Component };
export default PhotoStackGallery;
