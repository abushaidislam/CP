'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export type GradientPresetId = 'sky' | 'mint' | 'midnight';
export type SectionMode = 'auto' | GradientPresetId;
export type CardThemeMode = 'auto' | 'light' | 'dark';

export interface ExpertShortItem {
  id: string;
  brand: string;
  title: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  /** Starting phase offset in seconds (0..6) for staggered section harmony */
  phaseOffset?: number;
}

export interface SteppedGradientCardProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  brand?: string;
  title?: string;
  authorName?: string;
  authorRole?: string;
  authorAvatar?: string;
  activePreset?: GradientPresetId;
  onPresetChange?: (preset: GradientPresetId) => void;
  autoPlay?: boolean;
  speed?: number;
  bands?: number;
  phaseOffset?: number;
  theme?: CardThemeMode;
  showEmblem?: boolean;
}

export interface SteppedGradientSectionProps
  extends React.HTMLAttributes<HTMLElement> {
  /** Compact eyebrow label shown next to the green square indicator */
  eyebrow?: string;
  /** Section heading */
  heading?: string;
  /** Short subtitle displayed beside or below the section header */
  subtitle?: string;
  /** Array of editorial short cards rendered in the tight 2-column grid */
  items?: ExpertShortItem[];
  /** Enable continuous 6-second stepped-band gradient loops */
  autoPlay?: boolean;
  /** Playback speed multiplier (default 1 = 6.0s loop) */
  speed?: number;
  /** Number of horizontal stepped bands per card (default 10) */
  bands?: number;
  /** Visual surface theme */
  theme?: CardThemeMode;
  /** Show synchronized kinetic orbital emblems */
  showEmblem?: boolean;
  /** Show compact mode switcher in section header */
  showControls?: boolean;
}

export const DEFAULT_EXPERT_SHORTS: ExpertShortItem[] = [
  {
    id: 'expert-shorts',
    brand: 'Nuvora',
    title: 'Expert Shorts',
    authorName: 'Soren Lindqvist',
    authorRole: 'CTO, Nuvora',
    authorAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&h=240&q=85',
    phaseOffset: 0.15,
  },
  {
    id: 'systems-design',
    brand: 'Nuvora',
    title: 'Systems Design',
    authorName: 'Elena Vance',
    authorRole: 'VP Engineering, Nuvora',
    authorAvatar:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&h=240&q=85',
    phaseOffset: 2.25,
  },
  {
    id: 'optical-shaders',
    brand: 'Nuvora',
    title: 'Optical Shaders',
    authorName: 'Marcus Chen',
    authorRole: 'Principal Graphics Lead',
    authorAvatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&h=240&q=85',
    phaseOffset: 3.95,
  },
  {
    id: 'motion-craft',
    brand: 'Nuvora',
    title: 'Motion Craft',
    authorName: 'Clara Moreau',
    authorRole: 'Head of Design Systems',
    authorAvatar:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=240&h=240&q=85',
    phaseOffset: 4.85,
  },
];

const PRESET_ORDER: GradientPresetId[] = ['sky', 'mint', 'midnight'];
const MODE_OPTIONS: { id: SectionMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'sky', label: 'Sky' },
  { id: 'mint', label: 'Mint' },
  { id: 'midnight', label: 'Midnight' },
];
const CYCLE_DURATION_SEC = 6.0;

function presetToCycleTime(preset: GradientPresetId): number {
  if (preset === 'mint') return 2.35;
  if (preset === 'midnight') return 4.02;
  return 0.25;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_bands;
uniform vec2 u_pointer;
uniform float u_hover;

vec3 srgbToLinear(vec3 c) {
  return pow(max(c, 0.0), vec3(2.2));
}

vec3 linearToSrgb(vec3 c) {
  return pow(max(c, 0.0), vec3(1.0 / 2.2));
}

vec3 linearToOklab(vec3 c) {
  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;
  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;
  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  float l_ = pow(max(l, 1e-6), 1.0 / 3.0);
  float m_ = pow(max(m, 1e-6), 1.0 / 3.0);
  float s_ = pow(max(s, 1e-6), 1.0 / 3.0);
  return vec3(
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
  );
}

vec3 oklabToLinear(vec3 c) {
  float l_ = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m_ = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s_ = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  float l = l_ * l_ * l_;
  float m = m_ * m_ * m_;
  float s = s_ * s_ * s_;
  return vec3(
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  );
}

vec3 mixOklab(vec3 srgbA, vec3 srgbB, float t) {
  vec3 a = linearToOklab(srgbToLinear(srgbA));
  vec3 b = linearToOklab(srgbToLinear(srgbB));
  return linearToSrgb(clamp(oklabToLinear(mix(a, b, clamp(t, 0.0, 1.0))), 0.0, 1.0));
}

float easeInOutCubic(float t) {
  float x = clamp(t, 0.0, 1.0);
  return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) * 0.5;
}

float easeOutQuart(float t) {
  float x = clamp(t, 0.0, 1.0);
  return 1.0 - pow(1.0 - x, 4.0);
}

float ign(vec2 p) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(p, magic.xy)));
}

vec3 sampleSky(float u, float yNorm) {
  vec3 l = vec3(0.396, 0.624, 1.000);
  vec3 m = vec3(0.490, 0.710, 0.996);
  vec3 r = vec3(0.580, 0.776, 0.996);
  vec3 base = u < 0.5 ? mixOklab(l, m, u * 2.0) : mixOklab(m, r, (u - 0.5) * 2.0);
  float swell = sin((u * 1.4 - yNorm * 0.35) * 3.14159) * 0.025;
  return clamp(base + vec3(swell * 0.6, swell * 0.8, swell), 0.0, 1.0);
}

vec3 sampleMint(float u, float yNorm) {
  vec3 l = vec3(0.322, 0.894, 0.431);
  vec3 m = vec3(0.514, 0.941, 0.506);
  vec3 r = vec3(0.675, 0.988, 0.576);
  vec3 base = u < 0.5 ? mixOklab(l, m, u * 2.0) : mixOklab(m, r, (u - 0.5) * 2.0);
  float swell = sin((u * 1.3 + yNorm * 0.3) * 3.14159) * 0.02;
  return clamp(base + vec3(swell * 0.5, swell, swell * 0.4), 0.0, 1.0);
}

vec3 sampleMidnight(float u, float yNorm) {
  vec3 l = vec3(0.118, 0.282, 0.616);
  vec3 m = vec3(0.063, 0.145, 0.341);
  vec3 r = vec3(0.012, 0.039, 0.106);
  vec3 base = u < 0.5 ? mixOklab(l, m, u * 2.0) : mixOklab(m, r, (u - 0.5) * 2.0);
  float depth = (1.0 - abs(yNorm - 0.5) * 2.0) * 0.025;
  return clamp(base + vec3(depth * 0.4, depth * 0.6, depth * 1.2), 0.0, 1.0);
}

void main() {
  float yTop = 1.0 - v_uv.y;
  float bands = max(4.0, floor(u_bands + 0.5));
  float bandIdx = min(bands - 1.0, floor(yTop * bands));
  float bandLocalY = fract(yTop * bands);
  float rowNorm = bands > 1.0 ? bandIdx / (bands - 1.0) : 0.5;

  float pointerRowDist = abs(rowNorm - (1.0 - u_pointer.y));
  float slatRefract = u_hover * (u_pointer.x - 0.5) * 0.09 * exp(-pointerRowDist * 3.2);
  float u = clamp(v_uv.x + slatRefract, 0.0, 1.0);

  float slatContour = (0.5 - abs(bandLocalY - 0.5)) * 0.018;
  float tSec = mod(u_time, 6.0);

  vec3 skyCol = sampleSky(u, rowNorm);
  vec3 mintCol = sampleMint(u, rowNorm);
  vec3 midCol = sampleMidnight(u, rowNorm);
  vec3 emeraldFront = vec3(0.035, 0.875, 0.314);
  vec3 royalBridge = vec3(0.145, 0.345, 0.820);
  vec3 vividEmerald = vec3(0.004, 0.898, 0.302);

  vec3 col = skyCol;
  float transitionEnergy = 0.0;

  if (tSec < 0.65) {
    col = skyCol;
  } else if (tSec < 2.05) {
    float localT = (tSec - 0.65) / 1.40;
    float delay = (1.0 - rowNorm) * 0.42;
    float p = easeInOutCubic((localT - delay) / 0.58);
    float edge = 1.0 - p;
    float feather = 0.30;
    float blend = easeInOutCubic((u - (edge - feather * 0.5)) / feather);
    vec3 mixed = mixOklab(skyCol, mintCol, blend);
    float frontGlow = sin(blend * 3.14159);
    col = mixOklab(mixed, emeraldFront, frontGlow * 0.42);
    transitionEnergy = sin(p * 3.14159);
  } else if (tSec < 2.65) {
    col = mintCol;
  } else if (tSec < 4.05) {
    float localT = (tSec - 2.65) / 1.40;
    float delay = rowNorm * 0.42;
    float p = easeInOutCubic((localT - delay) / 0.58);
    float edge = 1.0 - p;
    float feather = 0.32;
    float blend = easeInOutCubic((u - (edge - feather * 0.5)) / feather);
    vec3 mixed = mixOklab(mintCol, midCol, blend);
    float bridgeGlow = sin(blend * 3.14159);
    col = mixOklab(mixed, royalBridge, bridgeGlow * 0.52);
    transitionEnergy = sin(p * 3.14159);
  } else if (tSec < 5.75) {
    float centerDist = abs(rowNorm - 0.5) * 2.0;

    float greenT = (tSec - 4.05) / 0.95;
    float greenDelay = centerDist * 0.38;
    float greenP = easeOutQuart((greenT - greenDelay) / 0.62);
    float greenEdge = 1.0 - greenP;

    float skyT = (tSec - 4.65) / 1.05;
    float skyDelay = centerDist * 0.34;
    float skyP = easeInOutCubic((skyT - skyDelay) / 0.66);
    float skyEdge = 1.0 - skyP;

    float pxWidth = 1.5 / max(u_resolution.x, 1.0);
    float greenMask = smoothstep(greenEdge - pxWidth, greenEdge + pxWidth, u);
    vec3 withEmerald = mix(midCol, vividEmerald, greenMask);

    float skyFeather = 0.22;
    float skyBlend = easeInOutCubic((u - (skyEdge - skyFeather * 0.5)) / skyFeather);
    col = mixOklab(withEmerald, skyCol, skyBlend);

    float rim = sin(skyBlend * 3.14159) * greenMask;
    col = clamp(col + vec3(0.05, 0.12, 0.14) * rim, 0.0, 1.0);
    transitionEnergy = max(sin(greenP * 3.14159), sin(skyP * 3.14159));
  } else {
    col = skyCol;
  }

  float contourStrength = 0.35 + transitionEnergy * 0.65 + u_hover * 0.45;
  col += vec3(slatContour * contourStrength);

  if (u_hover > 0.001) {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    float d = length((v_uv - u_pointer) * aspect);
    float glow = exp(-d * 3.4) * 0.075 * u_hover;
    col += vec3(glow);
  }

  float dither = (ign(gl_FragCoord.xy) - 0.5) * (1.8 / 255.0);
  col = clamp(col + vec3(dither), 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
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

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function easeInOutCubicJS(t: number): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

interface EmblemFrameState {
  isDarkCorner: boolean;
  morph: number;
  spinDeg: number;
  meridianRx: number;
  equatorRy: number;
}

function computeEmblemState(tSec: number): EmblemFrameState {
  const t =
    ((tSec % CYCLE_DURATION_SEC) + CYCLE_DURATION_SEC) % CYCLE_DURATION_SEC;
  const isDarkCorner = t >= 2.85 && t < 4.55;

  let morph = 0;
  if (t >= 1.1 && t < 1.7) {
    morph = easeInOutCubicJS((t - 1.1) / 0.6);
  } else if (t >= 1.7 && t < 2.75) {
    morph = 1;
  } else if (t >= 2.75 && t < 3.1) {
    morph = 1 - easeInOutCubicJS((t - 2.75) / 0.35);
  } else if (t >= 4.2 && t < 4.75) {
    morph = easeInOutCubicJS((t - 4.2) / 0.55);
  } else if (t >= 4.75 && t < 5.65) {
    morph = 1;
  } else if (t >= 5.65) {
    morph = 1 - easeInOutCubicJS((t - 5.65) / 0.35);
  }

  const phase = (t / CYCLE_DURATION_SEC) * Math.PI * 4;
  return {
    isDarkCorner,
    morph,
    spinDeg: (phase * 180) / Math.PI,
    meridianRx: Math.max(2.6, Math.abs(Math.sin(phase * 0.9)) * 12.5),
    equatorRy: Math.max(3.0, Math.abs(Math.cos(phase * 0.9)) * 14.5),
  };
}

export const SteppedGradientCard = forwardRef<
  HTMLElement,
  SteppedGradientCardProps
>(function SteppedGradientCard(
  {
    brand = 'Nuvora',
    title = 'Expert Shorts',
    authorName = 'Soren Lindqvist',
    authorRole = 'CTO, Nuvora',
    authorAvatar = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&h=240&q=85',
    activePreset,
    onPresetChange,
    autoPlay = true,
    speed = 1,
    bands = 10,
    phaseOffset = 0,
    theme = 'auto',
    showEmblem = true,
    className,
    ...rest
  },
  ref
) {
  const headingId = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion() ?? false;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const emblemGroupRef = useRef<SVGGElement | null>(null);
  const globeGroupRef = useRef<SVGGElement | null>(null);
  const atomGroupRef = useRef<SVGGElement | null>(null);
  const equatorEllipseRef = useRef<SVGEllipseElement | null>(null);
  const meridianEllipseRef = useRef<SVGEllipseElement | null>(null);

  const initialTime = activePreset
    ? presetToCycleTime(activePreset)
    : ((phaseOffset % CYCLE_DURATION_SEC) + CYCLE_DURATION_SEC) %
      CYCLE_DURATION_SEC;

  const manualTargetTime = useMotionValue(initialTime);
  const smoothManualTime = useSpring(manualTargetTime, {
    stiffness: 65,
    damping: 18,
    mass: 1.1,
  });

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const hoverTarget = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, { stiffness: 180, damping: 26 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 180, damping: 26 });
  const smoothHover = useSpring(hoverTarget, { stiffness: 200, damping: 28 });

  const timeRef = useRef<number>(initialTime);
  const isSteppingRef = useRef<boolean>(false);
  const stepEndTimeRef = useRef<number>(0);

  const [internalPresetIndex, setInternalPresetIndex] = useState<number>(0);
  const [imgError, setImgError] = useState<boolean>(false);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  const safeBands = Math.max(4, Math.min(24, Math.round(bands)));
  const safeSpeed = Math.max(0.25, Math.min(3, speed));
  const isControlled = activePreset !== undefined;
  const currentPreset: GradientPresetId = isControlled
    ? activePreset
    : PRESET_ORDER[internalPresetIndex];

  useEffect(() => {
    if (isControlled && activePreset) {
      const target = presetToCycleTime(activePreset);
      if (prefersReducedMotion) {
        manualTargetTime.jump(target);
        smoothManualTime.jump(target);
        timeRef.current = target;
      } else {
        const cur =
          ((timeRef.current % CYCLE_DURATION_SEC) + CYCLE_DURATION_SEC) %
          CYCLE_DURATION_SEC;
        const forwardTarget = target >= cur ? target : target + CYCLE_DURATION_SEC;
        manualTargetTime.jump(cur);
        smoothManualTime.jump(cur);
        manualTargetTime.set(forwardTarget);
      }
    }
  }, [
    isControlled,
    activePreset,
    prefersReducedMotion,
    manualTargetTime,
    smoothManualTime,
  ]);

  useEffect(() => {
    setImgError(false);
  }, [authorAvatar]);

  const syncEmblemDom = useCallback((tSec: number) => {
    const state = computeEmblemState(tSec);
    const group = emblemGroupRef.current;
    if (group) {
      group.setAttribute('stroke', state.isDarkCorner ? '#FFFFFF' : '#0B0B0C');
    }
    const globe = globeGroupRef.current;
    if (globe) {
      const gOpacity = Math.max(0, 1 - state.morph * 2);
      const gScale = 1 - state.morph * 0.16;
      globe.setAttribute('opacity', gOpacity.toFixed(3));
      globe.setAttribute(
        'transform',
        `rotate(${(state.spinDeg * 0.45).toFixed(2)}) scale(${gScale.toFixed(3)})`
      );
    }
    if (equatorEllipseRef.current) {
      equatorEllipseRef.current.setAttribute('ry', state.equatorRy.toFixed(2));
    }
    if (meridianEllipseRef.current) {
      meridianEllipseRef.current.setAttribute('rx', state.meridianRx.toFixed(2));
    }
    const atom = atomGroupRef.current;
    if (atom) {
      const aOpacity = Math.max(0, (state.morph - 0.5) * 2);
      const aScale = 0.88 + aOpacity * 0.12;
      const aRot = Math.sin((state.spinDeg * Math.PI) / 360) * 14;
      atom.setAttribute('opacity', aOpacity.toFixed(3));
      atom.setAttribute(
        'transform',
        `rotate(${aRot.toFixed(2)}) scale(${aScale.toFixed(3)})`
      );
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext('webgl', {
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      }) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const program = createProgram(gl);
    if (!program) {
      setWebglFailed(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const bandsLoc = gl.getUniformLocation(program, 'u_bands');
    const ptrLoc = gl.getUniformLocation(program, 'u_pointer');
    const hoverLoc = gl.getUniformLocation(program, 'u_hover');

    gl.useProgram(program);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (tSec: number) => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.round(width * dpr);
      const bh = Math.round(height * dpr);

      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
        gl.viewport(0, 0, bw, bh);
      }

      gl.uniform2f(resLoc, bw, bh);
      gl.uniform1f(timeLoc, tSec);
      gl.uniform1f(bandsLoc, safeBands);
      gl.uniform2f(ptrLoc, smoothPointerX.get(), smoothPointerY.get());
      gl.uniform1f(hoverLoc, smoothHover.get());
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (showEmblem) {
        syncEmblemDom(tSec);
      }
    };

    const shouldAutoCycle = autoPlay && !prefersReducedMotion && !isControlled;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (prefersReducedMotion) {
        timeRef.current = presetToCycleTime(currentPreset);
        draw(timeRef.current);
        return;
      }

      if (isControlled || !shouldAutoCycle) {
        timeRef.current = smoothManualTime.get();
        draw(timeRef.current);
      } else if (isSteppingRef.current) {
        const currentSpring = smoothManualTime.get();
        timeRef.current = currentSpring;
        draw(timeRef.current);
        if (Math.abs(currentSpring - stepEndTimeRef.current) < 0.025) {
          isSteppingRef.current = false;
          timeRef.current = stepEndTimeRef.current % CYCLE_DURATION_SEC;
        }
      } else {
        timeRef.current =
          (timeRef.current + dt * safeSpeed) % CYCLE_DURATION_SEC;
        draw(timeRef.current);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    draw(timeRef.current);
    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    const ro = new ResizeObserver(() => draw(timeRef.current));
    ro.observe(canvas);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [
    autoPlay,
    prefersReducedMotion,
    isControlled,
    currentPreset,
    safeBands,
    safeSpeed,
    showEmblem,
    smoothManualTime,
    smoothPointerX,
    smoothPointerY,
    smoothHover,
    syncEmblemDom,
  ]);

  const handleStepPreset = useCallback(() => {
    const currentT =
      ((timeRef.current % CYCLE_DURATION_SEC) + CYCLE_DURATION_SEC) %
      CYCLE_DURATION_SEC;
    let nextPreset: GradientPresetId;
    let targetForwardT: number;

    if (isControlled) {
      const nextIdx =
        (PRESET_ORDER.indexOf(currentPreset) + 1) % PRESET_ORDER.length;
      nextPreset = PRESET_ORDER[nextIdx];
      onPresetChange?.(nextPreset);
      return;
    }

    if (currentT < 1.8) {
      nextPreset = 'mint';
      targetForwardT = 2.35;
    } else if (currentT < 3.6) {
      nextPreset = 'midnight';
      targetForwardT = 4.02;
    } else {
      nextPreset = 'sky';
      targetForwardT = 6.25;
    }

    setInternalPresetIndex(PRESET_ORDER.indexOf(nextPreset));
    if (prefersReducedMotion) {
      const wrapped = targetForwardT % CYCLE_DURATION_SEC;
      timeRef.current = wrapped;
      manualTargetTime.jump(wrapped);
      smoothManualTime.jump(wrapped);
    } else {
      manualTargetTime.jump(currentT);
      smoothManualTime.jump(currentT);
      stepEndTimeRef.current = targetForwardT;
      isSteppingRef.current = true;
      manualTargetTime.set(targetForwardT);
    }
    onPresetChange?.(nextPreset);
  }, [
    currentPreset,
    isControlled,
    onPresetChange,
    prefersReducedMotion,
    manualTargetTime,
    smoothManualTime,
  ]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerX.set((e.clientX - rect.left) / rect.width);
      pointerY.set(1 - (e.clientY - rect.top) / rect.height);
    },
    [pointerX, pointerY]
  );

  const handlePointerEnter = useCallback(() => {
    hoverTarget.set(1);
  }, [hoverTarget]);

  const handlePointerLeave = useCallback(() => {
    hoverTarget.set(0);
    pointerX.set(0.5);
    pointerY.set(0.5);
  }, [hoverTarget, pointerX, pointerY]);

  const surfaceClasses =
    theme === 'light'
      ? 'bg-[#F7F5F3] text-[#141414]'
      : theme === 'dark'
        ? 'bg-[#141416] text-[#F5F5F5]'
        : 'bg-[#F7F5F3] text-[#141414] dark:bg-card dark:text-card-foreground';

  const roleClasses =
    theme === 'light'
      ? 'text-[#525252]'
      : theme === 'dark'
        ? 'text-[#A1A1AA]'
        : 'text-[#525252] dark:text-muted-foreground';

  const avatarFallbackClasses =
    theme === 'light'
      ? 'bg-[#FFFFFF] text-[#141414]'
      : theme === 'dark'
        ? 'bg-[#27272A] text-[#F5F5F5]'
        : 'bg-[#FFFFFF] text-[#141414] dark:bg-muted dark:text-foreground';

  const fallbackGradientStyle: React.CSSProperties | undefined = webglFailed
    ? {
        background:
          currentPreset === 'mint'
            ? 'linear-gradient(90deg, #52E46E 0%, #ACFC93 100%)'
            : currentPreset === 'midnight'
              ? 'linear-gradient(90deg, #1E489D 0%, #030A1B 100%)'
              : 'linear-gradient(90deg, #659FFF 0%, #94C6FE 100%)',
      }
    : undefined;

  return (
    <article
      ref={ref}
      aria-labelledby={headingId}
      className={cn(
        'relative w-full overflow-hidden rounded-xl border border-border shadow-sm',
        'grid grid-cols-1 sm:grid-cols-[52%_48%] sm:aspect-[3/2]',
        className
      )}
      {...rest}
    >
      {/* Left Editorial Panel */}
      <div
        className={cn(
          'flex flex-col justify-between p-5 sm:p-6 min-h-[210px] sm:min-h-0',
          surfaceClasses
        )}
      >
        <header>
          <h3
            id={headingId}
            className="font-sans tabular-nums text-[24px] sm:text-[28px] lg:text-[30px] font-normal leading-[1.12] tracking-[-0.025em]"
          >
            <span className="block">{brand}</span>
            <span className="block">{title}</span>
          </h3>
        </header>

        <footer className="mt-6 sm:mt-0 flex items-end gap-3">
          <div
            className={cn(
              'relative h-[74px] w-[74px] sm:h-[80px] sm:w-[80px] shrink-0 overflow-hidden rounded-[3px]',
              avatarFallbackClasses
            )}
          >
            {authorAvatar && !imgError ? (
              <img
                src={authorAvatar}
                alt={authorName}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover object-top grayscale contrast-[1.08]"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-medium tracking-tight">
                {getInitials(authorName)}
              </div>
            )}
          </div>

          <div className="min-w-0 pb-0.5 tabular-nums">
            <p className="truncate text-[13px] font-medium leading-[1.3] tracking-[-0.01em]">
              {authorName}
            </p>
            <p className={cn('truncate text-[11px] leading-[1.35]', roleClasses)}>
              {authorRole}
            </p>
          </div>
        </footer>
      </div>

      {/* Right WebGL Stepped-Band Gradient Panel */}
      <button
        type="button"
        onClick={handleStepPreset}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        aria-label={`Stepped gradient surface (${currentPreset} preset). Activate to glide to next gradient phase.`}
        style={fallbackGradientStyle}
        className="group relative block h-[200px] sm:h-full w-full cursor-pointer overflow-hidden border-0 p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        {!webglFailed && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="block h-full w-full"
          />
        )}

        {showEmblem && (
          <svg
            aria-hidden="true"
            viewBox="-24 -24 48 48"
            className="pointer-events-none absolute right-4 top-4 h-9 w-9 sm:right-5 sm:top-5 sm:h-10 sm:w-10"
          >
            <g
              ref={emblemGroupRef}
              fill="none"
              stroke="#0B0B0C"
              strokeWidth="2.35"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transition: 'stroke 240ms ease' }}
            >
              <g ref={globeGroupRef} opacity="1">
                <circle cx="0" cy="0" r="17.5" />
                <ellipse
                  ref={equatorEllipseRef}
                  cx="0"
                  cy="0"
                  rx="17.5"
                  ry="11"
                />
                <ellipse
                  ref={meridianEllipseRef}
                  cx="0"
                  cy="0"
                  rx="8"
                  ry="17.5"
                  transform="rotate(24)"
                />
              </g>

              <g ref={atomGroupRef} opacity="0">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="18.5"
                  ry="7.8"
                  transform="rotate(45)"
                />
                <ellipse
                  cx="0"
                  cy="0"
                  rx="18.5"
                  ry="7.8"
                  transform="rotate(-45)"
                />
              </g>
            </g>
          </svg>
        )}
      </button>
    </article>
  );
});

SteppedGradientCard.displayName = 'SteppedGradientCard';

export const SteppedGradientSection = forwardRef<
  HTMLElement,
  SteppedGradientSectionProps
>(function SteppedGradientSection(
  {
    eyebrow = 'Gradients',
    heading = 'Expert Shorts',
    subtitle = 'Click any gradient panel to spring-glide across phases, or sync the entire showcase.',
    items = DEFAULT_EXPERT_SHORTS,
    autoPlay = true,
    speed = 1,
    bands = 10,
    theme = 'auto',
    showEmblem = true,
    showControls = true,
    className,
    ...rest
  },
  ref
) {
  const sectionHeadingId = useId().replace(/:/g, '');
  const pillId = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [mode, setMode] = useState<SectionMode>('auto');

  const textPrimary =
    theme === 'light'
      ? 'text-[#141414]'
      : theme === 'dark'
        ? 'text-[#F5F5F5]'
        : 'text-foreground';

  const textMuted =
    theme === 'light'
      ? 'text-[#525252]'
      : theme === 'dark'
        ? 'text-[#A1A1AA]'
        : 'text-muted-foreground';

  const trackBg =
    theme === 'light'
      ? 'bg-[#EAE8E4] border-[#DCD9D3]'
      : theme === 'dark'
        ? 'bg-[#18181B] border-[#27272A]'
        : 'bg-muted border-border';

  const activePillBg =
    theme === 'light'
      ? 'bg-[#FFFFFF] text-[#141414]'
      : theme === 'dark'
        ? 'bg-[#27272A] text-[#F5F5F5]'
        : 'bg-card text-foreground';

  return (
    <section
      ref={ref}
      aria-labelledby={sectionHeadingId}
      className={cn(
        'w-full max-w-[1360px] mx-auto px-3 sm:px-5 py-3 sm:py-4',
        className
      )}
      {...rest}
    >
      {/* Compact Editorial Header */}
      <div className="mb-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-[2px] bg-[#01E54D]"
            />
            <span
              className={cn(
                'font-sans text-xs font-medium tracking-[-0.01em]',
                textPrimary
              )}
            >
              {eyebrow}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2
              id={sectionHeadingId}
              className={cn(
                'font-sans tabular-nums text-xl sm:text-2xl font-medium tracking-[-0.025em]',
                textPrimary
              )}
            >
              {heading}
            </h2>
            {subtitle && (
              <p className={cn('text-xs sm:text-[13px] leading-snug', textMuted)}>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {showControls && (
          <div
            role="radiogroup"
            aria-label="Gradient section preset mode"
            className={cn(
              'inline-flex w-fit shrink-0 items-center rounded-lg border p-0.5',
              trackBg
            )}
          >
            {MODE_OPTIONS.map((opt) => {
              const isSelected = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setMode(opt.id)}
                  className={cn(
                    'relative rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected ? textPrimary : textMuted
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId={`stepped-pill-${pillId}`}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className={cn(
                        'absolute inset-0 rounded-md shadow-sm',
                        activePillBg
                      )}
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tight 2-Column Editorial Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {items.map((item, idx) => (
          <SteppedGradientCard
            key={item.id}
            brand={item.brand}
            title={item.title}
            authorName={item.authorName}
            authorRole={item.authorRole}
            authorAvatar={item.authorAvatar}
            activePreset={mode === 'auto' ? undefined : mode}
            onPresetChange={(next) => {
              if (mode !== 'auto') {
                setMode(next);
              }
            }}
            autoPlay={autoPlay && mode === 'auto'}
            speed={speed}
            bands={bands}
            phaseOffset={item.phaseOffset ?? idx * 1.5}
            theme={theme}
            showEmblem={showEmblem}
          />
        ))}
      </div>
    </section>
  );
});

SteppedGradientSection.displayName = 'SteppedGradientSection';

export const component = SteppedGradientSection;
export const Component = SteppedGradientSection;
export default SteppedGradientSection;
