"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type TransportAction = "replay" | "previous" | "pause" | "next" | "stop";
export type TransportActiveState = TransportAction | "none";
export type TransportSize = "sm" | "md" | "lg";
export type TransportTheme = "auto" | "light" | "dark";

export interface TactileMediaTransportProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Controlled active/latched transport key. */
  activeAction?: TransportActiveState;
  /** Initial active/latched transport key for uncontrolled usage. Defaults to "pause". */
  defaultActiveAction?: TransportActiveState;
  /** Callback fired when the latched active key changes. */
  onActiveActionChange?: (action: TransportActiveState) => void;
  /** Callback fired whenever any transport button is triggered (momentary or latching). */
  onAction?: (action: TransportAction) => void;
  /** Proportional size preset preserving the 604:70 hardware aspect ratio. */
  size?: TransportSize;
  /** Color theme. "auto" follows Tailwind dark mode; "light" and "dark" force a specific anodized finish. */
  theme?: TransportTheme;
  /** Enables synthesized Web Audio mechanical switch click & release acoustics on user interaction. */
  soundEnabled?: boolean;
  /** Disables all transport buttons. */
  disabled?: boolean;
  /** Accessible label for the transport toolbar. */
  ariaLabel?: string;
}

interface TransportKeyConfig {
  id: TransportAction;
  label: string;
  latching: boolean;
}

const TRANSPORT_KEYS: TransportKeyConfig[] = [
  { id: "replay", label: "Replay", latching: false },
  { id: "previous", label: "Previous track", latching: false },
  { id: "pause", label: "Pause", latching: true },
  { id: "next", label: "Next track", latching: false },
  { id: "stop", label: "Stop", latching: true },
];

const SIZE_CLASSES: Record<
  TransportSize,
  {
    shell: string;
    height: string;
    icon: string;
    radius: string;
    keyRadius: string;
    dishRadius: string;
    pad: string;
    gap: string;
  }
> = {
  sm: {
    shell: "max-w-[440px]",
    height: "h-[52px]",
    icon: "w-[22px] h-[22px]",
    radius: "rounded-[9px]",
    keyRadius: "rounded-[5.5px]",
    dishRadius: "rounded-[4px]",
    pad: "p-[3px]",
    gap: "gap-[3px]",
  },
  md: {
    shell: "max-w-[604px]",
    height: "h-[70px]",
    icon: "w-[30px] h-[30px]",
    radius: "rounded-[11px]",
    keyRadius: "rounded-[7px]",
    dishRadius: "rounded-[5px]",
    pad: "p-[4px]",
    gap: "gap-[4px]",
  },
  lg: {
    shell: "max-w-[724px]",
    height: "h-[84px]",
    icon: "w-[36px] h-[36px]",
    radius: "rounded-[13px]",
    keyRadius: "rounded-[8.5px]",
    dishRadius: "rounded-[6px]",
    pad: "p-[5px]",
    gap: "gap-[5px]",
  },
};

function TransportIcon({
  action,
  className,
}: {
  action: TransportAction;
  className?: string;
}) {
  switch (action) {
    case "replay":
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M15.6 10.6C20.5 10.6 24.4 14.5 24.4 19.4C24.4 24.2 20.5 28.1 15.6 28.1C12.3 28.1 9.4 26.3 7.9 23.6"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M16.8 4.4L8.6 10.3C8.1 10.65 8.1 11.4 8.6 11.75L16.8 17.4C17.4 17.8 18.2 17.38 18.2 16.65V5.15C18.2 4.42 17.4 4.0 16.8 4.4Z"
            fill="currentColor"
          />
        </svg>
      );
    case "previous":
      return (
        <svg
          viewBox="0 0 36 28"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect
            x="2.5"
            y="2.5"
            width="4.8"
            height="23"
            rx="1.6"
            fill="currentColor"
          />
          <path
            d="M10.1 12.6C9.0 13.25 9.0 14.75 10.1 15.4L29.6 26.1C30.7 26.7 32.0 25.92 32.0 24.68V3.32C32.0 2.08 30.7 1.3 29.6 1.9L10.1 12.6Z"
            fill="currentColor"
          />
        </svg>
      );
    case "pause":
      return (
        <svg
          viewBox="0 0 24 26"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect
            x="3"
            y="2"
            width="5.8"
            height="22"
            rx="1.8"
            fill="currentColor"
          />
          <rect
            x="15.2"
            y="2"
            width="5.8"
            height="22"
            rx="1.8"
            fill="currentColor"
          />
        </svg>
      );
    case "next":
      return (
        <svg
          viewBox="0 0 36 28"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M25.9 12.6C27.0 13.25 27.0 14.75 25.9 15.4L6.4 26.1C5.3 26.7 4.0 25.92 4.0 24.68V3.32C4.0 2.08 5.3 1.3 6.4 1.9L25.9 12.6Z"
            fill="currentColor"
          />
          <rect
            x="28.7"
            y="2.5"
            width="4.8"
            height="23"
            rx="1.6"
            fill="currentColor"
          />
        </svg>
      );
    case "stop":
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect
            x="2.5"
            y="2.5"
            width="23"
            height="23"
            rx="3.4"
            fill="currentColor"
          />
        </svg>
      );
  }
}

function useMechanicalClick() {
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  const playClick = useCallback((kind: "down" | "up") => {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!ctxRef.current) {
        ctxRef.current = new AudioCtx();
      }
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = "triangle";
      if (kind === "down") {
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.024);
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1100, now);
        filter.Q.setValueAtTime(1.4, now);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
      } else {
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.018);
        filter.type = "highpass";
        filter.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.02);
      }

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore audio failures when blocked by browser policy
    }
  }, []);

  return playClick;
}

export const TactileMediaTransport = React.forwardRef<
  HTMLDivElement,
  TactileMediaTransportProps
>(function TactileMediaTransport(
  {
    activeAction: controlledActive,
    defaultActiveAction = "pause",
    onActiveActionChange,
    onAction,
    size = "md",
    theme = "auto",
    soundEnabled = true,
    disabled = false,
    ariaLabel = "Media transport controls",
    className,
    ...rest
  },
  ref
) {
  const rawId = useId();
  const baseId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const prefersReducedMotion = useReducedMotion();
  const playClick = useMechanicalClick();

  const isControlled = controlledActive !== undefined;
  const [internalActive, setInternalActive] =
    useState<TransportActiveState>(defaultActiveAction);
  const [pressedKey, setPressedKey] = useState<TransportAction | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(2);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!isControlled) {
      setInternalActive(defaultActiveAction);
    }
  }, [defaultActiveAction, isControlled]);

  const activeKey: TransportActiveState = isControlled
    ? controlledActive
    : internalActive;

  const setActive = useCallback(
    (next: TransportActiveState) => {
      if (!isControlled) {
        setInternalActive(next);
      }
      onActiveActionChange?.(next);
    },
    [isControlled, onActiveActionChange]
  );

  const handleActivate = useCallback(
    (key: TransportKeyConfig) => {
      if (disabled) return;
      if (key.latching) {
        const next: TransportActiveState =
          activeKey === key.id ? "none" : key.id;
        setActive(next);
      } else if (activeKey === key.id) {
        setActive("none");
      }
      onAction?.(key.id);
    },
    [activeKey, disabled, onAction, setActive]
  );

  const handleKeyDown = useCallback(
    (
      e: React.KeyboardEvent<HTMLButtonElement>,
      index: number,
      key: TransportKeyConfig
    ) => {
      if (disabled) return;
      const total = TRANSPORT_KEYS.length;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const nextIdx = (index + 1) % total;
        setFocusedIndex(nextIdx);
        buttonRefs.current[nextIdx]?.focus();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prevIdx = (index - 1 + total) % total;
        setFocusedIndex(prevIdx);
        buttonRefs.current[prevIdx]?.focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        setFocusedIndex(0);
        buttonRefs.current[0]?.focus();
      } else if (e.key === "End") {
        e.preventDefault();
        setFocusedIndex(total - 1);
        buttonRefs.current[total - 1]?.focus();
      } else if (e.key === " " || e.key === "Enter") {
        if (!e.repeat) {
          setPressedKey(key.id);
          if (soundEnabled) playClick("down");
        }
      }
    },
    [disabled, playClick, soundEnabled]
  );

  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, key: TransportKeyConfig) => {
      if (disabled) return;
      if (e.key === " " || e.key === "Enter") {
        if (pressedKey === key.id) {
          setPressedKey(null);
          if (soundEnabled) playClick("up");
        }
      }
    },
    [disabled, playClick, pressedKey, soundEnabled]
  );

  const s = SIZE_CLASSES[size];

  const isForcedDark = theme === "dark";
  const isForcedLight = theme === "light";

  const lightSurface = isForcedDark
    ? "hidden"
    : isForcedLight
      ? "block"
      : "block dark:hidden";
  const darkSurface = isForcedLight
    ? "hidden"
    : isForcedDark
      ? "block"
      : "hidden dark:block";

  const springTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 520, damping: 36, mass: 0.65 };

  return (
    <div
      ref={ref}
      id={`${baseId}-transport`}
      role="toolbar"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={cn(
        "relative w-full select-none",
        s.shell,
        disabled && "opacity-60 cursor-not-allowed",
        className
      )}
      {...rest}
    >
      {/* Per-key under-bezel cast shadow vs. depressed specular bounce highlight */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -bottom-[14px] left-[4px] right-[4px] flex h-[18px]",
          s.gap
        )}
      >
        {TRANSPORT_KEYS.map((key) => {
          const isDepressed = activeKey === key.id || pressedKey === key.id;
          return (
            <div key={key.id} className="relative flex-1">
              {/* Unpressed downward cast shadow */}
              <motion.div
                initial={false}
                animate={{ opacity: isDepressed ? 0 : 1 }}
                transition={springTransition}
                className={cn(
                  "absolute inset-x-[2px] top-0 h-[15px] rounded-b-[10px] blur-[5px]",
                  isForcedDark
                    ? "bg-gradient-to-b from-black/80 via-black/35 to-transparent"
                    : isForcedLight
                      ? "bg-gradient-to-b from-[#3a332b]/75 via-[#6b6155]/35 to-transparent"
                      : "bg-gradient-to-b from-[#3a332b]/75 via-[#6b6155]/35 to-transparent dark:from-black/80 dark:via-black/35"
                )}
              />
              {/* Depressed key warm-white under-bezel bounce glow */}
              <motion.div
                initial={false}
                animate={{
                  opacity: isDepressed ? 1 : 0,
                  scaleX: isDepressed ? 1 : 0.85,
                }}
                transition={springTransition}
                className={cn(
                  "absolute inset-x-[3px] top-0 h-[11px] rounded-b-[9px] blur-[3.5px]",
                  isForcedDark
                    ? "bg-gradient-to-b from-[#e4e7ee]/45 via-[#cbd2df]/18 to-transparent"
                    : isForcedLight
                      ? "bg-gradient-to-b from-[#f4f3ef]/95 via-[#ebe5dd]/65 to-transparent"
                      : "bg-gradient-to-b from-[#f4f3ef]/95 via-[#ebe5dd]/65 to-transparent dark:from-[#e4e7ee]/45 dark:via-[#cbd2df]/18"
                )}
              />
            </div>
          );
        })}
      </div>

      {/* Recessed matte-black hardware bezel housing (604x70px at md) */}
      <div
        className={cn(
          "relative z-10 flex w-full items-stretch",
          s.height,
          s.radius,
          s.pad,
          s.gap,
          isForcedDark
            ? "bg-[#040405] ring-1 ring-white/[0.08] shadow-[inset_0_2px_6px_rgba(0,0,0,0.98),0_-1px_0_rgba(255,255,255,0.06)]"
            : isForcedLight
              ? "bg-[#050403] ring-1 ring-[#1c1915]/80 shadow-[inset_0_2px_5px_rgba(0,0,0,0.98),0_-1px_0_rgba(114,111,106,0.5)]"
              : "bg-[#050403] ring-1 ring-[#1c1915]/80 shadow-[inset_0_2px_5px_rgba(0,0,0,0.98),0_-1px_0_rgba(114,111,106,0.5)] dark:bg-[#040405] dark:ring-white/[0.08] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.98),0_-1px_0_rgba(255,255,255,0.06)]"
        )}
      >
        {TRANSPORT_KEYS.map((key, index) => {
          const isLatched = activeKey === key.id;
          const isDepressed = isLatched || pressedKey === key.id;

          return (
            <button
              key={key.id}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              disabled={disabled}
              tabIndex={focusedIndex === index ? 0 : -1}
              aria-label={key.label}
              aria-pressed={key.latching ? isLatched : undefined}
              onFocus={() => setFocusedIndex(index)}
              onPointerDown={(e) => {
                if (disabled || e.button !== 0) return;
                setPressedKey(key.id);
                if (soundEnabled) playClick("down");
              }}
              onPointerUp={() => {
                if (disabled) return;
                if (pressedKey === key.id) {
                  setPressedKey(null);
                  if (soundEnabled) playClick("up");
                }
              }}
              onPointerLeave={() => {
                if (pressedKey === key.id) {
                  setPressedKey(null);
                }
              }}
              onPointerCancel={() => {
                if (pressedKey === key.id) {
                  setPressedKey(null);
                }
              }}
              onKeyDown={(e) => handleKeyDown(e, index, key)}
              onKeyUp={(e) => handleKeyUp(e, key)}
              onClick={() => handleActivate(key)}
              className={cn(
                "group relative flex-1 overflow-hidden outline-none",
                s.keyRadius,
                "focus-visible:ring-2 focus-visible:ring-offset-1",
                isForcedDark
                  ? "focus-visible:ring-zinc-300 focus-visible:ring-offset-[#040405]"
                  : isForcedLight
                    ? "focus-visible:ring-stone-700 focus-visible:ring-offset-[#050403]"
                    : "focus-visible:ring-stone-700 focus-visible:ring-offset-[#050403] dark:focus-visible:ring-zinc-300 dark:focus-visible:ring-offset-[#040405]",
                disabled ? "cursor-not-allowed" : "cursor-pointer"
              )}
            >
              <motion.span
                initial={false}
                animate={{
                  scale: isDepressed ? 0.968 : 1,
                  y: isDepressed ? 0.5 : 0,
                }}
                transition={springTransition}
                className={cn(
                  "relative flex h-full w-full items-center justify-center overflow-hidden",
                  s.keyRadius
                )}
              >
                {/* LIGHT / REFERENCE BRUSHED ALUMINUM SURFACE */}
                <span
                  aria-hidden="true"
                  className={cn("absolute inset-0", lightSurface)}
                >
                  {/* Unpressed chamfered silver bevel + sculpted concave dish */}
                  <motion.span
                    initial={false}
                    animate={{ opacity: isDepressed ? 0 : 1 }}
                    transition={springTransition}
                    className={cn("absolute inset-0", s.keyRadius)}
                    style={{
                      background:
                        "linear-gradient(180deg, #dcdbd4 0%, #c9c8c1 9%, #aeada5 52%, #9a9991 88%, #525149 96%, #181713 100%)",
                      boxShadow:
                        "inset 0 1.5px 0 rgba(255,255,252,0.88), inset 1.5px 0 0 rgba(238,237,231,0.75), inset -1.5px 0 0 rgba(238,237,231,0.75), inset 0 -2px 2px rgba(18,16,12,0.68)",
                    }}
                  >
                    <span
                      className={cn(
                        "absolute inset-[3px] transition-[filter] duration-150 group-hover:brightness-[1.03]",
                        s.dishRadius
                      )}
                      style={{
                        background:
                          "linear-gradient(180deg, #95958d 0%, #92928a 18%, #9b9b93 46%, #aeaea6 74%, #c9c9c1 95%, #d3d3cb 100%)",
                        boxShadow:
                          "inset 0 2px 3px rgba(42,41,36,0.3), inset 0 -1.5px 2px rgba(255,255,250,0.48), inset 2px 0 3px rgba(55,54,48,0.14), inset -2px 0 3px rgba(55,54,48,0.14)",
                      }}
                    />
                  </motion.span>

                  {/* Depressed / latched surface sunk into the black bezel well */}
                  <motion.span
                    initial={false}
                    animate={{ opacity: isDepressed ? 1 : 0 }}
                    transition={springTransition}
                    className={cn("absolute inset-0", s.keyRadius)}
                    style={{
                      background:
                        "linear-gradient(180deg, #62655e 0%, #727268 18%, #89897f 50%, #a5a59b 82%, #b6b6ac 94%, #6a6a61 100%)",
                      boxShadow:
                        "inset 0 6px 10px rgba(3,3,1,0.74), inset 11px 0 13px -3px rgba(2,2,0,0.86), inset -11px 0 13px -3px rgba(2,2,0,0.86), inset 0 -1.5px 2px rgba(244,243,238,0.6)",
                    }}
                  />
                </span>

                {/* DARK / ANODIZED TITANIUM SURFACE */}
                <span
                  aria-hidden="true"
                  className={cn("absolute inset-0", darkSurface)}
                >
                  {/* Unpressed dark titanium bevel + concave dish */}
                  <motion.span
                    initial={false}
                    animate={{ opacity: isDepressed ? 0 : 1 }}
                    transition={springTransition}
                    className={cn("absolute inset-0", s.keyRadius)}
                    style={{
                      background:
                        "linear-gradient(180deg, #4b4e54 0%, #3a3d42 10%, #2c2f34 55%, #23252a 88%, #0e0f12 100%)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255,255,255,0.24), inset 1px 0 0 rgba(255,255,255,0.12), inset -1px 0 0 rgba(255,255,255,0.12), inset 0 -2px 2px rgba(0,0,0,0.78)",
                    }}
                  >
                    <span
                      className={cn(
                        "absolute inset-[3px] transition-[filter] duration-150 group-hover:brightness-[1.08]",
                        s.dishRadius
                      )}
                      style={{
                        background:
                          "linear-gradient(180deg, #212327 0%, #23262b 20%, #2b2e34 52%, #363a42 82%, #444852 100%)",
                        boxShadow:
                          "inset 0 2px 3px rgba(0,0,0,0.5), inset 0 -1px 1.5px rgba(255,255,255,0.12), inset 2px 0 3px rgba(0,0,0,0.28), inset -2px 0 3px rgba(0,0,0,0.28)",
                      }}
                    />
                  </motion.span>

                  {/* Depressed dark titanium key sunk into well */}
                  <motion.span
                    initial={false}
                    animate={{ opacity: isDepressed ? 1 : 0 }}
                    transition={springTransition}
                    className={cn("absolute inset-0", s.keyRadius)}
                    style={{
                      background:
                        "linear-gradient(180deg, #131518 0%, #191c20 22%, #23262c 60%, #2f333b 90%, #1c1e24 100%)",
                      boxShadow:
                        "inset 0 7px 11px rgba(0,0,0,0.88), inset 11px 0 13px -3px rgba(0,0,0,0.92), inset -11px 0 13px -3px rgba(0,0,0,0.92), inset 0 -1px 1.5px rgba(226,232,240,0.26)",
                    }}
                  />
                </span>

                {/* Etched Transport Symbol */}
                <motion.span
                  initial={false}
                  animate={{
                    y: isDepressed ? 0.5 : 0,
                    opacity: isDepressed ? 0.78 : 0.96,
                  }}
                  transition={springTransition}
                  className={cn(
                    "relative z-10 flex items-center justify-center",
                    isForcedDark
                      ? "text-[#e5e7ec] drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]"
                      : isForcedLight
                        ? "text-[#0e0e0c] drop-shadow-[0_1px_0_rgba(255,255,252,0.42)]"
                        : "text-[#0e0e0c] drop-shadow-[0_1px_0_rgba(255,255,252,0.42)] dark:text-[#e5e7ec] dark:drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]"
                  )}
                >
                  <TransportIcon action={key.id} className={s.icon} />
                </motion.span>
              </motion.span>
            </button>
          );
        })}
      </div>
    </div>
  );
});

TactileMediaTransport.displayName = "TactileMediaTransport";

export { TactileMediaTransport as component, TactileMediaTransport as Component };
export default TactileMediaTransport;