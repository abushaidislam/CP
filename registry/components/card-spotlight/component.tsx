"use client";

import React, { MouseEvent as ReactMouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion } from "framer-motion";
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
float map(float value, float min1, float max1, float min2, float max2) {
  return min2 + (value - min1) * (max2 - min2) / (max1 - min1);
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
  children: React.ReactNode;
}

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

    function handleMouseMove(e: ReactMouseEvent<HTMLDivElement>) {
      const { left, top } = e.currentTarget.getBoundingClientRect();
      mouseX.set(e.clientX - left);
      mouseY.set(e.clientY - top);
      onMouseMove?.(e);
    }

    const [isHovering, setIsHovering] = useState(false);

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
          "group/spotlight p-10 rounded-md relative border border-neutral-800 bg-black dark:border-neutral-800",
          className
        )}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        <motion.div
          className={cn(
            "pointer-events-none absolute z-0 -inset-px rounded-md opacity-0 group-hover/spotlight:opacity-100",
            !prefersReducedMotion && "transition duration-300"
          )}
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
      </div>
    );
  }
);

CardSpotlight.displayName = "CardSpotlight";

export const component = CardSpotlight;
export const Component = CardSpotlight;
export default CardSpotlight;