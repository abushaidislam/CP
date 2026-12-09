"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe as GlobeIcon,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkspaceBentoTheme = "auto" | "light" | "dark";

export interface BentoFileItem {
  name: string;
  body: string;
}

export interface WorkspaceBentoGridProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Color theme mode. Defaults to "auto" to follow the host light/dark mode. */
  theme?: WorkspaceBentoTheme;
  /** Enables continuous marquee scrolling and 3D globe rotation. */
  autoPlay?: boolean;
  /** Duration in seconds for one full file marquee cycle. */
  marqueeSpeed?: number;
  /** Multiplier for the 3D globe auto-rotation speed. */
  globeSpeed?: number;
  /** Custom file items displayed in the auto-save marquee and search palette. */
  files?: BentoFileItem[];
  /** Callback fired when a user clicks a card's "Learn more" CTA. */
  onCardAction?: (cardId: "files" | "search" | "multilingual" | "calendar") => void;
  /** Callback fired when a user selects a file in the Full Text Search palette. */
  onFileSelect?: (fileName: string) => void;
  /** Callback fired when a user picks a date in the Calendar card. */
  onDateSelect?: (date: Date) => void;
}

const DEFAULT_FILES: BentoFileItem[] = [
  {
    name: "bitcoin.pdf",
    body: "Bitcoin is a cryptocurrency invented in 2008 by an unknown person or group of people using the name Satoshi Nakamoto.",
  },
  {
    name: "finances.xlsx",
    body: "A spreadsheet or worksheet is a file made of rows and columns that help sort data, arrange data easily, and calculate numerical data.",
  },
  {
    name: "logo.svg",
    body: "Scalable Vector Graphics is an Extensible Markup Language-based vector image format for two-dimensional graphics with support for interactivity and animation.",
  },
  {
    name: "keys.gpg",
    body: "GPG keys are used to encrypt and decrypt email, files, directories, and whole disk partitions and to authenticate messages.",
  },
  {
    name: "seed.txt",
    body: "A seed phrase, seed recovery phrase or backup seed phrase is a list of words which store all the information needed to recover Bitcoin funds on-chain.",
  },
];

const DEFAULT_SEARCH_ITEMS = [
  "screenshot.png",
  "bitcoin.pdf",
  "finances.xlsx",
  "logo.svg",
  "keys.gpg",
  "seed.txt",
];

// High-resolution 180x90 (2-deg) equirectangular world landmass bitmask (base64-packed)
const WORLD_LAND_W = 180;
const WORLD_LAND_H = 90;
const WORLD_LAND_B64 =
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/wf//gAAAAAAAAAAAAAAAAAAAAAAAD/h///wAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAP///4AAAAAAAAAAAAAAAAAAAAAAAAAP///wAAAAAAAAD/4AAAAAAAAAAAAAAB///wAAAAAAAH///wAAAA" +
  "AAAAAPwA+Af//gAAAAAAD//////AAAAP//+AAA/wP//AAAP4AA////////8AAf/////AP4H/4AAA/8A+/////////4" +
  "A//////gD8D/A+AB+AP+/////////8Af/////wAYD+AAAD8A/+/////////wAP/////wGAD4AAAH4D///////////A" +
  "APwH///gH8AAAAAH4///////////4AAPAD///wH+AAAAGCx//////////BwAAAAA////n/AAAAHAD/////////8AwA" +
  "AAAAf/////wAAAbn///9//////8AgAAAAAP/////wAAAHf///5//////4AAAAAAAH/////4AAAB////h//////4AAA" +
  "AAAAD////8AAAAB////D//////wAAAAAAAD////+AAAAB//44H//////hAAAAAAAD////wAAAAfxvwAH//////DAAA" +
  "AAAAD////AAAAAfi3v/H/////+AAAAAAAAD///+AAAAAfATf/H/////EGAAAAAAAB///8AAAAAMGwP/H/////kMAAA" +
  "AAAAA///8AAAAAH+AA///////A4AAAAAAAAf//4AAAAAP/AA///////BAAAAAAAAAP//wAAAAAf//8///////gAAAA" +
  "AAAAAL/gQAAAAA///+/P/////AAAAAAAAAAF/AQAAAAB///+/j/////AAAAAAAAAAE+AAAAAAB////fwD///+AAAAA" +
  "AAAAAAeAAAAAAD////f+B///8gAAAAAAAAAAeAOAAAAD////v+A/z/AAAAAAAAAAAAPMBwAAAD////v8AfB+AAAAAA" +
  "AAAAAAD8AAAAAD////n4AeB+AgAAAAAAAAAAAPAAAAAD////3gAcAfAgAAAAAAAAAAADAAAAAD////4AAcAfAAAAAA" +
  "AAAAAAABBwAAAD/////gAMASAAAAAAAAAAAAAAX/AAAB/////gAIAQAYAAAAAAAAAAAAH/wAAA/////gACAAAAAAAA" +
  "AAAAAAAAH/4AAAMD///AAAAIGAAAAAAAAAAAAAH/8AAAAB//+AAAAkOAAAAAAAAAAAAAP/+AAAAB//4AAAAQeQAAAA" +
  "AAAAAAAAP//gAAAB//4AAAAYewAAAAAAAAAAAAP//4AAAB//wAAAAMOweAAAAAAAAAAAP//+AAAA//wAAAAEAAPAAA" +
  "AAAAAAAAP///AAAA//wAAAAA4AHgAAAAAAAAAAH///AAAA//wAAAAAAAAYAAAAAAAAAAH///AAAA//wAAAAAAAAAAA" +
  "AAAAAAAAD//+AAAA//wgAAAAABxAAAAAAAAAAAB//8AAAA//xgAAAAAHxAAAAAAAAAAAA//8AAAA//hgAAAAAP/gAA" +
  "AAAAAAAAAf/8AAAA//jAAAAAA//wAAAAAAAAAAAf/8AAAAf/DAAAAAD//4AAAAAAAAAAAf/wAAAAf/DAAAAAH//4AA" +
  "AAAAAAAAA//gAAAAf+AAAAAAH//8AAAAAAAAAAA//AAAAAP8AAAAAAH//8AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AA" +
  "AAAAAAAAA/+AAAAAH4AAAAAAH//8AAAAAAAAAAA/8AAAAAHwAAAAAAHwf8AAAAAAAAAAA/4AAAAAAAAAAAAAAAH4AA" +
  "AAAAAAAAB/wAAAAAAAAAAAAAAAB4AEAAAAAAAAB/AAAAAAAAAAAAAAAAAAAGAAAAAAAAB8AAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAB8AAAAAAAAAAAAAAAAAQAQAAAAAAAAB4AAAAAAAAAAAAAAAAAAAgAAAAAAAAB4AAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" +
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

interface GlobeMarker {
  lat: number;
  lon: number;
  size: number;
  phase: number;
}

const GLOBE_MARKERS: readonly GlobeMarker[] = [
  { lat: 37.77, lon: -122.41, size: 1.0, phase: 0.0 },
  { lat: 40.71, lon: -74.0, size: 1.1, phase: 0.7 },
  { lat: 51.5, lon: -0.12, size: 0.95, phase: 1.4 },
  { lat: 52.52, lon: 13.4, size: 0.9, phase: 2.1 },
  { lat: 30.04, lon: 31.23, size: 1.05, phase: 2.8 },
  { lat: 25.2, lon: 55.27, size: 0.9, phase: 3.4 },
  { lat: 19.07, lon: 72.87, size: 1.15, phase: 4.1 },
  { lat: 23.81, lon: 90.41, size: 0.95, phase: 4.7 },
  { lat: 35.67, lon: 139.65, size: 1.05, phase: 5.2 },
  { lat: 1.35, lon: 103.81, size: 0.9, phase: 0.4 },
  { lat: -23.55, lon: -46.63, size: 1.0, phase: 1.8 },
  { lat: -33.86, lon: 151.2, size: 0.95, phase: 2.5 },
  { lat: 6.52, lon: 3.37, size: 0.9, phase: 3.9 },
  { lat: -26.2, lon: 28.04, size: 0.85, phase: 5.6 },
];

interface SpherePoint {
  x: number;
  y: number;
  z: number;
}

function decodeLandBytes(): Uint8Array {
  if (typeof atob === "function") {
    const bin = atob(WORLD_LAND_B64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(0);
}

function isLandBit(bytes: Uint8Array, latDeg: number, lonDeg: number): boolean {
  if (bytes.length === 0) return false;
  const row = Math.min(
    WORLD_LAND_H - 1,
    Math.max(0, Math.floor(((90 - latDeg) / 180) * WORLD_LAND_H))
  );
  const col = Math.min(
    WORLD_LAND_W - 1,
    Math.max(0, Math.floor(((lonDeg + 180) / 360) * WORLD_LAND_W))
  );
  const idx = row * WORLD_LAND_W + col;
  return ((bytes[idx >> 3] >> (7 - (idx & 7))) & 1) === 1;
}

// Architectural COBE-style concentric latitude-ring dot matrix
function buildLandPoints(): SpherePoint[] {
  const bytes = decodeLandBytes();
  const points: SpherePoint[] = [];
  const latRings = 136;

  for (let i = 1; i < latRings; i++) {
    const latRad = Math.PI * (0.5 - i / latRings);
    const latDeg = (latRad * 180) / Math.PI;
    const cosLat = Math.cos(latRad);
    const sinLat = Math.sin(latRad);
    const ringCount = Math.max(1, Math.round(270 * cosLat));

    for (let j = 0; j < ringCount; j++) {
      const lonDeg = -180 + (j / ringCount) * 360;
      if (isLandBit(bytes, latDeg, lonDeg)) {
        const lonRad = (lonDeg * Math.PI) / 180;
        points.push({
          x: cosLat * Math.sin(lonRad),
          y: sinLat,
          z: cosLat * Math.cos(lonRad),
        });
      }
    }
  }
  return points;
}

function latLonToUnit(latDeg: number, lonDeg: number): SpherePoint {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.sin(lon),
    y: Math.sin(lat),
    z: cosLat * Math.cos(lon),
  };
}

function TextInputIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 4v16" />
      <path d="M9.5 4h5" />
      <path d="M9.5 20h5" />
      <path d="M8.5 8.5H5a1.5 1.5 0 0 0-1.5 1.5v4A1.5 1.5 0 0 0 5 15.5h3.5" />
      <path d="M15.5 8.5H19a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-3.5" />
    </svg>
  );
}

interface DottedGlobeProps {
  autoPlay: boolean;
  globeSpeed: number;
  reducedMotion: boolean;
  theme: WorkspaceBentoTheme;
}

function DottedGlobe({
  autoPlay,
  globeSpeed,
  reducedMotion,
  theme,
}: DottedGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef(-0.32); // Initial view facing Europe, Africa & Middle East
  const tiltRef = useRef(0.3);
  const dragStateRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    velX: 0,
  });
  const landPoints = useMemo(() => buildLandPoints(), []);
  const markerPoints = useMemo(
    () =>
      GLOBE_MARKERS.map((m) => ({
        ...latLonToUnit(m.lat, m.lon),
        size: m.size,
        phase: m.phase,
      })),
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const resolveIsDark = (): boolean => {
      if (theme === "dark") return true;
      if (theme === "light") return false;
      const root = document.documentElement;
      if (root.classList.contains("dark")) return true;
      if (root.classList.contains("light")) return false;
      return Boolean(
        window.matchMedia &&
          window.matchMedia("(prefers-color-scheme: dark)").matches
      );
    };

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!dragStateRef.current.active) {
        if (autoPlay && !reducedMotion) {
          rotationRef.current -= dt * 0.24 * globeSpeed;
        }
        if (Math.abs(dragStateRef.current.velX) > 0.00015) {
          rotationRef.current += dragStateRef.current.velX;
          dragStateRef.current.velX *= 0.93;
        }
        // Gently spring latitude tilt back toward resting angle (0.30 rad)
        tiltRef.current += (0.3 - tiltRef.current) * Math.min(1, dt * 3.2);
      }

      resize();
      const w = canvas.width;
      const h = canvas.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, w, h);

      const isDark = resolveIsDark();
      const radius = Math.min(w, h) * 0.64;
      const cx = w * 0.63;
      const cy = h * 0.88;

      // 1. Soft multi-stop atmospheric outer rim bloom (matches reference halo)
      const outerHalo = ctx.createRadialGradient(
        cx - radius * 0.08,
        cy - radius * 0.14,
        radius * 0.88,
        cx,
        cy,
        radius * 1.22
      );
      if (isDark) {
        outerHalo.addColorStop(0, "rgba(255, 255, 255, 0.44)");
        outerHalo.addColorStop(0.28, "rgba(235, 238, 245, 0.22)");
        outerHalo.addColorStop(0.62, "rgba(200, 205, 218, 0.06)");
        outerHalo.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        outerHalo.addColorStop(0, "rgba(15, 23, 42, 0.14)");
        outerHalo.addColorStop(0.45, "rgba(15, 23, 42, 0.05)");
        outerHalo.addColorStop(1, "rgba(15, 23, 42, 0)");
      }
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.22, 0, Math.PI * 2);
      ctx.fill();

      // 2. Clipped matte 3D shaded sphere interior
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.18,
        cy - radius * 0.48,
        radius * 0.05,
        cx + radius * 0.12,
        cy + radius * 0.12,
        radius * 1.18
      );
      if (isDark) {
        sphereGrad.addColorStop(0, "#e6e7ec");
        sphereGrad.addColorStop(0.36, "#bfc1c8");
        sphereGrad.addColorStop(0.7, "#767982");
        sphereGrad.addColorStop(0.92, "#3b3d44");
        sphereGrad.addColorStop(1, "#222328");
      } else {
        sphereGrad.addColorStop(0, "#ffffff");
        sphereGrad.addColorStop(0.48, "#eaecf0");
        sphereGrad.addColorStop(0.82, "#cdd1da");
        sphereGrad.addColorStop(1, "#adb3c0");
      }
      ctx.fillStyle = sphereGrad;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Subtle inner Fresnel limb highlight along upper edge
      const innerRim = ctx.createRadialGradient(
        cx + radius * 0.06,
        cy + radius * 0.14,
        radius * 0.72,
        cx,
        cy,
        radius
      );
      if (isDark) {
        innerRim.addColorStop(0, "rgba(255, 255, 255, 0)");
        innerRim.addColorStop(0.82, "rgba(255, 255, 255, 0.04)");
        innerRim.addColorStop(1, "rgba(255, 255, 255, 0.32)");
      } else {
        innerRim.addColorStop(0, "rgba(255, 255, 255, 0)");
        innerRim.addColorStop(0.85, "rgba(15, 23, 42, 0.02)");
        innerRim.addColorStop(1, "rgba(15, 23, 42, 0.10)");
      }
      ctx.fillStyle = innerRim;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // 3. Project high-resolution latitude-ring land dots
      const phi = rotationRef.current;
      const tilt = tiltRef.current;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      const cosTilt = Math.cos(tilt);
      const sinTilt = Math.sin(tilt);

      const scaleUnit = Math.max(0.8, radius / 290);
      for (let i = 0; i < landPoints.length; i++) {
        const p = landPoints[i];
        const rx = p.x * cosPhi + p.z * sinPhi;
        const rz0 = -p.x * sinPhi + p.z * cosPhi;
        const ry = p.y * cosTilt - rz0 * sinTilt;
        const rz = p.y * sinTilt + rz0 * cosTilt;

        if (rz <= 0.035) continue;

        const sx = cx + rx * radius;
        const sy = cy - ry * radius;
        const depth = Math.pow(rz, 0.72);
        const alpha = Math.min(0.88, depth * (isDark ? 0.9 : 0.78));
        const dotR = scaleUnit * (0.78 + 0.58 * rz);

        ctx.fillStyle = isDark
          ? `rgba(14, 15, 19, ${alpha.toFixed(3)})`
          : `rgba(24, 24, 27, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Silky vermilion-orange city markers with smooth radial bloom
      const tSec = now * 0.001;
      for (let i = 0; i < markerPoints.length; i++) {
        const m = markerPoints[i];
        const rx = m.x * cosPhi + m.z * sinPhi;
        const rz0 = -m.x * sinPhi + m.z * cosPhi;
        const ry = m.y * cosTilt - rz0 * sinTilt;
        const rz = m.y * sinTilt + rz0 * cosTilt;

        if (rz <= 0.1) continue;

        const sx = cx + rx * radius;
        const sy = cy - ry * radius;
        const visibility = Math.min(1, (rz - 0.1) * 2.2);
        const pulse = reducedMotion
          ? 1
          : 0.92 + 0.14 * Math.sin(tSec * 2.1 + m.phase);
        const glowR = (9 + m.size * 6.5) * dpr * (0.68 + 0.32 * rz) * pulse;

        const mGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
        mGrad.addColorStop(
          0,
          `rgba(245, 92, 36, ${(0.95 * visibility).toFixed(3)})`
        );
        mGrad.addColorStop(
          0.32,
          `rgba(232, 76, 26, ${(0.48 * visibility).toFixed(3)})`
        );
        mGrad.addColorStop(
          0.68,
          `rgba(220, 68, 22, ${(0.14 * visibility).toFixed(3)})`
        );
        mGrad.addColorStop(1, "rgba(220, 68, 22, 0)");

        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 128, 72, ${(0.96 * visibility).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.0 * dpr * m.size * (0.75 + 0.25 * rz), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 5. Crisp hairline atmospheric rim ring
      ctx.strokeStyle = isDark
        ? "rgba(255, 255, 255, 0.24)"
        : "rgba(15, 23, 42, 0.10)";
      ctx.lineWidth = 1.0 * dpr;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 0.5 * dpr, 0, Math.PI * 2);
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay, globeSpeed, landPoints, markerPoints, reducedMotion, theme]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragStateRef.current.active = true;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    dragStateRef.current.velX = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    const deltaX = dx * 0.0065;
    rotationRef.current += deltaX;
    dragStateRef.current.velX = deltaX;
    tiltRef.current = Math.max(-0.45, Math.min(0.75, tiltRef.current + dy * 0.0045));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragStateRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Interactive rotating 3D dotted globe showing global language support"
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none select-none"
    />
  );
}

interface MiniCalendarProps {
  onDateSelect?: (date: Date) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function MiniCalendar({ onDateSelect }: MiniCalendarProps) {
  const [viewYear, setViewYear] = useState(2024);
  const [viewMonth, setViewMonth] = useState(2); // March 2024
  const [selectedDate, setSelectedDate] = useState<Date>(new Date(2024, 2, 2));

  const cells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();
    const result: Array<{ day: number; monthOffset: number; date: Date }> = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      result.push({
        day: d,
        monthOffset: -1,
        date: new Date(viewYear, viewMonth - 1, d),
      });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      result.push({
        day: d,
        monthOffset: 0,
        date: new Date(viewYear, viewMonth, d),
      });
    }
    const remaining = 35 - result.length;
    for (let d = 1; d <= Math.max(0, remaining); d++) {
      result.push({
        day: d,
        monthOffset: 1,
        date: new Date(viewYear, viewMonth + 1, d),
      });
    }
    return result.slice(0, 28);
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleSelect = (cellDate: Date) => {
    setSelectedDate(cellDate);
    setViewYear(cellDate.getFullYear());
    setViewMonth(cellDate.getMonth());
    onDateSelect?.(cellDate);
  };

  return (
    <div
      className="wbg-surface w-[264px] rounded-lg border p-3.5 shadow-sm transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      role="application"
      aria-label="Date filter calendar"
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label="Previous month"
          className="wbg-icon-btn inline-flex h-7 w-7 items-center justify-center rounded-md border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="wbg-fg text-xs font-medium tracking-tight">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          className="wbg-icon-btn inline-flex h-7 w-7 items-center justify-center rounded-md border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mb-1.5 grid grid-cols-7 text-center">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="wbg-muted text-[11px] font-normal select-none"
          >
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center tabular-nums">
        {cells.map((cell, idx) => {
          const isSelected =
            selectedDate.getFullYear() === cell.date.getFullYear() &&
            selectedDate.getMonth() === cell.date.getMonth() &&
            selectedDate.getDate() === cell.date.getDate();

          return (
            <button
              key={`${cell.date.toISOString()}-${idx}`}
              type="button"
              onClick={() => handleSelect(cell.date)}
              aria-pressed={isSelected}
              className={cn(
                "mx-auto flex h-7 w-7 items-center justify-center rounded-md text-xs transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "wbg-selected-day font-medium"
                  : cell.monthOffset === 0
                  ? "wbg-day-btn"
                  : "wbg-outside-day"
              )}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface BentoCardFrameProps {
  id: "files" | "search" | "multilingual" | "calendar";
  title: string;
  description: string;
  icon: React.ReactNode;
  background: React.ReactNode;
  className?: string;
  reducedMotion: boolean;
  onAction?: (cardId: "files" | "search" | "multilingual" | "calendar") => void;
}

function BentoCardFrame({
  id,
  title,
  description,
  icon,
  background,
  className,
  reducedMotion,
  onAction,
}: BentoCardFrameProps) {
  return (
    <article
      className={cn(
        "wbg-card group relative col-span-1 flex flex-col justify-between overflow-hidden rounded-xl border",
        className
      )}
    >
      <div className="pointer-events-auto absolute inset-0 overflow-hidden">
        {background}
      </div>

      <div
        className={cn(
          "pointer-events-none relative z-10 mt-auto flex flex-col gap-1 p-6",
          !reducedMotion &&
            "transform-gpu transition-transform duration-300 ease-out group-hover:-translate-y-10 group-focus-within:-translate-y-10"
        )}
      >
        <div
          className={cn(
            "wbg-card-icon mb-1 h-12 w-12 origin-left",
            !reducedMotion &&
              "transform-gpu transition-transform duration-300 ease-out group-hover:scale-75 group-focus-within:scale-75"
          )}
        >
          {icon}
        </div>
        <h3 className="wbg-fg text-xl font-semibold tracking-tight">{title}</h3>
        <p className="wbg-muted max-w-lg text-sm leading-relaxed">
          {description}
        </p>
      </div>

      <div
        className={cn(
          "absolute bottom-0 left-0 z-20 flex w-full flex-row items-center px-6 py-4",
          reducedMotion
            ? "opacity-100"
            : "pointer-events-none translate-y-10 opacity-0 transform-gpu transition-[transform,opacity] duration-300 ease-out group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100"
        )}
      >
        <button
          type="button"
          onClick={() => onAction?.(id)}
          className="wbg-cta inline-flex items-center gap-2 rounded-md px-1 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Learn more</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div
        className="wbg-hover-wash pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />
    </article>
  );
}

export const WorkspaceBentoGrid = React.forwardRef<
  HTMLDivElement,
  WorkspaceBentoGridProps
>(function WorkspaceBentoGrid(
  {
    theme = "auto",
    autoPlay = true,
    marqueeSpeed = 22,
    globeSpeed = 1,
    files = DEFAULT_FILES,
    onCardAction,
    onFileSelect,
    onDateSelect,
    className,
    ...rest
  },
  ref
) {
  const rawId = useId();
  const scopeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const prefersReduced = useReducedMotion();
  const reducedMotion = Boolean(prefersReduced);

  const safeMarqueeDuration = Math.min(60, Math.max(6, Number(marqueeSpeed) || 22));
  const safeGlobeSpeed = Math.min(3, Math.max(0.2, Number(globeSpeed) || 1));

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const searchSuggestions = useMemo(() => {
    const names = Array.from(
      new Set([...DEFAULT_SEARCH_ITEMS, ...files.map((f) => f.name)])
    );
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return names;
    return names.filter((n) => n.toLowerCase().includes(trimmed));
  }, [files, searchQuery]);

  const scopedCss = `
    [data-wbg="${scopeId}"] {
      --wbg-card-bg: #ffffff;
      --wbg-card-border: rgba(24, 24, 27, 0.10);
      --wbg-card-shadow: 0 0 0 1px rgba(0, 0, 0, 0.03), 0 2px 4px rgba(0, 0, 0, 0.05), 0 12px 24px rgba(0, 0, 0, 0.05);
      --wbg-fg: #18181b;
      --wbg-muted: #71717a;
      --wbg-icon: #52525b;
      --wbg-surface-bg: #fafafa;
      --wbg-surface-border: rgba(24, 24, 27, 0.10);
      --wbg-surface-hover: rgba(24, 24, 27, 0.06);
      --wbg-selected-bg: #18181b;
      --wbg-selected-fg: #fafafa;
      --wbg-hover-wash: rgba(0, 0, 0, 0.025);
    }

    [data-wbg="${scopeId}"][data-wbg-theme="dark"],
    .dark [data-wbg="${scopeId}"][data-wbg-theme="auto"] {
      --wbg-card-bg: #09090b;
      --wbg-card-border: rgba(255, 255, 255, 0.10);
      --wbg-card-shadow: 0 -20px 80px -20px rgba(255, 255, 255, 0.11) inset;
      --wbg-fg: #f4f4f5;
      --wbg-muted: #a1a1aa;
      --wbg-icon: #52525b;
      --wbg-surface-bg: rgba(24, 24, 27, 0.72);
      --wbg-surface-border: rgba(255, 255, 255, 0.09);
      --wbg-surface-hover: rgba(255, 255, 255, 0.07);
      --wbg-selected-bg: rgba(255, 255, 255, 0.14);
      --wbg-selected-fg: #f4f4f5;
      --wbg-hover-wash: rgba(255, 255, 255, 0.02);
    }

    @media (prefers-color-scheme: dark) {
      :root:not(.light) [data-wbg="${scopeId}"][data-wbg-theme="auto"] {
        --wbg-card-bg: #09090b;
        --wbg-card-border: rgba(255, 255, 255, 0.10);
        --wbg-card-shadow: 0 -20px 80px -20px rgba(255, 255, 255, 0.11) inset;
        --wbg-fg: #f4f4f5;
        --wbg-muted: #a1a1aa;
        --wbg-icon: #52525b;
        --wbg-surface-bg: rgba(24, 24, 27, 0.72);
        --wbg-surface-border: rgba(255, 255, 255, 0.09);
        --wbg-surface-hover: rgba(255, 255, 255, 0.07);
        --wbg-selected-bg: rgba(255, 255, 255, 0.14);
        --wbg-selected-fg: #f4f4f5;
        --wbg-hover-wash: rgba(255, 255, 255, 0.02);
      }
    }

    [data-wbg="${scopeId}"] .wbg-card {
      background-color: var(--wbg-card-bg);
      border-color: var(--wbg-card-border);
      box-shadow: var(--wbg-card-shadow);
    }

    [data-wbg="${scopeId}"] .wbg-fg {
      color: var(--wbg-fg);
    }

    [data-wbg="${scopeId}"] .wbg-muted {
      color: var(--wbg-muted);
    }

    [data-wbg="${scopeId}"] .wbg-card-icon {
      color: var(--wbg-icon);
    }

    [data-wbg="${scopeId}"] .wbg-surface {
      background-color: var(--wbg-surface-bg);
      border-color: var(--wbg-surface-border);
    }

    [data-wbg="${scopeId}"] .wbg-divider {
      border-color: var(--wbg-surface-border);
    }

    [data-wbg="${scopeId}"] .wbg-row:hover,
    [data-wbg="${scopeId}"] .wbg-row[data-active="true"] {
      background-color: var(--wbg-surface-hover);
      color: var(--wbg-fg);
    }

    [data-wbg="${scopeId}"] .wbg-icon-btn {
      border-color: var(--wbg-surface-border);
      color: var(--wbg-muted);
    }

    [data-wbg="${scopeId}"] .wbg-icon-btn:hover {
      background-color: var(--wbg-surface-hover);
      color: var(--wbg-fg);
    }

    [data-wbg="${scopeId}"] .wbg-day-btn {
      color: var(--wbg-muted);
    }

    [data-wbg="${scopeId}"] .wbg-day-btn:hover {
      background-color: var(--wbg-surface-hover);
      color: var(--wbg-fg);
    }

    [data-wbg="${scopeId}"] .wbg-outside-day {
      color: var(--wbg-muted);
      opacity: 0.45;
    }

    [data-wbg="${scopeId}"] .wbg-selected-day {
      background-color: var(--wbg-selected-bg);
      color: var(--wbg-selected-fg);
    }

    [data-wbg="${scopeId}"] .wbg-cta {
      color: var(--wbg-fg);
    }

    [data-wbg="${scopeId}"] .wbg-cta:hover {
      opacity: 0.8;
    }

    [data-wbg="${scopeId}"] .wbg-hover-wash {
      background-color: var(--wbg-hover-wash);
    }

    @keyframes wbg-marquee-${scopeId} {
      0% {
        transform: translate3d(0, 0, 0);
      }
      100% {
        transform: translate3d(-50%, 0, 0);
      }
    }

    [data-wbg="${scopeId}"] .wbg-marquee-track {
      display: flex;
      width: max-content;
      animation: wbg-marquee-${scopeId} ${safeMarqueeDuration}s linear infinite;
      animation-play-state: ${autoPlay && !reducedMotion ? "running" : "paused"};
    }

    [data-wbg="${scopeId}"] .group:hover .wbg-marquee-track {
      animation-play-state: paused;
    }
  `;

  return (
    <div
      ref={ref}
      data-wbg={scopeId}
      data-wbg-theme={theme}
      className={cn(
        "grid w-full auto-rows-[22rem] grid-cols-1 gap-4 md:grid-cols-3",
        className
      )}
      {...rest}
    >
      <style dangerouslySetInnerHTML={{ __html: scopedCss }} />

      {/* Card 1: Save your files */}
      <BentoCardFrame
        id="files"
        title="Save your files"
        description="We automatically save your files as you type."
        icon={<FileText className="h-12 w-12" strokeWidth={1.5} aria-hidden="true" />}
        className="md:col-span-1"
        reducedMotion={reducedMotion}
        onAction={onCardAction}
        background={
          <div
            className="absolute inset-x-0 top-8 overflow-hidden"
            style={{
              maskImage: "linear-gradient(to top, transparent 35%, #000 100%)",
              WebkitMaskImage:
                "linear-gradient(to top, transparent 35%, #000 100%)",
            }}
          >
            <div className="wbg-marquee-track gap-4 px-2">
              {[...files, ...files].map((file, idx) => (
                <figure
                  key={`${file.name}-${idx}`}
                  className={cn(
                    "wbg-surface relative w-36 shrink-0 cursor-pointer overflow-hidden rounded-xl border p-4",
                    "blur-[1px] transition-[filter] duration-300 hover:blur-none"
                  )}
                >
                  <div className="flex flex-row items-center gap-2">
                    <figcaption className="wbg-fg truncate text-xs font-medium">
                      {file.name}
                    </figcaption>
                  </div>
                  <blockquote className="wbg-muted mt-2 line-clamp-5 text-[11px] leading-relaxed">
                    {file.body}
                  </blockquote>
                </figure>
              ))}
            </div>
          </div>
        }
      />

      {/* Card 2: Full text search */}
      <BentoCardFrame
        id="search"
        title="Full text search"
        description="Search through all your files in one place."
        icon={<TextInputIcon className="h-12 w-12" />}
        className="md:col-span-2"
        reducedMotion={reducedMotion}
        onAction={onCardAction}
        background={
          <div
            className="absolute inset-x-6 top-6 flex justify-end sm:inset-x-8"
            style={{
              maskImage: "linear-gradient(to top, transparent 12%, #000 65%)",
              WebkitMaskImage:
                "linear-gradient(to top, transparent 12%, #000 65%)",
            }}
          >
            <div className="wbg-surface w-full max-w-[440px] overflow-hidden rounded-lg border shadow-sm transition-transform duration-300 ease-out group-hover:-translate-y-1">
              <div className="wbg-divider flex items-center gap-2.5 border-b px-3.5 py-2.5">
                <Search className="wbg-muted h-4 w-4 shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type a command or search..."
                  aria-label="Type a command or search"
                  className="wbg-fg w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                />
              </div>
              <div className="p-2">
                <div className="wbg-muted px-2 py-1.5 text-[11px] font-medium">
                  Suggestions
                </div>
                <ul className="space-y-0.5" role="listbox" aria-label="File suggestions">
                  {searchSuggestions.length > 0 ? (
                    searchSuggestions.slice(0, 5).map((item) => {
                      const isActive = selectedFile === item;
                      return (
                        <li key={item} role="option" aria-selected={isActive}>
                          <button
                            type="button"
                            data-active={isActive}
                            onClick={() => {
                              setSelectedFile(item);
                              onFileSelect?.(item);
                            }}
                            className="wbg-row wbg-fg flex w-full items-center rounded-md px-2.5 py-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {item}
                          </button>
                        </li>
                      );
                    })
                  ) : (
                    <li className="wbg-muted px-2.5 py-2 text-xs">
                      No matching files found.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        }
      />

      {/* Card 3: Multilingual */}
      <BentoCardFrame
        id="multilingual"
        title="Multilingual"
        description="Supports 100+ languages and counting."
        icon={<GlobeIcon className="h-12 w-12" strokeWidth={1.4} aria-hidden="true" />}
        className="md:col-span-2"
        reducedMotion={reducedMotion}
        onAction={onCardAction}
        background={
          <div className="absolute inset-0">
            <DottedGlobe
              autoPlay={autoPlay}
              globeSpeed={safeGlobeSpeed}
              reducedMotion={reducedMotion}
              theme={theme}
            />
          </div>
        }
      />

      {/* Card 4: Calendar */}
      <BentoCardFrame
        id="calendar"
        title="Calendar"
        description="Use the calendar to filter your files by date."
        icon={<CalendarIcon className="h-12 w-12" strokeWidth={1.5} aria-hidden="true" />}
        className="md:col-span-1"
        reducedMotion={reducedMotion}
        onAction={onCardAction}
        background={
          <div
            className="absolute inset-x-0 top-6 flex justify-center sm:justify-end sm:pr-4"
            style={{
              maskImage: "linear-gradient(to top, transparent 18%, #000 72%)",
              WebkitMaskImage:
                "linear-gradient(to top, transparent 18%, #000 72%)",
            }}
          >
            <MiniCalendar onDateSelect={onDateSelect} />
          </div>
        }
      />
    </div>
  );
});

WorkspaceBentoGrid.displayName = "WorkspaceBentoGrid";

export {
  WorkspaceBentoGrid as component,
  WorkspaceBentoGrid as Component,
};
export default WorkspaceBentoGrid;
