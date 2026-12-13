'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type EquipmentVisualVariant =
  | 'motor-grader'
  | 'air-compressor'
  | 'telehandler';

export interface EquipmentItem {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  imageAlt?: string;
  visualVariant?: EquipmentVisualVariant;
}

export interface EquipmentProductCardsProps
  extends React.HTMLAttributes<HTMLElement> {
  items?: EquipmentItem[];
  showHeader?: boolean;
  eyebrow?: string;
  heading?: string;
  openBadgeLabel?: string;
  closeButtonLabel?: string;
  activeId?: string | null;
  defaultActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
}

interface OriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const DEFAULT_EQUIPMENT_ITEMS: EquipmentItem[] = [
  {
    id: 'motor-grader',
    title: 'Motor Grader',
    description:
      'Precision earthmoving machinery engineered with an articulated frame and hydraulic moldboard to grade haul roads, level mine pads, and maintain smooth surface drainage across heavy-duty sites.',
    visualVariant: 'motor-grader',
    imageAlt: 'Yellow heavy-duty industrial motor grader on dark studio surface',
  },
  {
    id: 'air-compressor',
    title: 'Air Compressor',
    description:
      'Essential equipment that supplies compressed air for pneumatic tools, drilling systems, and auxiliary site services—supporting continuous operation across demanding industrial stages.',
    visualVariant: 'air-compressor',
    imageAlt: 'Safety-orange industrial skid-mounted air compressor on dark studio surface',
  },
  {
    id: 'telehandler',
    title: 'Telehandler',
    description:
      'Versatile material-handling units with extendable booms designed to lift, move, and position heavy components in restricted spaces. Commonly used for assembly, maintenance, and logistics support.',
    visualVariant: 'telehandler',
    imageAlt: 'Amber telescopic material handler with pallet forks on dark studio surface',
  },
];

const OPEN_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const CLOSE_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

function EquipmentIllustration({
  variant,
  uid,
  className,
}: {
  variant: EquipmentVisualVariant;
  uid: string;
  className?: string;
}) {
  if (variant === 'air-compressor') {
    return (
      <svg
        viewBox="0 0 420 290"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('w-full h-full select-none', className)}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`${uid}-ac-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.92" />
            <stop offset="70%" stopColor="#000000" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-ac-orange-left`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff5a1f" />
            <stop offset="52%" stopColor="#ea4408" />
            <stop offset="100%" stopColor="#b82e00" />
          </linearGradient>
          <linearGradient id={`${uid}-ac-orange-top`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ff6d33" />
            <stop offset="100%" stopColor="#d93b04" />
          </linearGradient>
          <linearGradient id={`${uid}-ac-steel`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9ca3af" />
            <stop offset="45%" stopColor="#6b7280" />
            <stop offset="100%" stopColor="#4b5563" />
          </linearGradient>
          <linearGradient id={`${uid}-ac-cavity`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#141416" />
            <stop offset="100%" stopColor="#27272a" />
          </linearGradient>
        </defs>

        <ellipse cx="212" cy="252" rx="164" ry="24" fill={`url(#${uid}-ac-shadow)`} />
        <path d="M62 84 L198 46 L354 68 L218 102 Z" fill={`url(#${uid}-ac-orange-top)`} />
        <path d="M62 84 L208 56 L208 242 L62 198 Z" fill={`url(#${uid}-ac-orange-left)`} />

        <line x1="112" y1="74" x2="112" y2="213" stroke="#992300" strokeWidth="2" />
        <line x1="162" y1="65" x2="162" y2="228" stroke="#992300" strokeWidth="2" />
        <line x1="114" y1="74" x2="114" y2="213" stroke="#ff824d" strokeWidth="0.8" strokeOpacity="0.45" />

        <rect x="103" y="138" width="5" height="14" rx="1.5" fill="#27272a" />
        <rect x="153" y="134" width="5" height="16" rx="1.5" fill="#27272a" />
        <rect x="74" y="112" width="18" height="4" rx="1" fill="#ffd4c2" fillOpacity="0.85" />

        <path d="M118 190 L152 200 L152 222 L118 212 Z" fill="#18181b" stroke="#7c1d00" strokeWidth="1.5" />
        <path d="M208 56 L354 70 L346 218 L208 242 Z" fill="#c93604" />
        <path d="M220 72 L342 82 L336 206 L220 226 Z" fill={`url(#${uid}-ac-cavity)`} />

        <path
          d="M224 78 L296 86 L296 208 L224 220 Z"
          fill={`url(#${uid}-ac-steel)`}
          stroke="#374151"
          strokeWidth="1.5"
        />
        <line x1="226" y1="80" x2="226" y2="218" stroke="#d1d5db" strokeWidth="1.2" strokeOpacity="0.55" />

        <rect x="236" y="102" width="22" height="14" rx="2" fill="#111827" stroke="#374151" strokeWidth="1" />
        <rect x="239" y="105" width="10" height="3" rx="0.8" fill="#38bdf8" fillOpacity="0.85" />
        <circle cx="272" cy="109" r="5" fill="#1f2937" stroke="#e5e7eb" strokeWidth="1" />
        <circle cx="272" cy="126" r="4" fill="#dc2626" />
        <circle cx="256" cy="126" r="3.5" fill="#18181b" />
        <circle cx="242" cy="126" r="3.5" fill="#22c55e" />

        <ellipse cx="316" cy="158" rx="18" ry="28" fill="#18181b" stroke="#3f3f46" strokeWidth="2.5" />
        <ellipse cx="314" cy="158" rx="11" ry="18" fill="#09090b" stroke="#52525b" strokeWidth="1.5" />
        <circle cx="313" cy="158" r="4" fill="#71717a" />

        <path d="M204 56 L216 56 L216 242 L204 242 Z" fill="#ff6a2b" />
        <rect x="208" y="88" width="4" height="34" rx="1" fill="#ffffff" fillOpacity="0.8" />

        <path d="M60 198 L208 242 L348 218 L348 226 L208 250 L60 206 Z" fill="#8f2400" />
      </svg>
    );
  }

  if (variant === 'telehandler') {
    return (
      <svg
        viewBox="0 0 420 290"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('w-full h-full select-none', className)}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`${uid}-th-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.92" />
            <stop offset="72%" stopColor="#000000" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-th-amber`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id={`${uid}-th-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#64748b" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#1e293b" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <ellipse cx="255" cy="252" rx="135" ry="20" fill={`url(#${uid}-th-shadow)`} />

        <path d="M42 146 L118 146 L118 152 L42 150 Z" fill="#27272a" stroke="#52525b" strokeWidth="1" />
        <path d="M58 134 L134 134 L134 140 L58 138 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="1" />
        <path d="M112 96 L154 96 L154 152 L112 152 Z" fill="#18181b" stroke="#52525b" strokeWidth="2.5" />
        <line x1="126" y1="96" x2="126" y2="152" stroke="#3f3f46" strokeWidth="3" />
        <line x1="140" y1="96" x2="140" y2="152" stroke="#3f3f46" strokeWidth="3" />

        <path
          d="M148 92 L176 74 L354 166 L340 190 L166 106 L148 118 Z"
          fill={`url(#${uid}-th-amber)`}
          stroke="#92400e"
          strokeWidth="1.5"
        />
        <path d="M178 86 L342 168 L335 178 L173 96 Z" fill="#fde68a" fillOpacity="0.28" />
        <line x1="186" y1="118" x2="262" y2="154" stroke="#9ca3af" strokeWidth="5" strokeLinecap="round" />
        <line x1="205" y1="127" x2="274" y2="160" stroke="#27272a" strokeWidth="8" strokeLinecap="round" />

        <path d="M254 158 L368 164 L378 214 L250 226 Z" fill={`url(#${uid}-th-amber)`} />
        <path d="M262 178 L364 182 L368 206 L258 214 Z" fill="#18181b" />
        <rect x="274" y="186" width="52" height="12" rx="2" fill="#f59e0b" />
        <rect x="282" y="190" width="24" height="4" rx="1" fill="#18181b" />

        <path
          d="M188 158 C196 134 222 128 248 134 L268 156 L264 214 L182 212 Z"
          fill="#18181b"
          stroke="#3f3f46"
          strokeWidth="2"
        />
        <path
          d="M196 158 C203 140 222 135 242 140 L256 158 L252 192 L192 190 Z"
          fill={`url(#${uid}-th-glass)`}
          stroke="#64748b"
          strokeWidth="1.2"
        />
        <path d="M204 146 L228 144 L214 184 L198 182 Z" fill="#ffffff" fillOpacity="0.14" />

        <path d="M168 198 L368 194 L362 224 L168 228 Z" fill="#18181b" />

        <g transform="translate(338, 212)">
          <ellipse cx="0" cy="0" rx="28" ry="32" fill="#141416" stroke="#27272a" strokeWidth="4" />
          <ellipse cx="0" cy="0" rx="14" ry="16" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <circle cx="0" cy="0" r="6" fill="#18181b" />
        </g>

        <g transform="translate(182, 216)">
          <ellipse cx="0" cy="0" rx="27" ry="30" fill="#141416" stroke="#27272a" strokeWidth="4" />
          <ellipse cx="0" cy="0" rx="13" ry="15" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <circle cx="0" cy="0" r="5.5" fill="#18181b" />
        </g>

        <g transform="translate(262, 224)">
          <ellipse cx="0" cy="0" rx="31" ry="35" fill="#111113" stroke="#3f3f46" strokeWidth="4.5" />
          <ellipse cx="0" cy="0" rx="15" ry="17" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <circle cx="0" cy="0" r="6.5" fill="#18181b" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 420 290"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('w-full h-full select-none', className)}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-mg-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.92" />
          <stop offset="70%" stopColor="#000000" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-mg-yellow`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
        <linearGradient id={`${uid}-mg-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#64748b" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      <ellipse cx="210" cy="246" rx="170" ry="20" fill={`url(#${uid}-mg-shadow)`} />

      <path d="M342 184 L378 188 L382 214 L374 214 L372 195 L342 192 Z" fill="#eab308" />
      <path d="M366 194 L370 220 L364 220 L360 194 Z" fill="#ca8a04" />

      <path d="M256 144 L344 152 L348 202 L254 202 Z" fill={`url(#${uid}-mg-yellow)`} />
      <rect x="276" y="156" width="52" height="18" rx="2" fill="#18181b" />
      <line x1="282" y1="161" x2="322" y2="161" stroke="#3f3f46" strokeWidth="1.5" />
      <line x1="282" y1="166" x2="322" y2="166" stroke="#3f3f46" strokeWidth="1.5" />
      <rect x="304" y="122" width="6" height="26" rx="2" fill="#27272a" />

      <path d="M196 102 L252 104 L262 186 L186 186 Z" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
      <path
        d="M202 109 L246 110 L253 158 L194 158 Z"
        fill={`url(#${uid}-mg-glass)`}
        stroke="#475569"
        strokeWidth="1.2"
      />
      <line x1="224" y1="109" x2="226" y2="158" stroke="#18181b" strokeWidth="3" />
      <path d="M204 112 L220 112 L212 154 L198 154 Z" fill="#ffffff" fillOpacity="0.12" />

      <path
        d="M72 162 L152 146 L194 166 L194 184 L150 166 L76 180 Z"
        fill={`url(#${uid}-mg-yellow)`}
        stroke="#854d0e"
        strokeWidth="1.2"
      />
      <path d="M50 168 L74 162 L76 196 L52 198 Z" fill="#27272a" />

      <path
        d="M124 198 L244 204 L240 230 L120 222 Z"
        fill={`url(#${uid}-mg-yellow)`}
        stroke="#854d0e"
        strokeWidth="1.5"
      />
      <line x1="120" y1="222" x2="240" y2="230" stroke="#18181b" strokeWidth="3.5" />
      <line x1="158" y1="164" x2="152" y2="200" stroke="#9ca3af" strokeWidth="4" />
      <line x1="184" y1="170" x2="188" y2="202" stroke="#9ca3af" strokeWidth="4" />

      <g transform="translate(94, 212)">
        <ellipse cx="0" cy="0" rx="26" ry="30" fill="#141416" stroke="#27272a" strokeWidth="4" />
        <ellipse cx="0" cy="0" rx="13" ry="15" fill="#eab308" stroke="#854d0e" strokeWidth="2" />
        <circle cx="0" cy="0" r="5" fill="#18181b" />
      </g>

      <g transform="translate(274, 212)">
        <ellipse cx="0" cy="0" rx="25" ry="29" fill="#141416" stroke="#27272a" strokeWidth="4" />
        <ellipse cx="0" cy="0" rx="12" ry="14" fill="#eab308" stroke="#854d0e" strokeWidth="2" />
        <circle cx="0" cy="0" r="5" fill="#18181b" />
      </g>

      <g transform="translate(328, 212)">
        <ellipse cx="0" cy="0" rx="24" ry="28" fill="#141416" stroke="#27272a" strokeWidth="4" />
        <ellipse cx="0" cy="0" rx="12" ry="14" fill="#eab308" stroke="#854d0e" strokeWidth="2" />
        <circle cx="0" cy="0" r="5" fill="#18181b" />
      </g>
    </svg>
  );
}

function EquipmentMedia({
  item,
  uid,
  className,
}: {
  item: EquipmentItem;
  uid: string;
  className?: string;
}) {
  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.imageAlt ?? item.title}
        className={cn(
          'w-full h-full object-contain select-none pointer-events-none',
          className,
        )}
        draggable={false}
      />
    );
  }
  return (
    <EquipmentIllustration
      variant={item.visualVariant ?? 'motor-grader'}
      uid={`${uid}-${item.id}`}
      className={className}
    />
  );
}

interface EquipmentCardTileProps {
  item: EquipmentItem;
  uid: string;
  openBadgeLabel: string;
  isExpanded: boolean;
  siblingOffset: number;
  reducedMotion: boolean;
  onSelect: (id: string, cardEl: HTMLButtonElement) => void;
  registerButtonRef: (id: string, el: HTMLButtonElement | null) => void;
}

function EquipmentCardTile({
  item,
  uid,
  openBadgeLabel,
  isExpanded,
  siblingOffset,
  reducedMotion,
  onSelect,
  registerButtonRef,
}: EquipmentCardTileProps) {
  const [isHovered, setIsHovered] = useState(false);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 420, damping: 32, mass: 0.45 });
  const smoothY = useSpring(pointerY, { stiffness: 420, damping: 32, mass: 0.45 });

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (reducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      pointerX.set(e.clientX - rect.left);
      pointerY.set(e.clientY - rect.top);
    },
    [pointerX, pointerY, reducedMotion],
  );

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      pointerX.set(e.clientX - rect.left);
      pointerY.set(e.clientY - rect.top);
      setIsHovered(true);
    },
    [pointerX, pointerY],
  );

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  return (
    <motion.div
      animate={{
        x: reducedMotion ? 0 : siblingOffset,
        opacity: isExpanded ? 0 : siblingOffset !== 0 ? 0.35 : 1,
      }}
      transition={{
        duration: reducedMotion ? 0.01 : siblingOffset !== 0 ? 0.72 : 0.56,
        ease: siblingOffset !== 0 ? OPEN_EASE : CLOSE_EASE,
      }}
      className="flex flex-col min-w-0"
    >
      <button
        ref={(el) => registerButtonRef(item.id, el)}
        type="button"
        onClick={(e) => onSelect(item.id, e.currentTarget)}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        aria-expanded={isExpanded}
        aria-label={`Open ${item.title} details`}
        className={cn(
          'group relative w-full aspect-[1/0.92] rounded-[6px] bg-[#121212] dark:border dark:border-border overflow-hidden text-left',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'cursor-pointer',
        )}
      >
        <div
          className={cn(
            'w-full h-full flex items-center justify-center p-5 sm:p-7 transition-transform duration-500 ease-out',
            !reducedMotion && 'group-hover:scale-[1.04]',
          )}
        >
          <EquipmentMedia item={item} uid={`${uid}-card`} />
        </div>

        {!reducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{
              x: smoothX,
              y: smoothY,
            }}
            className="pointer-events-none absolute top-0 left-0 z-20 hidden sm:block"
          >
            <motion.div
              initial={false}
              animate={{
                opacity: isHovered && !isExpanded ? 1 : 0,
                scale: isHovered && !isExpanded ? 1 : 0.88,
              }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              <div className="-translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 rounded-[3px] bg-[#f7f7f7] px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-[0.08em] text-[#121212] shadow-md">
                <span>{openBadgeLabel}</span>
                <span
                  className="inline-block w-0 h-0 border-y-[3.5px] border-y-transparent border-l-[5px] border-l-[#121212]"
                  aria-hidden="true"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </button>

      <div className="mt-2 h-[20px] overflow-hidden select-none">
        <div
          className={cn(
            'flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            !reducedMotion && isHovered ? '-translate-y-1/2' : 'translate-y-0',
          )}
        >
          <span className="h-[20px] leading-[20px] text-xs sm:text-[13px] font-medium tracking-[-0.01em] text-muted-foreground">
            {item.title}
          </span>
          <span
            aria-hidden="true"
            className="h-[20px] leading-[20px] text-xs sm:text-[13px] font-medium tracking-[-0.01em] text-foreground"
          >
            {item.title}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

function CloseActionButton({
  label,
  onClick,
  buttonRef,
  reducedMotion,
}: {
  label: string;
  onClick: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  reducedMotion: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={`${label} details`}
      className={cn(
        'relative inline-flex items-center rounded-[5px] p-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.08em] cursor-pointer overflow-hidden',
        'transition-colors duration-200 ease-out',
        hovered
          ? 'bg-[#f27544] text-[#121212]'
          : 'bg-[#f7f7f7] text-[#121212]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#121212]',
      )}
    >
      <div className="flex items-center gap-2.5">
        <motion.span
          layout={!reducedMotion}
          transition={{ duration: 0.24, ease: OPEN_EASE }}
          className={cn('px-2 select-none', hovered ? 'order-2' : 'order-1')}
        >
          {label}
        </motion.span>
        <motion.span
          layout={!reducedMotion}
          transition={{ duration: 0.24, ease: OPEN_EASE }}
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#121212] text-[#f7f7f7]',
            hovered ? 'order-1' : 'order-2',
          )}
        >
          <X className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
        </motion.span>
      </div>
    </button>
  );
}

export const EquipmentProductCards = forwardRef<
  HTMLElement,
  EquipmentProductCardsProps
>(function EquipmentProductCards(
  {
    items = DEFAULT_EQUIPMENT_ITEMS,
    showHeader = true,
    eyebrow = 'OVER 300 MACHINES',
    heading = 'Our latest\ntechnology',
    openBadgeLabel = 'OPEN',
    closeButtonLabel = 'CLOSE',
    activeId: controlledActiveId,
    defaultActiveId = null,
    onActiveChange,
    className,
    ...rest
  },
  ref,
) {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);
  const reducedMotion = Boolean(useReducedMotion());

  const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string | null>(
    defaultActiveId,
  );
  const isControlled = controlledActiveId !== undefined;
  const activeId = isControlled ? controlledActiveId : uncontrolledActiveId;

  const [originRect, setOriginRect] = useState<OriginRect | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const cardButtonsRef = useRef(new Map<string, HTMLButtonElement>());
  const lastFocusedIdRef = useRef<string | null>(null);

  const registerButtonRef = useCallback(
    (id: string, el: HTMLButtonElement | null) => {
      if (el) {
        cardButtonsRef.current.set(id, el);
      } else {
        cardButtonsRef.current.delete(id);
      }
    },
    [],
  );

  const setActiveId = useCallback(
    (nextId: string | null) => {
      if (!isControlled) {
        setUncontrolledActiveId(nextId);
      }
      onActiveChange?.(nextId);
    },
    [isControlled, onActiveChange],
  );

  const handleSelect = useCallback(
    (id: string, cardEl: HTMLButtonElement) => {
      const stageEl = stageRef.current;
      if (stageEl) {
        const sRect = stageEl.getBoundingClientRect();
        const cRect = cardEl.getBoundingClientRect();
        setOriginRect({
          left: cRect.left - sRect.left,
          top: cRect.top - sRect.top,
          width: cRect.width,
          height: cRect.height,
        });
      }
      lastFocusedIdRef.current = id;
      setActiveId(id);
    },
    [setActiveId],
  );

  const handleClose = useCallback(() => {
    const returnId = activeId ?? lastFocusedIdRef.current;
    setActiveId(null);
    if (returnId) {
      requestAnimationFrame(() => {
        cardButtonsRef.current.get(returnId)?.focus();
      });
    }
  }, [activeId, setActiveId]);

  useEffect(() => {
    if (!activeId) return;
    const focusTimer = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = items.findIndex((it) => it.id === activeId);
        if (idx === -1) return;
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (idx + delta + items.length) % items.length;
        const nextItem = items[nextIdx];
        if (nextItem) {
          e.preventDefault();
          const btn = cardButtonsRef.current.get(nextItem.id);
          const stageEl = stageRef.current;
          if (btn && stageEl) {
            const sRect = stageEl.getBoundingClientRect();
            const cRect = btn.getBoundingClientRect();
            setOriginRect({
              left: cRect.left - sRect.left,
              top: cRect.top - sRect.top,
              width: cRect.width,
              height: cRect.height,
            });
          }
          lastFocusedIdRef.current = nextItem.id;
          setActiveId(nextItem.id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeId, handleClose, items, setActiveId]);

  const activeIndex = useMemo(
    () => (activeId ? items.findIndex((item) => item.id === activeId) : -1),
    [activeId, items],
  );
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null;

  const headingLines = useMemo(() => heading.split('\n'), [heading]);

  return (
    <section
      ref={ref}
      className={cn(
        'w-full bg-background text-foreground px-3 sm:px-4 py-8 sm:py-12',
        className,
      )}
      {...rest}
    >
      {showHeader && (
        <header className="mb-10 sm:mb-14 flex flex-col items-center text-center">
          {eyebrow && (
            <p className="mb-3 text-[10px] sm:text-[11px] font-mono font-medium uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
              {eyebrow}
            </p>
          )}
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.04em] leading-[0.98] text-foreground">
            {headingLines.map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < headingLines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </h2>
        </header>
      )}

      <div
        ref={stageRef}
        className="relative w-full overflow-hidden rounded-[6px]"
      >
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5"
          aria-hidden={Boolean(activeItem)}
        >
          {items.map((item, idx) => {
            let siblingOffset = 0;
            if (activeIndex >= 0 && idx !== activeIndex) {
              siblingOffset = idx < activeIndex ? -140 : 140;
            }
            return (
              <EquipmentCardTile
                key={item.id}
                item={item}
                uid={uid}
                openBadgeLabel={openBadgeLabel}
                isExpanded={activeId === item.id}
                siblingOffset={siblingOffset}
                reducedMotion={reducedMotion}
                onSelect={handleSelect}
                registerButtonRef={registerButtonRef}
              />
            );
          })}
        </div>

        <AnimatePresence>
          {activeItem && (
            <motion.div
              key={activeItem.id}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${uid}-detail-title`}
              aria-describedby={`${uid}-detail-desc`}
              initial={
                reducedMotion || !originRect
                  ? { opacity: 0 }
                  : {
                      left: originRect.left,
                      top: originRect.top,
                      width: originRect.width,
                      height: originRect.height,
                      opacity: 1,
                    }
              }
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : {
                      left: 0,
                      top: 0,
                      width: '100%',
                      height: '100%',
                      opacity: 1,
                    }
              }
              exit={
                reducedMotion || !originRect
                  ? { opacity: 0 }
                  : {
                      left: originRect.left,
                      top: originRect.top,
                      width: originRect.width,
                      height: originRect.height,
                      opacity: 1,
                    }
              }
              transition={{
                duration: reducedMotion ? 0.12 : 0.72,
                ease: OPEN_EASE,
              }}
              className="absolute inset-0 z-30 rounded-[6px] bg-[#121212] dark:border dark:border-border text-white overflow-hidden flex flex-col justify-between"
            >
              <motion.div
                initial={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reducedMotion ? 0 : -4 }}
                transition={{
                  duration: reducedMotion ? 0.08 : 0.28,
                  delay: reducedMotion ? 0 : 0.14,
                  ease: OPEN_EASE,
                }}
                className="absolute top-4 right-4 sm:top-5 sm:right-5 z-20"
              >
                <CloseActionButton
                  label={closeButtonLabel}
                  onClick={handleClose}
                  buttonRef={closeButtonRef}
                  reducedMotion={reducedMotion}
                />
              </motion.div>

              <div className="relative flex-1 grid grid-cols-1 md:grid-cols-12 items-center h-full px-6 sm:px-10 md:px-12 py-12 md:py-8 gap-6">
                <motion.div
                  initial={{ opacity: 0, x: reducedMotion ? 0 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: reducedMotion ? 0 : -14 }}
                  transition={{
                    duration: reducedMotion ? 0.08 : 0.42,
                    delay: reducedMotion ? 0 : 0.18,
                    ease: OPEN_EASE,
                  }}
                  className="md:col-span-5 flex flex-col justify-center z-10 max-w-md"
                >
                  <h3
                    id={`${uid}-detail-title`}
                    className="text-2xl sm:text-3xl md:text-[34px] font-semibold tracking-[-0.03em] leading-[1.08] text-white"
                  >
                    {activeItem.title}
                  </h3>
                  <p
                    id={`${uid}-detail-desc`}
                    className="mt-3 sm:mt-4 text-xs sm:text-[13px] md:text-sm leading-[1.55] text-[#8a8a8a]"
                  >
                    {activeItem.description}
                  </p>
                </motion.div>

                <motion.div
                  initial={{
                    scale: reducedMotion ? 1 : 0.84,
                    x: reducedMotion ? 0 : -24,
                    opacity: reducedMotion ? 1 : 0.9,
                  }}
                  animate={{
                    scale: 1,
                    x: 0,
                    opacity: 1,
                  }}
                  exit={{
                    scale: reducedMotion ? 1 : 0.84,
                    opacity: reducedMotion ? 0 : 0.85,
                  }}
                  transition={{
                    duration: reducedMotion ? 0.1 : 0.72,
                    ease: OPEN_EASE,
                  }}
                  className="md:col-span-7 flex items-end justify-end h-full max-h-[260px] sm:max-h-[320px] md:max-h-none"
                >
                  <div className="w-full max-w-[440px] md:max-w-[520px] aspect-[420/290] md:translate-y-4 md:translate-x-4">
                    <EquipmentMedia item={activeItem} uid={`${uid}-detail`} />
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
});

EquipmentProductCards.displayName = 'EquipmentProductCards';

export const component = EquipmentProductCards;
export const Component = EquipmentProductCards;
export default EquipmentProductCards;