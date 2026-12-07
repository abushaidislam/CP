'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type VoiceNoteRecorderState = 'idle' | 'recording' | 'preview' | 'playing';
export type VoiceNoteRecorderSize = 'sm' | 'md' | 'lg';
export type VoiceNoteRecorderTheme = 'auto' | 'light' | 'dark';

export interface VoiceNotePayload {
  duration: number;
  audioBlob: Blob | null;
}

export interface VoiceNoteRecorderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Controlled visual/interaction state */
  state?: VoiceNoteRecorderState;
  /** Initial uncontrolled state */
  defaultState?: VoiceNoteRecorderState;
  /** Maximum recording length in seconds (drives the clockwise pill progress border) */
  maxDuration?: number;
  /** Initial recorded duration in seconds when starting in preview or playing state */
  defaultDuration?: number;
  /** Control height & proportions */
  size?: VoiceNoteRecorderSize;
  /** Color theme override ('auto' follows Tailwind dark mode / shadcn tokens) */
  theme?: VoiceNoteRecorderTheme;
  /** Attempt real browser MediaRecorder + Web Audio analyser when recording */
  enableMicrophone?: boolean;
  /** Disable all interactions */
  disabled?: boolean;
  /** Accessible label for the recorder toolbar */
  ariaLabel?: string;
  /** Fired whenever the internal state transitions */
  onStateChange?: (state: VoiceNoteRecorderState) => void;
  /** Fired when recording begins */
  onRecordingStart?: () => void;
  /** Fired when recording is confirmed via the checkmark button */
  onRecordingComplete?: (payload: VoiceNotePayload) => void;
  /** Fired when the user sends the recorded voice note */
  onSend?: (payload: VoiceNotePayload) => void;
  /** Fired when recording or preview is cancelled via the X button */
  onCancel?: () => void;
}

interface SizeMetrics {
  circle: number;
  pillWidth: number;
  gap: number;
  strokeWidth: number;
  iconSize: number;
  playIconSize: number;
  stopIconSize: number;
  barWidth: number;
  barGap: number;
  barMinHeight: number;
  barMaxHeight: number;
  fontSize: number;
}

const SIZE_MAP: Record<VoiceNoteRecorderSize, SizeMetrics> = {
  sm: {
    circle: 40,
    pillWidth: 78,
    gap: 5,
    strokeWidth: 1.75,
    iconSize: 16,
    playIconSize: 11,
    stopIconSize: 10,
    barWidth: 3,
    barGap: 3.5,
    barMinHeight: 3,
    barMaxHeight: 17,
    fontSize: 13,
  },
  md: {
    circle: 48,
    pillWidth: 92,
    gap: 5,
    strokeWidth: 2,
    iconSize: 19,
    playIconSize: 13,
    stopIconSize: 11.5,
    barWidth: 3.5,
    barGap: 4,
    barMinHeight: 3.5,
    barMaxHeight: 21,
    fontSize: 15,
  },
  lg: {
    circle: 56,
    pillWidth: 108,
    gap: 6,
    strokeWidth: 2.25,
    iconSize: 22,
    playIconSize: 15,
    stopIconSize: 13,
    barWidth: 4,
    barGap: 4.5,
    barMinHeight: 4,
    barMaxHeight: 24,
    fontSize: 17,
  },
};

const SPRING_LAYOUT = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

const SPRING_SIDE = {
  type: 'spring' as const,
  stiffness: 430,
  damping: 31,
  mass: 0.82,
};

const CONTENT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Builds a clockwise stadium pill path starting at 3 o'clock (right midpoint). */
function buildClockwisePillPath(width: number, height: number, inset: number): {
  d: string;
  perimeter: number;
} {
  const w = width - inset * 2;
  const h = height - inset * 2;
  const r = h / 2;
  const straight = Math.max(0, w - h);
  const leftCx = inset + r;
  const rightCx = inset + r + straight;
  const topY = inset;
  const bottomY = inset + h;
  const midY = inset + r;
  const rightX = inset + w;
  const leftX = inset;

  const d = [
    `M ${rightX} ${midY}`,
    `A ${r} ${r} 0 0 1 ${rightCx} ${bottomY}`,
    `L ${leftCx} ${bottomY}`,
    `A ${r} ${r} 0 0 1 ${leftX} ${midY}`,
    `A ${r} ${r} 0 0 1 ${leftCx} ${topY}`,
    `L ${rightCx} ${topY}`,
    `A ${r} ${r} 0 0 1 ${rightX} ${midY}`,
  ].join(' ');

  const perimeter = 2 * Math.PI * r + 2 * straight;
  return { d, perimeter };
}

function MicGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect x="9" y="2.5" width="6" height="11" rx="3" fill="currentColor" />
      <path
        d="M5.75 10.75a6.25 6.25 0 0 0 12.5 0"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M12 17v3.5M8.75 20.5h6.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7 7l10 10M17 7L7 17"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6.25 12.6l3.85 3.9 7.65-8.75"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Two-part filled paper-plane icon with a true transparent diagonal slit */
function SendGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M20.32 3.36a.8.8 0 0 0-.86-.14L3.62 10.22a.76.76 0 0 0 .08 1.42l5.66 1.72 9.48-8.38a.35.35 0 0 1 .48.48l-8.38 9.48 1.72 5.66a.76.76 0 0 0 1.42.08l7-15.84a.8.8 0 0 0-.76-1.48Z"
        fill="currentColor"
      />
    </svg>
  );
}

function PlayGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4.2 2.55c0-.88.96-1.42 1.72-.97l8.2 4.85c.74.44.74 1.5 0 1.94l-8.2 4.85c-.76.45-1.72-.09-1.72-.97V2.55Z"
        fill="currentColor"
      />
    </svg>
  );
}

function StopGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="12" height="12" rx="2.75" fill="currentColor" />
    </svg>
  );
}

interface RollingDigitProps {
  char: string;
  direction: number;
  reducedMotion: boolean;
}

function RollingDigit({ char, direction, reducedMotion }: RollingDigitProps) {
  return (
    <span className="relative inline-flex h-[1.15em] w-[0.64em] items-center justify-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={
            reducedMotion
              ? { opacity: 0 }
              : {
                  y: direction >= 0 ? '65%' : '-65%',
                  opacity: 0,
                  filter: 'blur(2px)',
                }
          }
          animate={{
            y: '0%',
            opacity: 1,
            filter: 'blur(0px)',
          }}
          exit={
            reducedMotion
              ? { opacity: 0 }
              : {
                  y: direction >= 0 ? '-65%' : '65%',
                  opacity: 0,
                  filter: 'blur(2px)',
                }
          }
          transition={{
            duration: reducedMotion ? 0.12 : 0.24,
            ease: CONTENT_EASE,
          }}
          className="inline-block leading-none"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export const VoiceNoteRecorder = React.forwardRef<HTMLDivElement, VoiceNoteRecorderProps>(
  function VoiceNoteRecorder(
    {
      state: controlledState,
      defaultState = 'idle',
      maxDuration = 10,
      defaultDuration = 3,
      size = 'md',
      theme = 'auto',
      enableMicrophone = false,
      disabled = false,
      ariaLabel = 'Voice note recorder',
      onStateChange,
      onRecordingStart,
      onRecordingComplete,
      onSend,
      onCancel,
      onKeyDown,
      className,
      style,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = Boolean(useReducedMotion());
    const rawId = useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

    const safeMaxDuration = Math.max(2, Math.min(300, Math.round(maxDuration)));
    const safeDefaultDuration = Math.max(1, Math.min(safeMaxDuration, Math.round(defaultDuration)));
    const metrics = SIZE_MAP[size] ?? SIZE_MAP.md;

    const isControlled = controlledState !== undefined;
    const [internalState, setInternalState] = useState<VoiceNoteRecorderState>(defaultState);
    const currentState = isControlled ? controlledState : internalState;

    const [recordedDuration, setRecordedDuration] = useState<number>(safeDefaultDuration);
    const [remainingSeconds, setRemainingSeconds] = useState<number>(safeDefaultDuration);
    const [digitDirection, setDigitDirection] = useState<number>(1);
    const [recordingProgress, setRecordingProgress] = useState<number>(0);
    const [barLevels, setBarLevels] = useState<number[]>([0.28, 0.62, 0.85, 0.48, 0.3]);

    const recordingStartRef = useRef<number>(0);
    const rafRef = useRef<number | null>(null);
    const playTimerRef = useRef<number | null>(null);
    const resetTimerRef = useRef<number | null>(null);
    const audioBlobRef = useRef<Blob | null>(null);
    const audioElRef = useRef<HTMLAudioElement | null>(null);
    const audioUrlRef = useRef<string | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    useEffect(() => {
      if (currentState === 'idle') {
        setRecordedDuration(safeDefaultDuration);
        setRemainingSeconds(safeDefaultDuration);
      }
    }, [safeDefaultDuration, currentState]);

    const setRecorderState = useCallback(
      (next: VoiceNoteRecorderState) => {
        if (!isControlled) {
          setInternalState(next);
        }
        onStateChange?.(next);
      },
      [isControlled, onStateChange]
    );

    const stopMediaCapture = useCallback(() => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore recorder stop race
        }
      }
      mediaRecorderRef.current = null;
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      analyserRef.current = null;
    }, []);

    const stopAudioPlayback = useCallback(() => {
      if (playTimerRef.current !== null) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.currentTime = 0;
        audioElRef.current = null;
      }
    }, []);

    const cleanupAudioUrl = useCallback(() => {
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    }, []);

    useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
        }
        stopMediaCapture();
        stopAudioPlayback();
        cleanupAudioUrl();
      };
    }, [stopMediaCapture, stopAudioPlayback, cleanupAudioUrl]);

    const startMicrophoneCapture = useCallback(async () => {
      if (!enableMicrophone || typeof window === 'undefined') return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          audioContextRef.current = ctx;
          analyserRef.current = analyser;
        }

        if (typeof MediaRecorder !== 'undefined') {
          chunksRef.current = [];
          const recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
              chunksRef.current.push(event.data);
            }
          };
          recorder.onstop = () => {
            if (chunksRef.current.length > 0) {
              const blob = new Blob(chunksRef.current, {
                type: recorder.mimeType || 'audio/webm',
              });
              audioBlobRef.current = blob;
              cleanupAudioUrl();
              audioUrlRef.current = URL.createObjectURL(blob);
            }
          };
          recorder.start();
          mediaRecorderRef.current = recorder;
        }
      } catch {
        // Gracefully fall back to organic simulated voice levels
      }
    }, [enableMicrophone, cleanupAudioUrl]);

    const finalizeRecording = useCallback(() => {
      const elapsedSec = Math.max(
        1,
        Math.min(
          safeMaxDuration,
          Math.round((performance.now() - recordingStartRef.current) / 1000)
        )
      );
      stopMediaCapture();
      setRecordedDuration(elapsedSec);
      setRemainingSeconds(elapsedSec);
      setDigitDirection(-1);
      setRecorderState('preview');
      onRecordingComplete?.({
        duration: elapsedSec,
        audioBlob: audioBlobRef.current,
      });
    }, [safeMaxDuration, stopMediaCapture, setRecorderState, onRecordingComplete]);

    // Drive recording progress arc & 5-bar organic waveform at 60fps
    useEffect(() => {
      if (currentState !== 'recording') {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        return;
      }

      recordingStartRef.current = performance.now();
      setRecordingProgress(0);

      let lastWaveTick = 0;
      const freqBuffer = new Uint8Array(32);

      const tick = (now: number) => {
        const elapsedSec = (now - recordingStartRef.current) / 1000;
        const progress = Math.min(1, elapsedSec / safeMaxDuration);
        setRecordingProgress(progress);

        if (now - lastWaveTick >= 85) {
          lastWaveTick = now;
          if (analyserRef.current) {
            analyserRef.current.getByteFrequencyData(freqBuffer);
            const buckets = [2, 5, 9, 13, 18].map((idx) => {
              const norm = (freqBuffer[idx] ?? 0) / 255;
              return Math.max(0.12, Math.min(1, norm * 1.25));
            });
            setBarLevels(buckets);
          } else if (prefersReducedMotion) {
            setBarLevels([0.34, 0.72, 0.92, 0.64, 0.32]);
          } else {
            const t = elapsedSec;
            const phraseEnv = 0.55 + 0.45 * Math.sin(t * 3.1) * Math.cos(t * 1.35);
            const nextBars = [0, 1, 2, 3, 4].map((i) => {
              const centerBias = 1 - Math.abs(i - 2) * 0.14;
              const osc =
                0.5 +
                0.32 * Math.sin(t * (7.2 + i * 1.9) + i * 1.45) +
                0.18 * Math.cos(t * (11.5 - i * 1.3) + i * 2.1);
              return Math.max(0.08, Math.min(1, osc * phraseEnv * centerBias + 0.06));
            });
            setBarLevels(nextBars);
          }
        }

        if (elapsedSec >= safeMaxDuration) {
          finalizeRecording();
          return;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, [currentState, safeMaxDuration, prefersReducedMotion, finalizeRecording]);

    // Drive playback countdown & auto-reset back to preview
    useEffect(() => {
      if (currentState !== 'playing') {
        stopAudioPlayback();
        return;
      }

      const startDuration = Math.max(1, recordedDuration);
      setRemainingSeconds(startDuration);
      setDigitDirection(1);

      if (audioUrlRef.current && typeof Audio !== 'undefined') {
        try {
          const audio = new Audio(audioUrlRef.current);
          audioElRef.current = audio;
          audio.play().catch(() => {});
        } catch {
          // Ignore autoplay restrictions
        }
      }

      let currentSec = startDuration;
      playTimerRef.current = window.setInterval(() => {
        currentSec -= 1;
        if (currentSec >= 0) {
          setDigitDirection(1);
          setRemainingSeconds(currentSec);
        }
        if (currentSec <= 0) {
          if (playTimerRef.current !== null) {
            window.clearInterval(playTimerRef.current);
            playTimerRef.current = null;
          }
          resetTimerRef.current = window.setTimeout(() => {
            setDigitDirection(-1);
            setRemainingSeconds(startDuration);
            setRecorderState('preview');
          }, 550);
        }
      }, 1000);

      return () => {
        stopAudioPlayback();
      };
    }, [currentState, recordedDuration, setRecorderState, stopAudioPlayback]);

    const handleStartRecording = () => {
      if (disabled) return;
      audioBlobRef.current = null;
      cleanupAudioUrl();
      setRecordingProgress(0);
      setRecorderState('recording');
      onRecordingStart?.();
      void startMicrophoneCapture();
    };

    const handleCancel = useCallback(() => {
      if (disabled) return;
      stopMediaCapture();
      stopAudioPlayback();
      audioBlobRef.current = null;
      cleanupAudioUrl();
      setRecordingProgress(0);
      setRecorderState('idle');
      onCancel?.();
    }, [disabled, stopMediaCapture, stopAudioPlayback, cleanupAudioUrl, setRecorderState, onCancel]);

    const handleConfirmRecording = () => {
      if (disabled || currentState !== 'recording') return;
      finalizeRecording();
    };

    const handleTogglePlayback = () => {
      if (disabled) return;
      if (currentState === 'preview') {
        setRecorderState('playing');
      } else if (currentState === 'playing') {
        stopAudioPlayback();
        setDigitDirection(-1);
        setRemainingSeconds(recordedDuration);
        setRecorderState('preview');
      }
    };

    const handleSend = () => {
      if (disabled) return;
      stopAudioPlayback();
      const payload: VoiceNotePayload = {
        duration: recordedDuration,
        audioBlob: audioBlobRef.current,
      };
      setRecordingProgress(0);
      setRecorderState('idle');
      onSend?.(payload);
    };

    const handleToolbarKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (!event.defaultPrevented && event.key === 'Escape' && currentState !== 'idle') {
        event.preventDefault();
        handleCancel();
      }
    };

    const isExpanded = currentState !== 'idle';
    const isRecording = currentState === 'recording';
    const isPlaying = currentState === 'playing';

    const displaySeconds = isPlaying ? remainingSeconds : recordedDuration;
    const formattedDigits = String(Math.max(0, Math.min(99, displaySeconds))).padStart(2, '0');
    const tensDigit = formattedDigits[0] ?? '0';
    const onesDigit = formattedDigits[1] ?? '0';

    const pillPath = buildClockwisePillPath(
      metrics.pillWidth,
      metrics.circle,
      metrics.strokeWidth / 2
    );
    const dashOffset = pillPath.perimeter * (1 - recordingProgress);

    const expandedTotalWidth = metrics.pillWidth + 2 * (metrics.circle + metrics.gap);
    const sideTravel = Math.round(metrics.circle * 0.72 + metrics.gap);

    const surfaceClasses =
      theme === 'light'
        ? 'bg-white text-[#252525] border-[#E5E5E7] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-[#FAFAFA]'
        : theme === 'dark'
          ? 'bg-[#18181B] text-[#F4F4F5] border-[#27272A] shadow-[0_1px_3px_rgba(0,0,0,0.32)] hover:bg-[#1F1F23]'
          : 'bg-background text-foreground border-border shadow-xs hover:bg-accent';

    const recordingPillClasses =
      theme === 'light'
        ? 'bg-[#FFE6E5] border-transparent shadow-[inset_0_0_0_1px_rgba(249,54,52,0.06)]'
        : theme === 'dark'
          ? 'bg-[#361617] border-transparent shadow-[inset_0_0_0_1px_rgba(249,54,52,0.16)]'
          : 'bg-[#FFE6E5] dark:bg-[#361617] border-transparent shadow-[inset_0_0_0_1px_rgba(249,54,52,0.08)]';

    return (
      <div
        ref={ref}
        role="toolbar"
        aria-label={ariaLabel}
        data-state={currentState}
        data-theme={theme}
        onKeyDown={handleToolbarKeyDown}
        className={cn(
          'relative inline-flex items-center justify-center select-none',
          disabled && 'pointer-events-none opacity-50',
          className
        )}
        style={{
          height: metrics.circle,
          ...style,
        }}
        {...rest}
      >
        <motion.div
          animate={{
            width: isExpanded ? expandedTotalWidth : metrics.circle,
          }}
          transition={prefersReducedMotion ? { duration: 0.14 } : SPRING_LAYOUT}
          style={{ height: metrics.circle }}
          className="relative flex items-center justify-center"
        >
          {/* Left Cancel Button (anchored to left edge, emerges from behind center pill) */}
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.button
                key={`${safeId}-cancel`}
                type="button"
                aria-label={isRecording ? 'Cancel recording' : 'Discard voice note'}
                disabled={disabled}
                onClick={handleCancel}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: sideTravel, scale: 0.78, filter: 'blur(3px)' }
                }
                animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: sideTravel, scale: 0.78, filter: 'blur(3px)' }
                }
                transition={prefersReducedMotion ? { duration: 0.14 } : SPRING_SIDE}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                style={{ width: metrics.circle, height: metrics.circle }}
                className={cn(
                  'absolute left-0 top-0 z-0 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  surfaceClasses
                )}
              >
                <CloseGlyph size={metrics.iconSize} />
              </motion.button>
            )}
          </AnimatePresence>

          {/* Center Morphing Pill / Mic Button (stays dead-centered) */}
          <motion.div
            animate={{
              width: isExpanded ? metrics.pillWidth : metrics.circle,
            }}
            transition={prefersReducedMotion ? { duration: 0.14 } : SPRING_LAYOUT}
            style={{ height: metrics.circle }}
            className="relative z-10 shrink-0"
          >
            <button
              type="button"
              disabled={disabled || isRecording}
              onClick={currentState === 'idle' ? handleStartRecording : handleTogglePlayback}
              aria-label={
                currentState === 'idle'
                  ? 'Start voice recording'
                  : isRecording
                    ? `Recording in progress, ${Math.round(recordingProgress * safeMaxDuration)} seconds elapsed`
                    : isPlaying
                      ? `Stop playback, ${displaySeconds} seconds remaining`
                      : `Play ${recordedDuration} second voice note`
              }
              aria-pressed={isPlaying || undefined}
              className={cn(
                'relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                isRecording
                  ? cn('cursor-default', recordingPillClasses)
                  : cn('cursor-pointer', surfaceClasses)
              )}
            >
              {/* Morphing Inner Content */}
              <AnimatePresence mode="popLayout" initial={false}>
                {currentState === 'idle' && (
                  <motion.span
                    key="idle-mic"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.84, filter: 'blur(4px)' }
                    }
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.84, filter: 'blur(4px)' }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0.12 : 0.2,
                      ease: CONTENT_EASE,
                    }}
                    className="inline-flex items-center justify-center"
                  >
                    <MicGlyph size={metrics.iconSize} />
                  </motion.span>
                )}

                {isRecording && (
                  <motion.span
                    key="recording-bars"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.86, filter: 'blur(4px)' }
                    }
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.86, filter: 'blur(4px)' }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0.12 : 0.2,
                      ease: CONTENT_EASE,
                    }}
                    className="inline-flex items-center justify-center"
                    style={{ gap: metrics.barGap }}
                    aria-hidden="true"
                  >
                    {barLevels.map((level, index) => {
                      const barHeight =
                        metrics.barMinHeight +
                        level * (metrics.barMaxHeight - metrics.barMinHeight);
                      return (
                        <motion.span
                          key={index}
                          animate={{ height: barHeight }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.11,
                            ease: 'easeOut',
                          }}
                          style={{
                            width: metrics.barWidth,
                            backgroundColor: '#F93634',
                          }}
                          className="inline-block rounded-full"
                        />
                      );
                    })}
                  </motion.span>
                )}

                {(currentState === 'preview' || isPlaying) && (
                  <motion.span
                    key="preview-player"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.88, filter: 'blur(4px)' }
                    }
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.88, filter: 'blur(4px)' }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0.12 : 0.2,
                      ease: CONTENT_EASE,
                    }}
                    className={cn(
                      'inline-flex items-center justify-center font-semibold tracking-tight tabular-nums',
                      isPlaying ? 'text-[#E53739]' : 'text-current'
                    )}
                    style={{
                      gap: Math.round(metrics.circle * 0.125),
                      fontSize: metrics.fontSize,
                    }}
                  >
                    <span
                      className="relative inline-flex items-center justify-center"
                      style={{
                        width: metrics.playIconSize,
                        height: metrics.playIconSize,
                      }}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        {isPlaying ? (
                          <motion.span
                            key="stop-glyph"
                            initial={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.55, filter: 'blur(2px)' }
                            }
                            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.55, filter: 'blur(2px)' }
                            }
                            transition={{ duration: 0.18, ease: CONTENT_EASE }}
                            className="inline-flex items-center justify-center text-[#FC322A]"
                          >
                            <StopGlyph size={metrics.stopIconSize} />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="play-glyph"
                            initial={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.55, filter: 'blur(2px)' }
                            }
                            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.55, filter: 'blur(2px)' }
                            }
                            transition={{ duration: 0.18, ease: CONTENT_EASE }}
                            className="inline-flex items-center justify-center"
                          >
                            <PlayGlyph size={metrics.playIconSize} />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>

                    <span className="inline-flex items-center leading-none">
                      <RollingDigit
                        char={tensDigit}
                        direction={digitDirection}
                        reducedMotion={prefersReducedMotion}
                      />
                      <RollingDigit
                        char={onesDigit}
                        direction={digitDirection}
                        reducedMotion={prefersReducedMotion}
                      />
                      <span className="ml-[0.5px] leading-none">s</span>
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {/* Flush Outer Clockwise Red Perimeter Progress Stroke */}
            <AnimatePresence>
              {isRecording && (
                <motion.svg
                  key={`${safeId}-progress`}
                  width={metrics.pillWidth}
                  height={metrics.circle}
                  viewBox={`0 0 ${metrics.pillWidth} ${metrics.circle}`}
                  fill="none"
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path
                    d={pillPath.d}
                    stroke="#F93634"
                    strokeWidth={metrics.strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={pillPath.perimeter}
                    strokeDashoffset={dashOffset}
                  />
                </motion.svg>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Right Action Button (Confirm Checkmark -> Send Paper Plane) */}
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.button
                key={`${safeId}-action`}
                type="button"
                aria-label={isRecording ? 'Finish recording' : 'Send voice note'}
                disabled={disabled}
                onClick={isRecording ? handleConfirmRecording : handleSend}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: -sideTravel, scale: 0.78, filter: 'blur(3px)' }
                }
                animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: -sideTravel, scale: 0.78, filter: 'blur(3px)' }
                }
                transition={prefersReducedMotion ? { duration: 0.14 } : SPRING_SIDE}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                style={{ width: metrics.circle, height: metrics.circle }}
                className={cn(
                  'absolute right-0 top-0 z-0 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  surfaceClasses
                )}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {isRecording ? (
                    <motion.span
                      key="confirm-check"
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.65, filter: 'blur(2px)' }
                      }
                      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.65, filter: 'blur(2px)' }
                      }
                      transition={{ duration: 0.18, ease: CONTENT_EASE }}
                      className="inline-flex items-center justify-center"
                    >
                      <CheckGlyph size={metrics.iconSize} />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="send-plane"
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.65, filter: 'blur(2px)' }
                      }
                      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.65, filter: 'blur(2px)' }
                      }
                      transition={{ duration: 0.18, ease: CONTENT_EASE }}
                      className="inline-flex items-center justify-center"
                    >
                      <SendGlyph size={metrics.iconSize - 1} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>

        <span className="sr-only" aria-live="polite">
          {currentState === 'recording'
            ? 'Recording voice note'
            : currentState === 'playing'
              ? `Playing voice note, ${displaySeconds} seconds remaining`
              : currentState === 'preview'
                ? `Voice note recorded, ${recordedDuration} seconds`
                : 'Voice recorder ready'}
        </span>
      </div>
    );
  }
);

VoiceNoteRecorder.displayName = 'VoiceNoteRecorder';

export const component = VoiceNoteRecorder;
export const Component = VoiceNoteRecorder;
export default VoiceNoteRecorder;