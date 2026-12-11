"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return reduced;
}

export interface ChromaticLensCountdownProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onClick"> {
  /** Diameter of the refractive glass lens in pixels (120 to 640). */
  size?: number;
  /** Starting integer when using automatic numeric sequence (default 9). */
  from?: number;
  /** Ending integer when using automatic numeric sequence (default 0). */
  to?: number;
  /** Optional custom sequence of short labels/digits; overrides `from` and `to`. */
  items?: string[];
  /** Optional controlled sequence index (0-based). When set, smoothly interpolates to this index. */
  value?: number;
  /** Seconds per countdown beat (0.35 to 4.0, default 1.0). */
  stepDuration?: number;
  /** Spectral chromatic dispersion intensity (0.0 to 1.8, default 1.0). */
  dispersion?: number;
  /** Automatically advance the countdown on mount (default true). */
  autoPlay?: boolean;
  /** Loop continuously with a rapid rewind beat after reaching the final item (default true). */
  loop?: boolean;
  /** Enable pointer-reactive 3D lens tilt and click/keyboard pause-resume (default true). */
  interactive?: boolean;
  /** Fires whenever the active centered numeral changes. */
  onStepChange?: (label: string, index: number) => void;
  /** Fires when a non-looping countdown reaches the final item. */
  onComplete?: () => void;
  /** Accessible label for the countdown lens. */
  ariaLabel?: string;
  /** Optional click callback when interactive is enabled. */
  onClick?: (event: React.SyntheticEvent<HTMLDivElement>) => void;
}

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_texSharp;
uniform sampler2D u_texSoft;
uniform float u_scroll;
uniform float u_totalCells;
uniform float u_zoom;
uniform float u_dispersion;
uniform vec2 u_pointer;

float sampleAtlas(sampler2D tex, vec2 p) {
  float cellPos = u_scroll + 1.5 + p.x;
  float u = cellPos / u_totalCells;
  float v = 0.5 - p.y * 0.5;
  if (u < 0.0 || u > 1.0 || v < 0.0 || v > 1.0) {
    return 0.0;
  }
  return texture2D(tex, vec2(u, v)).r;
}

vec3 spectralWeight(int i) {
  if (i == 0) return vec3(0.48, 0.00, 0.00);
  if (i == 1) return vec3(0.36, 0.14, 0.00);
  if (i == 2) return vec3(0.16, 0.30, 0.00);
  if (i == 3) return vec3(0.00, 0.36, 0.05);
  if (i == 4) return vec3(0.00, 0.20, 0.30);
  if (i == 5) return vec3(0.00, 0.00, 0.52);
  return vec3(0.02, 0.00, 0.22);
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 uv = v_uv;
  float r = length(uv);

  if (r > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float edgeAA = 1.0 - smoothstep(0.985, 1.0, r);

  // Subtle pointer-reactive spherical tilt
  vec2 pUv = uv + u_pointer * 0.055 * (1.0 - r * r);
  float pr = length(pUv);
  vec2 dir = pr > 0.0001 ? pUv / pr : vec2(0.0);

  float r2 = pr * pr;
  float r4 = r2 * r2;
  float barrel = 1.0 - 0.18 * r2 - 0.12 * r4;

  float scaleX = mix(1.92, 0.92, u_zoom);
  float scaleY = mix(2.05, 1.08, u_zoom);

  float centralMask = 1.0 - smoothstep(0.55, 0.72, r);
  float causticMask = smoothstep(0.46, 0.72, r) * (1.0 - smoothstep(0.84, 0.93, r));
  float rimMask = smoothstep(0.84, 0.90, r) * (1.0 - smoothstep(0.984, 1.0, r));

  float rimPhase = smoothstep(0.46, 0.95, r);
  float outerPhase = smoothstep(0.84, 0.995, r);

  float cxScale = mix(1.48, 0.78, u_zoom);
  float cyScale = mix(1.52, 0.82, u_zoom);
  float rxScale = mix(1.38, 0.82, u_zoom);
  float ryScale = mix(1.42, 0.86, u_zoom);

  vec3 col = vec3(0.0);

  for (int i = 0; i < 7; i++) {
    float w = (float(i) / 3.0) - 1.0;

    // 1. Central refracted numeral with subtle radial chromatic fringe
    float dispC = 1.0 - w * 0.048 * u_dispersion * (0.30 + 1.35 * r2);
    float archX = pUv.x * (1.0 + 0.12 * pUv.y * (1.0 - u_zoom));
    float archY = pUv.y + 0.10 * pUv.x * pUv.x * (1.0 - u_zoom);
    vec2 pMain = vec2(archX * barrel * dispC * scaleX, archY * barrel * dispC * scaleY);
    float valMain = sampleAtlas(u_texSharp, pMain);

    // 2. Inner caustic halo fold (royal blue inside -> cyan -> white -> gold/red outside)
    float foldR = 0.86 * (1.0 - pow(rimPhase, 0.82)) + 0.06;
    float dispShift = -w * 0.175 * u_dispersion;
    vec2 pCaustic = vec2(dir.x * (foldR + dispShift) * cxScale, dir.y * (foldR + dispShift) * cyScale);
    float valCaustic = sampleAtlas(u_texSoft, pCaustic);

    // 3. Outer multi-ring prismatic glass meniscus
    float ringWave = cos(outerPhase * 3.14159265 * 5.2 - w * 1.85 * u_dispersion + 0.85);
    float ringEnv = 0.34 + 0.66 * smoothstep(-0.25, 0.75, ringWave);
    float rRad = 0.20 + 0.48 * (1.0 - outerPhase) - w * 0.11 * u_dispersion;
    vec2 pRim = vec2(dir.x * rRad * rxScale, dir.y * rRad * ryScale);
    float valRim = sampleAtlas(u_texSoft, pRim) * ringEnv;

    float lum = clamp(
      valMain * centralMask * 1.06 +
      valCaustic * causticMask * 1.12 +
      valRim * rimMask * 1.38,
      0.0,
      1.5
    );

    col += spectralWeight(i) * lum;
  }

  // Preserve chromatic vividness before ACES filmic tone mapping
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(vec3(0.0), luma + (col - vec3(luma)) * 1.24);
  col = acesToneMap(col * 1.22);
  col = pow(col, vec3(0.94));

  // Solid pure black sphere aperture so optical refraction reads cleanly on any host surface
  gl_FragColor = vec4(col * edgeAA, edgeAA);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function buildSequence(from: number, to: number, items?: string[]): string[] {
  if (Array.isArray(items) && items.length > 0) {
    return items.map((item) => String(item));
  }
  const safeFrom = Number.isFinite(from) ? Math.round(from) : 9;
  const safeTo = Number.isFinite(to) ? Math.round(to) : 0;
  const dir = safeFrom >= safeTo ? -1 : 1;
  const steps = Math.min(60, Math.abs(safeFrom - safeTo) + 1);
  const seq: string[] = [];
  for (let i = 0; i < steps; i++) {
    seq.push(String(safeFrom + i * dir));
  }
  return seq.length > 0 ? seq : ["9", "8", "7", "6", "5", "4", "3", "2", "1", "0"];
}

function createDigitAtlases(sequence: string[]): {
  sharp: HTMLCanvasElement;
  soft: HTMLCanvasElement;
  totalCells: number;
} {
  const cellW = 310;
  const cellH = 360;
  const totalCells = sequence.length + 2;

  const sharp = document.createElement("canvas");
  sharp.width = cellW * totalCells;
  sharp.height = cellH;
  const sCtx = sharp.getContext("2d");

  if (sCtx) {
    sCtx.fillStyle = "#000000";
    sCtx.fillRect(0, 0, sharp.width, sharp.height);
    sCtx.fillStyle = "#ffffff";
    sCtx.textAlign = "center";
    sCtx.textBaseline = "middle";

    for (let i = 0; i < totalCells; i++) {
      const idx = ((i - 1) % sequence.length + sequence.length) % sequence.length;
      const label = sequence[idx] ?? "";
      const fontSize = label.length <= 1 ? 215 : label.length === 2 ? 158 : 112;
      sCtx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Inter", "SF Pro Display", system-ui, -apple-system, sans-serif`;
      sCtx.fillText(label, (i + 0.5) * cellW, cellH * 0.52);
    }
  }

  const soft = document.createElement("canvas");
  soft.width = Math.max(256, Math.round(sharp.width / 2));
  soft.height = Math.max(128, Math.round(sharp.height / 2));
  const bCtx = soft.getContext("2d");

  if (bCtx) {
    bCtx.fillStyle = "#000000";
    bCtx.fillRect(0, 0, soft.width, soft.height);
    if ("filter" in bCtx) {
      bCtx.filter = "blur(6px)";
      bCtx.drawImage(sharp, 0, 0, soft.width, soft.height);
      bCtx.filter = "none";
    } else {
      bCtx.globalAlpha = 0.5;
      bCtx.drawImage(sharp, -2, 0, soft.width, soft.height);
      bCtx.drawImage(sharp, 2, 0, soft.width, soft.height);
      bCtx.drawImage(sharp, 0, -2, soft.width, soft.height);
      bCtx.drawImage(sharp, 0, 2, soft.width, soft.height);
      bCtx.globalAlpha = 1.0;
    }
  }

  return { sharp, soft, totalCells };
}

function uploadTexture(
  gl: WebGLRenderingContext,
  unit: number,
  source: HTMLCanvasElement
): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return tex;
}

function drawFallback2D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  label: string,
  zoom: number
) {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);

  const rim = ctx.createRadialGradient(cx, cy, radius * 0.58, cx, cy, radius);
  rim.addColorStop(0, "rgba(0, 18, 200, 0)");
  rim.addColorStop(0.45, "rgba(0, 32, 224, 0.72)");
  rim.addColorStop(0.68, "rgba(34, 211, 238, 0.85)");
  rim.addColorStop(0.84, "rgba(255, 255, 255, 0.92)");
  rim.addColorStop(0.94, "rgba(245, 184, 24, 0.88)");
  rim.addColorStop(1, "rgba(220, 59, 5, 0.75)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, width, height);

  const scale = 0.72 + 0.28 * zoom;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(radius * 0.92 * scale)}px "Plus Jakarta Sans", "Inter", system-ui, sans-serif`;
  ctx.fillText(label, cx, cy + radius * 0.04);
  ctx.restore();
}

export const ChromaticLensCountdown = React.forwardRef<
  HTMLDivElement,
  ChromaticLensCountdownProps
>(
  (
    {
      size = 320,
      from = 9,
      to = 0,
      items,
      value,
      stepDuration = 1,
      dispersion = 1,
      autoPlay = true,
      loop = true,
      interactive = true,
      onStepChange,
      onComplete,
      ariaLabel,
      className,
      style,
      onClick,
      onKeyDown,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const safeId = rawId.replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();

    const sequence = useMemo(() => buildSequence(from, to, items), [from, to, items]);
    const sequenceKey = sequence.join("\u0001");

    const clampedSize = Math.min(640, Math.max(120, Number.isFinite(size) ? size : 320));
    const clampedStepDuration = Math.min(
      4,
      Math.max(0.35, Number.isFinite(stepDuration) ? stepDuration : 1)
    );
    const clampedDispersion = Math.min(
      1.8,
      Math.max(0, Number.isFinite(dispersion) ? dispersion : 1)
    );

    const isControlled = typeof value === "number" && Number.isFinite(value);
    const [isPaused, setIsPaused] = useState(!autoPlay);
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
      setIsPaused(!autoPlay);
    }, [autoPlay]);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const pointerTargetRef = useRef({ x: 0, y: 0 });
    const pointerCurrentRef = useRef({ x: 0, y: 0 });

    const sizeRef = useRef(clampedSize);
    const stepDurationRef = useRef(clampedStepDuration);
    const dispersionRef = useRef(clampedDispersion);
    const loopRef = useRef(loop);
    const pausedRef = useRef(isPaused);
    const reducedMotionRef = useRef(prefersReducedMotion);
    const controlledRef = useRef(isControlled);
    const controlledValueRef = useRef(
      isControlled
        ? Math.max(0, Math.min(sequence.length - 1, value as number))
        : 0
    );
    const onStepChangeRef = useRef(onStepChange);
    const onCompleteRef = useRef(onComplete);

    sizeRef.current = clampedSize;
    stepDurationRef.current = clampedStepDuration;
    dispersionRef.current = clampedDispersion;
    loopRef.current = loop;
    pausedRef.current = isPaused;
    reducedMotionRef.current = prefersReducedMotion;
    controlledRef.current = isControlled;
    controlledValueRef.current = isControlled
      ? Math.max(0, Math.min(sequence.length - 1, value as number))
      : 0;
    onStepChangeRef.current = onStepChange;
    onCompleteRef.current = onComplete;

    const elapsedBeatsRef = useRef(0);
    const smoothScrollRef = useRef(controlledValueRef.current);
    const completedRef = useRef(false);

    useEffect(() => {
      elapsedBeatsRef.current = 0;
      completedRef.current = false;
      setActiveIndex(0);
    }, [sequenceKey]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const count = sequence.length;
      const atlases = createDigitAtlases(sequence);

      const syncResolution = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssSize = canvas.clientWidth > 0 ? canvas.clientWidth : sizeRef.current;
        const px = Math.max(64, Math.round(cssSize * dpr));
        if (canvas.width !== px || canvas.height !== px) {
          canvas.width = px;
          canvas.height = px;
        }
      };

      syncResolution();

      const gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
      });

      let rafId = 0;
      let lastTime = performance.now();
      let reportedIdx = -1;

      const computeFrameState = (dt: number) => {
        let scroll = 0;
        let zoom = 1;

        if (controlledRef.current) {
          const target = controlledValueRef.current;
          if (reducedMotionRef.current) {
            smoothScrollRef.current = target;
            zoom = 1;
          } else {
            const diff = target - smoothScrollRef.current;
            smoothScrollRef.current += diff * (1 - Math.exp(-dt * 9));
            const frac = Math.abs(smoothScrollRef.current - Math.round(smoothScrollRef.current));
            zoom = Math.pow(Math.max(0, Math.cos(frac * Math.PI)), 1.35);
          }
          scroll = smoothScrollRef.current;
        } else {
          if (!pausedRef.current && count > 1) {
            elapsedBeatsRef.current += dt / stepDurationRef.current;
            if (!loopRef.current && elapsedBeatsRef.current >= count - 1) {
              elapsedBeatsRef.current = count - 1;
              if (!completedRef.current) {
                completedRef.current = true;
                onCompleteRef.current?.();
              }
            }
          }

          if (count <= 1) {
            scroll = 0;
            zoom = 1;
          } else if (reducedMotionRef.current) {
            const stepIdx = loopRef.current
              ? Math.floor(elapsedBeatsRef.current) % count
              : Math.min(count - 1, Math.floor(elapsedBeatsRef.current));
            scroll = stepIdx;
            zoom = 1;
          } else if (loopRef.current) {
            const cycle = count;
            const t = ((elapsedBeatsRef.current % cycle) + cycle) % cycle;
            if (t < count - 1) {
              const step = Math.floor(t);
              const f = t - step;
              const eased =
                f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
              scroll = step + eased;
              zoom = Math.pow(0.5 + 0.5 * Math.cos(f * Math.PI * 2), 1.35);
            } else {
              const f = t - (count - 1);
              const eased =
                f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
              scroll = (count - 1) * (1 - eased);
              zoom = Math.pow(0.5 + 0.5 * Math.cos(f * Math.PI * 2), 1.35);
            }
          } else {
            const t = Math.min(count - 1, Math.max(0, elapsedBeatsRef.current));
            const step = Math.min(count - 1, Math.floor(t));
            const f = t - step;
            const eased =
              f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
            scroll = Math.min(count - 1, step + eased);
            zoom = Math.pow(0.5 + 0.5 * Math.cos(f * Math.PI * 2), 1.35);
          }
        }

        const nearestIdx = Math.max(0, Math.min(count - 1, Math.round(scroll)));
        if (nearestIdx !== reportedIdx) {
          reportedIdx = nearestIdx;
          setActiveIndex(nearestIdx);
          onStepChangeRef.current?.(sequence[nearestIdx] ?? "", nearestIdx);
        }

        return { scroll, zoom, nearestIdx };
      };

      if (!gl) {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const render2D = (now: number) => {
          syncResolution();
          const dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          const { zoom, nearestIdx } = computeFrameState(dt);
          drawFallback2D(
            ctx,
            canvas.width,
            canvas.height,
            sequence[nearestIdx] ?? "",
            zoom
          );
          rafId = requestAnimationFrame(render2D);
        };

        rafId = requestAnimationFrame(render2D);
        return () => cancelAnimationFrame(rafId);
      }

      const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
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

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const texSharp = uploadTexture(gl, 0, atlases.sharp);
      const texSoft = uploadTexture(gl, 1, atlases.soft);

      const posLoc = gl.getAttribLocation(program, "a_position");
      const sharpLoc = gl.getUniformLocation(program, "u_texSharp");
      const softLoc = gl.getUniformLocation(program, "u_texSoft");
      const scrollLoc = gl.getUniformLocation(program, "u_scroll");
      const totalCellsLoc = gl.getUniformLocation(program, "u_totalCells");
      const zoomLoc = gl.getUniformLocation(program, "u_zoom");
      const dispersionLoc = gl.getUniformLocation(program, "u_dispersion");
      const pointerLoc = gl.getUniformLocation(program, "u_pointer");

      const renderFrame = (now: number) => {
        syncResolution();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const { scroll, zoom } = computeFrameState(dt);

        const lerp = 1 - Math.exp(-dt * 8);
        pointerCurrentRef.current.x +=
          (pointerTargetRef.current.x - pointerCurrentRef.current.x) * lerp;
        pointerCurrentRef.current.y +=
          (pointerTargetRef.current.y - pointerCurrentRef.current.y) * lerp;

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texSharp);
        gl.uniform1i(sharpLoc, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, texSoft);
        gl.uniform1i(softLoc, 1);

        gl.uniform1f(scrollLoc, scroll);
        gl.uniform1f(totalCellsLoc, atlases.totalCells);
        gl.uniform1f(zoomLoc, zoom);
        gl.uniform1f(dispersionLoc, dispersionRef.current);
        gl.uniform2f(
          pointerLoc,
          pointerCurrentRef.current.x,
          pointerCurrentRef.current.y
        );

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        rafId = requestAnimationFrame(renderFrame);
      };

      rafId = requestAnimationFrame(renderFrame);

      return () => {
        cancelAnimationFrame(rafId);
        if (texSharp) gl.deleteTexture(texSharp);
        if (texSoft) gl.deleteTexture(texSoft);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);
      };
    }, [sequenceKey]);

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || prefersReducedMotion) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      pointerTargetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    };

    const handlePointerLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
    };

    const handleActivate = (event: React.SyntheticEvent<HTMLDivElement>) => {
      if (!interactive) return;
      if (!isControlled) {
        if (!loop && completedRef.current) {
          elapsedBeatsRef.current = 0;
          completedRef.current = false;
          setIsPaused(false);
        } else {
          setIsPaused((prev) => !prev);
        }
      }
      onClick?.(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (!interactive) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleActivate(event);
      }
    };

    const currentLabel = sequence[activeIndex] ?? sequence[0] ?? "";
    const computedAriaLabel =
      ariaLabel ||
      `Chromatic lens countdown showing ${currentLabel}${
        interactive && !isControlled
          ? isPaused
            ? ", paused. Press Enter or Space to resume"
            : ", running. Press Enter or Space to pause"
          : ""
      }`;

    return (
      <div
        ref={ref}
        id={`chromatic-lens-countdown-${safeId}`}
        role={interactive ? "button" : "timer"}
        tabIndex={interactive ? 0 : undefined}
        aria-label={computedAriaLabel}
        aria-pressed={interactive && !isControlled ? isPaused : undefined}
        data-value={currentLabel}
        data-paused={isPaused ? "true" : "false"}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={interactive ? handleActivate : undefined}
        onKeyDown={handleKeyDown}
        style={{
          width: clampedSize,
          maxWidth: "100%",
          aspectRatio: "1 / 1",
          ...style,
        }}
        className={cn(
          "relative inline-flex aspect-square shrink-0 select-none items-center justify-center rounded-full border border-border bg-black text-foreground tabular-nums dark:border-border",
          "transition-transform duration-300 ease-out",
          interactive &&
            "cursor-pointer hover:scale-[1.012] active:scale-[0.988] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background dark:focus-visible:ring-offset-background",
          className
        )}
        {...rest}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full rounded-full"
        />
        <span className="sr-only tabular-nums" aria-live="polite" aria-atomic="true">
          {currentLabel}
        </span>
      </div>
    );
  }
);

ChromaticLensCountdown.displayName = "ChromaticLensCountdown";

export { ChromaticLensCountdown as component, ChromaticLensCountdown as Component };
export default ChromaticLensCountdown;