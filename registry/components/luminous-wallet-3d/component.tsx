'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface LuminousWallet3DProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onClick'> {
  /** Square canvas size in pixels (responsive when constrained by parent width). */
  size?: number;
  /** Primary electric rim-light hex color (e.g. "#29adfa"). */
  accentColor?: string;
  /** Multiplier for Fresnel rim and specular highlight intensity (0.4 to 1.8). */
  glowIntensity?: number;
  /** Fine stippled frosted surface grain strength (0 to 0.4). */
  grainAmount?: number;
  /** Soft diffused obsidian floor reflection intensity (0 to 1.2). */
  reflectionOpacity?: number;
  /** Enables pointer-driven 3D orbit tilt and tactile click/keyboard luminous pulse. */
  interactive?: boolean;
  /** Strength of pointer-driven 3D orbit tilt (0 to 2). */
  tiltStrength?: number;
  /** Renders the pure black optical backdrop behind the wallet and floor reflection. */
  showBackdrop?: boolean;
  /** Accessible label for screen readers. */
  ariaLabel?: string;
  /** Optional click or keyboard activation handler when interactive is enabled. */
  onClick?: (event: React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>) => void;
}

const VERTEX_SHADER_SOURCE = `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SOURCE = `
precision highp float;

varying vec2 vUv;

uniform vec2 uResolution;
uniform vec2 uTilt;
uniform float uPulse;
uniform vec3 uAccent;
uniform float uGlow;
uniform float uGrain;
uniform float uReflection;
uniform float uShowBackdrop;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

// 3D Wallet SDF: front pillowed body + rear upper fold + right clasp strap + sculpted button dome
float mapWallet(vec3 p) {
  float sc = 1.0 - uPulse * 0.025;
  p /= sc;

  p.xz = rot2(uTilt.x) * p.xz;
  p.yz = rot2(uTilt.y) * p.yz;

  float dFront = sdRoundBox(
    p - vec3(0.0, -0.04, 0.07),
    vec3(0.55, 0.43, 0.13),
    0.22
  );

  float dBack = sdRoundBox(
    p - vec3(-0.03, 0.09, -0.155),
    vec3(0.49, 0.39, 0.095),
    0.175
  );

  float dBody = smin(dFront, dBack, 0.062);

  float dStrap = sdRoundBox(
    p - vec3(0.48, -0.06, 0.24),
    vec3(0.29, 0.095, 0.115),
    0.125
  );

  float d = smin(dBody, dStrap, 0.038);

  vec3 pBtn = p - vec3(0.26, -0.06, 0.415);
  float dBtn = length(pBtn / vec3(0.135, 0.135, 0.095)) * 0.10 - 0.10;
  d = smin(d, dBtn, 0.024);

  return d * sc;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0022, -0.0022);
  return normalize(
    e.xyy * mapWallet(p + e.xyy) +
    e.yyx * mapWallet(p + e.yyx) +
    e.yxy * mapWallet(p + e.yxy) +
    e.xxx * mapWallet(p + e.xxx)
  );
}

// Luminous energy ramp: pitch obsidian core -> deep cobalt -> electric accent -> icy white peaks
vec3 energyToColor(float e, vec3 accent) {
  vec3 deepTint = accent * vec3(0.18, 0.36, 0.58);
  vec3 midTint = accent;
  vec3 hotTint = mix(accent, vec3(0.92, 0.99, 1.0), 0.78);

  vec3 col = mix(vec3(0.002, 0.005, 0.010), deepTint, smoothstep(0.0, 0.24, e));
  col = mix(col, midTint, smoothstep(0.18, 0.62, e));
  col = mix(col, hotTint, smoothstep(0.60, 1.15, e));
  col += vec3(0.96, 0.995, 1.0) * smoothstep(1.05, 1.65, e) * 0.58;
  return col;
}

vec3 shadeWallet(vec3 p, vec3 N, vec3 V, float stippleNoise) {
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(max(1.0 - ndotv, 0.0001), 2.55);
  float rimTight = pow(max(1.0 - ndotv, 0.0001), 5.0);

  // 1. Bottom-left luminous icy glow
  vec3 lBL = normalize(vec3(-0.62, -0.88, 0.32));
  float diffBL = max(dot(N, lBL), 0.0);
  float botEdgeMask = smoothstep(-0.18, -0.68, p.y);
  float botLeftHot = smoothstep(-0.08, -0.68, p.y) * smoothstep(0.20, -0.72, p.x);
  float glowBL = (pow(diffBL, 1.8) * 0.58 + botEdgeMask * 0.55 + botLeftHot * 0.98)
               * (0.38 + 0.62 * fresnel);

  // 2. Top-left corner & upper double-flap specular rim
  vec3 lTL = normalize(vec3(-0.55, 0.92, 0.36));
  vec3 hTL = normalize(lTL + V);
  float diffTL = max(dot(N, lTL), 0.0);
  float specTL = pow(max(dot(N, hTL), 0.0001), 30.0);
  float topEdgeMask = smoothstep(0.28, 0.66, p.y);
  float topLeftCorner = smoothstep(0.22, 0.60, p.y) * smoothstep(-0.08, -0.68, p.x);
  float glowTL = pow(diffTL, 2.3) * 0.44 * (0.25 + 0.75 * topEdgeMask)
               + specTL * 1.05
               + topLeftCorner * 0.70;

  // 3. Left spine curved sheen with subtle depth roll-off
  float spineMask = smoothstep(-0.42, -0.76, p.x);
  float spineDepthShade = 0.65 + 0.35 * smoothstep(-0.15, 0.25, p.z);
  float spineSheen = spineMask * spineDepthShade
                   * pow(max(dot(N, normalize(vec3(-0.82, 0.05, 0.55))), 0.0001), 1.8) * 0.36;

  // 4. Bottom-right & right edge rim
  vec3 lRB = normalize(vec3(0.82, -0.52, -0.15));
  float diffRB = max(dot(N, lRB), 0.0);
  float botRightMask = smoothstep(0.0, -0.68, p.y) * smoothstep(0.05, 0.72, p.x);
  float glowRB = pow(diffRB, 2.2) * 0.42 * fresnel + botRightMask * (0.30 + 0.55 * fresnel);

  // 5. Clasp top ridge & sculpted button dome crescent specular
  float claspMask = smoothstep(0.08, 0.24, p.x)
                  * smoothstep(0.26, 0.40, p.z)
                  * smoothstep(-0.32, -0.16, p.y)
                  * smoothstep(0.22, 0.06, p.y);
  float claspTop = claspMask * pow(max(N.y, 0.0), 2.0) * 1.38;

  float btnDist = length(p.xy - vec2(0.26, -0.06));
  float btnMask = smoothstep(0.19, 0.08, btnDist) * smoothstep(0.36, 0.46, p.z);
  vec3 lBtn = normalize(vec3(-0.52, 0.68, 0.52));
  vec3 hBtn = normalize(lBtn + V);
  float btnCrescent = btnMask * (
    pow(max(dot(N, lBtn), 0.0), 2.8) * 1.05 +
    pow(max(dot(N, hBtn), 0.0001), 20.0) * 1.45
  );
  float claspOuter = claspMask * smoothstep(0.55, 0.85, p.x) * (0.32 + 0.48 * fresnel);

  float energy = fresnel * 0.32
               + rimTight * 0.38
               + glowBL * 0.96
               + glowTL * 0.82
               + spineSheen
               + glowRB * 0.64
               + claspTop
               + btnCrescent
               + claspOuter;

  // Deep velvety pitch-black front face core
  float frontCore = smoothstep(
    0.56,
    0.14,
    length((p.xy - vec2(-0.06, 0.05)) * vec2(0.92, 1.05))
  ) * smoothstep(0.18, 0.35, p.z) * (1.0 - claspMask);
  energy *= (1.0 - frontCore * 0.92);

  // Tactile click/keyboard activation luminous rim pulse
  energy *= (1.0 + uPulse * 0.36);
  energy *= uGlow;

  // Fine stippled frosted surface grain concentrated in mid-tone falloffs
  if (uGrain > 0.001) {
    float midBand = smoothstep(0.05, 0.28, energy) * (1.0 - smoothstep(0.75, 1.25, energy));
    energy = max(0.0, energy + stippleNoise * uGrain * (0.25 + 1.25 * midBand));
  }

  return energyToColor(energy, uAccent);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);

  // Perspective camera matching exact 3/4 isometric-like reference composition
  vec3 ro = vec3(-3.12, 1.36, 5.42);
  vec3 ta = vec3(0.04, -0.22, 0.0);

  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);

  float focal = 2.15;
  vec3 rd = normalize(uv.x * uu + uv.y * vv + focal * ww);

  float t = 0.0;
  float minDist = 10.0;
  bool hit = false;

  for (int i = 0; i < 68; i++) {
    vec3 p = ro + rd * t;
    float d = mapWallet(p);
    minDist = min(minDist, d);
    if (d < 0.0016) {
      hit = true;
      break;
    }
    if (t > 12.0) break;
    t += d * 0.9;
  }

  float stippleNoise = hash12(gl_FragCoord.xy + vec2(17.3, 41.7)) - 0.5;

  vec3 col = vec3(0.0);
  float alpha = uShowBackdrop > 0.5 ? 1.0 : 0.0;

  // Subtle atmospheric cyan halo hugging the outer silhouette
  float halo = exp(-max(minDist, 0.0) * 18.0) * 0.08 * uGlow;
  col += uAccent * halo;
  if (uShowBackdrop < 0.5) {
    alpha = max(alpha, clamp(halo * 2.5, 0.0, 1.0));
  }

  if (hit) {
    vec3 p = ro + rd * t;
    vec3 N = calcNormal(p);
    col = shadeWallet(p, N, -rd, stippleNoise);
    alpha = 1.0;
  } else if (uReflection > 0.001 && rd.y < -0.001) {
    // Artifact-free multi-depth diffused mirror reflection on pure black floor
    float floorY = -0.715;
    float tFloor = (floorY - ro.y) / rd.y;
    if (tFloor > 0.0 && tFloor < 16.0) {
      vec3 pf = ro + rd * tFloor;
      vec3 reflDir = normalize(vec3(rd.x, -rd.y, rd.z));
      float invRy = 1.0 / max(reflDir.y, 0.14);

      float rAccum = 0.0;
      rAccum += 0.36 * exp(-max(mapWallet(pf + reflDir * (0.06 * invRy)), 0.0) * 5.8);
      rAccum += 0.30 * exp(-max(mapWallet(pf + reflDir * (0.22 * invRy)), 0.0) * 3.8);
      rAccum += 0.20 * exp(-max(mapWallet(pf + reflDir * (0.48 * invRy)), 0.0) * 2.6);
      rAccum += 0.14 * exp(-max(mapWallet(pf + reflDir * (0.82 * invRy)), 0.0) * 1.9);

      float distFromWallet = max(mapWallet(vec3(pf.x, floorY + 0.06, pf.z)), 0.0);
      float vFade = exp(-distFromWallet * 1.35) * smoothstep(2.65, 0.15, length(pf.xz - vec2(0.0, 0.1)));
      float blWeight = 0.48 + 0.88 * smoothstep(0.35, -0.72, pf.x);
      float reflMask = rAccum * vFade * blWeight;

      vec3 reflTint = uAccent * vec3(0.40, 0.72, 0.96) * (0.60 + 0.65 * smoothstep(0.25, 0.85, reflMask));
      vec3 reflCol = reflTint * (reflMask * 0.65 * uGlow);
      reflCol = max(vec3(0.0), reflCol + stippleNoise * 0.007 * reflMask);

      vec3 finalRefl = reflCol * uReflection;
      col += finalRefl;
      if (uShowBackdrop < 0.5) {
        float lum = max(finalRefl.r, max(finalRefl.g, finalRefl.b));
        alpha = max(alpha, clamp(lum * 2.4, 0.0, 1.0));
      }
    }
  }

  // ACES filmic tone mapping
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = clamp(col, 0.0, 1.0);
  col = pow(max(col, vec3(0.0)), vec3(0.96));

  gl_FragColor = vec4(col, alpha);
}
`;

function hexToRgbNormalized(hex: string): [number, number, number] {
  const cleaned = hex.trim().replace(/^#/, '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return [0.16, 0.68, 0.98];
  }

  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [r, g, b];
}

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

export const LuminousWallet3D = React.forwardRef<HTMLDivElement, LuminousWallet3DProps>(
  (
    {
      size = 420,
      accentColor = '#29adfa',
      glowIntensity = 1.0,
      grainAmount = 0.11,
      reflectionOpacity = 0.85,
      interactive = true,
      tiltStrength = 1.0,
      showBackdrop = true,
      ariaLabel = 'Luminous 3D glowing wallet icon',
      onClick,
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const rawId = React.useId();
    const safeId = React.useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);

    const containerRef = React.useRef<HTMLDivElement | null>(null);
    const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
    const [webglUnavailable, setWebglUnavailable] = React.useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);
    const [isPressed, setIsPressed] = React.useState(false);

    const stateRef = React.useRef({
      targetTiltX: 0,
      targetTiltY: 0,
      currentTiltX: 0,
      currentTiltY: 0,
      pulse: 0,
      accent: hexToRgbNormalized(accentColor),
      glow: glowIntensity,
      grain: grainAmount,
      reflection: reflectionOpacity,
      showBackdrop: showBackdrop ? 1 : 0,
      reducedMotion: false,
      rafId: 0 as number | null,
      renderFn: null as (() => void) | null,
    });

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        containerRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    React.useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => {
        setPrefersReducedMotion(mq.matches);
        stateRef.current.reducedMotion = mq.matches;
        if (mq.matches) {
          stateRef.current.targetTiltX = 0;
          stateRef.current.targetTiltY = 0;
          stateRef.current.currentTiltX = 0;
          stateRef.current.currentTiltY = 0;
          stateRef.current.pulse = 0;
          stateRef.current.renderFn?.();
        }
      };
      update();
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }, []);

    React.useEffect(() => {
      const s = stateRef.current;
      s.accent = hexToRgbNormalized(accentColor);
      s.glow = Math.max(0.2, Math.min(2.2, glowIntensity));
      s.grain = Math.max(0, Math.min(0.6, grainAmount));
      s.reflection = Math.max(0, Math.min(1.5, reflectionOpacity));
      s.showBackdrop = showBackdrop ? 1 : 0;
      s.renderFn?.();
    }, [accentColor, glowIntensity, grainAmount, reflectionOpacity, showBackdrop]);

    React.useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
      });

      if (!gl) {
        setWebglUnavailable(true);
        return;
      }

      const vShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
      const fShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
      if (!vShader || !fShader) {
        if (vShader) gl.deleteShader(vShader);
        if (fShader) gl.deleteShader(fShader);
        setWebglUnavailable(true);
        return;
      }

      const program = gl.createProgram();
      if (!program) {
        gl.deleteShader(vShader);
        gl.deleteShader(fShader);
        setWebglUnavailable(true);
        return;
      }

      gl.attachShader(program, vShader);
      gl.attachShader(program, fShader);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        gl.deleteShader(vShader);
        gl.deleteShader(fShader);
        setWebglUnavailable(true);
        return;
      }

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const posLoc = gl.getAttribLocation(program, 'aPosition');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      const uResolution = gl.getUniformLocation(program, 'uResolution');
      const uTilt = gl.getUniformLocation(program, 'uTilt');
      const uPulse = gl.getUniformLocation(program, 'uPulse');
      const uAccent = gl.getUniformLocation(program, 'uAccent');
      const uGlow = gl.getUniformLocation(program, 'uGlow');
      const uGrain = gl.getUniformLocation(program, 'uGrain');
      const uReflection = gl.getUniformLocation(program, 'uReflection');
      const uShowBackdrop = gl.getUniformLocation(program, 'uShowBackdrop');

      const drawFrame = () => {
        const s = stateRef.current;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);

        gl.uniform2f(uResolution, canvas.width, canvas.height);
        gl.uniform2f(uTilt, s.currentTiltX, s.currentTiltY);
        gl.uniform1f(uPulse, s.pulse);
        gl.uniform3f(uAccent, s.accent[0], s.accent[1], s.accent[2]);
        gl.uniform1f(uGlow, s.glow);
        gl.uniform1f(uGrain, s.grain);
        gl.uniform1f(uReflection, s.reflection);
        gl.uniform1f(uShowBackdrop, s.showBackdrop);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      const stepAnimation = () => {
        const s = stateRef.current;
        s.rafId = null;

        const lerpFactor = 0.14;
        s.currentTiltX += (s.targetTiltX - s.currentTiltX) * lerpFactor;
        s.currentTiltY += (s.targetTiltY - s.currentTiltY) * lerpFactor;
        s.pulse *= 0.88;

        const settled =
          Math.abs(s.targetTiltX - s.currentTiltX) < 0.0008 &&
          Math.abs(s.targetTiltY - s.currentTiltY) < 0.0008 &&
          s.pulse < 0.002;

        if (settled) {
          s.currentTiltX = s.targetTiltX;
          s.currentTiltY = s.targetTiltY;
          s.pulse = 0;
          drawFrame();
          return;
        }

        drawFrame();
        s.rafId = window.requestAnimationFrame(stepAnimation);
      };

      const scheduleRender = () => {
        const s = stateRef.current;
        if (s.rafId === null) {
          s.rafId = window.requestAnimationFrame(stepAnimation);
        }
      };

      stateRef.current.renderFn = scheduleRender;

      const syncSize = () => {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        drawFrame();
      };

      syncSize();

      const observer =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
      observer?.observe(container);

      return () => {
        observer?.disconnect();
        if (stateRef.current.rafId !== null) {
          window.cancelAnimationFrame(stateRef.current.rafId);
          stateRef.current.rafId = null;
        }
        stateRef.current.renderFn = null;
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vShader);
        gl.deleteShader(fShader);
      };
    }, []);

    const handlePointerMove = React.useCallback(
      (event: React.PointerEvent<HTMLDivElement>) => {
        if (!interactive || prefersReducedMotion || tiltStrength <= 0) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
        const clampedStrength = Math.max(0, Math.min(2, tiltStrength));

        stateRef.current.targetTiltX = nx * 0.24 * clampedStrength;
        stateRef.current.targetTiltY = -ny * 0.18 * clampedStrength;
        stateRef.current.renderFn?.();
      },
      [interactive, prefersReducedMotion, tiltStrength]
    );

    const handlePointerLeave = React.useCallback(() => {
      if (!interactive) return;
      stateRef.current.targetTiltX = 0;
      stateRef.current.targetTiltY = 0;
      setIsPressed(false);
      stateRef.current.renderFn?.();
    }, [interactive]);

    const triggerPulse = React.useCallback(() => {
      if (!interactive || prefersReducedMotion) return;
      stateRef.current.pulse = 1.0;
      stateRef.current.renderFn?.();
    }, [interactive, prefersReducedMotion]);

    const handleClick = React.useCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        if (!interactive) return;
        triggerPulse();
        onClick?.(event);
      },
      [interactive, triggerPulse, onClick]
    );

    const handleKeyDown = React.useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (!interactive) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setIsPressed(true);
          triggerPulse();
          onClick?.(event);
        }
      },
      [interactive, triggerPulse, onClick]
    );

    const handleKeyUp = React.useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
          setIsPressed(false);
        }
      },
      []
    );

    const resolvedSize = Math.max(96, Math.min(960, size));

    return (
      <div
        ref={setRefs}
        role={interactive ? 'button' : 'img'}
        tabIndex={interactive ? 0 : undefined}
        aria-label={ariaLabel}
        aria-pressed={interactive ? isPressed : undefined}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={() => interactive && setIsPressed(true)}
        onPointerUp={() => interactive && setIsPressed(false)}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        className={cn(
          'relative inline-flex aspect-square select-none items-center justify-center overflow-hidden rounded-3xl tabular-nums text-foreground dark:text-foreground',
          showBackdrop
            ? 'bg-black ring-1 ring-border dark:bg-black dark:ring-border'
            : 'bg-transparent',
          interactive &&
            'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          className
        )}
        style={{
          width: `${resolvedSize}px`,
          maxWidth: '100%',
          ...style,
        }}
        {...rest}
      >
        {!webglUnavailable ? (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="block h-full w-full"
          />
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            className="h-full w-full"
            fill="none"
          >
            <defs>
              <linearGradient
                id={`wallet-rim-${safeId}`}
                x1="28%"
                y1="20%"
                x2="78%"
                y2="82%"
              >
                <stop offset="0%" stopColor="#e0fbff" />
                <stop offset="32%" stopColor={accentColor} />
                <stop offset="72%" stopColor="#02182b" />
                <stop offset="100%" stopColor={accentColor} />
              </linearGradient>
              <linearGradient
                id={`wallet-refl-${safeId}`}
                x1="50%"
                y1="0%"
                x2="50%"
                y2="100%"
              >
                <stop offset="0%" stopColor={accentColor} stopOpacity={reflectionOpacity * 0.5} />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </linearGradient>
            </defs>
            {showBackdrop && <rect width="240" height="240" fill="#000000" />}
            <rect
              x="66"
              y="162"
              width="104"
              height="48"
              rx="18"
              fill={`url(#wallet-refl-${safeId})`}
            />
            <rect
              x="62"
              y="56"
              width="112"
              height="104"
              rx="24"
              fill="#03070d"
              stroke={`url(#wallet-rim-${safeId})`}
              strokeWidth="6"
            />
            <rect
              x="126"
              y="96"
              width="58"
              height="34"
              rx="14"
              fill="#04111f"
              stroke={accentColor}
              strokeWidth="4"
            />
            <circle cx="144" cy="113" r="6" fill="#d8f8ff" />
          </svg>
        )}
      </div>
    );
  }
);

LuminousWallet3D.displayName = 'LuminousWallet3D';

export const component = LuminousWallet3D;
export const Component = LuminousWallet3D;
export default LuminousWallet3D;