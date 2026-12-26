'use client';

import * as React from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MechanicalDrumTheme = 'light' | 'dark' | 'auto';

export interface MechanicalDrumStepperProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Controlled quantity value. */
  value?: number;
  /** Uncontrolled initial quantity value. Defaults to `min`. */
  defaultValue?: number;
  /** Minimum selectable quantity. Defaults to `1`. */
  min?: number;
  /** Maximum selectable quantity. Defaults to `9`. */
  max?: number;
  /** Step increment for arrows, wheel, and keyboard. Defaults to `1`. */
  step?: number;
  /** Fires whenever the quantity changes. */
  onValueChange?: (value: number) => void;
  /** Fires when the primary action button is clicked. */
  onAddToCart?: (quantity: number) => void;
  /** Label shown on the primary action button. Defaults to `"Add To Cart"`. */
  actionLabel?: string;
  /** Show or hide the primary action label button area. Defaults to `true`. */
  showActionLabel?: boolean;
  /** Visual surface theme scoped via CSS custom properties. Defaults to `"light"`. */
  theme?: MechanicalDrumTheme;
  /** Disable stepper interaction and action button. */
  disabled?: boolean;
  /** Accessible label for the spinbutton control. Defaults to `"Quantity"`. */
  ariaLabel?: string;
}

const SLOT_PITCH = 48; // Scaled 0.5x from measured 96.73px at 720p
const DRUM_RADIUS = 23; // Half of 46px drum viewport height
const DRUM_ANGLE_PER_SLOT = 1.18; // Radians per integer slot on cylinder face
const SPRING_CONFIG = { stiffness: 104, damping: 15.2, mass: 1 }; // Exact QCLAY.mp4 curve fit (ζ=0.7478, ~2.9% overshoot)

// Module-level static noise grain URI for matte paper strip (zero live feTurbulence overhead)
const PAPER_NOISE_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='96' height='96' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E";

function clampValue(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

interface DrumDigitProps {
  value: number;
  position: MotionValue<number>;
  reducedMotion: boolean;
}

const DrumCylinderDigit = React.memo(function DrumCylinderDigit({
  value,
  position,
  reducedMotion,
}: DrumDigitProps) {
  const y = useTransform(position, (pos) => {
    const delta = value - pos;
    if (reducedMotion) return delta === 0 ? 0 : delta * SLOT_PITCH;
    const clamped = Math.max(-1.45, Math.min(1.45, delta));
    return Math.sin(clamped * DRUM_ANGLE_PER_SLOT) * DRUM_RADIUS;
  });

  const scaleY = useTransform(position, (pos) => {
    if (reducedMotion) return 1;
    const delta = value - pos;
    const absD = Math.abs(delta);
    if (absD >= 1.33) return 0.14;
    return Math.max(0.14, Math.cos(absD * DRUM_ANGLE_PER_SLOT));
  });

  const scaleX = useTransform(position, (pos) => {
    if (reducedMotion) return 1;
    const absD = Math.abs(value - pos);
    return Math.max(0.92, 1 - absD * 0.045);
  });

  const opacity = useTransform(position, (pos) => {
    const absD = Math.abs(value - pos);
    if (reducedMotion) return absD < 0.5 ? 1 : 0;
    if (absD >= 1.25) return 0;
    if (absD <= 0.72) return 1;
    return Math.max(0, 1 - (absD - 0.72) / 0.53);
  });

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
      style={{ y, scaleY, scaleX, opacity }}
    >
      <div className="mds-drum-tile flex h-6 w-9 items-center justify-center rounded-[2px]">
        <span className="mds-digit-active select-none font-serif text-lg font-medium italic leading-none tabular-nums">
          {value}
        </span>
      </div>
    </motion.div>
  );
});

interface FlatStripSlotProps {
  value: number;
  position: MotionValue<number>;
}

const FlatStripSlot = React.memo(function FlatStripSlot({
  value,
  position,
}: FlatStripSlotProps) {
  const y = useTransform(position, (pos) => (value - pos) * SLOT_PITCH);
  const opacity = useTransform(position, (pos) => {
    const absD = Math.abs(value - pos);
    if (absD > 2.65) return 0;
    if (absD < 0.45) return 0.25;
    return 1;
  });

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center will-change-transform"
      style={{ y, opacity, height: SLOT_PITCH }}
    >
      <div className="mds-paper-tile flex h-6 w-9 items-center justify-center rounded-[2px]">
        <span className="mds-digit-resting select-none font-serif text-lg font-medium italic leading-none tabular-nums">
          {value}
        </span>
      </div>
    </motion.div>
  );
});

export const MechanicalDrumStepper = React.forwardRef<
  HTMLDivElement,
  MechanicalDrumStepperProps
>(
  (
    {
      value,
      defaultValue,
      min = 1,
      max = 9,
      step = 1,
      onValueChange,
      onAddToCart,
      actionLabel = 'Add To Cart',
      showActionLabel = true,
      theme = 'light',
      disabled = false,
      ariaLabel = 'Quantity',
      className,
      ...props
    },
    ref
  ) => {
    const rawId = React.useId();
    const scopeId = React.useMemo(
      () => rawId.replace(/[^a-zA-Z0-9_-]/g, ''),
      [rawId]
    );
    const shouldReduceMotion = Boolean(useReducedMotion());

    const safeMin = Math.min(Math.round(min), Math.round(max));
    const safeMax = Math.max(Math.round(min), Math.round(max));
    const safeStep = Math.max(1, Math.floor(step));

    const isControlled = value !== undefined;
    const [internalQty, setInternalQty] = React.useState(() =>
      clampValue(defaultValue ?? safeMin, safeMin, safeMax)
    );

    const quantity = clampValue(
      isControlled ? (value as number) : internalQty,
      safeMin,
      safeMax
    );

    const [pressedControl, setPressedControl] = React.useState<
      'up' | 'down' | null
    >(null);
    const [addedFeedback, setAddedFeedback] = React.useState(false);

    const drumRef = React.useRef<HTMLDivElement>(null);
    const wheelAccumRef = React.useRef(0);
    const addedTimerRef = React.useRef<number | null>(null);

    // Unified physics driver for paper strip, 3D cylinder digits, and rotating orange knurled caps
    const targetMotion = useMotionValue(quantity);
    const springPosition = useSpring(targetMotion, SPRING_CONFIG);

    React.useEffect(() => {
      if (shouldReduceMotion) {
        targetMotion.set(quantity);
        springPosition.jump(quantity);
      } else {
        targetMotion.set(quantity);
      }
    }, [quantity, shouldReduceMotion, targetMotion, springPosition]);

    // Sync uncontrolled state when min/max bounds shrink
    React.useEffect(() => {
      if (!isControlled) {
        setInternalQty((prev) => clampValue(prev, safeMin, safeMax));
      }
    }, [isControlled, safeMin, safeMax]);

    // Cleanup timer on unmount
    React.useEffect(() => {
      return () => {
        if (addedTimerRef.current !== null) {
          window.clearTimeout(addedTimerRef.current);
        }
      };
    }, []);

    // Orange knurled roller cap phase coupled in lockstep with the cylinder spring
    const capKnurlOffset = useTransform(
      springPosition,
      (pos) => `${(-pos * 24) % 24}px`
    );

    // Paper strip outer bounds follow the exact spring so it terminates cleanly at min & max
    const stripTop = useTransform(
      springPosition,
      (pos) => (safeMin - pos) * SLOT_PITCH - SLOT_PITCH * 0.56
    );
    const stripHeight = Math.max(
      SLOT_PITCH,
      (safeMax - safeMin + 1) * SLOT_PITCH + SLOT_PITCH * 0.12
    );

    const commitQuantity = React.useCallback(
      (nextRaw: number) => {
        if (disabled) return;
        const clamped = clampValue(nextRaw, safeMin, safeMax);
        if (clamped === quantity) return;
        if (!isControlled) {
          setInternalQty(clamped);
        }
        onValueChange?.(clamped);
      },
      [disabled, safeMin, safeMax, quantity, isControlled, onValueChange]
    );

    const handleIncrement = React.useCallback(() => {
      commitQuantity(quantity + safeStep);
    }, [commitQuantity, quantity, safeStep]);

    const handleDecrement = React.useCallback(() => {
      commitQuantity(quantity - safeStep);
    }, [commitQuantity, quantity, safeStep]);

    // Native non-passive wheel listener to prevent page scroll while scrubbing drum
    React.useEffect(() => {
      const el = drumRef.current;
      if (!el || disabled) return;

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        wheelAccumRef.current += e.deltaY;
        const threshold = 28;
        if (Math.abs(wheelAccumRef.current) >= threshold) {
          const dir = wheelAccumRef.current > 0 ? -1 : 1;
          wheelAccumRef.current = 0;
          commitQuantity(quantity + dir * safeStep);
        }
      };

      el.addEventListener('wheel', onWheel, { passive: false });
      return () => {
        el.removeEventListener('wheel', onWheel);
      };
    }, [disabled, quantity, safeStep, commitQuantity]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setPressedControl('up');
        handleIncrement();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setPressedControl('down');
        handleDecrement();
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        commitQuantity(quantity + safeStep * 5);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        commitQuantity(quantity - safeStep * 5);
      } else if (e.key === 'Home') {
        e.preventDefault();
        commitQuantity(safeMin);
      } else if (e.key === 'End') {
        e.preventDefault();
        commitQuantity(safeMax);
      }
    };

    const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        setPressedControl(null);
      }
    };

    const handleActionClick = () => {
      if (disabled) return;
      onAddToCart?.(quantity);
      setAddedFeedback(true);
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
      addedTimerRef.current = window.setTimeout(() => {
        setAddedFeedback(false);
        addedTimerRef.current = null;
      }, 950);
    };

    // O(1) windowed integer slots around current value for arbitrary ranges (1..9 or 1..999)
    const visibleValues = React.useMemo(() => {
      const slots: number[] = [];
      for (let offset = -3; offset <= 3; offset += 1) {
        const candidate = quantity + offset;
        if (candidate >= safeMin && candidate <= safeMax) {
          slots.push(candidate);
        }
      }
      return slots;
    }, [quantity, safeMin, safeMax]);

    const digitsCount = Math.max(
      String(Math.abs(safeMax)).length,
      String(Math.abs(safeMin)).length
    );
    const stripWidthPx = digitsCount >= 3 ? 64 : digitsCount === 2 ? 56 : 50;
    const drumCoreWidthPx = stripWidthPx;

    const scopedCss = React.useMemo(
      () => `
[data-drum-scope="${scopeId}"] {
  --mds-pill-bg: linear-gradient(180deg, rgba(226, 226, 226, 0.80) 0%, rgba(209, 207, 205, 0.78) 26%, rgba(201, 194, 191, 0.80) 56%, rgba(220, 215, 214, 0.82) 82%, rgba(235, 233, 231, 0.88) 100%);
  --mds-pill-top-rim: #FFFFFF;
  --mds-pill-bottom-lip: #FFFFFF;
  --mds-pill-bottom-border: #80807D;
  --mds-pill-inner-shade: rgba(195, 193, 191, 0.68);
  --mds-pill-shadow: 0 22px 34px -10px rgba(96, 88, 84, 0.30), 0 8px 16px -6px rgba(96, 88, 84, 0.18), 0 1px 0 0 #80807D, inset 0 2px 1.5px 0 #FFFFFF, inset 0 -2px 1px 0 #FFFFFF, inset 0 -4px 4px 0 rgba(195, 193, 191, 0.55);

  --mds-well-bg: linear-gradient(90deg, #B5BAB6 0%, #7D7B7C 14%, #9A9897 50%, #7B7B7B 86%, #B6BBB3 100%);
  --mds-well-shadow: inset 0 2px 4px rgba(60, 58, 57, 0.45), inset 0 -2px 3px rgba(60, 58, 57, 0.38), 0 1.5px 0 rgba(255, 255, 255, 0.92);
  --mds-axle-bg: linear-gradient(180deg, #989D99 0%, #C7CBC8 42%, #8A8E8B 100%);

  --mds-cap-grad: linear-gradient(180deg, #8F4418 0%, #FCA762 20%, #FB7820 46%, #EF6F22 68%, #A45026 88%, #7F3711 100%);
  --mds-cap-knurl: repeating-linear-gradient(180deg, rgba(255, 224, 186, 0.36) 0px, rgba(255, 224, 186, 0.36) 1.5px, rgba(127, 55, 17, 0.32) 1.5px, rgba(127, 55, 17, 0.32) 4px);

  --mds-drum-surface: linear-gradient(180deg, #999795 0%, #D1CFCD 10%, #F4F2F0 24%, #EFECE9 44%, #DBD9D7 68%, #B0AEAC 86%, #898788 100%);
  --mds-drum-vignette: linear-gradient(90deg, rgba(80, 76, 74, 0.24) 0%, rgba(255, 255, 255, 0) 14%, rgba(255, 255, 255, 0) 86%, rgba(80, 76, 74, 0.24) 100%);

  --mds-paper-bg: #E5E4E1;
  --mds-paper-edge-border: rgba(172, 170, 168, 0.45);
  --mds-paper-shadow: 4px 10px 16px -4px rgba(104, 98, 94, 0.22), 1px 0 0 rgba(255, 255, 255, 0.55) inset, -1px 0 0 rgba(172, 170, 168, 0.35) inset;
  --mds-paper-tile-border: #CFCAC9;
  --mds-paper-tile-shadow: inset 0 1px 1.5px rgba(145, 140, 136, 0.22), 0 1px 0 rgba(255, 255, 255, 0.72);

  --mds-digit-active: #2C2C2C;
  --mds-digit-resting: #2E2D2A;

  --mds-stepper-bg: linear-gradient(180deg, #E2E0DE 0%, #E7E5E3 50%, #E6E4E2 100%);
  --mds-stepper-shadow: inset 0 1px 2px rgba(120, 116, 113, 0.24), 0 1.5px 0 #FFFFFE;
  --mds-stepper-divider: #D3CECD;
  --mds-stepper-divider-hi: rgba(255, 255, 255, 0.80);
  --mds-stepper-pressed: #CFCDCB;
  --mds-arrow: #413F3D;
  --mds-arrow-disabled: #B4B0AD;

  --mds-btn-text: #4D4A47;
  --mds-btn-text-hover: #2C2C2C;
}

[data-drum-scope="${scopeId}"][data-drum-theme="dark"] {
  --mds-pill-bg: linear-gradient(180deg, rgba(46, 46, 50, 0.84) 0%, rgba(36, 35, 39, 0.86) 46%, rgba(44, 43, 48, 0.88) 100%);
  --mds-pill-top-rim: rgba(255, 255, 255, 0.26);
  --mds-pill-bottom-lip: rgba(255, 255, 255, 0.14);
  --mds-pill-bottom-border: #0A0A0C;
  --mds-pill-inner-shade: rgba(0, 0, 0, 0.55);
  --mds-pill-shadow: 0 22px 38px -10px rgba(0, 0, 0, 0.65), 0 8px 16px -6px rgba(0, 0, 0, 0.45), 0 1px 0 0 #09090B, inset 0 1.5px 1px 0 rgba(255, 255, 255, 0.24), inset 0 -1.5px 1px 0 rgba(255, 255, 255, 0.10);

  --mds-well-bg: linear-gradient(90deg, #222326 0%, #0D0D0F 14%, #1A1A1D 50%, #0D0D0F 86%, #222326 100%);
  --mds-well-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.72), inset 0 -2px 4px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.14);
  --mds-axle-bg: linear-gradient(180deg, #2B2D30 0%, #56595C 42%, #1E1F22 100%);

  --mds-cap-grad: linear-gradient(180deg, #52240A 0%, #FF9A4D 20%, #F26E1B 48%, #E86518 70%, #6E3210 90%, #421C07 100%);
  --mds-cap-knurl: repeating-linear-gradient(180deg, rgba(255, 214, 168, 0.28) 0px, rgba(255, 214, 168, 0.28) 1.5px, rgba(66, 28, 7, 0.45) 1.5px, rgba(66, 28, 7, 0.45) 4px);

  --mds-drum-surface: linear-gradient(180deg, #161618 0%, #2C2C30 14%, #4A4A50 28%, #323236 52%, #222226 78%, #101012 100%);
  --mds-drum-vignette: linear-gradient(90deg, rgba(0, 0, 0, 0.42) 0%, rgba(255, 255, 255, 0) 16%, rgba(255, 255, 255, 0) 84%, rgba(0, 0, 0, 0.42) 100%);

  --mds-paper-bg: #262629;
  --mds-paper-edge-border: rgba(255, 255, 255, 0.08);
  --mds-paper-shadow: 4px 12px 20px -4px rgba(0, 0, 0, 0.55), 1px 0 0 rgba(255, 255, 255, 0.06) inset, -1px 0 0 rgba(0, 0, 0, 0.35) inset;
  --mds-paper-tile-border: #3B3B40;
  --mds-paper-tile-shadow: inset 0 1px 1.5px rgba(0, 0, 0, 0.42), 0 1px 0 rgba(255, 255, 255, 0.06);

  --mds-digit-active: #F2F2F0;
  --mds-digit-resting: #C8C8C4;

  --mds-stepper-bg: linear-gradient(180deg, #252528 0%, #2A2A2E 50%, #262629 100%);
  --mds-stepper-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.55), 0 1px 0 rgba(255, 255, 255, 0.12);
  --mds-stepper-divider: #38383C;
  --mds-stepper-divider-hi: rgba(255, 255, 255, 0.08);
  --mds-stepper-pressed: #1B1B1E;
  --mds-arrow: #C8C7C4;
  --mds-arrow-disabled: #55555A;

  --mds-btn-text: #E5E4E1;
  --mds-btn-text-hover: #FFFFFF;
}

@media (prefers-color-scheme: dark) {
  [data-drum-scope="${scopeId}"][data-drum-theme="auto"] {
    --mds-pill-bg: linear-gradient(180deg, rgba(46, 46, 50, 0.84) 0%, rgba(36, 35, 39, 0.86) 46%, rgba(44, 43, 48, 0.88) 100%);
    --mds-pill-top-rim: rgba(255, 255, 255, 0.26);
    --mds-pill-bottom-lip: rgba(255, 255, 255, 0.14);
    --mds-pill-bottom-border: #0A0A0C;
    --mds-pill-inner-shade: rgba(0, 0, 0, 0.55);
    --mds-pill-shadow: 0 22px 38px -10px rgba(0, 0, 0, 0.65), 0 8px 16px -6px rgba(0, 0, 0, 0.45), 0 1px 0 0 #09090B, inset 0 1.5px 1px 0 rgba(255, 255, 255, 0.24), inset 0 -1.5px 1px 0 rgba(255, 255, 255, 0.10);
    --mds-well-bg: linear-gradient(90deg, #222326 0%, #0D0D0F 14%, #1A1A1D 50%, #0D0D0F 86%, #222326 100%);
    --mds-well-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.72), inset 0 -2px 4px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.14);
    --mds-axle-bg: linear-gradient(180deg, #2B2D30 0%, #56595C 42%, #1E1F22 100%);
    --mds-cap-grad: linear-gradient(180deg, #52240A 0%, #FF9A4D 20%, #F26E1B 48%, #E86518 70%, #6E3210 90%, #421C07 100%);
    --mds-cap-knurl: repeating-linear-gradient(180deg, rgba(255, 214, 168, 0.28) 0px, rgba(255, 214, 168, 0.28) 1.5px, rgba(66, 28, 7, 0.45) 1.5px, rgba(66, 28, 7, 0.45) 4px);
    --mds-drum-surface: linear-gradient(180deg, #161618 0%, #2C2C30 14%, #4A4A50 28%, #323236 52%, #222226 78%, #101012 100%);
    --mds-drum-vignette: linear-gradient(90deg, rgba(0, 0, 0, 0.42) 0%, rgba(255, 255, 255, 0) 16%, rgba(255, 255, 255, 0) 84%, rgba(0, 0, 0, 0.42) 100%);
    --mds-paper-bg: #262629;
    --mds-paper-edge-border: rgba(255, 255, 255, 0.08);
    --mds-paper-shadow: 4px 12px 20px -4px rgba(0, 0, 0, 0.55), 1px 0 0 rgba(255, 255, 255, 0.06) inset, -1px 0 0 rgba(0, 0, 0, 0.35) inset;
    --mds-paper-tile-border: #3B3B40;
    --mds-paper-tile-shadow: inset 0 1px 1.5px rgba(0, 0, 0, 0.42), 0 1px 0 rgba(255, 255, 255, 0.06);
    --mds-digit-active: #F2F2F0;
    --mds-digit-resting: #C8C8C4;
    --mds-stepper-bg: linear-gradient(180deg, #252528 0%, #2A2A2E 50%, #262629 100%);
    --mds-stepper-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.55), 0 1px 0 rgba(255, 255, 255, 0.12);
    --mds-stepper-divider: #38383C;
    --mds-stepper-divider-hi: rgba(255, 255, 255, 0.08);
    --mds-stepper-pressed: #1B1B1E;
    --mds-arrow: #C8C7C4;
    --mds-arrow-disabled: #55555A;
    --mds-btn-text: #E5E4E1;
    --mds-btn-text-hover: #FFFFFF;
  }
}

[data-drum-scope="${scopeId}"] .mds-pill-shell {
  background: var(--mds-pill-bg);
  box-shadow: var(--mds-pill-shadow);
  backdrop-filter: blur(11px);
  -webkit-backdrop-filter: blur(11px);
}

[data-drum-scope="${scopeId}"] .mds-well {
  background: var(--mds-well-bg);
  box-shadow: var(--mds-well-shadow);
}

[data-drum-scope="${scopeId}"] .mds-axle {
  background: var(--mds-axle-bg);
}

[data-drum-scope="${scopeId}"] .mds-cap {
  background: var(--mds-cap-grad);
}

[data-drum-scope="${scopeId}"] .mds-cap-knurl {
  background-image: var(--mds-cap-knurl);
}

[data-drum-scope="${scopeId}"] .mds-drum {
  background: var(--mds-drum-surface);
}

[data-drum-scope="${scopeId}"] .mds-drum-vignette {
  background: var(--mds-drum-vignette);
}

[data-drum-scope="${scopeId}"] .mds-paper-strip {
  background-color: var(--mds-paper-bg);
  background-image: url("${PAPER_NOISE_DATA_URI}");
  background-size: 96px 96px;
  border-left: 1px solid var(--mds-paper-edge-border);
  border-right: 1px solid var(--mds-paper-edge-border);
  box-shadow: var(--mds-paper-shadow);
}

[data-drum-scope="${scopeId}"] .mds-paper-tile,
[data-drum-scope="${scopeId}"] .mds-drum-tile {
  border: 1px solid var(--mds-paper-tile-border);
  box-shadow: var(--mds-paper-tile-shadow);
}

[data-drum-scope="${scopeId}"] .mds-digit-active {
  color: var(--mds-digit-active);
}

[data-drum-scope="${scopeId}"] .mds-digit-resting {
  color: var(--mds-digit-resting);
}

[data-drum-scope="${scopeId}"] .mds-stepper-well {
  background: var(--mds-stepper-bg);
  box-shadow: var(--mds-stepper-shadow);
}

[data-drum-scope="${scopeId}"] .mds-stepper-divider {
  background-color: var(--mds-stepper-divider);
  box-shadow: 0 1px 0 var(--mds-stepper-divider-hi);
}

[data-drum-scope="${scopeId}"] .mds-stepper-btn:active:not(:disabled),
[data-drum-scope="${scopeId}"] .mds-stepper-btn[data-pressed="true"]:not(:disabled) {
  background-color: var(--mds-stepper-pressed);
}

[data-drum-scope="${scopeId}"] .mds-arrow-icon {
  fill: var(--mds-arrow);
}

[data-drum-scope="${scopeId}"] .mds-stepper-btn:disabled .mds-arrow-icon {
  fill: var(--mds-arrow-disabled);
}

[data-drum-scope="${scopeId}"] .mds-action-btn {
  color: var(--mds-btn-text);
}

[data-drum-scope="${scopeId}"] .mds-action-btn:hover:not(:disabled) {
  color: var(--mds-btn-text-hover);
}
`,
      [scopeId]
    );

    const isAtMin = quantity <= safeMin;
    const isAtMax = quantity >= safeMax;

    return (
      <div
        ref={ref}
        data-drum-scope={scopeId}
        data-drum-theme={theme}
        className={cn(
          'relative inline-flex items-center justify-center py-24',
          disabled && 'opacity-60',
          className
        )}
        {...props}
      >
        <style>{scopedCss}</style>

        {/* Relative anchor pairing vertical paper strip behind frosted glass capsule */}
        <div className="relative flex items-center">
          {/* Layer 1 (Back): Vertical matte paper number strip passing behind frosted pill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 z-0 -translate-y-1/2 overflow-visible"
            style={{
              left: 37,
              width: stripWidthPx,
              height: 46,
            }}
          >
            <div className="relative h-full w-full">
              {/* Background ribbon backing that terminates cleanly at min and max */}
              <motion.div
                className="mds-paper-strip absolute inset-x-0 rounded-[2px]"
                style={{
                  top: stripTop,
                  height: stripHeight,
                }}
              />
              {/* Visible flat digit slots above/below the pill lip */}
              {visibleValues.map((slotVal) => (
                <FlatStripSlot
                  key={slotVal}
                  value={slotVal}
                  position={springPosition}
                />
              ))}
            </div>
          </div>

          {/* Layer 2 (Front): Translucent frosted glass pill capsule */}
          <div
            className={cn(
              'mds-pill-shell relative z-10 flex h-[78px] items-center rounded-full pl-5',
              showActionLabel ? 'pr-7' : 'pr-4'
            )}
          >
            {/* Layer 3: Recessed mechanical drum socket & rotating orange end-caps */}
            <div
              ref={drumRef}
              role="spinbutton"
              tabIndex={disabled ? -1 : 0}
              aria-label={ariaLabel}
              aria-valuenow={quantity}
              aria-valuemin={safeMin}
              aria-valuemax={safeMax}
              aria-disabled={disabled || undefined}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              title="Scroll or use Up/Down arrows to change quantity"
              className={cn(
                'mds-well relative flex h-[46px] shrink-0 items-center overflow-hidden rounded-[8px] px-1.5 outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                !disabled && 'cursor-ns-resize'
              )}
            >
              {/* Left metallic axle stub */}
              <div
                aria-hidden="true"
                className="mds-axle relative z-10 h-3 w-1 shrink-0 rounded-l-[1px]"
              />

              {/* Left anodized orange knurled roller end-cap */}
              <div
                aria-hidden="true"
                className="mds-cap relative z-20 h-[40px] w-[7px] shrink-0 overflow-hidden rounded-l-[4px]"
              >
                <motion.div
                  className="mds-cap-knurl absolute inset-0"
                  style={{ backgroundPositionY: capKnurlOffset }}
                />
              </div>

              {/* White/silver cylindrical drum surface */}
              <div
                className="mds-drum relative z-10 h-[44px] shrink-0 overflow-hidden"
                style={{ width: drumCoreWidthPx }}
              >
                <div
                  aria-hidden="true"
                  className="mds-drum-vignette pointer-events-none absolute inset-0 z-20"
                />
                {visibleValues.map((slotVal) => (
                  <DrumCylinderDigit
                    key={slotVal}
                    value={slotVal}
                    position={springPosition}
                    reducedMotion={shouldReduceMotion}
                  />
                ))}
              </div>

              {/* Right anodized orange knurled roller end-cap */}
              <div
                aria-hidden="true"
                className="mds-cap relative z-20 h-[40px] w-[7px] shrink-0 overflow-hidden rounded-r-[4px]"
              >
                <motion.div
                  className="mds-cap-knurl absolute inset-0"
                  style={{ backgroundPositionY: capKnurlOffset }}
                />
              </div>

              {/* Right metallic axle stub */}
              <div
                aria-hidden="true"
                className="mds-axle relative z-10 h-3 w-1 shrink-0 rounded-r-[1px]"
              />
            </div>

            {/* Layer 4: Recessed up/down stepper arrow well */}
            <div className="mds-stepper-well relative ml-2 flex h-[46px] w-[34px] shrink-0 flex-col overflow-hidden rounded-[6px]">
              <button
                type="button"
                aria-label="Increase quantity"
                data-pressed={pressedControl === 'up'}
                disabled={disabled || isAtMax}
                onClick={handleIncrement}
                onPointerDown={() => setPressedControl('up')}
                onPointerUp={() => setPressedControl(null)}
                onPointerLeave={() => setPressedControl(null)}
                className="mds-stepper-btn flex flex-1 items-center justify-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 7"
                  className="mds-arrow-icon h-[6.5px] w-[11px]"
                >
                  <path d="M6 0L12 7H0L6 0Z" />
                </svg>
              </button>

              <div aria-hidden="true" className="mds-stepper-divider h-px w-full shrink-0" />

              <button
                type="button"
                aria-label="Decrease quantity"
                data-pressed={pressedControl === 'down'}
                disabled={disabled || isAtMin}
                onClick={handleDecrement}
                onPointerDown={() => setPressedControl('down')}
                onPointerUp={() => setPressedControl(null)}
                onPointerLeave={() => setPressedControl(null)}
                className="mds-stepper-btn flex flex-1 items-center justify-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 7"
                  className="mds-arrow-icon h-[6.5px] w-[11px]"
                >
                  <path d="M6 7L0 0H12L6 7Z" />
                </svg>
              </button>
            </div>

            {/* Layer 5: Primary action button */}
            {showActionLabel ? (
              <motion.button
                type="button"
                disabled={disabled}
                onClick={handleActionClick}
                whileTap={disabled || shouldReduceMotion ? undefined : { scale: 0.97, y: 0.5 }}
                transition={{ duration: 0.12 }}
                aria-label={`${actionLabel} (${quantity} ${quantity === 1 ? 'item' : 'items'})`}
                className="mds-action-btn ml-7 flex h-11 min-w-[96px] items-center justify-center gap-1.5 rounded-full px-2 font-sans text-base font-medium tracking-tight outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed"
              >
                {addedFeedback ? (
                  <>
                    <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
                    <span>Added ({quantity})</span>
                  </>
                ) : (
                  <span>{actionLabel}</span>
                )}
              </motion.button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
);

MechanicalDrumStepper.displayName = 'MechanicalDrumStepper';

export const component = MechanicalDrumStepper;
export const Component = MechanicalDrumStepper;
export default MechanicalDrumStepper;