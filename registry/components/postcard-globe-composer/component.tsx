"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Paperclip,
  Send,
} from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type PostcardTheme = "auto" | "light" | "dark";
export type PostcardPhase = "idle" | "folding" | "flying" | "landed";

export interface PostcardRecipient {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
  avatarVariant: "mia" | "liam" | "hana";
}

export interface PostcardGlobeComposerProps {
  /** Color theme mode. Defaults to "auto" to follow system/host dark mode. */
  theme?: PostcardTheme;
  /** Initial recipient ID ("mia" | "liam" | "hana") or custom recipient ID. */
  initialRecipient?: string;
  /** Custom list of recipients with destination coordinates. */
  recipients?: PostcardRecipient[];
  /** Initial postcard message text. */
  defaultMessage?: string;
  /** Date label printed at the top-left of the postcard. */
  dateLabel?: string;
  /** Total duration in seconds for the origami fold and orbital flight. */
  flightDuration?: number;
  /** Show or hide the Air Mail postage stamp on the postcard. */
  showStamp?: boolean;
  /** Callback fired when a postcard finishes landing at its destination. */
  onSendComplete?: (payload: {
    recipient: PostcardRecipient;
    message: string;
  }) => void;
  /** Additional classes for the root container. */
  className?: string;
}

const DEFAULT_RECIPIENTS: PostcardRecipient[] = [
  {
    id: "mia",
    name: "Mia",
    city: "Lisbon",
    lat: 38.7223,
    lon: -9.1393,
    avatarVariant: "mia",
  },
  {
    id: "liam",
    name: "Liam",
    city: "Tokyo",
    lat: 35.6762,
    lon: 139.6503,
    avatarVariant: "liam",
  },
  {
    id: "hana",
    name: "Hana",
    city: "New York",
    lat: 40.7128,
    lon: -74.006,
    avatarVariant: "hana",
  },
];

const DEFAULT_MESSAGE =
  "Greetings from Kyoto! The temples are unreal and I ate far too much matcha. Saving you a seat at our café by the river when I'm back.";

const SAMPLE_MESSAGES = [
  DEFAULT_MESSAGE,
  "Morning from Reykjavik! The harbor air is crisp and we stayed up past midnight watching green ribbons drift over the bay.",
  "Hello from Amalfi! Lemon groves everywhere and tiny cliffside espresso bars. Bringing back a bag of local beans for Sunday.",
];

const STAMP_PALETTES = [
  { bg: "#3b76f6", accent: "#2563eb", label: "AIR MAIL" },
  { bg: "#e15b48", accent: "#c44230", label: "PRIORITY" },
  { bg: "#1c9c78", accent: "#127d5f", label: "EXPRESS" },
];

// Equirectangular continent polygons [lon, lat] for self-contained procedural Earth texture
const CONTINENT_POLYGONS: Array<{
  coords: Array<[number, number]>;
  desert?: boolean;
  ice?: boolean;
}> = [
  // North America
  {
    coords: [
      [-168, 66], [-152, 71], [-132, 69], [-110, 68], [-94, 62], [-82, 63],
      [-76, 54], [-64, 58], [-55, 52], [-66, 44], [-75, 36], [-81, 25],
      [-83, 30], [-90, 29], [-97, 26], [-96, 19], [-88, 21], [-83, 10],
      [-78, 8], [-85, 11], [-92, 15], [-105, 20], [-112, 24], [-117, 32],
      [-124, 40], [-125, 49], [-136, 58], [-152, 60], [-164, 55],
    ],
  },
  // Greenland
  {
    ice: true,
    coords: [
      [-52, 60], [-42, 60], [-22, 70], [-18, 81], [-45, 83], [-68, 77], [-56, 68],
    ],
  },
  // South America
  {
    coords: [
      [-79, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
      [-41, -22], [-48, -26], [-53, -34], [-62, -40], [-67, -54], [-74, -52],
      [-73, -38], [-71, -18], [-81, -5],
    ],
  },
  // Europe (including Iberian peninsula & Italy)
  {
    coords: [
      [-9.5, 37], [-9.2, 43], [-2, 43.5], [-4.5, 48], [2, 51], [8, 54],
      [10, 58], [5, 61], [15, 69], [28, 71], [42, 67], [58, 68], [60, 55],
      [48, 46], [38, 45], [29, 41], [23, 37], [18, 40], [15, 38], [12, 42],
      [9, 44], [3, 42.5], [-1, 37.5], [-6, 36],
    ],
  },
  // UK & Ireland
  {
    coords: [
      [-6, 50], [1.5, 51], [1, 54], [-3, 58.5], [-6, 56], [-10, 52],
    ],
  },
  // Africa
  {
    coords: [
      [-17, 15], [-13, 28], [-6, 35.8], [10, 37], [12, 33], [24, 32],
      [33, 31], [43, 12], [51, 11], [41, -2], [40, -15], [33, -26],
      [20, -35], [15, -26], [12, -12], [9, 4], [-4, 5], [-15, 11],
    ],
  },
  // Sahara desert belt
  {
    desert: true,
    coords: [
      [-16, 18], [-12, 28], [-4, 33], [12, 32], [28, 30], [34, 26],
      [38, 16], [26, 14], [10, 14], [-8, 15],
    ],
  },
  // Arabia & Middle East desert
  {
    desert: true,
    coords: [
      [34, 31], [42, 37], [56, 26], [60, 22], [53, 16], [44, 13], [36, 26],
    ],
  },
  // Asia
  {
    coords: [
      [27, 41], [42, 42], [52, 37], [60, 55], [68, 72], [105, 77],
      [140, 73], [176, 66], [162, 58], [142, 54], [135, 44], [128, 35],
      [121, 31], [118, 24], [109, 20], [109, 12], [101, 13], [104, 2],
      [98, 16], [89, 22], [78, 8], [72, 22], [66, 25], [56, 26],
      [48, 30], [36, 36],
    ],
  },
  // Japan
  {
    coords: [
      [130, 32], [136, 34], [141, 36], [145, 43], [140, 42], [135, 36],
    ],
  },
  // Indonesia / SE Asia islands
  {
    coords: [
      [96, 5], [105, -6], [116, -8], [118, -3], [108, -1],
    ],
  },
  // Australia
  {
    desert: true,
    coords: [
      [114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18],
      [153, -28], [150, -37], [140, -38], [130, -32], [115, -34], [113, -26],
    ],
  },
  // Madagascar
  {
    coords: [
      [44, -25], [47, -25], [50, -14], [47, -15],
    ],
  },
  // Antarctica
  {
    ice: true,
    coords: [
      [-180, -72], [-120, -74], [-60, -68], [0, -70], [60, -69],
      [120, -68], [180, -72], [180, -90], [-180, -90],
    ],
  },
];

function createEarthTextureCanvas(): HTMLCanvasElement {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Deep bathymetry ocean gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  oceanGrad.addColorStop(0, "#0c1d3d");
  oceanGrad.addColorStop(0.18, "#091a3d");
  oceanGrad.addColorStop(0.5, "#061538");
  oceanGrad.addColorStop(0.82, "#091b42");
  oceanGrad.addColorStop(1, "#13294d");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Oceanic depth patches
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 197.3) % 1) * w;
    const sy = ((i * 83.7) % 1) * h;
    const r = 40 + (i % 5) * 28;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
    g.addColorStop(0, "rgba(22, 62, 132, 0.28)");
    g.addColorStop(1, "rgba(6, 21, 56, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const project = (lon: number, lat: number): [number, number] => [
    ((lon + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  // Continents with coastal shelf halo
  for (const poly of CONTINENT_POLYGONS) {
    ctx.beginPath();
    poly.coords.forEach(([lon, lat], idx) => {
      const [x, y] = project(lon, lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    if (poly.ice) {
      ctx.fillStyle = "#cfdcf0";
      ctx.fill();
      continue;
    }

    if (!poly.desert) {
      ctx.save();
      ctx.strokeStyle = "rgba(38, 108, 185, 0.45)";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();

      const landGrad = ctx.createLinearGradient(0, 0, 0, h);
      landGrad.addColorStop(0, "#3b5239");
      landGrad.addColorStop(0.28, "#3e5e36");
      landGrad.addColorStop(0.48, "#2c4c2a");
      landGrad.addColorStop(0.7, "#5e5135");
      landGrad.addColorStop(1, "#45523b");
      ctx.fillStyle = landGrad;
      ctx.fill();
    } else {
      const desertGrad = ctx.createRadialGradient(
        w * 0.54,
        h * 0.37,
        10,
        w * 0.54,
        h * 0.37,
        210
      );
      desertGrad.addColorStop(0, "#c8965f");
      desertGrad.addColorStop(0.6, "#a67746");
      desertGrad.addColorStop(1, "#7d5b37");
      ctx.fillStyle = desertGrad;
      ctx.fill();
    }
  }

  // Deterministic terrain detail
  for (let i = 0; i < 650; i++) {
    const px = (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1;
    const py = (((Math.sin(i * 78.233) * 19341.231) % 1) + 1) % 1;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255, 224, 178, 0.06)" : "rgba(18, 32, 18, 0.08)";
    ctx.beginPath();
    ctx.arc(px * w, py * h, 2 + (i % 6), 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft atmospheric cloud wisps
  ctx.save();
  for (let i = 0; i < 38; i++) {
    const cx = (((i * 137.5) % 360) / 360) * w;
    const cy = (0.14 + ((i * 47.3) % 72) / 100) * h;
    const rx = 28 + (i % 5) * 18;
    const ry = 6 + (i % 3) * 4;
    const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
    grad.addColorStop(0, "rgba(235, 244, 255, 0.24)");
    grad.addColorStop(0.55, "rgba(220, 235, 255, 0.10)");
    grad.addColorStop(1, "rgba(220, 235, 255, 0)");
    ctx.fillStyle = grad;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((i % 7) - 3) * 0.08);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  return canvas;
}

const VERT_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_rotY;
uniform float u_rotX;

void main() {
  float r = length(v_uv);
  float sphereR = 0.89;
  if (r > sphereR) {
    float halo = exp(-(r - sphereR) * 16.0) * 0.58;
    float topBoost = smoothstep(-0.3, 0.85, v_uv.y);
    vec3 glowCol = vec3(0.32, 0.56, 1.0) * halo * (0.45 + 0.55 * topBoost);
    float alpha = clamp(halo * (0.55 + 0.45 * topBoost), 0.0, 1.0);
    gl_FragColor = vec4(glowCol, alpha);
    return;
  }

  vec2 p = v_uv / sphereR;
  float z = sqrt(max(0.0, 1.0 - dot(p, p)));
  vec3 n = vec3(p.x, p.y, z);

  float cx = cos(u_rotX);
  float sx = sin(u_rotX);
  vec3 n1 = vec3(n.x, n.y * cx - n.z * sx, n.y * sx + n.z * cx);

  float cy = cos(u_rotY);
  float sy = sin(u_rotY);
  vec3 n2 = vec3(n1.x * cy + n1.z * sy, n1.y, -n1.x * sy + n1.z * cy);

  float lon = atan(n2.x, n2.z);
  float lat = asin(clamp(n2.y, -1.0, 1.0));
  vec2 texUv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.1415926);

  vec3 texCol = texture2D(u_tex, texUv).rgb;

  vec3 lightDir = normalize(vec3(0.45, 0.35, 0.82));
  float diff = max(dot(n, lightDir), 0.0);
  float ambient = 0.24;
  float shade = ambient + diff * 0.92;

  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + viewDir);
  float isOcean = smoothstep(0.18, 0.04, texCol.r - texCol.b * 0.5);
  float spec = pow(max(dot(n, halfVec), 0.0), 28.0) * 0.28 * isOcean;

  float fresnel = pow(1.0 - max(n.z, 0.0), 3.1);
  vec3 rimColor = vec3(0.35, 0.62, 1.0) * fresnel * 0.88;

  float edgeAO = smoothstep(0.0, 0.32, n.z);
  vec3 col = texCol * shade * (0.68 + 0.32 * edgeAO) + vec3(spec) + rimColor;

  float aa = smoothstep(sphereR, sphereR - 0.014, r);
  gl_FragColor = vec4(col, aa);
}
`;

function RecipientAvatar({
  variant,
  size = 24,
  className,
}: {
  variant: "mia" | "liam" | "hana";
  size?: number;
  className?: string;
}) {
  const palette =
    variant === "mia"
      ? {
          bg: "#26364d",
          hair: "#2c1e18",
          skin: "#e8be9e",
          shirt: "#60a5fa",
        }
      : variant === "liam"
      ? {
          bg: "#3b2c2a",
          hair: "#3c291f",
          skin: "#d8a47f",
          shirt: "#f59e0b",
        }
      : {
          bg: "#2a3542",
          hair: "#18181f",
          skin: "#f1ccb0",
          shirt: "#a78bfa",
        };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("rounded-full shrink-0 block", className)}
    >
      <circle cx="16" cy="16" r="16" fill={palette.bg} />
      <path
        d="M5.5 31C6.8 25.2 10.7 22.5 16 22.5C21.3 22.5 25.2 25.2 26.5 31"
        fill={palette.shirt}
      />
      {variant !== "liam" && (
        <path
          d="M9 14.5C9 9.5 12 7 16 7C20 7 23 9.5 23 14.5V21C23 22 21.8 23 20.5 23H11.5C10.2 23 9 22 9 21V14.5Z"
          fill={palette.hair}
        />
      )}
      <rect x="13.8" y="19.5" width="4.4" height="4.2" rx="2" fill={palette.skin} />
      <circle cx="16" cy="14.5" r="5.6" fill={palette.skin} />
      <path
        d={
          variant === "liam"
            ? "M10.4 13.4C10.4 9.7 13 7.8 16.3 7.8C19.6 7.8 21.8 9.8 21.6 13.4C20.2 11.4 18.2 10.8 15.8 11.1C13.6 11.4 11.8 12.2 10.4 13.4Z"
            : "M10.2 14C10.3 9.8 12.8 7.8 16 7.8C19.2 7.8 21.7 9.8 21.8 14C20.1 11.8 18.5 10.9 16 10.9C13.5 10.9 11.8 11.8 10.2 14Z"
        }
        fill={palette.hair}
      />
      <circle cx="14" cy="14.6" r="0.75" fill="#1e1e24" />
      <circle cx="18" cy="14.6" r="0.75" fill="#1e1e24" />
      <path
        d="M14.3 17.1C15 17.8 17 17.8 17.7 17.1"
        stroke="#8d5a46"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function getGoalRotX(latDeg: number): number {
  const latRad = (latDeg * Math.PI) / 180;
  // Place destination at ~27° elevation in upper front hemisphere
  return Math.min(0.85, Math.max(-0.45, 0.48 - latRad));
}

function projectLatLonToScreen(
  latDeg: number,
  lonDeg: number,
  rotY: number,
  rotX: number,
  cx: number,
  cy: number,
  radius: number
): { x: number; y: number; z: number } {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;

  const x0 = Math.cos(lat) * Math.sin(lon);
  const y0 = Math.sin(lat);
  const z0 = Math.cos(lat) * Math.cos(lon);

  const cyVal = Math.cos(-rotY);
  const syVal = Math.sin(-rotY);
  const x1 = x0 * cyVal + z0 * syVal;
  const y1 = y0;
  const z1 = -x0 * syVal + z0 * cyVal;

  const cxVal = Math.cos(-rotX);
  const sxVal = Math.sin(-rotX);
  const x2 = x1;
  const y2 = y1 * cxVal - z1 * sxVal;
  const z2 = y1 * sxVal + z1 * cxVal;

  return {
    x: cx + x2 * radius,
    y: cy - y2 * radius,
    z: z2,
  };
}

function drawPaperPlane2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Top bright wing
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-14, -10.5);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // Inner valley crease
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-12, 4.2);
  ctx.closePath();
  ctx.fillStyle = "#c7d2e6";
  ctx.fill();

  // Bottom wing
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-11, 2.2);
  ctx.lineTo(-14, 10.5);
  ctx.closePath();
  ctx.fillStyle = "#eef2f8";
  ctx.fill();

  // Crisp spine crease
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-9, 0);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.restore();
}

export const PostcardGlobeComposer = React.forwardRef<
  HTMLDivElement,
  PostcardGlobeComposerProps
>(function PostcardGlobeComposer(
  {
    theme = "auto",
    initialRecipient = "mia",
    recipients = DEFAULT_RECIPIENTS,
    defaultMessage = DEFAULT_MESSAGE,
    dateLabel = "DECEMBER 2, 2026",
    flightDuration = 6.5,
    showStamp = true,
    onSendComplete,
    className,
  },
  ref
) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, "");
  const prefersReducedMotion = useReducedMotion();

  const validRecipients =
    recipients && recipients.length > 0 ? recipients : DEFAULT_RECIPIENTS;

  const [selectedId, setSelectedId] = useState<string>(() => {
    const found = validRecipients.find((r) => r.id === initialRecipient);
    return found ? found.id : validRecipients[0].id;
  });

  useEffect(() => {
    const found = validRecipients.find((r) => r.id === initialRecipient);
    if (found) {
      setSelectedId(found.id);
    }
  }, [initialRecipient, validRecipients]);

  const activeRecipient = useMemo(
    () =>
      validRecipients.find((r) => r.id === selectedId) ?? validRecipients[0],
    [validRecipients, selectedId]
  );

  const [message, setMessage] = useState<string>(defaultMessage);
  const [sentSnapshot, setSentSnapshot] = useState<string>(defaultMessage);
  const [phase, setPhase] = useState<PostcardPhase>("idle");
  const [showWriteAnother, setShowWriteAnother] = useState<boolean>(false);
  const [stampIndex, setStampIndex] = useState<number>(0);
  const [sampleIndex, setSampleIndex] = useState<number>(0);

  const [pinPos, setPinPos] = useState<{
    x: number;
    y: number;
    visible: boolean;
  }>({ x: 210, y: 158, visible: false });

  const globeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const backTrailCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontTrailCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const phaseRef = useRef<PostcardPhase>("idle");
  const flightStartRef = useRef<number>(0);
  const flightDurationRef = useRef<number>(Math.max(2.5, flightDuration));
  const rotYRef = useRef<number>((activeRecipient.lon * Math.PI) / 180 + 0.35);
  const rotXRef = useRef<number>(getGoalRotX(activeRecipient.lat));
  const targetRotYRef = useRef<number>((activeRecipient.lon * Math.PI) / 180);
  const targetRotXRef = useRef<number>(getGoalRotX(activeRecipient.lat));
  const activeRecipientRef = useRef<PostcardRecipient>(activeRecipient);
  const onSendCompleteRef = useRef(onSendComplete);
  const sentSnapshotRef = useRef<string>(sentSnapshot);

  useEffect(() => {
    flightDurationRef.current = Math.max(2.5, flightDuration);
  }, [flightDuration]);

  useEffect(() => {
    onSendCompleteRef.current = onSendComplete;
  }, [onSendComplete]);

  useEffect(() => {
    sentSnapshotRef.current = sentSnapshot;
  }, [sentSnapshot]);

  useEffect(() => {
    activeRecipientRef.current = activeRecipient;
    targetRotYRef.current = (activeRecipient.lon * Math.PI) / 180;
    targetRotXRef.current = getGoalRotX(activeRecipient.lat);
  }, [activeRecipient]);

  // WebGL Globe (with Canvas2D fallback) + Dual-Layer Orbital Contrail & Paper Plane Loop
  useEffect(() => {
    const globeCanvas = globeCanvasRef.current;
    const backCanvas = backTrailCanvasRef.current;
    const frontCanvas = frontTrailCanvasRef.current;
    if (!globeCanvas || !backCanvas || !frontCanvas) return;

    const STAGE_W = 420;
    const STAGE_H = 340;
    const GLOBE_SIZE = 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    globeCanvas.width = GLOBE_SIZE * dpr;
    globeCanvas.height = GLOBE_SIZE * dpr;
    backCanvas.width = STAGE_W * dpr;
    backCanvas.height = STAGE_H * dpr;
    frontCanvas.width = STAGE_W * dpr;
    frontCanvas.height = STAGE_H * dpr;

    const backCtx = backCanvas.getContext("2d");
    const frontCtx = frontCanvas.getContext("2d");

    const earthTexCanvas = createEarthTextureCanvas();
    const gl = globeCanvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });

    const fallbackCtx = !gl ? globeCanvas.getContext("2d") : null;

    let program: WebGLProgram | null = null;
    let uRotYLoc: WebGLUniformLocation | null = null;
    let uRotXLoc: WebGLUniformLocation | null = null;
    let texture: WebGLTexture | null = null;
    let vertexBuffer: WebGLBuffer | null = null;

    if (gl) {
      const compile = (type: number, src: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT_SHADER);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SHADER);
      if (vs && fs) {
        program = gl.createProgram();
        if (program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          gl.useProgram(program);

          vertexBuffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            gl.STATIC_DRAW
          );
          const posLoc = gl.getAttribLocation(program, "a_pos");
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            earthTexCanvas
          );

          uRotYLoc = gl.getUniformLocation(program, "u_rotY");
          uRotXLoc = gl.getUniformLocation(program, "u_rotX");
          gl.viewport(0, 0, globeCanvas.width, globeCanvas.height);
        }
      }
    }

    let rafId = 0;
    let lastTime = performance.now();
    let landedNotified = false;

    const GLOBE_CX = STAGE_W / 2;
    const GLOBE_CY = 226;
    const GLOBE_RADIUS = (GLOBE_SIZE / 2) * 0.89;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const currentPhase = phaseRef.current;

      if (currentPhase === "idle") {
        if (!prefersReducedMotion) {
          targetRotYRef.current += dt * 0.035;
        }
        rotYRef.current +=
          (targetRotYRef.current - rotYRef.current) * Math.min(1, dt * 3.5);
        rotXRef.current +=
          (targetRotXRef.current - rotXRef.current) * Math.min(1, dt * 3.5);
      } else if (currentPhase === "folding" || currentPhase === "flying") {
        const destLon = (activeRecipientRef.current.lon * Math.PI) / 180;
        const goalX = getGoalRotX(activeRecipientRef.current.lat);
        rotYRef.current += (destLon - rotYRef.current) * Math.min(1, dt * 1.9);
        rotXRef.current += (goalX - rotXRef.current) * Math.min(1, dt * 2.2);
      } else if (currentPhase === "landed") {
        const destLon = (activeRecipientRef.current.lon * Math.PI) / 180;
        const goalX = getGoalRotX(activeRecipientRef.current.lat);
        rotYRef.current += (destLon - rotYRef.current) * Math.min(1, dt * 4);
        rotXRef.current += (goalX - rotXRef.current) * Math.min(1, dt * 4);
      }

      // 1. Render 3D Earth Globe (WebGL primary, Canvas2D fallback)
      if (gl && program) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(uRotYLoc, rotYRef.current);
        gl.uniform1f(uRotXLoc, rotXRef.current);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (fallbackCtx) {
        fallbackCtx.save();
        fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fallbackCtx.clearRect(0, 0, GLOBE_SIZE, GLOBE_SIZE);
        const half = GLOBE_SIZE / 2;
        const r = half * 0.89;
        // Atmospheric outer glow
        const halo = fallbackCtx.createRadialGradient(half, half, r * 0.9, half, half, half);
        halo.addColorStop(0, "rgba(75, 138, 255, 0.35)");
        halo.addColorStop(1, "rgba(75, 138, 255, 0)");
        fallbackCtx.fillStyle = halo;
        fallbackCtx.beginPath();
        fallbackCtx.arc(half, half, half, 0, Math.PI * 2);
        fallbackCtx.fill();
        // Clipped sphere texture
        fallbackCtx.beginPath();
        fallbackCtx.arc(half, half, r, 0, Math.PI * 2);
        fallbackCtx.clip();
        const offsetPx = (((rotYRef.current / (Math.PI * 2)) % 1) + 1) % 1;
        const drawW = r * 4;
        const xShift = -offsetPx * drawW;
        fallbackCtx.drawImage(earthTexCanvas, xShift, half - r, drawW, r * 2);
        fallbackCtx.drawImage(earthTexCanvas, xShift + drawW, half - r, drawW, r * 2);
        // Spherical rim shading
        const shade = fallbackCtx.createRadialGradient(
          half + r * 0.3,
          half - r * 0.25,
          r * 0.15,
          half,
          half,
          r
        );
        shade.addColorStop(0, "rgba(255,255,255,0.06)");
        shade.addColorStop(0.75, "rgba(10,20,45,0.22)");
        shade.addColorStop(1, "rgba(65,125,255,0.45)");
        fallbackCtx.fillStyle = shade;
        fallbackCtx.fillRect(0, 0, GLOBE_SIZE, GLOBE_SIZE);
        fallbackCtx.restore();
      }

      // 2. Render Back & Front Flight Contrail + Airplane + Pin
      if (backCtx && frontCtx) {
        backCtx.save();
        backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        backCtx.clearRect(0, 0, STAGE_W, STAGE_H);

        frontCtx.save();
        frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        frontCtx.clearRect(0, 0, STAGE_W, STAGE_H);

        if (currentPhase === "folding" || currentPhase === "flying") {
          const totalDur = flightDurationRef.current;
          const elapsed = (now - flightStartRef.current) / 1000;
          const progress = Math.min(1, elapsed / totalDur);

          if (progress >= 0.42 && phaseRef.current === "folding") {
            phaseRef.current = "flying";
            setPhase("flying");
          }

          if (progress >= 0.42) {
            const flightT = (progress - 0.42) / 0.58;
            const destProj = projectLatLonToScreen(
              activeRecipientRef.current.lat,
              activeRecipientRef.current.lon,
              rotYRef.current,
              rotXRef.current,
              GLOBE_CX,
              GLOBE_CY,
              GLOBE_RADIUS
            );

            const getOrbitPoint = (u: number) => {
              const angle = -0.35 + u * Math.PI * 3.35;
              const spiralDecay = u > 0.78 ? 1 - (u - 0.78) / 0.22 : 1;
              const rx = GLOBE_RADIUS * 1.24 * (0.35 + 0.65 * spiralDecay);
              const ry = GLOBE_RADIUS * 0.24 * (0.35 + 0.65 * spiralDecay);
              const tilt = 0.14;

              const ox = Math.cos(angle) * rx;
              const oz = Math.sin(angle) * rx;
              const oy = -Math.sin(angle) * ry - 18 + Math.cos(angle * 0.5) * 14;

              const tx = ox * Math.cos(tilt) - oy * Math.sin(tilt);
              const ty = ox * Math.sin(tilt) + oy * Math.cos(tilt);

              const baseX = GLOBE_CX + tx;
              const baseY = GLOBE_CY + ty;

              const blend = u > 0.8 ? Math.pow((u - 0.8) / 0.2, 1.6) : 0;
              return {
                x: baseX + (destProj.x - baseX) * blend,
                y: baseY + (destProj.y - baseY) * blend,
                z: oz * (1 - blend) + 80 * blend,
              };
            };

            const trailFade =
              flightT > 0.86 ? Math.max(0, 1 - (flightT - 0.86) / 0.14) : 1;
            const steps = 110;
            const tailSpan = 0.72;
            const startU = Math.max(0, flightT - tailSpan);

            for (let i = 1; i <= steps; i++) {
              const u0 = startU + ((i - 1) / steps) * (flightT - startU);
              const u1 = startU + (i / steps) * (flightT - startU);
              const p0 = getOrbitPoint(u0);
              const p1 = getOrbitPoint(u1);
              const segAlpha = Math.pow(i / steps, 1.4) * trailFade;
              if (segAlpha <= 0.01) continue;

              const targetCtx = p1.z < 0 ? backCtx : frontCtx;

              targetCtx.beginPath();
              targetCtx.moveTo(p0.x, p0.y);
              targetCtx.lineTo(p1.x, p1.y);
              targetCtx.strokeStyle = `rgba(74, 138, 255, ${segAlpha * 0.42})`;
              targetCtx.lineWidth = 4.5;
              targetCtx.lineCap = "round";
              targetCtx.stroke();

              targetCtx.beginPath();
              targetCtx.moveTo(p0.x, p0.y);
              targetCtx.lineTo(p1.x, p1.y);
              targetCtx.strokeStyle = `rgba(147, 197, 253, ${segAlpha * 0.92})`;
              targetCtx.lineWidth = 1.6;
              targetCtx.lineCap = "round";
              targetCtx.stroke();
            }

            const head = getOrbitPoint(flightT);
            const prev = getOrbitPoint(Math.max(0, flightT - 0.012));
            const heading = Math.atan2(head.y - prev.y, head.x - prev.x);
            const depthScale =
              0.72 + 0.38 * ((head.z + GLOBE_RADIUS) / (2 * GLOBE_RADIUS));
            const landShrink =
              flightT > 0.84 ? Math.max(0, 1 - (flightT - 0.84) / 0.16) : 1;
            const planeCtx = head.z < 0 ? backCtx : frontCtx;
            if (landShrink > 0.05) {
              drawPaperPlane2D(
                planeCtx,
                head.x,
                head.y,
                heading,
                depthScale * landShrink * 1.05,
                Math.min(1, flightT * 6) * landShrink
              );
            }
          }

          if (progress >= 1 && !landedNotified) {
            landedNotified = true;
            phaseRef.current = "landed";
            setPhase("landed");
            const destProj = projectLatLonToScreen(
              activeRecipientRef.current.lat,
              activeRecipientRef.current.lon,
              rotYRef.current,
              rotXRef.current,
              GLOBE_CX,
              GLOBE_CY,
              GLOBE_RADIUS
            );
            setPinPos({ x: destProj.x, y: destProj.y, visible: true });
            onSendCompleteRef.current?.({
              recipient: activeRecipientRef.current,
              message: sentSnapshotRef.current,
            });
          }
        } else {
          landedNotified = false;
        }

        if (currentPhase === "landed") {
          const destProj = projectLatLonToScreen(
            activeRecipientRef.current.lat,
            activeRecipientRef.current.lon,
            rotYRef.current,
            rotXRef.current,
            GLOBE_CX,
            GLOBE_CY,
            GLOBE_RADIUS
          );
          const stemTopY = Math.max(46, destProj.y - 68);

          const stemGrad = frontCtx.createLinearGradient(
            destProj.x,
            destProj.y,
            destProj.x,
            stemTopY
          );
          stemGrad.addColorStop(0, "rgba(75, 133, 255, 0.95)");
          stemGrad.addColorStop(1, "rgba(75, 133, 255, 0.35)");
          frontCtx.beginPath();
          frontCtx.moveTo(destProj.x, destProj.y);
          frontCtx.lineTo(destProj.x, stemTopY);
          frontCtx.strokeStyle = stemGrad;
          frontCtx.lineWidth = 1.25;
          frontCtx.stroke();

          const pulse = (Math.sin(now * 0.004) + 1) * 0.5;
          frontCtx.beginPath();
          frontCtx.arc(destProj.x, destProj.y, 5.5 + pulse * 4, 0, Math.PI * 2);
          frontCtx.fillStyle = `rgba(75, 133, 255, ${0.28 - pulse * 0.16})`;
          frontCtx.fill();

          frontCtx.beginPath();
          frontCtx.arc(destProj.x, destProj.y, 3.6, 0, Math.PI * 2);
          frontCtx.fillStyle = "#5b93ff";
          frontCtx.fill();
        }

        backCtx.restore();
        frontCtx.restore();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (gl) {
        if (texture) gl.deleteTexture(texture);
        if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (phase !== "landed") {
      setShowWriteAnother(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowWriteAnother(true);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const handleSend = useCallback(() => {
    const trimmed = message.trim();
    if (!trimmed || phase !== "idle") return;

    setSentSnapshot(trimmed);
    sentSnapshotRef.current = trimmed;
    setMessage("");
    setShowWriteAnother(false);

    if (prefersReducedMotion) {
      phaseRef.current = "landed";
      setPhase("landed");
      setPinPos({ x: 210, y: 158, visible: true });
      onSendComplete?.({ recipient: activeRecipient, message: trimmed });
      return;
    }

    flightStartRef.current = performance.now();
    phaseRef.current = "folding";
    setPhase("folding");
  }, [message, phase, prefersReducedMotion, onSendComplete, activeRecipient]);

  const handleReset = useCallback(() => {
    phaseRef.current = "idle";
    setPhase("idle");
    setShowWriteAnother(false);
    setPinPos((prev) => ({ ...prev, visible: false }));
    setMessage(defaultMessage);
  }, [defaultMessage]);

  const handleCycleStamp = useCallback(() => {
    setStampIndex((i) => (i + 1) % STAMP_PALETTES.length);
  }, []);

  const handleCycleSample = useCallback(() => {
    if (phase !== "idle") return;
    const next = (sampleIndex + 1) % SAMPLE_MESSAGES.length;
    setSampleIndex(next);
    setMessage(SAMPLE_MESSAGES[next]);
  }, [phase, sampleIndex]);

  const handleCycleRecipient = useCallback(() => {
    if (phase !== "idle") return;
    const idx = validRecipients.findIndex((r) => r.id === activeRecipient.id);
    const next = validRecipients[(idx + 1) % validRecipients.length];
    setSelectedId(next.id);
  }, [phase, validRecipients, activeRecipient.id]);

  const currentStamp = STAMP_PALETTES[stampIndex];
  const isSending = phase === "folding" || phase === "flying";
  const displayedPostcardText = phase === "idle" ? message : sentSnapshot;

  const themeScopeClass =
    theme === "dark"
      ? "pg-theme-dark"
      : theme === "light"
      ? "pg-theme-light"
      : "pg-theme-auto";

  const foldDur = Math.max(1.1, flightDuration * 0.42);

  return (
    <div
      ref={ref}
      className={cn(
        "relative w-full max-w-[420px] mx-auto select-none font-sans",
        themeScopeClass,
        className
      )}
    >
      <style>{`
        .pg-theme-light {
          --pg-card-bg: #ffffff;
          --pg-card-border: rgba(24, 24, 27, 0.12);
          --pg-card-divider: rgba(24, 24, 27, 0.08);
          --pg-card-shadow: 0 22px 48px -16px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15, 23, 42, 0.06);
          --pg-text-primary: #18181b;
          --pg-text-secondary: #52525b;
          --pg-text-muted: #71717a;
          --pg-pill-bg: rgba(24, 24, 27, 0.92);
          --pg-pill-text: #fafafa;
          --pg-pill-border: rgba(255, 255, 255, 0.14);
        }
        .pg-theme-dark {
          --pg-card-bg: #1c1c1f;
          --pg-card-border: rgba(255, 255, 255, 0.09);
          --pg-card-divider: rgba(255, 255, 255, 0.07);
          --pg-card-shadow: 0 24px 56px -14px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
          --pg-text-primary: #f4f4f5;
          --pg-text-secondary: #a1a1aa;
          --pg-text-muted: #71717a;
          --pg-pill-bg: rgba(24, 24, 27, 0.9);
          --pg-pill-text: #f4f4f5;
          --pg-pill-border: rgba(255, 255, 255, 0.12);
        }
        .pg-theme-auto {
          --pg-card-bg: #ffffff;
          --pg-card-border: rgba(24, 24, 27, 0.12);
          --pg-card-divider: rgba(24, 24, 27, 0.08);
          --pg-card-shadow: 0 22px 48px -16px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15, 23, 42, 0.06);
          --pg-text-primary: #18181b;
          --pg-text-secondary: #52525b;
          --pg-text-muted: #71717a;
          --pg-pill-bg: rgba(24, 24, 27, 0.92);
          --pg-pill-text: #fafafa;
          --pg-pill-border: rgba(255, 255, 255, 0.14);
        }
        .dark .pg-theme-auto {
          --pg-card-bg: #1c1c1f;
          --pg-card-border: rgba(255, 255, 255, 0.09);
          --pg-card-divider: rgba(255, 255, 255, 0.07);
          --pg-card-shadow: 0 24px 56px -14px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
          --pg-text-primary: #f4f4f5;
          --pg-text-secondary: #a1a1aa;
          --pg-text-muted: #71717a;
          --pg-pill-bg: rgba(24, 24, 27, 0.9);
          --pg-pill-text: #f4f4f5;
          --pg-pill-border: rgba(255, 255, 255, 0.12);
        }
      `}</style>

      {/* Upper 3D Globe, Origami Postcard & Orbital Flight Stage */}
      <div className="relative w-full h-[272px] overflow-visible pointer-events-none">
        {/* Layer 1: Back Orbital Contrail & Back Airplane (z < 0) */}
        <canvas
          ref={backTrailCanvasRef}
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 top-0 w-[420px] h-[340px] pointer-events-none"
        />

        {/* Layer 2: WebGL 3D Photorealistic Earth Globe */}
        <canvas
          ref={globeCanvasRef}
          aria-label={`Interactive 3D Earth globe focused on ${activeRecipient.city}`}
          role="img"
          className="absolute left-1/2 -translate-x-1/2 top-[66px] w-[320px] h-[320px] pointer-events-none"
        />

        {/* Layer 3: Front Orbital Contrail, Front Airplane & Destination Pin (z >= 0) */}
        <canvas
          ref={frontTrailCanvasRef}
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 top-0 w-[420px] h-[340px] pointer-events-none"
        />

        {/* Layer 4: Origami Folding Postcard */}
        <AnimatePresence>
          {(phase === "idle" || phase === "folding") && (
            <div
              className="absolute left-1/2 -translate-x-1/2 bottom-[-12px] z-10 pointer-events-none"
              style={{ perspective: "950px" }}
            >
              <motion.div
                key={`postcard-${safeId}`}
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={
                  phase === "idle"
                    ? {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        rotateX: 0,
                        rotateZ: 0,
                        scaleX: 1,
                      }
                    : {
                        opacity: [1, 1, 1, 1, 0],
                        y: [0, -24, -26, -18, -32],
                        scale: [1, 1.02, 0.98, 0.72, 0.36],
                        rotateX: [0, 0, 8, 28, 42],
                        rotateZ: [0, 0, 0, 12, 54],
                        scaleX: [1, 1, 0.92, 0.36, 0.28],
                      }
                }
                exit={{ opacity: 0, scale: 0.35 }}
                transition={
                  phase === "idle"
                    ? { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                    : {
                        duration: foldDur,
                        times: [0, 0.25, 0.55, 0.82, 1],
                        ease: "easeInOut",
                      }
                }
                className="relative w-[224px] min-h-[228px] bg-[#f8f8f6] text-zinc-900 shadow-[0_18px_40px_rgba(0,0,0,0.45)] overflow-hidden"
                style={{
                  transformStyle: "preserve-3d",
                  borderRadius: "2px",
                }}
              >
                {/* Perforated dashed postcard border */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[5px] border border-dashed border-zinc-300/90"
                />

                {/* Postcard Inner Content */}
                <div className="relative z-10 px-4 pt-4 pb-5 flex flex-col gap-3">
                  {/* Top Row: Date & Air Mail Stamp */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono tabular-nums text-[8.5px] tracking-[0.09em] uppercase text-zinc-400 pt-1">
                      {dateLabel}
                    </span>
                    {showStamp && (
                      <div
                        className="relative w-[34px] h-[42px] p-[2.5px] bg-white shadow-sm shrink-0"
                        style={{
                          border: "1px dashed rgba(0,0,0,0.18)",
                        }}
                      >
                        <div
                          className="w-full h-full flex flex-col items-center justify-center gap-0.5 text-white"
                          style={{ backgroundColor: currentStamp.bg }}
                        >
                          <Send className="w-3.5 h-3.5 stroke-[2.2]" />
                          <span className="text-[4.8px] font-bold tracking-[0.06em] uppercase leading-none opacity-95">
                            {currentStamp.label}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Monospace Postcard Message */}
                  <p className="font-mono text-[11.5px] leading-[1.58] text-zinc-800 whitespace-pre-wrap break-words min-h-[118px]">
                    {displayedPostcardText || "Write a postcard..."}
                  </p>
                </div>

                {/* Origami Left Corner Fold Flap */}
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0, x: -70, y: -70 }}
                  animate={
                    phase === "folding"
                      ? {
                          opacity: [0, 0, 0.96, 1, 1],
                          x: [-70, -70, 0, 0, 0],
                          y: [-70, -70, 0, 0, 0],
                        }
                      : { opacity: 0, x: -70, y: -70 }
                  }
                  transition={{
                    duration: foldDur,
                    times: [0, 0.24, 0.54, 0.8, 1],
                    ease: [0.33, 1, 0.68, 1],
                  }}
                  className="absolute top-0 left-0 w-1/2 h-[112px] z-20"
                  style={{
                    background:
                      "linear-gradient(135deg, #ecece9 0%, #f7f7f5 55%, #deded9 100%)",
                    clipPath: "polygon(100% 0, 0 100%, 100% 100%)",
                    boxShadow: "inset -2px -2px 8px rgba(0,0,0,0.08)",
                  }}
                />

                {/* Origami Right Corner Fold Flap */}
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0, x: 70, y: -70 }}
                  animate={
                    phase === "folding"
                      ? {
                          opacity: [0, 0, 0.96, 1, 1],
                          x: [70, 70, 0, 0, 0],
                          y: [-70, -70, 0, 0, 0],
                        }
                      : { opacity: 0, x: 70, y: -70 }
                  }
                  transition={{
                    duration: foldDur,
                    times: [0, 0.24, 0.54, 0.8, 1],
                    ease: [0.33, 1, 0.68, 1],
                  }}
                  className="absolute top-0 right-0 w-1/2 h-[112px] z-20"
                  style={{
                    background:
                      "linear-gradient(225deg, #e7e7e4 0%, #f5f5f3 55%, #d6d6d1 100%)",
                    clipPath: "polygon(0 0, 0 100%, 100% 100%)",
                    boxShadow: "inset 2px -2px 8px rgba(0,0,0,0.08)",
                  }}
                />

                {/* Origami Center Valley Shadow Crease during wing pinch */}
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={
                    phase === "folding"
                      ? { opacity: [0, 0, 0.15, 0.55, 0.7] }
                      : { opacity: 0 }
                  }
                  transition={{
                    duration: foldDur,
                    times: [0, 0.4, 0.6, 0.82, 1],
                  }}
                  className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[14px] z-30"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(15,23,42,0.22) 50%, transparent 100%)",
                  }}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Layer 5: Floating Arrival Pill ("Landed in Lisbon") */}
        <AnimatePresence>
          {phase === "landed" && pinPos.visible && (
            <motion.div
              key={`arrival-pill-${safeId}`}
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.94 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              style={{
                left: `${Math.min(Math.max(pinPos.x, 108), 312)}px`,
                top: `${Math.max(26, pinPos.y - 86)}px`,
                backgroundColor: "var(--pg-pill-bg)",
                color: "var(--pg-pill-text)",
                borderColor: "var(--pg-pill-border)",
              }}
              className="absolute -translate-x-1/2 z-20 flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.45)] whitespace-nowrap"
            >
              <RecipientAvatar variant={activeRecipient.avatarVariant} size={20} />
              <span className="text-[12px] font-medium tracking-[-0.01em]">
                Landed in {activeRecipient.city}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Foreground Composer Card */}
      <div
        style={{
          backgroundColor: "var(--pg-card-bg)",
          borderColor: "var(--pg-card-border)",
          boxShadow: "var(--pg-card-shadow)",
        }}
        className="relative z-30 rounded-[20px] border overflow-hidden"
      >
        {/* Top Recipient Header Bar */}
        <div
          style={{ borderColor: "var(--pg-card-divider)" }}
          className="flex items-center gap-2.5 px-4 py-2.5 border-b"
        >
          <span
            style={{ color: "var(--pg-text-muted)" }}
            className="text-[12px] font-medium"
          >
            To
          </span>

          {/* Interactive Avatar Stack */}
          <div
            role="radiogroup"
            aria-label="Choose postcard recipient"
            className="flex items-center -space-x-1.5"
          >
            {validRecipients.map((recipient) => {
              const isSelected = recipient.id === activeRecipient.id;
              return (
                <button
                  key={recipient.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`${recipient.name} in ${recipient.city}`}
                  disabled={isSending}
                  onClick={() => setSelectedId(recipient.id)}
                  className={cn(
                    "relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-transform duration-150",
                    isSelected
                      ? "z-10 ring-2 ring-blue-500/80 scale-105 opacity-100"
                      : "opacity-60 hover:opacity-95 hover:scale-105",
                    isSending && "cursor-not-allowed"
                  )}
                >
                  <RecipientAvatar variant={recipient.avatarVariant} size={22} />
                </button>
              );
            })}
          </div>

          {/* Active Recipient Name & City */}
          <div
            style={{ color: "var(--pg-text-primary)" }}
            className="flex items-center gap-1 text-[12px] font-medium ml-0.5 truncate"
          >
            <MapPin
              style={{ color: "var(--pg-text-muted)" }}
              className="w-3.5 h-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">
              {activeRecipient.name} · {activeRecipient.city}
            </span>
          </div>
        </div>

        {/* Message Input Area */}
        <div className="px-4 pt-3 pb-2">
          <label htmlFor={`postcard-input-${safeId}`} className="sr-only">
            Postcard message
          </label>
          <textarea
            id={`postcard-input-${safeId}`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={phase !== "idle"}
            rows={2}
            placeholder="Write a postcard..."
            style={{ color: "var(--pg-text-primary)" }}
            className={cn(
              "w-full resize-none bg-transparent text-[14px] leading-[1.45] placeholder:text-zinc-500 focus:outline-none",
              phase !== "idle" && "opacity-65 cursor-default"
            )}
          />
        </div>

        {/* Bottom Action Bar */}
        <div className="flex items-center justify-between gap-3 px-3.5 pb-3 pt-1">
          <div className="min-h-[32px] flex items-center" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {phase === "idle" && (
                <motion.div
                  key="toolbar"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center gap-1"
                >
                  <button
                    type="button"
                    onClick={handleCycleStamp}
                    title="Switch stamp style"
                    aria-label="Switch stamp style"
                    style={{ color: "var(--pg-text-muted)" }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-zinc-500/15 hover:text-zinc-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <Paperclip className="w-[15px] h-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCycleSample}
                    title="Cycle travel note sample"
                    aria-label="Cycle travel note sample"
                    style={{ color: "var(--pg-text-muted)" }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-zinc-500/15 hover:text-zinc-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <ImageIcon className="w-[15px] h-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCycleRecipient}
                    title="Switch destination city"
                    aria-label="Switch destination city"
                    style={{ color: "var(--pg-text-muted)" }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-zinc-500/15 hover:text-zinc-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <MapPin className="w-[15px] h-[15px]" />
                  </button>
                </motion.div>
              )}

              {isSending && (
                <motion.span
                  key="sending-status"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  style={{ color: "var(--pg-text-secondary)" }}
                  className="text-[12.5px] font-normal pl-1"
                >
                  On its way to {activeRecipient.city}
                </motion.span>
              )}

              {phase === "landed" && !showWriteAnother && (
                <motion.span
                  key="landed-status"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  style={{ color: "var(--pg-text-secondary)" }}
                  className="text-[12.5px] font-normal pl-1"
                >
                  Landed in {activeRecipient.city}
                </motion.span>
              )}

              {phase === "landed" && showWriteAnother && (
                <motion.button
                  key="write-another"
                  type="button"
                  onClick={handleReset}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  style={{ color: "var(--pg-text-primary)" }}
                  className="text-[12.5px] font-medium pl-1 hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded cursor-pointer"
                >
                  Write another
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            type="button"
            onClick={phase === "landed" ? handleReset : handleSend}
            disabled={isSending || (phase === "idle" && !message.trim())}
            whileTap={isSending ? undefined : { scale: 0.97 }}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 min-w-[84px] h-[34px] px-3.5 rounded-[11px] text-[13px] font-medium text-white",
              "bg-[#3b76f6] hover:bg-[#3168e3] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_rgba(59,118,246,0.35)]",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900",
              "disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
            )}
          >
            {phase === "idle" && (
              <>
                <span>Send</span>
                <Send className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
              </>
            )}
            {isSending && (
              <>
                <span>Sending</span>
                <Loader2
                  className="w-3.5 h-3.5 animate-spin stroke-[2.2]"
                  aria-hidden="true"
                />
              </>
            )}
            {phase === "landed" && (
              <>
                <span>Sent</span>
                <CheckCircle2
                  className="w-3.5 h-3.5 stroke-[2.2]"
                  aria-hidden="true"
                />
              </>
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
});

PostcardGlobeComposer.displayName = "PostcardGlobeComposer";

export { PostcardGlobeComposer as component, PostcardGlobeComposer as Component };
export default PostcardGlobeComposer;