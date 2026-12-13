"use client";

import * as React from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PhotoStackItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
}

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
}

export const DEFAULT_PHOTO_STACK_ITEMS: PhotoStackItem[] = [
  {
    id: "trail-runner",
    src: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
    alt: "Sculpted athletic runner sneaker photographed in warm studio light",
    caption: "Trail runner",
  },
  {
    id: "court-racket",
    src: "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?auto=format&fit=crop&w=900&q=85",
    alt: "Tennis racket and ball photographed against a neutral studio backdrop",
    caption: "Court racket",
  },
  {
    id: "shield-optics",
    src: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85",
    alt: "Dark performance sunglasses framed in directional warm lighting",
    caption: "Shield optics",
  },
  {
    id: "pitch-cleat",
    src: "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&w=900&q=85",
    alt: "Minimalist studio footwear suspended against clean architectural light",
    caption: "Pitch cleat",
  },
  {
    id: "studio-basketball",
    src: "https://images.unsplash.com/photo-1519861531473-9200262188bf?auto=format&fit=crop&w=900&q=85",
    alt: "Textured leather basketball balanced under soft studio shadow",
    caption: "Court sphere",
  },
  {
    id: "alpine-boot",
    src: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?auto=format&fit=crop&w=900&q=85",
    alt: "Technical alpine winter gear photographed in crisp monochrome contrast",
    caption: "Alpine shell",
  },
];

function formatIndex(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function clampDuration(duration: number): number {
  if (!Number.isFinite(duration)) return 0.55;
  return Math.min(1.2, Math.max(0.2, duration));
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
    transitionDuration = 0.55,
    showCounter = true,
    className,
    ...props
  },
  ref
) {
  const rawId = React.useId();
  const uid = React.useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ""), [rawId]);
  const prefersReducedMotion = useReducedMotion();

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

  // Maintain stable rail slot order so swapping a thumbnail with the active hero
  // only moves the two exchanging cards without shifting unrelated thumbnails.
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
  const layoutTransition = React.useMemo(
    () =>
      prefersReducedMotion
        ? { duration: 0.01 }
        : {
            type: "tween" as const,
            duration: safeDuration,
            ease: [0.22, 1, 0.36, 1] as const,
          },
    [prefersReducedMotion, safeDuration]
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

  return (
    <div
      ref={ref}
      role="region"
      aria-label={`${title} photo stack gallery`}
      tabIndex={isOpen ? 0 : -1}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full min-h-[460px] sm:min-h-[520px] md:aspect-[16/10] rounded-2xl bg-muted dark:bg-card text-foreground dark:text-card-foreground border border-border overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
      {...props}
    >
      <LayoutGroup id={`${uid}-gallery`}>
        {/* Top bar (visible when expanded) */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="topbar"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 sm:px-6 sm:py-5 pointer-events-none"
            >
              {showCounter ? (
                <div
                  aria-live="polite"
                  className="flex items-center gap-1.5 text-xs tracking-wide tabular-nums pointer-events-auto"
                >
                  <span className="font-medium text-foreground">
                    {formatIndex(currentActiveIndex)}
                  </span>
                  <span
                    className="text-muted-foreground opacity-40"
                    aria-hidden="true"
                  >
                    |
                  </span>
                  <span className="text-muted-foreground">
                    {formatIndex(itemCount - 1)}
                  </span>
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => setOpenState(false)}
                aria-label="Close gallery"
                className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary dark:bg-muted text-secondary-foreground border border-border transition-transform duration-150 hover:bg-accent hover:text-accent-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Collapsed Stack View */}
        {!isOpen ? (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <button
              type="button"
              onClick={() => setOpenState(true)}
              onMouseEnter={() => setIsStackHovered(true)}
              onMouseLeave={() => setIsStackHovered(false)}
              onFocus={() => setIsStackHovered(true)}
              onBlur={() => setIsStackHovered(false)}
              aria-expanded={false}
              aria-label={`Open ${title} gallery (${itemCount} photos)`}
              className="group relative h-[156px] w-[118px] sm:h-[178px] sm:w-[134px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background rounded-xl"
            >
              {stackItems
                .slice()
                .reverse()
                .map((item) => {
                  const depth = stackItems.findIndex((s) => s.id === item.id);
                  const baseOffset = isStackHovered ? 6 : 4;
                  const yOffset = -depth * baseOffset;
                  const scale =
                    depth === 0
                      ? isStackHovered
                        ? 1.025
                        : 1
                      : Math.max(0.78, 1 - depth * 0.038);
                  const zIndex = stackItems.length - depth;

                  return (
                    <motion.div
                      key={item.id}
                      layoutId={`${uid}-photo-${item.id}`}
                      transition={layoutTransition}
                      animate={{
                        y: prefersReducedMotion ? -depth * 4 : yOffset,
                        scale: prefersReducedMotion
                          ? Math.max(0.8, 1 - depth * 0.035)
                          : scale,
                      }}
                      style={{
                        zIndex,
                        transformOrigin: "50% 0%",
                      }}
                      className={cn(
                        "absolute inset-0 overflow-hidden rounded-xl bg-card border border-border shadow-sm",
                        depth === 0 && "shadow-md"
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
          </div>
        ) : (
          /* Expanded 3-Column Editorial Gallery View */
          <div className="relative h-full w-full flex flex-col md:grid md:grid-cols-[72px_minmax(0,1fr)_minmax(240px,42%)] items-center gap-6 md:gap-8 px-5 pt-16 pb-6 sm:px-7 md:px-8 md:py-12">
            {/* Left Thumbnail Rail */}
            <div
              role="list"
              aria-label="Gallery thumbnails"
              className="order-3 md:order-1 flex flex-row flex-wrap md:flex-col md:flex-nowrap items-center justify-center gap-2.5 sm:gap-3 w-full md:w-auto overflow-visible"
            >
              {railItems.map((item) => {
                const isDemoted = item.id === recentlyDemotedId;
                return (
                  <div
                    key={item.id}
                    role="listitem"
                    className="relative shrink-0"
                    style={{ zIndex: isDemoted ? 20 : 10 }}
                  >
                    <motion.button
                      type="button"
                      layoutId={`${uid}-photo-${item.id}`}
                      animate={{ y: 0, scale: 1 }}
                      transition={layoutTransition}
                      onClick={() => selectItemById(item.id)}
                      aria-label={`View ${item.caption}`}
                      whileHover={
                        prefersReducedMotion ? undefined : { scale: 1.06 }
                      }
                      whileTap={
                        prefersReducedMotion ? undefined : { scale: 0.96 }
                      }
                      className="relative block h-14 w-12 sm:h-[64px] sm:w-[52px] overflow-hidden rounded-lg bg-card border border-border shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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

            {/* Center Editorial Copy Block */}
            <motion.div
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.34,
                delay: prefersReducedMotion ? 0 : 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="order-2 md:order-2 z-10 flex flex-col items-start justify-center w-full max-w-[280px] md:mx-auto text-left"
            >
              <h2 className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground leading-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1.5 text-[11px] tracking-wide text-muted-foreground">
                  {subtitle}
                </p>
              )}
              {description && (
                <p className="mt-4 text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
                  {description}
                </p>
              )}

              <div className="mt-5 h-5 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={activeItem.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6 }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0.01 : 0.2,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="text-xs font-medium text-foreground"
                  >
                    {activeItem.caption}
                  </motion.p>
                </AnimatePresence>
              </div>
            </motion.div>

            {/* Right Active Hero Photo */}
            <div className="order-1 md:order-3 relative z-30 flex items-center justify-center md:justify-end w-full">
              <motion.button
                type="button"
                key={activeItem.id}
                layoutId={`${uid}-photo-${activeItem.id}`}
                animate={{ y: 0, scale: 1 }}
                transition={layoutTransition}
                onClick={() => stepActive(1)}
                aria-label={`${activeItem.caption} — click to view next photo`}
                className="relative block w-full max-w-[260px] sm:max-w-[300px] md:max-w-[350px] aspect-[4/5] overflow-hidden rounded-2xl sm:rounded-3xl bg-card border border-border shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <img
                  src={activeItem.src}
                  alt={activeItem.alt}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              </motion.button>
            </div>
          </div>
        )}
      </LayoutGroup>
    </div>
  );
});

PhotoStackGallery.displayName = "PhotoStackGallery";

export { PhotoStackGallery as component, PhotoStackGallery as Component };
export default PhotoStackGallery;