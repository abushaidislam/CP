"use client";

import * as React from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
} from "framer-motion";
import { cn } from "@/lib/utils";

export type LuminousLeafVariant = "azure" | "violet" | "emerald" | "amber";
export type LuminousLeafSize = "sm" | "md" | "lg";
export type LuminousLeafCorner =
  | "top-right"
  | "top-left"
  | "bottom-right"
  | "bottom-left";

export interface LuminousLeafButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "className"> {
  /** Custom Tailwind or CSS classes merged onto the root button */
  className?: string;
  /** Primary button label or custom React children */
  children?: React.ReactNode;
  /** Convenience text label when children are not passed */
  label?: string;
  /** Optical glass color preset (defaults to reference azure) */
  variant?: LuminousLeafVariant;
  /** Button size preset preserving ~2.08:1 sculptural proportions */
  size?: LuminousLeafSize;
  /** Which corner uses the tight asymmetric radius (defaults to top-right) */
  sharpCorner?: LuminousLeafCorner;
  /** Enable subtle pointer-tracking caustic sheen on hover */
  interactiveGlow?: boolean;
  /** Show accessible busy state and disable interaction */
  loading?: boolean;
}

interface VariantPalette {
  baseBg: string;
  surfaceGradient: string;
  rimShadow: string;
  hoverShadow: string;
  textColor: string;
  textShadow: string;
  pointerTint: string;
  focusRing: string;
}

const VARIANT_PALETTES: Record<LuminousLeafVariant, VariantPalette> = {
  azure: {
    baseBg: "#9ecaff",
    surfaceGradient: [
      "radial-gradient(66% 58% at 50% 18%, #2689ff 0%, #3b94ff 42%, rgba(97, 169, 254, 0.32) 74%, rgba(158, 202, 255, 0) 100%)",
      "radial-gradient(78% 52% at 50% 98%, #f8fcff 0%, #e4f2ff 36%, rgba(196, 222, 255, 0.48) 68%, rgba(196, 222, 255, 0) 100%)",
      "linear-gradient(90deg, rgba(242, 249, 255, 0.78) 0%, rgba(158, 202, 255, 0) 18%, rgba(158, 202, 255, 0) 82%, rgba(242, 249, 255, 0.78) 100%)",
    ].join(", "),
    rimShadow: [
      "inset 0 0 0 1.25px rgba(255, 255, 255, 0.78)",
      "inset 3px 0 8px rgba(255, 255, 255, 0.88)",
      "inset -3px 0 8px rgba(255, 255, 255, 0.88)",
      "inset 0 -3px 10px rgba(243, 250, 255, 0.94)",
      "inset 0 2px 6px rgba(170, 209, 252, 0.65)",
      "0 10px 26px -8px rgba(40, 139, 255, 0.38)",
      "0 0 0 1px rgba(196, 222, 255, 0.24)",
    ].join(", "),
    hoverShadow: [
      "inset 0 0 0 1.5px rgba(255, 255, 255, 0.88)",
      "inset 3px 0 10px rgba(255, 255, 255, 0.95)",
      "inset -3px 0 10px rgba(255, 255, 255, 0.95)",
      "inset 0 -4px 12px rgba(248, 252, 255, 0.98)",
      "inset 0 2px 8px rgba(170, 209, 252, 0.75)",
      "0 14px 32px -6px rgba(46, 142, 255, 0.52)",
      "0 0 0 1px rgba(212, 230, 250, 0.38)",
    ].join(", "),
    textColor: "#09325e",
    textShadow: "0 1px 0 rgba(255, 255, 255, 0.35)",
    pointerTint: "rgba(255, 255, 255, 0.42)",
    focusRing: "focus-visible:ring-[#3b94ff]",
  },
  violet: {
    baseBg: "#c4b5fd",
    surfaceGradient: [
      "radial-gradient(66% 58% at 50% 18%, #7c3aed 0%, #8b5cf6 42%, rgba(167, 139, 250, 0.32) 74%, rgba(196, 181, 253, 0) 100%)",
      "radial-gradient(78% 52% at 50% 98%, #faf5ff 0%, #ede9fe 36%, rgba(221, 214, 254, 0.48) 68%, rgba(221, 214, 254, 0) 100%)",
      "linear-gradient(90deg, rgba(250, 245, 255, 0.78) 0%, rgba(196, 181, 253, 0) 18%, rgba(196, 181, 253, 0) 82%, rgba(250, 245, 255, 0.78) 100%)",
    ].join(", "),
    rimShadow: [
      "inset 0 0 0 1.25px rgba(255, 255, 255, 0.78)",
      "inset 3px 0 8px rgba(255, 255, 255, 0.85)",
      "inset -3px 0 8px rgba(255, 255, 255, 0.85)",
      "inset 0 -3px 10px rgba(250, 245, 255, 0.92)",
      "inset 0 2px 6px rgba(221, 214, 254, 0.65)",
      "0 10px 26px -8px rgba(124, 58, 237, 0.38)",
      "0 0 0 1px rgba(221, 214, 254, 0.24)",
    ].join(", "),
    hoverShadow: [
      "inset 0 0 0 1.5px rgba(255, 255, 255, 0.88)",
      "inset 3px 0 10px rgba(255, 255, 255, 0.92)",
      "inset -3px 0 10px rgba(255, 255, 255, 0.92)",
      "inset 0 -4px 12px rgba(250, 245, 255, 0.96)",
      "inset 0 2px 8px rgba(221, 214, 254, 0.75)",
      "0 14px 32px -6px rgba(139, 92, 246, 0.52)",
      "0 0 0 1px rgba(237, 233, 254, 0.38)",
    ].join(", "),
    textColor: "#2e1065",
    textShadow: "0 1px 0 rgba(255, 255, 255, 0.35)",
    pointerTint: "rgba(255, 255, 255, 0.4)",
    focusRing: "focus-visible:ring-[#8b5cf6]",
  },
  emerald: {
    baseBg: "#86efac",
    surfaceGradient: [
      "radial-gradient(66% 58% at 50% 18%, #10b981 0%, #34d399 42%, rgba(110, 231, 183, 0.32) 74%, rgba(134, 239, 172, 0) 100%)",
      "radial-gradient(78% 52% at 50% 98%, #f0fdf4 0%, #dcfce7 36%, rgba(187, 247, 208, 0.48) 68%, rgba(187, 247, 208, 0) 100%)",
      "linear-gradient(90deg, rgba(240, 253, 244, 0.78) 0%, rgba(134, 239, 172, 0) 18%, rgba(134, 239, 172, 0) 82%, rgba(240, 253, 244, 0.78) 100%)",
    ].join(", "),
    rimShadow: [
      "inset 0 0 0 1.25px rgba(255, 255, 255, 0.78)",
      "inset 3px 0 8px rgba(255, 255, 255, 0.85)",
      "inset -3px 0 8px rgba(255, 255, 255, 0.85)",
      "inset 0 -3px 10px rgba(240, 253, 244, 0.92)",
      "inset 0 2px 6px rgba(167, 243, 208, 0.65)",
      "0 10px 26px -8px rgba(16, 185, 129, 0.36)",
      "0 0 0 1px rgba(187, 247, 208, 0.24)",
    ].join(", "),
    hoverShadow: [
      "inset 0 0 0 1.5px rgba(255, 255, 255, 0.88)",
      "inset 3px 0 10px rgba(255, 255, 255, 0.92)",
      "inset -3px 0 10px rgba(255, 255, 255, 0.92)",
      "inset 0 -4px 12px rgba(240, 253, 244, 0.96)",
      "inset 0 2px 8px rgba(167, 243, 208, 0.75)",
      "0 14px 32px -6px rgba(16, 185, 129, 0.5)",
      "0 0 0 1px rgba(220, 252, 231, 0.38)",
    ].join(", "),
    textColor: "#064e3b",
    textShadow: "0 1px 0 rgba(255, 255, 255, 0.35)",
    pointerTint: "rgba(255, 255, 255, 0.4)",
    focusRing: "focus-visible:ring-[#10b981]",
  },
  amber: {
    baseBg: "#fcd34d",
    surfaceGradient: [
      "radial-gradient(66% 58% at 50% 18%, #f59e0b 0%, #fbbf24 42%, rgba(252, 211, 77, 0.32) 74%, rgba(253, 230, 138, 0) 100%)",
      "radial-gradient(78% 52% at 50% 98%, #fffbeb 0%, #fef3c7 36%, rgba(253, 230, 138, 0.48) 68%, rgba(253, 230, 138, 0) 100%)",
      "linear-gradient(90deg, rgba(255, 251, 235, 0.78) 0%, rgba(252, 211, 77, 0) 18%, rgba(252, 211, 77, 0) 82%, rgba(255, 251, 235, 0.78) 100%)",
    ].join(", "),
    rimShadow: [
      "inset 0 0 0 1.25px rgba(255, 255, 255, 0.78)",
      "inset 3px 0 8px rgba(255, 255, 255, 0.85)",
      "inset -3px 0 8px rgba(255, 255, 255, 0.85)",
      "inset 0 -3px 10px rgba(255, 251, 235, 0.92)",
      "inset 0 2px 6px rgba(253, 230, 138, 0.65)",
      "0 10px 26px -8px rgba(245, 158, 11, 0.36)",
      "0 0 0 1px rgba(254, 243, 199, 0.24)",
    ].join(", "),
    hoverShadow: [
      "inset 0 0 0 1.5px rgba(255, 255, 255, 0.88)",
      "inset 3px 0 10px rgba(255, 255, 255, 0.92)",
      "inset -3px 0 10px rgba(255, 255, 255, 0.92)",
      "inset 0 -4px 12px rgba(255, 251, 235, 0.96)",
      "inset 0 2px 8px rgba(253, 230, 138, 0.75)",
      "0 14px 32px -6px rgba(245, 158, 11, 0.5)",
      "0 0 0 1px rgba(254, 243, 199, 0.38)",
    ].join(", "),
    textColor: "#451a03",
    textShadow: "0 1px 0 rgba(255, 255, 255, 0.35)",
    pointerTint: "rgba(255, 255, 255, 0.42)",
    focusRing: "focus-visible:ring-[#f59e0b]",
  },
};

interface SizeConfig {
  heightClass: string;
  paddingClass: string;
  textClass: string;
  largeRadius: number;
  sharpRadius: number;
}

const SIZE_CONFIGS: Record<LuminousLeafSize, SizeConfig> = {
  sm: {
    heightClass: "min-h-10 min-w-[84px]",
    paddingClass: "px-5 py-2",
    textClass: "text-[14px]",
    largeRadius: 16,
    sharpRadius: 5,
  },
  md: {
    heightClass: "min-h-12 min-w-[104px]",
    paddingClass: "px-6 py-2.5",
    textClass: "text-[16px]",
    largeRadius: 20,
    sharpRadius: 6,
  },
  lg: {
    heightClass: "min-h-[60px] min-w-[126px]",
    paddingClass: "px-8 py-3.5",
    textClass: "text-[19px]",
    largeRadius: 24,
    sharpRadius: 7,
  },
};

function getCornerRadius(
  sharpCorner: LuminousLeafCorner,
  large: number,
  sharp: number
): string {
  switch (sharpCorner) {
    case "top-left":
      return `${sharp}px ${large}px ${large}px ${large}px`;
    case "bottom-right":
      return `${large}px ${large}px ${sharp}px ${large}px`;
    case "bottom-left":
      return `${large}px ${large}px ${large}px ${sharp}px`;
    case "top-right":
    default:
      return `${large}px ${sharp}px ${large}px ${large}px`;
  }
}

export const LuminousLeafButton = React.forwardRef<
  HTMLButtonElement,
  LuminousLeafButtonProps
>(function LuminousLeafButton(
  {
    children,
    label = "Create",
    variant = "azure",
    size = "lg",
    sharpCorner = "top-right",
    interactiveGlow = true,
    loading = false,
    disabled = false,
    className,
    style,
    type = "button",
    onPointerMove,
    onPointerEnter,
    onPointerLeave,
    onClick,
    ...rest
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = React.useState(false);
  const [sheenKey, setSheenKey] = React.useState(0);

  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(50);
  const smoothX = useSpring(pointerX, { stiffness: 320, damping: 32, mass: 0.4 });
  const smoothY = useSpring(pointerY, { stiffness: 320, damping: 32, mass: 0.4 });

  const palette = VARIANT_PALETTES[variant] ?? VARIANT_PALETTES.azure;
  const sizeConfig = SIZE_CONFIGS[size] ?? SIZE_CONFIGS.lg;
  const borderRadius = getCornerRadius(
    sharpCorner,
    sizeConfig.largeRadius,
    sizeConfig.sharpRadius
  );

  const pointerSpotlight = useMotionTemplate`radial-gradient(72px circle at ${smoothX}% ${smoothY}%, ${palette.pointerTint} 0%, transparent 72%)`;

  const isDisabled = disabled || loading;

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(event);
    if (!interactiveGlow || prefersReducedMotion || isDisabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerX.set(((event.clientX - rect.left) / rect.width) * 100);
      pointerY.set(((event.clientY - rect.top) / rect.height) * 100);
    }
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLButtonElement>) => {
    onPointerEnter?.(event);
    if (!isDisabled) {
      setIsHovered(true);
    }
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(event);
    setIsHovered(false);
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    if (!prefersReducedMotion) {
      setSheenKey((prev) => prev + 1);
    }
    onClick?.(event);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      whileHover={
        prefersReducedMotion || isDisabled ? undefined : { y: -1, scale: 1.015 }
      }
      whileTap={
        prefersReducedMotion || isDisabled ? undefined : { y: 0.5, scale: 0.97 }
      }
      transition={{
        type: "spring",
        stiffness: 480,
        damping: 32,
        mass: 0.7,
      }}
      className={cn(
        "relative inline-flex select-none items-center justify-center overflow-hidden font-sans font-medium tracking-[-0.015em] antialiased outline-none",
        "brightness-[0.985] dark:brightness-100",
        "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-55",
        sizeConfig.heightClass,
        sizeConfig.paddingClass,
        sizeConfig.textClass,
        palette.focusRing,
        className
      )}
      style={{
        borderRadius,
        backgroundColor: palette.baseBg,
        backgroundImage: palette.surfaceGradient,
        boxShadow: isHovered && !isDisabled ? palette.hoverShadow : palette.rimShadow,
        color: palette.textColor,
        textShadow: palette.textShadow,
        transition: prefersReducedMotion ? undefined : "box-shadow 180ms ease-out",
        ...style,
      }}
      {...rest}
    >
      {/* Pointer-tracking optical caustic highlight (zero React re-renders) */}
      {interactiveGlow && !prefersReducedMotion && !isDisabled && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            borderRadius,
            backgroundImage: pointerSpotlight,
            opacity: isHovered ? 1 : 0,
            transition: "opacity 180ms ease-out",
          }}
        />
      )}

      {/* Event-driven single-pass specular sheen on click */}
      {sheenKey > 0 && !prefersReducedMotion && (
        <motion.span
          key={sheenKey}
          aria-hidden="true"
          initial={{ x: "-130%", opacity: 0.75 }}
          animate={{ x: "160%", opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12"
          style={{
            background:
              "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0) 100%)",
          }}
        />
      )}

      {/* Foreground label or children */}
      <span className="relative z-10 inline-flex items-center justify-center gap-2 leading-none tabular-nums">
        {loading && (
          <span
            aria-hidden="true"
            className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80"
          />
        )}
        <span>{children ?? label}</span>
      </span>
    </motion.button>
  );
});

LuminousLeafButton.displayName = "LuminousLeafButton";

export { LuminousLeafButton as component, LuminousLeafButton as Component };
export default LuminousLeafButton;