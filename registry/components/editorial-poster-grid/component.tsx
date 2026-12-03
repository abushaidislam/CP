'use client';

import * as React from 'react';

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type PosterGridTheme = 'auto' | 'dark' | 'light';

export type PosterCardVariant =
  | 'molecule'
  | 'open-house'
  | 'hiring-eye'
  | 'manifesto'
  | 'wavelength'
  | 'conference';

export interface PosterCardMetaItem {
  label: string;
  value: string;
}

export interface PosterCardData {
  id: string;
  variant: PosterCardVariant;
  headline: string;
  subheadline?: string;
  coordinates?: string;
  meta?: PosterCardMetaItem[];
  imageUrl?: string;
  showCopyright?: boolean;
}

export interface EditorialPosterGridProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** Cards rendered in the 3x2 Swiss poster grid. Defaults to the 6 reference compositions. */
  cards?: PosterCardData[];
  /** Brand tag rendered in the bottom-left corner of each card. */
  brandTag?: string;
  /** Copyright label rendered on cards with showCopyright enabled. */
  copyright?: string;
  /** Vivid accent color used for orange surfaces, dot matrices, and plinth lighting. */
  accentColor?: string;
  /** Surface theme mode. "auto" respects system/Tailwind dark mode; "dark" matches the reference. */
  theme?: PosterGridTheme;
  /** Enables subtle pointer-reactive eye tracking and dot-matrix proximity highlights. */
  interactive?: boolean;
  /** Optional controlled active card id. */
  activeCardId?: string | null;
  /** Callback fired when a user clicks or activates a card via keyboard. */
  onCardSelect?: (card: PosterCardData) => void;
}

const MOLECULE_DOTS: ReadonlyArray<readonly [number, number]> = [
  [3, 19],
  [4, 17],
  [5, 15],
  [6, 16], [6, 18],
  [7, 17],
  [8, 8], [8, 14], [8, 16], [8, 17], [8, 18], [8, 19],
  [9, 13], [9, 14], [9, 17], [9, 19],
  [10, 5], [10, 8], [10, 12], [10, 15], [10, 16], [10, 17], [10, 18],
  [11, 10], [11, 11], [11, 13], [11, 14], [11, 16], [11, 18], [11, 19],
  [12, 9], [12, 11], [12, 12], [12, 13], [12, 14], [12, 15], [12, 16], [12, 17], [12, 18], [12, 19],
  [13, 4], [13, 10], [13, 11], [13, 14], [13, 15], [13, 16], [13, 17], [13, 18], [13, 19],
  [14, 9], [14, 11], [14, 12], [14, 13], [14, 15], [14, 16], [14, 17], [14, 18], [14, 19],
  [15, 8], [15, 9], [15, 10], [15, 12], [15, 13], [15, 14], [15, 15], [15, 16], [15, 17], [15, 18], [15, 19],
  [16, 4], [16, 7], [16, 8], [16, 10], [16, 11], [16, 12], [16, 13], [16, 14], [16, 15], [16, 16], [16, 17], [16, 18], [16, 19],
  [17, 8], [17, 10], [17, 11], [17, 12], [17, 13], [17, 14], [17, 15], [17, 16], [17, 17], [17, 18], [17, 19],
  [18, 8], [18, 9], [18, 11], [18, 12], [18, 13], [18, 14], [18, 15], [18, 16], [18, 17], [18, 18], [18, 19],
  [19, 7], [19, 8], [19, 10], [19, 11], [19, 12], [19, 13], [19, 14], [19, 15], [19, 16], [19, 17], [19, 18], [19, 19],
];

const WAVELENGTH_DOTS: ReadonlyArray<readonly [number, number]> = [
  [12, 0], [12, 1],
  [13, 0], [13, 1], [13, 2], [13, 3],
  [14, 0], [14, 1], [14, 2], [14, 3], [14, 4], [14, 15], [14, 16],
  [15, 0], [15, 1], [15, 2], [15, 3], [15, 4], [15, 5], [15, 6], [15, 14], [15, 15], [15, 16], [15, 17],
  [16, 0], [16, 1], [16, 2], [16, 3], [16, 4], [16, 5], [16, 6], [16, 7], [16, 8], [16, 9], [16, 10], [16, 14], [16, 15], [16, 16], [16, 17],
  [17, 0], [17, 1], [17, 2], [17, 3], [17, 4], [17, 5], [17, 6], [17, 7], [17, 8], [17, 9], [17, 10], [17, 11], [17, 12], [17, 15], [17, 16], [17, 19],
  [18, 0], [18, 1], [18, 2], [18, 3], [18, 4], [18, 5], [18, 6], [18, 7], [18, 8], [18, 9], [18, 10], [18, 11], [18, 12], [18, 13], [18, 18], [18, 19],
  [19, 0], [19, 1], [19, 2], [19, 3], [19, 4], [19, 5], [19, 6], [19, 7], [19, 8], [19, 9], [19, 10], [19, 11], [19, 12], [19, 13], [19, 14], [19, 15], [19, 16], [19, 17], [19, 18], [19, 19],
];

export const DEFAULT_POSTER_CARDS: PosterCardData[] = [
  {
    id: 'molecule',
    variant: 'molecule',
    headline: 'Our employees –\na molecule of\nthe company',
    showCopyright: false,
  },
  {
    id: 'open-house',
    variant: 'open-house',
    headline: 'Open house day',
    coordinates: '48.5297°, 35.8685°',
    meta: [
      { label: 'Date', value: '12.03 – 24.03' },
      { label: 'Time', value: '08:00 – 16:00' },
      { label: 'Price', value: 'Free' },
    ],
    showCopyright: true,
  },
  {
    id: 'hiring-eye',
    variant: 'hiring-eye',
    headline: 'We are looking for\na practicing\nmotion designer',
    showCopyright: false,
  },
  {
    id: 'manifesto',
    variant: 'manifesto',
    headline:
      'Designers resort\nto everything new\nat their own risk if\nthey have no\nsupport from the\nclient, or if the\nclient cannot pay\nfor the work',
    showCopyright: true,
  },
  {
    id: 'wavelength',
    variant: 'wavelength',
    headline: 'Our 72 workers\nare on the same\nwavelength',
    showCopyright: false,
  },
  {
    id: 'conference',
    variant: 'conference',
    headline: 'Conference of\nleading designers',
    subheadline: '25 May\n10:00',
    showCopyright: true,
  },
];

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return reduced;
}

const GRID_DIM = 20;
const CELL_SIZE = 14;
const VIEWBOX_SIZE = GRID_DIM * CELL_SIZE;

interface DotMatrixBackdropProps {
  patternId: string;
  activeDots?: ReadonlyArray<readonly [number, number]>;
  accentColor: string;
  hoverCell?: { row: number; col: number } | null;
  reducedMotion: boolean;
}

function DotMatrixBackdrop({
  patternId,
  activeDots,
  accentColor,
  hoverCell,
  reducedMotion,
}: DotMatrixBackdropProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <pattern
          id={patternId}
          width={CELL_SIZE}
          height={CELL_SIZE}
          patternUnits="userSpaceOnUse"
        >
          <circle
            cx={CELL_SIZE / 2}
            cy={CELL_SIZE / 2}
            r={CELL_SIZE * 0.455}
            fill="none"
            stroke="rgba(255,255,255,0.068)"
            strokeWidth="0.9"
          />
        </pattern>
      </defs>
      <rect width={VIEWBOX_SIZE} height={VIEWBOX_SIZE} fill={`url(#${patternId})`} />
      {activeDots &&
        activeDots.map(([r, c]) => {
          const cx = c * CELL_SIZE + CELL_SIZE / 2;
          const cy = r * CELL_SIZE + CELL_SIZE / 2;
          let scale = 1;
          let opacity = 1;
          if (hoverCell && !reducedMotion) {
            const dist = Math.hypot(r - hoverCell.row, c - hoverCell.col);
            if (dist < 3.5) {
              scale = 1 + (1 - dist / 3.5) * 0.14;
              opacity = 1;
            } else if (dist < 6) {
              opacity = 0.92;
            }
          }
          return (
            <circle
              key={`${r}-${c}`}
              cx={cx}
              cy={cy}
              r={CELL_SIZE * 0.465 * scale}
              fill={accentColor}
              fillOpacity={opacity}
              style={
                reducedMotion
                  ? undefined
                  : { transition: 'r 180ms cubic-bezier(0.22, 1, 0.36, 1), fill-opacity 180ms ease' }
              }
            />
          );
        })}
    </svg>
  );
}

interface FlutedGlassSceneProps {
  uid: string;
  imageUrl?: string;
}

function FlutedGlassScene({ uid, imageUrl }: FlutedGlassSceneProps) {
  const ribCount = 30;
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#595957]">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 280 196"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#636360" />
              <stop offset="56%" stopColor="#72706B" />
              <stop offset="68%" stopColor="#9A9A98" />
              <stop offset="100%" stopColor="#A6A6A4" />
            </linearGradient>
            <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#26160B" />
              <stop offset="35%" stopColor="#5C381C" />
              <stop offset="55%" stopColor="#8A552C" />
              <stop offset="80%" stopColor="#4A2A14" />
              <stop offset="100%" stopColor="#1D1108" />
            </linearGradient>
            <linearGradient id={`${uid}-base`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4E3A2B" stopOpacity="0.2" />
              <stop offset="22%" stopColor="#7A4C2A" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#A5693A" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#7A4C2A" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#4E3A2B" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id={`${uid}-rib`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(18,18,18,0.42)" />
              <stop offset="24%" stopColor="rgba(255,255,255,0.28)" />
              <stop offset="52%" stopColor="rgba(215,215,212,0.08)" />
              <stop offset="78%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(15,15,15,0.48)" />
            </linearGradient>
            <filter id={`${uid}-blur`} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="4.5 0.6" />
            </filter>
          </defs>

          <rect width="280" height="196" fill={`url(#${uid}-bg)`} />

          <g filter={`url(#${uid}-blur)`}>
            <path
              d="M 102 0 L 136 0 L 146 105 C 154 118 182 128 214 134 L 214 142 L 26 142 L 26 134 C 60 128 92 118 100 105 Z"
              fill={`url(#${uid}-wood)`}
            />
            <rect x="30" y="136" width="188" height="8" rx="2" fill={`url(#${uid}-base)`} />
            <path
              d="M 0 144 L 280 144 L 280 196 L 0 196 Z"
              fill="#979795"
              fillOpacity="0.72"
            />
            <polygon points="0,144 280,174 280,196 0,196" fill="#6F6F6D" fillOpacity="0.28" />
          </g>

          {Array.from({ length: ribCount }).map((_, idx) => {
            const ribW = 280 / ribCount;
            return (
              <rect
                key={idx}
                x={idx * ribW}
                y={0}
                width={ribW}
                height={196}
                fill={`url(#${uid}-rib)`}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}

interface GalleryPlinthSceneProps {
  uid: string;
  accentColor: string;
  imageUrl?: string;
}

function GalleryPlinthScene({ uid, accentColor, imageUrl }: GalleryPlinthSceneProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        loading="lazy"
      />
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 280"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor={accentColor} />
          <stop offset="48%" stopColor="#FF7E47" />
          <stop offset="80%" stopColor="#FF9E75" />
          <stop offset="100%" stopColor="#FFA884" />
        </linearGradient>
        <linearGradient id={`${uid}-plinth-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFB08E" />
          <stop offset="100%" stopColor="#FF9A70" />
        </linearGradient>
        <linearGradient id={`${uid}-plinth-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E6591E" />
          <stop offset="100%" stopColor="#F57A45" />
        </linearGradient>
        <linearGradient id={`${uid}-pillar`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F45513" />
          <stop offset="65%" stopColor="#EE4C0B" />
          <stop offset="100%" stopColor="#DC4005" />
        </linearGradient>
        <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF966B" />
          <stop offset="100%" stopColor="#FF8654" />
        </linearGradient>
      </defs>

      <rect width="280" height="280" fill={`url(#${uid}-wall)`} />
      <polygon points="0,248 214,242 214,280 0,280" fill={`url(#${uid}-floor)`} />
      <rect x="0" y="0" width="38" height="258" fill="#E94E0D" fillOpacity="0.34" />
      <polygon points="184,0 214,0 214,56 192,48" fill="#FFD1BA" fillOpacity="0.35" />

      <polygon points="73,152 92,148 92,265 73,260" fill={`url(#${uid}-plinth-side)`} />
      <rect x="92" y="148" width="36" height="117" fill={`url(#${uid}-plinth-front)`} />
      <polygon points="73,152 92,148 128,148 110,152" fill="#FFC5AA" fillOpacity="0.7" />
      <polygon points="92,265 128,265 144,274 86,274" fill="#D94509" fillOpacity="0.24" />

      <rect x="214" y="0" width="66" height="280" fill={`url(#${uid}-pillar)`} />
      <line x1="214" y1="0" x2="214" y2="280" stroke="#FF8955" strokeWidth="1.2" strokeOpacity="0.8" />
    </svg>
  );
}

export const EditorialPosterGrid = React.forwardRef<HTMLElement, EditorialPosterGridProps>(
  function EditorialPosterGrid(
    {
      cards = DEFAULT_POSTER_CARDS,
      brandTag = '#formacraft',
      copyright = '©2022',
      accentColor = '#FD601D',
      theme = 'auto',
      interactive = true,
      activeCardId,
      onCardSelect,
      className,
      ...rest
    },
    ref
  ) {
    const rawId = React.useId();
    const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const reducedMotion = usePrefersReducedMotion();

    const [internalActiveId, setInternalActiveId] = React.useState<string | null>(null);
    const [eyeOffset, setEyeOffset] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [hoverDots, setHoverDots] = React.useState<Record<string, { row: number; col: number } | null>>({});

    const selectedId = activeCardId !== undefined ? activeCardId : internalActiveId;

    const handleSelect = (card: PosterCardData) => {
      if (activeCardId === undefined) {
        setInternalActiveId((prev) => (prev === card.id ? null : card.id));
      }
      onCardSelect?.(card);
    };

    const handleEyeMove = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!interactive || reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.65) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.72) * 2;
      const clampedX = Math.max(-1, Math.min(1, nx));
      const clampedY = Math.max(-1, Math.min(1, ny));
      setEyeOffset({ x: clampedX * 14, y: clampedY * 10 });
    };

    const handleMatrixMove = (cardId: string, e: React.MouseEvent<HTMLButtonElement>) => {
      if (!interactive || reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const col = Math.floor(((e.clientX - rect.left) / rect.width) * GRID_DIM);
      const row = Math.floor(((e.clientY - rect.top) / rect.height) * GRID_DIM);
      setHoverDots((prev) => ({ ...prev, [cardId]: { row, col } }));
    };

    const handleMatrixLeave = (cardId: string) => {
      setHoverDots((prev) => ({ ...prev, [cardId]: null }));
    };

    const frameThemeClasses =
      theme === 'dark'
        ? 'bg-black text-white'
        : theme === 'light'
          ? 'bg-zinc-100 text-zinc-950'
          : 'bg-zinc-100 text-zinc-950 dark:bg-black dark:text-white';

    return (
      <section
        ref={ref}
        aria-label="Editorial brand poster grid"
        data-theme={theme}
        className={cn(
          'w-full max-w-[920px] mx-auto p-3 sm:p-5 md:p-7 antialiased select-none',
          frameThemeClasses,
          className
        )}
        style={{
          fontFamily:
            '"Inter", "Plus Jakarta Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',
        }}
        {...rest}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-[6px]">
          {cards.map((card) => {
            const isSelected = selectedId === card.id;

            const commonButtonClasses = cn(
              'group relative aspect-square w-full overflow-hidden text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#FD601D]',
              theme === 'dark'
                ? 'focus-visible:ring-offset-black'
                : theme === 'light'
                  ? 'focus-visible:ring-offset-zinc-100'
                  : 'focus-visible:ring-offset-zinc-100 dark:focus-visible:ring-offset-black',
              interactive && 'cursor-pointer',
              isSelected && 'ring-2 ring-white/90'
            );

            if (card.variant === 'molecule') {
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(card)}
                  onMouseMove={(e) => handleMatrixMove(card.id, e)}
                  onMouseLeave={() => handleMatrixLeave(card.id)}
                  className={cn(commonButtonClasses, 'bg-[#181717] text-[#FAFAFA]')}
                >
                  <DotMatrixBackdrop
                    patternId={`${uid}-hex-${card.id}`}
                    activeDots={MOLECULE_DOTS}
                    accentColor={accentColor}
                    hoverCell={hoverDots[card.id] ?? null}
                    reducedMotion={reducedMotion}
                  />
                  <div className="relative z-10 flex h-full flex-col justify-between p-[6.5%]">
                    <h3 className="whitespace-pre-line text-[clamp(1.25rem,2.6vw,1.62rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[#FAFAFA]">
                      {card.headline}
                    </h3>
                    <div className="flex items-center justify-between text-[9px] font-medium tracking-[-0.01em] text-[#FAFAFA]/90">
                      <span>{brandTag}</span>
                      {card.showCopyright && <span>{copyright}</span>}
                    </div>
                  </div>
                </button>
              );
            }

            if (card.variant === 'open-house') {
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(card)}
                  className={cn(commonButtonClasses, 'bg-[#181717] text-[#FAFAFA] flex flex-col')}
                >
                  <div className="relative w-full h-[69.3%] overflow-hidden">
                    <FlutedGlassScene uid={`${uid}-flute-${card.id}`} imageUrl={card.imageUrl} />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-3">
                      <p className="text-center text-[10.5px] sm:text-[11px] font-medium tracking-[-0.01em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                        {card.headline}
                        {card.coordinates ? ` ${card.coordinates}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="relative flex flex-1 flex-col justify-between bg-[#181717] px-[6.5%] pt-[5%] pb-[6%]">
                    <DotMatrixBackdrop
                      patternId={`${uid}-hex-${card.id}`}
                      accentColor={accentColor}
                      reducedMotion={reducedMotion}
                    />
                    <div className="relative z-10 flex items-start justify-between gap-2 text-[9.5px] sm:text-[10px] leading-[1.28] text-[#FAFAFA]">
                      {(card.meta ?? []).map((item) => (
                        <div key={item.label} className="flex flex-col">
                          <span className="font-normal text-[#FAFAFA]/85">{item.label}</span>
                          <span className="font-medium tabular-nums text-[#FAFAFA]">
                            {item.value}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="relative z-10 flex items-center justify-between text-[9px] font-medium tracking-[-0.01em] text-[#FAFAFA]/90">
                      <span>{brandTag}</span>
                      {card.showCopyright && <span>{copyright}</span>}
                    </div>
                  </div>
                </button>
              );
            }

            if (card.variant === 'hiring-eye') {
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(card)}
                  onMouseMove={handleEyeMove}
                  onMouseLeave={() => setEyeOffset({ x: 0, y: 0 })}
                  className={cn(commonButtonClasses, 'text-[#111111]')}
                  style={{ backgroundColor: accentColor }}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 280 280"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <g>
                      <path
                        d="M 54 205 C 118 132 214 118 286 156 L 286 254 C 214 292 118 278 54 205 Z"
                        fill="#111111"
                      />
                      <circle cx="206" cy="205" r="54" fill="#FAFAFA" />
                      <g
                        style={{
                          transform: `translate(${eyeOffset.x}px, ${eyeOffset.y}px)`,
                          transition: reducedMotion
                            ? 'none'
                            : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      >
                        <circle cx="206" cy="205" r="30" fill="#111111" />
                        <circle cx="194" cy="193" r="6" fill="#FAFAFA" />
                      </g>
                    </g>
                  </svg>

                  <div className="relative z-10 flex h-full flex-col justify-between p-[6.5%]">
                    <h3 className="whitespace-pre-line text-[clamp(1.22rem,2.5vw,1.56rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]">
                      {card.headline}
                    </h3>
                    <div className="flex items-center justify-between text-[9px] font-medium tracking-[-0.01em] text-[#111111]">
                      <span>{brandTag}</span>
                      {card.showCopyright && <span>{copyright}</span>}
                    </div>
                  </div>
                </button>
              );
            }

            if (card.variant === 'manifesto') {
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(card)}
                  className={cn(commonButtonClasses, 'text-[#111111]')}
                  style={{ backgroundColor: accentColor }}
                >
                  <div className="relative z-10 flex h-full flex-col justify-between p-[6.5%]">
                    <p className="whitespace-pre-line text-[clamp(1.14rem,2.46vw,1.54rem)] font-medium leading-[1.03] tracking-[-0.032em] text-[#111111]">
                      {card.headline}
                    </p>
                    <div className="flex items-center justify-between text-[9px] font-medium tracking-[-0.01em] text-[#111111]">
                      <span>{brandTag}</span>
                      {card.showCopyright && <span>{copyright}</span>}
                    </div>
                  </div>
                </button>
              );
            }

            if (card.variant === 'wavelength') {
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(card)}
                  onMouseMove={(e) => handleMatrixMove(card.id, e)}
                  onMouseLeave={() => handleMatrixLeave(card.id)}
                  className={cn(commonButtonClasses, 'bg-[#181717] text-[#FAFAFA]')}
                >
                  <DotMatrixBackdrop
                    patternId={`${uid}-hex-${card.id}`}
                    activeDots={WAVELENGTH_DOTS}
                    accentColor={accentColor}
                    hoverCell={hoverDots[card.id] ?? null}
                    reducedMotion={reducedMotion}
                  />
                  <div className="relative z-10 flex h-full flex-col justify-between p-[6.5%]">
                    <h3 className="whitespace-pre-line text-[clamp(1.22rem,2.5vw,1.56rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[#FAFAFA]">
                      {card.headline}
                    </h3>
                    <div className="flex items-center justify-between text-[9px] font-medium tracking-[-0.01em] text-[#FAFAFA]">
                      <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">{brandTag}</span>
                      {card.showCopyright && <span>{copyright}</span>}
                    </div>
                  </div>
                </button>
              );
            }

            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelect(card)}
                className={cn(commonButtonClasses, 'text-[#111111]')}
                style={{ backgroundColor: accentColor }}
              >
                <GalleryPlinthScene
                  uid={`${uid}-plinth-${card.id}`}
                  accentColor={accentColor}
                  imageUrl={card.imageUrl}
                />
                <div className="relative z-10 flex h-full flex-col justify-between p-[6.5%]">
                  <div className="space-y-4">
                    <h3 className="whitespace-pre-line text-[clamp(1.2rem,2.45vw,1.52rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]">
                      {card.headline}
                    </h3>
                    {card.subheadline && (
                      <p className="whitespace-pre-line text-[clamp(1.18rem,2.4vw,1.48rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#111111] tabular-nums">
                        {card.subheadline}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[9px] font-medium tracking-[-0.01em] text-[#111111]">
                    <span>{brandTag}</span>
                    {card.showCopyright && <span>{copyright}</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }
);

EditorialPosterGrid.displayName = 'EditorialPosterGrid';

export const component = EditorialPosterGrid;
export const Component = EditorialPosterGrid;
export default EditorialPosterGrid;