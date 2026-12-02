"use client";

import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check, Menu, X } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type TrainAtmosphere = "daylight" | "golden-hour" | "dusk";

export interface NavItem {
  label: string;
  href?: string;
}

export interface TrainWindowHeroProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Brand name shown in the top-left corner */
  brandName?: string;
  /** Navigation links inside the top-center glassmorphic pill */
  navItems?: NavItem[];
  /** Primary action button label in the top-right corner */
  ctaLabel?: string;
  /** Social proof pill text above the hero headline */
  badgeText?: string;
  /** Hero headline (supports \n for explicit line breaks) */
  headline?: string;
  /** Hero supporting subheadline (supports \n for explicit line breaks) */
  subheadline?: string;
  /** Email input placeholder text */
  emailPlaceholder?: string;
  /** Waitlist submit button label */
  submitLabel?: string;
  /** Scenic time-of-day atmosphere for the procedural alpine landscape */
  atmosphere?: TrainAtmosphere;
  /** Train parallax travel speed multiplier (0 = paused, 1 = scenic cruise, 2.5 = express) */
  speed?: number;
  /** Subtle organic rail-rhythm sway on the cabin frame */
  cabinSway?: boolean;
  /** Optional custom looping video URL to replace the procedural alpine canvas */
  videoSrc?: string;
  /** Optional poster image URL for videoSrc */
  videoPoster?: string;
  /** Callback fired when a valid email is submitted */
  onSubscribe?: (email: string) => void;
  /** Callback fired when the top-right CTA button is clicked */
  onCtaClick?: () => void;
  /** Callback fired when a navigation link is clicked */
  onNavClick?: (item: NavItem) => void;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: "How it works?", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Products", href: "#products" },
  { label: "Blog", href: "#blog" },
];

interface AtmospherePalette {
  skyStops: [string, string, string, string];
  cloudTop: string;
  cloudBottom: string;
  mountainFar: string;
  mountainSnow: string;
  mountainShadow: string;
  mountainMist: string;
  foothill: string;
  meadowTop: string;
  meadowMid: string;
  meadowDeep: string;
  meadowStreak: string;
  pineNear: string;
  pineMid: string;
  dropletAlpha: number;
  headlineInk: "dark" | "light";
}

const PALETTES: Record<TrainAtmosphere, AtmospherePalette> = {
  daylight: {
    skyStops: ["#4a86c2", "#79a8ce", "#b9d2df", "#dfeaee"],
    cloudTop: "rgba(255, 255, 255, 0.92)",
    cloudBottom: "rgba(205, 222, 236, 0.55)",
    mountainFar: "#7896b0",
    mountainSnow: "#eef4f7",
    mountainShadow: "#4c6c88",
    mountainMist: "rgba(218, 231, 238, 0.62)",
    foothill: "#284336",
    meadowTop: "#8b9d5f",
    meadowMid: "#6f864f",
    meadowDeep: "#445d42",
    meadowStreak: "rgba(166, 184, 112, 0.28)",
    pineMid: "#1e372a",
    pineNear: "#12241b",
    dropletAlpha: 0.28,
    headlineInk: "dark",
  },
  "golden-hour": {
    skyStops: ["#3c527a", "#9c6d78", "#e29e74", "#f6d7a8"],
    cloudTop: "rgba(255, 241, 219, 0.9)",
    cloudBottom: "rgba(214, 142, 114, 0.45)",
    mountainFar: "#7b6c82",
    mountainSnow: "#fbe7cf",
    mountainShadow: "#524c66",
    mountainMist: "rgba(242, 198, 152, 0.52)",
    foothill: "#33392e",
    meadowTop: "#9a8a4b",
    meadowMid: "#6e6c3a",
    meadowDeep: "#3d462e",
    meadowStreak: "rgba(232, 194, 112, 0.25)",
    pineMid: "#242c22",
    pineNear: "#151c16",
    dropletAlpha: 0.24,
    headlineInk: "dark",
  },
  dusk: {
    skyStops: ["#0f1b33", "#1e3254", "#3c5478", "#7488a3"],
    cloudTop: "rgba(176, 198, 224, 0.42)",
    cloudBottom: "rgba(42, 61, 92, 0.35)",
    mountainFar: "#334864",
    mountainSnow: "#9bb3cb",
    mountainShadow: "#1d2d44",
    mountainMist: "rgba(96, 120, 152, 0.42)",
    foothill: "#16242b",
    meadowTop: "#2c403c",
    meadowMid: "#1e302d",
    meadowDeep: "#12201e",
    meadowStreak: "rgba(116, 148, 142, 0.16)",
    pineMid: "#0f1c1b",
    pineNear: "#081212",
    dropletAlpha: 0.2,
    headlineInk: "light",
  },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CloudSpec {
  x: number;
  y: number;
  scale: number;
  puffs: Array<{ dx: number; dy: number; r: number }>;
}

interface PeakSpec {
  x: number;
  height: number;
  width: number;
  ridgeOffset: number;
  snowLine: number;
}

interface TreeSpec {
  x: number;
  height: number;
  width: number;
  tiers: number;
  depth: number;
}

interface DropletSpec {
  xPct: number;
  yPct: number;
  r: number;
  alpha: number;
}

interface SceneData {
  clouds: CloudSpec[];
  farPeaks: PeakSpec[];
  midPeaks: PeakSpec[];
  horizonTrees: TreeSpec[];
  nearTrees: TreeSpec[];
  droplets: DropletSpec[];
  streaks: Array<{ x: number; yPct: number; w: number; h: number }>;
}

function buildSceneData(): SceneData {
  const rand = mulberry32(42197);

  const clouds: CloudSpec[] = [];
  for (let i = 0; i < 16; i++) {
    const puffCount = 4 + Math.floor(rand() * 4);
    const puffs: Array<{ dx: number; dy: number; r: number }> = [];
    for (let p = 0; p < puffCount; p++) {
      const t = p / Math.max(1, puffCount - 1) - 0.5;
      puffs.push({
        dx: t * 115 + (rand() - 0.5) * 24,
        dy: -Math.cos(t * Math.PI) * 18 + (rand() - 0.5) * 10,
        r: 22 + (1 - Math.abs(t)) * 28 + rand() * 14,
      });
    }
    clouds.push({
      x: i * 165 + rand() * 90,
      y: 0.1 + rand() * 0.34,
      scale: 0.65 + rand() * 0.85,
      puffs,
    });
  }

  const farPeaks: PeakSpec[] = [];
  let px = 0;
  while (px < 2400) {
    const w = 220 + rand() * 240;
    farPeaks.push({
      x: px,
      height: 0.17 + rand() * 0.15,
      width: w,
      ridgeOffset: (rand() - 0.5) * 0.18,
      snowLine: 0.42 + rand() * 0.16,
    });
    px += w * 0.56;
  }

  const midPeaks: PeakSpec[] = [];
  let mx = 40;
  while (mx < 2400) {
    const w = 180 + rand() * 200;
    midPeaks.push({
      x: mx,
      height: 0.1 + rand() * 0.1,
      width: w,
      ridgeOffset: (rand() - 0.5) * 0.2,
      snowLine: 0.3,
    });
    mx += w * 0.62;
  }

  const horizonTrees: TreeSpec[] = [];
  for (let i = 0; i < 190; i++) {
    horizonTrees.push({
      x: (i / 190) * 2400 + (rand() - 0.5) * 14,
      height: 12 + rand() * 24,
      width: 5 + rand() * 7,
      tiers: 3,
      depth: 0.5 + rand() * 0.5,
    });
  }

  const nearTrees: TreeSpec[] = [];
  let tx = 80;
  while (tx < 3200) {
    const cluster = 1 + Math.floor(rand() * 3);
    for (let c = 0; c < cluster; c++) {
      nearTrees.push({
        x: tx + c * (38 + rand() * 32),
        height: 95 + rand() * 140,
        width: 34 + rand() * 38,
        tiers: 4 + Math.floor(rand() * 2),
        depth: 0.75 + rand() * 0.25,
      });
    }
    tx += 260 + rand() * 440;
  }

  const droplets: DropletSpec[] = [];
  for (let i = 0; i < 72; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand());
    droplets.push({
      xPct: 0.5 + Math.cos(angle) * dist * 0.2,
      yPct: 0.08 + Math.abs(Math.sin(angle)) * dist * 0.14,
      r: 0.8 + rand() * 2.1,
      alpha: 0.35 + rand() * 0.65,
    });
  }

  const streaks: Array<{ x: number; yPct: number; w: number; h: number }> = [];
  for (let i = 0; i < 42; i++) {
    streaks.push({
      x: rand() * 2400,
      yPct: 0.65 + rand() * 0.22,
      w: 70 + rand() * 160,
      h: 2 + rand() * 5,
    });
  }

  return {
    clouds,
    farPeaks,
    midPeaks,
    horizonTrees,
    nearTrees,
    droplets,
    streaks,
  };
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  width: number,
  height: number,
  tiers: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, baseY - height);
  for (let i = 0; i < tiers; i++) {
    const t1 = (i + 1) / tiers;
    const tierW = width * (0.28 + t1 * 0.72);
    const notchW = tierW * 0.45;
    const yBottom = baseY - height * (1 - t1) - (i < tiers - 1 ? height * 0.06 : 0);
    ctx.lineTo(x + tierW * 0.5, yBottom);
    if (i < tiers - 1) {
      ctx.lineTo(x + notchW * 0.5, yBottom - height * 0.04);
    } else {
      ctx.lineTo(x + width * 0.1, baseY);
      ctx.lineTo(x - width * 0.1, baseY);
    }
  }
  for (let i = tiers - 1; i >= 0; i--) {
    const t1 = (i + 1) / tiers;
    const tierW = width * (0.28 + t1 * 0.72);
    const notchW = tierW * 0.45;
    const yBottom = baseY - height * (1 - t1) - (i < tiers - 1 ? height * 0.06 : 0);
    if (i < tiers - 1) {
      ctx.lineTo(x - notchW * 0.5, yBottom - height * 0.04);
    }
    ctx.lineTo(x - tierW * 0.5, yBottom);
  }
  ctx.closePath();
  ctx.fill();
}

export const TrainWindowHero = React.forwardRef<HTMLElement, TrainWindowHeroProps>(
  function TrainWindowHero(
    {
      brandName = "Wayline",
      navItems = DEFAULT_NAV_ITEMS,
      ctaLabel = "Get Started",
      badgeText = "12K+ already on board",
      headline = "Find Calm in a Constantly\nConnected World",
      subheadline = "Step away from endless feeds, alerts, and daily interruptions.\nReclaim your attention and build work that truly matters.",
      emailPlaceholder = "Enter your email",
      submitLabel = "Join Waitlist",
      atmosphere = "daylight",
      speed = 1,
      cabinSway = true,
      videoSrc,
      videoPoster,
      onSubscribe,
      onCtaClick,
      onNavClick,
      className,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const uid = rawId.replace(/:/g, "");
    const shouldReduceMotion = useReducedMotion();

    const containerRef = useRef<HTMLElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const [bounds, setBounds] = useState({ width: 1200, height: 740 });
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const [activeNav, setActiveNav] = useState<string>("");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const sceneData = useMemo(() => buildSceneData(), []);
    const palette = PALETTES[atmosphere] ?? PALETTES.daylight;
    const safeSpeed = Number.isFinite(speed) ? Math.max(0, Math.min(3, speed)) : 1;

    const setMergedRef = useCallback(
      (node: HTMLElement | null) => {
        containerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLElement | null>).current = node;
        }
      },
      [ref]
    );

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const updateSize = () => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setBounds({
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          });
        }
      };

      updateSize();
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }, []);

    useEffect(() => {
      if (videoSrc) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = bounds.width;
      const H = bounds.height;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));

      let rafId = 0;
      let lastTime = performance.now();
      let elapsed = 0;

      const renderFrame = (now: number) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const effectiveSpeed = shouldReduceMotion ? 0 : safeSpeed;
        elapsed += dt * effectiveSpeed;

        ctx.save();
        ctx.scale(dpr, dpr);

        const horizonY = H * 0.625;

        // 1. Sky gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, palette.skyStops[0]);
        skyGrad.addColorStop(0.35, palette.skyStops[1]);
        skyGrad.addColorStop(0.75, palette.skyStops[2]);
        skyGrad.addColorStop(1, palette.skyStops[3]);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, horizonY + 4);

        // 2. Drifting cumulus clouds
        const cloudTile = 2640;
        const cloudOffset = (((elapsed * 9) % cloudTile) + cloudTile) % cloudTile;
        for (let rep = -1; rep <= 1; rep++) {
          for (let i = 0; i < sceneData.clouds.length; i++) {
            const c = sceneData.clouds[i];
            const cx = c.x - cloudOffset + rep * cloudTile;
            if (cx < -260 || cx > W + 260) continue;
            const cy = c.y * H;

            for (let p = 0; p < c.puffs.length; p++) {
              const puff = c.puffs[p];
              const px = cx + puff.dx * c.scale;
              const py = cy + puff.dy * c.scale;
              const pr = puff.r * c.scale;
              const grad = ctx.createRadialGradient(
                px - pr * 0.2,
                py - pr * 0.25,
                pr * 0.1,
                px,
                py,
                pr
              );
              grad.addColorStop(0, palette.cloudTop);
              grad.addColorStop(0.75, palette.cloudBottom);
              grad.addColorStop(1, "rgba(255,255,255,0)");
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(px, py, pr, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // 3. Far snow-capped alpine mountain range
        const peakTile = 2400;
        const farOffset = (((elapsed * 18) % peakTile) + peakTile) % peakTile;
        for (let rep = -1; rep <= 1; rep++) {
          for (let i = 0; i < sceneData.farPeaks.length; i++) {
            const pk = sceneData.farPeaks[i];
            const baseX = pk.x - farOffset + rep * peakTile;
            if (baseX + pk.width < -100 || baseX - pk.width > W + 100) continue;
            const peakH = pk.height * H;
            const peakX = baseX + pk.width * (0.5 + pk.ridgeOffset);
            const peakY = horizonY - peakH;

            ctx.fillStyle = palette.mountainShadow;
            ctx.beginPath();
            ctx.moveTo(baseX, horizonY + 2);
            ctx.lineTo(peakX, peakY);
            ctx.lineTo(baseX + pk.width, horizonY + 2);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = palette.mountainFar;
            ctx.beginPath();
            ctx.moveTo(baseX, horizonY + 2);
            ctx.lineTo(peakX, peakY);
            ctx.lineTo(baseX + pk.width * 0.52, horizonY + 2);
            ctx.closePath();
            ctx.fill();

            const snowY = peakY + peakH * pk.snowLine;
            const snowLeftX = peakX - (peakX - baseX) * pk.snowLine;
            const snowRightX = peakX + (baseX + pk.width - peakX) * pk.snowLine;
            ctx.fillStyle = palette.mountainSnow;
            ctx.beginPath();
            ctx.moveTo(peakX, peakY);
            ctx.lineTo(snowRightX, snowY);
            ctx.lineTo(peakX + (snowRightX - peakX) * 0.35, snowY - peakH * 0.08);
            ctx.lineTo(peakX + (snowLeftX - peakX) * 0.12, snowY + peakH * 0.05);
            ctx.lineTo(snowLeftX, snowY);
            ctx.closePath();
            ctx.fill();
          }
        }

        const mistGrad = ctx.createLinearGradient(0, horizonY - H * 0.12, 0, horizonY + 8);
        mistGrad.addColorStop(0, "rgba(255,255,255,0)");
        mistGrad.addColorStop(1, palette.mountainMist);
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, horizonY - H * 0.12, W, H * 0.13 + 8);

        // 4. Mid foothills
        const midOffset = (((elapsed * 34) % peakTile) + peakTile) % peakTile;
        ctx.fillStyle = palette.foothill;
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 12);
        for (let rep = -1; rep <= 1; rep++) {
          for (let i = 0; i < sceneData.midPeaks.length; i++) {
            const mp = sceneData.midPeaks[i];
            const bx = mp.x - midOffset + rep * peakTile;
            if (bx + mp.width < -80 || bx > W + 80) continue;
            ctx.lineTo(bx, horizonY + 4);
            ctx.lineTo(bx + mp.width * 0.5, horizonY - mp.height * H * 0.45);
            ctx.lineTo(bx + mp.width, horizonY + 4);
          }
        }
        ctx.lineTo(W, horizonY + 12);
        ctx.closePath();
        ctx.fill();

        // 5. Distant treeline silhouette
        const hTreeOffset = (((elapsed * 58) % peakTile) + peakTile) % peakTile;
        for (let rep = -1; rep <= 1; rep++) {
          for (let i = 0; i < sceneData.horizonTrees.length; i++) {
            const tr = sceneData.horizonTrees[i];
            const tx = tr.x - hTreeOffset + rep * peakTile;
            if (tx < -24 || tx > W + 24) continue;
            drawPineTree(
              ctx,
              tx,
              horizonY + 8,
              tr.width,
              tr.height,
              tr.tiers,
              palette.pineMid
            );
          }
        }

        // 6. Sunlit rolling alpine meadow
        const meadowGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        meadowGrad.addColorStop(0, palette.meadowTop);
        meadowGrad.addColorStop(0.35, palette.meadowMid);
        meadowGrad.addColorStop(0.8, palette.meadowDeep);
        meadowGrad.addColorStop(1, palette.pineNear);
        ctx.fillStyle = meadowGrad;
        ctx.fillRect(0, horizonY + 2, W, H - horizonY);

        const streakOffset = (((elapsed * 185) % peakTile) + peakTile) % peakTile;
        ctx.fillStyle = palette.meadowStreak;
        for (let rep = -1; rep <= 1; rep++) {
          for (let i = 0; i < sceneData.streaks.length; i++) {
            const st = sceneData.streaks[i];
            const sx = st.x - streakOffset + rep * peakTile;
            if (sx + st.w < -20 || sx > W + 20) continue;
            ctx.beginPath();
            ctx.ellipse(sx, st.yPct * H, st.w * 0.5, st.h, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 7. Foreground passing evergreen trees with horizontal motion-blur trail
        const nearTile = 3200;
        const nearOffset = (((elapsed * 470) % nearTile) + nearTile) % nearTile;
        const blurStretch = Math.min(26, effectiveSpeed * 12);
        for (let rep = -1; rep <= 1; rep++) {
          for (let i = 0; i < sceneData.nearTrees.length; i++) {
            const tr = sceneData.nearTrees[i];
            const tx = tr.x - nearOffset + rep * nearTile;
            if (tx < -120 || tx > W + 120) continue;
            const baseY = H * 0.86;
            const treeH = tr.height * (H / 740);
            const treeW = tr.width * (H / 740);

            if (blurStretch > 2) {
              ctx.globalAlpha = 0.16;
              drawPineTree(
                ctx,
                tx + blurStretch * 1.35,
                baseY,
                treeW * 1.15,
                treeH,
                tr.tiers,
                palette.pineNear
              );
              ctx.globalAlpha = 0.28;
              drawPineTree(
                ctx,
                tx + blurStretch * 0.65,
                baseY,
                treeW * 1.08,
                treeH,
                tr.tiers,
                palette.pineNear
              );
              ctx.globalAlpha = 0.88;
            }
            drawPineTree(ctx, tx, baseY, treeW, treeH, tr.tiers, palette.pineNear);
            ctx.globalAlpha = 1;
          }
        }

        // 8. Subtle glass condensation droplets near upper-center window
        for (let i = 0; i < sceneData.droplets.length; i++) {
          const drop = sceneData.droplets[i];
          ctx.fillStyle = `rgba(255, 255, 255, ${(drop.alpha * palette.dropletAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(drop.xPct * W, drop.yPct * H, drop.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        if (!shouldReduceMotion && safeSpeed > 0) {
          rafId = requestAnimationFrame(renderFrame);
        }
      };

      rafId = requestAnimationFrame(renderFrame);
      return () => cancelAnimationFrame(rafId);
    }, [bounds.width, bounds.height, palette, safeSpeed, sceneData, shouldReduceMotion, videoSrc]);

    const geom = useMemo(() => {
      const W = bounds.width;
      const H = bounds.height;
      const isWide = W >= 640;

      if (!isWide) {
        const cw = Math.max(240, W - 28);
        const cx = (W - cw) / 2;
        const cy = 16;
        const ch = H * 0.79;
        const cr = 34;
        const railY = cy + ch + 14;
        return {
          isWide,
          W,
          H,
          center: { x: cx, y: cy, w: cw, h: ch, r: cr },
          left: null,
          right: null,
          railY,
          railH: 18,
        };
      }

      const cw = W * 0.635;
      const cx = (W - cw) / 2;
      const cy = H * 0.03;
      const ch = H * 0.76;
      const cr = Math.min(cw, ch) * 0.11;
      const pillarW = Math.max(36, W * 0.052);
      const sideY = H * 0.072;
      const sideH = H * 0.715;
      const sideR = cr * 0.82;

      const lx = -W * 0.08;
      const lw = Math.max(40, cx - pillarW - lx);
      const rx = cx + cw + pillarW;
      const rw = Math.max(40, W * 1.08 - rx);
      const railY = cy + ch + Math.max(14, H * 0.024);

      return {
        isWide,
        W,
        H,
        center: { x: cx, y: cy, w: cw, h: ch, r: cr },
        left: { x: lx, y: sideY, w: lw, h: sideH, r: sideR },
        right: { x: rx, y: sideY, w: rw, h: sideH, r: sideR },
        railY,
        railH: Math.max(18, H * 0.028),
      };
    }, [bounds.width, bounds.height]);

    const rivetPositions = useMemo(() => {
      const count = geom.isWide ? 14 : 6;
      const list: number[] = [];
      for (let i = 0; i < count; i++) {
        list.push(((i + 0.5) / count) * geom.W);
      }
      return list;
    }, [geom.W, geom.isWide]);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmed = email.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
      if (!valid) {
        setStatus("error");
        setErrorMessage("Please enter a valid email address.");
        return;
      }
      setStatus("success");
      setErrorMessage("");
      onSubscribe?.(trimmed);
    };

    const headlineLines = headline.split("\n");
    const subheadlineLines = subheadline.split("\n");
    const isLightInk = palette.headlineInk === "light";
    const swayActive = cabinSway && !shouldReduceMotion && safeSpeed > 0;

    return (
      <section
        ref={setMergedRef}
        aria-label={`${brandName} hero section`}
        className={cn(
          "relative w-full min-h-[600px] sm:min-h-[680px] lg:min-h-[740px] overflow-hidden select-none bg-[#0b2328] dark:bg-[#07171b] text-zinc-900 dark:text-zinc-100 font-sans",
          className
        )}
        {...rest}
      >
        {/* Background Scenic Landscape (Procedural 60fps Canvas or Custom Video) */}
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          {videoSrc ? (
            <video
              src={videoSrc}
              poster={videoPoster}
              autoPlay={!shouldReduceMotion}
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          ) : (
            <canvas ref={canvasRef} className="block h-full w-full" />
          )}

          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(122deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 28%, rgba(255,255,255,0) 48%, rgba(255,255,255,0.07) 66%, rgba(255,255,255,0) 85%)",
            }}
          />
        </div>

        {/* Vintage Train Cabin Interior Frame (Responsive SVG with Transparent Window Cutouts) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          animate={
            swayActive
              ? {
                  y: [0, -1.2, 0.7, -0.6, 0],
                  rotate: [0, 0.06, -0.05, 0.03, 0],
                }
              : { y: 0, rotate: 0 }
          }
          transition={
            swayActive
              ? {
                  duration: Math.max(1.8, 3.4 / Math.max(0.4, safeSpeed)),
                  repeat: Infinity,
                  ease: "easeInOut",
                }
              : { duration: 0.25 }
          }
        >
          <svg
            width={geom.W}
            height={geom.H}
            viewBox={`0 0 ${geom.W} ${geom.H}`}
            className="block h-full w-full"
          >
            <defs>
              <mask id={`cabin-mask-${uid}`}>
                <rect x="0" y="0" width={geom.W} height={geom.H} fill="white" />
                <rect
                  x={geom.center.x}
                  y={geom.center.y}
                  width={geom.center.w}
                  height={geom.center.h}
                  rx={geom.center.r}
                  ry={geom.center.r}
                  fill="black"
                />
                {geom.left && (
                  <rect
                    x={geom.left.x}
                    y={geom.left.y}
                    width={geom.left.w}
                    height={geom.left.h}
                    rx={geom.left.r}
                    ry={geom.left.r}
                    fill="black"
                  />
                )}
                {geom.right && (
                  <rect
                    x={geom.right.x}
                    y={geom.right.y}
                    width={geom.right.w}
                    height={geom.right.h}
                    rx={geom.right.r}
                    ry={geom.right.r}
                    fill="black"
                  />
                )}
              </mask>

              <linearGradient id={`wall-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0a1f24" />
                <stop offset="35%" stopColor="#163034" />
                <stop offset="78%" stopColor="#0c262c" />
                <stop offset="100%" stopColor="#06161b" />
              </linearGradient>

              <linearGradient id={`chrome-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4f5a64" />
                <stop offset="22%" stopColor="#c9d1d9" />
                <stop offset="48%" stopColor="#697580" />
                <stop offset="75%" stopColor="#dce2e8" />
                <stop offset="100%" stopColor="#3c4650" />
              </linearGradient>

              <linearGradient id={`rail-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#403737" />
                <stop offset="24%" stopColor="#d2cbd0" />
                <stop offset="52%" stopColor="#867f84" />
                <stop offset="82%" stopColor="#49454b" />
                <stop offset="100%" stopColor="#1a1f24" />
              </linearGradient>

              <linearGradient id={`seat-left-${uid}`} x1="0" y1="0" x2="1" y2="0.4">
                <stop offset="0%" stopColor="#4b1a16" />
                <stop offset="55%" stopColor="#943c26" />
                <stop offset="86%" stopColor="#c76442" />
                <stop offset="100%" stopColor="#7c2e1f" />
              </linearGradient>

              <linearGradient id={`seat-right-${uid}`} x1="1" y1="0" x2="0" y2="0.4">
                <stop offset="0%" stopColor="#5c201a" />
                <stop offset="55%" stopColor="#a7462d" />
                <stop offset="86%" stopColor="#d16c49" />
                <stop offset="100%" stopColor="#772c1e" />
              </linearGradient>
            </defs>

            <rect
              x="0"
              y="0"
              width={geom.W}
              height={geom.H}
              fill={`url(#wall-grad-${uid})`}
              mask={`url(#cabin-mask-${uid})`}
            />

            {[geom.center, geom.left, geom.right].map((win, idx) =>
              win ? (
                <g key={idx}>
                  <rect
                    x={win.x - 10}
                    y={win.y - 10}
                    width={win.w + 20}
                    height={win.h + 20}
                    rx={win.r + 9}
                    ry={win.r + 9}
                    fill="none"
                    stroke="#091317"
                    strokeWidth="6"
                  />
                  <rect
                    x={win.x - 5}
                    y={win.y - 5}
                    width={win.w + 10}
                    height={win.h + 10}
                    rx={win.r + 4}
                    ry={win.r + 4}
                    fill="none"
                    stroke={`url(#chrome-grad-${uid})`}
                    strokeWidth="9"
                  />
                  <rect
                    x={win.x}
                    y={win.y}
                    width={win.w}
                    height={win.h}
                    rx={win.r}
                    ry={win.r}
                    fill="none"
                    stroke="#111920"
                    strokeWidth="4.5"
                  />
                  <rect
                    x={win.x + 2.5}
                    y={win.y + 2.5}
                    width={Math.max(0, win.w - 5)}
                    height={Math.max(0, win.h - 5)}
                    rx={Math.max(0, win.r - 2)}
                    ry={Math.max(0, win.r - 2)}
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1.2"
                  />
                </g>
              ) : null
            )}

            <rect
              x="0"
              y={geom.railY}
              width={geom.W}
              height={geom.railH}
              fill={`url(#rail-grad-${uid})`}
            />
            <line
              x1="0"
              y1={geom.railY + 1}
              x2={geom.W}
              y2={geom.railY + 1}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1"
            />
            {rivetPositions.map((rx, idx) => (
              <g key={idx}>
                <circle
                  cx={rx}
                  cy={geom.railY + geom.railH * 0.52}
                  r="2.4"
                  fill="#2a2d33"
                />
                <circle
                  cx={rx - 0.6}
                  cy={geom.railY + geom.railH * 0.48}
                  r="1"
                  fill="rgba(255,255,255,0.45)"
                />
              </g>
            ))}

            {geom.isWide && (
              <>
                <path
                  d={`M -10 ${geom.H + 10} L -10 ${geom.H * 0.6} Q ${geom.W * 0.015} ${geom.H * 0.59} ${geom.W * 0.032} ${geom.H * 0.66} L ${geom.W * 0.072} ${geom.H + 10} Z`}
                  fill={`url(#seat-left-${uid})`}
                />
                <path
                  d={`M ${geom.W + 10} ${geom.H + 10} L ${geom.W + 10} ${geom.H * 0.55} Q ${geom.W * 0.985} ${geom.H * 0.545} ${geom.W * 0.962} ${geom.H * 0.62} L ${geom.W * 0.918} ${geom.H + 10} Z`}
                  fill={`url(#seat-right-${uid})`}
                />
              </>
            )}
          </svg>
        </motion.div>

        {/* Foreground Interactive UI Layer */}
        <div className="relative z-10 flex h-full min-h-[600px] sm:min-h-[680px] lg:min-h-[740px] flex-col">
          {/* Top Navigation Bar */}
          <header className="flex w-full items-center justify-between px-5 pt-6 sm:px-9 sm:pt-7 lg:px-14">
            {/* Brand Logo */}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavClick?.({ label: brandName, href: "#top" });
              }}
              className="group inline-flex items-center gap-2.5 rounded-full py-1 pr-2 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <svg
                width="26"
                height="20"
                viewBox="0 0 28 20"
                fill="none"
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:scale-105"
              >
                <path
                  d="M7.5 17.5H20.8C23.9 17.5 26.5 15.1 26.5 12.1C26.5 9.3 24.3 7.0 21.5 6.8C20.5 3.6 17.5 1.3 14.0 1.3C10.0 1.3 6.7 4.3 6.2 8.2C3.5 8.6 1.5 10.9 1.5 13.6C1.5 15.8 4.1 17.5 7.5 17.5Z"
                  fill="currentColor"
                />
              </svg>
              <span className="text-[15px] font-medium tracking-[-0.02em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
                {brandName}
              </span>
            </a>

            {/* Center Glassmorphic Navigation Pill (Desktop) */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-1 rounded-full border border-white/40 bg-white/15 px-3 py-1.5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.45)]"
            >
              {navItems.map((item) => {
                const isActive = activeNav === item.label;
                return (
                  <a
                    key={item.label}
                    href={item.href ?? "#"}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveNav(item.label);
                      onNavClick?.(item);
                    }}
                    className={cn(
                      "rounded-full px-3.5 py-1 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
                      isActive
                        ? "bg-white/20 text-white"
                        : "text-white/92 hover:bg-white/12 hover:text-white"
                    )}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            {/* Right CTA Button + Mobile Menu Trigger */}
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                onClick={onCtaClick}
                className="rounded-full border border-white/85 bg-gradient-to-b from-white to-zinc-100 dark:from-zinc-50 dark:to-zinc-200 px-4 py-1.5 text-[12.5px] font-medium text-zinc-900 shadow-[0_3px_14px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,1)] transition-shadow duration-150 hover:shadow-[0_5px_18px_rgba(0,0,0,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {ctaLabel}
              </motion.button>

              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-white/15 text-white backdrop-blur-md md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {/* Mobile Navigation Dropdown */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.nav
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                aria-label="Mobile navigation"
                className="mx-6 mt-3 flex flex-col gap-1 rounded-2xl border border-white/35 bg-zinc-900/75 p-2.5 backdrop-blur-xl md:hidden"
              >
                {navItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href ?? "#"}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveNav(item.label);
                      setMobileMenuOpen(false);
                      onNavClick?.(item);
                    }}
                    className="rounded-xl px-3.5 py-2 text-sm font-medium text-white/90 transition-colors duration-150 hover:bg-white/15 hover:text-white"
                  >
                    {item.label}
                  </a>
                ))}
              </motion.nav>
            )}
          </AnimatePresence>

          {/* Center Window Hero Content */}
          <div className="mx-auto flex w-full max-w-[660px] flex-1 flex-col items-center justify-center px-8 pb-24 pt-6 text-center sm:px-12 sm:pb-28">
            {/* Social Proof Pill Badge */}
            {badgeText && (
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mb-4 inline-flex items-center rounded-full border border-white/30 bg-zinc-900/35 px-3.5 py-1 text-[11.5px] font-medium tracking-[0.01em] tabular-nums text-white/95 backdrop-blur-md shadow-[0_2px_10px_rgba(15,23,42,0.14)]"
              >
                {badgeText}
              </motion.div>
            )}

            {/* Display Headline */}
            <motion.h1
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "text-[34px] font-medium leading-[1.08] tracking-[-0.035em] sm:text-[46px] lg:text-[56px]",
                isLightInk
                  ? "bg-gradient-to-b from-white via-zinc-100 to-zinc-300 bg-clip-text text-transparent drop-shadow-[0_2px_16px_rgba(0,0,0,0.35)]"
                  : "bg-gradient-to-r from-zinc-950 via-zinc-800 to-zinc-600 bg-clip-text text-transparent"
              )}
            >
              {headlineLines.map((line, i) => (
                <React.Fragment key={i}>
                  {line}
                  {i < headlineLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "mt-4 max-w-[530px] text-[13.5px] leading-[1.55] sm:text-[15px]",
                isLightInk
                  ? "text-zinc-200/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]"
                  : "text-zinc-800/90"
              )}
            >
              {subheadlineLines.map((line, i) => (
                <React.Fragment key={i}>
                  {line}
                  {i < subheadlineLines.length - 1 && <br className="hidden sm:inline" />}
                  {i < subheadlineLines.length - 1 && <span className="sm:hidden"> </span>}
                </React.Fragment>
              ))}
            </motion.p>

            {/* Glassmorphic Waitlist Capture Pill */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 w-full max-w-[500px] sm:mt-10"
            >
              <AnimatePresence mode="wait">
                {status === "success" ? (
                  <motion.div
                    key="success"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.22 }}
                    role="status"
                    aria-live="polite"
                    className="flex items-center justify-between gap-3 rounded-full border border-white/50 bg-zinc-900/45 py-2 pl-5 pr-2.5 text-white backdrop-blur-md shadow-[0_8px_30px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.35)]"
                  >
                    <div className="flex items-center gap-2.5 text-left text-[13.5px] font-medium">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/25 text-emerald-200 ring-1 ring-emerald-300/40">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">
                        You&apos;re on the waitlist ({email.trim()})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStatus("idle");
                        setEmail("");
                      }}
                      className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/90 transition-colors duration-150 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      Add another
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    onSubmit={handleSubmit}
                    noValidate
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
                    className={cn(
                      "flex items-center gap-2 rounded-full border p-1.5 pl-5 backdrop-blur-md transition-colors duration-200",
                      status === "error"
                        ? "border-rose-300/80 bg-zinc-900/45 shadow-[0_8px_28px_rgba(15,23,42,0.22)]"
                        : "border-white/50 bg-zinc-900/28 shadow-[0_8px_32px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.4)] focus-within:border-white/80 focus-within:bg-zinc-900/38"
                    )}
                  >
                    <label htmlFor={`waitlist-email-${uid}`} className="sr-only">
                      Email address
                    </label>
                    <input
                      id={`waitlist-email-${uid}`}
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (status === "error") {
                          setStatus("idle");
                          setErrorMessage("");
                        }
                      }}
                      placeholder={emailPlaceholder}
                      autoComplete="email"
                      aria-invalid={status === "error"}
                      aria-describedby={
                        status === "error" ? `waitlist-error-${uid}` : undefined
                      }
                      className="min-w-0 flex-1 bg-transparent text-[13.5px] text-white placeholder:text-white/85 focus:outline-none"
                    />
                    <motion.button
                      type="submit"
                      whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                      className="shrink-0 rounded-full border border-white/90 bg-gradient-to-b from-white to-zinc-100 dark:from-zinc-50 dark:to-zinc-200 px-4 py-2 text-[12.5px] font-medium text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,1)] transition-shadow duration-150 hover:shadow-[0_4px_14px_rgba(0,0,0,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      {submitLabel}
                    </motion.button>
                  </motion.form>
                )}
              </AnimatePresence>

              {status === "error" && errorMessage && (
                <p
                  id={`waitlist-error-${uid}`}
                  role="alert"
                  className="mt-2 text-center text-xs font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]"
                >
                  {errorMessage}
                </p>
              )}
            </motion.div>
          </div>
        </div>
      </section>
    );
  }
);

TrainWindowHero.displayName = "TrainWindowHero";

export { TrainWindowHero as component, TrainWindowHero as Component };
export default TrainWindowHero;