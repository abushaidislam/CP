'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export type BaselinePhotoRadius = 'none' | 'sm' | 'md' | 'lg';
export type BaselineMarqueeDirection = 'left' | 'right';
export type BaselinePhotoArtVariant =
  | 'sunlit-atrium'
  | 'alpine-dusk'
  | 'brutalist-grid'
  | 'coastal-mist'
  | 'studio-arch'
  | 'desert-ridge'
  | 'monolith-shadow'
  | 'twilight-horizon';

export interface BaselinePhotoItem {
  /** Unique identifier for the photo */
  id: string;
  /** Image source URL (renders built-in editorial artwork if omitted) */
  src?: string;
  /** Accessible alternative text */
  alt: string;
  /** Frame width in pixels */
  width: number;
  /** Frame height in pixels */
  height: number;
  /** Optional caption revealed on hover when showCaptions is enabled */
  caption?: string;
  /** Built-in fallback visual preset when src is not provided */
  artVariant?: BaselinePhotoArtVariant;
}

export interface BaselinePhotoMarqueeProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  /** Collection of varied-size photos that sit strictly on top of the baseline */
  items?: BaselinePhotoItem[];
  /** Full loop duration in seconds (lower is faster) */
  speed?: number;
  /** Exact equal spacing between every adjacent photo in pixels */
  gap?: number;
  /** Horizontal scroll direction */
  direction?: BaselineMarqueeDirection;
  /** Pause marquee motion when hovering or focusing inside */
  pauseOnHover?: boolean;
  /** Soften left and right viewport edges with an alpha gradient mask */
  edgeFade?: boolean;
  /** Reveal subtle editorial captions on hover */
  showCaptions?: boolean;
  /** Top corner rounding for photo frames (bottom always stays flush on the baseline) */
  radius?: BaselinePhotoRadius;
  /** Pin the baseline marquee to the bottom edge of the viewport */
  pinToBottom?: boolean;
  /** Optional class override for the bottom hairline baseline */
  baselineClassName?: string;
  /** Accessible label for the gallery region */
  ariaLabel?: string;
}

export const DEFAULT_BASELINE_PHOTOS: BaselinePhotoItem[] = [
  {
    id: 'photo-1',
    alt: 'Sunlit minimalist architectural atrium with warm stone shadows',
    width: 244,
    height: 168,
    caption: '01 · Sunlit Atrium',
    artVariant: 'sunlit-atrium',
  },
  {
    id: 'photo-2',
    alt: 'Tall alpine dusk silhouette over a dark glacial valley',
    width: 172,
    height: 256,
    caption: '02 · Alpine Dusk',
    artVariant: 'alpine-dusk',
  },
  {
    id: 'photo-3',
    alt: 'Wide monochrome brutalist glass facade grid',
    width: 304,
    height: 152,
    caption: '03 · Brutalist Grid',
    artVariant: 'brutalist-grid',
  },
  {
    id: 'photo-4',
    alt: 'Square coastal mist horizon with silver water reflection',
    width: 186,
    height: 186,
    caption: '04 · Coastal Mist',
    artVariant: 'coastal-mist',
  },
  {
    id: 'photo-5',
    alt: 'Portrait studio arch illuminated by oblique afternoon sun',
    width: 158,
    height: 232,
    caption: '05 · Studio Arch',
    artVariant: 'studio-arch',
  },
  {
    id: 'photo-6',
    alt: 'Wide desert sand ridge under deep amber twilight',
    width: 318,
    height: 196,
    caption: '06 · Desert Ridge',
    artVariant: 'desert-ridge',
  },
  {
    id: 'photo-7',
    alt: 'Low panoramic twilight horizon above calm dark ocean',
    width: 224,
    height: 132,
    caption: '07 · Twilight Horizon',
    artVariant: 'twilight-horizon',
  },
  {
    id: 'photo-8',
    alt: 'Tall architectural monolith casting sharp diagonal light',
    width: 192,
    height: 272,
    caption: '08 · Monolith Shadow',
    artVariant: 'monolith-shadow',
  },
];

const RADIUS_CLASS_MAP: Record<BaselinePhotoRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-t-sm',
  md: 'rounded-t-md',
  lg: 'rounded-t-xl',
};

function EditorialFallbackArt({
  variant = 'sunlit-atrium',
  uid,
}: {
  variant?: BaselinePhotoArtVariant;
  uid: string;
}) {
  const g1 = `bpm-g1-${uid}`;
  const g2 = `bpm-g2-${uid}`;
  const g3 = `bpm-g3-${uid}`;

  switch (variant) {
    case 'alpine-dusk':
      return (
        <svg viewBox="0 0 300 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="52%" stopColor="#334155" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect width="300" height="440" fill={`url(#${g1})`} />
          <circle cx="220" cy="96" r="24" fill="#F8FAFC" fillOpacity="0.85" />
          <polygon points="0,310 92,168 188,286 254,212 300,264 300,440 0,440" fill="#1E293B" fillOpacity="0.72" />
          <polygon points="0,360 124,228 242,356 300,316 300,440 0,440" fill={`url(#${g2})`} />
        </svg>
      );
    case 'brutalist-grid':
      return (
        <svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#27272A" />
              <stop offset="55%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E4E4E7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#E4E4E7" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <rect width="480" height="240" fill={`url(#${g1})`} />
          <polygon points="0,0 290,0 165,240 0,240" fill={`url(#${g2})`} />
          <g stroke="#FAFAFA" strokeOpacity="0.14" strokeWidth="1">
            <line x1="80" y1="0" x2="80" y2="240" />
            <line x1="160" y1="0" x2="160" y2="240" />
            <line x1="240" y1="0" x2="240" y2="240" />
            <line x1="320" y1="0" x2="320" y2="240" />
            <line x1="400" y1="0" x2="400" y2="240" />
            <line x1="0" y1="60" x2="480" y2="60" />
            <line x1="0" y1="120" x2="480" y2="120" />
            <line x1="0" y1="180" x2="480" y2="180" />
          </g>
          <rect x="240" y="60" width="80" height="60" fill="#FAFAFA" fillOpacity="0.12" />
          <rect x="80" y="120" width="80" height="60" fill="#FAFAFA" fillOpacity="0.08" />
        </svg>
      );
    case 'coastal-mist':
      return (
        <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#DCE3EA" />
              <stop offset="48%" stopColor="#94A3B8" />
              <stop offset="52%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <radialGradient id={g2} cx="52%" cy="42%" r="42%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="320" fill={`url(#${g1})`} />
          <rect width="320" height="320" fill={`url(#${g2})`} />
          <line x1="0" y1="164" x2="320" y2="164" stroke="#F8FAFC" strokeOpacity="0.35" strokeWidth="1.5" />
          <ellipse cx="166" cy="212" rx="74" ry="8" fill="#E2E8F0" fillOpacity="0.18" />
        </svg>
      );
    case 'studio-arch':
      return (
        <svg viewBox="0 0 280 410" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E7E2D8" />
              <stop offset="60%" stopColor="#C8BFB1" />
              <stop offset="100%" stopColor="#9A9081" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3F3A34" />
              <stop offset="100%" stopColor="#1C1917" />
            </linearGradient>
          </defs>
          <rect width="280" height="410" fill={`url(#${g1})`} />
          <path d="M62 410V182C62 126 101 88 140 88C179 88 218 126 218 182V410H62Z" fill={`url(#${g2})`} />
          <path d="M108 410V204C108 164 134 136 164 136C188 136 206 154 214 182V410H108Z" fill="#EFEAE0" fillOpacity="0.22" />
          <polygon points="0,0 132,0 44,410 0,410" fill="#FFFFFF" fillOpacity="0.18" />
        </svg>
      );
    case 'desert-ridge':
      return (
        <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1C1917" />
              <stop offset="42%" stopColor="#78350F" />
              <stop offset="76%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#FDE68A" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#92400E" />
              <stop offset="100%" stopColor="#292524" />
            </linearGradient>
          </defs>
          <rect width="480" height="300" fill={`url(#${g1})`} />
          <path d="M0 198 Q125 144 252 192 T480 176 L480 300 L0 300 Z" fill="#B45309" fillOpacity="0.72" />
          <path d="M0 242 Q178 178 332 238 T480 218 L480 300 L0 300 Z" fill={`url(#${g2})`} />
        </svg>
      );
    case 'twilight-horizon':
      return (
        <svg viewBox="0 0 380 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#090D16" />
              <stop offset="46%" stopColor="#1E293B" />
              <stop offset="68%" stopColor="#64748B" />
              <stop offset="72%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect width="380" height="220" fill={`url(#${g1})`} />
          <rect x="0" y="152" width="380" height="1.5" fill="#F8FAFC" fillOpacity="0.45" />
          <ellipse cx="190" cy="153" rx="92" ry="6" fill="#E2E8F0" fillOpacity="0.32" />
        </svg>
      );
    case 'monolith-shadow':
      return (
        <svg viewBox="0 0 320 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F4F4F5" />
              <stop offset="55%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#27272A" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#27272A" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>
          </defs>
          <rect width="320" height="450" fill={`url(#${g1})`} />
          <polygon points="0,0 198,0 82,450 0,450" fill={`url(#${g2})`} />
          <polygon points="198,0 246,0 134,450 82,450" fill="#18181B" fillOpacity="0.4" />
        </svg>
      );
    case 'sunlit-atrium':
    default:
      return (
        <svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5F2EB" />
              <stop offset="55%" stopColor="#DDD6C8" />
              <stop offset="100%" stopColor="#B8AFA0" />
            </linearGradient>
            <linearGradient id={g3} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#292524" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#1C1917" stopOpacity="0.96" />
            </linearGradient>
          </defs>
          <rect width="400" height="280" fill={`url(#${g1})`} />
          <polygon points="0,0 156,0 92,280 0,280" fill={`url(#${g3})`} />
          <polygon points="212,0 326,0 248,280 144,280" fill="#FFFFFF" fillOpacity="0.48" />
          <line x1="0" y1="210" x2="400" y2="210" stroke="#1C1917" strokeOpacity="0.14" strokeWidth="1" />
        </svg>
      );
  }
}

function PhotoFigure({
  item,
  radiusClass,
  showCaptions,
  isDuplicate,
  uid,
}: {
  item: BaselinePhotoItem;
  radiusClass: string;
  showCaptions: boolean;
  isDuplicate: boolean;
  uid: string;
}) {
  return (
    <figure
      className={cn(
        'group/photo relative m-0 shrink-0 overflow-hidden border border-b-0 border-border/80 bg-muted',
        radiusClass
      )}
      style={{
        width: `${item.width}px`,
        height: `${item.height}px`,
      }}
    >
      <div className="h-full w-full transition-transform duration-500 ease-out will-change-transform group-hover/photo:scale-[1.04]">
        {item.src ? (
          <img
            src={item.src}
            alt={isDuplicate ? '' : item.alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="block h-full w-full object-cover"
          />
        ) : (
          <div
            role={isDuplicate ? undefined : 'img'}
            aria-label={isDuplicate ? undefined : item.alt}
            aria-hidden={isDuplicate || undefined}
            className="h-full w-full"
          >
            <EditorialFallbackArt variant={item.artVariant} uid={`${uid}-${item.id}-${isDuplicate ? 'b' : 'a'}`} />
          </div>
        )}
      </div>

      {showCaptions && item.caption ? (
        <figcaption
          aria-hidden={isDuplicate || undefined}
          className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-1 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-2.5 pb-2 pt-6 font-mono text-[10px] tracking-wide tabular-nums text-white/95 opacity-0 transition-[opacity,transform] duration-300 ease-out group-hover/photo:translate-y-0 group-hover/photo:opacity-100"
        >
          {item.caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

export const BaselinePhotoMarquee = React.forwardRef<HTMLElement, BaselinePhotoMarqueeProps>(
  function BaselinePhotoMarquee(
    {
      items = DEFAULT_BASELINE_PHOTOS,
      speed = 32,
      gap = 16,
      direction = 'left',
      pauseOnHover = true,
      edgeFade = true,
      showCaptions = true,
      radius = 'sm',
      pinToBottom = false,
      baselineClassName,
      ariaLabel = 'Baseline photo marquee',
      className,
      style,
      ...rest
    },
    ref
  ) {
    const rawId = React.useId();
    const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeSpeed = Math.max(4, Number.isFinite(speed) ? speed : 32);
    const safeGap = Math.max(0, Number.isFinite(gap) ? Math.round(gap) : 16);
    const radiusClass = RADIUS_CLASS_MAP[radius] ?? RADIUS_CLASS_MAP.sm;

    if (!items.length) {
      return null;
    }

    const trackStyle = {
      '--baseline-marquee-duration': `${safeSpeed}s`,
      animationDirection: direction === 'right' ? 'reverse' : 'normal',
    } as React.CSSProperties;

    return (
      <section
        ref={ref}
        aria-label={ariaLabel}
        className={cn(
          'relative w-full select-none',
          pinToBottom && 'fixed inset-x-0 bottom-0 z-40 bg-background/85 backdrop-blur-sm',
          className
        )}
        style={style}
        {...rest}
      >
        {/* Photo viewport strictly clipped above the baseline so images never cross below the line */}
        <div
          className={cn(
            'group/marquee relative w-full overflow-hidden motion-reduce:overflow-x-auto',
            edgeFade &&
              '[mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]'
          )}
        >
          <div
            style={trackStyle}
            className={cn(
              'baseline-marquee-track flex w-max items-end will-change-transform',
              pauseOnHover &&
                'group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]'
            )}
          >
            {/* Primary track: paddingRight === gap guarantees the loop seam matches every internal gap */}
            <div
              className="flex shrink-0 items-end"
              style={{
                gap: `${safeGap}px`,
                paddingRight: `${safeGap}px`,
              }}
            >
              {items.map((item) => (
                <PhotoFigure
                  key={item.id}
                  item={item}
                  radiusClass={radiusClass}
                  showCaptions={showCaptions}
                  isDuplicate={false}
                  uid={uid}
                />
              ))}
            </div>

            {/* Duplicate track for seamless infinite loop */}
            <div
              aria-hidden="true"
              className="flex shrink-0 items-end motion-reduce:hidden"
              style={{
                gap: `${safeGap}px`,
                paddingRight: `${safeGap}px`,
              }}
            >
              {items.map((item) => (
                <PhotoFigure
                  key={`${item.id}-clone`}
                  item={item}
                  radiusClass={radiusClass}
                  showCaptions={showCaptions}
                  isDuplicate={true}
                  uid={uid}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Crisp full-width bottom baseline directly beneath the photos */}
        <div aria-hidden="true" className={cn('relative h-px w-full bg-border', baselineClassName)} />
      </section>
    );
  }
);

BaselinePhotoMarquee.displayName = 'BaselinePhotoMarquee';

export const component = BaselinePhotoMarquee;
export const Component = BaselinePhotoMarquee;
export default BaselinePhotoMarquee;