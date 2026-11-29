"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  FilePlus2,
  FolderPlus,
  GitBranchPlus,
  Sparkles,
} from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type SplitButtonSize = "sm" | "md" | "lg";
export type SplitButtonVariant =
  | "violet"
  | "indigo"
  | "sky"
  | "emerald"
  | "amber"
  | "rose"
  | "white";
export type SplitButtonTheme = "auto" | "dark" | "light";

export interface SplitButtonMenuItem {
  id: string;
  label: string;
  description?: string;
  shortcut?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface LuminousSplitButtonProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** Primary action label shown in the left segment. */
  label?: string;
  /** Optional custom icon replacing the default filled plus-square badge. */
  icon?: React.ReactNode;
  /** Visual size preset preserving the ~3:1 split proportion. */
  size?: SplitButtonSize;
  /** Color theme preset; "violet" matches the electric purple reference. */
  variant?: SplitButtonVariant;
  /** Surface theme for the dropdown menu and ambient shadow contrast. */
  theme?: SplitButtonTheme;
  /** Enables the radiant ambient backlight glow behind the button. */
  glow?: boolean;
  /** Disables both primary and dropdown trigger segments. */
  disabled?: boolean;
  /** Dropdown menu items shown when clicking the chevron segment. */
  items?: SplitButtonMenuItem[];
  /** Controlled open state for the dropdown menu. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Callback fired when dropdown open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Callback fired when the left primary action segment is clicked. */
  onPrimaryClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** Callback fired when a dropdown menu item is selected. */
  onSelectItem?: (item: SplitButtonMenuItem) => void;
  /** Accessible label for the right dropdown trigger button. */
  menuTriggerLabel?: string;
}

const DEFAULT_ITEMS: SplitButtonMenuItem[] = [
  {
    id: "document",
    label: "New Document",
    description: "Blank collaborative doc",
    shortcut: "⌘N",
    icon: <FilePlus2 className="h-4 w-4" />,
  },
  {
    id: "workspace",
    label: "New Project",
    description: "New team workspace",
    shortcut: "⇧⌘P",
    icon: <FolderPlus className="h-4 w-4" />,
  },
  {
    id: "branch",
    label: "New Branch",
    description: "Fork current branch",
    shortcut: "⌘B",
    icon: <GitBranchPlus className="h-4 w-4" />,
  },
  {
    id: "ai-draft",
    label: "Generate with AI",
    description: "Scaffold from prompt",
    shortcut: "⌘K",
    icon: <Sparkles className="h-4 w-4" />,
  },
];

const SIZE_STYLES: Record<
  SplitButtonSize,
  {
    height: string;
    radius: string;
    innerRadius: string;
    primaryPadding: string;
    triggerWidth: string;
    text: string;
    gap: string;
    iconSize: number;
    chevronSize: number;
    menuWidth: string;
  }
> = {
  sm: {
    height: "h-10",
    radius: "rounded-[11px]",
    innerRadius: "rounded-[9.75px]",
    primaryPadding: "pl-3.5 pr-4",
    triggerWidth: "w-9",
    text: "text-[14px] leading-none",
    gap: "gap-2",
    iconSize: 16,
    chevronSize: 14,
    menuWidth: "w-[272px]",
  },
  md: {
    height: "h-12",
    radius: "rounded-[14px]",
    innerRadius: "rounded-[12.75px]",
    primaryPadding: "pl-[18px] pr-[22px]",
    triggerWidth: "w-[44px]",
    text: "text-[16px] leading-none",
    gap: "gap-2.5",
    iconSize: 19,
    chevronSize: 16,
    menuWidth: "w-[292px]",
  },
  lg: {
    height: "h-14",
    radius: "rounded-[16px]",
    innerRadius: "rounded-[14.75px]",
    primaryPadding: "pl-5 pr-6",
    triggerWidth: "w-[52px]",
    text: "text-[18px] leading-none",
    gap: "gap-3",
    iconSize: 22,
    chevronSize: 18,
    menuWidth: "w-[316px]",
  },
};

interface VariantTokens {
  surfaceGradient: string;
  borderGradient: string;
  innerShadow: string;
  glowAutoClass: string;
  glowDarkClass: string;
  glowLightClass: string;
  textClass: string;
  divider: string;
  plusBadgeFill: string;
  plusStroke: string;
  chevronColor: string;
  segmentHover: string;
  sheenGradient: string;
  focusRing: string;
  menuAccentText: string;
  menuItemActiveBg: string;
  iconTileHover: string;
  iconTileSelected: string;
}

const DEFAULT_SHEEN =
  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)";

const VARIANT_TOKENS: Record<SplitButtonVariant, VariantTokens> = {
  violet: {
    surfaceGradient:
      "linear-gradient(180deg, #7439f5 0%, #6827f2 48%, #6c2cf3 82%, #763df4 100%)",
    borderGradient:
      "linear-gradient(180deg, #b395f8 0%, #8b5cf6 50%, #9970f7 100%)",
    innerShadow:
      "inset 0 1px 1px rgba(255, 255, 255, 0.34), inset 0 -1px 1px rgba(196, 170, 255, 0.38), inset 0 0 12px rgba(167, 137, 236, 0.28)",
    glowAutoClass:
      "shadow-[0_8px_24px_-4px_rgba(104,39,242,0.42),0_2px_8px_-1px_rgba(104,39,242,0.28)] dark:shadow-[0_0_0_1px_rgba(12,8,19,0.9),0_8px_26px_-2px_rgba(107,45,243,0.56),0_0_38px_2px_rgba(114,54,245,0.34)]",
    glowDarkClass:
      "shadow-[0_0_0_1px_rgba(12,8,19,0.9),0_8px_26px_-2px_rgba(107,45,243,0.56),0_0_38px_2px_rgba(114,54,245,0.34)]",
    glowLightClass:
      "shadow-[0_8px_24px_-4px_rgba(104,39,242,0.42),0_2px_8px_-1px_rgba(104,39,242,0.28)]",
    textClass: "text-white",
    divider: "rgba(215, 196, 255, 0.28)",
    plusBadgeFill: "#d7c4ff",
    plusStroke: "#6726f2",
    chevronColor: "#e3bbff",
    segmentHover: "rgba(255, 255, 255, 0.11)",
    sheenGradient: DEFAULT_SHEEN,
    focusRing: "focus-visible:ring-[#c4a8ff]",
    menuAccentText: "text-violet-600 dark:text-[#c7a8ff]",
    menuItemActiveBg: "bg-violet-500/[0.08] dark:bg-violet-500/15",
    iconTileHover:
      "group-hover:border-violet-200/90 group-hover:bg-violet-50/90 group-hover:text-violet-600 dark:group-hover:border-violet-500/30 dark:group-hover:bg-violet-500/15 dark:group-hover:text-[#c7a8ff]",
    iconTileSelected:
      "border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-500/35 dark:bg-violet-500/20 dark:text-[#d5beff]",
  },
  indigo: {
    surfaceGradient:
      "linear-gradient(180deg, #5462f6 0%, #434ee8 48%, #4a57ee 82%, #5b68f7 100%)",
    borderGradient:
      "linear-gradient(180deg, #a5b4fc 0%, #6366f1 50%, #818cf8 100%)",
    innerShadow:
      "inset 0 1px 1px rgba(255, 255, 255, 0.32), inset 0 -1px 1px rgba(165, 180, 252, 0.36), inset 0 0 12px rgba(129, 140, 248, 0.26)",
    glowAutoClass:
      "shadow-[0_8px_24px_-4px_rgba(79,70,229,0.38),0_2px_8px_-1px_rgba(79,70,229,0.24)] dark:shadow-[0_0_0_1px_rgba(10,12,24,0.9),0_8px_26px_-2px_rgba(79,70,229,0.54),0_0_38px_2px_rgba(99,102,241,0.32)]",
    glowDarkClass:
      "shadow-[0_0_0_1px_rgba(10,12,24,0.9),0_8px_26px_-2px_rgba(79,70,229,0.54),0_0_38px_2px_rgba(99,102,241,0.32)]",
    glowLightClass:
      "shadow-[0_8px_24px_-4px_rgba(79,70,229,0.38),0_2px_8px_-1px_rgba(79,70,229,0.24)]",
    textClass: "text-white",
    divider: "rgba(199, 210, 254, 0.28)",
    plusBadgeFill: "#c7d2fe",
    plusStroke: "#434ee8",
    chevronColor: "#dbeafe",
    segmentHover: "rgba(255, 255, 255, 0.11)",
    sheenGradient: DEFAULT_SHEEN,
    focusRing: "focus-visible:ring-indigo-300",
    menuAccentText: "text-indigo-600 dark:text-indigo-300",
    menuItemActiveBg: "bg-indigo-500/[0.08] dark:bg-indigo-500/15",
    iconTileHover:
      "group-hover:border-indigo-200/90 group-hover:bg-indigo-50/90 group-hover:text-indigo-600 dark:group-hover:border-indigo-500/30 dark:group-hover:bg-indigo-500/15 dark:group-hover:text-indigo-300",
    iconTileSelected:
      "border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/35 dark:bg-indigo-500/20 dark:text-indigo-200",
  },
  sky: {
    surfaceGradient:
      "linear-gradient(180deg, #0ea5e9 0%, #0284c7 48%, #048cd0 82%, #17a8eb 100%)",
    borderGradient:
      "linear-gradient(180deg, #7dd3fc 0%, #0ea5e9 50%, #38bdf8 100%)",
    innerShadow:
      "inset 0 1px 1px rgba(255, 255, 255, 0.34), inset 0 -1px 1px rgba(125, 211, 252, 0.36), inset 0 0 12px rgba(56, 189, 248, 0.25)",
    glowAutoClass:
      "shadow-[0_8px_24px_-4px_rgba(2,132,199,0.38),0_2px_8px_-1px_rgba(2,132,199,0.24)] dark:shadow-[0_0_0_1px_rgba(6,16,24,0.9),0_8px_26px_-2px_rgba(14,165,233,0.48),0_0_36px_2px_rgba(14,165,233,0.28)]",
    glowDarkClass:
      "shadow-[0_0_0_1px_rgba(6,16,24,0.9),0_8px_26px_-2px_rgba(14,165,233,0.48),0_0_36px_2px_rgba(14,165,233,0.28)]",
    glowLightClass:
      "shadow-[0_8px_24px_-4px_rgba(2,132,199,0.38),0_2px_8px_-1px_rgba(2,132,199,0.24)]",
    textClass: "text-white",
    divider: "rgba(186, 230, 253, 0.28)",
    plusBadgeFill: "#bae6fd",
    plusStroke: "#0284c7",
    chevronColor: "#e0f2fe",
    segmentHover: "rgba(255, 255, 255, 0.12)",
    sheenGradient: DEFAULT_SHEEN,
    focusRing: "focus-visible:ring-sky-300",
    menuAccentText: "text-sky-600 dark:text-sky-300",
    menuItemActiveBg: "bg-sky-500/[0.08] dark:bg-sky-500/15",
    iconTileHover:
      "group-hover:border-sky-200/90 group-hover:bg-sky-50/90 group-hover:text-sky-600 dark:group-hover:border-sky-500/30 dark:group-hover:bg-sky-500/15 dark:group-hover:text-sky-300",
    iconTileSelected:
      "border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-500/35 dark:bg-sky-500/20 dark:text-sky-200",
  },
  emerald: {
    surfaceGradient:
      "linear-gradient(180deg, #10b981 0%, #059669 48%, #079f6f 82%, #14b882 100%)",
    borderGradient:
      "linear-gradient(180deg, #6ee7b7 0%, #10b981 50%, #34d399 100%)",
    innerShadow:
      "inset 0 1px 1px rgba(255, 255, 255, 0.32), inset 0 -1px 1px rgba(110, 231, 183, 0.34), inset 0 0 12px rgba(52, 211, 153, 0.24)",
    glowAutoClass:
      "shadow-[0_8px_24px_-4px_rgba(5,150,105,0.36),0_2px_8px_-1px_rgba(5,150,105,0.22)] dark:shadow-[0_0_0_1px_rgba(6,20,16,0.9),0_8px_26px_-2px_rgba(16,185,129,0.46),0_0_36px_2px_rgba(16,185,129,0.26)]",
    glowDarkClass:
      "shadow-[0_0_0_1px_rgba(6,20,16,0.9),0_8px_26px_-2px_rgba(16,185,129,0.46),0_0_36px_2px_rgba(16,185,129,0.26)]",
    glowLightClass:
      "shadow-[0_8px_24px_-4px_rgba(5,150,105,0.36),0_2px_8px_-1px_rgba(5,150,105,0.22)]",
    textClass: "text-white",
    divider: "rgba(167, 243, 208, 0.28)",
    plusBadgeFill: "#bbf7d0",
    plusStroke: "#059669",
    chevronColor: "#d1fae5",
    segmentHover: "rgba(255, 255, 255, 0.12)",
    sheenGradient: DEFAULT_SHEEN,
    focusRing: "focus-visible:ring-emerald-300",
    menuAccentText: "text-emerald-600 dark:text-emerald-300",
    menuItemActiveBg: "bg-emerald-500/[0.08] dark:bg-emerald-500/15",
    iconTileHover:
      "group-hover:border-emerald-200/90 group-hover:bg-emerald-50/90 group-hover:text-emerald-600 dark:group-hover:border-emerald-500/30 dark:group-hover:bg-emerald-500/15 dark:group-hover:text-emerald-300",
    iconTileSelected:
      "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/35 dark:bg-emerald-500/20 dark:text-emerald-200",
  },
  amber: {
    surfaceGradient:
      "linear-gradient(180deg, #f59e0b 0%, #d97706 48%, #e07f08 82%, #f09a11 100%)",
    borderGradient:
      "linear-gradient(180deg, #fcd34d 0%, #f59e0b 50%, #fbbf24 100%)",
    innerShadow:
      "inset 0 1px 1px rgba(255, 255, 255, 0.34), inset 0 -1px 1px rgba(252, 211, 77, 0.36), inset 0 0 12px rgba(251, 191, 36, 0.24)",
    glowAutoClass:
      "shadow-[0_8px_24px_-4px_rgba(217,119,6,0.36),0_2px_8px_-1px_rgba(217,119,6,0.22)] dark:shadow-[0_0_0_1px_rgba(24,14,4,0.9),0_8px_26px_-2px_rgba(245,158,11,0.46),0_0_36px_2px_rgba(245,158,11,0.26)]",
    glowDarkClass:
      "shadow-[0_0_0_1px_rgba(24,14,4,0.9),0_8px_26px_-2px_rgba(245,158,11,0.46),0_0_36px_2px_rgba(245,158,11,0.26)]",
    glowLightClass:
      "shadow-[0_8px_24px_-4px_rgba(217,119,6,0.36),0_2px_8px_-1px_rgba(217,119,6,0.22)]",
    textClass: "text-white",
    divider: "rgba(254, 243, 199, 0.3)",
    plusBadgeFill: "#fef3c7",
    plusStroke: "#b45309",
    chevronColor: "#fef3c7",
    segmentHover: "rgba(255, 255, 255, 0.12)",
    sheenGradient: DEFAULT_SHEEN,
    focusRing: "focus-visible:ring-amber-300",
    menuAccentText: "text-amber-600 dark:text-amber-300",
    menuItemActiveBg: "bg-amber-500/[0.08] dark:bg-amber-500/15",
    iconTileHover:
      "group-hover:border-amber-200/90 group-hover:bg-amber-50/90 group-hover:text-amber-600 dark:group-hover:border-amber-500/30 dark:group-hover:bg-amber-500/15 dark:group-hover:text-amber-300",
    iconTileSelected:
      "border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-500/35 dark:bg-amber-500/20 dark:text-amber-200",
  },
  rose: {
    surfaceGradient:
      "linear-gradient(180deg, #f43f5e 0%, #e11d48 48%, #e6234e 82%, #f23d60 100%)",
    borderGradient:
      "linear-gradient(180deg, #fda4af 0%, #f43f5e 50%, #fb7185 100%)",
    innerShadow:
      "inset 0 1px 1px rgba(255, 255, 255, 0.32), inset 0 -1px 1px rgba(253, 164, 175, 0.36), inset 0 0 12px rgba(251, 113, 133, 0.25)",
    glowAutoClass:
      "shadow-[0_8px_24px_-4px_rgba(225,29,72,0.38),0_2px_8px_-1px_rgba(225,29,72,0.22)] dark:shadow-[0_0_0_1px_rgba(24,6,12,0.9),0_8px_26px_-2px_rgba(225,29,72,0.5),0_0_36px_2px_rgba(244,63,94,0.28)]",
    glowDarkClass:
      "shadow-[0_0_0_1px_rgba(24,6,12,0.9),0_8px_26px_-2px_rgba(225,29,72,0.5),0_0_36px_2px_rgba(244,63,94,0.28)]",
    glowLightClass:
      "shadow-[0_8px_24px_-4px_rgba(225,29,72,0.38),0_2px_8px_-1px_rgba(225,29,72,0.22)]",
    textClass: "text-white",
    divider: "rgba(254, 205, 211, 0.28)",
    plusBadgeFill: "#fecdd3",
    plusStroke: "#e11d48",
    chevronColor: "#ffe4e6",
    segmentHover: "rgba(255, 255, 255, 0.12)",
    sheenGradient: DEFAULT_SHEEN,
    focusRing: "focus-visible:ring-rose-300",
    menuAccentText: "text-rose-600 dark:text-rose-300",
    menuItemActiveBg: "bg-rose-500/[0.08] dark:bg-rose-500/15",
    iconTileHover:
      "group-hover:border-rose-200/90 group-hover:bg-rose-50/90 group-hover:text-rose-600 dark:group-hover:border-rose-500/30 dark:group-hover:bg-rose-500/15 dark:group-hover:text-rose-300",
    iconTileSelected:
      "border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/35 dark:bg-rose-500/20 dark:text-rose-200",
  },
  white: {
    surfaceGradient:
      "linear-gradient(180deg, #ffffff 0%, #f8f9fb 48%, #f3f5f8 82%, #fbfcfe 100%)",
    borderGradient:
      "linear-gradient(180deg, #ffffff 0%, #d4d8e1 50%, #e5e8ef 100%)",
    innerShadow:
      "inset 0 1px 1px rgba(255, 255, 255, 0.95), inset 0 -1px 1px rgba(15, 23, 42, 0.06), inset 0 0 10px rgba(255, 255, 255, 0.8)",
    glowAutoClass:
      "shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_8px_24px_-4px_rgba(15,23,42,0.12),0_2px_8px_-1px_rgba(15,23,42,0.06)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.16),0_8px_26px_-2px_rgba(255,255,255,0.22),0_0_34px_2px_rgba(255,255,255,0.14)]",
    glowDarkClass:
      "shadow-[0_0_0_1px_rgba(255,255,255,0.16),0_8px_26px_-2px_rgba(255,255,255,0.22),0_0_34px_2px_rgba(255,255,255,0.14)]",
    glowLightClass:
      "shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_8px_24px_-4px_rgba(15,23,42,0.12),0_2px_8px_-1px_rgba(15,23,42,0.06)]",
    textClass: "text-zinc-900",
    divider: "rgba(15, 23, 42, 0.12)",
    plusBadgeFill: "#18181b",
    plusStroke: "#ffffff",
    chevronColor: "#3f3f46",
    segmentHover: "rgba(15, 23, 42, 0.05)",
    sheenGradient:
      "linear-gradient(90deg, transparent 0%, rgba(148,163,184,0.22) 50%, transparent 100%)",
    focusRing: "focus-visible:ring-zinc-400",
    menuAccentText: "text-zinc-900 dark:text-zinc-100",
    menuItemActiveBg: "bg-zinc-900/[0.06] dark:bg-white/10",
    iconTileHover:
      "group-hover:border-zinc-300 group-hover:bg-zinc-100 group-hover:text-zinc-900 dark:group-hover:border-white/25 dark:group-hover:bg-white/10 dark:group-hover:text-white",
    iconTileSelected:
      "border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-white/25 dark:bg-white/15 dark:text-white",
  },
};

function parseShortcutTokens(shortcut: string): string[] {
  if (shortcut.includes("+")) {
    return shortcut
      .split("+")
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return Array.from(shortcut).filter((char) => char.trim().length > 0);
}

function FilledPlusSquareIcon({
  size,
  badgeFill,
  plusStroke,
}: {
  size: number;
  badgeFill: string;
  plusStroke: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.25"
        y="1.25"
        width="17.5"
        height="17.5"
        rx="4.5"
        fill={badgeFill}
      />
      <path
        d="M10 6.1V13.9M6.1 10H13.9"
        stroke={plusStroke}
        strokeWidth="2.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronDownIcon({
  size,
  color,
}: {
  size: number;
  color: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M3.75 6L8 10.25L12.25 6"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const LuminousSplitButton = React.forwardRef<
  HTMLDivElement,
  LuminousSplitButtonProps
>(function LuminousSplitButton(
  {
    label = "New",
    icon,
    size = "md",
    variant = "violet",
    theme = "auto",
    glow = true,
    disabled = false,
    items = DEFAULT_ITEMS,
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    onPrimaryClick,
    onSelectItem,
    menuTriggerLabel = "More options",
    className,
    ...rest
  },
  forwardedRef
) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = React.useId();
  const safeId = React.useMemo(
    () => rawId.replace(/[^a-zA-Z0-9_-]/g, ""),
    [rawId]
  );
  const menuId = `luminous-split-menu-${safeId}`;

  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const [activeIndex, setActiveIndex] = React.useState<number>(-1);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [sheenKey, setSheenKey] = React.useState<number>(0);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const isControlled = controlledOpen !== undefined;
  const isOpen = disabled
    ? false
    : isControlled
      ? controlledOpen
      : uncontrolledOpen;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (disabled && next) return;
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [disabled, isControlled, onOpenChange]
  );

  const mergeRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  // Close menu on outside pointer press or Escape
  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, setOpen]);

  // Focus active item when navigating with keyboard
  React.useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      itemRefs.current[activeIndex]?.focus();
    }
  }, [isOpen, activeIndex]);

  const findNextEnabledIndex = React.useCallback(
    (startIndex: number, direction: 1 | -1) => {
      if (items.length === 0) return -1;
      for (let step = 1; step <= items.length; step++) {
        const idx =
          (startIndex + direction * step + items.length) % items.length;
        if (!items[idx]?.disabled) return idx;
      }
      return -1;
    },
    [items]
  );

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex(findNextEnabledIndex(-1, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex(findNextEnabledIndex(0, -1));
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => findNextEnabledIndex(prev, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        findNextEnabledIndex(prev < 0 ? 0 : prev, -1)
      );
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(findNextEnabledIndex(-1, 1));
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(findNextEnabledIndex(0, -1));
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const handlePrimaryAction = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!prefersReducedMotion) {
      setSheenKey((k) => k + 1);
    }
    onPrimaryClick?.(e);
  };

  const handleSelect = (item: SplitButtonMenuItem) => {
    if (item.disabled) return;
    setSelectedId(item.id);
    item.onSelect?.();
    onSelectItem?.(item);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const sizeConfig = SIZE_STYLES[size] ?? SIZE_STYLES.md;
  const tokens = VARIANT_TOKENS[variant] ?? VARIANT_TOKENS.violet;

  const isForcedDark = theme === "dark";
  const isForcedLight = theme === "light";

  const glowClass =
    !glow || disabled
      ? ""
      : isForcedDark
        ? tokens.glowDarkClass
        : isForcedLight
          ? tokens.glowLightClass
          : tokens.glowAutoClass;

  const menuSurfaceClass = isForcedDark
    ? "bg-[#12131d]/95 border-[#2b2942] text-zinc-100 shadow-[0_20px_48px_-12px_rgba(3,3,10,0.85),inset_0_1px_0_rgba(255,255,255,0.06)]"
    : isForcedLight
      ? "bg-white/98 border-zinc-200/80 text-zinc-900 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14),0_4px_12px_-2px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.95)]"
      : "bg-white/98 dark:bg-[#12131d]/95 border-zinc-200/80 dark:border-[#2b2942] text-zinc-900 dark:text-zinc-100 shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14),0_4px_12px_-2px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[0_20px_48px_-12px_rgba(3,3,10,0.85),inset_0_1px_0_rgba(255,255,255,0.06)]";

  const itemHoverClass = isForcedDark
    ? "hover:bg-white/[0.05] focus-visible:bg-white/[0.07]"
    : isForcedLight
      ? "hover:bg-zinc-50 focus-visible:bg-zinc-100/80"
      : "hover:bg-zinc-50 dark:hover:bg-white/[0.05] focus-visible:bg-zinc-100/80 dark:focus-visible:bg-white/[0.07]";

  const mutedTextClass = isForcedDark
    ? "text-zinc-400"
    : isForcedLight
      ? "text-zinc-500"
      : "text-zinc-500 dark:text-zinc-400";

  const iconTileBaseClass = isForcedDark
    ? "bg-white/[0.04] border-white/[0.08] text-zinc-400"
    : isForcedLight
      ? "bg-zinc-50/90 border-zinc-200/80 text-zinc-500 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      : "bg-zinc-50/90 dark:bg-white/[0.04] border-zinc-200/80 dark:border-white/[0.08] text-zinc-500 dark:text-zinc-400 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none";

  const keycapClass = isForcedDark
    ? "bg-gradient-to-b from-white/[0.09] to-white/[0.03] text-zinc-400 border-white/[0.11] shadow-[0_1px_0_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.08)] group-hover:border-white/[0.18] group-hover:text-zinc-200"
    : isForcedLight
      ? "bg-gradient-to-b from-white to-zinc-50/95 text-zinc-500 border-zinc-200/90 shadow-[0_1px_0_rgba(15,23,42,0.07),inset_0_1px_0_rgba(255,255,255,0.95)] group-hover:border-zinc-300 group-hover:text-zinc-700"
      : "bg-gradient-to-b from-white to-zinc-50/95 dark:from-white/[0.09] dark:to-white/[0.03] text-zinc-500 dark:text-zinc-400 border-zinc-200/90 dark:border-white/[0.11] shadow-[0_1px_0_rgba(15,23,42,0.07),inset_0_1px_0_rgba(255,255,255,0.95)] dark:shadow-[0_1px_0_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.08)] group-hover:border-zinc-300 dark:group-hover:border-white/[0.18] group-hover:text-zinc-700 dark:group-hover:text-zinc-200";

  return (
    <div
      ref={mergeRefs}
      role="group"
      aria-label={`${label} actions`}
      className={cn(
        "relative inline-flex select-none font-sans antialiased",
        className
      )}
      {...rest}
    >
      {/* Gradient Bezel Shell */}
      <motion.div
        whileHover={
          disabled || prefersReducedMotion
            ? undefined
            : { y: -1, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } }
        }
        whileTap={
          disabled || prefersReducedMotion
            ? undefined
            : { scale: 0.985, transition: { duration: 0.1 } }
        }
        onHoverStart={() => {
          if (!disabled && !prefersReducedMotion) {
            setSheenKey((k) => k + 1);
          }
        }}
        className={cn(
          "relative p-[1.25px] transition-shadow duration-200",
          sizeConfig.radius,
          glowClass,
          disabled && "opacity-50 grayscale-[35%] cursor-not-allowed"
        )}
        style={{
          background: tokens.borderGradient,
        }}
      >
        {/* Inner Backlit Surface */}
        <div
          className={cn(
            "relative flex items-stretch overflow-hidden",
            sizeConfig.height,
            sizeConfig.innerRadius
          )}
          style={{
            background: tokens.surfaceGradient,
            boxShadow: tokens.innerShadow,
          }}
        >
          {/* Event-driven specular light sweep (triggers once on hover/click, never loops) */}
          {!prefersReducedMotion && !disabled && sheenKey > 0 && (
            <motion.span
              key={sheenKey}
              aria-hidden="true"
              initial={{ x: "-130%", opacity: 0 }}
              animate={{ x: "230%", opacity: [0, 0.42, 0] }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12"
              style={{
                background: tokens.sheenGradient,
              }}
            />
          )}

          {/* Primary Action Segment (~74%) */}
          <button
            type="button"
            disabled={disabled}
            onClick={handlePrimaryAction}
            className={cn(
              "relative z-10 inline-flex items-center justify-center font-medium tracking-[-0.012em] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset",
              tokens.textClass,
              sizeConfig.primaryPadding,
              sizeConfig.gap,
              sizeConfig.text,
              tokens.focusRing,
              disabled ? "cursor-not-allowed" : "cursor-pointer"
            )}
            onMouseEnter={(e) => {
              if (!disabled) {
                e.currentTarget.style.backgroundColor = tokens.segmentHover;
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            {icon ?? (
              <FilledPlusSquareIcon
                size={sizeConfig.iconSize}
                badgeFill={tokens.plusBadgeFill}
                plusStroke={tokens.plusStroke}
              />
            )}
            <span className="whitespace-nowrap">{label}</span>
          </button>

          {/* Translucent Vertical Divider */}
          <span
            aria-hidden="true"
            className="relative z-10 w-px self-stretch"
            style={{ backgroundColor: tokens.divider }}
          />

          {/* Dropdown Trigger Segment (~26%) */}
          <button
            ref={triggerRef}
            type="button"
            disabled={disabled}
            aria-label={menuTriggerLabel}
            aria-haspopup="menu"
            aria-expanded={isOpen}
            aria-controls={menuId}
            onClick={() => {
              const next = !isOpen;
              setOpen(next);
              if (next) {
                setActiveIndex(-1);
              }
            }}
            onKeyDown={handleTriggerKeyDown}
            className={cn(
              "relative z-10 inline-flex items-center justify-center transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset",
              sizeConfig.triggerWidth,
              tokens.focusRing,
              disabled ? "cursor-not-allowed" : "cursor-pointer"
            )}
            style={{
              backgroundColor: isOpen ? tokens.segmentHover : "transparent",
            }}
            onMouseEnter={(e) => {
              if (!disabled) {
                e.currentTarget.style.backgroundColor = tokens.segmentHover;
              }
            }}
            onMouseLeave={(e) => {
              if (!isOpen) {
                e.currentTarget.style.backgroundColor = "transparent";
              }
            }}
          >
            <motion.span
              animate={{ rotate: isOpen ? 180 : 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 420, damping: 32 }
              }
              className="inline-flex items-center justify-center"
            >
              <ChevronDownIcon
                size={sizeConfig.chevronSize}
                color={tokens.chevronColor}
              />
            </motion.span>
          </button>
        </div>
      </motion.div>

      {/* Dropdown Menu Popover */}
      <AnimatePresence>
        {isOpen && items.length > 0 && (
          <motion.div
            id={menuId}
            role="menu"
            aria-orientation="vertical"
            onKeyDown={handleMenuKeyDown}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.97 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -4, scale: 0.98 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 460, damping: 34, mass: 0.75 }
            }
            style={{ transformOrigin: "top right" }}
            className={cn(
              "absolute right-0 top-full z-50 mt-2.5 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-xl",
              sizeConfig.menuWidth,
              menuSurfaceClass
            )}
          >
            {items.map((item, idx) => {
              const isSelected = selectedId === item.id;
              const shortcutTokens = item.shortcut
                ? parseShortcutTokens(item.shortcut)
                : [];
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => handleSelect(item)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-150 focus:outline-none",
                    item.disabled
                      ? "cursor-not-allowed opacity-45"
                      : cn("cursor-pointer", itemHoverClass),
                    isSelected && tokens.menuItemActiveBg
                  )}
                >
                  {item.icon && (
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150",
                        isSelected
                          ? tokens.iconTileSelected
                          : cn(iconTileBaseClass, tokens.iconTileHover)
                      )}
                    >
                      {item.icon}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] font-medium leading-tight tracking-[-0.01em]">
                      <span className="truncate">{item.label}</span>
                      {isSelected && (
                        <Check
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            tokens.menuAccentText
                          )}
                        />
                      )}
                    </span>
                    {item.description && (
                      <span
                        className={cn(
                          "mt-0.5 block truncate text-[11.5px] leading-snug",
                          mutedTextClass
                        )}
                      >
                        {item.description}
                      </span>
                    )}
                  </span>
                  {shortcutTokens.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="ml-1 inline-flex shrink-0 items-center gap-1"
                    >
                      {shortcutTokens.map((key, keyIdx) => (
                        <kbd
                          key={`${item.id}-key-${keyIdx}`}
                          className={cn(
                            "inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-[5px] border px-1 font-sans text-[11px] font-medium leading-none transition-colors duration-150",
                            keycapClass
                          )}
                        >
                          {key}
                        </kbd>
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

LuminousSplitButton.displayName = "LuminousSplitButton";

export {
  LuminousSplitButton,
  LuminousSplitButton as component,
  LuminousSplitButton as Component,
};
export default LuminousSplitButton;
