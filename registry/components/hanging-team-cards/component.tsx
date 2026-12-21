"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type TeamAvatarPreset = "maya" | "leo" | "noah" | "amina";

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
  /** Enables spring-driven pendulum cord sway on hover, flip, and entrance. */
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
    restTilt: -2.4,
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
    restTilt: 1.6,
    cordLength: 58,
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
    restTilt: -1.4,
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
    restTilt: 2.1,
    cordLength: 48,
  },
];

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
          <path
            d="M72,152 C82,166 118,166 128,152"
            fill="none"
            stroke="#6C158C"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M84,162 L84,196 M116,162 L116,196"
            stroke="#F0B8FA"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect x="82" y="114" width="36" height="44" rx="16" fill={`url(#${id}-skin-light)`} />
          <path
            d="M76,72 C76,56 86,48 100,48 C114,48 124,56 124,72 L124,112 C124,126 113,134 100,134 C87,134 76,126 76,112 Z"
            fill={`url(#${id}-skin-light)`}
          />
          <path
            d="M68,66 C66,42 84,28 102,30 C124,32 138,48 134,76 C132,96 126,118 124,132 C122,110 122,88 120,70 C112,56 96,52 84,60 C78,74 78,108 76,132 C70,114 68,88 68,66 Z"
            fill={`url(#${id}-maya-hair)`}
          />
          <path
            d="M88,36 C96,32 108,34 114,42"
            fill="none"
            stroke="white"
            strokeOpacity="0.35"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="93" cy="86" r="2.6" fill="#231F20" />
          <circle cx="107" cy="86" r="2.6" fill="#231F20" />
          <path d="M89,78 Q93,76 96,78" fill="none" stroke="#4D2A24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M104,78 Q107,76 111,78" fill="none" stroke="#4D2A24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M98,96 Q100,98 103,96" fill="none" stroke="#9B6644" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {preset === "leo" && (
        <g>
          <path
            d="M20,200 C26,172 56,160 100,160 C144,160 174,172 180,200 Z"
            fill={`url(#${id}-leo-shirt)`}
          />
          <path
            d="M77,120 L123,120 L128,166 C110,174 90,174 72,166 Z"
            fill={`url(#${id}-skin-warm)`}
          />
          <circle cx="67" cy="100" r="8" fill="#D58560" />
          <circle cx="133" cy="100" r="8" fill="#D58560" />
          <rect x="68" y="54" width="64" height="86" rx="30" fill={`url(#${id}-skin-warm)`} />
          <path
            d="M66,84 C64,54 74,34 94,34 C112,34 128,44 146,42 C148,54 138,68 126,72 C110,76 90,68 74,70 L72,88 Z"
            fill={`url(#${id}-leo-hair)`}
          />
          <path
            d="M84,46 C98,42 114,48 130,48"
            fill="none"
            stroke="white"
            strokeOpacity="0.18"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="91" cy="96" r="2.7" fill="#1D1B1E" />
          <circle cx="109" cy="96" r="2.7" fill="#1D1B1E" />
          <ellipse cx="100" cy="105" rx="3" ry="5" fill="#C67452" />
          <ellipse cx="83" cy="104" rx="5.5" ry="3" fill="#E97D63" fillOpacity="0.35" />
          <ellipse cx="117" cy="104" rx="5.5" ry="3" fill="#E97D63" fillOpacity="0.35" />
        </g>
      )}

      {preset === "noah" && (
        <g>
          <path
            d="M18,200 C24,166 56,154 100,154 C144,154 176,166 182,200 Z"
            fill={`url(#${id}-noah-shirt)`}
          />
          <path
            d="M74,156 C86,166 114,166 126,156"
            fill="none"
            stroke="#27404E"
            strokeWidth="4"
            strokeLinecap="round"
          />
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
          <path
            d="M90,40 C98,37 108,39 114,45"
            fill="none"
            stroke="white"
            strokeOpacity="0.16"
            strokeWidth="3"
            strokeLinecap="round"
          />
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
          <path
            d="M16,200 C22,166 56,154 100,154 C144,154 178,166 184,200 Z"
            fill={`url(#${id}-amina-shirt)`}
          />
          <ellipse cx="100" cy="158" rx="34" ry="8" fill="#6F4C55" fillOpacity="0.4" />
          <path
            d="M78,118 L122,118 L126,158 C110,164 90,164 74,158 Z"
            fill={`url(#${id}-skin-warm)`}
          />
          <circle cx="71" cy="96" r="7" fill="#D58560" />
          <circle cx="129" cy="96" r="7" fill="#D58560" />
          <circle cx="70" cy="108" r="5.5" fill="none" stroke="#E5DDD6" strokeWidth="1.8" />
          <circle cx="130" cy="108" r="5.5" fill="none" stroke="#E5DDD6" strokeWidth="1.8" />
          <rect x="72" y="54" width="56" height="80" rx="26" fill={`url(#${id}-skin-warm)`} />
          <path
            d="M72,72 C72,50 84,38 100,38 C116,38 128,50 128,72 C120,66 112,64 104,64 L102,56 L98,64 C88,64 80,66 72,72 Z"
            fill="#1D1B1F"
          />
          <path
            d="M84,48 C94,44 108,44 116,49"
            fill="none"
            stroke="white"
            strokeOpacity="0.18"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="91" cy="86" r="2.6" fill="#181515" />
          <circle cx="109" cy="86" r="2.6" fill="#181515" />
          <path d="M87,78 Q91,76 95,78" fill="none" stroke="#36221C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M105,78 Q109,76 113,78" fill="none" stroke="#36221C" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="100" cy="95" rx="2.6" ry="4.2" fill="#C47451" />
        </g>
      )}
    </svg>
  );
});

type CardSim = {
  flip: number[];
  vflip: number[];
  tflip: number[];
  swing: number[];
  vswing: number[];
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

function createSim(count: number): CardSim {
  return {
    flip: Array(count).fill(0),
    vflip: Array(count).fill(0),
    tflip: Array(count).fill(0),
    swing: Array(count).fill(0),
    vswing: Array(count).fill(0),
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
      footerRightLabel = "HOVER TO SHIMMER · CLICK / TAP TO FLIP",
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
    const buttonRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
    const hangerRefs = React.useRef<(HTMLDivElement | null)[]>([]);
    const tiltRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const flipperRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const frontSheenRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const backFoilRefs = React.useRef<(HTMLSpanElement | null)[]>([]);

    const sim = React.useRef<CardSim>(createSim(count));
    const [flippedIds, setFlippedIds] = React.useState<string[]>(() =>
      defaultFlippedId ? [defaultFlippedId] : []
    );
    const [reducedMotion, setReducedMotion] = React.useState(false);
    const [stageWidth, setStageWidth] = React.useState(960);

    const safeShimmer = clamp(Number.isFinite(shimmerIntensity) ? shimmerIntensity : 0.85, 0, 1);
    const safeSag = clamp(Number.isFinite(wireSag) ? wireSag : 28, 0, 64);

    const live = React.useRef({
      count,
      reducedMotion,
      swingPhysics,
      shimmerIntensity: safeShimmer,
      members,
    });
    live.current = {
      count,
      reducedMotion,
      swingPhysics,
      shimmerIntensity: safeShimmer,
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

    const paint = React.useCallback((i: number) => {
      const s = sim.current;
      const member = live.current.members[i];
      const baseTilt = member?.restTilt ?? (i % 2 === 0 ? -1.8 : 1.8);
      const swing = s.swing[i] ?? 0;
      const flip = s.flip[i] ?? 0;
      const tx = s.tiltX[i] ?? 0;
      const ty = s.tiltY[i] ?? 0;
      const sx = s.sx[i] ?? 50;
      const sy = s.sy[i] ?? 35;
      const so = s.so[i] ?? 0;
      const shimmerStrength = live.current.shimmerIntensity;

      const hanger = hangerRefs.current[i];
      if (hanger) {
        hanger.style.transform = `rotate(${(baseTilt + swing).toFixed(3)}deg)`;
      }

      const tiltNode = tiltRefs.current[i];
      if (tiltNode) {
        tiltNode.style.transform = `perspective(1100px) rotateX(${tx.toFixed(2)}deg) rotateY(${ty.toFixed(2)}deg)`;
      }

      const flipper = flipperRefs.current[i];
      if (flipper) {
        flipper.style.transform = `rotateY(${flip.toFixed(2)}deg)`;
      }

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
    }, []);

    const step = React.useCallback(
      (now: number) => {
        const s = sim.current;
        const n = live.current.count;
        const dt = s.last ? Math.min(0.032, (now - s.last) / 1000) : 1 / 60;
        s.last = now;

        let busy = false;
        const sub = 2;
        const sdt = dt / sub;
        const physicsOn = live.current.swingPhysics;

        for (let k = 0; k < sub; k++) {
          for (let i = 0; i < n; i++) {
            const fa =
              -145 * ((s.flip[i] ?? 0) - (s.tflip[i] ?? 0)) -
              2 * Math.sqrt(145) * 0.78 * (s.vflip[i] ?? 0);
            s.vflip[i] = (s.vflip[i] ?? 0) + fa * sdt;
            s.flip[i] = (s.flip[i] ?? 0) + (s.vflip[i] ?? 0) * sdt;

            if (physicsOn) {
              const sa = -28 * (s.swing[i] ?? 0) - 2.3 * (s.vswing[i] ?? 0);
              s.vswing[i] = (s.vswing[i] ?? 0) + sa * sdt;
              s.swing[i] = clamp((s.swing[i] ?? 0) + (s.vswing[i] ?? 0) * sdt, -10, 10);
            } else {
              s.swing[i] = 0;
              s.vswing[i] = 0;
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

        for (let i = 0; i < n; i++) {
          paint(i);
          if (
            Math.abs((s.flip[i] ?? 0) - (s.tflip[i] ?? 0)) > 0.08 ||
            Math.abs(s.vflip[i] ?? 0) > 0.08 ||
            Math.abs(s.swing[i] ?? 0) > 0.03 ||
            Math.abs(s.vswing[i] ?? 0) > 0.06 ||
            Math.abs((s.tiltX[i] ?? 0) - (s.ttiltX[i] ?? 0)) > 0.04 ||
            Math.abs((s.tiltY[i] ?? 0) - (s.ttiltY[i] ?? 0)) > 0.04 ||
            Math.abs((s.so[i] ?? 0) - (s.tso[i] ?? 0)) > 0.006
          ) {
            busy = true;
          }
        }

        if (busy) {
          s.raf = requestAnimationFrame(step);
        } else {
          s.raf = 0;
          s.last = 0;
          for (let i = 0; i < n; i++) {
            s.flip[i] = s.tflip[i] ?? 0;
            s.vflip[i] = 0;
            s.swing[i] = 0;
            s.vswing[i] = 0;
            s.tiltX[i] = s.ttiltX[i] ?? 0;
            s.tiltY[i] = s.ttiltY[i] ?? 0;
            s.so[i] = s.tso[i] ?? 0;
            paint(i);
          }
        }
      },
      [paint]
    );

    const kick = React.useCallback(() => {
      const s = sim.current;
      if (live.current.reducedMotion) {
        for (let i = 0; i < live.current.count; i++) {
          s.flip[i] = s.tflip[i] ?? 0;
          s.vflip[i] = 0;
          s.swing[i] = 0;
          s.vswing[i] = 0;
          s.tiltX[i] = 0;
          s.tiltY[i] = 0;
          s.so[i] = s.tso[i] ?? 0;
          paint(i);
        }
        return;
      }
      if (!s.raf) {
        s.last = 0;
        s.raf = requestAnimationFrame(step);
      }
    }, [paint, step]);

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
        sim.current = createSim(count);
      }
      for (let i = 0; i < count; i++) {
        const id = members[i]?.id ?? "";
        sim.current.tflip[i] = flippedIds.includes(id) ? 180 : 0;
        paint(i);
      }
      kick();
    }, [count, members, flippedIds, paint, kick]);

    React.useEffect(() => {
      for (let i = 0; i < count; i++) paint(i);
      kick();
    }, [safeShimmer, swingPhysics, count, paint, kick]);

    const didBrush = React.useRef(false);
    React.useEffect(() => {
      if (didBrush.current || reducedMotion || !swingPhysics) return;
      didBrush.current = true;
      const timers = members.map((_, i) =>
        window.setTimeout(() => impulse(i, (i % 2 === 0 ? 1 : -1) * 18), 100 + i * 75)
      );
      return () => timers.forEach((t) => window.clearTimeout(t));
    }, [members, reducedMotion, swingPhysics, impulse]);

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

        impulse(index, index % 2 === 0 ? 28 : -28);
        impulse(index - 1, -11);
        impulse(index + 1, 11);
      },
      [members, allowMultipleFlipped, onFlippedChange, impulse]
    );

    const onCardPointerMove = (index: number, event: React.PointerEvent<HTMLButtonElement>) => {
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
      const rect = event.currentTarget.getBoundingClientRect();
      const enterFromLeft = event.clientX < rect.left + rect.width / 2;
      impulse(index, enterFromLeft ? 14 : -14);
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

    const onCardKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        const next = (index + 1) % count;
        buttonRefs.current[next]?.focus();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const prev = (index - 1 + count) % count;
        buttonRefs.current[prev]?.focus();
      }
    };

    const isWide = stageWidth >= 760;
    const cols = Math.min(Math.max(count, 1), 4);
    const gridGap = 20;
    const colW = (stageWidth - (cols - 1) * gridGap) / cols;
    const wireStartX = Math.round(stageWidth * 0.04);
    const wireEndX = Math.round(stageWidth * 0.96);
    const wireStartY = 10;
    const wireControlY = wireStartY + safeSag * 2;
    const quadYAtX = (x: number) => {
      const t = clamp((x - wireStartX) / Math.max(1, wireEndX - wireStartX), 0, 1);
      const mt = 1 - t;
      return mt * mt * wireStartY + 2 * mt * t * wireControlY + t * t * wireStartY;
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
        {/* Subtle ambient studio floor gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "linear-gradient(to bottom, transparent 0%, transparent 66%, color-mix(in oklab, var(--color-foreground) 4%, transparent) 100%)",
          }}
        />

        <div className="mx-auto w-full max-w-6xl px-5 pt-8 sm:px-8 sm:pt-10 lg:px-10">
          {/* Editorial Studio Header */}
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

          {/* Hanging Wire & Suspended Badges Stage */}
          <div
            ref={stageRef}
            className="relative mt-8 pb-10 sm:mt-10 sm:pb-14"
            role="group"
            aria-label={`${headingPrimary} ${headingAccent}`}
          >
            {/* Overhead Catenary Wire (desktop / wide layout) */}
            {isWide && count > 0 && (
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${stageWidth} ${Math.max(72, wireStartY + safeSag + 24)}`}
                className="pointer-events-none absolute inset-x-0 top-0 z-0 w-full overflow-visible"
                style={{ height: Math.max(72, wireStartY + safeSag + 24) }}
              >
                <path
                  d={`M ${wireStartX},${wireStartY} Q ${Math.round(stageWidth / 2)},${wireControlY} ${wireEndX},${wireStartY}`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.28"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                {members.slice(0, cols).map((member, i) => {
                  const anchorX = i * (colW + gridGap) + colW / 2;
                  const anchorY = quadYAtX(anchorX);
                  return (
                    <circle
                      key={`${member.id}-bead`}
                      cx={anchorX}
                      cy={anchorY}
                      r="3.2"
                      fill="currentColor"
                      fillOpacity="0.36"
                    />
                  );
                })}
              </svg>
            )}

            {/* Cards Grid */}
            <div
              className={cn(
                "relative z-10 grid",
                isWide
                  ? "items-start gap-5"
                  : "grid-cols-1 gap-6 sm:grid-cols-2"
              )}
              style={
                isWide
                  ? {
                      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                    }
                  : undefined
              }
            >
              {members.map((member, i) => {
                const isFlipped = flippedIds.includes(member.id);
                const badgeNum = member.number ?? String(i + 1).padStart(2, "0");
                const preset =
                  member.preset ??
                  (["maya", "leo", "noah", "amina"][i % 4] as TeamAvatarPreset);
                const backdrop = member.backdrop ?? "#DDD9EC";
                const colIdx = i % cols;
                const anchorX = colIdx * (colW + gridGap) + colW / 2;
                const anchorY = isWide && i < cols ? quadYAtX(anchorX) : 0;
                const cordLen = isWide ? (member.cordLength ?? 38) : 16;

                return (
                  <div
                    key={member.id}
                    className="relative flex flex-col items-center"
                    style={{
                      paddingTop: isWide ? Math.round(anchorY) : 0,
                    }}
                  >
                    {/* Hanging Pivot Wrapper */}
                    <div
                      ref={(node) => {
                        hangerRefs.current[i] = node;
                      }}
                      className="relative flex w-full max-w-[260px] flex-col items-center will-change-transform"
                      style={{
                        transformOrigin: "50% 0%",
                        transform: `rotate(${member.restTilt ?? (i % 2 === 0 ? -1.8 : 1.8)}deg)`,
                      }}
                    >
                      {/* Vertical Cord */}
                      {isWide && (
                        <div
                          aria-hidden="true"
                          className="w-px shrink-0 bg-foreground opacity-25"
                          style={{ height: cordLen }}
                        />
                      )}

                      {/* Metallic Badge Clasp / Eyelet */}
                      <div
                        aria-hidden="true"
                        className="relative z-20 -mb-2.5 flex flex-col items-center"
                      >
                        <div className="h-3.5 w-3.5 rounded-t-full border border-border bg-muted shadow-xs">
                          <div className="mx-auto mt-1 size-1.5 rounded-full bg-background ring-1 ring-border" />
                        </div>
                        <div className="h-1.5 w-5 rounded-b-sm border-x border-b border-border bg-secondary" />
                      </div>

                      {/* Interactive 3D Card Button */}
                      <button
                        ref={(node) => {
                          buttonRefs.current[i] = node;
                        }}
                        type="button"
                        aria-pressed={isFlipped}
                        aria-label={`${member.name}, ${member.role}. ${
                          isFlipped
                            ? "Showing profile back. Press to flip to front."
                            : "Press to flip and view profile."
                        }`}
                        onClick={() => toggleFlip(i)}
                        onPointerMove={(e) => onCardPointerMove(i, e)}
                        onPointerEnter={(e) => onCardPointerEnter(i, e)}
                        onPointerLeave={() => onCardPointerLeave(i)}
                        onKeyDown={(e) => onCardKeyDown(i, e)}
                        className="group relative aspect-[3/4.15] w-full cursor-pointer rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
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
                            {/* FRONT FACE */}
                            <span
                              data-face="front"
                              className="absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-[0_14px_34px_-12px_rgba(15,23,42,0.14),0_2px_6px_rgba(15,23,42,0.05)] [backface-visibility:hidden]"
                            >
                              {/* Subtle hover shimmer overlay on front */}
                              <span
                                ref={(node) => {
                                  frontSheenRefs.current[i] = node;
                                }}
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 z-20 rounded-2xl mix-blend-soft-light transition-opacity duration-200"
                                style={{ opacity: 0 }}
                              />

                              {/* Badge Top Micro-Header */}
                              <span className="mb-2 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                                <span>{badgeHeaderLabel}</span>
                                <span className="font-mono tabular-nums">#{badgeNum}</span>
                              </span>

                              {/* Portrait Frame */}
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

                              {/* Name & Role */}
                              <span className="mt-3 block">
                                <span className="block truncate text-sm font-medium tracking-tight text-card-foreground sm:text-base">
                                  {member.name}
                                </span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {member.role}
                                </span>
                              </span>

                              {/* Divider + Footer CTA */}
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
                              className="absolute inset-0 flex flex-col overflow-hidden rounded-2xl border border-border p-3.5 text-neutral-900 shadow-[0_18px_40px_-12px_rgba(79,70,229,0.22),0_4px_12px_rgba(15,23,42,0.08)] [backface-visibility:hidden]"
                              style={{
                                transform: "rotateY(180deg)",
                                background:
                                  "linear-gradient(var(--foil-angle, 132deg), #f7d9ea 0%, #dbeafe 26%, #d9f9ec 50%, #fef3c7 74%, #e9d5ff 100%)",
                              }}
                            >
                              {/* Dynamic Prismatic Foil Specular Layer */}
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
                                {/* Back Top Row */}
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

                                {/* Mini Identity Row */}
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

                                {/* Location */}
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

                                {/* Bio */}
                                <span className="mt-2 line-clamp-3 text-xs leading-snug text-neutral-800">
                                  {member.bio}
                                </span>

                                {/* Selected Projects */}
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

                                {/* Bottom Connect + QR Code */}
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
          </div>

          {/* Bottom Studio Hint Strip */}
          {showFooterHints && (
            <footer className="flex flex-col items-center justify-between gap-2 border-t border-border py-4 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground sm:flex-row">
              <span>{footerLeftLabel}</span>
              <span>{footerRightLabel}</span>
            </footer>
          )}
        </div>
      </section>
    );
  }
);

export { HangingTeamCards as component, HangingTeamCards as Component };
export default HangingTeamCards;