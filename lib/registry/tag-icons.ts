import type { LucideIcon } from "lucide-react";
import {
  Accessibility,
  Activity,
  Anchor,
  Aperture,
  AppWindow,
  Atom,
  Award,
  BadgeCheck,
  BarChart3,
  Bell,
  Blend,
  Blocks,
  Bookmark,
  Box,
  Braces,
  Calendar,
  CheckCheck,
  CircleDollarSign,
  ClipboardList,
  Cloud,
  CloudSun,
  Code2,
  Compass,
  Component,
  Cpu,
  Crosshair,
  Database,
  Diamond,
  Disc3,
  ExternalLink,
  FastForward,
  Film,
  Fingerprint,
  Flag,
  Flame,
  Flashlight,
  FolderKanban,
  Frame,
  GalleryHorizontalEnd,
  Gauge,
  Gem,
  Grid2x2,
  Grip,
  Hand,
  Hash,
  Hexagon,
  IdCard,
  Image,
  Infinity as InfinityIcon,
  KeyRound,
  Layers2,
  Layers3,
  LayoutDashboard,
  LayoutTemplate,
  List,
  MapPin,
  Megaphone,
  Menu,
  MessageSquareText,
  Milestone,
  MonitorSmartphone,
  Moon,
  MousePointerClick,
  Newspaper,
  Octagon,
  Orbit,
  Package,
  PanelBottom,
  PanelLeft,
  PanelTop,
  PenTool,
  Pentagon,
  Pin,
  Pipette,
  Puzzle,
  Radar,
  Radio,
  Ribbon,
  Rocket,
  Ruler,
  Satellite,
  Scan,
  ScrollText,
  Shapes,
  Shield,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Sparkle,
  Spline,
  SquareChevronDown,
  SquareStack,
  Star,
  Sticker,
  Sun,
  Table,
  Target,
  Terminal,
  TextCursorInput,
  Ticket,
  Timer,
  ToggleRight,
  Triangle,
  Tv,
  Type,
  User,
  Volume2,
  WandSparkles,
  Waypoints,
  Wind,
  Wrench,
  Zap,
} from "lucide-react";
import { normalizeTag } from "./taxonomy";

/**
 * Explicit semantic icon mapping for known registry and taxonomy tags.
 * Every tag gets a distinct, scannable Lucide icon.
 */
const EXACT_TAG_ICONS: Record<string, LucideIcon> = {
  // Motion & effects
  animation: Orbit,
  "framer-motion": Zap,
  motion: Orbit,
  kinetic: Activity,
  effect: WandSparkles,
  effects: WandSparkles,
  glow: Sun,
  shimmer: Sparkle,
  spotlight: Flashlight,
  parallax: Layers3,
  morph: Shuffle,
  gsap: FastForward,

  // Styling & visuals
  tailwind: Wind,
  gradient: Blend,
  glassmorphism: Gem,
  "3d": Box,
  webgl: Aperture,
  canvas: Frame,
  svg: Spline,
  vector: Waypoints,
  "dot-matrix": Grip,
  "swiss-design": Ruler,
  retro: Tv,
  "dark-mode": Moon,
  tactile: Fingerprint,

  // Interaction & controls
  hover: MousePointerClick,
  interactive: Hand,
  button: ToggleRight,
  buttons: ToggleRight,
  cta: Megaphone,
  input: TextCursorInput,
  form: ClipboardList,
  forms: ClipboardList,
  dropdown: SquareChevronDown,
  popover: SquareChevronDown,
  menu: Menu,
  carousel: GalleryHorizontalEnd,
  slider: SlidersHorizontal,
  scroll: ScrollText,
  accessible: Accessibility,
  validation: CheckCheck,

  // Surfaces, blocks & navigation
  card: IdCard,
  cards: IdCard,
  badge: Award,
  badges: Award,
  verified: BadgeCheck,
  block: Blocks,
  blocks: Blocks,
  hero: PanelTop,
  heroes: PanelTop,
  widget: Gauge,
  widgets: Gauge,
  bento: LayoutDashboard,
  "bento-grid": Grid2x2,
  navigation: Compass,
  nav: Compass,
  navbar: Menu,
  header: PanelTop,
  footer: PanelBottom,
  sidebar: PanelLeft,
  layout: LayoutTemplate,
  page: LayoutTemplate,
  dialog: AppWindow,
  modal: AppWindow,
  tooltip: MessageSquareText,
  tabs: FolderKanban,
  toast: Bell,
  "command-menu": Terminal,
  responsive: MonitorSmartphone,

  // Icons, media & content
  icons: Shapes,
  icon: Sticker,
  logo: Hexagon,
  editorial: Newspaper,
  poster: Image,
  text: Type,
  typography: Type,
  clock: Timer,
  weather: CloudSun,
  analytics: BarChart3,
  charts: BarChart3,
  pricing: CircleDollarSign,
  saas: Cloud,

  // Tech & hardware
  radix: Component,
  react: Atom,
  typescript: Braces,
  hook: Anchor,
  hooks: Anchor,
  state: Database,
  utility: Wrench,
  hardware: Cpu,
  handheld: Smartphone,
  ui: SquareStack,

  // Custom registry tags
  abushaid: User,
  emotionwheel: Smile,
  open: ExternalLink,
  probe: Radar,
  unlimiteddesignhero: InfinityIcon,
};

/**
 * Keyword substring fallback rules for newly created or custom tags.
 */
const KEYWORD_TAG_ICONS: Array<{ pattern: RegExp; icon: LucideIcon }> = [
  { pattern: /(anim|motion|spring|transition)/, icon: Orbit },
  { pattern: /(hover|click|cursor|pointer)/, icon: MousePointerClick },
  { pattern: /(btn|button|toggle|switch)/, icon: ToggleRight },
  { pattern: /(card|tile|panel)/, icon: IdCard },
  { pattern: /(hero|banner|landing)/, icon: PanelTop },
  { pattern: /(nav|menu|header|route)/, icon: Compass },
  { pattern: /(grid|bento|masonry)/, icon: Grid2x2 },
  { pattern: /(chart|metric|kpi|stat|data|graph)/, icon: BarChart3 },
  { pattern: /(form|field|input|search|filter)/, icon: TextCursorInput },
  { pattern: /(color|palette|theme|paint)/, icon: Pipette },
  { pattern: /(dark|night|moon)/, icon: Moon },
  { pattern: /(light|sun|glow|neon)/, icon: Sun },
  { pattern: /(fire|flame|hot)/, icon: Flame },
  { pattern: /(audio|sound|music|voice)/, icon: Volume2 },
  { pattern: /(video|film|media|player)/, icon: Film },
  { pattern: /(image|photo|gallery|poster)/, icon: Image },
  { pattern: /(map|geo|location|pin)/, icon: MapPin },
  { pattern: /(date|time|calendar|schedule|clock)/, icon: Calendar },
  { pattern: /(table|sheet|matrix)/, icon: Table },
  { pattern: /(list|feed|timeline)/, icon: List },
  { pattern: /(user|profile|avatar|team|auth)/, icon: User },
  { pattern: /(code|dev|syntax|ast|cli|terminal)/, icon: Code2 },
  { pattern: /(draw|pen|svg|vector|path)/, icon: PenTool },
  { pattern: /(widget|plugin|module|addon)/, icon: Puzzle },
  { pattern: /(price|pay|wallet|bill|cart|shop)/, icon: CircleDollarSign },
  { pattern: /(security|shield|lock|safe)/, icon: Shield },
  { pattern: /(ai|bot|magic|spark|effect)/, icon: WandSparkles },
  { pattern: /(mobile|phone|device|app)/, icon: Smartphone },
];

/**
 * Deterministic fallback pool so arbitrary custom tags still receive varied icons.
 */
const FALLBACK_ICON_POOL: readonly LucideIcon[] = [
  Bookmark,
  Crosshair,
  Diamond,
  Disc3,
  Flag,
  Hash,
  KeyRound,
  Layers2,
  Milestone,
  Octagon,
  Package,
  Pentagon,
  Pin,
  Radio,
  Ribbon,
  Rocket,
  Satellite,
  Scan,
  Star,
  Target,
  Ticket,
  Triangle,
];

function hashTag(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Returns a distinct, semantically matched Lucide icon for any component tag.
 */
export function getTagIcon(tag: string): LucideIcon {
  const normalized = normalizeTag(tag) || tag.trim().toLowerCase();
  if (!normalized) return Hash;

  const exact = EXACT_TAG_ICONS[normalized];
  if (exact) return exact;

  for (const rule of KEYWORD_TAG_ICONS) {
    if (rule.pattern.test(normalized)) {
      return rule.icon;
    }
  }

  return FALLBACK_ICON_POOL[hashTag(normalized) % FALLBACK_ICON_POOL.length];
}
