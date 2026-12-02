"use client";

import React, {
  MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface CanvasRevealEffectProps {
  animationSpeed?: number;
  opacities?: number[];
  colors?: number[][];
  containerClassName?: string;
  dotSize?: number;
  showGradient?: boolean;
}

export const CanvasRevealEffect = ({
  animationSpeed = 0.4,
  opacities = [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.8, 0.8, 0.8, 1],
  colors = [[0, 255, 255]],
  containerClassName,
  dotSize,
  showGradient = true,
}: CanvasRevealEffectProps) => {
  return (
    <div className={cn("h-full relative bg-white w-full", containerClassName)}>
      <div className="h-full w-full">
        <DotMatrix
          colors={colors ?? [[0, 255, 255]]}
          dotSize={dotSize ?? 3}
          opacities={
            opacities ?? [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.8, 0.8, 0.8, 1]
          }
          shader={`
            float animation_speed_factor = ${animationSpeed.toFixed(1)};
            float intro_offset = distance(u_resolution / 2.0 / u_total_size, st2) * 0.01 + (random(st2) * 0.15);
            opacity *= step(intro_offset, u_time * animation_speed_factor);
            opacity *= clamp((1.0 - step(intro_offset + 0.1, u_time * animation_speed_factor)) * 1.25, 1.0, 1.25);
          `}
          center={["x", "y"]}
        />
      </div>
      {showGradient && (
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-[84%]" />
      )}
    </div>
  );
};

interface DotMatrixProps {
  colors?: number[][];
  opacities?: number[];
  totalSize?: number;
  dotSize?: number;
  shader?: string;
  center?: ("x" | "y")[];
}

const DotMatrix: React.FC<DotMatrixProps> = ({
  colors = [[0, 0, 0]],
  opacities = [0.04, 0.04, 0.04, 0.04, 0.04, 0.08, 0.08, 0.08, 0.08, 0.14],
  totalSize = 4,
  dotSize = 2,
  shader = "",
  center = ["x", "y"],
}) => {
  const normalizedColors = useMemo(() => {
    const fallback = colors[0] ?? [0, 0, 0];
    let colorsArray = [fallback, fallback, fallback, fallback, fallback, fallback];
    if (colors.length === 2) {
      colorsArray = [
        colors[0],
        colors[0],
        colors[0],
        colors[1],
        colors[1],
        colors[1],
      ];
    } else if (colors.length >= 3) {
      colorsArray = [
        colors[0],
        colors[0],
        colors[1],
        colors[1],
        colors[2],
        colors[2],
      ];
    }
    const flat = new Float32Array(18);
    colorsArray.forEach((c, i) => {
      flat[i * 3] = c[0] / 255;
      flat[i * 3 + 1] = c[1] / 255;
      flat[i * 3 + 2] = c[2] / 255;
    });
    return flat;
  }, [colors]);

  const normalizedOpacities = useMemo(() => {
    const arr = new Float32Array(10);
    for (let i = 0; i < 10; i++) {
      arr[i] = opacities[i] ?? opacities[opacities.length - 1] ?? 1;
    }
    return arr;
  }, [opacities]);

  const fragmentSource = useMemo(
    () => `#version 300 es
precision mediump float;
in vec2 fragCoord;

uniform float u_time;
uniform float u_opacities[10];
uniform vec3 u_colors[6];
uniform float u_total_size;
uniform float u_dot_size;
uniform vec2 u_resolution;
out vec4 fragColor;

float PHI = 1.61803398874989484820459;
float random(vec2 xy) {
  return fract(tan(distance(xy * PHI, xy) * 0.5) * xy.x);
}
void main() {
  vec2 st = fragCoord.xy;
  ${
    center.includes("x")
      ? "st.x -= abs(floor((mod(u_resolution.x, u_total_size) - u_dot_size) * 0.5));"
      : ""
  }
  ${
    center.includes("y")
      ? "st.y -= abs(floor((mod(u_resolution.y, u_total_size) - u_dot_size) * 0.5));"
      : ""
  }
  float opacity = step(0.0, st.x);
  opacity *= step(0.0, st.y);

  vec2 st2 = vec2(int(st.x / u_total_size), int(st.y / u_total_size));

  float frequency = 5.0;
  float show_offset = random(st2);
  float rand = random(st2 * floor((u_time / frequency) + show_offset + frequency) + 1.0);
  int opacityIdx = clamp(int(rand * 10.0), 0, 9);
  int colorIdx = clamp(int(show_offset * 6.0), 0, 5);
  opacity *= u_opacities[opacityIdx];
  opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
  opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));

  vec3 color = u_colors[colorIdx];

  ${shader}

  fragColor = vec4(color, opacity);
  fragColor.rgb *= fragColor.a;
}`,
    [center, shader]
  );

  return (
    <WebGLDotShader
      fragmentSource={fragmentSource}
      colors={normalizedColors}
      opacities={normalizedOpacities}
      totalSize={totalSize}
      dotSize={dotSize}
      maxFps={60}
    />
  );
};

interface WebGLDotShaderProps {
  fragmentSource: string;
  colors: Float32Array;
  opacities: Float32Array;
  totalSize: number;
  dotSize: number;
  maxFps?: number;
}

const VERTEX_SHADER_SOURCE = `#version 300 es
precision mediump float;
in vec2 a_position;
uniform vec2 u_resolution;
out vec2 fragCoord;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  fragCoord = (a_position + vec2(1.0)) * 0.5 * u_resolution;
  fragCoord.y = u_resolution.y - fragCoord.y;
}`;

const WebGLDotShader: React.FC<WebGLDotShaderProps> = ({
  fragmentSource,
  colors,
  opacities,
  totalSize,
  dotSize,
  maxFps = 60,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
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

    const vertexShader = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLocation);
    gl.vertexAttribPointer(posLocation, 2, gl.FLOAT, false, 0, 0);

    const uTimeLoc = gl.getUniformLocation(program, "u_time");
    const uResolutionLoc = gl.getUniformLocation(program, "u_resolution");
    const uColorsLoc = gl.getUniformLocation(program, "u_colors");
    const uOpacitiesLoc = gl.getUniformLocation(program, "u_opacities");
    const uTotalSizeLoc = gl.getUniformLocation(program, "u_total_size");
    const uDotSizeLoc = gl.getUniformLocation(program, "u_dot_size");

    gl.uniform3fv(uColorsLoc, colors);
    gl.uniform1fv(uOpacitiesLoc, opacities);
    gl.uniform1f(uTotalSizeLoc, totalSize);
    gl.uniform1f(uDotSizeLoc, dotSize);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.clearColor(0, 0, 0, 0);

    const renderFrame = (elapsedSeconds: number) => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTimeLoc, elapsedSeconds);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * 2));
      const height = Math.max(1, Math.round(rect.height * 2));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uResolutionLoc, width, height);
      if (prefersReducedMotion) {
        renderFrame(10.0);
      }
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    let rafId = 0;
    const startTime = performance.now();
    let lastFrameTime = 0;
    const frameInterval = 1 / maxFps;

    if (prefersReducedMotion) {
      renderFrame(10.0);
    } else {
      const animate = (now: number) => {
        const elapsedSeconds = (now - startTime) / 1000;
        if (elapsedSeconds - lastFrameTime >= frameInterval) {
          lastFrameTime = elapsedSeconds;
          renderFrame(elapsedSeconds);
        }
        rafId = window.requestAnimationFrame(animate);
      };
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, [fragmentSource, colors, opacities, totalSize, dotSize, maxFps, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full block"
    />
  );
};

export interface CardSpotlightProps extends React.HTMLAttributes<HTMLDivElement> {
  radius?: number;
  color?: string;
  animationSpeed?: number;
  dotSize?: number;
  colors?: number[][];
  showDots?: boolean;
  children: React.ReactNode;
}

export const CardSpotlight = React.forwardRef<HTMLDivElement, CardSpotlightProps>(
  (
    {
      children,
      radius = 320,
      color = "#1f1f23",
      animationSpeed = 4.5,
      dotSize = 3,
      colors = [
        [59, 130, 246],
        [139, 92, 246],
      ],
      showDots = true,
      className,
      onMouseMove,
      onMouseEnter,
      onMouseLeave,
      ...props
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);
    const [isHovering, setIsHovering] = useState(false);

    function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
      const { left, top } = e.currentTarget.getBoundingClientRect();
      mouseX.set(e.clientX - left);
      mouseY.set(e.clientY - top);
      onMouseMove?.(e);
    }

    const handleMouseEnter = (e: ReactMouseEvent<HTMLDivElement>) => {
      setIsHovering(true);
      onMouseEnter?.(e);
    };

    const handleMouseLeave = (e: ReactMouseEvent<HTMLDivElement>) => {
      setIsHovering(false);
      onMouseLeave?.(e);
    };

    const maskImage = useMotionTemplate`
      radial-gradient(
        ${radius}px circle at ${mouseX}px ${mouseY}px,
        white,
        transparent 80%
      )
    `;

    return (
      <div
        ref={ref}
        className={cn(
          "group/spotlight relative overflow-hidden rounded-xl border border-zinc-800/90 dark:border-zinc-800/90 bg-zinc-950 dark:bg-zinc-950 p-6 sm:p-7 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]",
          className
        )}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        <motion.div
          className={cn(
            "pointer-events-none absolute z-0 -inset-px rounded-xl opacity-0 group-hover/spotlight:opacity-100",
            !prefersReducedMotion && "transition duration-300"
          )}
          style={{
            backgroundColor: color,
            maskImage,
            WebkitMaskImage: maskImage,
          }}
        >
          {isHovering && showDots && (
            <CanvasRevealEffect
              animationSpeed={animationSpeed}
              containerClassName="bg-transparent absolute inset-0 pointer-events-none"
              colors={colors}
              dotSize={dotSize}
            />
          )}
        </motion.div>
        <div className="relative z-20 h-full">{children}</div>
      </div>
    );
  }
);

CardSpotlight.displayName = "CardSpotlight";

const AUTH_STEPS = [
  { id: "passkey", title: "Passkey cryptographic handshake", latency: "4ms" },
  { id: "enclave", title: "Hardware enclave key derivation", latency: "3ms" },
  { id: "biometric", title: "Biometric attestation check", latency: "5ms" },
  { id: "session", title: "Scoped session token issued", latency: "2ms" },
];

const UPTIME_BARS = [92, 98, 95, 100, 99, 96, 100, 98, 100, 97, 99, 100, 98, 100, 100, 99];

const TELEMETRY_EVENTS = [
  { rule: "mTLS Client Cert", region: "iad-01", latency: "11ms", status: "Verified" },
  { rule: "Rate Limit Shield", region: "fra-04", latency: "6ms", status: "Blocked" },
  { rule: "WebAuthn Assertion", region: "sin-02", latency: "14ms", status: "Verified" },
];

const CheckBadgeIcon = ({ active }: { active: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={cn(
      "h-4 w-4 shrink-0 mt-0.5 transition-colors duration-200",
      active ? "text-blue-400" : "text-zinc-600"
    )}
    aria-hidden="true"
  >
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <path d="M12 2c-.218 0 -.432 .002 -.642 .005l-.616 .017l-.299 .013l-.579 .034l-.553 .046c-4.785 .464 -6.732 2.411 -7.196 7.196l-.046 .553l-.034 .579c-.005 .098 -.01 .198 -.013 .299l-.017 .616l-.004 .318l-.001 .324c0 .218 .002 .432 .005 .642l.017 .616l.013 .299l.034 .579l.046 .553c.464 4.785 2.411 6.732 7.196 7.196l.553 .046l.579 .034c.098 .005 .198 .01 .299 .013l.616 .017l.642 .005l.642 -.005l.616 -.017l.299 -.013l.579 -.034l.553 -.046c4.785 -.464 6.732 -2.411 7.196 -7.196l.046 -.553l.034 -.579c.005 -.098 .01 -.198 .013 -.299l.017 -.616l.005 -.642l-.005 -.642l-.017 -.616l-.013 -.299l-.034 -.579l-.046 -.553c-.464 -4.785 -2.411 -6.732 -7.196 -7.196l-.553 -.046l-.579 -.034a28.058 28.058 0 0 0 -.299 -.013l-.616 -.017l-.318 -.004l-.324 -.001zm2.293 7.293a1 1 0 0 1 1.497 1.32l-.083 .094l-4 4a1 1 0 0 1 -1.32 .083l-.094 -.083l-2 -2a1 1 0 0 1 1.32 -1.497l.094 .083l1.293 1.292l3.293 -3.292z" />
  </svg>
);

const VaultShieldIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-5 w-5 text-cyan-400"
    aria-hidden="true"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

export interface SpotlightBentoGridProps {
  radius?: number;
  animationSpeed?: number;
  dotSize?: number;
  showDots?: boolean;
  className?: string;
}

export const SpotlightBentoGrid = React.forwardRef<
  HTMLDivElement,
  SpotlightBentoGridProps
>(
  (
    {
      radius = 320,
      animationSpeed = 4.5,
      dotSize = 3,
      showDots = true,
      className,
    },
    ref
  ) => {
    const [activeStepIndex, setActiveStepIndex] = useState<number>(3);

    return (
      <section
        ref={ref}
        aria-label="Security Infrastructure Bento Grid"
        className={cn("w-full max-w-5xl mx-auto", className)}
      >
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {/* Card 1: Zero-Trust Auth Pipeline (Col Span 4) */}
          <CardSpotlight
            radius={radius}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            showDots={showDots}
            color="#1c1d24"
            colors={[
              [59, 130, 246],
              [139, 92, 246],
            ]}
            className="md:col-span-4 flex flex-col justify-between"
          >
            <div className="flex flex-col h-full justify-between gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-blue-400">
                    Authentication Pipeline
                  </p>
                  <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-white dark:text-white">
                    Zero-Trust Verification Steps
                  </h3>
                </div>
                <span className="inline-flex items-center rounded-full border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-xs font-medium text-zinc-300 tabular-nums">
                  14ms total
                </span>
              </div>

              <ul className="space-y-2.5" role="list">
                {AUTH_STEPS.map((step, index) => {
                  const completed = index <= activeStepIndex;
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => setActiveStepIndex(index)}
                        className={cn(
                          "w-full flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60",
                          completed
                            ? "border-zinc-800/90 bg-zinc-900/70 text-zinc-100"
                            : "border-zinc-800/40 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700/70"
                        )}
                      >
                        <span className="flex items-start gap-2.5 text-sm font-medium">
                          <CheckBadgeIcon active={completed} />
                          <span>{step.title}</span>
                        </span>
                        <span className="text-xs text-zinc-400 tabular-nums shrink-0">
                          {step.latency}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </CardSpotlight>

          {/* Card 2: Edge Uptime Telemetry (Col Span 2) */}
          <CardSpotlight
            radius={radius}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            showDots={showDots}
            color="#16211e"
            colors={[
              [16, 185, 129],
              [20, 184, 166],
            ]}
            className="md:col-span-2"
          >
            <div className="flex flex-col h-full justify-between gap-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-emerald-400">
                  Edge Reliability
                </p>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tracking-tight text-white dark:text-white tabular-nums">
                    99.998%
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Measured across 42 active global PoPs over 90 days.
                </p>
              </div>

              <div>
                <div
                  className="flex items-end gap-1 h-16"
                  aria-label="16-period uptime sparkline"
                >
                  {UPTIME_BARS.map((val, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-sm bg-emerald-500/30 border border-emerald-400/30 transition-colors duration-200 group-hover/spotlight:bg-emerald-400/50"
                      style={{ height: `${Math.max(24, (val - 88) * 8)}%` }}
                    />
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-500 tabular-nums">
                  <span>90d ago</span>
                  <span className="text-emerald-400 font-medium">All operational</span>
                </div>
              </div>
            </div>
          </CardSpotlight>

          {/* Card 3: Encrypted Key Vault (Col Span 2) */}
          <CardSpotlight
            radius={radius}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            showDots={showDots}
            color="#152028"
            colors={[
              [6, 182, 212],
              [59, 130, 246],
            ]}
            className="md:col-span-2"
          >
            <div className="flex flex-col h-full justify-between gap-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/90">
                  <VaultShieldIcon />
                </div>
                <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300 tabular-nums">
                  AES-256-GCM
                </span>
              </div>

              <div>
                <h3 className="text-lg font-semibold tracking-tight text-white dark:text-white">
                  Hardware Key Vault
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">
                  Automatic ephemeral key rotation isolated inside dedicated HSM enclaves.
                </p>
              </div>

              <div className="rounded-lg border border-zinc-800/90 bg-zinc-900/60 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs text-zinc-400">Next rotation</span>
                <span className="text-xs font-semibold text-white tabular-nums">
                  23h 14m
                </span>
              </div>
            </div>
          </CardSpotlight>

          {/* Card 4: Real-Time Threat Telemetry (Col Span 4) */}
          <CardSpotlight
            radius={radius}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            showDots={showDots}
            color="#1f1926"
            colors={[
              [99, 102, 241],
              [168, 85, 247],
            ]}
            className="md:col-span-4"
          >
            <div className="flex flex-col h-full justify-between gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-indigo-400">
                    Edge Inspection
                  </p>
                  <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-white dark:text-white">
                    Real-Time Threat Telemetry
                  </h3>
                </div>
                <span className="text-xs text-zinc-400 tabular-nums">
                  3 rules active
                </span>
              </div>

              <div className="divide-y divide-zinc-800/80 rounded-lg border border-zinc-800/90 bg-zinc-900/60 overflow-hidden">
                {TELEMETRY_EVENTS.map((ev) => (
                  <div
                    key={ev.rule}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-100 truncate">{ev.rule}</p>
                      <p className="text-xs text-zinc-500 tabular-nums">{ev.region}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-zinc-400 tabular-nums">
                        {ev.latency}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium border",
                          ev.status === "Verified"
                            ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                            : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                        )}
                      >
                        {ev.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardSpotlight>

          {/* Card 5: Global Key Distribution Strip (Col Span 6) */}
          <CardSpotlight
            radius={radius + 60}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            showDots={showDots}
            color="#181c24"
            colors={[
              [56, 189, 248],
              [99, 102, 241],
            ]}
            className="md:col-span-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="max-w-md">
                <p className="text-xs font-medium uppercase tracking-widest text-sky-400">
                  Global Audit Fabric
                </p>
                <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-white dark:text-white">
                  Deterministic compliance at edge speed
                </h3>
                <p className="mt-1 text-sm text-zinc-400">
                  Every authentication event is cryptographically signed and replicated with sub-20ms finality.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-6 sm:gap-8 sm:border-l sm:border-zinc-800/90 sm:pl-8 shrink-0">
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-white dark:text-white tabular-nums">
                    2.4M
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">Daily checks</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-white dark:text-white tabular-nums">
                    14ms
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">p99 verify</p>
                </div>
                <div>
                  <p className="text-2xl font-semibold tracking-tight text-white dark:text-white tabular-nums">
                    SOC 2
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">Type II ready</p>
                </div>
              </div>
            </div>
          </CardSpotlight>
        </div>
      </section>
    );
  }
);

SpotlightBentoGrid.displayName = "SpotlightBentoGrid";

export const component = SpotlightBentoGrid;
export const Component = SpotlightBentoGrid;
export default SpotlightBentoGrid;