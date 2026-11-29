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
  /** Brand name whose letters are organically mixed into the bright mid-flame ASCII body */
  brandName?: string;
  /** Flame reach and thermal energy (0.25 to 1.0) */
  intensity?: number;
  /** Simulation tick speed multiplier (0.25 to 2.5) */
  speed?: number;
  /** Optional minimal top metadata bar (brand, live clock, pause toggle) */
  showHeader?: boolean;
  /** Enable interactive pointer wind & heat stoking */
  interactive?: boolean;
  /** Color theme: "dark" matches the pure black reference, "light" renders ink-on-paper, "auto" follows Tailwind dark mode */
  theme?: "dark" | "light" | "auto";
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

// Fast integer hash for crisp organic glyph mixing (eliminates horizontal alphabet banding)
function fastHash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const SPARK_CHARS = [".", ".", ":", "."];
const WISP_CHARS = [".", ":", "/", "\\", "-", ":"];
const EDGE_CHARS = ["/", "\\", "+", "*", "=", ":", "/", "\\"];

export const AsciiEditorialShowcase = forwardRef<
  HTMLDivElement,
  AsciiFireCanvasProps
>(function AsciiEditorialShowcase(
  {
    brandName = "NUVORA",
    intensity = 0.72,
    speed = 1,
    showHeader = false,
    interactive = true,
    theme = "dark",
    className,
    style,
    ...rest
  },
  forwardedRef
) {
  const uid = useId().replace(/:/g, "");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1, y: -1, active: false });

  const [now, setNow] = useState<Date>(() => new Date());
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!showHeader) return;
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [showHeader]);

  const brandPool = useMemo(() => {
    const letters = brandName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .split("");
    return letters.length > 0 ? letters : ["N", "U", "V", "O", "R", "A"];
  }, [brandName]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let accumulator = 0;
    let tickCount = 0;
    let simTime = 0;
    let riseProgress = reducedMotion ? 1 : 0.08;

    const clampedIntensity = Math.max(0.25, Math.min(1, intensity));
    const clampedSpeed = Math.max(0.25, Math.min(2.5, speed));

    let cols = 0;
    let rows = 0;
    let cellW = 7.2;
    let cellH = 11.2;
    let heat = new Float32Array(0);
    let nextHeat = new Float32Array(0);

    const resolveIsDark = () => {
      if (theme === "dark") return true;
      if (theme === "light") return false;
      if (typeof document !== "undefined") {
        return document.documentElement.classList.contains("dark");
      }
      return true;
    };

    const allocateGrid = (width: number, height: number) => {
      // Responsive monospace cell sizing across mobile, tablet, desktop, and 4K
      if (width < 480) {
        cellW = 6.2;
        cellH = 9.8;
      } else if (width < 900) {
        cellW = 6.8;
        cellH = 10.6;
      } else if (width < 1500) {
        cellW = 7.3;
        cellH = 11.4;
      } else {
        cellW = 8.0;
        cellH = 12.4;
      }

      const newCols = Math.max(24, Math.ceil(width / cellW));
      const newRows = Math.max(18, Math.ceil(height / cellH));

      if (newCols !== cols || newRows !== rows) {
        cols = newCols;
        rows = newRows;
        heat = new Float32Array(cols * rows);
        nextHeat = new Float32Array(cols * rows);
      }
    };

    const stepFire = (dtStep: number) => {
      if (cols === 0 || rows === 0) return;

      tickCount += 1;
      simTime += dtStep;
      riseProgress = Math.min(1, riseProgress + dtStep * 0.72);

      const easedRise = 1 - Math.pow(1 - riseProgress, 3);
      // Target flame reach normalized to total grid rows so flames scale identically at any viewport height
      const targetReachRows = Math.max(
        8,
        rows * (0.24 + clampedIntensity * 0.62) * easedRise
      );
      const baseCooling = 1.08 / targetReachRows;

      const ptr = pointerRef.current;
      const ptrCol = ptr.active ? Math.floor(ptr.x * cols) : -1;
      const ptrRow = ptr.active ? Math.floor(ptr.y * rows) : -1;

      // 1. Seed bottom 2 rows with turbulent, shifting hot pockets (irregular multi-plume fire bed)
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const plumeWave =
          0.52 +
          0.22 * Math.sin(nx * 14.5 + simTime * 1.45) +
          0.16 * Math.cos(nx * 29.0 - simTime * 2.1 + 0.8) +
          0.12 * Math.sin(nx * 47.0 + simTime * 3.2);

        const flicker = fastHash(c, tickCount, 11);
        const bedHeat = Math.min(
          1,
          Math.max(0.28, (plumeWave * 0.82 + flicker * 0.42) * easedRise)
        );

        const bottomIdx = (rows - 1) * cols + c;
        heat[bottomIdx] = bedHeat;

        if (rows > 2) {
          const aboveIdx = (rows - 2) * cols + c;
          heat[aboveIdx] = Math.max(
            heat[aboveIdx] * 0.45,
            bedHeat * (0.82 + fastHash(c, tickCount, 23) * 0.24)
          );
        }
      }

      // 2. Interactive pointer heat injection & updraft stoking
      if (interactive && ptr.active && ptrCol >= 0 && ptrRow >= 0) {
        const radius = Math.max(3, Math.floor(cols * 0.045));
        for (let dy = -radius; dy <= radius; dy++) {
          const r = ptrRow + dy;
          if (r < 2 || r >= rows) continue;
          for (let dx = -radius; dx <= radius; dx++) {
            const c = ptrCol + dx;
            if (c < 0 || c >= cols) continue;
            const d2 = dx * dx + dy * dy;
            if (d2 <= radius * radius) {
              const boost = (1 - d2 / (radius * radius)) * 0.65;
              const idx = r * cols + c;
              heat[idx] = Math.min(1, Math.max(heat[idx], boost));
            }
          }
        }
      }

      // 3. Upward cellular advection with stochastic lateral scatter & turbulent cooling pockets
      for (let r = 0; r < rows - 1; r++) {
        const heightRatio = (rows - 1 - r) / Math.max(1, rows - 1);
        for (let c = 0; c < cols; c++) {
          const rndWind = fastHash(c, r, tickCount * 3 + 7);
          const rndDecay = fastHash(c, r, tickCount * 5 + 19);

          // Subtle horizontal sway + stochastic flame lick direction (-1, 0, +1)
          const breeze = Math.sin(simTime * 1.1 + r * 0.12) * 0.22;
          let srcCol = c;
          if (rndWind + breeze < 0.31) srcCol = c - 1;
          else if (rndWind + breeze > 0.69) srcCol = c + 1;

          // Pull flames slightly toward pointer when hovering nearby
          if (interactive && ptr.active && ptrCol >= 0) {
            const distC = ptrCol - c;
            const distR = ptrRow - r;
            if (Math.abs(distC) < cols * 0.14 && Math.abs(distR) < rows * 0.25) {
              if (rndWind > 0.55) {
                srcCol += distC > 0 ? -1 : 1;
              }
            }
          }

          if (srcCol < 0) srcCol = 0;
          else if (srcCol >= cols) srcCol = cols - 1;

          const below = heat[(r + 1) * cols + srcCol];
          const belowCenter = heat[(r + 1) * cols + c];
          const below2 =
            r + 2 < rows ? heat[(r + 2) * cols + c] : belowCenter;

          // Weighted upward advection preserves sharp jagged tongues while keeping dark inner eddies
          const advected = below * 0.62 + belowCenter * 0.24 + below2 * 0.14;

          // Non-uniform turbulent cooling creates hollow pockets and crackling tips
          const eddyPocket =
            Math.sin(c * 0.28 + simTime * 1.8) *
            Math.cos(r * 0.24 - simTime * 2.6);
          const cooling =
            baseCooling *
            (0.45 + rndDecay * 1.25 + (eddyPocket > 0.35 ? 0.55 : 0)) *
            (1 + heightRatio * 0.45);

          const v = advected - cooling;
          nextHeat[r * cols + c] = v > 0.015 ? v : 0;
        }
      }

      // Preserve bottom row in nextHeat and swap buffers
      for (let c = 0; c < cols; c++) {
        nextHeat[(rows - 1) * cols + c] = heat[(rows - 1) * cols + c];
      }
      const tmp = heat;
      heat = nextHeat;
      nextHeat = tmp;
    };

    const renderGrid = () => {
      const parent = canvas.parentElement;
      if (!parent || cols === 0 || rows === 0) return;
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      const isDark = resolveIsDark();

      ctx.fillStyle = isDark ? "#000000" : "#FAFAFA";
      ctx.fillRect(0, 0, width, height);

      ctx.font = `500 ${Math.round(cellH - 1.5)}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = "top";

      const glyphTick = Math.floor(tickCount / 2);

      for (let r = 0; r < rows; r++) {
        const py = r * cellH;
        const rowOffset = r * cols;

        for (let c = 0; c < cols; c++) {
          const h = heat[rowOffset + c];
          if (h < 0.065) continue;

          const pick = fastHash(c, r, glyphTick);
          let ch = " ";
          let alpha = 1;

          if (h < 0.15) {
            // Sparse drifting sparks above the flame tips
            if (pick < 0.58) continue;
            ch = SPARK_CHARS[Math.floor(pick * SPARK_CHARS.length) % SPARK_CHARS.length];
            alpha = 0.52 + h * 1.8;
          } else if (h < 0.30) {
            // Wispy outer flame tendrils
            if (pick < 0.14) continue;
            ch = WISP_CHARS[Math.floor(pick * WISP_CHARS.length) % WISP_CHARS.length];
            alpha = 0.62 + h * 1.1;
          } else if (h < 0.50) {
            // Flickering flame edges (/, \, +, *, =)
            ch = EDGE_CHARS[Math.floor(pick * EDGE_CHARS.length) % EDGE_CHARS.length];
            alpha = 0.78 + h * 0.4;
          } else if (h < 0.76) {
            // Bright turbulent flame body: organically mixed brand letters + structural slashes
            if (pick < 0.16) {
              ch = pick < 0.08 ? "/" : "\\";
            } else if (pick < 0.24) {
              ch = "*";
            } else {
              const bIdx =
                Math.floor(fastHash(c, r, glyphTick + 97) * brandPool.length) %
                brandPool.length;
              ch = brandPool[bIdx];
            }
            alpha = 0.92;
          } else {
            // White-hot core pockets at the base (# blocks with occasional brand glyph)
            if (pick < 0.78) {
              ch = "#";
            } else {
              const bIdx =
                Math.floor(fastHash(c, r, glyphTick + 41) * brandPool.length) %
                brandPool.length;
              ch = brandPool[bIdx];
            }
            alpha = 1;
          }

          ctx.fillStyle = isDark
            ? `rgba(255,255,255,${Math.min(1, alpha).toFixed(2)})`
            : `rgba(18,18,18,${Math.min(1, alpha).toFixed(2)})`;
          ctx.fillText(ch, c * cellW, py);
        }
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (width <= 0 || height <= 0) return;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      allocateGrid(width, height);

      if (reducedMotion) {
        riseProgress = 1;
        for (let i = 0; i < 45; i++) {
          stepFire(1 / 28);
        }
        renderGrid();
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const fixedStep = 1 / 28; // Authentic ~28fps crisp ASCII cinema cadence

    const loop = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.08);
      lastTs = ts;

      if (!paused && !reducedMotion) {
        accumulator += dt * clampedSpeed;
        let steps = 0;
        while (accumulator >= fixedStep && steps < 3) {
          stepFire(fixedStep);
          accumulator -= fixedStep;
          steps += 1;
        }
        renderGrid();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    };

    if (!reducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [brandPool, intensity, speed, paused, reducedMotion, interactive, theme]);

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
        "relative flex h-full w-full min-h-[320px] flex-col overflow-hidden antialiased select-none",
        rootThemeClass,
        className
      )}
      {...rest}
    >
      {showHeader && (
        <header className="pointer-events-auto absolute inset-x-0 top-0 z-10 flex w-full items-center justify-between px-4 py-3 sm:px-6 sm:py-4 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.06em]">
          <span className="font-medium truncate max-w-[30%]">{displayBrand}</span>

          <time
            dateTime={now.toISOString()}
            className={cn("tabular-nums whitespace-nowrap", headerMutedClass)}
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
            className="inline-flex items-center justify-center px-1.5 py-0.5 opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
          >
            <span>[{paused ? " " : "·"}]</span>
          </button>
        </header>
      )}

      <div className="relative h-full w-full flex-1">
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
