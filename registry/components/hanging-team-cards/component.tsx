"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type TeamAvatarPreset =
  | "maya"
  | "leo"
  | "noah"
  | "amina"
  | "sora"
  | "mateo"
  | "elena"
  | "devon";

export interface TeamMemberProject {
  category: string;
  title: string;
}

export interface HangingTeamMember {
  id: string;
  /** Short badge index shown in top-right (e.g. "01"). Defaults to 1-based index. */
  number?: string;
  name: string;
  role: string;
  location: string;
  bio: string;
  email: string;
  /** Optional portrait image URL. Falls back to built-in 3D-shaded SVG character illustration. */
  avatar?: string;
  /** Built-in studio character illustration preset when no avatar URL is supplied. */
  preset?: TeamAvatarPreset;
  /** Backdrop tint for the portrait frame (any CSS color). */
  backdrop?: string;
  /** Selected projects listed on the holographic back face. */
  projects?: TeamMemberProject[];
  /** Optional resting tilt in degrees. */
  restTilt?: number;
  /** Optional cord drop length in pixels for staggered hanging rhythm. */
  cordLength?: number;
}

export interface HangingTeamCardsProps extends React.ComponentProps<"section"> {
  className?: string;
  members?: HangingTeamMember[];
  eyebrow?: string;
  headingPrimary?: string;
  headingAccent?: string;
  description?: string;
  teamCountLabel?: string;
  badgeHeaderLabel?: string;
  viewProfileLabel?: string;
  footerLeftLabel?: string;
  footerRightLabel?: string;
  /** Optional member ID to start flipped to the holographic profile back. */
  defaultFlippedId?: string;
  /** Holographic foil shimmer intensity on hover and back face (0 to 1). */
  shimmerIntensity?: number;
  /** Enables spring-driven clothesline wave & pendulum cord sway physics. */
  swingPhysics?: boolean;
  /** Vertical catenary sag of the overhead wire in pixels. */
  wireSag?: number;
  /** When false, flipping a card smoothly returns other flipped cards to front. */
  allowMultipleFlipped?: boolean;
  /** Shows or hides the bottom studio hint strip. */
  showFooterHints?: boolean;
  /** Called whenever the set of flipped card IDs changes. */
  onFlippedChange?: (flippedIds: string[]) => void;
}

const DEFAULT_MEMBERS: HangingTeamMember[] = [
  {
    id: "maya-bennett",
    number: "01",
    name: "Maya Bennett",
    role: "Creative Director",
    location: "London, UK",
    bio: "Turning interesting ideas into things people remember.",
    email: "maya@example.com",
    preset: "maya",
    backdrop: "#E8C6E8",
    projects: [
      { category: "Identity", title: "Forma" },
      { category: "Campaign", title: "Light" },
    ],
    restTilt: -2.2,
    cordLength: 26,
  },
  {
    id: "leo-carter",
    number: "02",
    name: "Leo Carter",
    role: "Motion Designer",
    location: "Berlin, DE",
    bio: "Making everyday interactions feel a little more alive.",
    email: "leo@example.com",
    preset: "leo",
    backdrop: "#DDD9EC",
    projects: [
      { category: "Motion", title: "Orbit" },
      { category: "Launch", title: "Loop" },
    ],
    restTilt: 1.5,
    cordLength: 56,
  },
  {
    id: "noah-williams",
    number: "03",
    name: "Noah Williams",
    role: "Product Designer",
    location: "New York, US",
    bio: "Designing small details that make the big picture work.",
    email: "noah@example.com",
    preset: "noah",
    backdrop: "#E8B968",
    projects: [
      { category: "Product", title: "Atlas" },
      { category: "System", title: "Mono" },
    ],
    restTilt: -1.3,
    cordLength: 36,
  },
  {
    id: "amina-yusuf",
    number: "04",
    name: "Amina Yusuf",
    role: "Brand Designer",
    location: "Amsterdam, NL",
    bio: "Building visual worlds with warmth and a point of view.",
    email: "amina@example.com",
    preset: "amina",
    backdrop: "#DEDBF0",
    projects: [
      { category: "Brand", title: "Ordinary" },
      { category: "Editorial", title: "Frame" },
    ],
    restTilt: 1.9,
    cordLength: 48,
  },
  {
    id: "sora-takahashi",
    number: "05",
    name: "Sora Takahashi",
    role: "Design Engineer",
    location: "Tokyo, JP",
    bio: "Crafting fluid interfaces where physics and code feel effortless.",
    email: "sora@example.com",
    preset: "sora",
    backdrop: "#CBE6DF",
    projects: [
      { category: "Web", title: "Kinetix" },
      { category: "Tooling", title: "Canvas" },
    ],
    restTilt: -1.8,
    cordLength: 30,
  },
  {
    id: "mateo-silva",
    number: "06",
    name: "Mateo Silva",
    role: "3D & Visual Artist",
    location: "Lisbon, PT",
    bio: "Sculpting tactile lighting, soft surfaces, and playful worlds.",
    email: "mateo@example.com",
    preset: "mateo",
    backdrop: "#F0D0C2",
    projects: [
      { category: "3D", title: "Solstice" },
      { category: "Visual", title: "Clay" },
    ],
    restTilt: 1.4,
    cordLength: 54,
  },
  {
    id: "elena-novak",
    number: "07",
    name: "Elena Novak",
    role: "Type Designer",
    location: "Prague, CZ",
    bio: "Shaping letterforms with rhythm, clarity, and quiet character.",
    email: "elena@example.com",
    preset: "elena",
    backdrop: "#D2E0F2",
    projects: [
      { category: "Type", title: "Soraia" },
      { category: "Editorial", title: "Index" },
    ],
    restTilt: -1.6,
    cordLength: 40,
  },
  {
    id: "devon-brooks",
    number: "08",
    name: "Devon Brooks",
    role: "Creative Technologist",
    location: "Toronto, CA",
    bio: "Prototyping weird, joyful ideas until they feel inevitable.",
    email: "devon@example.com",
    preset: "devon",
    backdrop: "#E5DEC6",
    projects: [
      { category: "Lab", title: "Signal" },
      { category: "Interactive", title: "Pulse" },
    ],
    restTilt: 2.0,
    cordLength: 32,
  },
];

const ALL_PRESETS: TeamAvatarPreset[] = [
  "maya",
  "leo",
  "noah",
  "amina",
  "sora",
  "mateo",
  "elena",
  "devon",
];

const WIRE_NODES = 21;
const WIRE_TOP = 16;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const QrCodeSvg = React.memo(function QrCodeSvg({ seed }: { seed: string }) {
  const size = 15;
  const cells = React.useMemo(() => {
    const grid: boolean[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => false)
    );
    const setFinder = (ox: number, oy: number) => {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const border = r === 0 || r === 4 || c === 0 || c === 4;
          const center = r === 2 && c === 2;
          grid[oy + r][ox + c] = border || center;
        }
      }
    };
    setFinder(0, 0);
    setFinder(size - 5, 0);
    setFinder(0, size - 5);

    let state = hashString(seed) || 1337;
    const nextBit = () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) % 100 < 52;
    };

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTL = r < 6 && c < 6;
        const inTR = r < 6 && c >= size - 6;
        const inBL = r >= size - 6 && c < 6;
        if (inTL || inTR || inBL) continue;
        grid[r][c] = nextBit();
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${size} ${size}`}
      className="size-full text-neutral-900"
      shapeRendering="crispEdges"
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="currentColor" />
          ) : null
        )
      )}
    </svg>
  );
});

const AvatarArt = React.memo(function AvatarArt({
  preset,
  uid,
  backdrop,
}: {
  preset: TeamAvatarPreset;
  uid: string;
  backdrop: string;
}) {
  const id = `${uid}-${preset}`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      className="size-full select-none"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor={`color-mix(in oklab, ${backdrop} 86%, white)`} />
          <stop offset="100%" stopColor={`color-mix(in oklab, ${backdrop} 90%, black)`} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="32%" r="60%">
          <stop offset="0%" stopColor="white" stopOpacity="0.42" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-skin-light`} x1="0.2" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#F5CFA8" />
          <stop offset="55%" stopColor="#E1AD81" />
          <stop offset="100%" stopColor="#BE835A" />
        </linearGradient>
        <linearGradient id={`${id}-skin-warm`} x1="0.2" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#F2AF88" />
          <stop offset="55%" stopColor="#DC8D67" />
          <stop offset="100%" stopColor="#B46645" />
        </linearGradient>
        <linearGradient id={`${id}-skin-deep`} x1="0.2" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#B88764" />
          <stop offset="55%" stopColor="#926649" />
          <stop offset="100%" stopColor="#6D4832" />
        </linearGradient>
        <linearGradient id={`${id}-skin-olive`} x1="0.2" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#EBC19E" />
          <stop offset="55%" stopColor="#CFA07A" />
          <stop offset="100%" stopColor="#A97855" />
        </linearGradient>
        <linearGradient id={`${id}-maya-hair`} x1="0.3" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#A535E8" />
          <stop offset="58%" stopColor="#C828C8" />
          <stop offset="86%" stopColor="#EE5A38" />
          <stop offset="100%" stopColor="#F58D2D" />
        </linearGradient>
        <linearGradient id={`${id}-maya-hoodie`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#C840DE" />
          <stop offset="100%" stopColor="#8920AE" />
        </linearGradient>
        <linearGradient id={`${id}-leo-hair`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#2B2A30" />
          <stop offset="100%" stopColor="#121116" />
        </linearGradient>
        <linearGradient id={`${id}-leo-shirt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#72665E" />
          <stop offset="100%" stopColor="#463D38" />
        </linearGradient>
        <linearGradient id={`${id}-noah-shirt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#5D8496" />
          <stop offset="100%" stopColor="#355566" />
        </linearGradient>
        <linearGradient id={`${id}-amina-shirt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#B98D96" />
          <stop offset="100%" stopColor="#815A64" />
        </linearGradient>
        <linearGradient id={`${id}-sora-shirt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#3B6E68" />
          <stop offset="100%" stopColor="#234743" />
        </linearGradient>
        <linearGradient id={`${id}-mateo-shirt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#D67C56" />
          <stop offset="100%" stopColor="#9E4F32" />
        </linearGradient>
        <linearGradient id={`${id}-elena-shirt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#506B94" />
          <stop offset="100%" stopColor="#32476A" />
        </linearGradient>
        <linearGradient id={`${id}-devon-shirt`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#5B6148" />
          <stop offset="100%" stopColor="#3A3F2D" />
        </linearGradient>
      </defs>

      <rect width="200" height="200" fill={`url(#${id}-bg)`} />
      <rect width="200" height="200" fill={`url(#${id}-glow)`} />

      {preset === "maya" && (
        <g>
          <path
            d="M55,78 C52,44 74,26 100,26 C126,26 148,44 145,78 C144,108 136,134 128,144 L72,144 C64,134 56,108 55,78 Z"
            fill={`url(#${id}-maya-hair)`}
          />
          <path
            d="M28,200 C32,165 58,150 100,150 C142,150 168,165 172,200 Z"
            fill={`url(#${id}-maya-hoodie)`}
          />
          <path d="M72,152 C82,166 118,166 128,152" fill="none" stroke="#6C158C" strokeWidth="5" strokeLinecap="round" />
          <path d="M84,162 L84,196 M116,162 L116,196" stroke="#F0B8FA" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="82" y="114" width="36" height="44" rx="16" fill={`url(#${id}-skin-light)`} />
          <path
            d="M76,72 C76,56 86,48 100,48 C114,48 124,56 124,72 L124,112 C124,126 113,134 100,134 C87,134 76,126 76,112 Z"
            fill={`url(#${id}-skin-light)`}
          />
          <path
            d="M68,66 C66,42 84,28 102,30 C124,32 138,48 134,76 C132,96 126,118 124,132 C122,110 122,88 120,70 C112,56 96,52 84,60 C78,74 78,108 76,132 C70,114 68,88 68,66 Z"
            fill={`url(#${id}-maya-hair)`}
          />
          <path d="M88,36 C96,32 108,34 114,42" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
          <circle cx="93" cy="86" r="2.6" fill="#231F20" />
          <circle cx="107" cy="86" r="2.6" fill="#231F20" />
          <path d="M89,78 Q93,76 96,78" fill="none" stroke="#4D2A24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M104,78 Q107,76 111,78" fill="none" stroke="#4D2A24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M98,96 Q100,98 103,96" fill="none" stroke="#9B6644" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {preset === "leo" && (
        <g>
          <path d="M20,200 C26,172 56,160 100,160 C144,160 174,172 180,200 Z" fill={`url(#${id}-leo-shirt)`} />
          <path d="M77,120 L123,120 L128,166 C110,174 90,174 72,166 Z" fill={`url(#${id}-skin-warm)`} />
          <circle cx="67" cy="100" r="8" fill="#D58560" />
          <circle cx="133" cy="100" r="8" fill="#D58560" />
          <rect x="68" y="54" width="64" height="86" rx="30" fill={`url(#${id}-skin-warm)`} />
          <path
            d="M66,84 C64,54 74,34 94,34 C112,34 128,44 146,42 C148,54 138,68 126,72 C110,76 90,68 74,70 L72,88 Z"
            fill={`url(#${id}-leo-hair)`}
          />
          <path d="M84,46 C98,42 114,48 130,48" fill="none" stroke="white" strokeOpacity="0.18" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="91" cy="96" r="2.7" fill="#1D1B1E" />
          <circle cx="109" cy="96" r="2.7" fill="#1D1B1E" />
          <ellipse cx="100" cy="105" rx="3" ry="5" fill="#C67452" />
          <ellipse cx="83" cy="104" rx="5.5" ry="3" fill="#E97D63" fillOpacity="0.35" />
          <ellipse cx="117" cy="104" rx="5.5" ry="3" fill="#E97D63" fillOpacity="0.35" />
        </g>
      )}

      {preset === "noah" && (
        <g>
          <path d="M18,200 C24,166 56,154 100,154 C144,154 176,166 182,200 Z" fill={`url(#${id}-noah-shirt)`} />
          <path d="M74,156 C86,166 114,166 126,156" fill="none" stroke="#27404E" strokeWidth="4" strokeLinecap="round" />
          <rect x="81" y="114" width="38" height="48" rx="16" fill={`url(#${id}-skin-deep)`} />
          <circle cx="75" cy="92" r="7" fill="#8C6044" />
          <circle cx="125" cy="92" r="7" fill="#8C6044" />
          <rect x="76" y="54" width="48" height="78" rx="24" fill={`url(#${id}-skin-deep)`} />
          <g fill="#232022">
            <circle cx="82" cy="54" r="13" />
            <circle cx="96" cy="46" r="15" />
            <circle cx="112" cy="50" r="14" />
            <circle cx="121" cy="60" r="11" />
            <circle cx="77" cy="64" r="10" />
            <circle cx="103" cy="58" r="12" />
          </g>
          <path d="M90,40 C98,37 108,39 114,45" fill="none" stroke="white" strokeOpacity="0.16" strokeWidth="3" strokeLinecap="round" />
          <circle cx="92" cy="86" r="2.5" fill="#181515" />
          <circle cx="108" cy="86" r="2.5" fill="#181515" />
          <path d="M88,78 Q92,76 96,78" fill="none" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M104,78 Q108,76 112,78" fill="none" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="100" cy="96" rx="2.6" ry="4.4" fill="#714B33" />
        </g>
      )}

      {preset === "amina" && (
        <g>
          <path
            d="M66,76 C66,46 80,34 100,34 C120,34 134,46 134,76 L146,154 C146,162 138,166 128,166 L72,166 C62,166 54,162 54,154 Z"
            fill="#1D1B1F"
          />
          <path d="M16,200 C22,166 56,154 100,154 C144,154 178,166 184,200 Z" fill={`url(#${id}-amina-shirt)`} />
          <ellipse cx="100" cy="158" rx="34" ry="8" fill="#6F4C55" fillOpacity="0.4" />
          <path d="M78,118 L122,118 L126,158 C110,164 90,164 74,158 Z" fill={`url(#${id}-skin-warm)`} />
          <circle cx="71" cy="96" r="7" fill="#D58560" />
          <circle cx="129" cy="96" r="7" fill="#D58560" />
          <circle cx="70" cy="108" r="5.5" fill="none" stroke="#E5DDD6" strokeWidth="1.8" />
          <circle cx="130" cy="108" r="5.5" fill="none" stroke="#E5DDD6" strokeWidth="1.8" />
          <rect x="72" y="54" width="56" height="80" rx="26" fill={`url(#${id}-skin-warm)`} />
          <path
            d="M72,72 C72,50 84,38 100,38 C116,38 128,50 128,72 C120,66 112,64 104,64 L102,56 L98,64 C88,64 80,66 72,72 Z"
            fill="#1D1B1F"
          />
          <path d="M84,48 C94,44 108,44 116,49" fill="none" stroke="white" strokeOpacity="0.18" strokeWidth="3" strokeLinecap="round" />
          <circle cx="91" cy="86" r="2.6" fill="#181515" />
          <circle cx="109" cy="86" r="2.6" fill="#181515" />
          <path d="M87,78 Q91,76 95,78" fill="none" stroke="#36221C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M105,78 Q109,76 113,78" fill="none" stroke="#36221C" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="100" cy="95" rx="2.6" ry="4.2" fill="#C47451" />
        </g>
      )}

      {preset === "sora" && (
        <g>
          <path d="M22,200 C28,166 58,154 100,154 C142,154 172,166 178,200 Z" fill={`url(#${id}-sora-shirt)`} />
          <path d="M78,154 L100,174 L122,154" fill="none" stroke="#A7D8D0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="82" y="114" width="36" height="46" rx="16" fill={`url(#${id}-skin-light)`} />
          <circle cx="71" cy="94" r="7" fill="#DCA97F" />
          <circle cx="129" cy="94" r="7" fill="#DCA97F" />
          <rect x="72" y="52" width="56" height="82" rx="26" fill={`url(#${id}-skin-light)`} />
          <path
            d="M66,80 C66,46 80,32 100,32 C120,32 134,46 134,80 C124,68 112,62 96,64 C84,66 74,72 66,80 Z"
            fill="#1B1D22"
          />
          <circle cx="91" cy="90" r="8.5" fill="none" stroke="#22252A" strokeWidth="2.4" />
          <circle cx="109" cy="90" r="8.5" fill="none" stroke="#22252A" strokeWidth="2.4" />
          <path d="M99.5,90 L100.5,90" stroke="#22252A" strokeWidth="2.4" />
          <circle cx="91" cy="90" r="2.3" fill="#18181B" />
          <circle cx="109" cy="90" r="2.3" fill="#18181B" />
          <path d="M96,105 Q100,108 104,105" fill="none" stroke="#A57350" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {preset === "mateo" && (
        <g>
          <path d="M18,200 C24,168 56,156 100,156 C144,156 176,168 182,200 Z" fill={`url(#${id}-mateo-shirt)`} />
          <rect x="80" y="116" width="40" height="48" rx="18" fill={`url(#${id}-skin-olive)`} />
          <circle cx="69" cy="96" r="7.5" fill="#C6946F" />
          <circle cx="131" cy="96" r="7.5" fill="#C6946F" />
          <rect x="70" y="54" width="60" height="82" rx="28" fill={`url(#${id}-skin-olive)`} />
          <path
            d="M72,108 C72,126 84,138 100,138 C116,138 128,126 128,108 C122,118 112,122 100,122 C88,122 78,118 72,108 Z"
            fill="#4A3327"
            fillOpacity="0.88"
          />
          <path
            d="M68,72 C68,42 82,28 102,30 C122,32 134,46 132,72 C122,56 80,56 68,72 Z"
            fill="#3C2920"
          />
          <circle cx="91" cy="88" r="2.6" fill="#1F1815" />
          <circle cx="109" cy="88" r="2.6" fill="#1F1815" />
          <path d="M86,80 Q91,78 96,80" fill="none" stroke="#3C2920" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M104,80 Q109,78 114,80" fill="none" stroke="#3C2920" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="100" cy="97" rx="2.8" ry="4.5" fill="#B5805B" />
        </g>
      )}

      {preset === "elena" && (
        <g>
          <path
            d="M60,82 C60,44 76,28 100,28 C124,28 140,44 140,82 C142,116 134,142 124,152 L76,152 C66,142 58,116 60,82 Z"
            fill="#C99252"
          />
          <path d="M22,200 C28,166 58,154 100,154 C142,154 172,166 178,200 Z" fill={`url(#${id}-elena-shirt)`} />
          <rect x="83" y="114" width="34" height="44" rx="15" fill={`url(#${id}-skin-light)`} />
          <rect x="74" y="54" width="52" height="78" rx="25" fill={`url(#${id}-skin-light)`} />
          <path
            d="M72,76 C72,46 84,34 100,34 C116,34 128,46 128,76 C120,62 110,56 100,58 C90,56 80,62 72,76 Z"
            fill="#DCA564"
          />
          <circle cx="92" cy="88" r="2.5" fill="#231F20" />
          <circle cx="108" cy="88" r="2.5" fill="#231F20" />
          <path d="M97,99 Q100,101 103,99" fill="none" stroke="#B07A57" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {preset === "devon" && (
        <g>
          <path d="M20,200 C26,166 56,154 100,154 C144,154 174,166 180,200 Z" fill={`url(#${id}-devon-shirt)`} />
          <rect x="81" y="114" width="38" height="46" rx="16" fill={`url(#${id}-skin-deep)`} />
          <circle cx="72" cy="94" r="7" fill="#8C6044" />
          <circle cx="128" cy="94" r="7" fill="#8C6044" />
          <rect x="73" y="54" width="54" height="80" rx="25" fill={`url(#${id}-skin-deep)`} />
          <path
            d="M70,68 C70,40 84,30 100,30 C116,30 130,40 130,68 Z"
            fill="#D4844C"
          />
          <rect x="68" y="60" width="64" height="10" rx="5" fill="#B86B36" />
          <circle cx="91" cy="88" r="2.6" fill="#181515" />
          <circle cx="109" cy="88" r="2.6" fill="#181515" />
          <path d="M87,80 Q91,78 95,80" fill="none" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M105,80 Q109,78 113,80" fill="none" stroke="#2D231E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M95,104 Q100,108 105,104" fill="none" stroke="#5E3C28" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
});

const RotatingClasp = React.memo(function RotatingClasp() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-[-17px] z-30 h-[27px] w-[22px] -translate-x-1/2 [transform-style:preserve-3d]"
    >
      {/* Front clasp face */}
      <span
        className="absolute inset-0 flex flex-col items-center [backface-visibility:hidden]"
        style={{ transform: "translateZ(1.6px)" }}
      >
        <span className="h-[7px] w-[10px] rounded-t-full border-2 border-b-0 border-border bg-muted shadow-xs" />
        <span
          className="relative flex h-[11px] w-[22px] items-center justify-center rounded-[3px] border border-border shadow-xs"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in oklab, var(--color-card) 85%, white) 0%, var(--color-secondary) 55%, color-mix(in oklab, var(--color-muted) 88%, black) 100%)",
          }}
        >
          <span className="size-[3.5px] rounded-full bg-muted-foreground opacity-70" />
        </span>
        <span className="-mt-[1px] h-[9px] w-[8px] rounded-b-[2px] border-x border-b border-border bg-muted shadow-xs" />
      </span>

      {/* Back clasp face */}
      <span
        className="absolute inset-0 flex flex-col items-center [backface-visibility:hidden]"
        style={{ transform: "rotateY(180deg) translateZ(1.6px)" }}
      >
        <span className="h-[7px] w-[10px] rounded-t-full border-2 border-b-0 border-border bg-muted shadow-xs" />
        <span
          className="relative flex h-[11px] w-[22px] items-center justify-center rounded-[3px] border border-border shadow-xs"
          style={{
            background:
              "linear-gradient(135deg, var(--color-muted) 0%, var(--color-secondary) 50%, color-mix(in oklab, var(--color-muted) 82%, black) 100%)",
          }}
        >
          <span className="h-[2px] w-[12px] rounded-full bg-muted-foreground opacity-55" />
        </span>
        <span className="-mt-[1px] h-[9px] w-[8px] rounded-b-[2px] border-x border-b border-border bg-muted shadow-xs" />
      </span>

      {/* Left 3D metallic edge */}
      <span
        className="absolute left-0 top-[7px] h-[11px] w-[3.2px] -translate-x-1/2 border-y border-border bg-muted-foreground opacity-55"
        style={{ transform: "translateX(-50%) rotateY(-90deg)" }}
      />

      {/* Right 3D metallic edge */}
      <span
        className="absolute right-0 top-[7px] h-[11px] w-[3.2px] translate-x-1/2 border-y border-border bg-muted-foreground opacity-55"
        style={{ transform: "translateX(50%) rotateY(90deg)" }}
      />
    </span>
  );
});

type ClotheslineSim = {
  scrollX: number;
  vScroll: number;
  prevScrollX: number;
  dragging: boolean;
  wireY: number[];
  wireVy: number[];
  flip: number[];
  vflip: number[];
  tflip: number[];
  swing: number[];
  vswing: number[];
  slipX: number[];
  vslipX: number[];
  tiltX: number[];
  vtiltX: number[];
  ttiltX: number[];
  tiltY: number[];
  vtiltY: number[];
  ttiltY: number[];
  sx: number[];
  sy: number[];
  so: number[];
  tso: number[];
  last: number;
  raf: number;
};

function createSim(count: number, sag: number): ClotheslineSim {
  const wireY = Array.from({ length: WIRE_NODES }, (_, k) => {
    const u = k / (WIRE_NODES - 1);
    return WIRE_TOP + 4 * u * (1 - u) * sag;
  });
  return {
    scrollX: 0,
    vScroll: 0,
    prevScrollX: 0,
    dragging: false,
    wireY,
    wireVy: Array(WIRE_NODES).fill(0),
    flip: Array(count).fill(0),
    vflip: Array(count).fill(0),
    tflip: Array(count).fill(0),
    swing: Array(count).fill(0),
    vswing: Array(count).fill(0),
    slipX: Array(count).fill(0),
    vslipX: Array(count).fill(0),
    tiltX: Array(count).fill(0),
    vtiltX: Array(count).fill(0),
    ttiltX: Array(count).fill(0),
    tiltY: Array(count).fill(0),
    vtiltY: Array(count).fill(0),
    ttiltY: Array(count).fill(0),
    sx: Array(count).fill(50),
    sy: Array(count).fill(35),
    so: Array(count).fill(0),
    tso: Array(count).fill(0),
    last: 0,
    raf: 0,
  };
}

function buildWirePath(width: number, ys: number[]): string {
  const n = ys.length;
  if (n < 2 || width <= 0) return "";
  const pts = ys.map((y, k) => ({
    x: (k / (n - 1)) * width,
    y,
  }));
  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(2)}`;
  for (let k = 1; k < n - 1; k++) {
    const midX = (pts[k].x + pts[k + 1].x) * 0.5;
    const midY = (pts[k].y + pts[k + 1].y) * 0.5;
    d += ` Q ${pts[k].x.toFixed(1)},${pts[k].y.toFixed(2)} ${midX.toFixed(1)},${midY.toFixed(2)}`;
  }
  const last = pts[n - 1];
  d += ` L ${last.x.toFixed(1)},${last.y.toFixed(2)}`;
  return d;
}

export const HangingTeamCards = React.forwardRef<HTMLElement, HangingTeamCardsProps>(
  function HangingTeamCards(
    {
      members = DEFAULT_MEMBERS,
      eyebrow = "OUR STUDIO · THE PEOPLE",
      headingPrimary = "Meet the people",
      headingAccent = "behind the work.",
      description = "Different minds, shared curiosity. A small team making thoughtful things together.",
      teamCountLabel,
      badgeHeaderLabel = "PEOPLE · STUDIO",
      viewProfileLabel = "VIEW PROFILE",
      footerLeftLabel = "THE PEOPLE MAKE THE WORK.",
      footerRightLabel = "DRAG TO SLIDE · HOVER TO SHIMMER · CLICK TO FLIP",
      defaultFlippedId,
      shimmerIntensity = 0.85,
      swingPhysics = true,
      wireSag = 28,
      allowMultipleFlipped = false,
      showFooterHints = true,
      onFlippedChange,
      className,
      ...rest
    },
    ref
  ) {
    const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const count = members.length;

    const stageRef = React.useRef<HTMLDivElement | null>(null);
    const wirePathRef = React.useRef<SVGPathElement | null>(null);
    const wireShadowRef = React.useRef<SVGPathElement | null>(null);
    const beadRefs = React.useRef<(SVGCircleElement | null)[]>([]);
    const slotRefs = React.useRef<(HTMLDivElement | null)[]>([]);
    const hangerRefs = React.useRef<(HTMLDivElement | null)[]>([]);
    const buttonRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
    const tiltRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const flipperRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const swivelGlintRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const frontSheenRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const backFoilRefs = React.useRef<(HTMLSpanElement | null)[]>([]);

    const safeShimmer = clamp(Number.isFinite(shimmerIntensity) ? shimmerIntensity : 0.85, 0, 1);
    const safeSag = clamp(Number.isFinite(wireSag) ? wireSag : 28, 0, 64);

    const sim = React.useRef<ClotheslineSim>(createSim(count, safeSag));
    const [flippedIds, setFlippedIds] = React.useState<string[]>(() =>
      defaultFlippedId ? [defaultFlippedId] : []
    );
    const [reducedMotion, setReducedMotion] = React.useState(false);
    const [stageWidth, setStageWidth] = React.useState(1024);
    const [isDraggingUi, setIsDraggingUi] = React.useState(false);

    const pointer = React.useRef({
      id: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastT: 0,
      startScrollX: 0,
      vel: 0,
      moved: false,
      cardIndex: -1,
    });
    const suppressClickRef = React.useRef(false);

    const cardW = clamp(
      Math.round(stageWidth < 520 ? stageWidth * 0.68 : stageWidth < 860 ? 226 : 238),
      196,
      248
    );
    const cardGap = stageWidth < 520 ? 18 : 26;
    const pitch = cardW + cardGap;
    const padX = Math.max(24, Math.round(stageWidth * 0.04));
    const trackW = count * cardW + Math.max(0, count - 1) * cardGap;
    const canScroll = trackW + padX * 2 > stageWidth;
    const centeredOffset = canScroll ? padX : Math.round((stageWidth - trackW) / 2);
    const minScroll = canScroll ? stageWidth - trackW - padX * 2 : 0;
    const maxScroll = 0;

    const maxCord = React.useMemo(
      () => Math.max(36, ...members.map((m) => m.cordLength ?? 40)),
      [members]
    );
    const cardH = Math.round(cardW * (4.15 / 3));
    const stageHeight = Math.round(WIRE_TOP + safeSag + maxCord + cardH + 66);

    const live = React.useRef({
      count,
      reducedMotion,
      swingPhysics,
      shimmerIntensity: safeShimmer,
      wireSag: safeSag,
      stageWidth,
      cardW,
      pitch,
      centeredOffset,
      minScroll,
      maxScroll,
      members,
    });
    live.current = {
      count,
      reducedMotion,
      swingPhysics,
      shimmerIntensity: safeShimmer,
      wireSag: safeSag,
      stageWidth,
      cardW,
      pitch,
      centeredOffset,
      minScroll,
      maxScroll,
      members,
    };

    React.useEffect(() => {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => setReducedMotion(media.matches);
      update();
      media.addEventListener("change", update);
      return () => media.removeEventListener("change", update);
    }, []);

    React.useLayoutEffect(() => {
      const el = stageRef.current;
      if (!el) return;
      const measure = (w: number) => {
        if (w > 0) setStageWidth((prev) => (Math.abs(prev - w) < 1 ? prev : Math.round(w)));
      };
      measure(el.clientWidth);
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) measure(entry.contentRect.width);
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    const sampleWireY = React.useCallback((screenX: number): number => {
      const w = live.current.stageWidth;
      const ys = sim.current.wireY;
      if (w <= 0 || ys.length < 2) return WIRE_TOP;
      const u = clamp(screenX / w, 0, 1);
      const scaled = u * (ys.length - 1);
      const idx = Math.floor(scaled);
      const next = Math.min(ys.length - 1, idx + 1);
      const frac = scaled - idx;
      return (ys[idx] ?? WIRE_TOP) * (1 - frac) + (ys[next] ?? WIRE_TOP) * frac;
    }, []);

    const pluckWire = React.useCallback((screenX: number, strength: number) => {
      if (!live.current.swingPhysics || live.current.reducedMotion) return;
      const w = live.current.stageWidth;
      if (w <= 0) return;
      const u = clamp(screenX / w, 0.05, 0.95);
      const center = u * (WIRE_NODES - 1);
      const s = sim.current;
      for (let k = 1; k < WIRE_NODES - 1; k++) {
        const dist = Math.abs(k - center);
        if (dist < 2.8) {
          const falloff = Math.cos((dist / 2.8) * (Math.PI / 2));
          s.wireVy[k] = clamp((s.wireVy[k] ?? 0) + strength * falloff, -420, 420);
        }
      }
    }, []);

    const paintAll = React.useCallback(() => {
      const s = sim.current;
      const {
        count: n,
        stageWidth: w,
        cardW: cw,
        pitch: p,
        centeredOffset: ox,
        members: list,
        shimmerIntensity: shimmerStrength,
      } = live.current;

      const d = buildWirePath(w, s.wireY);
      if (wirePathRef.current) wirePathRef.current.setAttribute("d", d);
      if (wireShadowRef.current) wireShadowRef.current.setAttribute("d", d);

      for (let i = 0; i < n; i++) {
        const member = list[i];
        const baseTilt = member?.restTilt ?? (i % 2 === 0 ? -1.8 : 1.8);
        const cx = ox + i * p + cw / 2 + s.scrollX + (s.slipX[i] ?? 0);
        const wy = sampleWireY(cx);

        const bead = beadRefs.current[i];
        if (bead) {
          const visible = cx >= -16 && cx <= w + 16;
          bead.setAttribute("cx", cx.toFixed(1));
          bead.setAttribute("cy", wy.toFixed(2));
          bead.setAttribute("opacity", visible ? "1" : "0");
        }

        const slot = slotRefs.current[i];
        if (slot) {
          slot.style.transform = `translate3d(${(cx - cw / 2).toFixed(2)}px, ${wy.toFixed(2)}px, 0)`;
        }

        const hanger = hangerRefs.current[i];
        if (hanger) {
          const swing = s.swing[i] ?? 0;
          hanger.style.transform = `rotate(${(baseTilt + swing).toFixed(3)}deg)`;
        }

        const tiltNode = tiltRefs.current[i];
        if (tiltNode) {
          const tx = s.tiltX[i] ?? 0;
          const ty = s.tiltY[i] ?? 0;
          tiltNode.style.transform = `perspective(1100px) rotateX(${tx.toFixed(2)}deg) rotateY(${ty.toFixed(2)}deg)`;
        }

        const flip = s.flip[i] ?? 0;
        const flipper = flipperRefs.current[i];
        if (flipper) {
          flipper.style.transform = `rotateY(${flip.toFixed(2)}deg)`;
        }

        const swivelGlint = swivelGlintRefs.current[i];
        if (swivelGlint) {
          const sweep = Math.sin((flip * Math.PI) / 90) * 3.5;
          swivelGlint.style.transform = `translateX(${sweep.toFixed(2)}px)`;
        }

        const sx = s.sx[i] ?? 50;
        const sy = s.sy[i] ?? 35;
        const so = s.so[i] ?? 0;
        const swing = s.swing[i] ?? 0;

        const frontSheen = frontSheenRefs.current[i];
        if (frontSheen) {
          frontSheen.style.opacity = (so * 0.62 * shimmerStrength).toFixed(3);
          frontSheen.style.background = `radial-gradient(circle at ${sx.toFixed(1)}% ${sy.toFixed(1)}%, rgba(255,255,255,0.72) 0%, rgba(196,181,253,0.24) 30%, rgba(125,211,252,0.16) 54%, transparent 74%)`;
        }

        const backFoil = backFoilRefs.current[i];
        if (backFoil) {
          const angle = 118 + (sx - 50) * 0.9 + (sy - 50) * 0.45 + swing * 2.2;
          const posX = clamp(sx, 0, 100);
          const posY = clamp(sy, 0, 100);
          const glareOpacity = (0.35 + so * 0.55) * shimmerStrength;
          backFoil.style.setProperty("--foil-angle", `${angle.toFixed(1)}deg`);
          backFoil.style.setProperty("--foil-x", `${posX.toFixed(1)}%`);
          backFoil.style.setProperty("--foil-y", `${posY.toFixed(1)}%`);
          backFoil.style.setProperty("--foil-glare", glareOpacity.toFixed(3));
        }
      }
    }, [sampleWireY]);

    const step = React.useCallback(
      (now: number) => {
        const s = sim.current;
        const {
          count: n,
          swingPhysics: physicsOn,
          wireSag: sag,
          stageWidth: w,
          cardW: cw,
          pitch: p,
          centeredOffset: ox,
          minScroll: minS,
          maxScroll: maxS,
          members: list,
        } = live.current;

        const dt = s.last ? Math.min(0.032, (now - s.last) / 1000) : 1 / 60;
        s.last = now;

        const sub = 3;
        const sdt = dt / sub;
        let busy = false;

        for (let k = 0; k < sub; k++) {
          const beforeScroll = s.scrollX;
          const beforeVScroll = s.vScroll;

          if (!s.dragging) {
            if (s.scrollX > maxS) {
              const over = s.scrollX - maxS;
              const ax = -180 * over - 2 * Math.sqrt(180) * 0.85 * s.vScroll;
              s.vScroll += ax * sdt;
              s.scrollX += s.vScroll * sdt;
            } else if (s.scrollX < minS) {
              const over = s.scrollX - minS;
              const ax = -180 * over - 2 * Math.sqrt(180) * 0.85 * s.vScroll;
              s.vScroll += ax * sdt;
              s.scrollX += s.vScroll * sdt;
            } else {
              const friction = Math.exp(-3.8 * sdt);
              s.vScroll *= friction;
              s.scrollX += s.vScroll * sdt;
            }
          }

          const trackVel = s.dragging ? (s.scrollX - beforeScroll) / Math.max(sdt, 0.001) : s.vScroll;
          const trackAccel = clamp((trackVel - beforeVScroll) / Math.max(sdt, 0.001), -12000, 12000);

          s.wireY[0] = WIRE_TOP;
          s.wireVy[0] = 0;
          s.wireY[WIRE_NODES - 1] = WIRE_TOP;
          s.wireVy[WIRE_NODES - 1] = 0;

          const prevWireY = s.wireY.slice();
          for (let node = 1; node < WIRE_NODES - 1; node++) {
            const u = node / (WIRE_NODES - 1);
            const nodeX = u * w;
            const baseCat = WIRE_TOP + 4 * u * (1 - u) * sag;

            let weightDip = 0;
            for (let i = 0; i < n; i++) {
              const cx = ox + i * p + cw / 2 + s.scrollX + (s.slipX[i] ?? 0);
              if (cx < -90 || cx > w + 90) continue;
              const dx = nodeX - cx;
              if (Math.abs(dx) < 150) {
                weightDip += 5.5 * Math.exp(-(dx * dx) / (2 * 56 * 56));
              }
            }

            const targetY = baseCat + weightDip;

            if (physicsOn) {
              const neighborAvg = 0.5 * ((prevWireY[node - 1] ?? WIRE_TOP) + (prevWireY[node + 1] ?? WIRE_TOP));
              const fTension = 210 * (neighborAvg - (prevWireY[node] ?? WIRE_TOP));
              const fRestore = 68 * (targetY - (prevWireY[node] ?? WIRE_TOP));
              const fDamp = -5.8 * (s.wireVy[node] ?? 0);
              s.wireVy[node] = (s.wireVy[node] ?? 0) + (fTension + fRestore + fDamp) * sdt;
              s.wireY[node] = clamp((prevWireY[node] ?? WIRE_TOP) + (s.wireVy[node] ?? 0) * sdt, 2, WIRE_TOP + sag + 48);
            } else {
              s.wireY[node] = targetY;
              s.wireVy[node] = 0;
            }
          }

          for (let i = 0; i < n; i++) {
            const cord = list[i]?.cordLength ?? 40;
            const lengthFactor = clamp(40 / cord, 0.72, 1.35);

            const fa =
              -145 * ((s.flip[i] ?? 0) - (s.tflip[i] ?? 0)) -
              2 * Math.sqrt(145) * 0.78 * (s.vflip[i] ?? 0);
            s.vflip[i] = (s.vflip[i] ?? 0) + fa * sdt;
            s.flip[i] = (s.flip[i] ?? 0) + (s.vflip[i] ?? 0) * sdt;

            if (physicsOn) {
              const kSwing = 26 * lengthFactor;
              const airDragTilt = clamp(-trackVel * 0.0085, -14, 14);
              const accelTorque = clamp(-trackAccel * 0.0038, -22, 22);
              const sa =
                -kSwing * ((s.swing[i] ?? 0) - airDragTilt) -
                2.25 * (s.vswing[i] ?? 0) +
                accelTorque;
              s.vswing[i] = (s.vswing[i] ?? 0) + sa * sdt;
              s.swing[i] = clamp((s.swing[i] ?? 0) + (s.vswing[i] ?? 0) * sdt, -22, 22);

              const slipTarget = clamp(-trackVel * 0.009, -12, 12);
              const slA =
                -110 * ((s.slipX[i] ?? 0) - slipTarget) -
                2 * Math.sqrt(110) * 0.75 * (s.vslipX[i] ?? 0);
              s.vslipX[i] = (s.vslipX[i] ?? 0) + slA * sdt;
              s.slipX[i] = clamp((s.slipX[i] ?? 0) + (s.vslipX[i] ?? 0) * sdt, -16, 16);
            } else {
              s.swing[i] = 0;
              s.vswing[i] = 0;
              s.slipX[i] = 0;
              s.vslipX[i] = 0;
            }

            const txa =
              -170 * ((s.tiltX[i] ?? 0) - (s.ttiltX[i] ?? 0)) -
              2 * Math.sqrt(170) * 0.85 * (s.vtiltX[i] ?? 0);
            s.vtiltX[i] = (s.vtiltX[i] ?? 0) + txa * sdt;
            s.tiltX[i] = (s.tiltX[i] ?? 0) + (s.vtiltX[i] ?? 0) * sdt;

            const tya =
              -170 * ((s.tiltY[i] ?? 0) - (s.ttiltY[i] ?? 0)) -
              2 * Math.sqrt(170) * 0.85 * (s.vtiltY[i] ?? 0);
            s.vtiltY[i] = (s.vtiltY[i] ?? 0) + tya * sdt;
            s.tiltY[i] = (s.tiltY[i] ?? 0) + (s.vtiltY[i] ?? 0) * sdt;

            s.so[i] = (s.so[i] ?? 0) + ((s.tso[i] ?? 0) - (s.so[i] ?? 0)) * Math.min(1, sdt * 12);
          }
        }

        s.prevScrollX = s.scrollX;
        paintAll();

        if (
          s.dragging ||
          Math.abs(s.vScroll) > 1.2 ||
          s.scrollX > maxS + 0.3 ||
          s.scrollX < minS - 0.3
        ) {
          busy = true;
        }
        if (!busy && physicsOn) {
          for (let node = 1; node < WIRE_NODES - 1; node++) {
            if (Math.abs(s.wireVy[node] ?? 0) > 0.35) {
              busy = true;
              break;
            }
          }
        }
        if (!busy) {
          for (let i = 0; i < n; i++) {
            if (
              Math.abs((s.flip[i] ?? 0) - (s.tflip[i] ?? 0)) > 0.08 ||
              Math.abs(s.vflip[i] ?? 0) > 0.08 ||
              Math.abs(s.swing[i] ?? 0) > 0.04 ||
              Math.abs(s.vswing[i] ?? 0) > 0.06 ||
              Math.abs(s.slipX[i] ?? 0) > 0.06 ||
              Math.abs((s.tiltX[i] ?? 0) - (s.ttiltX[i] ?? 0)) > 0.04 ||
              Math.abs((s.tiltY[i] ?? 0) - (s.ttiltY[i] ?? 0)) > 0.04 ||
              Math.abs((s.so[i] ?? 0) - (s.tso[i] ?? 0)) > 0.006
            ) {
              busy = true;
              break;
            }
          }
        }

        if (busy) {
          s.raf = requestAnimationFrame(step);
        } else {
          s.raf = 0;
          s.last = 0;
          s.vScroll = 0;
          s.scrollX = clamp(s.scrollX, minS, maxS);
          for (let i = 0; i < n; i++) {
            s.flip[i] = s.tflip[i] ?? 0;
            s.vflip[i] = 0;
            s.swing[i] = 0;
            s.vswing[i] = 0;
            s.slipX[i] = 0;
            s.vslipX[i] = 0;
            s.tiltX[i] = s.ttiltX[i] ?? 0;
            s.tiltY[i] = s.ttiltY[i] ?? 0;
            s.so[i] = s.tso[i] ?? 0;
          }
          paintAll();
        }
      },
      [paintAll]
    );

    const kick = React.useCallback(() => {
      const s = sim.current;
      if (live.current.reducedMotion) {
        s.scrollX = clamp(s.scrollX, live.current.minScroll, live.current.maxScroll);
        s.vScroll = 0;
        for (let k = 0; k < WIRE_NODES; k++) {
          const u = k / (WIRE_NODES - 1);
          s.wireY[k] = WIRE_TOP + 4 * u * (1 - u) * live.current.wireSag;
          s.wireVy[k] = 0;
        }
        for (let i = 0; i < live.current.count; i++) {
          s.flip[i] = s.tflip[i] ?? 0;
          s.vflip[i] = 0;
          s.swing[i] = 0;
          s.vswing[i] = 0;
          s.slipX[i] = 0;
          s.vslipX[i] = 0;
          s.tiltX[i] = 0;
          s.tiltY[i] = 0;
          s.so[i] = s.tso[i] ?? 0;
        }
        paintAll();
        return;
      }
      if (!s.raf) {
        s.last = 0;
        s.raf = requestAnimationFrame(step);
      }
    }, [paintAll, step]);

    const impulse = React.useCallback(
      (i: number, amount: number) => {
        if (!live.current.swingPhysics || live.current.reducedMotion) return;
        if (i < 0 || i >= live.current.count) return;
        sim.current.vswing[i] = (sim.current.vswing[i] ?? 0) + amount;
        kick();
      },
      [kick]
    );

    React.useLayoutEffect(() => {
      if (sim.current.flip.length !== count) {
        cancelAnimationFrame(sim.current.raf);
        sim.current = createSim(count, safeSag);
      }
      for (let i = 0; i < count; i++) {
        const id = members[i]?.id ?? "";
        sim.current.tflip[i] = flippedIds.includes(id) ? 180 : 0;
      }
      paintAll();
      kick();
    }, [count, members, flippedIds, safeSag, paintAll, kick]);

    React.useEffect(() => {
      sim.current.scrollX = clamp(sim.current.scrollX, minScroll, maxScroll);
      paintAll();
      kick();
    }, [stageWidth, safeShimmer, swingPhysics, safeSag, minScroll, maxScroll, paintAll, kick]);

    const didBrush = React.useRef(false);
    React.useEffect(() => {
      if (didBrush.current || reducedMotion || !swingPhysics) return;
      didBrush.current = true;
      const timers = members.slice(0, 5).map((_, i) =>
        window.setTimeout(() => {
          impulse(i, (i % 2 === 0 ? 1 : -1) * 18);
          const cx = live.current.centeredOffset + i * live.current.pitch + live.current.cardW / 2;
          pluckWire(cx, 38);
        }, 120 + i * 70)
      );
      return () => timers.forEach((t) => window.clearTimeout(t));
    }, [members, reducedMotion, swingPhysics, impulse, pluckWire]);

    React.useEffect(() => {
      const el = stageRef.current;
      if (!el) return;
      const onWheel = (event: WheelEvent) => {
        const dominantHorizontal =
          Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
        if (!dominantHorizontal) return;
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        if (Math.abs(delta) < 0.5) return;

        const s = sim.current;
        const { minScroll: minS, maxScroll: maxS, stageWidth: w } = live.current;
        if (minS === maxS) return;

        const next = clamp(s.scrollX - delta, minS, maxS);
        if (Math.abs(next - s.scrollX) > 0.1) {
          event.preventDefault();
          s.scrollX = next;
          s.vScroll = clamp(-delta * 10, -1400, 1400);
          pluckWire(w * 0.5, clamp(Math.abs(delta) * 0.9, 6, 48));
          kick();
        }
      };
      el.addEventListener("wheel", onWheel, { passive: false });
      return () => el.removeEventListener("wheel", onWheel);
    }, [pluckWire, kick]);

    React.useEffect(
      () => () => {
        cancelAnimationFrame(sim.current.raf);
        sim.current.raf = 0;
      },
      []
    );

    const toggleFlip = React.useCallback(
      (index: number) => {
        const member = members[index];
        if (!member) return;

        setFlippedIds((prev) => {
          const isCurrentlyFlipped = prev.includes(member.id);
          let next: string[];
          if (isCurrentlyFlipped) {
            next = prev.filter((id) => id !== member.id);
          } else if (allowMultipleFlipped) {
            next = [...prev, member.id];
          } else {
            next = [member.id];
          }
          onFlippedChange?.(next);
          return next;
        });

        const cx =
          live.current.centeredOffset +
          index * live.current.pitch +
          live.current.cardW / 2 +
          sim.current.scrollX;
        pluckWire(cx, 72);
        impulse(index, index % 2 === 0 ? 30 : -30);
        impulse(index - 1, -13);
        impulse(index + 1, 13);
      },
      [members, allowMultipleFlipped, onFlippedChange, pluckWire, impulse]
    );

    const onStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      const cardBtn = target?.closest<HTMLButtonElement>("[data-card-index]");
      const cardIndex = cardBtn ? Number(cardBtn.dataset.cardIndex) : -1;
      const now = performance.now();
      suppressClickRef.current = false;
      pointer.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastT: now,
        startScrollX: sim.current.scrollX,
        vel: 0,
        moved: false,
        cardIndex: Number.isFinite(cardIndex) ? cardIndex : -1,
      };
    };

    const onStagePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      const p = pointer.current;
      if (p.id !== event.pointerId) return;
      const stage = stageRef.current;
      if (!stage) return;

      const dx = event.clientX - p.startX;
      const dy = event.clientY - p.startY;
      const now = performance.now();

      if (!p.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        p.moved = true;
        suppressClickRef.current = true;
        sim.current.dragging = true;
        sim.current.vScroll = 0;
        setIsDraggingUi(true);
        if (stage.isConnected) {
          stage.setPointerCapture(event.pointerId);
        }
        for (let i = 0; i < live.current.count; i++) {
          sim.current.ttiltX[i] = 0;
          sim.current.ttiltY[i] = 0;
        }
      }

      if (p.moved) {
        const dtMs = Math.max(1, now - p.lastT);
        const instantVel = (event.clientX - p.lastX) / dtMs;
        p.vel = p.vel * 0.55 + instantVel * 0.45;
        p.lastX = event.clientX;
        p.lastT = now;

        const { minScroll: minS, maxScroll: maxS } = live.current;
        let raw = p.startScrollX + dx;
        if (raw > maxS) raw = maxS + (raw - maxS) * 0.32;
        else if (raw < minS) raw = minS + (raw - minS) * 0.32;

        sim.current.scrollX = raw;

        const rect = stage.getBoundingClientRect();
        const localX = event.clientX - rect.left;
        const speed = Math.abs(instantVel);
        if (speed > 0.12) {
          pluckWire(localX, clamp(speed * 26, 6, 42) * (instantVel > 0 ? 1 : -1) * 0.45);
        }
        kick();
      }
    };

    const finishStagePointer = (event: React.PointerEvent<HTMLDivElement>) => {
      const p = pointer.current;
      if (p.id !== event.pointerId) return;
      const stage = stageRef.current;
      if (stage?.hasPointerCapture(event.pointerId)) {
        stage.releasePointerCapture(event.pointerId);
      }

      const wasDrag = p.moved;
      const releaseVel = p.vel;
      pointer.current.id = -1;

      if (wasDrag) {
        sim.current.dragging = false;
        sim.current.vScroll = clamp(releaseVel * 1000, -2600, 2600);
        setIsDraggingUi(false);

        const rect = stage?.getBoundingClientRect();
        const localX = rect ? event.clientX - rect.left : live.current.stageWidth * 0.5;
        pluckWire(localX, clamp(Math.abs(releaseVel) * 55, 16, 85));
        kick();

        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
      }
    };

    const onCardPointerMove = (index: number, event: React.PointerEvent<HTMLButtonElement>) => {
      if (sim.current.dragging) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      const s = sim.current;
      s.sx[index] = nx * 100;
      s.sy[index] = ny * 100;
      s.tso[index] = 1;
      if (!live.current.reducedMotion) {
        s.ttiltX[index] = (0.5 - ny) * 11;
        s.ttiltY[index] = (nx - 0.5) * 12;
      }
      kick();
    };

    const onCardPointerEnter = (index: number, event: React.PointerEvent<HTMLButtonElement>) => {
      if (sim.current.dragging) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const enterFromLeft = event.clientX < rect.left + rect.width / 2;
      impulse(index, enterFromLeft ? 14 : -14);
      const cx =
        live.current.centeredOffset +
        index * live.current.pitch +
        live.current.cardW / 2 +
        sim.current.scrollX;
      pluckWire(cx, 22);
      sim.current.tso[index] = 1;
      kick();
    };

    const onCardPointerLeave = (index: number) => {
      const s = sim.current;
      s.ttiltX[index] = 0;
      s.ttiltY[index] = 0;
      s.tso[index] = 0;
      kick();
    };

    const scrollCardIntoView = React.useCallback(
      (index: number) => {
        const { stageWidth: w, cardW: cw, pitch: p, centeredOffset: ox, minScroll: minS, maxScroll: maxS } =
          live.current;
        const cardCenter = ox + index * p + cw / 2;
        const desired = clamp(w / 2 - cardCenter, minS, maxS);
        const delta = desired - sim.current.scrollX;
        if (Math.abs(delta) > 4) {
          sim.current.vScroll = clamp(delta * 4.5, -1800, 1800);
          pluckWire(w * 0.5, 42);
          kick();
        }
      },
      [pluckWire, kick]
    );

    const onCardKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        const next = (index + 1) % count;
        scrollCardIntoView(next);
        buttonRefs.current[next]?.focus({ preventScroll: true });
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const prev = (index - 1 + count) % count;
        scrollCardIntoView(prev);
        buttonRefs.current[prev]?.focus({ preventScroll: true });
      }
    };

    const countText =
      teamCountLabel ?? `${String(count).padStart(2, "0")} PEOPLE, ONE TEAM`;

    return (
      <section
        ref={ref}
        {...rest}
        data-slot="hanging-team-cards"
        className={cn(
          "relative isolate w-full overflow-hidden bg-background text-foreground",
          className
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "linear-gradient(to bottom, transparent 0%, transparent 66%, color-mix(in oklab, var(--color-foreground) 4%, transparent) 100%)",
          }}
        />

        <div className="mx-auto w-full max-w-6xl px-5 pt-8 sm:px-8 sm:pt-10 lg:px-10">
          <header className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: "#7C78B8" }}
                />
                <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                  {eyebrow}
                </p>
              </div>
              <h2 className="text-3xl font-normal leading-[1.08] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                <span className="block">{headingPrimary}</span>
                <span
                  className="block"
                  style={{
                    color: "color-mix(in oklab, #8D89BF 88%, var(--color-foreground) 12%)",
                  }}
                >
                  {headingAccent}
                </span>
              </h2>
            </div>

            <div className="max-w-xs space-y-2.5 md:text-left">
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {description}
              </p>
              <div className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: "#4DA89C" }}
                />
                <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground tabular-nums">
                  {countText}
                </p>
              </div>
            </div>
          </header>
        </div>

        {/* Full-bleed Draggable Clothesline Stage */}
        <div
          ref={stageRef}
          role="group"
          aria-label={`${headingPrimary} ${headingAccent}`}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={finishStagePointer}
          onPointerCancel={finishStagePointer}
          className={cn(
            "relative mt-6 w-full touch-pan-y select-none overflow-x-clip sm:mt-8",
            canScroll
              ? isDraggingUi
                ? "cursor-grabbing"
                : "cursor-grab"
              : "cursor-default"
          )}
          style={{ height: stageHeight }}
        >
          {/* Dynamic Elastic Clothesline Wire SVG */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 w-full overflow-visible"
            style={{ height: WIRE_TOP + safeSag + 60 }}
          >
            <path
              ref={wireShadowRef}
              d={buildWirePath(stageWidth, sim.current.wireY)}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeWidth="2.6"
              strokeLinecap="round"
              transform="translate(0 5)"
            />
            <path
              ref={wirePathRef}
              d={buildWirePath(stageWidth, sim.current.wireY)}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.34"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <circle cx={4} cy={WIRE_TOP} r={3} fill="currentColor" fillOpacity="0.35" />
            <circle cx={Math.max(4, stageWidth - 4)} cy={WIRE_TOP} r={3} fill="currentColor" fillOpacity="0.35" />
            {members.map((member, i) => (
              <circle
                key={`${member.id}-bead`}
                ref={(node) => {
                  beadRefs.current[i] = node;
                }}
                cx={centeredOffset + i * pitch + cardW / 2}
                cy={WIRE_TOP}
                r="3.4"
                fill="currentColor"
                fillOpacity="0.45"
              />
            ))}
          </svg>

          {/* Suspended Cards Track */}
          {members.map((member, i) => {
            const isFlipped = flippedIds.includes(member.id);
            const badgeNum = member.number ?? String(i + 1).padStart(2, "0");
            const preset = member.preset ?? ALL_PRESETS[i % ALL_PRESETS.length];
            const backdrop = member.backdrop ?? "#DDD9EC";
            const cordLen = member.cordLength ?? 38;

            return (
              <div
                key={member.id}
                ref={(node) => {
                  slotRefs.current[i] = node;
                }}
                className="absolute left-0 top-0 z-20 will-change-transform"
                style={{
                  width: cardW,
                  transform: `translate3d(${centeredOffset + i * pitch}px, ${WIRE_TOP}px, 0)`,
                }}
              >
                <div
                  ref={(node) => {
                    hangerRefs.current[i] = node;
                  }}
                  className="relative flex w-full flex-col items-center will-change-transform"
                  style={{
                    transformOrigin: "50% 0%",
                    transform: `rotate(${member.restTilt ?? (i % 2 === 0 ? -1.8 : 1.8)}deg)`,
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="w-px shrink-0 bg-foreground opacity-25"
                    style={{ height: cordLen }}
                  />

                  {/* Stationary Rounded Metallic Swivel Barrel Joint */}
                  <div
                    aria-hidden="true"
                    className="relative z-20 -mb-[12px] flex flex-col items-center"
                  >
                    <div
                      className="relative flex h-[11px] w-[11px] items-center justify-center overflow-hidden rounded-full border border-border shadow-xs"
                      style={{
                        background:
                          "radial-gradient(circle at 35% 30%, color-mix(in oklab, var(--color-card) 85%, white) 0%, var(--color-secondary) 58%, color-mix(in oklab, var(--color-muted) 80%, black) 100%)",
                      }}
                    >
                      <span
                        ref={(node) => {
                          swivelGlintRefs.current[i] = node;
                        }}
                        className="h-full w-[3.5px] rounded-full bg-white/70 blur-[0.5px] will-change-transform"
                      />
                    </div>
                    <div className="h-[3px] w-[5px] rounded-b-[1px] border-x border-b border-border bg-secondary" />
                  </div>

                  <button
                    ref={(node) => {
                      buttonRefs.current[i] = node;
                    }}
                    type="button"
                    data-card-index={i}
                    aria-pressed={isFlipped}
                    aria-label={`${member.name}, ${member.role}. ${
                      isFlipped
                        ? "Showing profile back. Press to flip to front."
                        : "Press to flip and view profile."
                    }`}
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      toggleFlip(i);
                    }}
                    onPointerMove={(e) => onCardPointerMove(i, e)}
                    onPointerEnter={(e) => onCardPointerEnter(i, e)}
                    onPointerLeave={() => onCardPointerLeave(i)}
                    onKeyDown={(e) => onCardKeyDown(i, e)}
                    className={cn(
                      "group relative mt-[12px] aspect-[3/4.15] w-full rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
                      isDraggingUi ? "cursor-grabbing" : "cursor-pointer"
                    )}
                  >
                    <span
                      ref={(node) => {
                        tiltRefs.current[i] = node;
                      }}
                      className="block size-full will-change-transform [transform-style:preserve-3d]"
                    >
                      <span
                        ref={(node) => {
                          flipperRefs.current[i] = node;
                        }}
                        className="relative block size-full will-change-transform [transform-style:preserve-3d]"
                      >
                        <RotatingClasp />

                        {/* FRONT FACE */}
                        <span
                          data-face="front"
                          className="absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-border bg-card px-3 pb-3 pt-4 text-card-foreground shadow-[0_14px_34px_-12px_rgba(15,23,42,0.14),0_2px_6px_rgba(15,23,42,0.05)] [backface-visibility:hidden]"
                          style={{ transform: "translateZ(1px)" }}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1/2 top-[6px] z-20 h-[5px] w-7 -translate-x-1/2 rounded-full border border-border bg-background shadow-inner"
                          />
                          <span
                            ref={(node) => {
                              frontSheenRefs.current[i] = node;
                            }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-20 rounded-2xl mix-blend-soft-light transition-opacity duration-200"
                            style={{ opacity: 0 }}
                          />

                          <span className="mb-2 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                            <span>{badgeHeaderLabel}</span>
                            <span className="font-mono tabular-nums">#{badgeNum}</span>
                          </span>

                          <span className="relative aspect-square w-full overflow-hidden rounded-xl bg-muted">
                            {member.avatar ? (
                              <img
                                src={member.avatar}
                                alt={member.name}
                                draggable={false}
                                className="size-full object-cover select-none"
                              />
                            ) : (
                              <AvatarArt preset={preset} uid={uid} backdrop={backdrop} />
                            )}
                          </span>

                          <span className="mt-3 block">
                            <span className="block truncate text-sm font-medium tracking-tight text-card-foreground sm:text-base">
                              {member.name}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {member.role}
                            </span>
                          </span>

                          <span className="mt-auto flex items-center justify-between border-t border-border pt-2.5">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors group-hover:text-card-foreground">
                              {viewProfileLabel}
                            </span>
                            <span
                              aria-hidden="true"
                              className="inline-flex size-6 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-200 group-hover:scale-105"
                            >
                              <svg
                                viewBox="0 0 16 16"
                                className="size-3"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M5 11L11 5M6 5h5v5" />
                              </svg>
                            </span>
                          </span>
                        </span>

                        {/* BACK FACE — IRIDESCENT HOLOGRAPHIC FOIL */}
                        <span
                          ref={(node) => {
                            backFoilRefs.current[i] = node;
                          }}
                          data-face="back"
                          className="absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-border px-3.5 pb-3.5 pt-4 text-neutral-900 shadow-[0_18px_40px_-12px_rgba(79,70,229,0.22),0_4px_12px_rgba(15,23,42,0.08)] [backface-visibility:hidden]"
                          style={{
                            transform: "rotateY(180deg) translateZ(1px)",
                            background:
                              "linear-gradient(var(--foil-angle, 132deg), #f7d9ea 0%, #dbeafe 26%, #d9f9ec 50%, #fef3c7 74%, #e9d5ff 100%)",
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-1/2 top-[6px] z-20 h-[5px] w-7 -translate-x-1/2 rounded-full border border-neutral-400/60 bg-background shadow-inner"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 z-0"
                            style={{
                              opacity: "var(--foil-glare, 0.45)",
                              background:
                                "radial-gradient(circle at var(--foil-x, 50%) var(--foil-y, 35%), rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.24) 28%, transparent 62%), repeating-linear-gradient(calc(var(--foil-angle, 132deg) + 25deg), rgba(255,255,255,0.2) 0px, rgba(255,255,255,0.2) 2px, transparent 2px, transparent 10px)",
                              mixBlendMode: "overlay",
                            }}
                          />

                          <span className="relative z-10 flex h-full flex-col">
                            <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-600">
                              <span className="font-mono tabular-nums">
                                PROFILE / {badgeNum}
                              </span>
                              <span
                                aria-hidden="true"
                                className="inline-flex size-5 items-center justify-center rounded-full bg-white/60 text-neutral-800 shadow-xs"
                              >
                                <svg
                                  viewBox="0 0 16 16"
                                  className="size-3"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.7"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M11 6H5.5a3 3 0 0 0 0 6H9" />
                                  <path d="M8.5 3.5L11 6L8.5 8.5" />
                                </svg>
                              </span>
                            </span>

                            <span className="mt-2.5 flex items-center gap-2.5">
                              <span className="size-8 shrink-0 overflow-hidden rounded-full ring-2 ring-white/75">
                                {member.avatar ? (
                                  <img
                                    src={member.avatar}
                                    alt=""
                                    draggable={false}
                                    className="size-full object-cover"
                                  />
                                ) : (
                                  <AvatarArt preset={preset} uid={`${uid}-mini`} backdrop={backdrop} />
                                )}
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-xs font-semibold leading-tight text-neutral-900">
                                  {member.name}
                                </span>
                                <span className="block truncate text-[10px] text-neutral-700">
                                  {member.role}
                                </span>
                              </span>
                            </span>

                            <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-neutral-700">
                              <svg
                                aria-hidden="true"
                                viewBox="0 0 16 16"
                                className="size-2.5 shrink-0 opacity-75"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14Z" />
                                <circle cx="8" cy="6.5" r="1.4" />
                              </svg>
                              <span className="truncate">{member.location}</span>
                            </span>

                            <span className="mt-2 line-clamp-3 text-xs leading-snug text-neutral-800">
                              {member.bio}
                            </span>

                            {member.projects && member.projects.length > 0 && (
                              <span className="mt-2.5 block">
                                <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-600">
                                  SELECTED PROJECTS
                                </span>
                                <span className="mt-1 block divide-y divide-neutral-900/10">
                                  {member.projects.slice(0, 2).map((project) => (
                                    <span
                                      key={`${project.category}-${project.title}`}
                                      className="block truncate py-1 text-[11px] font-medium text-neutral-900"
                                    >
                                      <span className="text-neutral-600">{project.category}</span>
                                      <span className="mx-1 text-neutral-400">/</span>
                                      <span>{project.title}</span>
                                    </span>
                                  ))}
                                </span>
                              </span>
                            )}

                            <span className="mt-auto flex items-end justify-between gap-2 pt-2">
                              <span className="min-w-0">
                                <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-600">
                                  LET&apos;S CONNECT
                                </span>
                                <span className="block truncate text-[10px] font-medium text-neutral-900">
                                  {member.email}
                                </span>
                              </span>
                              <span className="flex shrink-0 flex-col items-center gap-0.5">
                                <span className="size-11 rounded-md bg-white/85 p-1 shadow-xs">
                                  <QrCodeSvg seed={`${member.id}:${member.email}`} />
                                </span>
                                <span className="text-[8px] font-semibold uppercase tracking-[0.14em] text-neutral-600">
                                  SCAN ME
                                </span>
                              </span>
                            </span>
                          </span>
                        </span>
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Studio Hint Strip */}
        {showFooterHints && (
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10">
            <footer className="flex flex-col items-center justify-between gap-2 border-t border-border py-4 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
              <span>{footerLeftLabel}</span>
              <span>{footerRightLabel}</span>
            </footer>
          </div>
        )}
      </section>
    );
  }
);

export { HangingTeamCards as component, HangingTeamCards as Component };
export default HangingTeamCards;
