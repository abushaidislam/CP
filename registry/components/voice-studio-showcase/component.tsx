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
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export type VoiceStudioTheme = "auto" | "light" | "dark";
export type VoiceCloneMode = "original" | "cloned";

export interface VoiceDesignPreset {
  id: string;
  /** Prefix rendered before the inline gradient orb */
  prefix: string;
  /** Main voice description rendered after the orb */
  prompt: string;
  /** Number of trailing characters tinted with the resting indigo highlight */
  highlightTailChars?: number;
  /** Radial gradient colors for the inline 3D orb [highlight, mid, shadow] */
  orbColors: [string, string, string];
  /** Fundamental frequency in Hz for the built-in Web Audio preview */
  previewPitchHz?: number;
}

export interface PronunciationEntry {
  id: string;
  term: string;
  phonetic: string;
  /** Spoken text passed to Web Speech synthesis when available */
  spokenText?: string;
  /** Fundamental frequency in Hz for Web Audio fallback */
  previewPitchHz?: number;
}

export interface VoiceStudioShowcaseProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Color theme mode ("auto" follows shadcn/ui semantic tokens & dark mode) */
  theme?: VoiceStudioTheme;
  /** Controlled active mode for the Voice Cloning toggle */
  cloneMode?: VoiceCloneMode;
  /** Uncontrolled initial mode for the Voice Cloning toggle */
  defaultCloneMode?: VoiceCloneMode;
  /** Callback invoked when the user switches between Original and Cloned */
  onCloneModeChange?: (mode: VoiceCloneMode) => void;
  /** Portrait image URL for the Voice Cloning card */
  portraitSrc?: string;
  /** Accessible alt text for the Voice Cloning portrait */
  portraitAlt?: string;
  /** Card 1 heading */
  voiceCloningTitle?: string;
  /** Card 1 supporting description */
  voiceCloningDescription?: string;
  /** Card 2 heading */
  voiceDesignTitle?: string;
  /** Card 2 supporting description */
  voiceDesignDescription?: string;
  /** Card 3 heading */
  dictionaryTitle?: string;
  /** Card 3 supporting description */
  dictionaryDescription?: string;
  /** Voice Design prompt presets cycled via the chevron controls */
  voiceDesignPresets?: VoiceDesignPreset[];
  /** Pronunciation Dictionary entries */
  pronunciationEntries?: PronunciationEntry[];
  /** Enable synthesized Web Audio & Speech previews on play */
  enableAudio?: boolean;
  /** Callback invoked whenever any card's preview playback starts or stops */
  onPlaybackChange?: (activeId: string | null) => void;
}

const DEFAULT_PORTRAIT_SRC =
  "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=900&q=85";

const DEFAULT_VOICE_DESIGN_PRESETS: VoiceDesignPreset[] = [
  {
    id: "confident-american",
    prefix: "A",
    prompt:
      "middle-aged man with a mid-ranged voice and an American accent. Friendly, confident tone",
    highlightTailChars: 9,
    orbColors: ["#ffd7a8", "#f49752", "#c85b22"],
    previewPitchHz: 155,
  },
  {
    id: "calm-british",
    prefix: "A",
    prompt:
      "calm young woman with a velvety British accent and unhurried cadence. Warm, editorial delivery",
    highlightTailChars: 10,
    orbColors: ["#c7d7ff", "#6e86e8", "#3b4999"],
    previewPitchHz: 215,
  },
  {
    id: "energetic-host",
    prefix: "An",
    prompt:
      "expressive podcast host with a crisp studio baritone and lively pacing. Upbeat, engaging tone",
    highlightTailChars: 13,
    orbColors: ["#bbf3dc", "#3db88b", "#1c6d52"],
    previewPitchHz: 180,
  },
];

const DEFAULT_PRONUNCIATION_ENTRIES: PronunciationEntry[] = [
  {
    id: "oauth",
    term: "OAuth",
    phonetic: "oh-auth",
    spokenText: "oh auth",
    previewPitchHz: 246.94,
  },
  {
    id: "hulkenberg",
    term: "Hülkenberg",
    phonetic: "hool-ken-berg",
    spokenText: "hool ken berg",
    previewPitchHz: 220.0,
  },
  {
    id: "reykjavik",
    term: "Reykjavik",
    phonetic: "rayk-yah-veek",
    spokenText: "rayk yah veek",
    previewPitchHz: 261.63,
  },
  {
    id: "yaml",
    term: "YAML",
    phonetic: "yam-ul",
    spokenText: "yam ul",
    previewPitchHz: 293.66,
  },
];

const SPRING_PILL = {
  type: "spring" as const,
  stiffness: 440,
  damping: 34,
  mass: 0.7,
};

const VoiceStudioShowcase = forwardRef<HTMLDivElement, VoiceStudioShowcaseProps>(
  (
    {
      theme = "auto",
      cloneMode: controlledCloneMode,
      defaultCloneMode = "original",
      onCloneModeChange,
      portraitSrc = DEFAULT_PORTRAIT_SRC,
      portraitAlt = "Smiling studio portrait for voice cloning preview",
      voiceCloningTitle = "Voice Cloning",
      voiceCloningDescription = "Clone your voice from just ten seconds of audio, or from thirty minutes for the highest fidelity Professional Voice Clone.",
      voiceDesignTitle = "Voice Design",
      voiceDesignDescription = "Describe a voice in a sentence and generate it, without a recording session or a casting call.",
      dictionaryTitle = "Pronunciation Dictionary",
      dictionaryDescription = "Define how names, acronyms and technical terms are pronounced. Set phonetics once, and every generation uses them.",
      voiceDesignPresets = DEFAULT_VOICE_DESIGN_PRESETS,
      pronunciationEntries = DEFAULT_PRONUNCIATION_ENTRIES,
      enableAudio = true,
      onPlaybackChange,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const safeId = rawId.replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();

    // Controlled / uncontrolled clone mode state
    const [uncontrolledCloneMode, setUncontrolledCloneMode] =
      useState<VoiceCloneMode>(defaultCloneMode);
    const activeCloneMode = controlledCloneMode ?? uncontrolledCloneMode;

    useEffect(() => {
      if (controlledCloneMode === undefined) {
        setUncontrolledCloneMode(defaultCloneMode);
      }
    }, [controlledCloneMode, defaultCloneMode]);

    // Image fallback state if external portrait fails to load
    const [portraitFailed, setPortraitFailed] = useState(false);

    // Voice Design preset carousel state
    const safePresets =
      voiceDesignPresets.length > 0
        ? voiceDesignPresets
        : DEFAULT_VOICE_DESIGN_PRESETS;
    const [presetIndex, setPresetIndex] = useState(0);
    const [presetDirection, setPresetDirection] = useState<1 | -1>(1);
    const currentPreset = safePresets[presetIndex % safePresets.length];

    // Unified playback state across all 3 cards so only one audio clip plays at once
    const [activePlayId, setActivePlayId] = useState<string | null>(null);
    const [playProgress, setPlayProgress] = useState<number>(0);

    const rafRef = useRef<number | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const activeOscsRef = useRef<OscillatorNode[]>([]);
    const activeGainRef = useRef<GainNode | null>(null);

    const stopAudioEngine = useCallback(() => {
      activeOscsRef.current.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore already-stopped oscillators
        }
      });
      activeOscsRef.current = [];
      if (activeGainRef.current) {
        try {
          activeGainRef.current.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        activeGainRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech synthesis errors in restricted iframes
        }
      }
    }, []);

    const stopPlayback = useCallback(() => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      stopAudioEngine();
      setActivePlayId(null);
      setPlayProgress(0);
      onPlaybackChange?.(null);
    }, [onPlaybackChange, stopAudioEngine]);

    const playSynthesizedChord = useCallback(
      (baseHz: number, durationSec: number, brightTimbre: boolean) => {
        if (!enableAudio || typeof window === "undefined") return;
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

          const master = ctx.createGain();
          const now = ctx.currentTime;
          master.gain.setValueAtTime(0.0001, now);
          master.gain.exponentialRampToValueAtTime(0.055, now + 0.1);
          master.gain.setValueAtTime(
            0.055,
            Math.max(now + 0.12, now + durationSec - 0.28)
          );
          master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
          master.connect(ctx.destination);
          activeGainRef.current = master;

          const harmonics = brightTimbre ? [1, 1.25, 1.5, 2] : [1, 1.2, 1.5];
          const nodes: OscillatorNode[] = [];
          harmonics.forEach((ratio, idx) => {
            const osc = ctx.createOscillator();
            const voiceGain = ctx.createGain();
            osc.type = idx === 0 ? "sine" : brightTimbre ? "triangle" : "sine";
            osc.frequency.setValueAtTime(baseHz * ratio, now);
            voiceGain.gain.setValueAtTime(
              idx === 0 ? 0.42 : 0.22 / (idx + 0.5),
              now
            );
            osc.connect(voiceGain);
            voiceGain.connect(master);
            osc.start(now);
            osc.stop(now + durationSec + 0.05);
            nodes.push(osc);
          });
          activeOscsRef.current = nodes;
        } catch {
          // Graceful fallback: visual progress still animates
        }
      },
      [enableAudio]
    );

    const startTimedPreview = useCallback(
      (
        id: string,
        durationMs: number,
        pitchHz: number,
        brightTimbre: boolean,
        spokenText?: string
      ) => {
        if (activePlayId === id) {
          stopPlayback();
          return;
        }

        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        stopAudioEngine();

        setActivePlayId(id);
        setPlayProgress(0);
        onPlaybackChange?.(id);

        let usedSpeech = false;
        if (
          enableAudio &&
          spokenText &&
          typeof window !== "undefined" &&
          "speechSynthesis" in window &&
          typeof SpeechSynthesisUtterance !== "undefined"
        ) {
          try {
            const utterance = new SpeechSynthesisUtterance(spokenText);
            utterance.rate = 0.96;
            utterance.pitch = 1.0;
            window.speechSynthesis.speak(utterance);
            usedSpeech = true;
          } catch {
            usedSpeech = false;
          }
        }

        if (!usedSpeech) {
          playSynthesizedChord(pitchHz, durationMs / 1000, brightTimbre);
        }

        const startTime = performance.now();
        const tick = (now: number) => {
          const elapsed = now - startTime;
          const next = Math.min(1, elapsed / durationMs);
          setPlayProgress(next);
          if (next >= 1) {
            stopPlayback();
            return;
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      },
      [
        activePlayId,
        enableAudio,
        onPlaybackChange,
        playSynthesizedChord,
        stopAudioEngine,
        stopPlayback,
      ]
    );

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
        }
        stopAudioEngine();
        if (audioCtxRef.current) {
          audioCtxRef.current.close().catch(() => {});
        }
      };
    }, [stopAudioEngine]);

    // Reset portrait error state when src changes
    useEffect(() => {
      setPortraitFailed(false);
    }, [portraitSrc]);

    const handleSelectCloneMode = useCallback(
      (mode: VoiceCloneMode) => {
        if (controlledCloneMode === undefined) {
          setUncontrolledCloneMode(mode);
        }
        onCloneModeChange?.(mode);
        if (activePlayId === "voice-cloning") {
          stopAudioEngine();
          playSynthesizedChord(
            mode === "cloned" ? 233.08 : 196.0,
            2.4,
            mode === "cloned"
          );
        }
      },
      [
        activePlayId,
        controlledCloneMode,
        onCloneModeChange,
        playSynthesizedChord,
        stopAudioEngine,
      ]
    );

    const handleCloneGroupKeyDown = useCallback(
      (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          handleSelectCloneMode(
            activeCloneMode === "original" ? "cloned" : "original"
          );
        }
      },
      [activeCloneMode, handleSelectCloneMode]
    );

    const handleCyclePreset = useCallback(
      (dir: 1 | -1) => {
        if (activePlayId === "voice-design") {
          stopPlayback();
        }
        setPresetDirection(dir);
        setPresetIndex(
          (prev) => (prev + dir + safePresets.length) % safePresets.length
        );
      },
      [activePlayId, safePresets.length, stopPlayback]
    );

    // Isolated theme token sets ("auto" | "light" | "dark")
    const surfaceClasses =
      theme === "dark"
        ? "bg-zinc-900 border-zinc-800 text-zinc-100"
        : theme === "light"
          ? "bg-[#f4f3f1] border-[#ecebe8] text-[#191918]"
          : "bg-[#f4f3f1] dark:bg-muted border-[#ecebe8] dark:border-border text-[#191918] dark:text-foreground";

    const titleClasses =
      theme === "dark"
        ? "text-zinc-100"
        : theme === "light"
          ? "text-[#171716]"
          : "text-[#171716] dark:text-foreground";

    const descriptionClasses =
      theme === "dark"
        ? "text-zinc-400"
        : theme === "light"
          ? "text-[#6f6e6a]"
          : "text-[#6f6e6a] dark:text-muted-foreground";

    const playBtnClasses =
      theme === "dark"
        ? "bg-zinc-950 text-zinc-100 border-zinc-800 hover:bg-zinc-800"
        : theme === "light"
          ? "bg-white text-[#181817] border-[#e8e7e4] hover:bg-[#fafafa]"
          : "bg-white dark:bg-card text-[#181817] dark:text-foreground border-[#e8e7e4] dark:border-border hover:bg-[#fafafa] dark:hover:bg-accent";

    const dividerClasses =
      theme === "dark"
        ? "border-zinc-800"
        : theme === "light"
          ? "border-[#e6e5e1]"
          : "border-[#e6e5e1] dark:border-border";

    const mutedTextClasses =
      theme === "dark"
        ? "text-zinc-400"
        : theme === "light"
          ? "text-[#787773]"
          : "text-[#787773] dark:text-muted-foreground";

    const chevronBtnClasses =
      theme === "dark"
        ? "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
        : theme === "light"
          ? "text-[#6c6b68] hover:text-[#181817] hover:bg-[#e9e8e4]"
          : "text-[#6c6b68] dark:text-muted-foreground hover:text-[#181817] dark:hover:text-foreground hover:bg-[#e9e8e4] dark:hover:bg-accent";

    const isCloningPlaying = activePlayId === "voice-cloning";
    const isDesignPlaying = activePlayId === "voice-design";

    // Circular progress ring geometry for Card 1 center button
    const ringRadius = 25;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const cloneRingOffset = isCloningPlaying
      ? ringCircumference * (1 - playProgress)
      : ringCircumference * 0.34;

    // Small circular progress ring geometry for Card 3 row buttons
    const rowRingRadius = 15;
    const rowRingCircumference = 2 * Math.PI * rowRingRadius;

    // Split Voice Design prompt text so the resting tail (or active read-along sweep) renders with the indigo tint
    const designSegments = useMemo(() => {
      const fullPrompt = currentPreset.prompt;
      const tailLen = Math.min(
        fullPrompt.length,
        Math.max(0, currentPreset.highlightTailChars ?? 9)
      );

      if (isDesignPlaying) {
        const splitIdx = Math.max(
          0,
          Math.min(fullPrompt.length, Math.floor(fullPrompt.length * playProgress))
        );
        return {
          before: fullPrompt.slice(0, splitIdx),
          tinted: fullPrompt.slice(
            splitIdx,
            Math.min(fullPrompt.length, splitIdx + 12)
          ),
          after: fullPrompt.slice(Math.min(fullPrompt.length, splitIdx + 12)),
          tintClosingQuote: splitIdx + 12 >= fullPrompt.length,
        };
      }

      return {
        before: fullPrompt.slice(0, fullPrompt.length - tailLen),
        tinted: fullPrompt.slice(fullPrompt.length - tailLen),
        after: "",
        tintClosingQuote: true,
      };
    }, [currentPreset, isDesignPlaying, playProgress]);

    return (
      <section
        ref={ref}
        aria-label="Voice AI studio features"
        className={cn("w-full max-w-[1060px] mx-auto tabular-nums", className)}
        {...rest}
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-4">
          {/* ============================================================== */}
          {/* CARD 1: VOICE CLONING                                          */}
          {/* ============================================================== */}
          <article className="flex flex-col">
            <div
              className={cn(
                "relative aspect-[1/0.98] w-full overflow-hidden rounded-[18px] border",
                surfaceClasses
              )}
            >
              {/* Full-bleed warm portrait with graceful fallback */}
              {!portraitFailed && portraitSrc ? (
                <img
                  src={portraitSrc}
                  alt={portraitAlt}
                  onError={() => setPortraitFailed(true)}
                  className="h-full w-full object-cover object-top select-none"
                  draggable={false}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(175deg, #ebe9e4 0%, #e4dfd7 46%, #f58220 52%, #e06210 100%)",
                  }}
                />
              )}

              {/* Subtle bottom vignette for toggle legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                style={{
                  backgroundImage:
                    "linear-gradient(to top, rgba(160, 66, 8, 0.34), transparent)",
                }}
              />

              {/* Centered Play/Pause button with circular progress arc */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative flex h-[56px] w-[56px] items-center justify-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 56 56"
                    className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                  >
                    <circle
                      cx="28"
                      cy="28"
                      r={ringRadius}
                      fill="none"
                      stroke="#ffffff"
                      strokeOpacity={0.34}
                      strokeWidth="1.75"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r={ringRadius}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={cloneRingOffset}
                    />
                  </svg>

                  <button
                    type="button"
                    onClick={() =>
                      startTimedPreview(
                        "voice-cloning",
                        3600,
                        activeCloneMode === "cloned" ? 233.08 : 196.0,
                        activeCloneMode === "cloned"
                      )
                    }
                    aria-label={
                      isCloningPlaying
                        ? `Pause ${activeCloneMode} voice sample`
                        : `Play ${activeCloneMode} voice sample`
                    }
                    aria-pressed={isCloningPlaying}
                    className={cn(
                      "relative z-10 flex h-[44px] w-[44px] items-center justify-center rounded-full",
                      "bg-white text-[#181817] shadow-[0_6px_20px_rgba(0,0,0,0.18)]",
                      "hover:scale-[1.03] active:scale-[0.97] transition-transform",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    )}
                  >
                    {isCloningPlaying ? (
                      <Pause className="h-[16px] w-[16px] fill-current stroke-none" />
                    ) : (
                      <Play className="h-[16px] w-[16px] translate-x-[1px] fill-current stroke-none" />
                    )}
                  </button>
                </div>
              </div>

              {/* Bottom floating Original / Cloned segmented pill */}
              <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
                <div
                  role="radiogroup"
                  aria-label="Voice sample comparison"
                  onKeyDown={handleCloneGroupKeyDown}
                  className="inline-flex items-center rounded-full p-1 backdrop-blur-md"
                  style={{ backgroundColor: "rgba(24, 16, 10, 0.16)" }}
                >
                  {(["original", "cloned"] as const).map((mode) => {
                    const selected = activeCloneMode === mode;
                    const label = mode === "original" ? "Original" : "Cloned";
                    return (
                      <button
                        key={mode}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => handleSelectCloneMode(mode)}
                        className={cn(
                          "relative rounded-full px-4 py-1.5 text-[13px] font-medium tracking-[-0.01em] select-none",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          selected
                            ? "text-[#171716]"
                            : "text-white opacity-90 hover:opacity-100"
                        )}
                      >
                        {selected ? (
                          <motion.span
                            layoutId={`clone-pill-${safeId}`}
                            transition={
                              prefersReducedMotion
                                ? { duration: 0 }
                                : SPRING_PILL
                            }
                            className="absolute inset-0 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]"
                          />
                        ) : null}
                        <span className="relative z-10">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 px-1">
              <h3
                className={cn(
                  "text-[15px] font-medium leading-[1.35] tracking-[-0.015em]",
                  titleClasses
                )}
              >
                {voiceCloningTitle}
              </h3>
              <p
                className={cn(
                  "mt-1.5 text-[13.5px] font-normal leading-[1.48] tracking-[-0.005em]",
                  descriptionClasses
                )}
              >
                {voiceCloningDescription}
              </p>
            </div>
          </article>

          {/* ============================================================== */}
          {/* CARD 2: VOICE DESIGN                                           */}
          {/* ============================================================== */}
          <article className="flex flex-col">
            <div
              className={cn(
                "relative flex aspect-[1/0.98] w-full flex-col justify-between overflow-hidden rounded-[18px] border p-5",
                surfaceClasses
              )}
            >
              {/* Top spacer to keep quote optically centered */}
              <div className="h-4 shrink-0" aria-hidden="true" />

              {/* Center editorial prompt with inline 3D gradient orb */}
              <div className="flex flex-1 items-center px-3 sm:px-4">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.blockquote
                    key={currentPreset.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, x: presetDirection * 10 }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, x: presetDirection * -10 }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.22,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="m-0 text-[17px] sm:text-[18px] font-normal leading-[1.42] tracking-[-0.018em]"
                  >
                    <span>&ldquo;{currentPreset.prefix} </span>
                    <span
                      aria-hidden="true"
                      className="mx-0.5 inline-block h-[17px] w-[17px] translate-y-[2.5px] rounded-full align-baseline shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.14),0_1px_3px_rgba(0,0,0,0.08)]"
                      style={{
                        backgroundImage: `radial-gradient(circle at 32% 28%, ${currentPreset.orbColors[0]} 0%, ${currentPreset.orbColors[1]} 52%, ${currentPreset.orbColors[2]} 100%)`,
                      }}
                    />
                    <span> {designSegments.before}</span>
                    {designSegments.tinted ? (
                      <span
                        className="bg-clip-text text-transparent"
                        style={{
                          backgroundImage:
                            "linear-gradient(90deg, #5c6e9c 0%, #7d8fb9 100%)",
                        }}
                      >
                        {designSegments.tinted}
                        {designSegments.tintClosingQuote ? "\u201D" : ""}
                      </span>
                    ) : null}
                    {designSegments.after ? (
                      <span>{designSegments.after}</span>
                    ) : null}
                    {!designSegments.tintClosingQuote ? (
                      <span>&rdquo;</span>
                    ) : null}
                  </motion.blockquote>
                </AnimatePresence>
              </div>

              {/* Bottom controls: Play button left, < > chevrons right */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() =>
                    startTimedPreview(
                      "voice-design",
                      3400,
                      currentPreset.previewPitchHz ?? 165,
                      false
                    )
                  }
                  aria-label={
                    isDesignPlaying
                      ? "Pause generated voice design preview"
                      : "Play generated voice design preview"
                  }
                  aria-pressed={isDesignPlaying}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.07)]",
                    "active:scale-[0.96] transition-transform",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    playBtnClasses
                  )}
                >
                  {isDesignPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-current stroke-none" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current stroke-none" />
                  )}
                </button>

                <div
                  className="flex items-center gap-1"
                  role="group"
                  aria-label="Voice design examples"
                >
                  <button
                    type="button"
                    onClick={() => handleCyclePreset(-1)}
                    aria-label="Previous voice description"
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      chevronBtnClasses
                    )}
                  >
                    <ChevronLeft className="h-4 w-4 stroke-[1.75]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCyclePreset(1)}
                    aria-label="Next voice description"
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      chevronBtnClasses
                    )}
                  >
                    <ChevronRight className="h-4 w-4 stroke-[1.75]" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 px-1">
              <h3
                className={cn(
                  "text-[15px] font-medium leading-[1.35] tracking-[-0.015em]",
                  titleClasses
                )}
              >
                {voiceDesignTitle}
              </h3>
              <p
                className={cn(
                  "mt-1.5 text-[13.5px] font-normal leading-[1.48] tracking-[-0.005em]",
                  descriptionClasses
                )}
              >
                {voiceDesignDescription}
              </p>
            </div>
          </article>

          {/* ============================================================== */}
          {/* CARD 3: PRONUNCIATION DICTIONARY                               */}
          {/* ============================================================== */}
          <article className="flex flex-col">
            <div
              className={cn(
                "relative flex aspect-[1/0.98] w-full flex-col justify-center overflow-hidden rounded-[18px] border px-6 py-5 sm:px-7",
                surfaceClasses
              )}
            >
              <ul
                role="list"
                aria-label="Pronunciation dictionary entries"
                className="flex w-full flex-col"
              >
                {pronunciationEntries.map((entry, idx) => {
                  const rowPlayId = `dict-${entry.id}`;
                  const isRowPlaying = activePlayId === rowPlayId;
                  const isLast = idx === pronunciationEntries.length - 1;

                  return (
                    <li
                      key={entry.id}
                      className={cn(
                        "flex items-center gap-3 py-3",
                        !isLast && "border-b",
                        !isLast && dividerClasses
                      )}
                    >
                      <span className="w-[34%] shrink-0 truncate text-[13.5px] font-medium tracking-[-0.01em]">
                        {entry.term}
                      </span>

                      <ArrowRight
                        aria-hidden="true"
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 stroke-[1.6] opacity-70",
                          mutedTextClasses
                        )}
                      />

                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate text-[13.5px] font-normal tracking-[-0.005em]",
                          mutedTextClasses
                        )}
                      >
                        {entry.phonetic}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          startTimedPreview(
                            rowPlayId,
                            1500,
                            entry.previewPitchHz ?? 240,
                            false,
                            entry.spokenText ?? entry.phonetic
                          )
                        }
                        aria-label={
                          isRowPlaying
                            ? `Stop pronunciation of ${entry.term}`
                            : `Play pronunciation of ${entry.term} (${entry.phonetic})`
                        }
                        aria-pressed={isRowPlaying}
                        className={cn(
                          "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.07)]",
                          "active:scale-[0.95] transition-transform",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          playBtnClasses
                        )}
                      >
                        {isRowPlaying ? (
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 34 34"
                            className="pointer-events-none absolute -inset-[1px] h-[34px] w-[34px] -rotate-90"
                          >
                            <circle
                              cx="17"
                              cy="17"
                              r={rowRingRadius}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.75"
                              strokeLinecap="round"
                              strokeDasharray={rowRingCircumference}
                              strokeDashoffset={
                                rowRingCircumference * (1 - playProgress)
                              }
                            />
                          </svg>
                        ) : null}
                        {isRowPlaying ? (
                          <Pause className="h-3 w-3 fill-current stroke-none" />
                        ) : (
                          <Play className="h-3 w-3 translate-x-[0.5px] fill-current stroke-none" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-4 px-1">
              <h3
                className={cn(
                  "text-[15px] font-medium leading-[1.35] tracking-[-0.015em]",
                  titleClasses
                )}
              >
                {dictionaryTitle}
              </h3>
              <p
                className={cn(
                  "mt-1.5 text-[13.5px] font-normal leading-[1.48] tracking-[-0.005em]",
                  descriptionClasses
                )}
              >
                {dictionaryDescription}
              </p>
            </div>
          </article>
        </div>
      </section>
    );
  }
);

VoiceStudioShowcase.displayName = "VoiceStudioShowcase";

export {
  VoiceStudioShowcase,
  VoiceStudioShowcase as component,
  VoiceStudioShowcase as Component,
};
export default VoiceStudioShowcase;