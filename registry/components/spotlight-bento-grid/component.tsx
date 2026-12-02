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
  useSpring,
} from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface CanvasRevealEffectProps {
  /**
   * 0.1 - slower
   * 1.0 - faster
   */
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
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 to-[84%]" />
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
  entranceDelay?: number;
  children: React.ReactNode;
}

const SPOTLIGHT_SPRING = { stiffness: 420, damping: 38, mass: 0.4 };
const CARD_EASE = [0.22, 1, 0.36, 1] as const;

export const CardSpotlight = React.forwardRef<HTMLDivElement, CardSpotlightProps>(
  (
    {
      children,
      radius = 350,
      color = "#262626",
      animationSpeed = 5,
      dotSize = 3,
      colors = [
        [59, 130, 246],
        [139, 92, 246],
      ],
      entranceDelay = 0,
      className,
      onMouseMove,
      onMouseEnter,
      onMouseLeave,
      ...props
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const rawMouseX = useMotionValue(0);
    const rawMouseY = useMotionValue(0);
    const smoothMouseX = useSpring(rawMouseX, SPOTLIGHT_SPRING);
    const smoothMouseY = useSpring(rawMouseY, SPOTLIGHT_SPRING);

    const activeX = prefersReducedMotion ? rawMouseX : smoothMouseX;
    const activeY = prefersReducedMotion ? rawMouseY : smoothMouseY;

    const [isHovering, setIsHovering] = useState(false);

    function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
      const { left, top } = e.currentTarget.getBoundingClientRect();
      rawMouseX.set(e.clientX - left);
      rawMouseY.set(e.clientY - top);
      onMouseMove?.(e);
    }

    const handleMouseEnter = (e: ReactMouseEvent<HTMLDivElement>) => {
      const { left, top } = e.currentTarget.getBoundingClientRect();
      rawMouseX.jump(e.clientX - left);
      rawMouseY.jump(e.clientY - top);
      setIsHovering(true);
      onMouseEnter?.(e);
    };

    const handleMouseLeave = (e: ReactMouseEvent<HTMLDivElement>) => {
      setIsHovering(false);
      onMouseLeave?.(e);
    };

    const maskImage = useMotionTemplate`
      radial-gradient(
        ${radius}px circle at ${activeX}px ${activeY}px,
        white,
        transparent 80%
      )
    `;

    const borderRimBackground = useMotionTemplate`
      radial-gradient(
        ${Math.round(radius * 0.72)}px circle at ${activeX}px ${activeY}px,
        rgba(147, 197, 253, 0.55),
        rgba(139, 92, 246, 0.25) 42%,
        transparent 75%
      )
    `;

    return (
      <motion.div
        ref={ref}
        initial={
          prefersReducedMotion
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 16, filter: "blur(4px)" }
        }
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.55, delay: entranceDelay, ease: CARD_EASE }
        }
        whileHover={
          prefersReducedMotion
            ? undefined
            : {
                y: -2,
                transition: { type: "spring", stiffness: 380, damping: 30 },
              }
        }
        className={cn(
          "group/spotlight min-w-0 overflow-hidden p-5 sm:p-10 rounded-md relative border border-neutral-800 bg-black dark:border-neutral-800",
          className
        )}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...(props as any)}
      >
        {/* Crisp 1px cursor-tracking specular border rim */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: isHovering ? 1 : 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.28, ease: "easeOut" }
          }
          className="pointer-events-none absolute -inset-px z-10 rounded-md"
          style={{
            padding: "1px",
            background: borderRimBackground,
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
          }}
        />

        {/* Spring-smoothed radial spotlight + WebGL2 dot-matrix shader */}
        <motion.div
          animate={{ opacity: isHovering ? 1 : 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.32, ease: "easeOut" }
          }
          className="pointer-events-none absolute z-0 -inset-px rounded-md"
          style={{
            backgroundColor: color,
            maskImage,
            WebkitMaskImage: maskImage,
          }}
        >
          {isHovering && (
            <CanvasRevealEffect
              animationSpeed={animationSpeed}
              containerClassName="bg-transparent absolute inset-0 pointer-events-none"
              colors={colors}
              dotSize={dotSize}
            />
          )}
        </motion.div>

        {children}
      </motion.div>
    );
  }
);

CardSpotlight.displayName = "CardSpotlight";

const CheckIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="h-4 w-4 text-blue-500 mt-1 shrink-0 transition-transform duration-200 group-hover/step:scale-110"
    aria-hidden="true"
  >
    <path stroke="none" d="M0 0h24v24H0z" fill="none" />
    <path
      d="M12 2c-.218 0 -.432 .002 -.642 .005l-.616 .017l-.299 .013l-.579 .034l-.553 .046c-4.785 .464 -6.732 2.411 -7.196 7.196l-.046 .553l-.034 .579c-.005 .098 -.01 .198 -.013 .299l-.017 .616l-.004 .318l-.001 .324c0 .218 .002 .432 .005 .642l.017 .616l.013 .299l.034 .579l.046 .553c.464 4.785 2.411 6.732 7.196 7.196l.553 .046l.579 .034c.098 .005 .198 .01 .299 .013l.616 .017l.642 .005l.642 -.005l.616 -.017l.299 -.013l.579 -.034l.553 -.046c4.785 -.464 6.732 -2.411 7.196 -7.196l.046 -.553l.034 -.579c.005 -.098 .01 -.198 .013 -.299l.017 -.616l.005 -.642l-.005 -.642l-.017 -.616l-.013 -.299l-.034 -.579l-.046 -.553c-.464 -4.785 -2.411 -6.732 -7.196 -7.196l-.553 -.046l-.579 -.034a28.058 28.058 0 0 0 -.299 -.013l-.616 -.017l-.318 -.004l-.324 -.001zm2.293 7.293a1 1 0 0 1 1.497 1.32l-.083 .094l-4 4a1 1 0 0 1 -1.32 .083l-.094 -.083l-2 -2a1 1 0 0 1 1.32 -1.497l.094 .083l1.293 1.292l3.293 -3.292z"
      fill="currentColor"
      strokeWidth="0"
    />
  </svg>
);

const Step = ({ title }: { title: string }) => {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.li
      whileHover={
        prefersReducedMotion
          ? undefined
          : { x: 3, transition: { type: "spring", stiffness: 450, damping: 28 } }
      }
      className="group/step flex gap-2 items-start cursor-default"
    >
      <CheckIcon />
      <p className="text-white text-sm sm:text-base">{title}</p>
    </motion.li>
  );
};

export interface SpotlightBentoGridProps {
  radius?: number;
  color?: string;
  animationSpeed?: number;
  dotSize?: number;
  className?: string;
}

export const SpotlightBentoGrid = React.forwardRef<
  HTMLDivElement,
  SpotlightBentoGridProps
>(
  (
    {
      radius = 350,
      color = "#262626",
      animationSpeed = 5,
      dotSize = 3,
      className,
    },
    ref
  ) => {
    return (
      <section
        ref={ref}
        aria-label="Card Spotlight Bento Grid"
        className={cn("w-full max-w-5xl mx-auto", className)}
      >
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 sm:gap-4">
          {/* Card 1: Authentication steps (Mobile: 2 cols | sm+: 4 cols) */}
          <CardSpotlight
            radius={radius}
            color={color}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            entranceDelay={0}
            className="col-span-2 sm:col-span-4 flex flex-col justify-between"
          >
            <div>
              <p className="text-lg sm:text-xl font-bold relative z-20 mt-1 sm:mt-2 text-white">
                Authentication steps
              </p>
              <div className="text-neutral-200 mt-3 sm:mt-4 relative z-20 text-sm sm:text-base">
                Follow these steps to secure your account:
                <ul className="list-none mt-2 space-y-1">
                  <Step title="Enter your email address" />
                  <Step title="Create a strong password" />
                  <Step title="Set up two-factor authentication" />
                  <Step title="Verify your identity" />
                </ul>
              </div>
            </div>
            <p className="text-neutral-300 mt-4 relative z-20 text-xs sm:text-sm">
              Ensuring your account is properly secured helps protect your
              personal information and data.
            </p>
          </CardSpotlight>

          {/* Card 2: Edge reliability (Mobile: 1 col | sm+: 2 cols) */}
          <CardSpotlight
            radius={radius}
            color={color}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            entranceDelay={0.07}
            className="col-span-1 sm:col-span-2 flex flex-col justify-between"
          >
            <div>
              <p className="text-base sm:text-xl font-bold relative z-20 mt-1 sm:mt-2 text-white">
                Edge reliability
              </p>
              <p className="text-2xl sm:text-4xl font-bold relative z-20 mt-3 sm:mt-4 text-white tabular-nums">
                99.998%
              </p>
              <p className="text-neutral-200 mt-2 relative z-20 text-xs sm:text-base">
                Global uptime across 42 active regions.
              </p>
            </div>
            <p className="text-neutral-300 mt-4 relative z-20 text-xs sm:text-sm">
              Continuous health checks keep every node online.
            </p>
          </CardSpotlight>

          {/* Card 3: Encrypted vault (Mobile: 1 col | sm+: 2 cols) */}
          <CardSpotlight
            radius={radius}
            color={color}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            entranceDelay={0.14}
            className="col-span-1 sm:col-span-2 flex flex-col justify-between"
          >
            <div>
              <p className="text-base sm:text-xl font-bold relative z-20 mt-1 sm:mt-2 text-white">
                Encrypted vault
              </p>
              <div className="text-neutral-200 mt-3 sm:mt-4 relative z-20 text-xs sm:text-base">
                Hardware key protection:
                <ul className="list-none mt-2 space-y-1">
                  <Step title="AES-256-GCM cipher" />
                  <Step title="24h key rotation" />
                </ul>
              </div>
            </div>
            <p className="text-neutral-300 mt-4 relative z-20 text-xs sm:text-sm">
              Private keys stay inside dedicated enclaves.
            </p>
          </CardSpotlight>

          {/* Card 4: Threat protection (Mobile: 2 cols | sm+: 4 cols) */}
          <CardSpotlight
            radius={radius}
            color={color}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            entranceDelay={0.21}
            className="col-span-2 sm:col-span-4 flex flex-col justify-between"
          >
            <div>
              <p className="text-lg sm:text-xl font-bold relative z-20 mt-1 sm:mt-2 text-white">
                Threat protection
              </p>
              <div className="text-neutral-200 mt-3 sm:mt-4 relative z-20 text-sm sm:text-base">
                Real-time inspection enforced on every request:
                <ul className="list-none mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                  <Step title="mTLS client certificates" />
                  <Step title="Adaptive rate limiting" />
                  <Step title="WebAuthn assertions" />
                  <Step title="Signed audit logs" />
                </ul>
              </div>
            </div>
            <p className="text-neutral-300 mt-4 relative z-20 text-xs sm:text-sm">
              Suspicious sessions are blocked at the edge before reaching your
              application servers.
            </p>
          </CardSpotlight>

          {/* Card 5: Global verification fabric (Mobile: 2 cols | sm+: 6 cols) */}
          <CardSpotlight
            radius={radius}
            color={color}
            animationSpeed={animationSpeed}
            dotSize={dotSize}
            entranceDelay={0.28}
            className="col-span-2 sm:col-span-6"
          >
            <div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-6 sm:gap-8">
              <div className="max-w-md">
                <p className="text-lg sm:text-xl font-bold mt-1 sm:mt-2 text-white">
                  Global verification fabric
                </p>
                <p className="text-neutral-300 mt-2 text-xs sm:text-sm">
                  Every authentication event is cryptographically verified and
                  replicated with sub-20ms finality worldwide.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 sm:gap-8 sm:border-l sm:border-neutral-800 sm:pl-8 shrink-0">
                <div>
                  <p className="text-lg sm:text-2xl font-bold text-white tabular-nums">
                    2.4M
                  </p>
                  <p className="text-neutral-300 mt-1 text-xs sm:text-sm">
                    Daily checks
                  </p>
                </div>
                <div>
                  <p className="text-lg sm:text-2xl font-bold text-white tabular-nums">
                    14ms
                  </p>
                  <p className="text-neutral-300 mt-1 text-xs sm:text-sm">
                    p99 verify
                  </p>
                </div>
                <div>
                  <p className="text-lg sm:text-2xl font-bold text-white tabular-nums">
                    SOC 2
                  </p>
                  <p className="text-neutral-300 mt-1 text-xs sm:text-sm">
                    Type II ready
                  </p>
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
