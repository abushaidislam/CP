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
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Calendar, Clock, X } from "lucide-react";

function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(" ");
}

export type EditorialBlogTheme = "auto" | "light" | "dark";

export type HalftonePalette = "emerald" | "magenta" | "indigo" | "olive";

export interface EditorialBlogPost {
  id: string;
  indexLabel: string;
  badgeText?: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  content: string[];
  palette: HalftonePalette;
  featured?: boolean;
  imageUrl?: string;
  href?: string;
}

export interface EditorialBlogBentoProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  viewMoreLabel?: string;
  showLessLabel?: string;
  readMoreLabel?: string;
  posts?: EditorialBlogPost[];
  extraPosts?: EditorialBlogPost[];
  theme?: EditorialBlogTheme;
  interactiveHalftone?: boolean;
  showBadges?: boolean;
  onSelectPost?: (post: EditorialBlogPost) => void;
  onViewMore?: () => void;
}

interface PaletteStops {
  bg: [number, number, number];
  dark: [number, number, number];
  mid: [number, number, number];
  bright: [number, number, number];
  highlight: [number, number, number];
}

const PALETTES: Record<HalftonePalette, PaletteStops> = {
  emerald: {
    bg: [0, 20, 12],
    dark: [0, 38, 23],
    mid: [4, 114, 77],
    bright: [86, 186, 152],
    highlight: [236, 248, 243],
  },
  magenta: {
    bg: [22, 1, 16],
    dark: [48, 2, 34],
    mid: [148, 16, 108],
    bright: [224, 96, 186],
    highlight: [252, 232, 246],
  },
  indigo: {
    bg: [10, 9, 36],
    dark: [20, 18, 72],
    mid: [56, 52, 176],
    bright: [128, 134, 242],
    highlight: [236, 238, 255],
  },
  olive: {
    bg: [8, 18, 2],
    dark: [18, 40, 4],
    mid: [62, 118, 10],
    bright: [134, 198, 38],
    highlight: [238, 250, 214],
  },
};

export const DEFAULT_EDITORIAL_POSTS: EditorialBlogPost[] = [
  {
    id: "ai-creative-workflow",
    indexLabel: "1",
    badgeText: "Featured",
    date: "Sep 17th 2025",
    readTime: "4 Min Read",
    title: "How AI Is Reshaping The Creative Workflow",
    excerpt:
      "AI tools like Nuvora are changing how designers work — from auto-generating templates to helping with layout suggestions. In this post, we explore how automation complements creativity rather than replacing it.",
    content: [
      "AI tools like Nuvora are changing how designers work — from auto-generating templates to helping with layout suggestions. Rather than replacing craft, well-scoped generative systems remove repetitive setup so teams spend more time on hierarchy, pacing, and visual tension.",
      "The strongest design teams treat intelligent tooling as a structured sparring partner. Wireframe variations, contrast audits, and responsive grid checks happen in seconds, freeing product designers to refine typography and interaction feel.",
      "As component systems mature, the boundary between design exploration and production code continues to narrow. Clear constraints, crisp tokens, and deterministic motion remain the anchor that keeps every interface cohesive.",
    ],
    palette: "emerald",
    featured: true,
  },
  {
    id: "adaptive-design-systems",
    indexLabel: "2",
    date: "Sep 17th 2025",
    readTime: "4 Min Read",
    title: "How AI Is Reshaping The Creative Workflow",
    excerpt:
      "Building resilient token architectures that scale effortlessly across editorial layouts, dense product dashboards, and dark mode surfaces.",
    content: [
      "Modern design systems must balance strict typographic rhythm with fluid adaptability. By scoping color tokens to semantic surfaces rather than static page assumptions, components stay legible across any canvas.",
      "We break down how disciplined spacing scales, tabular numerals, and deliberate negative space create calm, high-contrast reading experiences without relying on heavy drop shadows or decorative noise.",
    ],
    palette: "magenta",
  },
  {
    id: "motion-without-layout-shift",
    indexLabel: "3",
    date: "Sep 17th 2025",
    readTime: "4 Min Read",
    title: "How AI Is Reshaping The Creative Workflow",
    excerpt:
      "Techniques for crafting critically damped micro-interactions and GPU-composited transitions that stay responsive under rapid user input.",
    content: [
      "Great interface motion feels immediate and grounded. Avoiding layout-thrashing properties and favoring transform-based transitions ensures every hover, click, and modal reveal runs smoothly at 60fps.",
      "Respecting reduced-motion preferences from the first line of code guarantees that kinetic polish enhances usability without ever creating discomfort.",
    ],
    palette: "indigo",
  },
  {
    id: "wireframe-to-production",
    indexLabel: "4",
    date: "Sep 17th 2025",
    readTime: "4 Min Read",
    title: "How AI Is Reshaping The Creative Workflow",
    excerpt:
      "Bridging the gap between visual direction and shippable React components with deterministic specs, semantic markup, and accessible defaults.",
    content: [
      "Shipping pixel-faithful interfaces starts with measuring real proportions: column ratios, baseline grids, and optical contrast between neighboring surfaces.",
      "When engineers and designers share a common vocabulary around states, keyboard focus, and responsive breakpoints, handoff turns into continuous collaboration.",
    ],
    palette: "olive",
  },
];

const DEFAULT_EXTRA_POSTS: EditorialBlogPost[] = [
  {
    id: "editorial-grid-systems",
    indexLabel: "5",
    date: "Sep 10th 2025",
    readTime: "5 Min Read",
    title: "Swiss Grid Proportions In Modern Web Layouts",
    excerpt:
      "Why asymmetric 1.4:1 editorial grids create stronger visual hierarchy than uniform three-column card rows.",
    content: [
      "Asymmetric grids naturally guide the reader's eye from a primary anchor story into a structured secondary stack. Pairing one tall featured frame with three compact horizontal cards maximizes scan speed without crowding the viewport.",
      "Consistent gutters and sharp corners reinforce architectural precision while allowing rich visual artwork to carry the emotional weight of the page.",
    ],
    palette: "indigo",
  },
  {
    id: "procedural-halftone-graphics",
    indexLabel: "6",
    date: "Sep 4th 2025",
    readTime: "3 Min Read",
    title: "Procedural Halftone Art With Lightweight Canvas",
    excerpt:
      "Rendering volumetric dot-matrix covers directly on the client for instant load times and pointer-responsive lighting.",
    content: [
      "Procedural halftone fields bring tactile print heritage into digital interfaces with zero external image weight. By computing dot radii from a 3D spherical lighting model, each cover responds fluidly to cursor movement while staying razor-sharp on high-DPI displays.",
    ],
    palette: "emerald",
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mixRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(lerp(c1[0], c2[0], clamped)),
    Math.round(lerp(c1[1], c2[1], clamped)),
    Math.round(lerp(c1[2], c2[2], clamped)),
  ];
}

interface HalftoneArtworkProps {
  palette: HalftonePalette;
  indexLabel: string;
  imageUrl?: string;
  title: string;
  featured?: boolean;
  interactive: boolean;
  reducedMotion: boolean;
  className?: string;
}

const HalftoneArtwork: React.FC<HalftoneArtworkProps> = ({
  palette,
  indexLabel,
  imageUrl,
  title,
  featured = false,
  interactive,
  reducedMotion,
  className,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({
    x: 0.5,
    y: 0.5,
    targetX: 0.5,
    targetY: 0.5,
    hovering: false,
  });
  const rafRef = useRef<number | null>(null);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stops = PALETTES[palette];
    ctx.fillStyle = `rgb(${stops.bg[0]}, ${stops.bg[1]}, ${stops.bg[2]})`;
    ctx.fillRect(0, 0, width, height);

    const ptr = pointerRef.current;
    const shiftX = interactive && !reducedMotion ? (ptr.x - 0.5) * 0.14 : 0;
    const shiftY = interactive && !reducedMotion ? (ptr.y - 0.5) * 0.14 : 0;

    const spacing = featured ? 8.5 : 6.2;
    const maxRadius = spacing * 0.49;

    const cx = width * (featured ? 0.47 + shiftX : 0.48 + shiftX);
    const cy = height * (featured ? 0.52 + shiftY : 0.52 + shiftY);
    const sphereRadius = Math.min(width, height) * (featured ? 0.62 : 0.58);

    const cols = Math.ceil(width / spacing) + 1;
    const rows = Math.ceil(height / spacing) + 1;

    for (let row = 0; row < rows; row++) {
      const y = row * spacing + spacing * 0.5;
      for (let col = 0; col < cols; col++) {
        const x = col * spacing + spacing * 0.5;

        const nx = (x - cx) / sphereRadius;
        const ny = (y - cy) / sphereRadius;
        const dist = Math.sqrt(nx * nx + ny * ny);

        let intensity = 0;

        if (dist < 1.0) {
          const rim = Math.pow(dist, 2.35);
          const dirLight = Math.max(0, nx * 0.65 - ny * 0.35 + 0.35);
          intensity = rim * (0.48 + dirLight * 0.52);
        } else {
          const outerDecay = Math.exp(-(dist - 1.0) * 1.45);
          intensity = 0.42 + outerDecay * 0.34;
        }

        const rightEdge = Math.max(
          0,
          (x / width - (featured ? 0.72 : 0.68)) / (featured ? 0.28 : 0.32)
        );
        const verticalCenter = 1 - Math.abs(y / height - 0.45) * 0.55;
        const edgeBloom =
          Math.pow(rightEdge, 2.0) *
          Math.max(0.25, verticalCenter) *
          (featured ? 0.95 : 0.55);

        const topLeftGlow =
          Math.max(0, 1 - Math.hypot((x / width) * 1.15, (y / height) * 1.15)) *
          0.16;

        intensity = Math.max(
          0.05,
          Math.min(1, intensity + edgeBloom + topLeftGlow)
        );

        const radius = maxRadius * (0.16 + Math.pow(intensity, 1.15) * 0.84);
        if (radius < 0.45) continue;

        let rgb: [number, number, number];
        if (intensity < 0.35) {
          rgb = mixRgb(stops.dark, stops.mid, intensity / 0.35);
        } else if (intensity < 0.76) {
          rgb = mixRgb(stops.mid, stops.bright, (intensity - 0.35) / 0.41);
        } else {
          rgb = mixRgb(stops.bright, stops.highlight, (intensity - 0.76) / 0.24);
        }

        ctx.fillStyle = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [featured, interactive, palette, reducedMotion]);

  useEffect(() => {
    if (imageUrl) return;
    drawFrame();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      drawFrame();
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [drawFrame, imageUrl]);

  const animateTowardsPointer = useCallback(() => {
    const ptr = pointerRef.current;
    const dx = ptr.targetX - ptr.x;
    const dy = ptr.targetY - ptr.y;
    ptr.x += dx * 0.14;
    ptr.y += dy * 0.14;
    drawFrame();

    if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
      rafRef.current = requestAnimationFrame(animateTowardsPointer);
    } else {
      ptr.x = ptr.targetX;
      ptr.y = ptr.targetY;
      rafRef.current = null;
    }
  }, [drawFrame]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || reducedMotion || imageUrl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.targetX = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / rect.width)
    );
    pointerRef.current.targetY = Math.max(
      0,
      Math.min(1, (e.clientY - rect.top) / rect.height)
    );
    pointerRef.current.hovering = true;
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(animateTowardsPointer);
    }
  };

  const handlePointerLeave = () => {
    if (!interactive || reducedMotion || imageUrl) return;
    pointerRef.current.targetX = 0.5;
    pointerRef.current.targetY = 0.5;
    pointerRef.current.hovering = false;
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(animateTowardsPointer);
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "relative w-full overflow-hidden select-none",
        className ??
          (featured
            ? "h-[260px] sm:h-[320px] lg:h-[346px]"
            : "h-[172px] sm:h-full min-h-[172px]")
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />
      )}

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2.5">
        <span
          className={cn(
            "font-sans font-normal tracking-[-0.02em] text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.45)]",
            featured ? "text-[26px] sm:text-[29px]" : "text-[21px] sm:text-[23px]"
          )}
        >
          Blog
        </span>
        <span
          className={cn(
            "inline-flex items-center justify-center bg-white font-mono tabular-nums font-medium text-[#111111] shadow-[0_2px_10px_rgba(0,0,0,0.28)]",
            featured
              ? "h-[28px] w-[28px] text-[12px]"
              : "h-[24px] w-[24px] text-[11px]"
          )}
        >
          {indexLabel}
        </span>
      </div>
    </div>
  );
};

export const EditorialBlogBento = forwardRef<HTMLElement, EditorialBlogBentoProps>(
  (
    {
      eyebrow = "BLOGS TO READ",
      heading = "Learn. Create. Evolve.",
      subheading = "Explore articles on design trends, AI-powered tools, and creative workflows that help you build better, faster.",
      viewMoreLabel = "View More",
      showLessLabel = "Show Less",
      readMoreLabel = "Read more",
      posts = DEFAULT_EDITORIAL_POSTS,
      extraPosts = DEFAULT_EXTRA_POSTS,
      theme = "auto",
      interactiveHalftone = true,
      showBadges = true,
      onSelectPost,
      onViewMore,
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion() ?? false;
    const rawId = useId();
    const safeId = rawId.replace(/:/g, "");

    const [activePost, setActivePost] = useState<EditorialBlogPost | null>(null);
    const [showArchive, setShowArchive] = useState(false);

    const featuredPost = useMemo(
      () => posts.find((p) => p.featured) ?? posts[0],
      [posts]
    );
    const secondaryPosts = useMemo(
      () => posts.filter((p) => p.id !== featuredPost?.id).slice(0, 3),
      [posts, featuredPost]
    );
    const allVisiblePosts = useMemo(
      () => (showArchive ? [...posts, ...extraPosts] : posts),
      [posts, extraPosts, showArchive]
    );

    const handleOpenPost = useCallback(
      (post: EditorialBlogPost) => {
        if (onSelectPost) {
          onSelectPost(post);
        }
        setActivePost(post);
      },
      [onSelectPost]
    );

    const handleViewMoreClick = useCallback(() => {
      if (onViewMore) {
        onViewMore();
      }
      if (extraPosts.length > 0) {
        setShowArchive((prev) => !prev);
      }
    }, [extraPosts.length, onViewMore]);

    useEffect(() => {
      if (!activePost) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setActivePost(null);
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [activePost]);

    const activeIndex = activePost
      ? allVisiblePosts.findIndex((p) => p.id === activePost.id)
      : -1;

    const handleNavigatePost = (direction: -1 | 1) => {
      if (activeIndex === -1 || allVisiblePosts.length < 2) return;
      const nextIdx =
        (activeIndex + direction + allVisiblePosts.length) %
        allVisiblePosts.length;
      setActivePost(allVisiblePosts[nextIdx]);
    };

    const themeVarsClass =
      theme === "light"
        ? "[--eb-bg:#E5E5E5] [--eb-card:#DCDCDC] [--eb-text:#111111] [--eb-subtext:#4E4E4E] [--eb-muted:#7E7E7E] [--eb-line:#9E9E9E] [--eb-btn-bg:#111111] [--eb-btn-text:#FAFAFA] [--eb-outline-border:#8F8F8F] [--eb-outline-text:#3F3F3F] [--eb-badge-bg:#78A6A6] [--eb-badge-text:#FFFFFF] [--eb-modal-bg:#EFEFEF] [--eb-modal-border:#CCCCCC]"
        : theme === "dark"
          ? "[--eb-bg:#0D0D0F] [--eb-card:#161619] [--eb-text:#F4F4F5] [--eb-subtext:#A1A1AA] [--eb-muted:#71717A] [--eb-line:#3F3F46] [--eb-btn-bg:#F4F4F5] [--eb-btn-text:#09090B] [--eb-outline-border:#3F3F46] [--eb-outline-text:#D4D4D8] [--eb-badge-bg:#2E6B6B] [--eb-badge-text:#ECFEFF] [--eb-modal-bg:#141417] [--eb-modal-border:#27272A]"
          : "[--eb-bg:#E5E5E5] dark:[--eb-bg:#0D0D0F] [--eb-card:#DCDCDC] dark:[--eb-card:#161619] [--eb-text:#111111] dark:[--eb-text:#F4F4F5] [--eb-subtext:#4E4E4E] dark:[--eb-subtext:#A1A1AA] [--eb-muted:#7E7E7E] dark:[--eb-muted:#71717A] [--eb-line:#9E9E9E] dark:[--eb-line:#3F3F46] [--eb-btn-bg:#111111] dark:[--eb-btn-bg:#F4F4F5] [--eb-btn-text:#FAFAFA] dark:[--eb-btn-text:#09090B] [--eb-outline-border:#8F8F8F] dark:[--eb-outline-border:#3F3F46] [--eb-outline-text:#3F3F3F] dark:[--eb-outline-text:#D4D4D8] [--eb-badge-bg:#78A6A6] dark:[--eb-badge-bg:#2E6B6B] [--eb-badge-text:#FFFFFF] dark:[--eb-badge-text:#ECFEFF] [--eb-modal-bg:#EFEFEF] dark:[--eb-modal-bg:#141417] [--eb-modal-border:#CCCCCC] dark:[--eb-modal-border:#27272A]";

    if (!featuredPost) return null;

    return (
      <section
        ref={ref}
        aria-labelledby={`${safeId}-heading`}
        className={cn(
          "w-full font-sans antialiased bg-[var(--eb-bg)] text-[var(--eb-text)] px-5 py-8 sm:px-9 sm:py-10 lg:px-12 lg:py-11",
          themeVarsClass,
          className
        )}
        style={style}
        {...rest}
      >
        <div className="mx-auto w-full max-w-[960px]">
          <div className="mb-7 sm:mb-8">
            <p className="font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.06em] text-[var(--eb-muted)] mb-2">
              {eyebrow}
            </p>

            <h2
              id={`${safeId}-heading`}
              className="text-[25px] sm:text-[29px] font-medium tracking-[-0.025em] leading-[1.15] text-[var(--eb-text)]"
            >
              {heading}
            </h2>

            <div className="my-3.5 sm:my-4 max-w-[330px]" aria-hidden="true">
              <svg
                viewBox="0 0 330 22"
                fill="none"
                className="w-full h-[22px] text-[var(--eb-line)]"
                preserveAspectRatio="none"
              >
                <path
                  d="M0.75 0 V11 H329.25 V22"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-[315px] text-[12.5px] sm:text-[13px] leading-[1.45] text-[var(--eb-subtext)]">
                {subheading}
              </p>

              <motion.button
                type="button"
                onClick={handleViewMoreClick}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                className="inline-flex w-fit items-center justify-center rounded-none bg-[var(--eb-btn-bg)] px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.01em] text-[var(--eb-btn-text)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eb-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eb-bg)]"
              >
                {showArchive ? showLessLabel : viewMoreLabel}
              </motion.button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.4fr_1fr]">
            <article className="group flex flex-col bg-[var(--eb-card)] rounded-none overflow-hidden">
              <HalftoneArtwork
                palette={featuredPost.palette}
                indexLabel={featuredPost.indexLabel}
                imageUrl={featuredPost.imageUrl}
                title={featuredPost.title}
                featured
                interactive={interactiveHalftone}
                reducedMotion={prefersReducedMotion}
              />

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  {showBadges && featuredPost.badgeText ? (
                    <div className="mb-3.5">
                      <span className="inline-flex items-center rounded-none bg-[var(--eb-badge-bg)] px-2 py-0.5 font-mono text-[10.5px] tracking-[0.01em] text-[var(--eb-badge-text)]">
                        {featuredPost.badgeText}
                      </span>
                    </div>
                  ) : null}

                  <div className="mb-3.5 flex items-center gap-2 font-mono tabular-nums text-[10px] tracking-[0.01em] text-[var(--eb-muted)]">
                    <time>{featuredPost.date}</time>
                    <span
                      aria-hidden="true"
                      className="inline-block h-[3.5px] w-[3.5px] rounded-full bg-[var(--eb-muted)]"
                    />
                    <span>{featuredPost.readTime}</span>
                  </div>

                  <h3 className="mb-2.5 text-[17px] sm:text-[18.5px] font-medium tracking-[-0.02em] leading-[1.25] text-[var(--eb-text)]">
                    {featuredPost.title}
                  </h3>

                  <p className="mb-5 text-[12px] sm:text-[12.5px] leading-[1.52] text-[var(--eb-subtext)]">
                    {featuredPost.excerpt}
                  </p>
                </div>

                <div>
                  <motion.button
                    type="button"
                    onClick={() => handleOpenPost(featuredPost)}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center justify-center rounded-none border border-[var(--eb-outline-border)] bg-transparent px-3 py-1.5 font-mono text-[11px] text-[var(--eb-outline-text)] cursor-pointer hover:bg-[var(--eb-btn-bg)] hover:text-[var(--eb-btn-text)] hover:border-[var(--eb-btn-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eb-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eb-card)]"
                  >
                    {readMoreLabel}
                  </motion.button>
                </div>
              </div>
            </article>

            <div className="flex flex-col gap-3.5">
              {secondaryPosts.map((post) => (
                <article
                  key={post.id}
                  className="group grid flex-1 grid-cols-1 sm:grid-cols-[1.15fr_1fr] bg-[var(--eb-card)] rounded-none overflow-hidden"
                >
                  <div className="flex flex-col justify-between p-4 sm:p-5">
                    <div className="mb-3 flex items-center gap-1.5 font-mono tabular-nums text-[9.5px] sm:text-[10px] tracking-[0.01em] text-[var(--eb-muted)]">
                      <time>{post.date}</time>
                      <span
                        aria-hidden="true"
                        className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--eb-muted)]"
                      />
                      <span>{post.readTime}</span>
                    </div>

                    <h3 className="my-2 text-[15.5px] sm:text-[16.5px] font-medium tracking-[-0.02em] leading-[1.22] text-[var(--eb-text)]">
                      {post.title}
                    </h3>

                    <div className="mt-3">
                      <motion.button
                        type="button"
                        onClick={() => handleOpenPost(post)}
                        whileTap={
                          prefersReducedMotion ? undefined : { scale: 0.98 }
                        }
                        className="inline-flex items-center justify-center rounded-none border border-[var(--eb-outline-border)] bg-transparent px-2.5 py-1 font-mono text-[10.5px] text-[var(--eb-outline-text)] cursor-pointer hover:bg-[var(--eb-btn-bg)] hover:text-[var(--eb-btn-text)] hover:border-[var(--eb-btn-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eb-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eb-card)]"
                      >
                        {readMoreLabel}
                      </motion.button>
                    </div>
                  </div>

                  <HalftoneArtwork
                    palette={post.palette}
                    indexLabel={post.indexLabel}
                    imageUrl={post.imageUrl}
                    title={post.title}
                    interactive={interactiveHalftone}
                    reducedMotion={prefersReducedMotion}
                  />
                </article>
              ))}
            </div>
          </div>

          <AnimatePresence initial={false}>
            {showArchive && extraPosts.length > 0 ? (
              <motion.div
                key="archive-row"
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }
                }
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="mt-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-2"
              >
                {extraPosts.map((post) => (
                  <article
                    key={post.id}
                    className="grid grid-cols-1 sm:grid-cols-[1.15fr_1fr] bg-[var(--eb-card)] rounded-none overflow-hidden"
                  >
                    <div className="flex flex-col justify-between p-4 sm:p-5">
                      <div className="mb-3 flex items-center gap-1.5 font-mono tabular-nums text-[10px] tracking-[0.01em] text-[var(--eb-muted)]">
                        <time>{post.date}</time>
                        <span
                          aria-hidden="true"
                          className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--eb-muted)]"
                        />
                        <span>{post.readTime}</span>
                      </div>

                      <h3 className="my-2 text-[15.5px] sm:text-[16.5px] font-medium tracking-[-0.02em] leading-[1.22] text-[var(--eb-text)]">
                        {post.title}
                      </h3>

                      <div className="mt-3">
                        <motion.button
                          type="button"
                          onClick={() => handleOpenPost(post)}
                          whileTap={
                            prefersReducedMotion ? undefined : { scale: 0.98 }
                          }
                          className="inline-flex items-center justify-center rounded-none border border-[var(--eb-outline-border)] bg-transparent px-2.5 py-1 font-mono text-[10.5px] text-[var(--eb-outline-text)] cursor-pointer hover:bg-[var(--eb-btn-bg)] hover:text-[var(--eb-btn-text)] hover:border-[var(--eb-btn-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eb-text)]"
                        >
                          {readMoreLabel}
                        </motion.button>
                      </div>
                    </div>

                    <HalftoneArtwork
                      palette={post.palette}
                      indexLabel={post.indexLabel}
                      imageUrl={post.imageUrl}
                      title={post.title}
                      interactive={interactiveHalftone}
                      reducedMotion={prefersReducedMotion}
                    />
                  </article>
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {activePost ? (
            <motion.div
              key="reader-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              onClick={() => setActivePost(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${safeId}-modal-title`}
            >
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 14, scale: 0.985 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 10, scale: 0.985 }
                }
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "relative w-full max-w-[640px] max-h-[86vh] overflow-y-auto border border-[var(--eb-modal-border)] bg-[var(--eb-modal-bg)] text-[var(--eb-text)] shadow-2xl",
                  themeVarsClass
                )}
              >
                <div className="relative h-[200px] sm:h-[220px] w-full overflow-hidden">
                  <HalftoneArtwork
                    palette={activePost.palette}
                    indexLabel={activePost.indexLabel}
                    imageUrl={activePost.imageUrl}
                    title={activePost.title}
                    featured
                    interactive={interactiveHalftone}
                    reducedMotion={prefersReducedMotion}
                    className="h-full"
                  />
                  <button
                    type="button"
                    onClick={() => setActivePost(null)}
                    aria-label="Close article"
                    className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center bg-black/70 text-white cursor-pointer hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-6 sm:p-7">
                  <div className="mb-3 flex flex-wrap items-center gap-3 font-mono tabular-nums text-[11px] text-[var(--eb-muted)]">
                    {showBadges && activePost.badgeText ? (
                      <span className="inline-flex items-center bg-[var(--eb-badge-bg)] px-2 py-0.5 text-[10.5px] text-[var(--eb-badge-text)]">
                        {activePost.badgeText}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {activePost.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {activePost.readTime}
                    </span>
                  </div>

                  <h3
                    id={`${safeId}-modal-title`}
                    className="mb-4 text-[21px] sm:text-[24px] font-medium tracking-[-0.025em] leading-[1.2] text-[var(--eb-text)]"
                  >
                    {activePost.title}
                  </h3>

                  <div className="space-y-3.5 text-[13.5px] sm:text-[14px] leading-[1.65] text-[var(--eb-subtext)]">
                    {activePost.content.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[var(--eb-modal-border)] pt-4">
                    <button
                      type="button"
                      onClick={() => handleNavigatePost(-1)}
                      className="inline-flex items-center gap-1.5 border border-[var(--eb-outline-border)] px-3 py-1.5 font-mono text-[11px] text-[var(--eb-outline-text)] cursor-pointer hover:bg-[var(--eb-btn-bg)] hover:text-[var(--eb-btn-text)] hover:border-[var(--eb-btn-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eb-text)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Previous
                    </button>

                    <span className="font-mono tabular-nums text-[11px] text-[var(--eb-muted)]">
                      {activeIndex + 1} / {allVisiblePosts.length}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleNavigatePost(1)}
                      className="inline-flex items-center gap-1.5 border border-[var(--eb-outline-border)] px-3 py-1.5 font-mono text-[11px] text-[var(--eb-outline-text)] cursor-pointer hover:bg-[var(--eb-btn-bg)] hover:text-[var(--eb-btn-text)] hover:border-[var(--eb-btn-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eb-text)]"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    );
  }
);

EditorialBlogBento.displayName = "EditorialBlogBento";

export { EditorialBlogBento as component, EditorialBlogBento as Component };
export default EditorialBlogBento;