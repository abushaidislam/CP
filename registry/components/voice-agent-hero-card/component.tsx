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
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  Download,
  Pause,
  PhoneIncoming,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export type VoiceAgentHeroTheme = "auto" | "light" | "dark";

export interface VoiceAgentHeroCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Main editorial serif headline */
  headline?: string;
  /** Supporting body copy anchored at the bottom-left */
  description?: string;
  /** Status label shown on the top-left of the glass call card */
  callLabel?: string;
  /** Call timestamp shown on the top-right of the glass call card */
  callTime?: string;
  /** Audio clip duration in seconds (used for display and built-in synthesized preview) */
  duration?: number;
  /** Optional external audio file URL; falls back to a built-in Web Audio preview if omitted */
  audioSrc?: string;
  /** Show subtle binary matrix clusters in the atmospheric backdrop */
  showBinaryOverlay?: boolean;
  /** Color theme mode ("auto" follows Tailwind dark mode) */
  theme?: VoiceAgentHeroTheme;
  /** Callback invoked when playback state changes */
  onPlayStateChange?: (isPlaying: boolean) => void;
  /** Callback invoked when the download button is clicked */
  onDownloadClick?: () => void;
}

const TOP_BINARY_ROWS = [
  "11111111111111",
  "11111111111111",
  "11111111111111",
  "11111111111111",
  "11101111111011",
  "11100111100110",
  "10001000001000",
  "00000000000000",
];

const BOTTOM_BINARY_ROWS = [
  "111111111111111",
  "111111111111111",
  "111111111111111",
  "111111111111111",
  "111011111111110",
  "110011111001100",
  "000100000010000",
  "000000000000000",
];

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Generates a gentle, warm WAV audio buffer for the built-in voice-call preview
 * so the download button produces a real playable audio file when no external audioSrc is provided.
 */
function createSynthesizedPreviewWav(durationSec: number): Blob {
  const sampleRate = 22050;
  const clampedDuration = Math.max(1, Math.min(30, durationSec));
  const numSamples = Math.floor(sampleRate * clampedDuration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  const freqs = [261.63, 329.63, 392.0, 493.88];
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 0.15);
    const fadeOut = Math.min(1, (clampedDuration - t) / 0.35);
    const env = fadeIn * fadeOut * 0.22;
    const pulse = 0.72 + 0.28 * Math.sin(2 * Math.PI * 1.6 * t);
    let sample = 0;
    for (let f = 0; f < freqs.length; f++) {
      sample += Math.sin(2 * Math.PI * freqs[f] * t) / freqs.length;
    }
    const intSample = Math.max(-1, Math.min(1, sample * env * pulse));
    view.setInt16(44 + i * 2, intSample * 32767, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

const VoiceAgentHeroCard = forwardRef<HTMLDivElement, VoiceAgentHeroCardProps>(
  (
    {
      headline = "Build customer service agents with empathy",
      description = "Bring human-like voice AI agents online to handle calls, qualify leads, and support customers 24/7.",
      callLabel = "Incoming call",
      callTime = "09:17",
      duration = 6,
      audioSrc,
      showBinaryOverlay = true,
      theme = "auto",
      onPlayStateChange,
      onDownloadClick,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const safeId = rawId.replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();

    const safeDuration = Number.isFinite(duration)
      ? Math.max(1, Math.min(3600, Math.round(duration)))
      : 6;

    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [mediaDuration, setMediaDuration] = useState(safeDuration);
    const [isMuted, setIsMuted] = useState(false);
    const [downloaded, setDownloaded] = useState(false);
    const [shimmerTick, setShimmerTick] = useState(0);

    const audioElRef = useRef<HTMLAudioElement | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);
    const oscNodesRef = useRef<OscillatorNode[]>([]);
    const rafRef = useRef<number | null>(null);
    const playStartRef = useRef<number>(0);
    const offsetRef = useRef<number>(0);
    const trackRef = useRef<HTMLDivElement | null>(null);
    const downloadTimerRef = useRef<number | null>(null);

    useEffect(() => {
      if (!audioSrc) {
        setMediaDuration(safeDuration);
        setCurrentTime((prev) => Math.min(prev, safeDuration));
      }
    }, [safeDuration, audioSrc]);

    const stopSynthesizedAudio = useCallback(() => {
      oscNodesRef.current.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore already stopped oscillators
        }
      });
      oscNodesRef.current = [];
      if (gainNodeRef.current) {
        try {
          gainNodeRef.current.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        gainNodeRef.current = null;
      }
    }, []);

    const startSynthesizedAudio = useCallback(
      (muted: boolean) => {
        stopSynthesizedAudio();
        if (typeof window === "undefined") return;
        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioContextCtor) return;

        try {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioContextCtor();
          }
          const ctx = audioCtxRef.current;
          if (ctx.state === "suspended") {
            ctx.resume().catch(() => {});
          }

          const masterGain = ctx.createGain();
          masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
          masterGain.gain.exponentialRampToValueAtTime(
            muted ? 0.0001 : 0.06,
            ctx.currentTime + 0.12
          );
          masterGain.connect(ctx.destination);
          gainNodeRef.current = masterGain;

          const freqs = [261.63, 329.63, 392.0, 493.88];
          const nodes: OscillatorNode[] = [];
          freqs.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const voiceGain = ctx.createGain();
            osc.type = idx % 2 === 0 ? "sine" : "triangle";
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            voiceGain.gain.setValueAtTime(idx === 0 ? 0.35 : 0.2, ctx.currentTime);
            osc.connect(voiceGain);
            voiceGain.connect(masterGain);
            osc.start();
            nodes.push(osc);
          });
          oscNodesRef.current = nodes;
        } catch {
          // AudioContext blocked or unsupported; visual playback still continues
        }
      },
      [stopSynthesizedAudio]
    );

    const stopPlayback = useCallback(
      (resetToStart = false) => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        if (audioSrc && audioElRef.current) {
          audioElRef.current.pause();
          if (resetToStart) {
            audioElRef.current.currentTime = 0;
          }
        } else {
          stopSynthesizedAudio();
        }
        if (resetToStart) {
          offsetRef.current = 0;
          setCurrentTime(0);
        }
        setIsPlaying(false);
        onPlayStateChange?.(false);
      },
      [audioSrc, onPlayStateChange, stopSynthesizedAudio]
    );

    // Sync mute state with active audio engine
    useEffect(() => {
      if (audioElRef.current) {
        audioElRef.current.muted = isMuted;
      }
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(
          isMuted ? 0.0001 : 0.06,
          audioCtxRef.current.currentTime,
          0.04
        );
      }
    }, [isMuted]);

    // Subtle binary matrix shimmer while playing
    useEffect(() => {
      if (!isPlaying || prefersReducedMotion || !showBinaryOverlay) return;
      const interval = window.setInterval(() => {
        setShimmerTick((t) => (t + 1) % 100);
      }, 420);
      return () => window.clearInterval(interval);
    }, [isPlaying, prefersReducedMotion, showBinaryOverlay]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
        }
        if (downloadTimerRef.current !== null) {
          window.clearTimeout(downloadTimerRef.current);
        }
        stopSynthesizedAudio();
        if (audioCtxRef.current) {
          audioCtxRef.current.close().catch(() => {});
        }
      };
    }, [stopSynthesizedAudio]);

    const togglePlay = useCallback(() => {
      if (isPlaying) {
        stopPlayback(false);
        return;
      }

      if (audioSrc && audioElRef.current) {
        const el = audioElRef.current;
        if (el.currentTime >= (el.duration || mediaDuration) - 0.05) {
          el.currentTime = 0;
        }
        el.muted = isMuted;
        el.play()
          .then(() => {
            setIsPlaying(true);
            onPlayStateChange?.(true);
          })
          .catch(() => {
            setIsPlaying(false);
          });
        return;
      }

      // Built-in Web Audio + RAF playback
      const startingOffset =
        currentTime >= mediaDuration - 0.05 ? 0 : currentTime;
      offsetRef.current = startingOffset;
      playStartRef.current = performance.now();
      startSynthesizedAudio(isMuted);
      setIsPlaying(true);
      onPlayStateChange?.(true);

      const tick = (now: number) => {
        const elapsed = (now - playStartRef.current) / 1000;
        const nextTime = offsetRef.current + elapsed;
        if (nextTime >= mediaDuration) {
          stopPlayback(true);
          return;
        }
        setCurrentTime(nextTime);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    }, [
      audioSrc,
      currentTime,
      isMuted,
      isPlaying,
      mediaDuration,
      onPlayStateChange,
      startSynthesizedAudio,
      stopPlayback,
    ]);

    const seekToFraction = useCallback(
      (fraction: number) => {
        const clamped = Math.max(0, Math.min(1, fraction));
        const nextTime = clamped * mediaDuration;
        offsetRef.current = nextTime;
        playStartRef.current = performance.now();
        setCurrentTime(nextTime);
        if (audioSrc && audioElRef.current) {
          audioElRef.current.currentTime = nextTime;
        }
      },
      [audioSrc, mediaDuration]
    );

    const handleTrackPointerDown = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const track = trackRef.current;
        if (!track) return;
        const updateFromClientX = (clientX: number) => {
          const rect = track.getBoundingClientRect();
          if (rect.width <= 0) return;
          seekToFraction((clientX - rect.left) / rect.width);
        };
        updateFromClientX(e.clientX);

        const handleMove = (moveEvent: PointerEvent) => {
          updateFromClientX(moveEvent.clientX);
        };
        const handleUp = () => {
          window.removeEventListener("pointermove", handleMove);
          window.removeEventListener("pointerup", handleUp);
        };
        window.addEventListener("pointermove", handleMove);
        window.addEventListener("pointerup", handleUp);
      },
      [seekToFraction]
    );

    const handleTrackKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        const step = Math.max(1, mediaDuration * 0.1);
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          seekToFraction((currentTime + step) / mediaDuration);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          seekToFraction((currentTime - step) / mediaDuration);
        } else if (e.key === "Home") {
          e.preventDefault();
          seekToFraction(0);
        } else if (e.key === "End") {
          e.preventDefault();
          seekToFraction(1);
        }
      },
      [currentTime, mediaDuration, seekToFraction]
    );

    const handleDownload = useCallback(() => {
      onDownloadClick?.();
      if (typeof window === "undefined") return;

      const link = document.createElement("a");
      if (audioSrc) {
        link.href = audioSrc;
        link.download = "voice-agent-call.audio";
        link.click();
      } else {
        const wavBlob = createSynthesizedPreviewWav(mediaDuration);
        const url = URL.createObjectURL(wavBlob);
        link.href = url;
        link.download = "incoming-call-preview.wav";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }

      setDownloaded(true);
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
      downloadTimerRef.current = window.setTimeout(() => {
        setDownloaded(false);
      }, 1800);
    }, [audioSrc, mediaDuration, onDownloadClick]);

    const progressPercent =
      mediaDuration > 0 ? Math.min(100, (currentTime / mediaDuration) * 100) : 0;

    // Isolated theme token sets ("auto" | "light" | "dark")
    const surfaceClasses =
      theme === "dark"
        ? "bg-zinc-950 border-zinc-800/90 text-zinc-100"
        : theme === "light"
          ? "bg-[#fef9f5] border-[#e7dfd6] text-[#302f2b]"
          : "bg-[#fef9f5] dark:bg-zinc-950 border-[#e7dfd6] dark:border-zinc-800/90 text-[#302f2b] dark:text-zinc-100";

    const headlineClasses =
      theme === "dark"
        ? "text-zinc-100"
        : theme === "light"
          ? "text-[#302f2b]"
          : "text-[#302f2b] dark:text-zinc-100";

    const descriptionClasses =
      theme === "dark"
        ? "text-zinc-400"
        : theme === "light"
          ? "text-[#716d6a]"
          : "text-[#716d6a] dark:text-zinc-400";

    const featherClass =
      theme === "dark"
        ? "from-zinc-950 via-zinc-950/90 to-transparent"
        : theme === "light"
          ? "from-[#fef9f5] via-[#fef9f5]/90 to-transparent"
          : "from-[#fef9f5] via-[#fef9f5]/90 to-transparent dark:from-zinc-950 dark:via-zinc-950/90 dark:to-transparent";

    const headlineLines = useMemo(() => headline.split("\n"), [headline]);

    const renderBinaryCluster = (rows: string[], salt: number) =>
      rows.map((row, rowIdx) => (
        <div key={rowIdx} className="whitespace-pre leading-[1.32]">
          {row.split("").map((char, colIdx) => {
            const bitFlipped =
              isPlaying &&
              !prefersReducedMotion &&
              (rowIdx * 7 + colIdx * 13 + shimmerTick + salt) % 19 === 0;
            const displayChar = bitFlipped ? (char === "1" ? "0" : "1") : char;
            const opacity =
              bitFlipped ? 0.58 : char === "1" ? 0.34 : 0.2;
            return (
              <span
                key={colIdx}
                style={{ opacity }}
                className="inline-block w-[0.92em] text-center"
              >
                {displayChar}
              </span>
            );
          })}
        </div>
      ));

    return (
      <div
        ref={ref}
        className={cn(
          "relative w-full max-w-[960px] overflow-hidden rounded-[6px] border shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
          "flex flex-col md:flex-row md:min-h-[313px]",
          surfaceClasses,
          className
        )}
        {...rest}
      >
        {audioSrc ? (
          <audio
            ref={audioElRef}
            src={audioSrc}
            preload="metadata"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 0) {
                setMediaDuration(dur);
              }
            }}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
            }}
            onEnded={() => stopPlayback(true)}
            className="hidden"
          />
        ) : null}

        {/* Right atmospheric meadow & sky backdrop (positioned under the feathered left surface on desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[54%] md:inset-y-0 md:left-[40%] md:right-0 md:h-auto overflow-hidden"
        >
          {/* Multi-layered soft-focus sky & sunlit meadow color field */}
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: "#639657",
              backgroundImage: [
                "radial-gradient(58% 66% at 24% 8%, #8fddf4 0%, rgba(143, 221, 244, 0.72) 38%, transparent 74%)",
                "radial-gradient(50% 62% at 52% 28%, rgba(92, 152, 108, 0.85) 0%, transparent 72%)",
                "radial-gradient(54% 64% at 88% 16%, #a9bf66 0%, rgba(169, 191, 102, 0.55) 45%, transparent 78%)",
                "radial-gradient(56% 58% at 22% 86%, #7d9b4b 0%, rgba(125, 155, 75, 0.65) 48%, transparent 80%)",
                "radial-gradient(52% 62% at 58% 88%, #4d7b3f 0%, rgba(77, 123, 63, 0.72) 50%, transparent 82%)",
                "radial-gradient(48% 58% at 92% 78%, #68a45f 0%, transparent 76%)",
                "radial-gradient(46% 42% at 58% 52%, rgba(188, 210, 124, 0.42) 0%, transparent 74%)",
              ].join(", "),
            }}
          />

          {/* Subtle photographic film grain texture */}
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.16] mix-blend-overlay"
            xmlns="http://www.w3.org/2000/svg"
          >
            <filter id={`grain-${safeId}`}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.78"
                numOctaves="3"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect
              width="100%"
              height="100%"
              filter={`url(#grain-${safeId})`}
            />
          </svg>

          {/* Subtle binary matrix telemetry clusters */}
          {showBinaryOverlay ? (
            <>
              <div
                className="absolute right-[3%] top-0 font-mono text-[10.5px] tracking-[0.06em] text-white select-none"
                style={{
                  maskImage:
                    "radial-gradient(ellipse 74% 80% at 56% 32%, black 22%, transparent 82%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 74% 80% at 56% 32%, black 22%, transparent 82%)",
                }}
              >
                {renderBinaryCluster(TOP_BINARY_ROWS, 3)}
              </div>

              <div
                className="absolute bottom-0 left-[22%] md:left-[26%] font-mono text-[10.5px] tracking-[0.06em] text-white select-none"
                style={{
                  maskImage:
                    "radial-gradient(ellipse 72% 76% at 48% 58%, black 18%, transparent 80%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 72% 76% at 48% 58%, black 18%, transparent 80%)",
                }}
              >
                {renderBinaryCluster(BOTTOM_BINARY_ROWS, 11)}
              </div>
            </>
          ) : null}

          {/* Seamless feathered blend into left paper surface (desktop) */}
          <div
            className={cn(
              "hidden md:block absolute inset-y-0 left-0 w-[26%] bg-gradient-to-r",
              featherClass
            )}
          />
          {/* Seamless vertical blend on mobile */}
          <div
            className={cn(
              "block md:hidden absolute inset-x-0 top-0 h-16 bg-gradient-to-b",
              featherClass
            )}
          />
        </div>

        {/* Left editorial copy column */}
        <div className="relative z-10 flex flex-col justify-between gap-8 px-7 py-7 sm:px-8 sm:py-8 md:w-[46%] md:min-h-[313px] md:pr-6">
          <h2
            className={cn(
              "max-w-[330px] text-[32px] sm:text-[37px] font-normal leading-[1.07] tracking-[-0.025em]",
              headlineClasses
            )}
            style={{
              fontFamily:
                '"Instrument Serif", "Newsreader", "Playfair Display", Georgia, Cambria, "Times New Roman", serif',
            }}
          >
            {headlineLines.map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < headlineLines.length - 1 ? <br /> : null}
              </React.Fragment>
            ))}
          </h2>

          <p
            className={cn(
              "max-w-[320px] text-[13.5px] leading-[1.48] tracking-[-0.005em] font-normal",
              descriptionClasses
            )}
          >
            {description}
          </p>
        </div>

        {/* Right interactive glassmorphism call player column */}
        <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-10 sm:px-8 md:py-8 md:pl-12 md:pr-10">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "w-full max-w-[392px] rounded-[10px] border border-white/25",
              "bg-white/[0.11] backdrop-blur-md",
              "px-4 py-3.5 shadow-[0_10px_32px_rgba(20,42,24,0.12),inset_0_1px_0_rgba(255,255,255,0.2)]"
            )}
            role="region"
            aria-label={`${callLabel} audio player`}
          >
            {/* Top row: Incoming call status + timestamp */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-white/95">
                <motion.span
                  animate={
                    isPlaying && !prefersReducedMotion
                      ? { scale: [1, 1.08, 1] }
                      : { scale: 1 }
                  }
                  transition={
                    isPlaying && !prefersReducedMotion
                      ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                      : { duration: 0.2 }
                  }
                  className="inline-flex items-center justify-center"
                >
                  <PhoneIncoming className="h-3.5 w-3.5 stroke-[1.75] text-white/90" />
                </motion.span>
                <span className="text-[13px] font-medium tracking-[-0.01em] text-white/95">
                  {callLabel}
                </span>
              </div>

              <span className="font-mono text-[12px] tabular-nums tracking-[0.02em] text-white/90">
                {callTime}
              </span>
            </div>

            {/* Bottom row: Play/Pause + Scrubber + Time + Mute + Download */}
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause call recording" : "Play call recording"}
                aria-pressed={isPlaying}
                className={cn(
                  "flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full",
                  "bg-white text-[#416343] shadow-sm",
                  "hover:bg-white/95 active:scale-[0.96] transition-transform",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#5c8954]"
                )}
              >
                {isPlaying ? (
                  <Pause className="h-3 w-3 fill-current stroke-none" />
                ) : (
                  <Play className="h-3 w-3 translate-x-[0.5px] fill-current stroke-none" />
                )}
              </button>

              {/* Interactive timeline scrubber */}
              <div
                ref={trackRef}
                role="slider"
                tabIndex={0}
                aria-label="Audio playback position"
                aria-valuemin={0}
                aria-valuemax={Math.round(mediaDuration)}
                aria-valuenow={Math.round(currentTime)}
                aria-valuetext={`${formatTime(currentTime)} of ${formatTime(mediaDuration)}`}
                onPointerDown={handleTrackPointerDown}
                onKeyDown={handleTrackKeyDown}
                className="group relative flex h-5 flex-1 cursor-pointer items-center focus-visible:outline-none"
              >
                <div className="relative h-[1.5px] w-full rounded-full bg-white/40">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-white"
                    style={{ width: `${progressPercent}%` }}
                  />
                  <div
                    className={cn(
                      "absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.65)]",
                      "group-hover:scale-125 group-focus-visible:ring-2 group-focus-visible:ring-white/80 transition-transform"
                    )}
                    style={{ left: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Elapsed / Total duration */}
              <span className="shrink-0 font-mono text-[10.5px] tabular-nums tracking-[0.01em] text-white/90">
                {formatTime(currentTime)} / {formatTime(mediaDuration)}
              </span>

              {/* Mute / Unmute */}
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? "Unmute audio" : "Mute audio"}
                aria-pressed={isMuted}
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/90",
                  "hover:bg-white/10 hover:text-white",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                )}
              >
                {isMuted ? (
                  <VolumeX className="h-[14px] w-[14px] stroke-[1.75]" />
                ) : (
                  <Volume2 className="h-[14px] w-[14px] stroke-[1.75]" />
                )}
              </button>

              {/* Download audio clip */}
              <button
                type="button"
                onClick={handleDownload}
                aria-label={
                  downloaded ? "Audio downloaded" : "Download call recording"
                }
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/90",
                  "hover:bg-white/10 hover:text-white",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                )}
              >
                {downloaded ? (
                  <Check className="h-[14px] w-[14px] stroke-[2] text-white" />
                ) : (
                  <Download className="h-[14px] w-[14px] stroke-[1.75]" />
                )}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }
);

VoiceAgentHeroCard.displayName = "VoiceAgentHeroCard";

export {
  VoiceAgentHeroCard,
  VoiceAgentHeroCard as component,
  VoiceAgentHeroCard as Component,
};
export default VoiceAgentHeroCard;