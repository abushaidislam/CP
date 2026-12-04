"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {
  LeatherWalletWidget,
  type WalletAccountCard,
} from "@/components/ui/component";

const settings = {
  stripeBalance: 84500,
  paypalBalance: 35500,
  currencySymbol: "$",
  balanceLabel: "Total Balance",
  interactive: true,
  showCents: false,
  leatherFinish: "pebbled",
};

type LeatherFinish = "pebbled" | "matte" | "obsidian";

const VALID_FINISHES: LeatherFinish[] = ["pebbled", "matte", "obsidian"];

const VERTEX_SHADER = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform float uDark;

  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0));
    float b = dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
    float c = dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
    float d = dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float silkField(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(0.0, 0.0) + t * 0.12),
      fbm(p + vec2(5.2, 1.3) - t * 0.09)
    );
    vec2 r = vec2(
      fbm(p + 2.35 * q + vec2(1.7, 9.2) + t * 0.08),
      fbm(p + 2.35 * q + vec2(8.3, 2.8) - t * 0.07)
    );
    return fbm(p + 1.85 * r);
  }

  vec3 acesToneMap(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float dither(vec2 fragCoord) {
    return fract(sin(dot(fragCoord, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uRes.xy;
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 1.65;

    // Gentle pointer parallax
    vec2 mouseShift = (uMouse - 0.5) * vec2(aspect, 1.0) * 0.22;
    p += mouseShift;

    float t = uTime * 0.55;
    float f = silkField(p, t);

    // Analytical surface normal from field derivative for crisp specular silk ridges
    float eps = 0.028;
    float fx = silkField(p + vec2(eps, 0.0), t) - f;
    float fy = silkField(p + vec2(0.0, eps), t) - f;
    vec3 normal = normalize(vec3(-fx * 4.2, -fy * 4.2, 1.0));

    vec3 lightDir = normalize(vec3(0.35 + mouseShift.x * 1.4, 0.55 + mouseShift.y * 1.2, 1.0));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);

    float diff = clamp(dot(normal, lightDir), 0.0, 1.0);
    float spec = pow(clamp(dot(normal, halfVec), 0.0, 1.0), 26.0);
    float ridge = smoothstep(0.08, 0.65, abs(f));

    // Radial center studio spotlight behind wallet
    float distCenter = length((uv - vec2(0.5, 0.46)) * vec2(aspect * 0.82, 1.0));
    float spotlight = exp(-distCenter * distCenter * 2.4);

    // Dark Mode Palette: Deep Obsidian + Stripe Indigo + Cobalt Silk Specular
    vec3 darkBase = vec3(0.022, 0.025, 0.038);
    vec3 darkMid = vec3(0.055, 0.068, 0.135);
    vec3 darkIndigo = vec3(0.24, 0.29, 0.72);
    vec3 darkCyan = vec3(0.10, 0.38, 0.66);

    vec3 colDark = mix(darkBase, darkMid, smoothstep(-0.45, 0.45, f));
    colDark = mix(colDark, darkIndigo, smoothstep(0.05, 0.68, f) * (0.42 + 0.35 * spotlight));
    colDark += darkCyan * smoothstep(-0.6, -0.05, f) * 0.22 * spotlight;
    colDark *= 0.82 + 0.34 * diff;
    colDark += vec3(0.55, 0.64, 1.0) * spec * (0.28 + 0.22 * ridge);
    colDark += vec3(0.18, 0.22, 0.52) * spotlight * 0.22;

    // Light Mode Palette: Warm Alabaster + Champagne Silk + Whisper Indigo
    vec3 lightBase = vec3(0.955, 0.942, 0.918);
    vec3 lightPearl = vec3(0.905, 0.888, 0.855);
    vec3 lightIndigo = vec3(0.76, 0.79, 0.96);
    vec3 lightChampagne = vec3(0.92, 0.85, 0.76);

    vec3 colLight = mix(lightBase, lightPearl, smoothstep(-0.45, 0.45, f));
    colLight = mix(colLight, lightIndigo, smoothstep(0.08, 0.72, f) * (0.24 + 0.16 * spotlight));
    colLight = mix(colLight, lightChampagne, smoothstep(-0.65, -0.08, f) * 0.28);
    colLight *= 0.94 + 0.09 * diff;
    colLight += vec3(1.0, 0.995, 0.985) * spec * 0.26;
    colLight += vec3(1.0, 0.99, 0.97) * spotlight * 0.12;

    vec3 color = mix(colLight, colDark, uDark);

    // Subtle vignette for studio focus
    float vig = 1.0 - smoothstep(0.45, 1.35, distCenter);
    color *= mix(0.84, 1.0, mix(0.55 + 0.45 * vig, vig, uDark));

    // ACES Filmic tone map (stronger in dark mode, gentle preserve in light mode)
    vec3 mappedDark = acesToneMap(color * 1.12);
    vec3 mappedLight = clamp(color, 0.0, 1.0);
    vec3 finalColor = mix(mappedLight, mappedDark, uDark);

    // Fine anti-banding dither
    finalColor += dither(gl_FragCoord.xy) * (1.5 / 255.0);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

function StudioShaderBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const probeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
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

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, "uTime");
    const uRes = gl.getUniformLocation(program, "uRes");
    const uMouse = gl.getUniformLocation(program, "uMouse");
    const uDark = gl.getUniformLocation(program, "uDark");

    const detectDark = () => {
      const probe = probeRef.current;
      if (!probe) return 1;
      const color = window.getComputedStyle(probe).color;
      // probe has text-black dark:text-white -> white rgb(255, 255, 255) means dark mode
      const match = color.match(/\d+/g);
      if (!match || match.length < 3) return 1;
      const lum = (Number(match[0]) + Number(match[1]) + Number(match[2])) / 3;
      return lum > 128 ? 1 : 0;
    };

    let targetDark = detectDark();
    let currentDark = targetDark;
    let targetMouseX = 0.5;
    let targetMouseY = 0.5;
    let mouseX = 0.5;
    let mouseY = 0.5;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    resize();

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const mo = new MutationObserver(() => {
      targetDark = detectDark();
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "style"],
    });

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetMouseX = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      targetMouseY = Math.min(
        1,
        Math.max(0, 1 - (e.clientY - rect.top) / rect.height)
      );
    };

    const parentEl = canvas.parentElement;
    parentEl?.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = reducedMotionQuery.matches
        ? 0.8
        : (now - start) * 0.001;

      mouseX += (targetMouseX - mouseX) * 0.06;
      mouseY += (targetMouseY - mouseY) * 0.06;
      currentDark += (targetDark - currentDark) * 0.1;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, mouseX, mouseY);
      gl.uniform1f(uDark, currentDark);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      mo.disconnect();
      parentEl?.removeEventListener("pointermove", onPointerMove);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <>
      <div
        ref={probeRef}
        aria-hidden="true"
        className="pointer-events-none sr-only text-black dark:text-white"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </>
  );
}

export default function LeatherWalletWidgetDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const stripeBalance =
    typeof config.stripeBalance === "number" &&
    Number.isFinite(config.stripeBalance)
      ? Math.max(0, config.stripeBalance)
      : settings.stripeBalance;

  const paypalBalance =
    typeof config.paypalBalance === "number" &&
    Number.isFinite(config.paypalBalance)
      ? Math.max(0, config.paypalBalance)
      : settings.paypalBalance;

  const leatherFinish: LeatherFinish = VALID_FINISHES.includes(
    config.leatherFinish as LeatherFinish
  )
    ? (config.leatherFinish as LeatherFinish)
    : "pebbled";

  const cards: WalletAccountCard[] = useMemo(
    () => [
      {
        id: "stripe",
        name: "Stripe",
        balance: stripeBalance,
        accentColor: "#6372E8",
        textColor: "#FFFFFF",
        logo: "stripe",
        last4: "4821",
        status: "Connected",
      },
      {
        id: "paypal",
        name: "PayPal",
        balance: paypalBalance,
        accentColor: "#FFFFFF",
        textColor: "#0F172A",
        logo: "paypal",
        last4: "9034",
        status: "Verified",
      },
    ],
    [stripeBalance, paypalBalance]
  );

  return (
    <div className="relative flex min-h-[520px] w-full items-center justify-center overflow-hidden px-8 pt-16 pb-12 bg-[#F4F1EA] dark:bg-[#07080D]">
      <StudioShaderBackdrop />

      {/* Soft grounded studio floor shadow beneath the wallet */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-[1] contents"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 z-[1] h-12 w-[300px] rounded-full bg-black/20 blur-2xl dark:bg-black/75"
      />

      <div className="relative z-10">
        <LeatherWalletWidget
          cards={cards}
          currencySymbol={config.currencySymbol || "$"}
          balanceLabel={config.balanceLabel || "Total Balance"}
          interactive={Boolean(config.interactive)}
          showCents={Boolean(config.showCents)}
          leatherFinish={leatherFinish}
        />
      </div>
    </div>
  );
}