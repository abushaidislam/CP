'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type ShipOrderStatus = 'idle' | 'shipping' | 'shipped';
export type ShipOrderSize = 'sm' | 'md' | 'lg';
export type ShipOrderSpeed = 'slow' | 'normal' | 'fast';

type AnimationStage =
  | 'idle'
  | 'appear'
  | 'doors-open'
  | 'loading'
  | 'doors-close'
  | 'road-appear'
  | 'driving'
  | 'exited'
  | 'shipped';

export interface ShipOrderButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> {
  /** Label shown in the initial idle state. */
  idleLabel?: string;
  /** Label shown in the final confirmation state. */
  shippedLabel?: string;
  /** Controlled lifecycle status. */
  status?: ShipOrderStatus;
  /** Initial uncontrolled status. */
  defaultStatus?: ShipOrderStatus;
  /** Called whenever status changes between idle, shipping, and shipped. */
  onStatusChange?: (status: ShipOrderStatus) => void;
  /** Called immediately when shipping begins. */
  onShip?: () => void;
  /** Called when the 9-stage animation completes and reaches the shipped state. */
  onComplete?: () => void;
  /** Optional click handler invoked alongside the ship trigger. */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  /** Button size preset. */
  size?: ShipOrderSize;
  /** Playback speed multiplier for the 9-stage sequence. */
  speed?: ShipOrderSpeed;
  /** Primary cab accent color (hex). Defaults to vivid delivery blue. */
  cabColor?: string;
  /** Allows clicking the shipped button to reset back to idle. */
  allowReplay?: boolean;
  /** Optional delay (ms) after completion before automatically resetting to idle. 0 disables auto-reset. */
  autoResetDelay?: number;
}

const SPEED_MULTIPLIER: Record<ShipOrderSpeed, number> = {
  slow: 1.35,
  normal: 1,
  fast: 0.7,
};

const SIZE_CONFIG: Record<
  ShipOrderSize,
  {
    width: number;
    height: number;
    textClass: string;
    scale: number;
  }
> = {
  sm: { width: 196, height: 54, textClass: 'text-sm', scale: 0.86 },
  md: { width: 228, height: 64, textClass: 'text-base', scale: 1 },
  lg: { width: 264, height: 74, textClass: 'text-lg', scale: 1.14 },
};

const STAGE_DELAYS_MS: ReadonlyArray<{ stage: AnimationStage; at: number }> = [
  { stage: 'appear', at: 0 },
  { stage: 'doors-open', at: 320 },
  { stage: 'loading', at: 620 },
  { stage: 'doors-close', at: 1020 },
  { stage: 'road-appear', at: 1300 },
  { stage: 'driving', at: 1680 },
  { stage: 'exited', at: 2480 },
  { stage: 'shipped', at: 2720 },
];

function sanitizeHexColor(input: string | undefined, fallback: string): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function shadeHex(hex: string, amount: number): string {
  let clean = hex.replace('#', '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const ShipOrderButton = React.forwardRef<HTMLButtonElement, ShipOrderButtonProps>(
  (
    {
      idleLabel = 'Ship Order',
      shippedLabel = 'Order Shipped',
      status: controlledStatus,
      defaultStatus = 'idle',
      onStatusChange,
      onShip,
      onComplete,
      onClick,
      size = 'md',
      speed = 'normal',
      cabColor = '#2563EB',
      allowReplay = true,
      autoResetDelay = 0,
      disabled = false,
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const rawId = React.useId();
    const uid = React.useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);

    const isControlled = controlledStatus !== undefined;
    const [uncontrolledStatus, setUncontrolledStatus] =
      React.useState<ShipOrderStatus>(defaultStatus);
    const activeStatus = isControlled ? controlledStatus : uncontrolledStatus;

    const [stage, setStage] = React.useState<AnimationStage>(() =>
      activeStatus === 'shipped'
        ? 'shipped'
        : activeStatus === 'shipping'
          ? 'appear'
          : 'idle'
    );

    const timersRef = React.useRef<number[]>([]);

    const clearAllTimers = React.useCallback(() => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    }, []);

    const updateStatus = React.useCallback(
      (next: ShipOrderStatus) => {
        if (!isControlled) {
          setUncontrolledStatus(next);
        }
        onStatusChange?.(next);
      },
      [isControlled, onStatusChange]
    );

    const runSequence = React.useCallback(() => {
      clearAllTimers();

      if (prefersReducedMotion) {
        setStage('shipped');
        updateStatus('shipped');
        onComplete?.();
        if (autoResetDelay > 0) {
          const resetId = window.setTimeout(() => {
            setStage('idle');
            updateStatus('idle');
          }, autoResetDelay);
          timersRef.current.push(resetId);
        }
        return;
      }

      const mult = SPEED_MULTIPLIER[speed] ?? 1;

      STAGE_DELAYS_MS.forEach(({ stage: nextStage, at }) => {
        const delay = Math.round(at * mult);
        if (delay === 0) {
          setStage(nextStage);
          return;
        }
        const id = window.setTimeout(() => {
          setStage(nextStage);
          if (nextStage === 'shipped') {
            updateStatus('shipped');
            onComplete?.();
            if (autoResetDelay > 0) {
              const resetId = window.setTimeout(() => {
                setStage('idle');
                updateStatus('idle');
              }, autoResetDelay);
              timersRef.current.push(resetId);
            }
          }
        }, delay);
        timersRef.current.push(id);
      });
    }, [autoResetDelay, clearAllTimers, onComplete, prefersReducedMotion, speed, updateStatus]);

    React.useEffect(() => {
      if (!isControlled) return;
      if (controlledStatus === 'idle') {
        clearAllTimers();
        setStage('idle');
      } else if (controlledStatus === 'shipped') {
        clearAllTimers();
        setStage('shipped');
      } else if (controlledStatus === 'shipping' && (stage === 'idle' || stage === 'shipped')) {
        runSequence();
      }
    }, [clearAllTimers, controlledStatus, isControlled, runSequence, stage]);

    React.useEffect(() => {
      return () => clearAllTimers();
    }, [clearAllTimers]);

    const handleClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
      onClick?.(event);
      if (event.defaultPrevented || disabled) return;

      if (activeStatus === 'shipping') return;

      if (activeStatus === 'shipped') {
        if (!allowReplay) return;
        clearAllTimers();
        setStage('idle');
        updateStatus('idle');
        return;
      }

      updateStatus('shipping');
      onShip?.();
      runSequence();
    };

    const config = SIZE_CONFIG[size] ?? SIZE_CONFIG.md;
    const mult = SPEED_MULTIPLIER[speed] ?? 1;
    const safeCab = sanitizeHexColor(cabColor, '#2563EB');
    const cabLight = shadeHex(safeCab, 28);
    const cabDark = shadeHex(safeCab, -36);

    const isAnimating = activeStatus === 'shipping';
    const showScene =
      stage === 'appear' ||
      stage === 'doors-open' ||
      stage === 'loading' ||
      stage === 'doors-close' ||
      stage === 'road-appear' ||
      stage === 'driving' ||
      stage === 'exited';

    const doorsOpen = stage === 'doors-open' || stage === 'loading';
    const roadVisible = stage === 'road-appear' || stage === 'driving' || stage === 'exited';
    const headlightsOn = stage === 'driving' || stage === 'exited';

    // Horizontal coordinates in the base 228x64 scene coordinate system:
    // - Loading stance: truckX = 48 (trailer rear edge at x=104px, cab front at x=177.5px)
    // - Road stance: truckX = -22 (trailer rear edge at x=34px, cab front at x=107.5px)
    // - Drive exit: truckX = 220 (trailer rear edge at x=276px, fully outside 228px pill)
    const truckX =
      stage === 'road-appear'
        ? -22
        : stage === 'driving' || stage === 'exited'
          ? 220
          : 48;

    const truckTransition =
      stage === 'driving' || stage === 'exited'
        ? { duration: 0.8 * mult, ease: [0.45, 0.02, 0.22, 1] as const }
        : stage === 'road-appear'
          ? { duration: 0.36 * mult, ease: [0.22, 1, 0.36, 1] as const }
          : { duration: 0.28 * mult, ease: [0.22, 1, 0.36, 1] as const };

    // Box 26x26px at x = -56 -> center at 58px (spans 45px..71px), giving 33px clearance to trailer rear
    const boxVisible = stage === 'appear' || stage === 'doors-open' || stage === 'loading';
    const boxX = stage === 'loading' ? 14 : -56;
    const boxScale = stage === 'loading' ? 0.84 : 1;
    const boxOpacity = stage === 'loading' ? 0 : 1;

    const liveAnnouncement =
      activeStatus === 'shipping'
        ? 'Shipping order'
        : activeStatus === 'shipped'
          ? shippedLabel
          : '';

    return (
      <motion.button
        ref={ref}
        type="button"
        disabled={disabled}
        aria-busy={isAnimating}
        aria-label={
          activeStatus === 'shipped'
            ? allowReplay
              ? `${shippedLabel}. Activate to reset.`
              : shippedLabel
            : activeStatus === 'shipping'
              ? 'Shipping order'
              : idleLabel
        }
        onClick={handleClick}
        whileTap={
          activeStatus === 'idle' && !disabled && !prefersReducedMotion
            ? { scale: 0.97 }
            : undefined
        }
        transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: config.width,
          height: config.height,
          ...style,
        }}
        className={cn(
          'relative inline-flex select-none items-center justify-center overflow-hidden rounded-full border border-transparent bg-black font-sans font-medium tracking-tight text-white tabular-nums shadow-sm transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 dark:border-border dark:bg-black dark:text-white',
          activeStatus === 'shipping' ? 'cursor-default' : 'cursor-pointer',
          className
        )}
        {...(rest as React.ComponentProps<typeof motion.button>)}
      >
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </span>

        {/* Idle Label (Variant 1) */}
        <AnimatePresence mode="wait" initial={false}>
          {stage === 'idle' && (
            <motion.span
              key="idle-label"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.2 * mult, ease: [0.22, 1, 0.36, 1] }}
              className={cn('relative z-10 whitespace-nowrap leading-none', config.textClass)}
            >
              {idleLabel}
            </motion.span>
          )}
        </AnimatePresence>

        {/* Animated Delivery Scene (Variants 2-8) */}
        <AnimatePresence>
          {showScene && (
            <motion.div
              key="delivery-scene"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 * mult, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div
                className="relative flex items-center justify-center"
                style={{
                  width: 228,
                  height: 64,
                  transform: `scale(${config.scale})`,
                  transformOrigin: 'center center',
                }}
              >
                {/* Horizontal White Dashed Road Line (Variants 6-8) */}
                <motion.svg
                  width="228"
                  height="64"
                  viewBox="0 0 228 64"
                  fill="none"
                  className="absolute inset-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: roadVisible ? 1 : 0 }}
                  transition={{ duration: 0.24 * mult, ease: 'easeOut' }}
                >
                  <motion.line
                    x1="12"
                    y1="32"
                    x2="216"
                    y2="32"
                    stroke="#FFFFFF"
                    strokeOpacity="0.82"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeDasharray="10 10"
                    initial={{ strokeDashoffset: 0 }}
                    animate={{
                      strokeDashoffset: stage === 'driving' || stage === 'exited' ? 40 : 0,
                    }}
                    transition={{
                      duration: 0.8 * mult,
                      ease: 'linear',
                    }}
                  />
                </motion.svg>

                {/* Kraft Cardboard Box 26x26px (#F3D9B2) (Variants 2-4) */}
                {boxVisible && (
                  <motion.div
                    className="absolute z-10 flex items-center justify-center"
                    initial={{ x: -72, opacity: 0, scale: 0.85 }}
                    animate={{
                      x: boxX,
                      opacity: boxOpacity,
                      scale: boxScale,
                    }}
                    transition={{
                      duration: stage === 'loading' ? 0.38 * mult : 0.26 * mult,
                      ease: stage === 'loading' ? [0.4, 0, 0.2, 1] : [0.22, 1, 0.36, 1],
                    }}
                  >
                    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                      <defs>
                        <linearGradient
                          id={`${uid}-box-fill`}
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="26"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop offset="0%" stopColor="#F7E3C3" />
                          <stop offset="50%" stopColor="#F3D9B2" />
                          <stop offset="100%" stopColor="#E4C18E" />
                        </linearGradient>
                      </defs>
                      <rect
                        x="0.5"
                        y="0.5"
                        width="25"
                        height="25"
                        rx="2.5"
                        fill={`url(#${uid}-box-fill)`}
                        stroke="#D3AB76"
                        strokeWidth="0.75"
                      />
                      {/* Horizontal kraft packing tape strip */}
                      <rect
                        x="0.8"
                        y="10.2"
                        width="24.4"
                        height="5.6"
                        fill="#B6854E"
                        fillOpacity="0.88"
                      />
                      <line
                        x1="1"
                        y1="13"
                        x2="25"
                        y2="13"
                        stroke="#8F6334"
                        strokeOpacity="0.45"
                        strokeWidth="0.75"
                      />
                    </svg>
                  </motion.div>
                )}

                {/* Top-Down Delivery Truck (Variants 2-8) */}
                <motion.div
                  className="absolute z-20 flex items-center justify-center"
                  initial={{ x: 74, opacity: 0 }}
                  animate={{ x: truckX, opacity: 1 }}
                  transition={truckTransition}
                >
                  <svg
                    width="156"
                    height="56"
                    viewBox="0 0 156 56"
                    fill="none"
                    className="overflow-visible"
                  >
                    <defs>
                      {/* Cylindrical vertical shading on white trailer roof */}
                      <linearGradient
                        id={`${uid}-trailer`}
                        x1="0"
                        y1="13"
                        x2="0"
                        y2="43"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#CFD5DE" />
                        <stop offset="22%" stopColor="#F8FAFC" />
                        <stop offset="50%" stopColor="#FFFFFF" />
                        <stop offset="78%" stopColor="#F1F5F9" />
                        <stop offset="100%" stopColor="#C4CBD6" />
                      </linearGradient>

                      {/* Vivid blue cab shading */}
                      <linearGradient
                        id={`${uid}-cab`}
                        x1="0"
                        y1="15"
                        x2="0"
                        y2="41"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor={cabDark} />
                        <stop offset="30%" stopColor={cabLight} />
                        <stop offset="55%" stopColor={safeCab} />
                        <stop offset="100%" stopColor={cabDark} />
                      </linearGradient>

                      {/* Translucent yellow headlight beam gradient */}
                      <linearGradient
                        id={`${uid}-beam`}
                        x1="93"
                        y1="0"
                        x2="152"
                        y2="0"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.62" />
                        <stop offset="45%" stopColor="#FDE047" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Headlight Beams (Variants 7-8) */}
                    <motion.g
                      initial={{ opacity: 0 }}
                      animate={{ opacity: headlightsOn ? 1 : 0 }}
                      transition={{ duration: 0.18 * mult, ease: 'easeOut' }}
                    >
                      <polygon
                        points="93,18.5 152,6 152,27"
                        fill={`url(#${uid}-beam)`}
                      />
                      <polygon
                        points="93,37.5 152,29 152,50"
                        fill={`url(#${uid}-beam)`}
                      />
                    </motion.g>

                    {/* Top Rear Trailer Door (hinged at 20, 13 -> swings outward up-left) */}
                    <g transform="translate(20, 13)">
                      <motion.g
                        style={{ transformOrigin: '0px 0px' }}
                        initial={{ rotate: 0 }}
                        animate={{ rotate: doorsOpen ? 115 : 0 }}
                        transition={{ duration: 0.26 * mult, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <rect
                          x="-2.4"
                          y="0"
                          width="2.4"
                          height="14.5"
                          rx="1"
                          fill="#E8EDF3"
                        />
                      </motion.g>
                    </g>

                    {/* Bottom Rear Trailer Door (hinged at 20, 43 -> swings outward down-left) */}
                    <g transform="translate(20, 43)">
                      <motion.g
                        style={{ transformOrigin: '0px 0px' }}
                        initial={{ rotate: 0 }}
                        animate={{ rotate: doorsOpen ? -115 : 0 }}
                        transition={{ duration: 0.26 * mult, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <rect
                          x="-2.4"
                          y="-14.5"
                          width="2.4"
                          height="14.5"
                          rx="1"
                          fill="#E8EDF3"
                        />
                      </motion.g>
                    </g>

                    {/* Trailer Body */}
                    <rect
                      x="20"
                      y="13"
                      width="50"
                      height="30"
                      rx="2.5"
                      fill={`url(#${uid}-trailer)`}
                    />
                    {/* Subtle roof rib highlight */}
                    <line
                      x1="24"
                      y1="28"
                      x2="66"
                      y2="28"
                      stroke="#FFFFFF"
                      strokeOpacity="0.6"
                      strokeWidth="1"
                    />

                    {/* Hitch Connector */}
                    <rect x="70" y="23" width="4" height="10" rx="1" fill="#475569" />

                    {/* Side-View Mirrors */}
                    <rect x="81" y="11.5" width="3.5" height="4" rx="1.2" fill={safeCab} />
                    <rect x="81" y="40.5" width="3.5" height="4" rx="1.2" fill={safeCab} />

                    {/* Cab Body */}
                    <path
                      d="M73 16.5 C73 15.1 74.1 14 75.5 14 H86.5 C90.4 14 93.5 17.1 93.5 21 V35 C93.5 38.9 90.4 42 86.5 42 H75.5 C74.1 42 73 40.9 73 39.5 Z"
                      fill={`url(#${uid}-cab)`}
                    />

                    {/* Curved Dark Windshield */}
                    <path
                      d="M83 17.2 C85.8 17.5 87.8 21.8 87.8 28 C87.8 34.2 85.8 38.5 83 38.8 L80.8 37.2 C82.5 35.1 83.2 31.8 83.2 28 C83.2 24.2 82.5 20.9 80.8 18.8 Z"
                      fill="#111827"
                    />
                    {/* Windshield specular glint */}
                    <path
                      d="M84.3 19.6 C85.4 21.6 86 24.6 86 28"
                      stroke="#94A3B8"
                      strokeOpacity="0.45"
                      strokeWidth="0.9"
                      strokeLinecap="round"
                    />

                    {/* Front Headlights */}
                    <rect x="91.6" y="16.8" width="2.2" height="3.6" rx="1" fill="#FEF08A" />
                    <rect x="91.6" y="35.6" width="2.2" height="3.6" rx="1" fill="#FEF08A" />
                  </svg>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Final Confirmation State (Variant 9: Checkmark + Order Shipped) */}
        <AnimatePresence mode="wait" initial={false}>
          {stage === 'shipped' && (
            <motion.span
              key="shipped-label"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.24 * mult, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'relative z-10 inline-flex items-center gap-2 whitespace-nowrap leading-none',
                config.textClass
              )}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <motion.path
                  d="M3.75 9.5L7.25 13L14.25 5.5"
                  stroke="#6EE76B"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{
                    pathLength: prefersReducedMotion ? 1 : 0,
                    opacity: prefersReducedMotion ? 1 : 0.4,
                  }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.32 * mult, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <span>{shippedLabel}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    );
  }
);

ShipOrderButton.displayName = 'ShipOrderButton';

export { ShipOrderButton };
export const component = ShipOrderButton;
export const Component = ShipOrderButton;
export default ShipOrderButton;