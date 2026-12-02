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
  /** Scenic time-of-day atmosphere (tints video or drives the fallback WebGL alpine shader) */
  atmosphere?: TrainAtmosphere;
  /** Train parallax / video playback speed multiplier (0 = paused, 1 = normal, 2 = express) */
  speed?: number;
  /** Subtle organic rail-rhythm sway on the cabin frame */
  cabinSway?: boolean;
  /** Show the responsive SVG vintage train cabin overlay (set false if videoSrc already includes a train window) */
  showCabinFrame?: boolean;
  /** Direct MP4/WebM video URL for the scenic backdrop (falls back to WebGL alpine shader if empty or failed) */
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

export const DEFAULT_SCENIC_VIDEO_URL =
  "https://assets.mixkit.co/videos/preview/mixkit-matterhorn-mountain-landscape-4281-large.mp4";

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: "How it works?", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Products", href: "#products" },
  { label: "Blog", href: "#blog" },
];

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform float u_mode;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

const mat2 ROT = mat2(0.80, 0.60, -0.60, 0.80);

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = ROT * p * 2.02 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float ridged(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  float w = 1.0;
  for (int i = 0; i < 5; i++) {
    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
    n = n * n * w;
    w = clamp(n * 1.85, 0.0, 1.0);
    v += n * a;
    p = ROT * p * 2.06 + vec2(5.2, 1.3);
    a *= 0.48;
  }
  return v;
}

vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  float horizon = 0.375;

  float isGold = smoothstep(0.5, 1.0, u_mode) * (1.0 - smoothstep(1.2, 1.8, u_mode));
  float isDusk = smoothstep(1.3, 1.9, u_mode);

  vec3 skyH = mix(mix(vec3(0.84, 0.91, 0.94), vec3(0.95, 0.82, 0.66), isGold), vec3(0.36, 0.45, 0.58), isDusk);
  vec3 skyM = mix(mix(vec3(0.42, 0.66, 0.86), vec3(0.78, 0.55, 0.54), isGold), vec3(0.15, 0.25, 0.42), isDusk);
  vec3 skyZ = mix(mix(vec3(0.16, 0.44, 0.77), vec3(0.24, 0.33, 0.52), isGold), vec3(0.06, 0.11, 0.23), isDusk);

  float skyT = clamp((uv.y - horizon) / (1.0 - horizon), 0.0, 1.0);
  vec3 col = mix(skyH, skyM, pow(skyT, 0.52));
  col = mix(col, skyZ, smoothstep(0.28, 1.0, skyT));

  if (uv.y > horizon - 0.02) {
    float cz = 1.0 / max(0.14, uv.y - horizon + 0.14);
    vec2 cuv = vec2((uv.x - 0.5) * aspect * cz * 0.95 + u_time * 0.055, cz * 1.15);
    float warp = fbm(cuv * 0.55 + vec2(3.1, 1.7));
    float d = fbm(cuv + (warp - 0.5) * vec2(1.4, 0.9));
    float cMask = smoothstep(0.45, 0.63, d);
    float dSun = fbm(cuv + vec2(-0.14, 0.16) + (warp - 0.5) * vec2(1.4, 0.9));
    float light = clamp((d - dSun) * 5.0 + 0.65, 0.0, 1.0);

    vec3 cShadow = mix(mix(vec3(0.75, 0.83, 0.91), vec3(0.84, 0.60, 0.54), isGold), vec3(0.18, 0.26, 0.38), isDusk);
    vec3 cLit    = mix(mix(vec3(1.0, 1.0, 0.995), vec3(1.0, 0.92, 0.80), isGold), vec3(0.58, 0.68, 0.80), isDusk);
    vec3 cloudCol = mix(cShadow, cLit, light);

    float hFade = smoothstep(0.0, 0.16, skyT);
    col = mix(col, cloudCol, cMask * hFade * (0.94 - isDusk * 0.25));
  }

  float mx = (uv.x - 0.5) * aspect * 1.35 + u_time * 0.024;
  float mBase = ridged(vec2(mx * 1.15, 2.3));
  float mDetail = noise(vec2(mx * 6.5, 0.9)) * 0.12;
  float env = 0.38 + 0.62 * (0.5 + 0.5 * cos(mx * 1.55 - 0.35));
  float mH = horizon + 0.018 + (mBase + mDetail) * (0.088 + 0.085 * env);

  if (uv.y < mH && uv.y >= horizon - 0.01) {
    float relH = clamp((uv.y - horizon) / max(0.01, mH - horizon), 0.0, 1.0);
    vec2 flankUV = vec2(mx * 5.5 + (uv.y - horizon) * 14.0, (uv.y - horizon) * 26.0 - mx * 3.0);
    float ridge2D = fbm(flankUV);
    float ridge2DSun = fbm(flankUV + vec2(-0.22, 0.18));
    float facetLight = clamp((ridge2D - ridge2DSun) * 4.6 + 0.52 + (relH - 0.3) * 0.24, 0.0, 1.0);

    float snowMask = smoothstep(0.30, 0.64, relH + (ridge2D - 0.48) * 0.52);

    vec3 rSh = mix(mix(vec3(0.24, 0.38, 0.54), vec3(0.35, 0.32, 0.44), isGold), vec3(0.11, 0.17, 0.28), isDusk);
    vec3 rLt = mix(mix(vec3(0.46, 0.60, 0.73), vec3(0.62, 0.52, 0.56), isGold), vec3(0.24, 0.34, 0.48), isDusk);
    vec3 sSh = mix(mix(vec3(0.66, 0.78, 0.89), vec3(0.84, 0.74, 0.72), isGold), vec3(0.36, 0.46, 0.60), isDusk);
    vec3 sLt = mix(mix(vec3(0.97, 0.99, 1.00), vec3(1.00, 0.91, 0.80), isGold), vec3(0.68, 0.78, 0.90), isDusk);

    vec3 rockCol = mix(rSh, rLt, facetLight);
    vec3 snowCol = mix(sSh, sLt, clamp(facetLight + 0.14, 0.0, 1.0));
    vec3 mCol = mix(rockCol, snowCol, snowMask);

    float haze = smoothstep(0.52, 0.0, relH) * 0.42;
    mCol = mix(mCol, skyH * 0.92, haze);
    col = mix(col, mCol, smoothstep(mH, mH - 0.003, uv.y));
  }

  float tx = (uv.x - 0.5) * aspect * 4.5 + u_time * 0.11;
  float tClust = smoothstep(0.30, 0.66, noise(vec2(tx * 0.55, 4.1)));
  float tJag = noise(vec2(tx * 28.0, 1.0)) * 0.5 + noise(vec2(tx * 62.0, 3.0)) * 0.5;
  float tH = horizon + tClust * (0.012 + tJag * 0.022);
  if (uv.y < tH && uv.y >= horizon - 0.004) {
    vec3 tDark = mix(mix(vec3(0.11, 0.22, 0.16), vec3(0.16, 0.19, 0.14), isGold), vec3(0.05, 0.10, 0.11), isDusk);
    vec3 tLit  = mix(mix(vec3(0.20, 0.32, 0.23), vec3(0.28, 0.29, 0.19), isGold), vec3(0.10, 0.17, 0.18), isDusk);
    col = mix(col, mix(tDark, tLit, tJag), smoothstep(tH, tH - 0.002, uv.y));
  }

  if (uv.y < horizon) {
    float dy = max(0.008, horizon - uv.y);
    float gz = 0.20 / dy;
    vec2 guv = vec2((uv.x - 0.5) * aspect * gz + u_time * 0.58, gz * 0.85);

    float macro = fbm(guv * 0.42);
    float detail = fbm(vec2(guv.x * 2.8, guv.y * 5.2));
    float blades = noise(vec2(guv.x * 16.0, guv.y * 28.0));

    vec3 gDeep = mix(mix(vec3(0.26, 0.37, 0.24), vec3(0.26, 0.28, 0.18), isGold), vec3(0.08, 0.14, 0.13), isDusk);
    vec3 gMid  = mix(mix(vec3(0.46, 0.55, 0.32), vec3(0.49, 0.46, 0.25), isGold), vec3(0.14, 0.22, 0.20), isDusk);
    vec3 gSun  = mix(mix(vec3(0.64, 0.70, 0.40), vec3(0.74, 0.62, 0.32), isGold), vec3(0.21, 0.31, 0.28), isDusk);

    vec3 gCol = mix(gDeep, gMid, smoothstep(0.25, 0.72, macro));
    gCol = mix(gCol, gSun, smoothstep(0.45, 0.85, detail * 0.7 + macro * 0.4));
    gCol *= 0.88 + 0.24 * blades;

    float distHaze = exp(-dy * 18.0) * 0.46;
    vec3 gHaze = mix(mix(vec3(0.66, 0.74, 0.58), vec3(0.78, 0.68, 0.50), isGold), vec3(0.22, 0.30, 0.34), isDusk);
    gCol = mix(gCol, gHaze, distHaze);
    gCol *= mix(0.74, 1.0, smoothstep(0.12, 0.32, uv.y));
    col = gCol;
  }

  col = aces(col * 1.04);
  col = pow(col, vec3(0.95));

  gl_FragColor = vec4(col, 1.0);
}
`;

export const TrainWindowHero = React.forwardRef<HTMLElement, TrainWindowHeroProps>(
  function TrainWindowHero(
    {
      brandName = "Wayline",
      navItems = DEFAULT_NAV_ITEMS,
      ctaLabel = "Get Started",
      badgeText = "12K+ already on board",
      headline = "Find Calm in a Restless\nDigital World",
      subheadline = "Step away from endless feeds, alerts, and daily interruptions.\nReclaim your attention and build work that truly matters.",
      emailPlaceholder = "Enter your email",
      submitLabel = "Join Waitlist",
      atmosphere = "daylight",
      speed = 1,
      cabinSway = true,
      showCabinFrame = true,
      videoSrc = DEFAULT_SCENIC_VIDEO_URL,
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
    const videoRef = useRef<HTMLVideoElement | null>(null);

    const [bounds, setBounds] = useState({ width: 1200, height: 760 });
    const [videoFailed, setVideoFailed] = useState(false);
    const [email, setEmail] = useState("");
    const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const [activeNav, setActiveNav] = useState<string>("");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const trimmedVideoSrc = (videoSrc ?? "").trim();
    const useVideo = Boolean(trimmedVideoSrc) && !videoFailed;
    const safeSpeed = Number.isFinite(speed) ? Math.max(0, Math.min(3, speed)) : 1;
    const modeValue =
      atmosphere === "dusk" ? 2.0 : atmosphere === "golden-hour" ? 1.0 : 0.0;
    const isLightInk = atmosphere === "dusk";

    // Reset videoFailed when videoSrc changes
    useEffect(() => {
      setVideoFailed(false);
    }, [trimmedVideoSrc]);

    // Sync video playbackRate and pause/play state with speed & reduced motion
    useEffect(() => {
      const vid = videoRef.current;
      if (!vid || !useVideo) return;
      if (shouldReduceMotion || safeSpeed === 0) {
        vid.pause();
      } else {
        vid.playbackRate = Math.max(0.25, Math.min(3, safeSpeed));
        const p = vid.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            // Autoplay might be deferred until user interaction
          });
        }
      }
    }, [safeSpeed, shouldReduceMotion, useVideo, trimmedVideoSrc]);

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

    // Fallback WebGL GLSL alpine shader when no videoSrc is set or video fails to load
    useEffect(() => {
      if (useVideo) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const gl = canvas.getContext("webgl", {
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
      if (!gl) return;

      const compileShader = (type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vShader = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
      const fShader = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vShader || !fShader) return;

      const program = gl.createProgram();
      if (!program) return;
      gl.attachShader(program, vShader);
      gl.attachShader(program, fShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );

      const posLoc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const resLoc = gl.getUniformLocation(program, "u_res");
      const timeLoc = gl.getUniformLocation(program, "u_time");
      const modeLoc = gl.getUniformLocation(program, "u_mode");

      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const cw = Math.max(1, Math.floor(bounds.width * dpr));
      const ch = Math.max(1, Math.floor(bounds.height * dpr));
      canvas.width = cw;
      canvas.height = ch;
      gl.viewport(0, 0, cw, ch);

      let rafId = 0;
      let lastTime = performance.now();
      let elapsed = 2.4;

      const draw = (now: number) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const effectiveSpeed = shouldReduceMotion ? 0 : safeSpeed;
        elapsed += dt * effectiveSpeed;

        gl.uniform2f(resLoc, cw, ch);
        gl.uniform1f(timeLoc, elapsed);
        gl.uniform1f(modeLoc, modeValue);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        if (!shouldReduceMotion && safeSpeed > 0) {
          rafId = requestAnimationFrame(draw);
        }
      };

      rafId = requestAnimationFrame(draw);

      return () => {
        cancelAnimationFrame(rafId);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vShader);
        gl.deleteShader(fShader);
      };
    }, [bounds.width, bounds.height, modeValue, safeSpeed, shouldReduceMotion, useVideo]);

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
      const cy = H * 0.025;
      const ch = H * 0.765;
      const cr = Math.min(cw, ch) * 0.115;
      const pillarW = Math.max(40, W * 0.054);
      const sideY = H * 0.07;
      const sideH = H * 0.72;
      const sideR = cr * 0.84;

      const lx = -W * 0.08;
      const lw = Math.max(40, cx - pillarW - lx);
      const rx = cx + cw + pillarW;
      const rw = Math.max(40, W * 1.08 - rx);
      const railY = cy + ch + Math.max(14, H * 0.022);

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
    const swayActive = showCabinFrame && cabinSway && !shouldReduceMotion && safeSpeed > 0;

    const videoFilterStyle =
      atmosphere === "golden-hour"
        ? "sepia(0.28) saturate(1.22) brightness(1.02) contrast(1.04)"
        : atmosphere === "dusk"
        ? "brightness(0.58) contrast(1.12) saturate(0.85) hue-rotate(12deg)"
        : "brightness(1.05) contrast(1.02)";

    return (
      <section
        ref={setMergedRef}
        aria-label={`${brandName} hero section`}
        className={cn(
          "relative w-full min-h-[620px] sm:min-h-[700px] lg:min-h-[760px] overflow-hidden select-none bg-[#071b20] dark:bg-[#051418] text-zinc-900 dark:text-zinc-100 font-sans",
          className
        )}
        {...rest}
      >
        {/* Background Scenic Video (with Seamless WebGL Alpine Fallback) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            background:
              atmosphere === "dusk"
                ? "linear-gradient(180deg, #0f1c38 0%, #3d5274 62%, #182825 100%)"
                : atmosphere === "golden-hour"
                ? "linear-gradient(180deg, #3e5380 0%, #e7aa7d 62%, #6d6938 100%)"
                : "linear-gradient(180deg, #3477bf 0%, #c6dce6 62%, #6f864f 100%)",
          }}
          aria-hidden="true"
        >
          {useVideo ? (
            <video
              ref={videoRef}
              key={trimmedVideoSrc}
              src={trimmedVideoSrc}
              poster={videoPoster}
              autoPlay={!shouldReduceMotion && safeSpeed > 0}
              loop
              muted
              playsInline
              onError={() => setVideoFailed(true)}
              style={{ filter: videoFilterStyle }}
              className="h-full w-full object-cover"
            />
          ) : (
            <canvas ref={canvasRef} className="block h-full w-full" />
          )}

          {/* Soft atmospheric sky-lift scrim so dark typography stays crisp over any video */}
          {useVideo && !isLightInk && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 68% 48% at 50% 34%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.12) 55%, rgba(255,255,255,0) 100%)",
              }}
            />
          )}

          {/* Subtle glass specular reflection sheen */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(122deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 28%, rgba(255,255,255,0) 48%, rgba(255,255,255,0.06) 66%, rgba(255,255,255,0) 85%)",
            }}
          />
        </div>

        {/* Optional Vintage Train Cabin Interior Frame */}
        {showCabinFrame && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            animate={
              swayActive
                ? {
                    y: [0, -1.1, 0.6, -0.5, 0],
                    rotate: [0, 0.05, -0.04, 0.02, 0],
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
                  <stop offset="0%" stopColor="#07191e" />
                  <stop offset="28%" stopColor="#142d31" />
                  <stop offset="68%" stopColor="#183235" />
                  <stop offset="82%" stopColor="#0a2429" />
                  <stop offset="100%" stopColor="#04151a" />
                </linearGradient>

                <radialGradient id={`wall-glow-${uid}`} cx="0.5" cy="0.88" r="0.6">
                  <stop offset="0%" stopColor="#1f4c52" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#04151a" stopOpacity="0" />
                </radialGradient>

                <linearGradient id={`chrome-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3c464f" />
                  <stop offset="20%" stopColor="#d5dce3" />
                  <stop offset="44%" stopColor="#6b7682" />
                  <stop offset="68%" stopColor="#e4e8ec" />
                  <stop offset="86%" stopColor="#535d68" />
                  <stop offset="100%" stopColor="#2c353e" />
                </linearGradient>

                <linearGradient id={`rail-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b2f2c" />
                  <stop offset="22%" stopColor="#d8cfd0" />
                  <stop offset="48%" stopColor="#9b8a85" />
                  <stop offset="78%" stopColor="#524645" />
                  <stop offset="100%" stopColor="#171e22" />
                </linearGradient>

                <linearGradient id={`seat-left-${uid}`} x1="0" y1="0" x2="1" y2="0.3">
                  <stop offset="0%" stopColor="#3e1514" />
                  <stop offset="55%" stopColor="#8b3722" />
                  <stop offset="88%" stopColor="#cc6742" />
                  <stop offset="100%" stopColor="#6b2619" />
                </linearGradient>

                <linearGradient id={`seat-right-${uid}`} x1="1" y1="0" x2="0" y2="0.3">
                  <stop offset="0%" stopColor="#4e1b18" />
                  <stop offset="55%" stopColor="#a2432a" />
                  <stop offset="88%" stopColor="#d9714b" />
                  <stop offset="100%" stopColor="#70281b" />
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
              <rect
                x="0"
                y="0"
                width={geom.W}
                height={geom.H}
                fill={`url(#wall-glow-${uid})`}
                mask={`url(#cabin-mask-${uid})`}
              />

              {[geom.center, geom.left, geom.right].map((win, idx) =>
                win ? (
                  <g key={idx}>
                    <rect
                      x={win.x - 11}
                      y={win.y - 11}
                      width={win.w + 22}
                      height={win.h + 22}
                      rx={win.r + 10}
                      ry={win.r + 10}
                      fill="none"
                      stroke="#081317"
                      strokeWidth="7"
                    />
                    <rect
                      x={win.x - 5.5}
                      y={win.y - 5.5}
                      width={win.w + 11}
                      height={win.h + 11}
                      rx={win.r + 5}
                      ry={win.r + 5}
                      fill="none"
                      stroke={`url(#chrome-grad-${uid})`}
                      strokeWidth="10"
                    />
                    <rect
                      x={win.x}
                      y={win.y}
                      width={win.w}
                      height={win.h}
                      rx={win.r}
                      ry={win.r}
                      fill="none"
                      stroke="#11191e"
                      strokeWidth="5.5"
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
              <rect
                x="0"
                y={geom.railY + geom.railH}
                width={geom.W}
                height="9"
                fill="rgba(0,0,0,0.36)"
              />
              {rivetPositions.map((rx, idx) => (
                <g key={idx}>
                  <circle
                    cx={rx}
                    cy={geom.railY + geom.railH * 0.52}
                    r="2.4"
                    fill="#262428"
                  />
                  <circle
                    cx={rx - 0.6}
                    cy={geom.railY + geom.railH * 0.48}
                    r="0.9"
                    fill="rgba(255,255,255,0.45)"
                  />
                </g>
              ))}

              {geom.isWide && (
                <>
                  <path
                    d={`M -10 ${geom.H + 10} L -10 ${geom.H * 0.61} Q ${geom.W * 0.01} ${geom.H * 0.6} ${geom.W * 0.025} ${geom.H * 0.67} L ${geom.W * 0.056} ${geom.H + 10} Z`}
                    fill={`url(#seat-left-${uid})`}
                  />
                  <path
                    d={`M ${geom.W + 10} ${geom.H + 10} L ${geom.W + 10} ${geom.H * 0.56} Q ${geom.W * 0.99} ${geom.H * 0.555} ${geom.W * 0.972} ${geom.H * 0.63} L ${geom.W * 0.935} ${geom.H + 10} Z`}
                    fill={`url(#seat-right-${uid})`}
                  />
                </>
              )}
            </svg>
          </motion.div>
        )}

        {/* Foreground Interactive UI Layer */}
        <div className="relative z-10 flex h-full min-h-[620px] sm:min-h-[700px] lg:min-h-[760px] flex-col">
          {/* Top Navigation Bar */}
          <header className="flex w-full items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8 lg:px-14">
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
              <span className="text-[15.5px] font-medium tracking-[-0.02em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
                {brandName}
              </span>
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-2 rounded-full border border-white/40 bg-white/15 px-4 py-1.5 backdrop-blur-md shadow-[0_6px_24px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.48)]"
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
                        ? "bg-white/22 text-white"
                        : "text-white/95 hover:bg-white/12 hover:text-white"
                    )}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                onClick={onCtaClick}
                className="rounded-full border border-white/90 bg-gradient-to-b from-white to-zinc-100 dark:from-zinc-50 dark:to-zinc-200 px-4 py-1.5 text-[12.5px] font-medium text-zinc-900 shadow-[0_3px_14px_rgba(0,0,0,0.24),inset_0_1px_0_rgba(255,255,255,1)] transition-shadow duration-150 hover:shadow-[0_5px_18px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
          <div className="mx-auto flex w-full max-w-[680px] flex-1 flex-col items-center justify-start px-8 pt-16 text-center sm:px-12 sm:pt-24 lg:pt-[104px]">
            {badgeText && (
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mb-3.5 inline-flex items-center rounded-full border border-white/32 bg-zinc-900/38 px-3.5 py-1 text-[11.5px] font-medium tracking-[0.01em] tabular-nums text-white/95 backdrop-blur-md shadow-[0_2px_10px_rgba(15,23,42,0.14)]"
              >
                {badgeText}
              </motion.div>
            )}

            <motion.h1
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "text-[30px] font-medium leading-[1.08] tracking-[-0.035em] sm:text-[42px] lg:text-[52px]",
                isLightInk
                  ? "bg-gradient-to-b from-white via-zinc-100 to-zinc-300 bg-clip-text text-transparent drop-shadow-[0_2px_16px_rgba(0,0,0,0.42)]"
                  : "bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-700 bg-clip-text text-transparent"
              )}
            >
              {headlineLines.map((line, i) => (
                <React.Fragment key={i}>
                  {line}
                  {i < headlineLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </motion.h1>

            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "mt-3.5 max-w-[540px] text-[13.5px] leading-[1.5] sm:text-[15px]",
                isLightInk
                  ? "text-zinc-200/92 drop-shadow-[0_1px_8px_rgba(0,0,0,0.48)]"
                  : "text-zinc-900/85"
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
              className="mt-10 w-full max-w-[500px] sm:mt-14"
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
                    className="flex items-center justify-between gap-3 rounded-full border border-white/52 bg-zinc-900/48 py-2 pl-5 pr-2.5 text-white backdrop-blur-md shadow-[0_10px_32px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.4)]"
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
                        ? "border-rose-300/80 bg-zinc-900/48 shadow-[0_8px_28px_rgba(15,23,42,0.22)]"
                        : "border-white/52 bg-zinc-900/32 shadow-[0_10px_32px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.45)] focus-within:border-white/80 focus-within:bg-zinc-900/42"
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
                      className="min-w-0 flex-1 bg-transparent text-[13.5px] text-white placeholder:text-white/88 focus:outline-none"
                    />
                    <motion.button
                      type="submit"
                      whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                      className="shrink-0 rounded-full border border-white/95 bg-gradient-to-b from-white to-zinc-100 dark:from-zinc-50 dark:to-zinc-200 px-4 py-2 text-[12.5px] font-medium text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,1)] transition-shadow duration-150 hover:shadow-[0_4px_14px_rgba(0,0,0,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
