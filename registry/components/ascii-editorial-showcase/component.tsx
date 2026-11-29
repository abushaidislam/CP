"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(" ");
}

export interface AsciiFireCanvasProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Brand name whose letters are woven into the mid-density ASCII flame ramp and optional top bar */
  brandName?: string;
  /** Flame height and heat intensity (0.25 to 1.0) */
  intensity?: number;
  /** Animation speed multiplier for flame rise and turbulence (0.2 to 2.5) */
  speed?: number;
  /** Toggle the minimal top metadata bar (brand, live clock, pause toggle) */
  showHeader?: boolean;
  /** Optional interactive pointer wind/heat stoking */
  interactive?: boolean;
  /** Color theme: "dark" matches the pure black reference, "light" renders ink-on-paper, "auto" follows Tailwind dark mode */
  theme?: "dark" | "light" | "auto";
  /** Optional custom characters appended to the dense flame core */
  customCharset?: string;
}

function formatEditorialDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatEditorialTime(date: Date): string {
  const hours24 = date.getHours();
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const mins = String(date.getMinutes()).padStart(2, "0");
  const secs = String(date.getSeconds()).padStart(2, "0");
  return `${hours12}:${mins}:${secs} ${suffix}`;
}

// Fast deterministic 2D value noise for organic turbulent flame pockets
function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmFire(x: number, y: number): number {
  let value = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    value += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.48;
  }
  return value;
}

export const AsciiEditorialShowcase = forwardRef<
  HTMLDivElement,
  AsciiFireCanvasProps
>(function AsciiEditorialShowcase(
  {
    brandName = "NUVORA",
    intensity = 0.72,
    speed = 1,
    showHeader = true,
    interactive = true,
    theme = "dark",
    customCharset,
    className,
    style,
    ...rest
  },
  forwardedRef
) {
  const uid = useId().replace(/:/g, "");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, active: false });
  const riseRef = useRef(0.12);

  const [now, setNow] = useState<Date>(() => new Date());
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Respect prefers-reduced-motion without requiring external animation libs
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Live 1-second clock when header is visible
  useEffect(() => {
    if (!showHeader) return;
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [showHeader]);

  // Build ASCII density ramp weaving the brand letters into the mid-hot flame body
  const ramp = useMemo(() => {
    if (customCharset && customCharset.length >= 4) {
      return ` ${customCharset}`;
    }
    const cleanBrand = brandName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    const brandGlyphs = cleanBrand.length > 0 ? cleanBrand : "NUVORA";
    return ` .:-=+*\\/${brandGlyphs}###`;
  }, [brandName, customCharset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const clampedIntensity = Math.max(0.25, Math.min(1, intensity));
    const clampedSpeed = Math.max(0.2, Math.min(2.5, speed));

    const resolveIsDark = () => {
      if (theme === "dark") return true;
      if (theme === "light") return false;
      if (typeof document !== "undefined") {
        return document.documentElement.classList.contains("dark");
      }
      return true;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const drawFrame = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      if (!paused && !reducedMotion) {
        time += dt * clampedSpeed;
        riseRef.current = Math.min(1, riseRef.current + dt * 0.55);
      } else if (reducedMotion) {
        riseRef.current = 1;
      }

      const parent = canvas.parentElement;
      if (!parent) return;
      const width = parent.clientWidth;
      const height = parent.clientHeight;

      const isDark = resolveIsDark();
      ctx.fillStyle = isDark ? "#000000" : "#FAFAFA";
      ctx.fillRect(0, 0, width, height);

      const cellW = width < 520 ? 6.4 : 7.3;
      const cellH = width < 520 ? 10 : 11;
      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);

      ctx.font = `500 ${cellH - 1}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = "top";

      // Smooth cubic ease-out rise on initial mount (matches video 00:00 -> 00:01.5)
      const easedRise = 1 - Math.pow(1 - riseRef.current, 3);
      const effectiveReach = (0.28 + clampedIntensity * 0.64) * easedRise;
      const ptr = pointerRef.current;

      for (let r = 0; r < rows; r++) {
        // ny = 0 at bottom fire bed, 1 at top edge
        const ny = (rows - 1 - r) / Math.max(1, rows - 1);
        if (ny > effectiveReach + 0.24) continue;

        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols - 1);

          // Upward-advected turbulent fBm fire plume field
          const sway = Math.sin(ny * 5.5 - time * 2.4 + nx * 4.0) * 0.14 * ny;
          const baseNoise = fbmFire(
            (nx + sway) * 6.8,
            ny * 4.2 - time * 2.15
          );
          const detailNoise = smoothNoise(
            nx * 18.0 + Math.sin(time * 1.4) * 0.8,
            ny * 12.0 - time * 4.3
          );

          // Multi-plume horizontal modulation creating distinct licking flame peaks
          const plumeMask =
            0.55 +
            0.25 * Math.sin(nx * 10.5 + time * 0.55) +
            0.2 * Math.cos(nx * 17.3 - time * 0.82 + 1.1);

          // Interactive pointer stoking & draft boost
          let pointerHeat = 0;
          if (interactive && ptr.active) {
            const dx = nx - ptr.x;
            const dy = ny - (1 - ptr.y);
            const distSq = dx * dx * 18 + dy * dy * 10;
            pointerHeat = Math.exp(-distSq) * 0.34;
          }

          // Vertical cooling gradient with turbulent inner pockets
          const verticalFalloff = ny / Math.max(0.08, effectiveReach * plumeMask);
          const rawHeat =
            1.16 -
            verticalFalloff +
            (baseNoise - 0.44) * 0.92 +
            (detailNoise - 0.5) * 0.34 +
            pointerHeat;

          // Sparse floating sparks above flame tips
          if (rawHeat <= 0.08) {
            if (
              rawHeat > -0.14 &&
              detailNoise > 0.89 &&
              baseNoise > 0.56
            ) {
              ctx.fillStyle = isDark
                ? "rgba(255,255,255,0.62)"
                : "rgba(20,20,20,0.58)";
              ctx.fillText(detailNoise > 0.94 ? ":" : ".", c * cellW, r * cellH);
            }
            continue;
          }

          const heat = Math.max(0, Math.min(1, rawHeat));
          const charIdx = Math.min(
            ramp.length - 1,
            Math.max(1, Math.floor(heat * (ramp.length - 1)))
          );
          const ch = ramp[charIdx];
          if (ch === " ") continue;

          const alpha = 0.42 + heat * 0.58;
          ctx.fillStyle = isDark
            ? `rgba(255,255,255,${alpha.toFixed(2)})`
            : `rgba(18,18,18,${alpha.toFixed(2)})`;
          ctx.fillText(ch, c * cellW, r * cellH);
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [ramp, intensity, speed, paused, reducedMotion, interactive, theme]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!interactive) return;
      const rect = e.currentTarget.getBoundingClientRect();
      pointerRef.current = {
        x: (e.clientX - rect.left) / Math.max(1, rect.width),
        y: (e.clientY - rect.top) / Math.max(1, rect.height),
        active: true,
      };
    },
    [interactive]
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
  }, []);

  const displayBrand = brandName.trim() || "NUVORA";
  const formattedDate = formatEditorialDate(now);
  const formattedTime = formatEditorialTime(now);

  const rootThemeClass =
    theme === "dark"
      ? "bg-black text-white"
      : theme === "light"
        ? "bg-[#FAFAFA] text-neutral-900"
        : "bg-[#FAFAFA] text-neutral-900 dark:bg-black dark:text-white";

  const headerMutedClass =
    theme === "dark"
      ? "text-neutral-400"
      : theme === "light"
        ? "text-neutral-500"
        : "text-neutral-500 dark:text-neutral-400";

  return (
    <div
      ref={forwardedRef}
      id={`ascii-fire-${uid}`}
      role="region"
      aria-label={`${displayBrand} procedural ASCII fire effect`}
      style={style}
      className={cn(
        "relative flex h-full min-h-[420px] w-full flex-col overflow-hidden antialiased select-none",
        rootThemeClass,
        className
      )}
      {...rest}
    >
      {showHeader && (
        <header className="relative z-10 flex w-full items-center justify-between px-4 py-3 sm:px-5 sm:py-3.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.06em]">
          <span className="font-medium">{displayBrand}</span>

          <time
            dateTime={now.toISOString()}
            className={cn("tabular-nums", headerMutedClass)}
          >
            {formattedDate}{" "}
            <span className="mx-1 opacity-50">&middot;</span> {formattedTime}
          </time>

          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            aria-pressed={paused}
            aria-label={
              paused ? "Resume ASCII fire animation" : "Pause ASCII fire animation"
            }
            title={paused ? "Resume fire" : "Pause fire"}
            className={cn(
              "inline-flex items-center justify-center px-1 py-0.5 transition-opacity hover:opacity-100 opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
            )}
          >
            <span>[{paused ? " " : "·"}]</span>
          </button>
        </header>
      )}

      <div className="relative flex-1 w-full">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          aria-hidden="true"
          className="block h-full w-full"
        />
      </div>
    </div>
  );
});

AsciiEditorialShowcase.displayName = "AsciiEditorialShowcase";

export { AsciiEditorialShowcase as component, AsciiEditorialShowcase as Component };
export default AsciiEditorialShowcase;
